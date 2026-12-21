-- Varsity phone alerts in the App Store app (Apple push). Run AFTER push.sql, push_league.sql and push_live.sql. Safe to run more than once.
-- An iPhone app row lives in push_subs like any other phone: kind = 'apns', endpoint = 'apns:' + Apple's device token, no web keys.
-- push_remove(endpoint), the queue and the once-only list (push_sent) work on it unchanged. Web rows are not touched.
alter table public.push_subs add column if not exists kind text not null default 'web';
alter table public.push_cfg  add column if not exists apns_jwt text;   -- push-send keeps its Apple sign-in token here for 45 minutes (no policies: only the service role reads it)

-- The app saves (or refreshes) this phone's token. A phone that signs in as someone else moves to that account.
-- Returns when the sender last ran, like push_save.
create or replace function public.push_save_apns(
  p_token text, p_sport text, p_school text, p_tz text, p_cats jsonb, p_quiet jsonb
) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); tok text := lower(coalesce(p_token,''));
begin
  if me is null then raise exception 'sign in first'; end if;
  if p_sport is null or p_sport not in ('fb','bb') then raise exception 'bad sport'; end if;
  if tok !~ '^[0-9a-f]+$' or length(tok) not between 64 and 400 then raise exception 'bad token'; end if;
  insert into public.push_subs(endpoint, uid, sport, p256dh, auth, school, tz, cats, quiet, kind)
  values ('apns:'||tok, me, p_sport, '', '', nullif(left(p_school,80),''), coalesce(nullif(left(p_tz,60),''),'America/Los_Angeles'),
          coalesce(p_cats,'{}'::jsonb), coalesce(p_quiet,'{}'::jsonb), 'apns')
  on conflict (endpoint) do update
    set uid = me, sport = excluded.sport, p256dh = '', auth = '', school = excluded.school,
        tz = excluded.tz, cats = excluded.cats, quiet = excluded.quiet, kind = 'apns', updated_at = now();
  return (select last_run from public.push_state where id = 1);
end $$;

revoke all on function public.push_save_apns(text,text,text,text,jsonb,jsonb) from public, anon;
grant execute on function public.push_save_apns(text,text,text,text,jsonb,jsonb) to authenticated;
