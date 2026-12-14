"""Owner Dec 14: every school gets its colour; a blank jersey only when it truly has none.
For each school that has a MaxPreps logo but no MaxPreps colour (repo sections and the Storage-only states), reads the
colour from the logo itself with the San Diego jersey tool (tools/cards/jersey_colors.py) and keeps it in
tools/data/logo_colors.json ({logo path: '#hex' main colour, 'bw' = mostly black logo, '' = no colour in it}).
build_api.py uses it when MaxPreps gives no colour; --patch also writes it into the repo's colors.json files now.
  python3 tools/sections/logo_colors.py [--patch]   (needs Pillow + numpy; only new logos are downloaded)"""
import os, sys, json, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path.insert(0, os.path.join(ROOT, 'tools', 'cards'))
from jersey_colors import groups, pick, black_share, dark_plain, lab, hexc
import numpy as np
from PIL import Image
SX = 'https://urdkamhsdjhzhrjwzyoq.supabase.co/storage/v1/object/public/sections/'
OUT = os.path.join(ROOT, 'tools', 'data', 'logo_colors.json')
key = lambda p: p.split('?')[0]
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()

def sections():
    """(id, logos.json, colors.json, local dir or None) for every section, repo first, then Storage-only"""
    api = os.path.join(ROOT, 'api', 'v1', 'sections'); seen = set()
    for s in sorted(os.listdir(api)):
        d = os.path.join(api, s)
        if os.path.exists(os.path.join(d, 'logos.json')):
            seen.add(s); cp = os.path.join(d, 'colors.json')
            yield s, json.load(open(os.path.join(d, 'logos.json'))), (json.load(open(cp)) if os.path.exists(cp) else {'colors': {}}), d
    man = json.loads(get(SX + 'manifest.json'))
    for p in sorted(man):
        if p.startswith('api/v1/sections/') and p.endswith('/logos.json'):
            s = p.split('/')[3]
            if s in seen: continue
            try: c = json.loads(get(SX + p.replace('logos.json', 'colors.json')))
            except Exception: c = {'colors': {}}
            yield s, json.loads(get(SX + p)), c, None

def any_colour(b):
    """main colour from every opaque pixel (background and thin lines included), when at least 1.5% of them are a real colour"""
    im = np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGBA').resize((128, 128))).astype(float)
    px = im[..., :3][im[..., 3] > 200]
    if not len(px): return None
    L = lab(px); ch = np.hypot(L[:, 1], L[:, 2]); m = (ch > 14) & (L[:, 0] > 12) & (L[:, 0] < 92)
    if m.sum() < max(30, .015 * len(px)): return None
    P, Q = px[m], L[m]; C = Q[np.random.default_rng(1).choice(len(Q), 3, replace=len(Q) < 3)]
    for _ in range(20):
        i = np.argmin(((Q[:, None] - C[None]) ** 2).sum(2), 1)
        C = np.array([Q[i == j].mean(0) if (i == j).any() else C[j] for j in range(3)])
    j = np.bincount(i, minlength=3).argmax()
    return hexc(np.median(P[i == j], 0))

def colour(path):
    try:
        b = io.BytesIO(get('https://image.maxpreps.io/school-mascot/' + path + ('&' if '?' in path else '?') + 'width=128&height=128'))
        c = pick(groups(b), black_share(io.BytesIO(b.getvalue())))
    except Exception as e:
        return None                                     # download failed: try again next run
    if not c or dark_plain(c[0]):
        f = any_colour(b)                               # thin coloured lines or a solid coloured square the logo tool skips
        if f: return f
    if not c: return ''
    return 'bw' if dark_plain(c[0]) and black_share(b) > .5 else ('' if dark_plain(c[0]) else c[0])

def main():
    cache = json.load(open(OUT)) if os.path.exists(OUT) else {}
    secs = list(sections()); need = set()
    for _, L, C, _ in secs:
        for n, p in L.get('logos', {}).items():
            if n not in C.get('colors', {}) and key(p) not in cache: need.add(p)
    print(len(secs), 'sections,', len(need), 'logos to read')
    with ThreadPoolExecutor(12) as ex:
        for p, c in zip(need, ex.map(colour, need)):
            if c is not None: cache[key(p)] = c
    json.dump(cache, open(OUT, 'w'), sort_keys=True, separators=(',', ':'))
    if '--patch' in sys.argv:
        for s, L, C, d in secs:
            if not d: continue
            cols = C.get('colors', {}); add = {n: cache[key(p)] for n, p in L.get('logos', {}).items() if n not in cols and cache.get(key(p))}
            if add:
                cols.update(add)
                with open(os.path.join(d, 'colors.json'), 'w', encoding='utf-8') as f:
                    json.dump({'colors': cols}, f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    v = [cache[key(p)] for p in need if key(p) in cache]
    print('colour', sum(1 for x in v if x.startswith('#')), 'black', v.count('bw'), 'none', v.count(''), 'failed', len(need) - len(v))
main()
