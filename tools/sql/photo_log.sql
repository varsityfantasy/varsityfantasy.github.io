-- Every photo decision (automatic or admin) with the photo, for the admin dashboard. Kept 14 days. Admins get a push for each one. Safe to re-run (applied).
create table if not exists public.photo_log (
  id bigserial primary key,
  uid text not null,
  photo text not null check (length(photo) < 40000),
  result text not null check (result in ('approved','flagged','admin approved','admin rejected')),
  reason text,
  decided_at timestamptz not null default now()
);
create index if not exists photo_log_decided on public.photo_log (decided_at desc);
alter table public.photo_log enable row level security;
revoke all on public.photo_log from anon, authenticated;
grant select on public.photo_log to authenticated;
do $$ begin
  if not exists (select 1 from pg_policy where polrelid='public.photo_log'::regclass and polname='admins read') then
    create policy "admins read" on public.photo_log for select to authenticated using (public.is_admin());
  end if;
end $$;

-- push to every admin; never blocks the decision
create or replace function public.photo_push(p_key text, p_title text, p_body text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into public.push_queue(uid,sport,key,cat,title,body,url,send_after,expires_at)
    select a.uid, s.sport, p_key, 'mod', p_title, p_body, 'https://varsityfantasy.com/', now(), now()+interval '2 days'
    from public.admin_accounts a cross join (values ('fb'),('bb')) s(sport)
    on conflict (uid,sport,key) do nothing;
exception when others then raise warning 'photo_push: %', sqlerrm;
end $function$;
revoke all on function public.photo_push(text,text,text) from public, anon, authenticated;

-- automatic approval: live, logged, admins told, and the person gets the same message as an admin approval
create or replace function public.photo_auto_ok(p_uid text, p_photo text)
 returns boolean language plpgsql security definer set search_path to 'public' as $function$
begin
  delete from public.photo_queue where uid=p_uid and photo=p_photo;
  if not found then return false; end if;
  update public.docs set data = jsonb_set(data,'{photo}',to_jsonb(p_photo)), updated_at=now() where coll='profiles' and id=p_uid;
  if not found then return false; end if;
  begin
    insert into public.photo_log(uid,photo,result) values (p_uid,p_photo,'approved');
  exception when others then raise warning 'photo_log: %', sqlerrm;
  end;
  perform public.photo_push('mod-photo-ok-'||p_uid||'-'||extract(epoch from now())::bigint, 'Photo approved', 'A new profile photo passed the check and is live. See it on the admin dashboard.');
  begin
    insert into public.photo_results(uid,ok,chk) values (p_uid::uuid, true, false)
      on conflict (uid) do update set ok=true, chk=false, at=now();
    delete from public.push_queue where uid=p_uid::uuid and key like 'photo|%';
    insert into public.push_queue(uid,sport,key,cat,title,body,url,send_after,expires_at)
      select p_uid::uuid, s.sport, 'photo|'||extract(epoch from clock_timestamp())::bigint, 'photo',
        'Photo approved', 'It''s on your profile now.', s.url, now(), now()+interval '3 days'
      from (values ('fb','#me'),('bb','basketball.html#me')) s(sport,url);
  exception when others then raise warning 'photo_auto_ok message: %', sqlerrm;
  end;
  return true;
end $function$;
revoke all on function public.photo_auto_ok(text,text) from public, anon, authenticated;
grant execute on function public.photo_auto_ok(text,text) to service_role;

-- flagged: logged, admins told
create or replace function public.mod_alert()
 returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if tg_table_name='photo_queue' then
    if new.status <> 'flagged' or (tg_op='UPDATE' and old.status='flagged' and old.created_at=new.created_at) then return new; end if;
    begin insert into public.photo_log(uid,photo,result,reason) values (new.uid,new.photo,'flagged',new.reason);
    exception when others then raise warning 'photo_log: %', sqlerrm; end;
    perform public.photo_push('mod-photo-'||new.uid||'-'||extract(epoch from new.created_at)::bigint, 'Photo flagged', 'A profile photo was flagged and needs your review.');
  else
    perform public.photo_push('mod-report-'||new.id, 'New report', 'Someone reported a profile or chat message.');
  end if;
  return new;
end $function$;

-- admin decision (the app's photo_review from safety.sql), now also logged for the dashboard's Photo decisions list
create or replace function public.photo_review(p_uid text, p_ok boolean, p_chk boolean default false)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare ph text; chk boolean := coalesce(p_ok and p_chk, false);
begin
  if not public.is_admin() then raise exception 'admin only' using errcode='42501'; end if;
  delete from public.photo_queue where uid=p_uid returning photo into ph;
  if ph is null then return; end if;
  if p_ok then
    update public.docs set data = jsonb_set(data,'{photo}',to_jsonb(ph)), updated_at=now() where coll='profiles' and id=p_uid;
    if not found then return; end if;
  end if;
  begin
    insert into public.photo_log(uid,photo,result) values (p_uid,ph,case when p_ok then 'admin approved' else 'admin rejected' end);
  exception when others then raise warning 'photo_log: %', sqlerrm;
  end;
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
      from (values ('fb','#me'),('bb','basketball.html#me')) s(sport,url);
  exception when others then raise warning 'photo_review message: %', sqlerrm;
  end;
end $function$;

-- every minute: check anything still waiting; every night: drop log entries older than 14 days
select cron.schedule('photo-mod', '* * * * *', 'select public.photo_mod_wake()');
select cron.schedule('photo-log-trim', '17 11 * * *', $$delete from public.photo_log where decided_at < now() - interval '14 days'$$);
