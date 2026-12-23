-- Varsity: security lockdown. APPLIED to the live project Dec 23, 2026 (migration security_lockdown). Safe to run again.
-- Undo: tools/sql/security_lockdown_undo.sql. Tests: tools/sql/tests/security_lockdown_test.sh (local database, made-up players).
-- Works with the app versions people already have (website and iPhone): the rules sit on the server and need no app update.
begin;
set local lock_timeout = '5s';

-- ---------------------------------------------------------------------------------------------------------------------
-- 1. Admin. Before: any account, and anybody signed out, could try the admin PIN, 5 tries per 15 minutes, and many tries sent
--    at the same moment were not counted. Now: only accounts on the admin list may try it while signed in; signed out gets 5 tries
--    per 15 minutes and 10 per day for everybody together; tries are taken one at a time. The two paths are counted apart, so a
--    stranger who uses up the signed-out tries does not lock a listed admin out.
create table if not exists public.admin_accounts (uid uuid primary key references auth.users(id) on delete cascade, note text, added_at timestamptz not null default now());
alter table public.admin_accounts enable row level security;
revoke all on public.admin_accounts from public, anon, authenticated;
insert into public.admin_accounts(uid, note) select uid, username from public.admin_sessions where expires_at > now() on conflict do nothing;

create or replace function public.is_admin_account() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.admin_accounts a where a.uid = auth.uid()) $$;

-- a session alone is not enough any more: the account must still be on the list
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.admin_sessions s join public.admin_accounts a on a.uid = s.uid where s.uid = auth.uid() and s.expires_at > now()) $$;

create or replace function public.admin_pin_try(p_pin text, p_who uuid) returns text language plpgsql security definer set search_path to 'public', 'extensions' as $$
begin
  perform pg_advisory_xact_lock(hashtext('varsity-admin-pin'));   -- one try at a time, so tries sent together are all counted
  if (select count(*) from public.admin_attempts where uid = p_who and at > now() - interval '15 minutes') >= 5
     or (select count(*) from public.admin_attempts where uid = p_who and at > now() - interval '24 hours') >= 10 then return 'locked'; end if;
  if exists (select 1 from public.admin_secret where pin_hash = extensions.crypt(regexp_replace(coalesce(p_pin,''),'\D','','g'), pin_hash)) then return 'ok'; end if;
  insert into public.admin_attempts(uid) values (p_who);
  return 'wrong';
end $$;
revoke all on function public.admin_pin_try(text, uuid) from public, anon, authenticated;
grant execute on function public.admin_pin_try(text, uuid) to service_role;

create or replace function public.admin_verify_pin(p_pin text) returns text language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin_account() then return 'denied'; end if;
  return public.admin_pin_try(p_pin, auth.uid());
end $$;

-- the edge function's own check (signed out): same function name as before, so the live function is covered from the first second
create or replace function public.admin_pin_ok(p_pin text) returns boolean language sql security definer set search_path to 'public' as $$
  select public.admin_pin_try(p_pin, '00000000-0000-0000-0000-000000000000'::uuid) = 'ok' $$;
revoke all on function public.admin_pin_ok(text) from public, anon, authenticated;
grant execute on function public.admin_pin_ok(text) to service_role;
revoke all on function public.admin_pin_check(text) from public, anon, authenticated;   -- the old PIN check, not used by the app

-- ---------------------------------------------------------------------------------------------------------------------
-- 2. Reading. Before: anyone on the internet could read every profile, league, league chat, invite code, gift note and lineup with no login.
--    Now: nothing without a login, and a league (chat, code, trades) only for its own members and admins.
create or replace function public.lg_mine(p_coll text, p_id text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.docs where coll = p_coll and id = p_id
    and (data->>'ownerId' = auth.uid()::text or data->'members'->>(auth.uid()::text) is not null)) $$;
revoke all on function public.lg_mine(text, text) from public, anon;
grant execute on function public.lg_mine(text, text) to authenticated;

