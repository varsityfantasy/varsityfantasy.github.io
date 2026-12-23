-- Varsity: puts back what security_lockdown.sql changed (policies, functions, triggers, rights) as they were on Dec 23, 2026.
-- Only for an emergency: it opens every gap again. Data is not touched; admin_accounts stays (nothing reads it after this).
begin;
drop trigger if exists a_docs_clean on public.docs;
drop trigger if exists lg_member_guard on public.docs;
drop trigger if exists mock_guard on public.docs;
drop trigger if exists picks_guard on public.docs;
drop policy if exists "read own leagues" on public.docs;
drop policy if exists "resave league" on public.docs;
drop policy if exists "read app data" on public.docs;
create policy "read app data" on public.docs for select to public using (
  coll in ('profiles','games','verified','lineups','groups','fgroups','queue','picks','bb_games','bb_verified','bb_lineups','bb_groups','bb_fgroups','bb_queue','bb_picks')
  or coll = 'data/users/' || auth.uid()::text or coll = 'bb_data/users/' || auth.uid()::text);
drop policy if exists "read mocks" on public.docs;
create policy "read mocks" on public.docs for select to public using (coll = 'mocks');
drop policy if exists "write own docs" on public.docs;
create policy "write own docs" on public.docs for all to public
  using ((coll in ('profiles','games','lineups','queue','picks','bb_games','bb_lineups','bb_queue','bb_picks') and id = auth.uid()::text)
    or coll = 'data/users/' || auth.uid()::text or coll = 'bb_data/users/' || auth.uid()::text or public.is_admin())
  with check ((coll in ('profiles','games','lineups','queue','picks','bb_games','bb_lineups','bb_queue','bb_picks') and id = auth.uid()::text)
    or coll = 'data/users/' || auth.uid()::text or coll = 'bb_data/users/' || auth.uid()::text or public.is_admin());
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path to 'public', 'auth' as $function$
  select exists (select 1 from public.admin_sessions s where s.uid=auth.uid() and s.expires_at>now())
      or exists (select 1 from public.admin_unlock x where x.uid=auth.uid() and x.until>now() and public.is_admin_account());
$function$;
create or replace function public.is_admin_account() returns boolean language sql stable security definer set search_path to 'public', 'auth' as $function$
  select auth.uid() is not null and exists (select 1 from auth.users u where u.id=auth.uid() and coalesce(u.is_anonymous,false)=false);
$function$;
create or replace function public.admin_verify_pin(p_pin text) returns text language plpgsql security definer set search_path to 'public', 'auth' as $function$
begin
  if not public.is_admin_account() then return 'denied'; end if;
  if (select count(*) from public.admin_attempts where at>now()-interval '15 minutes')>=5 then return 'locked'; end if;
  if exists(select 1 from public.admin_secret where pin_hash = extensions.crypt(regexp_replace(coalesce(p_pin,''),'\D','','g'), pin_hash)) then return 'ok'; end if;
  insert into public.admin_attempts(uid) values (auth.uid());
  return 'wrong';
end $function$;
create or replace function public.admin_pin_ok(p_pin text) returns boolean language sql security definer set search_path to 'public', 'extensions' as $function$
  select exists(select 1 from public.admin_secret
    where pin_hash = extensions.crypt(regexp_replace(coalesce(p_pin,''),'\D','','g'), pin_hash));
$function$;
create or replace function public.join_league(p_coll text, p_code text, p_buy integer) returns text language plpgsql security definer set search_path to 'public' as $function$
declare v_id text; v_members jsonb; v_buy int;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if p_coll not in ('groups','fgroups','bb_groups','bb_fgroups') then raise exception 'bad collection'; end if;
  select id, coalesce(data->'members','{}'::jsonb), public.league_buy_of(data) into v_id, v_members, v_buy
    from public.docs where coll = p_coll and data->>'code' = upper(trim(coalesce(p_code,''))) limit 1;
  if v_id is null then return null; end if;
  if v_members ? auth.uid()::text then return v_id; end if;
  if v_buy > 0 and coalesce(p_buy,0) <> v_buy then raise exception 'buy-in % not accepted', v_buy using errcode = 'P0001'; end if;
  if p_coll in ('groups','bb_groups') and (select count(*) from jsonb_object_keys(v_members)) >= 32 then raise exception 'league full' using errcode = 'P0001'; end if;
  update public.docs set data = public.jsonb_deep_merge(data, jsonb_build_object('members', jsonb_build_object(auth.uid()::text, (extract(epoch from now())*1000)::bigint))), updated_at = now()
   where coll = p_coll and id = v_id;
  return v_id;
end $function$;
grant execute on function public.admin_pin_check(text) to authenticated;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
     and (p.proname in ('tp_bid','tp_buy','tp_cancel','tp_list','tp_settle','tp_trade_accept','tp_trade_cancel','tp_trade_decline','tp_trade_offer','tp_trade_offer_listing','tp_trade_settle',
       'push_lineup','push_mine','push_remove','push_results','push_save','push_vapid','push_waivers','merge_doc','lg_buy_create_only','lg_waiver_guard','pv_guard','pv_sync','word_filter','photo_queue_cleanup')
       or p.proname ~ '^mp_export' or (p.proname = 'join_league' and p.pronargs = 3)) loop
    execute format('grant execute on function %s to anon, authenticated', f.sig); end loop;
end $$;
grant all on public.admin_pin, public.admin_unlock, public.push_cfg, public.push_queue, public.push_scan_seen, public.push_sent, public.push_state, public.push_subs,
  public.docs, public.admins, public.tp_listings, public.tp_trades, public.content_reports, public.user_blocks, public.photo_queue to anon, authenticated;
commit;
