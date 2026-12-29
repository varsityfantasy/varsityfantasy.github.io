-- Final launch sweep (Dec 29, 2026). NOT applied until the owner says yes. Safe to run more than once.
-- 1. One account wipe for both "Delete my account" and the admin's "Remove user" (the admin one left picks, every basketball row,
--    league seats, chat, Transfer Portal listings and photos behind).
-- 2. Waiver alerts: the player name another member's phone sends goes through the word filter.
-- 3. Transfer Portal auctions finish on time even when nobody opens the Portal (every 5 minutes).
-- 4. Phone alerts: one sender run at a time (push_lease), used by push-send v1304.
-- 5. Small fixes from the database check: league_buy_of search path; unused admin PIN leftovers removed.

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

-- 2 ---------------------------------------------------------------------------------------------------------------
create or replace function public.push_waivers(p_sport text, p_gid text, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text; g jsonb; x jsonb; lg text; pn text;
begin
  if me is null or p_sport not in ('fb','bb') or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 60 then return; end if;
  select data into g from public.docs where coll = case when p_sport = 'bb' then 'bb_groups' else 'groups' end and id = p_gid;
  if g is null or not (g->'members' ? me) then return; end if;
  lg := left(coalesce(nullif(g->>'name',''),'your league'), 40);
  for x in select * from jsonb_array_elements(p_rows) loop
    continue when not (g->'members' ? (x->>'u')) or coalesce(x->>'id','') = '';
    pn := left(public.clean_text(regexp_replace(coalesce(x->>'n',''), '[^[:alnum:] .''-]', '', 'g')), 30);   -- the name comes from a member's phone
    continue when pn = '' or pn ~ '\*\*\*';
    perform public.push_q(x->>'u', p_sport, 'wv|'||p_gid||'|'||left(x->>'id',60), 'waiver',
      case when (x->>'won')::boolean then 'Waiver claim won' else 'Waiver claim lost' end,
      lg||': '||case when (x->>'won')::boolean then 'you got '||pn||'.' else pn||' went to another team.' end,
      case when p_sport = 'bb' then 'basketball.html#groups' else '#groups' end, now(), now() + interval '1 day');
  end loop;
  perform public.push_wake();
exception when others then null;
end $$;

-- 3 ---------------------------------------------------------------------------------------------------------------
create or replace function public.tp_tick() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.tp_settle();
  perform public.tp_trade_settle();
end $$;
revoke all on function public.tp_tick() from public, anon, authenticated;
select cron.schedule('tp-settle', '*/5 * * * *', 'select public.tp_tick()');

-- 4 ---------------------------------------------------------------------------------------------------------------
alter table public.push_state add column if not exists lease_until timestamptz;
create or replace function public.push_lease(p_sec int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_sec <= 0 then update public.push_state set lease_until = null where id = 1; return true; end if;
  insert into public.push_state(id) values (1) on conflict (id) do nothing;
  update public.push_state set lease_until = now() + make_interval(secs => least(p_sec, 300))
   where id = 1 and (lease_until is null or lease_until < now());
  return found;
end $$;
revoke all on function public.push_lease(int) from public, anon, authenticated;
grant execute on function public.push_lease(int) to service_role;

-- 5 ---------------------------------------------------------------------------------------------------------------
alter function public.league_buy_of(jsonb) set search_path = public;
drop function if exists public.admin_pin_check(text);
drop function if exists public.admin_pin_ok(text);
drop function if exists public.admin_name();
drop table if exists public.admin_pin;
drop table if exists public.admin_unlock;
