-- Approved by the owner on Jan 2, 2027 (launch control page): full account removal, database tidy-up,
-- admin photo alerts only for photos that need review. Safe to run more than once.
-- The other final-sweep fixes (phone alert sender, score alerts, waiver filter, Portal timer) stay in final_sweep.sql, not applied.

-- 1 ---------------------------------------------------------------------------------------------------------------
create or replace function public.account_wipe(p_uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare u text := p_uid::text; r record; heir text;
begin
  if p_uid is null then return; end if;
  -- Transfer Portal: refund anyone bidding on their open listings, give back cards offered to them, then drop their rows
  for r in select id, pre, bidder, bid from public.tp_listings where seller = u and status = 'open' for update loop
    if r.bidder is not null then perform public.tp_tok(r.pre, r.bidder, r.bid); end if;
  end loop;
  for r in select t.id from public.tp_trades t left join public.tp_listings l on l.id = t.listing
            where t.status = 'pending' and t.from_uid <> u and (t.to_uid = u or l.seller = u) loop
    perform public.tp_trade_close(r.id, 'expired');
  end loop;
  update public.tp_listings set bid = null, bidder = null where bidder = u and status = 'open';
  delete from public.tp_trades where from_uid = u or to_uid = u;
  delete from public.tp_listings where seller = u or bidder = u;
  -- leagues they run pass to the longest-standing member, or go if nobody is left
  for r in select coll, id, data from public.docs where coll in ('groups','fgroups','bb_groups','bb_fgroups') and data->>'ownerId' = u loop
    heir := null;
    select k into heir from jsonb_each(coalesce(r.data->'members','{}'::jsonb)) as m(k, v)
      where k <> u and jsonb_typeof(v) <> 'null' order by v::text limit 1;
    if heir is null then delete from public.docs where coll = r.coll and id = r.id;
    else update public.docs set data = jsonb_set(data, '{ownerId}', to_jsonb(heir)), updated_at = now() where coll = r.coll and id = r.id;
    end if;
  end loop;
  -- their chat messages and reactions, then their seat
  update public.docs d set updated_at = now(), data = jsonb_set(d.data, '{chat}', (
      select coalesce(jsonb_object_agg(m.k, case when jsonb_typeof(m.v->'r') = 'object' then m.v #- array['r', u] else m.v end), '{}'::jsonb)
        from jsonb_each(d.data->'chat') as m(k, v)
       where m.v->>'u' is distinct from u))
   where d.coll in ('groups','fgroups','bb_groups','bb_fgroups') and jsonb_typeof(d.data->'chat') = 'object'
     and exists (select 1 from jsonb_each(d.data->'chat') as m(k, v) where m.v->>'u' = u or (jsonb_typeof(m.v->'r') = 'object' and m.v->'r' ? u));
  update public.docs set data = data #- array['members', u], updated_at = now()
   where coll in ('groups','fgroups','bb_groups','bb_fgroups') and data->'members' ? u;
  -- everything that is theirs, in both sports
  delete from public.docs
   where (coll in ('profiles','games','lineups','queue','picks','verified','bb_games','bb_lineups','bb_queue','bb_picks','bb_verified') and id = u)
      or coll = 'data/users/' || u or coll = 'bb_data/users/' || u
      or (coll in ('rcm','bb_rcm') and (data->>'host' = u or data->>'guest' = u))
      or (coll = 'mocks' and data->>'ownerId' = u);
  -- photos waiting or logged, blocks of them, phone alerts (push_subs, photo_results, user_blocks by them and reports by them go with auth.users)
  delete from public.photo_queue where uid = u;
  delete from public.photo_log where uid = u;
  delete from public.user_blocks where blocked = u;
  delete from public.push_sent where endpoint in (select endpoint from public.push_subs where uid = p_uid);
  delete from public.push_queue where uid = p_uid;
  delete from auth.users where id = p_uid;
end $$;
revoke all on function public.account_wipe(uuid) from public, anon, authenticated;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  perform public.account_wipe(auth.uid());
end $$;

create or replace function public.admin_remove_user(p_uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_uid = auth.uid() then raise exception 'cannot remove yourself'; end if;
  if exists (select 1 from public.admin_sessions where uid = p_uid and expires_at > now()) then raise exception 'cannot remove an admin'; end if;
  perform public.account_wipe(p_uid);
end $$;

-- 3 (owner's choice, Jan 2) ----------------------------------------------------------------------------------------
-- Admins get a phone alert only for photos that need them (flagged ones, from mod_alert). An automatic approval still
-- goes in the Photo log tab and still tells the person whose photo it is.
create or replace function public.photo_auto_ok(p_uid text, p_photo text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.photo_queue where uid=p_uid and photo=p_photo;
  if not found then return false; end if;
  update public.docs set data = jsonb_set(data,'{photo}',to_jsonb(p_photo)), updated_at=now() where coll='profiles' and id=p_uid;
  if not found then return false; end if;
  begin
    insert into public.photo_log(uid,photo,result) values (p_uid,p_photo,'approved');
  exception when others then raise warning 'photo_log: %', sqlerrm;
  end;
  begin
    insert into public.photo_results(uid,ok,chk) values (p_uid::uuid, true, false)
      on conflict (uid) do update set ok=true, chk=false, at=now();
    delete from public.push_queue where uid=p_uid::uuid and key like 'photo|%';
    insert into public.push_queue(uid,sport,key,cat,title,body,url,send_after,expires_at)
      select p_uid::uuid, s.sport, 'photo|'||extract(epoch from clock_timestamp())::bigint, 'photo',
        'Photo approved', 'It''s on your profile now.', s.url, now(), now()+interval '3 days'
      from (values ('fb','#me'),('bb','basketball.html#me')) s(sport,url);
  exception when others then raise warning 'photo_auto_ok message: %', sqlerrm;
  end;
  return true;
end $$;
revoke all on function public.photo_auto_ok(text, text) from public, anon, authenticated;
grant execute on function public.photo_auto_ok(text, text) to service_role;

-- 4 ---------------------------------------------------------------------------------------------------------------
alter function public.league_buy_of(jsonb) set search_path = public;
drop function if exists public.admin_pin_check(text);
drop function if exists public.admin_pin_ok(text);
drop function if exists public.admin_name();
drop table if exists public.admin_pin;
drop table if exists public.admin_unlock;
