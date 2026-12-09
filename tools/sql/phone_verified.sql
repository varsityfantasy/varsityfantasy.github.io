-- Blue check = phone verified. Run once in the Supabase SQL editor.
-- profiles/<uid>.pv is set ONLY by the database from auth.users.phone_confirmed_at: any pv a client writes is stripped.
-- Also needed (dashboard, Authentication > Providers > Phone): turn Phone on and add an SMS provider (Twilio etc.).
-- Then switch the button on for everyone:
--   update public.docs set data = jsonb_set(data,'{phoneOn}','true') where coll='config' and id='settings';
create or replace function public.pv_guard() returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  new.data := coalesce(new.data, '{}'::jsonb) - 'pv';
  if exists (select 1 from auth.users u where u.id::text = new.id and u.phone_confirmed_at is not null) then
    new.data := new.data || '{"pv":true}'::jsonb;
  end if;
  return new;
end $$;
drop trigger if exists pv_guard on public.docs;
create trigger pv_guard before insert or update on public.docs for each row when (new.coll = 'profiles') execute function public.pv_guard();

create or replace function public.pv_sync() returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  if new.phone_confirmed_at is not null then
    update public.docs set data = data where coll = 'profiles' and id = new.id::text;   -- re-runs pv_guard
  end if;
  return new;
end $$;
drop trigger if exists pv_sync on auth.users;
create trigger pv_sync after update of phone_confirmed_at on auth.users for each row execute function public.pv_sync();
