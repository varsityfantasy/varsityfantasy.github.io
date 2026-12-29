-- Launch readiness (Dec 29, 2026): run once in the Supabase SQL editor (or as a migration). Safe to run twice.
-- 1. docs.updated_at is set by the server on every save, so the app can ask for "only what changed since" (js/03 supaDb).
--    Before this, each phone wrote its own clock into updated_at.
-- 2. An index for those "changed since" reads.
-- 3. Row rules read auth.uid() / auth.jwt() / is_admin() once per query instead of once per row (Supabase advisor 0003), same meaning.
-- 4. The old 2-argument photo_review (unused by the app; admin-only inside) can no longer be called without signing in.
-- 5. owner_brief takes the admin list from public.admins instead of an email typed into the function.

create or replace function public.docs_touch() returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.docs_touch() from public, anon, authenticated;
drop trigger if exists z_docs_touch on public.docs;
create trigger z_docs_touch before insert or update on public.docs for each row execute function public.docs_touch();

create index if not exists docs_coll_updated on public.docs (coll, updated_at);

alter policy "admins read self" on public.admins using (email = lower(((select auth.jwt()) ->> 'email'::text)));
alter policy "file report" on public.content_reports with check ((reporter = (select auth.uid())) and (resolved_at is null));
alter policy "admin reads reports" on public.content_reports using ((select public.is_admin()));
alter policy "admin closes reports" on public.content_reports using ((select public.is_admin())) with check ((select public.is_admin()));
alter policy "create league" on public.docs with check ((coll = any (array['groups','fgroups','bb_groups','bb_fgroups'])) and ((data ->> 'ownerId') = ((select auth.uid()))::text));
alter policy "create mock" on public.docs with check ((coll = 'mocks') and ((data ->> 'ownerId') = ((select auth.uid()))::text));
alter policy "create rc match" on public.docs with check ((coll = any (array['rcm','bb_rcm'])) and ((data ->> 'host') = ((select auth.uid()))::text) and ((data ->> 'st') = 'wait') and ((data ->> 'guest') is null));
alter policy "delete league" on public.docs using ((coll = any (array['groups','fgroups','bb_groups','bb_fgroups'])) and (((data ->> 'ownerId') = ((select auth.uid()))::text) or (select public.is_admin())));
alter policy "delete mock" on public.docs using ((coll = 'mocks') and (((data ->> 'ownerId') = ((select auth.uid()))::text) or (select public.is_admin())));
alter policy "delete rc match" on public.docs using ((coll = any (array['rcm','bb_rcm'])) and (((data ->> 'host') = ((select auth.uid()))::text) or ((data ->> 'guest') = ((select auth.uid()))::text) or (select public.is_admin())));
alter policy "update league" on public.docs using ((coll = any (array['groups','fgroups','bb_groups','bb_fgroups'])) and (((data ->> 'ownerId') = ((select auth.uid()))::text) or (((data -> 'members') ->> ((select auth.uid()))::text) is not null) or (select public.is_admin())))
  with check (coll = any (array['groups','fgroups','bb_groups','bb_fgroups']));
alter policy "update rc match" on public.docs using ((coll = any (array['rcm','bb_rcm'])) and (((data ->> 'host') = ((select auth.uid()))::text) or ((data ->> 'guest') = ((select auth.uid()))::text)))
  with check ((coll = any (array['rcm','bb_rcm'])) and (((data ->> 'host') = ((select auth.uid()))::text) or ((data ->> 'guest') = ((select auth.uid()))::text)));
alter policy "see own or admin" on public.photo_queue using ((uid = ((select auth.uid()))::text) or (select public.is_admin()));
alter policy "admins read" on public.photo_log using ((select public.is_admin()));
alter policy "see own" on public.photo_results using (uid = (select auth.uid()));
alter policy "tr_read" on public.tp_trades using ((from_uid = ((select auth.uid()))::text) or (to_uid = ((select auth.uid()))::text));
alter policy "own blocks" on public.user_blocks using (blocker = (select auth.uid())) with check (blocker = (select auth.uid()));

revoke execute on function public.photo_review(text, boolean) from public, anon;
