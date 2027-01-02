"""Take students' height and weight out of the public roster files (owner Dec 26: they are minors and the repo and site are public).

    python3 tools/sections/strip_height_weight.py            clean data/rosters/ (safe to run again: a clean file is not touched)
    python3 tools/sections/strip_height_weight.py --check    change nothing; exit 1 if any height or weight is left
    ... [folder ...]                                         other roster folders, e.g. ~/.varsity-cache/states/*/rosters

data/rosters/<section>.<sport>.json is the only place they were kept: info {career id: [jersey, height, weight]} becomes {career id: [jersey]}
(rosters.jersey_info, the rule every roster writer uses; a row with no jersey goes). A file is only written when the result, read back, has
the same jersey numbers and everything else unchanged, in the same formatting. --check on data/rosters also looks through every JSON, JS
and text file git tracks for height / weight fields, so a new writer cannot bring them back unseen.
"""
import argparse, glob, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from rosters import jersey_info  # noqa: E402

FORMATS = [dict(sort_keys=s, ensure_ascii=a, separators=(',', ':')) for s in (True, False) for a in (False, True)]
FEET = re.compile(rb"[4-7]'(?:1[01]|[0-9])\\\\?\"")          # 6'1" inside a JSON string
FIELD = re.compile(rb'"(?:ht|wt|hgt|wgt|height|weight|heightFeet|heightInches|player_?[Hh]eight|player_?[Ww]eight)"\s*:')
FIELD_OK = {'tools/data/counties-albers-10m.json'}


def files(d):
    return sorted(f for f in glob.glob(os.path.join(d, '*.json')) if not f.endswith('.done.json'))


def left(o):
    """-> (heights, weights, rows that are not just [jersey]) in one roster file's info."""
    rows = list((o.get('info') or {}).values())
    return (sum(1 for v in rows if len(v) > 1 and v[1]), sum(1 for v in rows if len(v) > 2 and v[2]), sum(1 for v in rows if len(v) != 1 or not v[0]))


def same_but_info(a, b):
    """Nothing but height / weight differs: same keys, same values outside info, same jersey for every player who had one."""
    jerseys = lambda o: {c: v[0] for c, v in (o.get('info') or {}).items() if v and v[0]}
    rest = lambda o: {k: v for k, v in o.items() if k != 'info'}
    return list(a) == list(b) and rest(a) == rest(b) and jerseys(a) == jerseys(b) and left(b) == (0, 0, 0)


def strip_dir(d, check=False):
    """Clean every roster file in d. -> {files, changed, heights, weights, jerseys, bad}"""
    n = dict(files=0, changed=0, heights=0, weights=0, jerseys=0, bad=0)
    for f in files(d):
        raw = open(f, encoding='utf-8', newline='').read()
        o = json.loads(raw)
        n['files'] += 1
        h, w, rows = left(o)
        n['heights'] += h; n['weights'] += w
        n['jerseys'] += len(jersey_info(o.get('info')))
        if not rows:
            continue
        n['changed'] += 1
        if check:
            continue
        body = raw.rstrip('\n')
        fmt = next((k for k in FORMATS if json.dumps(o, **k) == body), None)
        new = json.loads(raw)
        new['info'] = jersey_info(o.get('info'))
        out = json.dumps(new, **fmt) + raw[len(body):] if fmt else ''
        if not fmt or not same_but_info(o, json.loads(out)):
            n['bad'] += 1
            print('NOT CHANGED, %s: %s' % ('the result would differ in more than height / weight' if fmt else 'formatting not recognised', f))
            continue
        with open(f + '.tmp', 'w', encoding='utf-8', newline='') as t:
            t.write(out)
        os.replace(f + '.tmp', f)
    return n


def scan_repo():
    """Height / weight fields in any other data file git tracks (JSON, JS, text). -> [(path, how many)]"""
    names = subprocess.run(['git', '-C', ROOT, 'ls-files', '-z', '*.json', '*.js', '*.txt', '*.csv'], capture_output=True, text=True, check=True).stdout.split('\0')
    out = []
    for f in names:
        p = os.path.join(ROOT, f)
        if not f or f in FIELD_OK or f.startswith('data/rosters/') or not os.path.isfile(p):   # rosters: strip_dir
            continue
        b = open(p, 'rb').read()
        k = len(FEET.findall(b)) + (len(FIELD.findall(b)) if f.startswith(('api/', 'data/', 'ovr/', 'cardidx/', 'tools/data/')) or '/' not in f else 0)
        if k:
            out.append((f, k))
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('folders', nargs='*', help='roster folders (default: data/rosters)')
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args(argv)
    rc = 0
    for d in a.folders or [os.path.join(ROOT, 'data', 'rosters')]:
        if not os.path.isdir(d):
            print('%s: no such folder' % d); rc = 1; continue
        n = strip_dir(d, a.check)
        rc |= bool(n['bad'] or (a.check and n['changed']))
        print('%s: %d files, %d %s (%d heights, %d weights), %d jersey numbers kept%s' % (
            d, n['files'], n['changed'], 'still have them' if a.check else 'cleaned', n['heights'], n['weights'], n['jerseys'], ', %d NOT DONE' % n['bad'] if n['bad'] else ''))
    if a.check and not a.folders:
        for f, k in scan_repo():
            rc = 1
            print('height / weight in %s (%d)' % (f, k))
    print('clean' if a.check and not rc else 'height / weight left' if a.check else 'done' if not rc else 'NOT finished')
    return int(rc)


if __name__ == '__main__':
    sys.exit(main())