drop policy if exists "read app data" on public.docs;
create policy "read app data" on public.docs for select to authenticated using (
  coll in ('profiles','games','verified','lineups','queue','picks','bb_games','bb_verified','bb_lineups','bb_queue','bb_picks')
  or coll = 'data/users/' || (select auth.uid())::text or coll = 'bb_data/users/' || (select auth.uid())::text);
drop policy if exists "read own leagues" on public.docs;
create policy "read own leagues" on public.docs for select to authenticated using (
  coll in ('groups','fgroups','bb_groups','bb_fgroups')
  and (data->>'ownerId' = (select auth.uid())::text
    or data->'members'->>((select auth.uid())::text) is not null
    -- the row must still be readable at the moment you leave, or the database refuses the save: kept for one minute (see lg_member_guard)
    or (data->'left'->>((select auth.uid())::text))::bigint > (extract(epoch from now())*1000)::bigint - 60000));
drop policy if exists "read mocks" on public.docs;
create policy "read mocks" on public.docs for select to authenticated using (coll = 'mocks');
-- (admins keep reading everything through "write own docs", which includes is_admin())
drop policy if exists "write own docs" on public.docs;
create policy "write own docs" on public.docs for all to authenticated
  using ((coll in ('profiles','games','lineups','queue','picks','bb_games','bb_lineups','bb_queue','bb_picks') and id = (select auth.uid())::text)
    or coll = 'data/users/' || (select auth.uid())::text or coll = 'bb_data/users/' || (select auth.uid())::text or (select public.is_admin()))
  with check ((coll in ('profiles','games','lineups','queue','picks','bb_games','bb_lineups','bb_queue','bb_picks') and id = (select auth.uid())::text)
    or coll = 'data/users/' || (select auth.uid())::text or coll = 'bb_data/users/' || (select auth.uid())::text or (select public.is_admin()));
-- a save of a whole league counts as an insert first, so without this only the commissioner could do it (a member could not leave)
drop policy if exists "resave league" on public.docs;
create policy "resave league" on public.docs for insert to authenticated
  with check (coll in ('groups','fgroups','bb_groups','bb_fgroups') and public.lg_mine(coll, id));

-- ---------------------------------------------------------------------------------------------------------------------
-- 3. Text. Before: a few screens print saved values as they are, so a player could save a gift or a league move holding code that
--    runs on somebody else's phone and takes over the account. Now: code-like characters are swapped for look-alikes when saved.
create or replace function public.doc_txt(s text) returns text language sql immutable set search_path to 'public' as $$
  select case when s ~ '[<"]' then
    case when position('=' in s) > 0 then replace(regexp_replace(s, '<(?![0-9 ])', '‹', 'g'), '"', '”') else regexp_replace(s, '<(?![0-9 ])', '‹', 'g') end
  else s end $$;
