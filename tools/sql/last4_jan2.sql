-- The last 4 launch fixes (owner approved Jan 1, 2027 PT). Safe to run more than once. Applied with push-send v4 and push-scan v3.
-- 1. Waiver alerts: the player name another member's phone sends goes through the word filter.
-- 2. Transfer Portal auctions finish on time even when nobody opens the Portal (every 5 minutes).
-- 3. Phone alerts: one sender run at a time (push_lease), used by tools/functions/push-send.

-- 1 ---------------------------------------------------------------------------------------------------------------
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

-- 2 ---------------------------------------------------------------------------------------------------------------
create or replace function public.tp_tick() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.tp_settle();
  perform public.tp_trade_settle();
end $$;
revoke all on function public.tp_tick() from public, anon, authenticated;
select cron.schedule('tp-settle', '*/5 * * * *', 'select public.tp_tick()') where not exists (select 1 from cron.job where jobname = 'tp-settle');

-- 3 ---------------------------------------------------------------------------------------------------------------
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

