-- Varsity push sending setup (Dec 9 2026). Applied live Dec 9. Safe to run more than once.
-- push_cfg row 1 holds the sender URL, a random shared secret, and the Web Push key pair (made by push-send on its first run).
-- Nobody can read push_cfg from the app (no policies); the app gets only the public key through push_vapid().
alter table public.push_cfg add column if not exists vapid_pub text, add column if not exists vapid_priv text;
insert into public.push_cfg(id, url, secret) values (1, 'https://urdkamhsdjhzhrjwzyoq.supabase.co/functions/v1/push-send', replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''))
  on conflict (id) do nothing;
create table if not exists public.push_scan_seen (key text primary key, v text, at timestamptz not null default now());
alter table public.push_scan_seen enable row level security;   -- no policies: only push-scan (service role)

create or replace function public.push_vapid() returns text language sql stable security definer set search_path = public as $$
  select vapid_pub from public.push_cfg where id = 1 $$;
grant execute on function public.push_vapid() to anon, authenticated;

create or replace function public.push_scan_wake() returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select secret into c from public.push_cfg where id = 1;
  if c.secret is null then return; end if;
  perform net.http_post(url := 'https://urdkamhsdjhzhrjwzyoq.supabase.co/functions/v1/push-scan', body := '{}'::jsonb,
                        headers := jsonb_build_object('Content-Type','application/json','x-push-secret',c.secret), timeout_milliseconds := 60000);
exception when others then null;
end $$;
revoke all on function public.push_scan_wake() from public, anon, authenticated;

select cron.schedule('push-send', '* * * * *', $$select public.push_wake()$$);
select cron.schedule('push-scan', '*/15 * * * *', $$select public.push_scan_wake()$$);
