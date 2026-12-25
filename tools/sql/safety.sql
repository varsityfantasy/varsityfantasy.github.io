-- Varsity safety (App Store guideline 1.2): reports, blocks, photo approval, word filter. Additive; safe to re-run.
create table if not exists public.content_reports(
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  target_uid text not null check (length(target_uid) <= 60),
  kind text not null check (kind in ('profile','chat')),
  ref text check (length(ref) <= 200),
  excerpt text check (length(excerpt) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz);
alter table public.content_reports enable row level security;
drop policy if exists "file report" on public.content_reports;
create policy "file report" on public.content_reports for insert to authenticated with check (reporter = auth.uid() and resolved_at is null);
drop policy if exists "admin reads reports" on public.content_reports;
create policy "admin reads reports" on public.content_reports for select to authenticated using (public.is_admin());
drop policy if exists "admin closes reports" on public.content_reports;
create policy "admin closes reports" on public.content_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.user_blocks(
  blocker uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked text not null check (length(blocked) <= 60),
  created_at timestamptz not null default now(),
  primary key (blocker, blocked));
alter table public.user_blocks enable row level security;
drop policy if exists "own blocks" on public.user_blocks;
create policy "own blocks" on public.user_blocks for all to authenticated using (blocker = auth.uid()) with check (blocker = auth.uid());

-- new photos wait here until an admin approves them
create table if not exists public.photo_queue(
  uid text primary key,
  photo text not null check (length(photo) < 40000),
  created_at timestamptz not null default now());
alter table public.photo_queue enable row level security;
drop policy if exists "see own or admin" on public.photo_queue;
create policy "see own or admin" on public.photo_queue for select to authenticated using (uid = auth.uid()::text or public.is_admin());

create or replace function public.photo_hold() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare live text; want text := coalesce(new.data->>'photo','');
begin
  if public.is_admin() or auth.uid() is null then return new; end if;
  select data->>'photo' into live from public.docs where coll='profiles' and id=new.id;
  if want = coalesce(live,'') then return new; end if;
  if want = '' then delete from public.photo_queue where uid=new.id; return new; end if;
  insert into public.photo_queue(uid,photo) values(new.id,want)
    on conflict (uid) do update set photo=excluded.photo, created_at=now();
  new.data := case when live is null then new.data - 'photo' else jsonb_set(new.data,'{photo}',to_jsonb(live)) end;
  return new;
end $$;
drop trigger if exists photo_hold on public.docs;
create trigger photo_hold before insert or update on public.docs for each row when (new.coll='profiles') execute function public.photo_hold();

-- the answer on someone's last photo: only they can read it (the app's bell shows it)
create table if not exists public.photo_results(
  uid uuid primary key references auth.users(id) on delete cascade,
  ok boolean not null, chk boolean not null default false,
  at timestamptz not null default now());
alter table public.photo_results enable row level security;
revoke all on public.photo_results from public, anon, authenticated;
grant select on public.photo_results to authenticated;
drop policy if exists "see own" on public.photo_results;
create policy "see own" on public.photo_results for select to authenticated using (uid = auth.uid());

