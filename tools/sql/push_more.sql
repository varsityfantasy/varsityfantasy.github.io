-- Varsity phone alerts, round 2 (Dec 9 2026, owner). APPLIED to the live project Dec 9. Run AFTER push.sql and push_league.sql. Safe to run more than once.
-- Adds: draft in 1 hour, someone joined your league, chat @mention (league docs); wager offered/accepted/declined and
-- gifts received (picks docs); transfer portal outbid/sold/won (tp_listings); card trade offer/accepted/declined (tp_trades);
-- push_mine() so the app can schedule its own reminders (free pack, streak); matchup final now also says how your wager went.
-- Every trigger swallows its own errors, so an alert can never block a save. Only people with a saved phone get rows (push_q).

-- ---------- league docs: draft in 1 hour, new team, chat mention ----------
create or replace function public.push_league_more() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sp text := case when new.coll = 'bb_groups' then 'bb' else 'fb' end;
  url text := case when new.coll = 'bb_groups' then 'basketball.html#groups' else '#groups' end;
  lg text := left(coalesce(nullif(new.data->>'name',''), 'your league'), 40);
  mem jsonb := coalesce(new.data->'members','{}'::jsonb);
  omem jsonb := case when tg_op = 'UPDATE' then coalesce(old.data->'members','{}'::jsonb) else '{}'::jsonb end;
  ns text := new.data->'draft'->>'sched';
  os text := case when tg_op = 'UPDATE' then old.data->'draft'->>'sched' end;
  ds text := coalesce(new.data->'draft'->>'status','');
  at timestamptz; u text; m text; n int; c record; t text; nm text; queued boolean := false;
begin
  if ns ~ '^[0-9]{12,14}$' then at := to_timestamp(ns::bigint / 1000.0); end if;
  -- draft in 1 hour: (re)queued for every member when the time is set or moved; the app shows the live countdown
  if ns is distinct from os then
    delete from public.push_queue where key like 'dh|' || new.id || '|%';
    if at is not null and at > now() + interval '1 hour' and ds not in ('live','done') then
      for u in select jsonb_object_keys(mem) loop
        perform public.push_q(u, sp, 'dh|'||new.id||'|'||ns, 'clock', 'Draft in 1 hour',
          lg||' drafts at '||to_char(at at time zone 'America/Los_Angeles','FMHH12:MI am')||'. Open Varsity for the countdown.', url, at - interval '1 hour', at);
      end loop;
    end if;
  end if;
  -- someone joined (before the draft): tell everyone already in; a newcomer also gets the draft reminder
  if ds not in ('live','done') and tg_op = 'UPDATE' then
    n := (select count(*) from jsonb_object_keys(mem));
    for u in select k from jsonb_object_keys(mem) as k where not (omem ? k) loop
      for m in select jsonb_object_keys(mem) loop
        continue when m = u;
        perform public.push_q(m, sp, 'jn|'||new.id||'|'||u, 'league', 'New team in '||lg, public.push_name(u)||' joined. '||n||' teams so far.', url, now(), now() + interval '1 day');
        queued := true;
      end loop;
      if at is not null and at > now() + interval '1 hour' then
        perform public.push_q(u, sp, 'dh|'||new.id||'|'||ns, 'clock', 'Draft in 1 hour',
          lg||' drafts at '||to_char(at at time zone 'America/Los_Angeles','FMHH12:MI am')||'. Open Varsity for the countdown.', url, at - interval '1 hour', at);
      end if;
    end loop;
  end if;
  -- chat: "@Name" in a new message
  if tg_op = 'UPDATE' and jsonb_typeof(new.data->'chat') = 'object' then
    for c in select key, value from jsonb_each(new.data->'chat') loop
      continue when coalesce(old.data->'chat','{}'::jsonb) ? c.key or jsonb_typeof(c.value) <> 'object' or coalesce(c.value->>'k','') = 'tx';
      t := coalesce(c.value->>'t','');
      continue when position('@' in t) = 0;
      for m in select jsonb_object_keys(mem) loop
        continue when m = c.value->>'u';
        nm := (select data->>'name' from public.docs where coll = 'profiles' and id = m limit 1);
        continue when coalesce(nm,'') = '' or position('@'||lower(nm) in lower(t)) = 0;
        perform public.push_q(m, sp, 'cm|'||new.id||'|'||c.key, 'chat', 'Mentioned in '||lg, public.push_name(c.value->>'u')||': '||left(t,140), url, now(), now() + interval '1 day');
        queued := true;
      end loop;
    end loop;
  end if;
  if queued then perform public.push_wake(); end if;
  return new;
exception when others then return new;
end $$;

drop trigger if exists push_league_more on public.docs;
create trigger push_league_more after insert or update on public.docs
  for each row when (new.coll in ('groups','bb_groups')) execute function public.push_league_more();

-- ---------- picks docs: wagers and gifts ----------
create or replace function public.push_picks_events() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  sp text := case when new.coll = 'bb_picks' then 'bb' else 'fb' end;
  url text := case when new.coll = 'bb_picks' then 'basketball.html' else '' end;
  gcoll text := case when new.coll = 'bb_picks' then 'bb_groups' else 'groups' end;
  ow jsonb; og jsonb; x record; lg text; me text := new.id; who text; queued boolean := false; amt text;
