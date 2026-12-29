"""Add San Diego basketball box scores from the players collector (data/players/san-diego.bb.json, filled daily by the
"Collect section players" workflow) to tools/data/bb_2627_box.txt. Only team-games the box file does not have yet are added.
  python3 tools/sync_bb_box.py [write]      then: python3 tools/make_basketball.py
'write' first runs tools/sync_bb_games.py write (schedule and scores from data/sections/san-diego.json).
This replaces reading box scores in the browser: no copying data through the chat."""
import json, re, sys, os
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
if 'write' in sys.argv:   # Dec 25: bring the schedule and scores in step with the section crawl first, so new games are there to match boxes to
    sys.path.insert(0, H); import sync_bb_games; sync_bb_games.main(['write'])
n = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
BOX = H + '/data/bb_2627_box.txt'
L = open(H + '/data/bb_2627_games.txt').read().split('\n'); N = L[0][6:].split('|')
app = {}   # (date, norm name) -> (app name, is San Diego team)
for l in L[1:]:
    m = re.match(r'(\d{4}) \d{4} (.+) (\d+-\d+)$', l)
    if not m: continue
    t = m.group(2)
    m2 = (re.match(r'^(~.+?) (\d+)$', t) or re.match(r'^(~.+?) (~.+)$', t)) if t.startswith('~') else re.match(r'^(\d+) (\d+|~.+)$', t)
    if not m2: continue
    d = m.group(1); d = ('2026' if d[:2] in ('11', '12') else '2027') + '-' + d[:2] + '-' + d[2:]
    for x in m2.groups():
        nm = x[1:] if x.startswith('~') else N[int(x)]; app[(d, n(nm))] = (nm, not x.startswith('~'))
def match(nm, d):
    k = n(nm)
    if (d, k) in app: return app[(d, k)]
    for (dd, kk), v in app.items():
        if dd == d and (kk.startswith(k) or k.startswith(kk)): return v
box = open(BOX).read()
have = set(l[1:] for l in box.split('\n') if l.startswith('#'))
cls = {}
for l in box.split('\n'):
    p = l.split('|')
    if len(p) == 10 and p[1]: cls[p[2]] = p[1]
GR = {'9': 'Fr', '10': 'So', '11': 'Jr', '12': 'Sr'}
for l in open(H + '/data/bb_2627_rosters.txt'):
    if l.startswith('#') and '|' in l:
        for e in l.split('|', 1)[1].split(';'):
            f = e.split(',')
            if len(f) > 1 and f[1].strip() in GR: cls['n:' + n(f[0])] = GR[f[1].strip()]
P = json.load(open(R + '/data/players/san-diego.bb.json'))['players']
blocks, skip = {}, set()
for cid, p in P.items():
    for gid, (d, opp, k) in p.get('gl', {}).items():
        me, op = match(p['s'], d), match(opp, d)
        if not me or not op: skip.add((d, p['s'], opp)); continue
        if not me[1]: continue
        key = '%s|%s|%s' % (d, me[0], op[0])
        if key in have: continue
        slug = re.sub(r'[^a-z0-9]+', '-', p['n'].lower()).strip('-')
        c = cls.get(cid) or cls.get('n:' + n(p['n'])) or ''
        st = [int(round(k.get(x, 0))) for x in ('pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'tpm')]
        blocks.setdefault(key, []).append('|'.join([slug, c, cid] + [str(v) for v in st]))
print('%d new team-games, %d player lines; %d not in the schedule file' % (len(blocks), sum(map(len, blocks.values())), len(skip)))
for s in sorted(skip)[:5]: print('  not matched:', s)
if 'write' in sys.argv and blocks:
    open(BOX, 'a').write(''.join('#' + k + '\n' + '\n'.join(v) + '\n' for k, v in sorted(blocks.items())))
    print('written')
