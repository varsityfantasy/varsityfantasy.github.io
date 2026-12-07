"""Upload every non-California section file to Supabase Storage (public bucket 'sections'), only the files that changed.
usage: SUPABASE_SERVICE_KEY=... python3 tools/sections/upload_storage.py [--root .] [--dry-run]
Uploads: api/v1/sections/<id>/*.json and <sport>/*.json, data/sections/<id>.json, ovr/<id>.json + ovr/bb-<id>.json, and index.json (non-CA entries only).
A manifest.json (path -> md5) in the bucket says what is already there. Exit code 0 = ok, 1 = some upload failed (manifest only lists files that made it)."""
import os, sys, json, glob, hashlib, argparse, urllib.request, urllib.error, concurrent.futures as cf

PROJECT = 'urdkamhsdjhzhrjwzyoq'
BASE = 'https://%s.supabase.co/storage/v1' % PROJECT
BUCKET = 'sections'

ap = argparse.ArgumentParser(); ap.add_argument('--root', default='.'); ap.add_argument('--dry-run', action='store_true'); a = ap.parse_args()
os.chdir(a.root)
KEY = os.environ.get('SUPABASE_SERVICE_KEY', '')
if not KEY and not a.dry_run: sys.exit('SUPABASE_SERVICE_KEY is not set')


def req(method, path, data=None, ctype='application/json', cache='max-age=60'):
    r = urllib.request.Request('%s/object/%s/%s' % (BASE, BUCKET, path), data=data, method=method)
    r.add_header('Authorization', 'Bearer ' + KEY); r.add_header('apikey', KEY)
    r.add_header('Content-Type', ctype); r.add_header('x-upsert', 'true'); r.add_header('cache-control', cache)
    return urllib.request.urlopen(r, timeout=120)


idx = json.load(open('data/sections/index.json'))
secs = [k for k, v in (idx.get('sections') or {}).items() if isinstance(v, dict) and v.get('state') and v['state'] != 'CA']
files = {}
for s in secs:
    # only what the app loads: logos.json and <sport>/{weekly,players,teams,games,standings}.json (the per-team and per-week files stay out)
    for f in glob.glob('api/v1/sections/%s/*.json' % s) + glob.glob('api/v1/sections/%s/*/*.json' % s): files[f] = f
    for f in ('data/sections/%s.json' % s, 'ovr/%s.json' % s, 'ovr/bb-%s.json' % s):
        if os.path.exists(f): files[f] = f
index_body = json.dumps({k: v for k, v in idx.items() if k != 'sections'} | {'sections': {s: idx['sections'][s] for s in secs}}, separators=(',', ':')).encode()
blobs = {p: open(f, 'rb').read() for p, f in files.items()}
blobs['index.json'] = index_body
md5 = {p: hashlib.md5(b).hexdigest() for p, b in blobs.items()}

try:
    old = json.load(urllib.request.urlopen('%s/object/public/%s/manifest.json?%d' % (BASE, BUCKET, int(__import__('time').time())), timeout=60))
except Exception:
    old = {}
todo = [p for p in blobs if old.get(p) != md5[p]]
print('files %d, changed %d, sections %d' % (len(blobs), len(todo), len(secs)), flush=True)
if a.dry_run: sys.exit(0)

done = dict(old)


def up(p):
    for n in range(3):
        try:
            req('POST', p, blobs[p]).read(); return p, True
        except urllib.error.HTTPError as e:
            if e.code == 409:   # exists: upsert via PUT
                try: req('PUT', p, blobs[p]).read(); return p, True
                except Exception: pass
            err = '%s %s' % (e.code, e.read()[:120])
        except Exception as e:
            err = str(e)[:120]
    print('FAILED', p, err, flush=True); return p, False


bad = 0
with cf.ThreadPoolExecutor(12) as ex:
    for p, ok in ex.map(up, todo):
        if ok: done[p] = md5[p]
        else: bad += 1
# drop manifest entries for files that no longer exist locally (they stay in the bucket, harmless)
for p in list(done):
    if p not in blobs: done.pop(p)
if todo:
    try: req('POST', 'manifest.json', json.dumps(done, separators=(',', ':')).encode(), cache='max-age=0').read()
    except urllib.error.HTTPError:
        req('PUT', 'manifest.json', json.dumps(done, separators=(',', ':')).encode(), cache='max-age=0').read()
print('uploaded %d, failed %d' % (len(todo) - bad, bad))
sys.exit(1 if bad else 0)
