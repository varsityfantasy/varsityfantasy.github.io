-- Push alert to every admin account when a photo waits for approval or a report is filed. Safe to re-run (applied).
create or replace function public.mod_alert() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare k text; t text; b text;
begin
  if tg_table_name='photo_queue' then
    k := 'mod-photo-'||new.uid||'-'||extract(epoch from new.created_at)::bigint; t := 'Photo waiting'; b := 'A profile photo needs your approval.';
  else
    k := 'mod-report-'||new.id; t := 'New report'; b := 'Someone reported a profile or chat message.';
  end if;
  begin
    insert into public.push_queue(uid,sport,key,cat,title,body,url,send_after,expires_at)
      select a.uid, s.sport, k, 'mod', t, b, 'https://varsityfantasy.com/', now(), now()+interval '2 days'
      from public.admin_accounts a cross join (values ('fb'),('bb')) s(sport)
      on conflict (uid,sport,key) do nothing;
  exception when others then raise warning 'mod_alert: %', sqlerrm; /* an alert must never block an upload or a report */
  end;
  return new;
end $$;
revoke all on function public.mod_alert() from public, anon, authenticated;
drop trigger if exists mod_alert_photo on public.photo_queue;
create trigger mod_alert_photo after insert or update on public.photo_queue for each row execute function public.mod_alert();
drop trigger if exists mod_alert_report on public.content_reports;
create trigger mod_alert_report after insert on public.content_reports for each row execute function public.mod_alert();
