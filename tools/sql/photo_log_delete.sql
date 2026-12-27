-- Deleting an account also deletes its photos from the admins' photo log. Run after photo_log.sql. Safe to re-run. Apply it with the release that carries it.
create or replace function public.photo_log_forget() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  delete from public.photo_log where uid=old.id;
  return old;
end $$;
revoke all on function public.photo_log_forget() from public, anon, authenticated;
create or replace trigger photo_log_forget after delete on public.docs for each row when (old.coll='profiles') execute function public.photo_log_forget();