create or replace function public.doc_clean(v jsonb) returns jsonb language plpgsql immutable set search_path to 'public' as $$
begin
  case jsonb_typeof(v)
    when 'object' then return coalesce((select jsonb_object_agg(public.doc_txt(k), public.doc_clean(x)) from jsonb_each(v) e(k, x)), '{}'::jsonb);
    when 'array' then return coalesce((select jsonb_agg(public.doc_clean(x) order by i) from jsonb_array_elements(v) with ordinality e(x, i)), '[]'::jsonb);
    when 'string' then return to_jsonb(public.doc_txt(v #>> '{}'));
    else return v;
  end case;
end $$;
create or replace function public.docs_clean() returns trigger language plpgsql set search_path to 'public' as $$
declare t text;
begin
  if current_user not in ('authenticated','anon') then return new; end if;
  t := new.data::text;
  if jsonb_typeof(new.data) <> 'object' then raise exception 'bad data' using errcode = '22023'; end if;
  if length(t) > (case when new.coll = 'profiles' then 100000 when new.coll like '%data/users/%' then 3000000 else 1500000 end) then
    raise exception 'too much data' using errcode = '22023'; end if;   -- every app downloads these, so one giant entry would slow everybody
  if t ~ '<|\\"' and not public.is_admin() then new.data := public.doc_clean(new.data); end if;
  return new;
end $$;
drop trigger if exists a_docs_clean on public.docs;
create trigger a_docs_clean before insert or update on public.docs for each row execute function public.docs_clean();

-- ---------------------------------------------------------------------------------------------------------------------
-- 4. Leagues. Before: any member could rewrite the whole league: make themselves commissioner, kick teams, write chat as another player,
--    accept trades and make draft picks for others; and anyone could start a league with strangers in it and send them phone alerts.
--    Now: the server only keeps the changes that person may make. Anything else is dropped quietly and the rest still saves.
create or replace function public.lg_member_guard() returns trigger language plpgsql set search_path to 'public' as $$
declare me text := auth.uid()::text; now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
  o jsonb; n jsonb := new.data; r jsonb; own boolean; k text; v jsonb; ov jsonb; m jsonb; om jsonb; lf jsonb; c jsonb; d jsonb; od jsonb; nd jsonb; cnt int; tm int; who text; heir text;
begin
  if current_user not in ('authenticated','anon') or public.is_admin() then return new; end if;   -- the server's own functions and admins
  if tg_op = 'INSERT' then
    if public.lg_mine(new.coll, new.id) then   -- a whole-league save: checked in the update that follows; if you are leaving, the row stays readable for that moment
      if (n->'members'->>me) is null then new.data := jsonb_set(n, '{left}', jsonb_build_object(me, now_ms)); end if;
      return new;
    end if;
    new.data := (n - array['chat','trades','tx','left']) || jsonb_build_object('members', jsonb_build_object(me, now_ms));
    return new;
  end if;
  o := old.data; own := coalesce(o->>'ownerId','') = me;
  r := (case when own then n else o end) - array['left'];

  -- members: you can take yourself out; the commissioner can take teams out; nobody can put anybody in (that is join_league's job)
  om := case when jsonb_typeof(o->'members') = 'object' then o->'members' else '{}'::jsonb end; m := '{}'::jsonb; lf := '{}'::jsonb;
  for k, v in select * from jsonb_each(om) loop
    continue when jsonb_typeof(v) = 'null';
    if (own or k = me) and jsonb_typeof(n->'members') = 'object' and (n->'members'->>k) is null then lf := lf || jsonb_build_object(k, now_ms);
    else m := m || jsonb_build_object(k, v); end if;
  end loop;
  r := jsonb_set(r, '{members}', m);
  if lf <> '{}'::jsonb then r := jsonb_set(r, '{left}', lf); end if;

  -- commissioner: only a current member, handed over by the commissioner
  if own then
    heir := n->>'ownerId';
    if heir is null or not (m ? heir) then heir := case when m ? me then me else (select e.key from jsonb_each_text(m) e order by e.value limit 1) end; end if;
    r := jsonb_set(r, '{ownerId}', to_jsonb(coalesce(heir, me)));
    r := case when o ? 'cb' then jsonb_set(r, '{cb}', o->'cb') else r - 'cb' end;   -- who gets the invite tokens
    if o ? 'code' then r := jsonb_set(r, '{code}', o->'code'); end if;
  end if;

  -- chat: a new message only in your own name; you delete your own (the commissioner any); reactions are your own
  c := case when jsonb_typeof(o->'chat') = 'object' then o->'chat' else '{}'::jsonb end;
  if jsonb_typeof(n->'chat') = 'object' then
    for k, v in select * from jsonb_each(n->'chat') loop
      ov := c->k; continue when v is not distinct from ov;
      if ov is null then
        -- (somebody else's message that is not in the league any more was removed by an admin or with an account: an old copy cannot bring it back)
        if jsonb_typeof(v) = 'object' and v->>'u' = me and length(coalesce(v->>'t','')) between 1 and 2000 then c := c || jsonb_build_object(k, v - 'r'); end if;
      elsif jsonb_typeof(ov) <> 'object' then null;   -- deleted stays deleted
      elsif jsonb_typeof(v) = 'null' then if ov->>'u' = me or own then c := jsonb_set(c, array[k], 'null'::jsonb); end if;
      elsif jsonb_typeof(v->'r') = 'object' and (v->'r') ? me then
        c := jsonb_set(c, array[k,'r'], (case when jsonb_typeof(ov->'r') = 'object' then ov->'r' else '{}'::jsonb end) || jsonb_build_object(me, v->'r'->me));
      end if;
    end loop;
  end if;
  if c <> '{}'::jsonb or o ? 'chat' then r := jsonb_set(r, '{chat}', c); end if;

  -- moves list: only added to, in your own name
  c := case when jsonb_typeof(o->'tx') = 'object' then o->'tx' else '{}'::jsonb end;
  if jsonb_typeof(n->'tx') = 'object' then
    for k, v in select * from jsonb_each(n->'tx') loop
      if not (c ? k) and jsonb_typeof(v) = 'object' and coalesce(v->>'k','') ~ '^[a-z]{1,12}$' and v->>'by' = me and (own or v->>'k' <> 'commish') then
        c := c || jsonb_build_object(k, v); end if;
    end loop;
  end if;
  if c <> '{}'::jsonb or o ? 'tx' then r := jsonb_set(r, '{tx}', c); end if;

  -- trades: you offer your own, only the team it was sent to answers it; the commissioner can undo a finished one or cancel a pending one
  c := case when jsonb_typeof(o->'trades') = 'object' then o->'trades' else '{}'::jsonb end;
  if jsonb_typeof(n->'trades') = 'object' then
    for k, v in select * from jsonb_each(n->'trades') loop
      ov := c->k; continue when v is not distinct from ov or jsonb_typeof(v) <> 'object';
      if ov is null then
        if v->>'status' = 'pending' and v->>'from' = me and m ? coalesce(v->>'to','') and v->>'to' <> me then c := c || jsonb_build_object(k, v);
        elsif own and v->>'status' = 'accepted' and o->'trades'->(v->>'rv')->>'status' = 'accepted'
          and v->>'from' = o->'trades'->(v->>'rv')->>'from' and v->>'to' = o->'trades'->(v->>'rv')->>'to' then c := c || jsonb_build_object(k, v || jsonb_build_object('by', me));
        end if;
      elsif ov->>'status' = 'pending' and v->>'status' is distinct from 'pending' then
        if ov->>'to' = me and v->>'status' in ('accepted','declined','countered') then
          c := jsonb_set(c, array[k], ov || (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(v) e where e.key in ('status','w','at','fc','tc','td')));
        elsif (ov->>'from' = me or own) and v->>'status' = 'cancelled' then c := jsonb_set(c, array[k,'status'], '"cancelled"');
        end if;
      elsif own and v ? 'rvId' and not (ov ? 'rvId') then
        c := jsonb_set(c, array[k], ov || jsonb_build_object('rvId', v->'rvId', 'rvBy', me, 'rvAt', now_ms));
      end if;
    end loop;
  end if;
  if c <> '{}'::jsonb or o ? 'trades' then r := jsonb_set(r, '{trades}', c); end if;

  -- draft: a member claims a slot, turns autopick on, and picks when it is their turn; a pick that is made stays made
  od := case when jsonb_typeof(o->'draft') = 'object' then o->'draft' else '{}'::jsonb end;
  nd := case when jsonb_typeof(n->'draft') = 'object' then n->'draft' else '{}'::jsonb end;
  if own then
    if od->>'status' = 'live' and jsonb_typeof(od->'picks') = 'object' then
      r := jsonb_set(r, '{draft}', nd || jsonb_build_object('status', coalesce(nd->'status', od->'status'),
        'picks', (case when jsonb_typeof(nd->'picks') = 'object' then nd->'picks' else '{}'::jsonb end) || (od->'picks'))); end if;
  elsif nd <> '{}'::jsonb then
    d := od;
    if jsonb_typeof(nd->'auto') = 'object' and (nd->'auto') ? me then
      d := d || jsonb_build_object('auto', (case when jsonb_typeof(d->'auto') = 'object' then d->'auto' else '{}'::jsonb end) || jsonb_build_object(me, nd->'auto'->me)); end if;
    if od->>'status' is null and coalesce(od->>'olock','') = '' and jsonb_typeof(nd->'slots') = 'object' and (nd->'slots') ? me then
      d := d || jsonb_build_object('slots', (case when jsonb_typeof(d->'slots') = 'object' then d->'slots' else '{}'::jsonb end) || jsonb_build_object(me, nd->'slots'->me)); end if;
    if od->>'status' = 'live' and coalesce(od->>'paused','') = '' and jsonb_typeof(od->'order') = 'array' and jsonb_array_length(od->'order') > 0 and jsonb_typeof(nd->'picks') = 'object' then
      c := case when jsonb_typeof(od->'picks') = 'object' then od->'picks' else '{}'::jsonb end;
      cnt := (select count(*) from jsonb_object_keys(c)); tm := jsonb_array_length(od->'order');
      who := case when (cnt/tm) % 2 = 0 then od->'order'->>(cnt % tm) else od->'order'->>(tm - 1 - cnt % tm) end;
      v := nd->'picks'->(cnt::text);
      if who = me and not (c ? cnt::text) and jsonb_typeof(v) = 'object' and v->>'uid' = me then
        d := d || jsonb_build_object('picks', c || jsonb_build_object(cnt::text, v)); end if;
    end if;
    if d <> '{}'::jsonb then r := jsonb_set(r, '{draft}', d); end if;
  end if;
  new.data := r;
  return new;
end $$;
drop trigger if exists lg_member_guard on public.docs;
create trigger lg_member_guard before insert or update on public.docs for each row
  when (new.coll in ('groups','fgroups','bb_groups','bb_fgroups')) execute function public.lg_member_guard();

-- the league's own size (not only 32) is kept, and two people cannot take the last spot at the same moment
create or replace function public.join_league(p_coll text, p_code text, p_buy integer) returns text language plpgsql security definer set search_path to 'public' as $$
declare v_id text; v_members jsonb; v_buy int; v_size text; v_cap int;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if p_coll not in ('groups','fgroups','bb_groups','bb_fgroups') then raise exception 'bad collection'; end if;
  select id, coalesce(data->'members','{}'::jsonb), public.league_buy_of(data), data->>'size' into v_id, v_members, v_buy, v_size
    from public.docs where coll = p_coll and data->>'code' = upper(trim(coalesce(p_code,''))) limit 1 for update;
  if v_id is null then return null; end if;
  if v_members->>(auth.uid()::text) is not null then return v_id; end if;
  if v_buy > 0 and coalesce(p_buy,0) <> v_buy then raise exception 'buy-in % not accepted', v_buy using errcode = 'P0001'; end if;
  v_cap := case when v_size ~ '^[0-9]{1,3}$' and v_size::int > 0 then v_size::int end;
  if p_coll in ('groups','bb_groups') then v_cap := least(coalesce(v_cap, 32), 32); end if;
  if v_cap is not null and (select count(*) from jsonb_each_text(v_members) e where e.value is not null) >= v_cap then raise exception 'league full' using errcode = 'P0001'; end if;
  update public.docs set data = public.jsonb_deep_merge(data, jsonb_build_object('members', jsonb_build_object(auth.uid()::text, (extract(epoch from now())*1000)::bigint))), updated_at = now()
   where coll = p_coll and id = v_id;
  return v_id;
end $$;

-- mock drafts: before, any signed-in person could rewrite anybody's. Now you join, and members add picks; the rest is the host's.
create or replace function public.mock_guard() returns trigger language plpgsql set search_path to 'public' as $$
declare me text := auth.uid()::text; o jsonb := old.data; n jsonb := new.data; r jsonb; m jsonb; p jsonb; cap int;
begin
  if current_user not in ('authenticated','anon') or public.is_admin() then return new; end if;
  m := case when jsonb_typeof(o->'members') = 'object' then o->'members' else '{}'::jsonb end;
  p := case when jsonb_typeof(o->'picks') = 'object' then o->'picks' else '{}'::jsonb end;
  r := case when o->>'ownerId' = me then n || jsonb_build_object('ownerId', me) else o end;
  cap := case when o->>'size' ~ '^[0-9]{1,2}$' then (o->>'size')::int else 32 end;
  if not (m ? me) and jsonb_typeof(n->'members') = 'object' and (n->'members') ? me and o->>'status' = 'lobby' and (select count(*) from jsonb_object_keys(m)) < cap then
    m := m || jsonb_build_object(me, n->'members'->me); end if;
  if m ? me and o->>'status' = 'live' and jsonb_typeof(n->'picks') = 'object' then p := (n->'picks') || p; end if;
  new.data := r || jsonb_build_object('members', m, 'picks', p);
  return new;
end $$;
drop trigger if exists mock_guard on public.docs;
create trigger mock_guard before update on public.docs for each row when (new.coll = 'mocks') execute function public.mock_guard();

-- ---------------------------------------------------------------------------------------------------------------------
-- 5. Tokens, gifts and Wrapped rewards. Before: a "gift" of minus tokens took tokens from another player; sent gifts could be taken back;
--    a Wrapped gift link could be claimed ahead of the friend by faking the time; a banned account could lift its own ban.
create or replace function public.wr_can_claim(p_coll text, p_code text, p_by text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select p_by <> auth.uid()::text
    and exists (select 1 from public.docs where coll = p_coll and id = p_by and data->'wr'->'g' ? p_code)
    and not exists (select 1 from public.docs where coll = p_coll and data->'wr'->'c'->>'code' = p_code)
    and (select count(*) from public.docs where coll = p_coll and data->'wr'->'c'->>'by' = p_by) < 10 $$;
revoke all on function public.wr_can_claim(text, text, text) from public, anon;
grant execute on function public.wr_can_claim(text, text, text) to authenticated;
create or replace function public.picks_exist(p_coll text, p_id text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.docs where coll = p_coll and id = p_id) $$;
revoke all on function public.picks_exist(text, text) from public, anon;
grant execute on function public.picks_exist(text, text) to authenticated;

create or replace function public.picks_guard() returns trigger language plpgsql set search_path to 'public' as $$
declare me text := auth.uid()::text; now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
  o jsonb := '{}'::jsonb; n jsonb := new.data; g jsonb; w jsonb; ow jsonb; nw jsonb; k text; v jsonb; amt numeric;
begin
  if current_user not in ('authenticated','anon') or public.is_admin() then return new; end if;
  if tg_op = 'UPDATE' then o := old.data; elsif public.picks_exist(new.coll, new.id) then return new; end if;   -- whole save of an existing entry: checked in the update
  -- only admins ban and unban
  n := case when o ? 'ban' then jsonb_set(n, '{ban}', o->'ban') else n - 'ban' end;
  -- tokens from the Transfer Portal are only moved by the Portal itself
  if jsonb_typeof(n->'inv') = 'object' then
    n := jsonb_set(n, '{inv}', case when jsonb_typeof(o->'inv') = 'object' and (o->'inv') ? 'tp' then (n->'inv') || jsonb_build_object('tp', o->'inv'->'tp') else (n->'inv') - 'tp' end);
  end if;
  -- gifts: whole, positive amounts, to somebody else; a sent gift stays sent
  g := case when jsonb_typeof(o->'gft') = 'object' then o->'gft' else '{}'::jsonb end;
  if jsonb_typeof(n->'gft') = 'object' then
    for k, v in select * from jsonb_each(n->'gft') loop
      continue when g ? k or jsonb_typeof(v) <> 'object' or coalesce(v->>'to','') !~ '^[0-9a-f-]{36}$' or v->>'to' = me;
      if jsonb_typeof(v->'a') = 'number' and not (v ? 'i') then
        amt := (v->>'a')::numeric; continue when amt < 1 or amt > 1000000 or amt <> trunc(amt);
      elsif not (jsonb_typeof(v->'i') = 'string' and v->>'i' ~ '^[A-Za-z0-9_:.-]{1,60}$' and not (v ? 'a')) then continue; end if;
      g := g || jsonb_build_object(k, jsonb_strip_nulls(jsonb_build_object('to', v->'to', 'a', v->'a', 'i', v->'i', 'm', left(v->>'m', 60), 'at', now_ms)));
    end loop;
  end if;
  n := case when g <> '{}'::jsonb then jsonb_set(n, '{gft}', g) else n - 'gft' end;
  -- Wrapped: one share bonus; at most 20 own gift links; one claim per person and per link, on the server's clock
  ow := case when jsonb_typeof(o->'wr') = 'object' then o->'wr' else '{}'::jsonb end; nw := case when jsonb_typeof(n->'wr') = 'object' then n->'wr' else '{}'::jsonb end; w := ow;
  if not (w ? 's') and jsonb_typeof(nw->'s') = 'number' then w := w || jsonb_build_object('s', now_ms); end if;
  if jsonb_typeof(nw->'g') = 'object' then
    g := case when jsonb_typeof(ow->'g') = 'object' then ow->'g' else '{}'::jsonb end;
    for k in select jsonb_object_keys(nw->'g') loop
      if not (g ? k) and k ~ '^[0-9a-f]{8}-[0-9a-z]{3}$' and left(k, 8) = left(me, 8) and (select count(*) from jsonb_object_keys(g)) < 20 then g := g || jsonb_build_object(k, now_ms); end if;
    end loop;
    w := w || jsonb_build_object('g', g);
  end if;
  if not (w ? 'c') and jsonb_typeof(nw->'c') = 'object' then
    perform pg_advisory_xact_lock(hashtext('varsity-wrapped-gift'));
    if public.wr_can_claim(new.coll, nw->'c'->>'code', nw->'c'->>'by') then w := w || jsonb_build_object('c', jsonb_build_object('code', nw->'c'->>'code', 'by', nw->'c'->>'by', 'at', now_ms));
    else raise exception 'That gift link was already used' using errcode = '22023'; end if;
  end if;
  new.data := case when w <> '{}'::jsonb then jsonb_set(n, '{wr}', w) else n - 'wr' end;
  return new;
end $$;
drop trigger if exists picks_guard on public.docs;
create trigger picks_guard before insert or update on public.docs for each row when (new.coll in ('picks','bb_picks')) execute function public.picks_guard();

-- ---------------------------------------------------------------------------------------------------------------------
-- 6. Functions. Before: 27 answered without a login. Each already refused to act for nobody, so this is the second lock on the door.
--    mp_export*: the old state feed (texas.yml, off since Dec 21). Each answer is up to 14 MB, so a stranger could overload the database with it.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.prorettype = 'trigger'::regtype as trg, p.proname from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
             and (p.proname ~ '^(tp|rc)_|^push_(lineup|mine|remove|results|save|save_apns|vapid|waivers)$|^mp_export|^merge_doc$|^join_league$' or (p.prorettype = 'trigger'::regtype and p.proname ~ '^(lg_|pv_|mock_|picks_|docs_|push_|photo_|word_)')) loop
    if f.proname ~ '^mp_export' then execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    elsif f.trg then execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    else execute format('revoke execute on function %s from public, anon', f.sig); end if;
  end loop;
end $$;
-- tables only the server uses, and rights the app never needs
revoke all on public.admin_pin, public.admin_unlock, public.push_cfg, public.push_queue, public.push_scan_seen, public.push_sent, public.push_state, public.push_subs from anon, authenticated;
revoke truncate, references, trigger on public.docs, public.admins, public.tp_listings, public.tp_trades from anon, authenticated;
revoke insert, update, delete on public.admins, public.tp_listings, public.tp_trades from anon, authenticated;
revoke all on public.tp_listings, public.tp_trades, public.admins, public.content_reports, public.user_blocks, public.photo_queue from anon;   -- the last three: safety.sql (v1254)
revoke truncate, references, trigger on public.content_reports, public.user_blocks, public.photo_queue from authenticated;
commit;
