"""Logos for teams that play a section but are in no section's school list (out-of-area and out-of-state opponents). Owner Dec 12.
usage: python3 -I tools/sections/opponent_logos.py   (then build_api.py puts them in each section's logos.json)
For each such team id (mp:<guid>) not yet in tools/data/opponent_logos.json, asks MaxPreps' image server for its mascot
(school-mascot/<a>/<b>/<c>/<guid>.<gif|png|jpg|jpeg>) and records the path that exists. A missing image is retried on later runs."""
import os, json, glob, urllib.request, concurrent.futures as cf

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(ROOT)
OUT = 'tools/data/opponent_logos.json'; IMG = 'https://image.maxpreps.io/school-mascot/'
have = json.load(open(OUT)) if os.path.exists(OUT) else {}
listed, ids = set(), set()
for f in glob.glob('data/sections/*.json'):
    if f.endswith('index.json'): continue
    d = json.load(open(f))
    listed |= {s.get('id') for s in d.get('schools', []) if s.get('logo')}
    for g in d.get('games', []): ids |= {g.get('home_id'), g.get('away_id')}
todo = sorted(i for i in ids if i and i.startswith('mp:') and i not in listed and i not in have)


def probe(i):
    g = i[3:]
    for ext in ('.gif', '.png', '.jpg', '.jpeg'):
        p = '%s/%s/%s/%s%s?' % (g[0], g[1], g[2], g, ext)
        try:
            urllib.request.urlopen(urllib.request.Request(IMG + p + '&width=96&height=96', headers={'User-Agent': 'Mozilla/5.0'}), timeout=20).read(); return i, p
        except Exception: pass
    return i, None


with cf.ThreadPoolExecutor(12) as ex:
    found = {i: p for i, p in ex.map(probe, todo) if p}
have.update(found)
json.dump(dict(sorted(have.items())), open(OUT, 'w'), indent=0)
print('opponents checked %d, logos found %d, total %d' % (len(todo), len(found), len(have)))
