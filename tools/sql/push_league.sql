-- Varsity league phone notifications (Dec 2026). Run in the Supabase SQL editor AFTER tools/sql/push.sql.
-- Everything that should reach a phone becomes one row in push_queue; the edge function tools/functions/push-send sends it.
--   * draft started, you're on the clock, trade offer, trade accepted: written by a trigger on league docs (groups / bb_groups)
--   * matchup final, waiver claim result and the empty-lineup reminder: written by the app (push_results / push_waivers / push_lineup), checked here
-- Only people with a saved phone subscription (push_subs) get rows, so nothing piles up for everyone else.
-- The trigger can never block a league save: any error inside it is swallowed.

create table if not exists public.push_queue (
  id          bigserial primary key,
  uid         uuid not null,
  sport       text not null check (sport in ('fb','bb')),
  key         text not null,
  cat         text not null,
  title       text not null,
  body        text not null,
  url         text not null default '',
  send_after  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '1 day',
  created_at  timestamptz not null default now(),
  unique (uid, sport, key)
);
create index if not exists push_queue_due on public.push_queue(send_after);
alter table public.push_queue enable row level security;   -- no policies: only the service role (edge function) reads it

-- where the trigger wakes the sender right away (optional; without it the 1-minute cron sends)
create table if not exists public.push_cfg (id int primary key, url text, secret text);
alter table public.push_cfg enable row level security;

create or replace function public.push_has_sub(p_uid text, p_sport text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.push_subs where uid::text = p_uid and sport = p_sport)
$$;

