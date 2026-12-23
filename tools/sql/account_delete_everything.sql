-- Varsity: "Delete my account" also removes chat, cards on the market, trade offers, games in progress and queued alerts.
-- Apple (App Review 5.1.1(v)) wants everything tied to the account gone, including what other people can see.
-- Replaces delete_my_account() from league_security_and_account_delete.sql. Run once in the Supabase SQL editor (project "varsity").
-- Other players never lose anything: a bid on the leaver's card is refunded, and a card offered to the leaver goes back to its owner.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path to 'public', 'auth' as $$
declare u text := auth.uid()::text; r record; heir text;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;

  -- 1. Transfer Portal and trades (before the user's own docs go, so refunds and returned cards still work)
  for r in select id, pre, bidder, bid from public.tp_listings where seller = u and status = 'open' for update loop
    if r.bidder is not null then perform public.tp_tok(r.pre, r.bidder, r.bid); end if;
  end loop;
  for r in select t.id from public.tp_trades t left join public.tp_listings l on l.id = t.listing
            where t.status = 'pending' and t.from_uid <> u and (t.to_uid = u or l.seller = u) loop
    perform public.tp_trade_close(r.id, 'expired');   -- gives the offered card back
  end loop;
  -- their live bid on someone else's card: the auction goes on without it
  update public.tp_listings set bid = null, bidder = null where bidder = u and status = 'open';
  delete from public.tp_trades where from_uid = u or to_uid = u;
  delete from public.tp_listings where seller = u or bidder = u;

  -- 2. Leagues they started: pass to another member, or go if nobody is left
  for r in select coll, id, data from public.docs where coll in ('groups','fgroups','bb_groups','bb_fgroups') and data->>'ownerId' = u loop
    heir := null;
    select k into heir from jsonb_each(coalesce(r.data->'members','{}'::jsonb)) as m(k, v)
      where k <> u and jsonb_typeof(v) <> 'null' order by v::text limit 1;
    if heir is null then
      delete from public.docs where coll = r.coll and id = r.id;
    else
      update public.docs set data = jsonb_set(data, '{ownerId}', to_jsonb(heir)), updated_at = now() where coll = r.coll and id = r.id;
    end if;
  end loop;

  -- 3. Their chat messages and reactions, in every league they ever wrote in
  update public.docs d set updated_at = now(), data = jsonb_set(d.data, '{chat}', (
      select coalesce(jsonb_object_agg(m.k, case when jsonb_typeof(m.v->'r') = 'object' then m.v #- array['r', u] else m.v end), '{}'::jsonb)
        from jsonb_each(d.data->'chat') as m(k, v)
       where m.v->>'u' is distinct from u))
   where d.coll in ('groups','fgroups','bb_groups','bb_fgroups') and jsonb_typeof(d.data->'chat') = 'object'
     and exists (select 1 from jsonb_each(d.data->'chat') as m(k, v) where m.v->>'u' = u or (jsonb_typeof(m.v->'r') = 'object' and m.v->'r' ? u));

  -- 4. Out of every league
  update public.docs set data = data #- array['members', u], updated_at = now()
   where coll in ('groups','fgroups','bb_groups','bb_fgroups') and data->'members' ? u;

  -- 5. Their own records, online games and mock drafts
  delete from public.docs
   where (coll in ('profiles','games','lineups','queue','picks','verified','bb_games','bb_lineups','bb_queue','bb_picks','bb_verified') and id = u)
      or coll = 'data/users/' || u or coll = 'bb_data/users/' || u
      or (coll in ('rcm','bb_rcm') and (data->>'host' = u or data->>'guest' = u))
      or (coll = 'mocks' and data->>'ownerId' = u);

  -- 6. Alerts, then the login (push_subs goes with it)
  delete from public.push_sent where endpoint in (select endpoint from public.push_subs where uid = auth.uid());
  delete from public.push_queue where uid = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