begin
  if (new.data->'lgw') is not distinct from (case when tg_op = 'UPDATE' then old.data->'lgw' end)
     and (new.data->'gft') is not distinct from (case when tg_op = 'UPDATE' then old.data->'gft' end) then return new; end if;
  ow := case when tg_op = 'UPDATE' then coalesce(old.data->'lgw','{}'::jsonb) else '{}'::jsonb end;
  og := case when tg_op = 'UPDATE' then coalesce(old.data->'gft','{}'::jsonb) else '{}'::jsonb end;
  who := public.push_name(new.id);
  if jsonb_typeof(new.data->'lgw') = 'object' then
    for x in select key, value from jsonb_each(new.data->'lgw') loop
      continue when jsonb_typeof(x.value) <> 'object' or (ow->x.key->>'k') is not distinct from (x.value->>'k') or coalesce(x.value->>'o','') = '';
      lg := left(coalesce(nullif((select data->>'name' from public.docs where coll = gcoll and id = split_part(x.key,'|',1)),''),'your league'),40);
      amt := coalesce(x.value->>'a','');
      if x.value->>'k' = 'p' then
        perform public.push_q(x.value->>'o', sp, 'wo|'||x.key||'|'||me, 'wager', 'Wager offer',
          who||' offered a '||amt||'-token wager on week '||split_part(x.key,'|',2)||' in '||lg||'.', url||'#groups', now(), now() + interval '3 days');
      elsif x.value->>'k' = 'y' then
        perform public.push_q(x.value->>'o', sp, 'wy|'||x.key||'|'||me, 'wager', 'Wager on', who||' accepted your '||amt||'-token wager in '||lg||'.', url||'#groups', now(), now() + interval '3 days');
      elsif x.value->>'k' = 'n' then
        perform public.push_q(x.value->>'o', sp, 'wn|'||x.key||'|'||me, 'wager', 'Wager declined', who||' declined your wager in '||lg||'.', url||'#groups', now(), now() + interval '3 days');
      else continue;
      end if;
      queued := true;
    end loop;
  end if;
  if jsonb_typeof(new.data->'gft') = 'object' then
    for x in select key, value from jsonb_each(new.data->'gft') loop
      continue when og ? x.key or jsonb_typeof(x.value) <> 'object' or coalesce(x.value->>'to','') in ('', me);
      perform public.push_q(x.value->>'to', sp, 'gf|'||me||'|'||x.key, 'cards', 'Gift from '||left(who,30),
        case when x.value ? 'a' then who||' sent you '||(x.value->>'a')||' tokens.' else who||' sent you an item. It’s in your Locker.' end
        ||case when coalesce(x.value->>'m','') <> '' then ' "'||left(x.value->>'m',80)||'"' else '' end, url, now(), now() + interval '3 days');
      queued := true;
    end loop;
  end if;
  if queued then perform public.push_wake(); end if;
  return new;
exception when others then return new;
end $$;

drop trigger if exists push_picks_events on public.docs;
create trigger push_picks_events after insert or update on public.docs
  for each row when (new.coll in ('picks','bb_picks')) execute function public.push_picks_events();

-- ---------- transfer portal auctions ----------
create or replace function public.push_tp_listing() returns trigger
language plpgsql security definer set search_path = public as $$
declare sp text := case when new.pre = 'bb_' then 'bb' else 'fb' end; url text := case when new.pre = 'bb_' then 'basketball.html' else '' end; q boolean := false;
begin
  if new.status = 'open' and old.bidder is not null and new.bidder is distinct from old.bidder and old.bidder <> coalesce(new.bidder,'') then
    perform public.push_q(old.bidder, sp, 'tpo|'||new.id||'|'||coalesce(new.bid,0), 'cards', 'You were outbid',
      'The top bid on a card you wanted is now '||coalesce(new.bid,0)||' tokens. Bid again before it ends.', url, now(), new.ends_at);
    q := true;
  end if;
  if new.status = 'sold' and old.status is distinct from 'sold' then
    perform public.push_q(new.seller, sp, 'tps|'||new.id, 'cards', 'Your card sold', 'It went for '||coalesce(new.bid, new.buy_now, 0)||' tokens.', url, now(), now() + interval '2 days');
    if new.bidder is not null then
      perform public.push_q(new.bidder, sp, 'tpw|'||new.id, 'cards', 'You got the card', 'It’s in your Locker now.', url, now(), now() + interval '2 days');
    end if;
    q := true;
  end if;
  if q then perform public.push_wake(); end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists push_tp_listing on public.tp_listings;
create trigger push_tp_listing after update on public.tp_listings for each row execute function public.push_tp_listing();

