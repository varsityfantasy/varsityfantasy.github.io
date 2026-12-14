"""Print the SQL that splits the database states in tools/sections/regions.json (every state there the crawler does not fill) into
their regions in Supabase. mp.v_schools then gives each school, in order: its MaxPreps metro's region (mp.school_region, by school id,
from tools/data/school_metro.json), else its ZIP's county region (mp.zip_region, ZIP ranges from a free ZIP->county list), else the
region most schools of its city are in. mp.region_county = one row per region (its name).

    python3 tools/sections/region_sql.py > regions.sql      run it in Supabase (in chunks if big). It ends with
        select net.http_get('<raw GitHub URL of school_metro.json>');   -- note the id it returns, then (a moment later)
    python3 tools/sections/region_sql.py --load ID          prints the insert that reads that response into mp.school_region.
Push school_metro.json first (Supabase reads it from GitHub). Then: refresh materialized view mp.v_schools (once); node tools/sections/make_secmap.js.
from_supabase.py keeps a re-split state's old sections until all its new ones are built (mp_refresh_next), then swaps them.
"""
import csv, io, json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import regions_lib as RL  # noqa: E402
from crawl_state import NAMES  # noqa: E402   states the crawler fills split in the repo files instead (crawl_state.py / resplit_state.py)
R = {st: v for st, v in RL.regions().items() if st not in NAMES}
RAW = 'https://raw.githubusercontent.com/varsityfantasy/varsityfantasy.github.io/main/tools/data/school_metro.json'
q = lambda s: "'" + s.replace("'", "''") + "'"
sts = ','.join(q(s) for s in R)

if '--load' in sys.argv:
    rid = int(sys.argv[sys.argv.index('--load') + 1])
    m2s = q(json.dumps({st: {m: r['id'] for r in R[st]['regions'] for m in r.get('metros') or ()} for st in R}, separators=(',', ':')))
    print(f"delete from mp.school_region where state in ({sts});")
    print(f"""insert into mp.school_region(school_id, state, sec)
select i, s.key, {m2s}::jsonb -> s.key ->> m.key
from (select content::jsonb j from net._http_response where id = {rid}) r, jsonb_each(r.j) s, jsonb_each(s.value -> 'schools') m, jsonb_array_elements_text(m.value) i
where s.key in ({sts}) and {m2s}::jsonb -> s.key ->> m.key is not null
on conflict (school_id) do update set state = excluded.state, sec = excluded.sec;""")
    sys.exit()

src = urllib.request.urlopen(RL.ZIP_CSV).read().decode()
c2s = {(st, c): r['id'] for st in R for r in R[st]['regions'] for c in r['counties']}
z = sorted((r['zipcode'].zfill(5), r['state_abbr'], RL.canon(R[r['state_abbr']]['fips'], r['county'])) for r in csv.DictReader(io.StringIO(src)) if r['state_abbr'] in R)
rng = []
for zp, st, c in z:
    sec = c2s.get((st, c))
    if not sec: continue
    if rng and rng[-1][3] == sec and rng[-1][0] == st: rng[-1][2] = zp
    else: rng.append([st, zp, zp, sec])
print(f"delete from mp.zip_region where state in ({sts});\ndelete from mp.region_county where state in ({sts});")
print('insert into mp.region_county(state,county,sec,name) values ' + ','.join(f"({q(st)},{q(r['id'])},{q(r['id'])},{q(r['name'])})" for st in R for r in R[st]['regions']) + ';')
print('insert into mp.zip_region(state,lo,hi,sec) values ' + ','.join(f"({q(a)},{q(b)},{q(c)},{q(d)})" for a, b, c, d in rng) + ';')
print("create table if not exists mp.school_region(school_id text primary key, state text not null, sec text not null);")
# the views look up mp.school_region first, and Florida uses its regions once it has rows in mp.region_county (no-op when already done)
print("""do $$ declare d text := pg_get_viewdef('mp.v_schools_live'::regclass); e text := pg_get_viewdef('mp.v_export_sections'::regclass); begin
if position('school_region' in d) = 0 then
  d := replace(d, 'COALESCE(( SELECT rz0.rsec', 'COALESCE(( SELECT sr.sec FROM mp.school_region sr WHERE sr.school_id = s.school_id), ( SELECT rz0.rsec');
  d := replace(d, 'WHEN (s.state = ''FL''::text) THEN CASE WHEN (fz.zp', 'WHEN ((s.state = ''FL''::text) AND NOT (s.state IN ( SELECT rs.state FROM rs))) THEN CASE WHEN (fz.zp');
  if position('school_region' in d) = 0 or position('NOT (s.state IN' in d) = 0 then raise exception 'v_schools_live text changed: patch it by hand'; end if;
  execute 'create or replace view mp.v_schools_live as ' || d;
  e := replace(e, 'WHEN (state = ''FL''::text) THEN CASE sec', 'WHEN ((state = ''FL''::text) AND (sec = ANY (ARRAY[''fl-north''::text, ''fl-central''::text, ''fl-gulf''::text, ''fl-south''::text]))) THEN CASE sec');
  if position('fl-gulf''::text]' in e) = 0 then raise exception 'v_export_sections text changed: patch it by hand'; end if;
  execute 'create or replace view mp.v_export_sections as ' || e;
end if; end $$;""")
print(f"select net.http_get({q(RAW)});")