create or replace function public.push_q(p_uid text, p_sport text, p_key text, p_cat text, p_title text, p_body text, p_url text,
                                         p_after timestamptz, p_exp timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.push_has_sub(p_uid, p_sport) then return; end if;
  insert into public.push_queue(uid, sport, key, cat, title, body, url, send_after, expires_at)
  values (p_uid::uuid, p_sport, left(p_key,200), p_cat, left(p_title,60), left(p_body,180), coalesce(p_url,''), p_after, p_exp)
  on conflict (uid, sport, key) do nothing;
end $$;

create or replace function public.push_name(p_uid text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(left((select data->>'name' from public.docs where coll = 'profiles' and id = p_uid limit 1), 30), ''), 'A league mate')
$$;

create or replace function public.push_wake() returns void
language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select url, secret into c from public.push_cfg where id = 1;
  if c.url is null then return; end if;
  perform net.http_post(url := c.url, body := '{}'::jsonb,
                        headers := jsonb_build_object('Content-Type','application/json','x-push-secret',coalesce(c.secret,'')));
exception when others then null;
end $$;

-- league events: compares the league before and after a save
create or replace function public.push_league_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sp text := case when new.coll = 'bb_groups' then 'bb' else 'fb' end;
  url text := case when new.coll = 'bb_groups' then 'basketball.html#groups' else '#groups' end;
  lg text := left(coalesce(nullif(new.data->>'name',''), 'your league'), 40);
  nd jsonb := coalesce(new.data->'draft', '{}'::jsonb);
  od jsonb := coalesce(case when tg_op = 'UPDATE' then old.data->'draft' end, '{}'::jsonb);
  ord jsonb := coalesce(nd->'order', '[]'::jsonb);
  n int; np int; op int; rounds int; total int; r int; j int; who text; u text;
  t record; ot jsonb; queued boolean := false;
begin
  -- draft
  if nd->>'status' = 'live' and jsonb_typeof(ord) = 'array' and jsonb_array_length(ord) > 0 then
    n := jsonb_array_length(ord);
    np := (select count(*) from jsonb_object_keys(coalesce(nd->'picks','{}'::jsonb)));
    op := case when od->>'status' = 'live' then (select count(*) from jsonb_object_keys(case when jsonb_typeof(od->'picks') = 'object' then od->'picks' else '{}'::jsonb end)) else -1 end;
    if od->>'status' is distinct from 'live' then
      for u in select jsonb_array_elements_text(ord) loop
        if u <> coalesce(new.data->>'ownerId','') then
          perform public.push_q(u, sp, 'ds|'||new.id, 'clock', 'Your draft started', lg||': the draft is live. Open Varsity to pick.', url, now(), now() + interval '30 minutes');
          queued := true;
        end if;
      end loop;
    end if;
    -- rounds = every roster spot (bench included) of a roster saved since v973 (it carries v); older drafts are long finished
    if np <> op and new.data->'roster'->>'v' is not null then
      rounds := (select coalesce(sum((value)::text::int),0) from jsonb_each(new.data->'roster') where key <> 'v' and jsonb_typeof(value) = 'number');
      total := n * rounds;
      if np < total then
        r := np / n; j := np % n;
        who := case when r % 2 = 0 then ord->>j else ord->>(n - 1 - j) end;
        perform public.push_q(who, sp, 'oc|'||new.id||'|'||np, 'clock', 'You''re on the clock', lg||', round '||(r+1)||'. Make your pick.', url, now(), now() + interval '10 minutes');
        queued := true;
      end if;
    end if;
  end if;
  -- trades
  if jsonb_typeof(new.data->'trades') = 'object' then
    for t in select key, value from jsonb_each(new.data->'trades') loop
      continue when jsonb_typeof(t.value) <> 'object';
      ot := case when tg_op = 'UPDATE' then old.data->'trades'->t.key end;
      if t.value->>'status' = 'pending' and (ot is null or ot->>'status' is distinct from 'pending') then
        perform public.push_q(t.value->>'to', sp, 'to|'||new.id||'|'||t.key, 'trade', 'Trade offer', public.push_name(t.value->>'from')||' sent you a trade in '||lg||'.', url, now(), now() + interval '2 days');
        queued := true;
      elsif t.value->>'status' = 'accepted' and ot->>'status' = 'pending' then
        perform public.push_q(t.value->>'from', sp, 'ta|'||new.id||'|'||t.key, 'trade', 'Trade accepted', public.push_name(t.value->>'to')||' accepted your trade in '||lg||'.', url, now(), now() + interval '2 days');
        queued := true;
      end if;
    end loop;
  end if;
  if queued then perform public.push_wake(); end if;
  return new;
exception when others then
  return new;   -- never block a league save
end $$;

drop trigger if exists push_league_events on public.docs;
create trigger push_league_events after insert or update on public.docs
  for each row when (new.coll in ('groups','bb_groups')) execute function public.push_league_events();

-- matchup final: any member's app that sees a finished week reports every pairing once (first report wins)
-- p_rows: [{u, o, a, b}] = member, opponent, member's points, opponent's points
create or replace function public.push_results(p_sport text, p_gid text, p_week int, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text; g jsonb; x jsonb; lg text; a numeric; b numeric;
begin
  if me is null or p_sport not in ('fb','bb') or p_week not between 1 and 30 or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 40 then return; end if;
  select data into g from public.docs where coll = case when p_sport = 'bb' then 'bb_groups' else 'groups' end and id = p_gid;
  if g is null or not (g->'members' ? me) then return; end if;
  lg := left(coalesce(nullif(g->>'name',''),'your league'), 40);
  for x in select * from jsonb_array_elements(p_rows) loop
    continue when not (g->'members' ? (x->>'u')) or not (g->'members' ? (x->>'o'));
    a := round((x->>'a')::numeric, 1); b := round((x->>'b')::numeric, 1);
    perform public.push_q(x->>'u', p_sport, 'mf|'||p_gid||'|'||p_week, 'results',
      case when a > b then 'You won' when a < b then 'You lost' else 'You tied' end,
      'Week '||p_week||' in '||lg||': '||case when a > b then 'you beat ' when a < b then 'you lost to ' else 'you tied ' end||public.push_name(x->>'o')||', '||a||' to '||b||'.',
      case when p_sport = 'bb' then 'basketball.html#groups' else '#groups' end, now(), now() + interval '2 days');
  end loop;
  perform public.push_wake();
exception when others then null;
end $$;

-- waiver claim result: claims run at 3am Pacific and are replayed the same way in every member's app (js/05 wvRuns), so any member's
-- app reports each run's results once for everyone (first report wins). p_rows: [{u, id, won, n}] = member, claim id, won?, player name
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
    pn := left(regexp_replace(coalesce(x->>'n',''), '[^[:alnum:] .''-]', '', 'g'), 30);
    continue when pn = '';
    perform public.push_q(x->>'u', p_sport, 'wv|'||p_gid||'|'||left(x->>'id',60), 'waiver',
      case when (x->>'won')::boolean then 'Waiver claim won' else 'Waiver claim lost' end,
      lg||': '||case when (x->>'won')::boolean then 'you got '||pn||'.' else pn||' went to another team.' end,
      case when p_sport = 'bb' then 'basketball.html#groups' else '#groups' end, now(), now() + interval '1 day');
  end loop;
  perform public.push_wake();
exception when others then null;
end $$;

-- empty starter spot: the app reports its own lineups; the reminder goes 3 hours before the week's first kickoff (p_rows: [{g, w, e, at}])
create or replace function public.push_lineup(p_sport text, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text; x jsonb; g jsonb; k text; kick timestamptz; e int;
begin
  if me is null or p_sport not in ('fb','bb') or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 30 then return; end if;
  for x in select * from jsonb_array_elements(p_rows) loop
    select data into g from public.docs where coll = case when p_sport = 'bb' then 'bb_groups' else 'groups' end and id = x->>'g';
    continue when g is null or not (g->'members' ? me);
    k := 'lu|'||(x->>'g')||'|'||(x->>'w');
    e := coalesce((x->>'e')::int, 0);
    kick := to_timestamp((x->>'at')::bigint / 1000.0);
    if e <= 0 or kick < now() or kick > now() + interval '8 days' then
      delete from public.push_queue where uid = me::uuid and sport = p_sport and key = k;
    else
      delete from public.push_queue where uid = me::uuid and sport = p_sport and key = k;   -- refresh the count and time
      perform public.push_q(me, p_sport, k, 'lineup', 'Empty lineup spot',
        left(coalesce(nullif(g->>'name',''),'your league'),40)||': '||e||case when e = 1 then ' starter spot is' else ' starter spots are' end||' empty. Fill before kickoff.',
        case when p_sport = 'bb' then 'basketball.html#groups' else '#groups' end, kick - interval '3 hours', kick);
    end if;
  end loop;
exception when others then null;
end $$;

revoke all on function public.push_has_sub(text,text), public.push_q(text,text,text,text,text,text,text,timestamptz,timestamptz),
  public.push_name(text), public.push_wake(), public.push_league_events() from public, anon, authenticated;
revoke all on function public.push_results(text,text,int,jsonb), public.push_waivers(text,text,jsonb), public.push_lineup(text,jsonb) from public;
grant execute on function public.push_results(text,text,int,jsonb), public.push_waivers(text,text,jsonb), public.push_lineup(text,jsonb) to authenticated;

-- Sender schedule (needs the pg_cron and pg_net extensions: Database > Extensions). Replace <PROJECT> and <SECRET>
-- (<SECRET> = the PUSH_SECRET you gave the edge function). Run these two statements once:
--   insert into public.push_cfg(id,url,secret) values (1,'https://<PROJECT>.supabase.co/functions/v1/push-send','<SECRET>')
--     on conflict (id) do update set url = excluded.url, secret = excluded.secret;
--   select cron.schedule('push-send', '* * * * *', $$select public.push_wake()$$);
