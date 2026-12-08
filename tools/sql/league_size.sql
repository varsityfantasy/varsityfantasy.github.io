-- Varsity: league size (Dec 7 2026, v997; was league_cap_32.sql). Run once in the Supabase SQL editor (project "varsity").
-- Replaces join_league from league_security_and_account_delete.sql: same behaviour, plus
--   * someone already in the league just gets the league id back (no change), and
--   * a full league raises 'league full' (the app shows "That league is full"). Full = the size the creator chose
--     (data.size, 2 to 32); a fantasy league made before sizes existed holds 32; a Pick 'em league without a size is not capped.
create or replace function public.join_league(p_coll text, p_code text)
returns text language plpgsql security definer set search_path to 'public' as $$
declare v_id text; v_members jsonb; v_size int;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if p_coll not in ('groups','fgroups','bb_groups','bb_fgroups') then raise exception 'bad collection'; end if;
  select id, coalesce(data->'members','{}'::jsonb),
         case when data->>'size' ~ '^[0-9]+$' then least(32, greatest(2, (data->>'size')::int))
              when p_coll in ('groups','bb_groups') then 32 end
    into v_id, v_members, v_size
    from public.docs where coll = p_coll and data->>'code' = upper(trim(coalesce(p_code,''))) limit 1;
  if v_id is null then return null; end if;
  if v_members ? auth.uid()::text then return v_id; end if;
  if v_size is not null and (select count(*) from jsonb_object_keys(v_members)) >= v_size then
    raise exception 'league full' using errcode = 'P0001';
  end if;
  update public.docs
     set data = public.jsonb_deep_merge(data, jsonb_build_object('members', jsonb_build_object(auth.uid()::text, (extract(epoch from now())*1000)::bigint))),
         updated_at = now()
   where coll = p_coll and id = v_id;
  return v_id;
end $$;
revoke all on function public.join_league(text,text) from public, anon;
grant execute on function public.join_league(text,text) to authenticated;
