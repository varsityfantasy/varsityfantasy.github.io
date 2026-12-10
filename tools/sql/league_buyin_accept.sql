-- Owner (Dec 9 2026): you can't join a buy-in league without accepting the buy-in. NOT APPLIED YET (needs owner OK).
-- join_league gets a 3rd argument: the buy-in the player accepted. A buy-in league refuses joins that don't match it.
-- The old 2-argument version refuses buy-in leagues, so old app versions fall back to their own confirm step.
create or replace function public.league_buy_of(d jsonb) returns int language sql immutable as $$
  select case when coalesce(d->>'buy','') ~ '^[0-9]+$' then (d->>'buy')::int else 0 end $$;
create or replace function public.join_league(p_coll text, p_code text, p_buy int) returns text language plpgsql security definer set search_path = public as $$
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
end $$;
grant execute on function public.join_league(text,text,int) to authenticated;
create or replace function public.join_league(p_coll text, p_code text) returns text language plpgsql security definer set search_path = public as $$
begin return public.join_league(p_coll, p_code, 0); end $$;
