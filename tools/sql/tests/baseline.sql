-- A bare copy of the parts of Supabase the rules need, for tests only (no real data).
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role supabase_admin nologin;
create schema auth; create schema extensions; create extension pgcrypto schema extensions;
create table auth.users(id uuid primary key, email text, is_anonymous boolean default false, created_at timestamptz default now(), last_sign_in_at timestamptz, email_confirmed_at timestamptz default now(), phone_confirmed_at timestamptz, banned_until timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
grant usage on schema auth, extensions, public to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.docs(coll text not null, id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), primary key(coll,id)); alter table public.docs enable row level security;
create table public.admins(email text primary key, username text); alter table public.admins enable row level security;
create table public.admin_attempts(id bigserial, uid uuid, at timestamptz not null default now()); alter table public.admin_attempts enable row level security; revoke all on public.admin_attempts from anon, authenticated;
create table public.admin_pin(id int primary key, hash text); alter table public.admin_pin enable row level security;
create table public.admin_secret(id int primary key, pin_hash text); alter table public.admin_secret enable row level security; revoke all on public.admin_secret from anon, authenticated;
create table public.admin_sessions(uid uuid primary key, expires_at timestamptz, username text); alter table public.admin_sessions enable row level security; revoke all on public.admin_sessions from anon, authenticated;
create table public.admin_unlock(uid uuid primary key, until timestamptz, fails int default 0, locked_until timestamptz); alter table public.admin_unlock enable row level security;
create table public.push_cfg(id int primary key, url text, secret text, vapid_pub text, vapid_priv text); alter table public.push_cfg enable row level security;
create table public.push_scan_seen(key text primary key, v text, at timestamptz default now()); alter table public.push_scan_seen enable row level security;
create function public.is_admin_account() returns boolean language sql stable security definer as $$ select false $$;
create function public.is_admin() returns boolean language sql stable security definer as $$ select false $$;
create policy "read config" on public.docs for select to anon, authenticated using (coll = 'config');
create function public.admin_pin_check(p text) returns text language sql as $$ select 'denied'::text $$;
create function public.mp_export_text(p_sec text, p_sport text) returns text language sql security definer as $$ select 'feed'::text $$;
create or replace function public.jsonb_deep_merge(a jsonb, b jsonb) returns jsonb language sql immutable set search_path to 'public' as $$
  select case
    when jsonb_typeof(a) = 'object' and jsonb_typeof(b) = 'object' then
      (select coalesce(jsonb_object_agg(k,
          case when a ? k and b ? k then public.jsonb_deep_merge(a -> k, b -> k)
               when b ? k then b -> k else a -> k end), '{}'::jsonb)
       from (select jsonb_object_keys(a) k union select jsonb_object_keys(b)) keys)
    else b end;
$$;
create or replace function public.merge_doc(p_coll text, p_id text, p_patch jsonb) returns jsonb language plpgsql set search_path to 'public' as $$
declare r jsonb;
begin
  update public.docs set data = public.jsonb_deep_merge(data, p_patch), updated_at = now()
   where coll = p_coll and id = p_id returning data into r;
  if not found then
    insert into public.docs (coll, id, data) values (p_coll, p_id, p_patch) returning data into r;
  end if;
  return r;
end $$;
