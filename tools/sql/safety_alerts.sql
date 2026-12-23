-- Varsity safety, part 2 (App Store guideline 1.2): admins are told about reports and waiting photos, notes are filtered, blocks also stop
-- phone alerts, leagues and gift notes can be reported. Run AFTER safety.sql and push_more.sql. Additive; safe to run more than once.

-- 1. two more things can be reported: a league (its name and notice) and a gift note. One open report per person and thing.
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid='public.content_reports'::regclass and contype='c' and pg_get_constraintdef(oid) like '%league%') then
    alter table public.content_reports drop constraint if exists content_reports_kind_check;
    alter table public.content_reports add constraint content_reports_kind_check check (kind in ('profile','chat','league','gift'));
  end if;
end $$;
create unique index if not exists content_reports_open_once on public.content_reports (reporter, target_uid, kind, coalesce(ref,'')) where resolved_at is null;

-- the words an admin sees are copied from the saved message, league or note
create or replace function public.report_source() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare p text[] := string_to_array(coalesce(new.ref,''),'/'); d jsonb;
begin
  if new.kind = 'profile' then new.excerpt := left((select data->>'name' from public.docs where coll='profiles' and id=new.target_uid),500); return new; end if;
  if p[1] in ('groups','bb_groups','fgroups','bb_fgroups') and new.kind in ('chat','league') or p[1] in ('picks','bb_picks') and new.kind = 'gift' then
    select data into d from public.docs where coll=p[1] and id=p[2]; end if;
  if new.kind = 'chat' then new.excerpt := left(d->'chat'->p[3]->>'t',500); new.target_uid := coalesce(d->'chat'->p[3]->>'u',new.target_uid);
  elsif new.kind = 'league' then new.excerpt := left(concat_ws(': ',d->>'name',d->'note'->>'t'),500); new.target_uid := coalesce(d->>'ownerId',new.target_uid);
  else new.excerpt := left(d->'gft'->p[3]->>'m',500); new.target_uid := case when d is null then new.target_uid else p[2] end; end if;
  if new.excerpt is null then raise exception 'That is already gone' using errcode='22023'; end if;
  return new;
end $$;
drop trigger if exists report_source on public.content_reports;
create trigger report_source before insert on public.content_reports for each row execute function public.report_source();

-- 2. admins get a phone alert (if they turned alerts on) for each report and each waiting photo. No player name or text in it.
create or replace function public.safety_alert() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare a record; k text; ti text; bo text; s text;
begin
  if tg_table_name = 'photo_queue' then
    k := 'sp|'||new.uid||'|'||(extract(epoch from new.created_at))::bigint; ti := 'Photo to approve'; bo := 'A player added a photo. It stays hidden until an admin approves it.';
  else
    k := 'sr|'||new.id; ti := 'New report'; bo := 'A player reported a '||case new.kind when 'chat' then 'chat message' when 'gift' then 'gift note' else new.kind end||'. Please review it within 24 hours.';
  end if;
  for a in select uid from public.admin_sessions where expires_at > now() loop
    foreach s in array array['fb','bb'] loop
      perform public.push_q(a.uid::text, s, k, 'admin', ti, bo, case when s = 'bb' then 'basketball.html#admin' else '#admin' end, now(), now() + interval '2 days');
    end loop;
  end loop;
  perform public.push_wake();
  return new;
exception when others then return new;   -- an alert can never block a report or a photo
end $$;
drop trigger if exists safety_alert on public.content_reports;
create trigger safety_alert after insert on public.content_reports for each row execute function public.safety_alert();
drop trigger if exists safety_alert on public.photo_queue;
create trigger safety_alert after insert or update of photo on public.photo_queue for each row execute function public.safety_alert();

-- 3. somebody you blocked cannot reach your lock screen: chat mentions, gifts, wagers, league trades and card trades from them are not sent
create or replace function public.push_block_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare p text[] := string_to_array(new.key,'|'); who text; gc text := case when new.sport = 'bb' then 'bb_groups' else 'groups' end;
begin
  if not exists (select 1 from public.user_blocks where blocker = new.uid) then return new; end if;
  who := case p[1]
    when 'cm' then (select data->'chat'->p[3]->>'u' from public.docs where coll = gc and id = p[2])
    when 'to' then (select data->'trades'->p[3]->>'from' from public.docs where coll = gc and id = p[2])
    when 'gf' then p[2]
    when 'wo' then p[4]
    when 'cto' then (select from_uid from public.tp_trades where id::text = p[2]) end;
  if who is not null and exists (select 1 from public.user_blocks where blocker = new.uid and blocked = who) then return null; end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists push_block_guard on public.push_queue;
create trigger push_block_guard before insert on public.push_queue for each row execute function public.push_block_guard();

