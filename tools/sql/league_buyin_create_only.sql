-- Varsity: a league's token buy-in is set only when the league is created (owner, Dec 2026). Run once in the Supabase SQL editor.
-- Any member can update a league doc (policy "update league"), so without this a member or the creator could add,
-- raise or remove the buy-in later and every member's app would charge the new amount.
--   * insert: buy must be one of 0,100,250,500,1000 (anything else is dropped); 0 is stored as no buy-in.
--   * update: buy always keeps its value from creation (a change is silently undone), except for admins.
-- Only football/basketball draft+budget leagues (groups, bb_groups) have buy-ins; Pick 'em (fgroups) never does.
create or replace function public.lg_buy_create_only() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.coll not in ('groups','bb_groups','fgroups','bb_fgroups') then return new; end if;
  if tg_op = 'INSERT' then
    if new.coll in ('fgroups','bb_fgroups')
       or not (new.data ? 'buy')
       or jsonb_typeof(new.data->'buy') <> 'number'
       or (new.data->>'buy')::numeric not in (100,250,500,1000) then
      new.data := new.data - 'buy';
    end if;
    return new;
  end if;
  if public.is_admin() then return new; end if;
  if (new.data->'buy') is distinct from (old.data->'buy') then
    new.data := case when old.data ? 'buy' then jsonb_set(new.data, '{buy}', old.data->'buy') else new.data - 'buy' end;
  end if;
  return new;
end $$;

drop trigger if exists lg_buy_create_only on public.docs;
create trigger lg_buy_create_only before insert or update on public.docs
  for each row execute function public.lg_buy_create_only();

-- Check after running (as a member, should leave buy unchanged):
--   update public.docs set data = jsonb_set(data,'{buy}','1000') where coll='groups' and id='<test league id>';
--   select data->'buy' from public.docs where coll='groups' and id='<test league id>';
