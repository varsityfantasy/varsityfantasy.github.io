-- Varsity league waivers (v1000): the server half. Run once in the Supabase SQL editor (project "varsity"). Safe to run more than once.
-- The app processes claims read-time (js/05 wvRuns): every client replays each 3am run from the claims in members' lineups docs
-- (data.wc[league][claimId] = {k, d, ds, at, p, w}, null = canceled) in waiver priority order, so all clients agree.
-- What the client cannot guarantee, this trigger does:
--   1. a claim's placement time (at) is the server's clock, not the phone's, so nobody can backdate a claim into a run;
--   2. a claim cannot be placed for a run (p) that already happened, and a claim that already ran can no longer be edited or canceled
--      (that would rewrite history and change everyone's result);
--   3. drop times (data.wd[league][player]) are the server's clock too, so a dropped player's waiver window cannot be faked.
-- Not checked here (the client still decides): that p is the player's real waiver clear time, and roster limits.
create or replace function public.lg_waiver_guard() returns trigger
language plpgsql set search_path to 'public' as $$
declare
  now_ms bigint := (extract(epoch from clock_timestamp())*1000)::bigint;
  ow jsonb; nw jsonb; lg text; cid text; oc jsonb; nc jsonb; k text;
begin
  if new.coll not in ('lineups','bb_lineups') then return new; end if;
  ow := case when tg_op = 'UPDATE' then coalesce(old.data->'wc','{}'::jsonb) else '{}'::jsonb end;
  nw := coalesce(new.data->'wc','{}'::jsonb);
  -- claims that already ran stay exactly as they were, even if the new data left them out
  for lg in select jsonb_object_keys(ow) loop
    if jsonb_typeof(ow->lg) <> 'object' then continue; end if;
    for cid in select jsonb_object_keys(ow->lg) loop
      oc := ow->lg->cid;
      if jsonb_typeof(oc) = 'object' and coalesce((oc->>'p')::bigint,0) <= now_ms
         and (nw->lg->cid) is distinct from oc then
        if jsonb_typeof(new.data->'wc') is distinct from 'object' then new.data := jsonb_set(new.data,'{wc}','{}'::jsonb); end if;
        if jsonb_typeof(new.data->'wc'->lg) is distinct from 'object' then new.data := jsonb_set(new.data,array['wc',lg],'{}'::jsonb); end if;
        new.data := jsonb_set(new.data, array['wc',lg,cid], oc);
      end if;
    end loop;
  end loop;
  nw := coalesce(new.data->'wc','{}'::jsonb);
  for lg in select jsonb_object_keys(nw) loop
    if jsonb_typeof(nw->lg) <> 'object' then continue; end if;
    for cid in select jsonb_object_keys(nw->lg) loop
      nc := nw->lg->cid; oc := ow->lg->cid;
      if jsonb_typeof(nc) <> 'object' or nc is not distinct from oc then continue; end if;
      if jsonb_typeof(oc) = 'object' then
        new.data := jsonb_set(new.data, array['wc',lg,cid,'at'], oc->'at');        -- an edit keeps its first time
      else
        if coalesce((nc->>'p')::bigint,0) <= now_ms then raise exception 'That waiver run already happened' using errcode = '22023'; end if;
        new.data := jsonb_set(new.data, array['wc',lg,cid,'at'], to_jsonb(now_ms));  -- server time
      end if;
    end loop;
  end loop;
  -- drop times: any new or changed entry gets the server's time
  ow := case when tg_op = 'UPDATE' then coalesce(old.data->'wd','{}'::jsonb) else '{}'::jsonb end;
  nw := coalesce(new.data->'wd','{}'::jsonb);
  for lg in select jsonb_object_keys(nw) loop
    if jsonb_typeof(nw->lg) <> 'object' then continue; end if;
    for k in select jsonb_object_keys(nw->lg) loop
      if (nw->lg->k) is distinct from (ow->lg->k) then new.data := jsonb_set(new.data, array['wd',lg,k], to_jsonb(now_ms)); end if;
    end loop;
  end loop;
  return new;
end $$;

drop trigger if exists lg_waiver_guard on public.docs;
create trigger lg_waiver_guard before insert or update on public.docs
  for each row when (new.coll in ('lineups','bb_lineups')) execute function public.lg_waiver_guard();

-- Test after running (with a test account, then clean up):
--   place a claim with p in the future -> its "at" is the server time;  set p in the past -> error;
--   after the run time, try to null the claim -> it stays.
