-- New profile photos are checked automatically (edge function photo-mod, open-source nudity check). Clean ones go live; flagged ones wait for an admin. Safe to re-run (applied).
alter table public.photo_queue
  add column if not exists status text not null default 'pending',
  add column if not exists reason text,
  add column if not exists tries int not null default 0,
  add column if not exists checked_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname='photo_queue_status_chk') then
    alter table public.photo_queue add constraint photo_queue_status_chk check (status in ('pending','flagged'));
  end if;
end $$;

-- a new upload starts a fresh check
create or replace function public.photo_hold()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare live text; want text := coalesce(new.data->>'photo','');
begin
  if public.is_admin() or auth.uid() is null then return new; end if;
  select data->>'photo' into live from public.docs where coll='profiles' and id=new.id;
  if want = coalesce(live,'') then return new; end if;
  if want = '' then delete from public.photo_queue where uid=new.id; return new; end if;
  insert into public.photo_queue(uid,photo) values(new.id,want)
    on conflict (uid) do update set photo=excluded.photo, created_at=now(), status='pending', reason=null, tries=0, checked_at=null;
  new.data := case when live is null then new.data - 'photo' else jsonb_set(new.data,'{photo}',to_jsonb(live)) end;
  return new;
end $function$;

-- photo_auto_ok and mod_alert: see photo_log.sql (run it after this file)

-- wake the checker; a photo it hasn't finished within 15 minutes goes to the admins instead
create or replace function public.photo_mod_wake()
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare c record;
begin
  update public.photo_queue set status='flagged', reason=coalesce(reason,'The automatic check did not finish'), checked_at=now()
    where status='pending' and created_at < now() - interval '15 minutes';
  if not exists (select 1 from public.photo_queue where status='pending') then return; end if;
  select secret into c from public.push_cfg where id = 1;
  if c.secret is null then return; end if;
  perform net.http_post(url := 'https://urdkamhsdjhzhrjwzyoq.supabase.co/functions/v1/photo-mod', body := '{}'::jsonb,
                        headers := jsonb_build_object('Content-Type','application/json','x-push-secret',c.secret), timeout_milliseconds := 60000);
exception when others then raise warning 'photo_mod_wake: %', sqlerrm;
end $function$;
revoke all on function public.photo_mod_wake() from public, anon, authenticated;

-- check a new upload right away
create or replace function public.photo_mod_kick()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if new.status='pending' then perform public.photo_mod_wake(); end if;
  return new;
exception when others then return new;
end $function$;
revoke all on function public.photo_mod_kick() from public, anon, authenticated;
create or replace trigger photo_mod_kick after insert or update of photo on public.photo_queue for each row execute function public.photo_mod_kick();