-- 4. word filter: catches spaced or dotted spellings and "kys", and covers every text players can type that others see
create or replace function public.clean_text(t text) returns text language sql immutable set search_path to 'public' as $$
  select regexp_replace(regexp_replace(t,
    '\y(f[\W_]*u[\W_]*c[\W_]*k|s[\W_]+h[\W_]+[i1][\W_]+t|n[\W_]*[i1][\W_]*g[\W_]*g[\W_]*(e[\W_]*r|a)|k[\W_]*y[\W_]*s|kill\s+(your\s*self|urself))\y', '***', 'gi'),
    '\y(f+u+c+k+[a-z]*|motherf[a-z]*|sh[i1]+t+(y|s|head|hole)?|b[i1]tch(es|y)?|cunts?|assholes?|dickheads?|whores?|sluts?|n[i1]gg+(a|as|er|ers)|fag+(s|got|gots)?|retard(s|ed)?|kike[s]?|sp[i1]c[s]?|chink[s]?|tranny|porn[a-z]*|penis|vagina|blowjobs?|dildos?|rapist|raping)\y',
    '***','gi') $$;

create or replace function public.word_filter() returns trigger language plpgsql set search_path to 'public' as $$
declare k text; v jsonb; f text;
begin
  foreach f in array array['name','school'] loop
    if jsonb_typeof(new.data->f)='string' and (f='name' or new.coll='profiles') then new.data := jsonb_set(new.data,array[f],to_jsonb(public.clean_text(new.data->>f))); end if;
  end loop;
  if jsonb_typeof(new.data->'note')='object' and jsonb_typeof(new.data->'note'->'t')='string' then
    new.data := jsonb_set(new.data,'{note,t}',to_jsonb(public.clean_text(new.data->'note'->>'t'))); end if;
  -- chat text, names in the league's moves list, notes on gifts: only entries that need it are touched
  for f, k, v in
      select 'chat', e.key, e.value from jsonb_each(case when jsonb_typeof(new.data->'chat')='object' then new.data->'chat' else '{}'::jsonb end) e
      union all select 'tx', e.key, e.value from jsonb_each(case when jsonb_typeof(new.data->'tx')='object' then new.data->'tx' else '{}'::jsonb end) e
      union all select 'gft', e.key, e.value from jsonb_each(case when jsonb_typeof(new.data->'gft')='object' then new.data->'gft' else '{}'::jsonb end) e loop
    continue when jsonb_typeof(v) <> 'object';
    declare w text := case f when 'chat' then 't' when 'tx' then 'n' else 'm' end; begin
      if jsonb_typeof(v->w)='string' and public.clean_text(v->>w) <> v->>w then
        new.data := jsonb_set(new.data,array[f,k,w],to_jsonb(public.clean_text(v->>w))); end if;
    end;
  end loop;
  return new;
end $$;
drop trigger if exists word_filter on public.docs;
create trigger word_filter before insert or update on public.docs for each row
  when (new.coll in ('profiles','groups','bb_groups','fgroups','bb_fgroups','mocks','picks','bb_picks')) execute function public.word_filter();

-- 5. admin actions for the new reports: take down a league's name or notice, or a gift note; a player's name
create or replace function public.mod_clear(p_what text, p_coll text, p_id text, p_key text default null) returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode='42501'; end if;
  if p_what = 'league' and p_coll in ('groups','bb_groups','fgroups','bb_fgroups') then
    update public.docs set data = jsonb_set(data - 'note','{name}','"League"'), updated_at=now() where coll=p_coll and id=p_id;
  elsif p_what = 'gift' and p_coll in ('picks','bb_picks') then
    update public.docs set data = data #- array['gft',p_key,'m'], updated_at=now() where coll=p_coll and id=p_id;
  elsif p_what = 'name' and p_coll = 'profiles' then
    update public.docs set data = jsonb_set(data,'{name}','"Varsity player"'), updated_at=now() where coll='profiles' and id=p_id;
  else raise exception 'bad request' using errcode='22023'; end if;
end $$;
revoke all on function public.mod_clear(text,text,text,text) from public, anon;
grant execute on function public.mod_clear(text,text,text,text) to authenticated;
revoke all on function public.safety_alert(), public.report_source(), public.push_block_guard(), public.photo_queue_cleanup(), public.word_filter() from public, anon, authenticated;

-- 6. deleting an account also removes other people's blocks and reports about it, its waiting photo, and its name from leagues' moves lists
create or replace function public.photo_queue_cleanup() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  delete from public.photo_queue where uid=old.id;
  delete from public.user_blocks where blocked=old.id;
  delete from public.content_reports where target_uid=old.id;
  update public.docs d set data = jsonb_set(d.data,'{tx}',(select jsonb_object_agg(e.key, case when jsonb_typeof(e.value)='object' and e.value->>'u'=old.id then e.value - 'n' else e.value end) from jsonb_each(d.data->'tx') e))
   where d.coll in ('groups','fgroups','bb_groups','bb_fgroups') and jsonb_typeof(d.data->'tx')='object'
     and exists (select 1 from jsonb_each(d.data->'tx') e where jsonb_typeof(e.value)='object' and e.value->>'u'=old.id and e.value ? 'n');
  return old;
end $$;
