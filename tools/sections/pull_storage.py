"""Fetch the sections that live only in Supabase Storage (bucket 'sections') into this checkout, so the overall engine rates every state.
usage: python3 -I tools/sections/pull_storage.py [--root .]
Reads the bucket's public manifest.json; downloads each api/v1/sections/<id>/... and data/sections/<id>.json file this checkout does not
have (files in git are never overwritten), then adds those sections to data/sections/index.json from the bucket's index.json.
Owner Dec 12: AL, IL, LA, MI, NC, NY, OK, TN ... are published by texas.yml straight to Storage and are not in git."""
import os, sys, json, argparse, urllib.request, concurrent.futures as cf

PUB = 'https://urdkamhsdjhzhrjwzyoq.supabase.co/storage/v1/object/public/sections/'
ap = argparse.ArgumentParser(); ap.add_argument('--root', default='.'); a = ap.parse_args(); os.chdir(a.root)
get = lambda p: urllib.request.urlopen(PUB + p, timeout=120).read()
man = json.loads(get('manifest.json')); idx = json.loads(get('index.json'))
local = json.load(open('data/sections/index.json'))
new = [s for s in idx.get('sections', {}) if s not in local['sections']]
todo = [p for p in man if any(p.startswith(('api/v1/sections/%s/' % s, 'data/sections/%s.json' % s)) for s in new) and not os.path.exists(p)]


def fetch(p):
    for n in range(3):
        try:
            b = get(p); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(b); return p, True
        except Exception as e: err = str(e)[:100]
    print('FAILED', p, err, flush=True); return p, False


with cf.ThreadPoolExecutor(8) as ex: ok = [p for p, k in ex.map(fetch, todo) if k]
have = {s for s in new if os.path.exists('data/sections/%s.json' % s) and os.path.exists('api/v1/sections/%s/fb/games.json' % s)}
for s in have: local['sections'][s] = idx['sections'][s]
json.dump(local, open('data/sections/index.json', 'w'), separators=(',', ':'))
print('storage-only sections %d, files %d of %d, added to the index %d' % (len(new), len(ok), len(todo), len(have)), flush=True)
