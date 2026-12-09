-- Varsity: commissioner tools (v999). Run once in the Supabase SQL editor (project "varsity").
-- Everything else the commissioner tools do (remove a team, reverse a trade, pause/resume the draft, hand off the
-- commissioner role, the transaction log) writes the league doc, which the "update league" policy already allows.
-- The one thing it does not allow: writing another person's lineups doc. This function does that for the league's
-- commissioner only, and only that league's part of the doc (g.<league>, lh.<league>, lx.<league>).

create or replace function public.commish_lineup(p_gcoll text, p_gid text, p_uid text, p_doc jsonb)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_league jsonb; v_lcoll text; v_patch jsonb := '{}'::jsonb; k text;
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = '42501'; end if;
  if p_gcoll not in ('groups','bb_groups') then raise exception 'bad collection'; end if;
  v_lcoll := case when p_gcoll = 'bb_groups' then 'bb_lineups' else 'lineups' end;
  select data into v_league from public.docs where coll = p_gcoll and id = p_gid;
  if v_league is null then raise exception 'no such league'; end if;
  if coalesce(v_league->>'ownerId','') <> auth.uid()::text then raise exception 'only the commissioner can do that' using errcode = '42501'; end if;
  if (v_league->'members'->p_uid) is null or jsonb_typeof(v_league->'members'->p_uid) = 'null' then raise exception 'not in this league'; end if;
  -- keep only this league's lineup, history and trade marks
  foreach k in array array['g','lh','lx'] loop
    if p_doc ? k and jsonb_typeof(p_doc->k) = 'object' and (p_doc->k) ? p_gid then
      v_patch := v_patch || jsonb_build_object(k, jsonb_build_object(p_gid, p_doc->k->p_gid));
    end if;
  end loop;
  if v_patch = '{}'::jsonb then return; end if;
  insert into public.docs (coll, id, data, updated_at) values (v_lcoll, p_uid, v_patch, now())
  on conflict (coll, id) do update set data = public.jsonb_deep_merge(public.docs.data, excluded.data), updated_at = now();
end $$;
revoke all on function public.commish_lineup(text,text,text,jsonb) from public, anon;
grant execute on function public.commish_lineup(text,text,text,jsonb) to authenticated;
