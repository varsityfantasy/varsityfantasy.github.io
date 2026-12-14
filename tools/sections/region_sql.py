"""Print the SQL that splits the states in tools/sections/regions.json into their regions in Supabase.
mp.zip_region = ZIP ranges -> region (from a free ZIP->county list), mp.region_county = one row per region (its name).
mp.v_schools uses them for every state that has rows there; schools with no ZIP use the region most schools of their city are in.
Usage: python3 tools/sections/region_sql.py > /tmp/regions.sql   then run it in Supabase. Then: node tools/sections/make_secmap.js"""
import csv, io, json, os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import regions_lib as RL  # noqa: E402
from crawl_state import NAMES  # noqa: E402   states the crawler fills split in the repo files instead (crawl_state.py / resplit_state.py)
R = {st: v for st, v in RL.regions().items() if st not in NAMES}
src = urllib.request.urlopen(RL.ZIP_CSV).read().decode()
c2s = {(st, c): r['id'] for st in R for r in R[st]['regions'] for c in r['counties']}
z = sorted((r['zipcode'].zfill(5), r['state_abbr'], RL.canon(R[r['state_abbr']]['fips'], r['county'])) for r in csv.DictReader(io.StringIO(src)) if r['state_abbr'] in R)
rng = []
for zp, st, c in z:
    sec = c2s.get((st, c))
    if not sec: continue
    if rng and rng[-1][3] == sec and rng[-1][0] == st: rng[-1][2] = zp
    else: rng.append([st, zp, zp, sec])
q = lambda s: "'" + s.replace("'", "''") + "'"
sts = ','.join(q(s) for s in R)
print(f"delete from mp.zip_region where state in ({sts});\ndelete from mp.region_county where state in ({sts});")
print('insert into mp.region_county(state,county,sec,name) values ' + ','.join(f"({q(st)},{q(r['id'])},{q(r['id'])},{q(r['name'])})" for st in R for r in R[st]['regions']) + ';')
print('insert into mp.zip_region(state,lo,hi,sec) values ' + ','.join(f"({q(a)},{q(b)},{q(c)},{q(d)})" for a, b, c, d in rng) + ';')