-- p_chk: the admin's app says whether this photo turns on the blue check (only used for the message)
drop function if exists public.photo_review(text,boolean);
create or replace function public.photo_review(p_uid text, p_ok boolean, p_chk boolean default false) returns void language plpgsql security definer set search_path to 'public' as $$
declare ph text; chk boolean := coalesce(p_ok and p_chk, false);
begin
  if not public.is_admin() then raise exception 'admin only' using errcode='42501'; end if;
  delete from public.photo_queue where uid=p_uid returning photo into ph;
  if ph is null then return; end if;   /* already answered: no second message */
  if p_ok then
    update public.docs set data = jsonb_set(data,'{photo}',to_jsonb(ph)), updated_at=now() where coll='profiles' and id=p_uid;
    if not found then return; end if;
  end if;
  begin
    insert into public.photo_results(uid,ok,chk) values (p_uid::uuid, coalesce(p_ok,false), chk)
      on conflict (uid) do update set ok=excluded.ok, chk=excluded.chk, at=now();
    delete from public.push_queue where uid=p_uid::uuid and key like 'photo|%';
    insert into public.push_queue(uid,sport,key,cat,title,body,url,send_after,expires_at)
      select p_uid::uuid, s.sport, 'photo|'||extract(epoch from clock_timestamp())::bigint, 'photo',
        case when p_ok then 'Photo approved' else 'Photo not approved' end,
        case when chk then 'It''s on your profile now, and you have the blue check.' when p_ok then 'It''s on your profile now.'
             else 'Try a clear photo of just you.' end,
        s.url, now(), now()+interval '3 days'
      from (values ('fb','#me'),('bb','basketball.html#me')) s(sport,url);   /* a phone is signed up for one of the two */
  exception when others then raise warning 'photo_review message: %', sqlerrm; /* a message must never block a review */
  end;
end $$;
revoke all on function public.photo_review(text,boolean,boolean) from public, anon;
grant execute on function public.photo_review(text,boolean,boolean) to authenticated;

create or replace function public.mod_remove_photo(p_uid text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode='42501'; end if;
  update public.docs set data = data - 'photo', updated_at=now() where coll='profiles' and id=p_uid;
  delete from public.photo_queue where uid=p_uid;
end $$;

create or replace function public.mod_delete_chat(p_coll text, p_group text, p_msg text) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode='42501'; end if;
  if p_coll not in ('groups','bb_groups','fgroups','bb_fgroups') then raise exception 'bad collection'; end if;
  update public.docs set data = data #- array['chat',p_msg], updated_at=now() where coll=p_coll and id=p_group;
end $$;

revoke all on function public.mod_remove_photo(text), public.mod_delete_chat(text,text,text), public.photo_hold() from public, anon;
grant execute on function public.mod_remove_photo(text), public.mod_delete_chat(text,text,text) to authenticated;

create or replace function public.photo_queue_cleanup() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin delete from public.photo_queue where uid=old.id; return old; end $$;
drop trigger if exists photo_queue_cleanup on public.docs;
create trigger photo_queue_cleanup after delete on public.docs for each row when (old.coll='profiles') execute function public.photo_queue_cleanup();

-- word filter: blocked words become *** in profile names, league names and chat
create or replace function public.clean_text(t text) returns text language sql immutable set search_path to 'public' as $$
  select regexp_replace(t,
    '\y(f+u+c+k+[a-z]*|motherf[a-z]*|sh[i1]+t+(y|s|head|hole)?|b[i1]tch(es|y)?|cunts?|assholes?|whores?|sluts?|n[i1]gg+(a|as|er|ers)|fag+(s|got|gots)?|retard(s|ed)?|kikes|sp[i1]c[s]?|chink[s]?|tranny|porn[a-z]*|penis|vagina|blowjobs?|dildos?|rapist|raping)\y',
    '***','gi') $$;

create or replace function public.word_filter() returns trigger language plpgsql set search_path to 'public' as $$
declare k text; v jsonb;
begin
  if jsonb_typeof(new.data->'name')='string' then new.data := jsonb_set(new.data,'{name}',to_jsonb(public.clean_text(new.data->>'name'))); end if;
  if jsonb_typeof(new.data->'chat')='object' then
    for k,v in select * from jsonb_each(new.data->'chat') loop
      if jsonb_typeof(v->'t')='string' and public.clean_text(v->>'t') <> v->>'t' then
        new.data := jsonb_set(new.data,array['chat',k,'t'],to_jsonb(public.clean_text(v->>'t')));
      end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists word_filter on public.docs;
create trigger word_filter before insert or update on public.docs for each row
  when (new.coll in ('profiles','groups','bb_groups','fgroups','bb_fgroups')) execute function public.word_filter();