-- ---------- card trades ----------
create or replace function public.push_tp_trade() returns trigger
language plpgsql security definer set search_path = public as $$
declare sp text := case when new.pre = 'bb_' then 'bb' else 'fb' end; url text := case when new.pre = 'bb_' then 'basketball.html' else '' end;
begin
  if tg_op = 'INSERT' then
    perform public.push_q(new.to_uid, sp, 'cto|'||new.id, 'cards', 'Card trade offer', public.push_name(new.from_uid)||' wants to trade cards with you.', url, now(), now() + interval '7 days');
  elsif new.status is distinct from old.status and new.status in ('accepted','declined') then
    perform public.push_q(new.from_uid, sp, 'ctr|'||new.id, 'cards', case when new.status = 'accepted' then 'Card trade accepted' else 'Card trade declined' end,
      public.push_name(new.to_uid)||case when new.status = 'accepted' then ' accepted your card trade.' else ' turned down your card trade. Your card is back.' end, url, now(), now() + interval '2 days');
  else return new;
  end if;
  perform public.push_wake();
  return new;
exception when others then return new;
end $$;
drop trigger if exists push_tp_trade on public.tp_trades;
create trigger push_tp_trade after insert or update on public.tp_trades for each row execute function public.push_tp_trade();

-- ---------- the app schedules its own reminders (free pack ready, streak about to end) ----------
-- p_rows: [{k, c, ti, bo, at, ex}]: key (per person), category, title, body, send time and expiry (ms). A row with no "at" cancels that key.
create or replace function public.push_mine(p_sport text, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text; x jsonb; k text;
begin
  if me is null or p_sport not in ('fb','bb') or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 8 then return; end if;
  for x in select * from jsonb_array_elements(p_rows) loop
    continue when coalesce(x->>'c','') not in ('daily') or coalesce(x->>'k','') !~ '^[a-z0-9_|-]{1,40}$';
    k := 'me|'||(x->>'k');
    delete from public.push_queue where uid = me::uuid and sport = p_sport and key = k;
    continue when coalesce(x->>'at','') !~ '^[0-9]{12,14}$' or coalesce(x->>'ex','') !~ '^[0-9]{12,14}$';
    continue when to_timestamp((x->>'at')::bigint/1000.0) > now() + interval '8 days';
    perform public.push_q(me, p_sport, k, x->>'c', left(coalesce(x->>'ti',''),60), left(coalesce(x->>'bo',''),180),
      case when p_sport = 'bb' then 'basketball.html' else '' end, to_timestamp((x->>'at')::bigint/1000.0), to_timestamp((x->>'ex')::bigint/1000.0));
  end loop;
exception when others then null;
end $$;

-- ---------- matchup final: add the wager result ----------
create or replace function public.push_results(p_sport text, p_gid text, p_week int, p_rows jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me text := auth.uid()::text; g jsonb; x jsonb; lg text; a numeric; b numeric; pc text; wk text; w1 jsonb; w2 jsonb; amt text; extra text;
begin
  if me is null or p_sport not in ('fb','bb') or p_week not between 1 and 30 or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 40 then return; end if;
  select data into g from public.docs where coll = case when p_sport = 'bb' then 'bb_groups' else 'groups' end and id = p_gid;
  if g is null or not (g->'members' ? me) then return; end if;
  lg := left(coalesce(nullif(g->>'name',''),'your league'), 40);
  pc := case when p_sport = 'bb' then 'bb_picks' else 'picks' end; wk := p_gid||'|'||p_week;
  for x in select * from jsonb_array_elements(p_rows) loop
    continue when not (g->'members' ? (x->>'u')) or not (g->'members' ? (x->>'o'));
    a := round((x->>'a')::numeric, 1); b := round((x->>'b')::numeric, 1);
    w1 := (select data->'lgw'->wk from public.docs where coll = pc and id = x->>'u');
    w2 := (select data->'lgw'->wk from public.docs where coll = pc and id = x->>'o');
    extra := '';
    if w1->>'o' = x->>'o' and w2->>'o' = x->>'u' and ((w1->>'k' = 'p' and w2->>'k' = 'y') or (w1->>'k' = 'y' and w2->>'k' = 'p')) then
      amt := coalesce(case when w1->>'k' = 'p' then w1->>'a' else w2->>'a' end, '');
      extra := case when a > b then ' You won the '||amt||'-token wager.' when a < b then ' You lost the '||amt||'-token wager.' else ' Wager returned.' end;
    end if;
    perform public.push_q(x->>'u', p_sport, 'mf|'||p_gid||'|'||p_week, 'results',
      case when a > b then 'You won' when a < b then 'You lost' else 'You tied' end,
      'Week '||p_week||' in '||lg||': '||case when a > b then 'you beat ' when a < b then 'you lost to ' else 'you tied ' end||public.push_name(x->>'o')||', '||a||' to '||b||'.'||extra,
      case when p_sport = 'bb' then 'basketball.html#groups' else '#groups' end, now(), now() + interval '2 days');
  end loop;
  perform public.push_wake();
exception when others then null;
end $$;

revoke all on function public.push_league_more(), public.push_picks_events(), public.push_tp_listing(), public.push_tp_trade() from public, anon, authenticated;
revoke all on function public.push_mine(text,jsonb) from public;
grant execute on function public.push_mine(text,jsonb) to authenticated;
