"""Basketball overalls, all 10 sections (owner, Nov 28 2026, v789). usage: python3 tools/ovr/update_ovr_bb.py [dump dir]
Same engine as update_ovr.py: statewide team ratings, each game's stats weighted by the opponent (scaled within the section), players ranked
in their section, 60% fantasy points per game / 30% position stats per game / 10% season total, teammates have stats but he has none = 0.
This season counts against a starting rating (old overall pulled 15% to average, new player 62) that is worth 4 games. First run: at most 5
from the old number; after that at most 3.5 per new week. Playoff loss (from Feb 13) locks. No limit on 99s. Seniors are not removed.
Writes ovr.js bb, ovr/bb-<section>.json, tools/data/ovr_state_bb.json."""
import os, sys, json, glob, subprocess, tempfile, collections, datetime as dt, re
import numpy as np
from scipy.stats import norm
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(ROOT)
D = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()
if not os.path.exists(D + '/san-diego.json'): subprocess.run([sys.executable, 'tools/ovr/dump_all.py', D, 'bb'], check=True)
STEP, FIRST, PULL, PRIOR_G, NEW, PO = 3.5, 5, .15, 4, 62, '2027-02-13'
W1 = dt.date(2026, 11, 9); SEASON = 2026
STATE = 'tools/data/ovr_state_bb.json'
OUTSIDE = json.load(open('tools/data/outside_teams.json'))['bb']
KEY = {'PG': ['pts', 'ast', 'stl'], 'SG': ['pts', 'tpm', 'stl'], 'SF': ['pts', 'reb', 'stl'], 'PF': ['reb', 'pts', 'blk'], 'C': ['reb', 'blk', 'pts']}
low = lambda s: re.sub(r'[^a-z]', '', s.lower())
secg = {f.split('/')[3]: json.load(open(f))['games'] for f in glob.glob('api/v1/sections/*/bb/games.json')}
ALL, NAME = {}, {}
for g in secg.values():
    for x in g:
        for s in ('home', 'away'): NAME[x[s + '_id']] = x[s]
        if x.get('hs') is not None and not x.get('forfeit'): ALL[x['id']] = (x['date'][:10], x['home_id'], x['away_id'], x['hs'], x['as'])
res = collections.defaultdict(list)
for d, h, a, hs, as_ in ALL.values(): m = max(-25, min(25, hs - as_)); res[h].append((a, m)); res[a].append((h, -m))
fixed = {t: OUTSIDE[NAME[t]] for t in res if NAME.get(t) in OUTSIDE}
R = {t: fixed.get(t, 0.) for t in res}
for _ in range(60): R = {t: fixed[t] if t in fixed else sum(m + R[o] for o, m in v) / (len(v) + 2) for t, v in res.items()}
def pctiles(v):
    v = np.asarray(v, float); s = np.sort(v)
    return (np.searchsorted(s, v, 'left') + np.searchsorted(s, v, 'right')) / 2 / len(v)
def section(sec):
    d = json.load(open('%s/%s.json' % (D, sec))); P = d['players']
    games = {p['key']: [y for e in p['g'] for y in (e['gl'] or [e]) if y.get('d')] for p in P}
    idx = collections.defaultdict(list)
    for x in secg.get(sec, []): idx[x['date'][:10]].append(x)
    found = collections.defaultdict(collections.Counter)
    for p in P:
        for y in games[p['key']]:
            o = low(re.sub(r'^(vs\.?|at|@)\s+', '', y['o'], flags=re.I))
            for x in idx[y['d']]:
                if low(x['away']) == o: found[p['school']][x['home_id']] += 1
                if low(x['home']) == o: found[p['school']][x['away_id']] += 1
    sid = {s: c.most_common(1)[0][0] for s, c in found.items()}
    byname = {low(x[s]): x[s + '_id'] for x in secg.get(sec, []) for s in ('home', 'away')}
    for p in P: sid.setdefault(p['school'], byname.get(low(p['school'])))
    vals = [R[t] for t in sid.values() if t in R]; mu, sdv = (np.mean(vals), np.std(vals) or 1) if vals else (0, 1)
    om = lambda t: float(np.clip(1 + .06 * (R[t] - mu) / sdv, .92, 1.08)) if t in R else 1.  # owner Nov 29: halved
    opp, out, ms = {}, set(), collections.defaultdict(list)
    for s, t in sid.items():
        for x in secg.get(sec, []):
            if t not in (x['home_id'], x['away_id']): continue
            me = x['home_id'] == t; o = x['away_id'] if me else x['home_id']; opp[(s, x['date'][:10])] = o
            if x.get('hs') is None: continue
            ms[s].append(om(o))
            if x['date'][:10] >= PO and x['hs'] != x['as'] and (x['hs'] > x['as']) != me: out.add(s)
    boxed = collections.defaultdict(set)
    for p in P:
        for y in games[p['key']]: boxed[p['school']].add(y['d'])
    latest = max([(dt.date.fromisoformat(y['d']) - W1).days // 7 + 1 for g in games.values() for y in g] or [0])
    rows = []
    for p in P:
        s = p['school']; mine = {y['d']: y for y in games[p['key']]}
        if not mine: continue
        tot = 0; st = collections.Counter(); n = 0
        for day in sorted(boxed[s]):
            n += 1; y = mine.get(day)
            if not y: continue
            m = om(opp.get((s, day))); tot += y['f'] * m
            for k, v in y['st'].items():
                if isinstance(v, (int, float)): st[k] += v * m
        rows.append(dict(key=p['key'], sub=p['sub'], tot=tot, n=n, st=st, lvl=.75 * ((np.mean(ms[s]) if ms[s] else 1) - 1), played=len(mine)))
    target = {}
    if rows:
        grp = collections.defaultdict(list)
        for r in rows: grp[r['sub']].append(r)
        for g, L in grp.items():
            mean = sum(r['tot'] for r in L) / sum(r['n'] for r in L)
            a = np.array([(r['tot'] + 3 * mean) / (r['n'] + 3) for r in L]); b = np.array([r['tot'] for r in L])
            kp = np.mean([pctiles([r['st'].get(k, 0) / (r['n'] + 3) for r in L]) for k in KEY.get(g, KEY['SF'])], axis=0)
            for i, r in enumerate(L): r['za'] = (a[i] - a.mean()) / (a.std() or 1); r['zb'] = (b[i] - b.mean()) / (b.std() or 1); r['pk'] = kp[i]
        A = pctiles([r['za'] for r in rows]); B = pctiles([r['zb'] for r in rows])
        C = pctiles([.6 * A[i] + .1 * B[i] + .3 * r['pk'] for i, r in enumerate(rows)]); S = pctiles([r['lvl'] for r in rows]); ml = np.mean([r['lvl'] for r in rows])
        for i, r in enumerate(rows):
            v = 70 + 11 * norm.ppf(min(C[i], 1 - .5 / len(rows))) + 15.4 * (r['lvl'] - ml)
            target[r['key']] = (float(v), r['played'], [max(1, min(99, int(round(x * 100)))) for x in (A[i], B[i], r['pk'], S[i])])
    return d, target, latest, {p['key'] for p in P if p['school'] in out}
js = open('ovr.js').read(); OVR = json.loads(js[js.index('OVR_ALL=') + 8:js.rindex(';')])
state = json.load(open(STATE)) if os.path.exists(STATE) else None
new_state = {'season': SEASON, 'sections': {}}
os.makedirs('ovr', exist_ok=True)
for sec in ['san-diego'] + sorted(s for s in secg if s != 'san-diego'):
    if not os.path.exists('%s/%s.json' % (D, sec)): continue
    d, target, latest, out = section(sec)
    old = (state or {}).get('sections', {}).get(sec); prevP = old['players'] if old else {}
    live = {k: v[0] for k, v in OVR['bb'].items()} if sec == 'san-diego' else (d['live'] if not old else {})
    base_vals = list(live.values()) if not old else [v[1] for v in prevP.values()]
    avg = np.mean(base_vals) if base_vals else 70
    keys = set(target) | set(prevP) | (set(live) if sec == 'san-diego' else set())
    st = {}
    for k in sorted(keys):
        q = prevP.get(k)   # [base, value, locked, season, first-run flag, season start]
        t, n = (target[k][0], target[k][1]) if k in target else (None, 0)
        if q and q[3] == SEASON and (q[2] or t is None): st[k] = q; continue
        if q and q[3] == SEASON: start = q[5]
        elif q: start = q[1] - PULL * (q[1] - avg)
        elif not old and live.get(k): start = live[k] - PULL * (live[k] - avg)
        else: start = NEW
        v = start if t is None else (PRIOR_G * start + n * t) / (PRIOR_G + n)
        flag = 0; base = None
        if not old and live.get(k): base, flag = live[k], 1
        elif q and q[3] == SEASON: flag = 1 if latest <= old['week'] and q[4] else 0; base = q[1] if latest > old['week'] else q[0]
        elif q: base = start
        if base is not None: lim = FIRST if flag else STEP; v = float(np.clip(v, base - lim, base + lim))
        st[k] = [None if base is None else round(float(base), 2), round(float(v), 2), k in out, SEASON, flag, round(float(start), 2)]
    final = {k: int(max(45, min(99, round(q[1])))) for k, q in st.items()}
    new_state['sections'][sec] = {'week': latest, 'players': st}
    if sec == 'san-diego':
        for k, v in final.items(): OVR['bb'][k] = [v] + (target[k][2] if k in target else (OVR['bb'].get(k) or [0, 50, 50, 50, 50])[1:])
    else:
        json.dump({'ovr': final}, open('ovr/bb-%s.json' % sec, 'w'), separators=(',', ':'))
    ch = [abs(final[k] - live[k]) for k in final if live.get(k)]
    print(sec, 'week', latest, 'players', len(final), 'with games', len(target), '99s', sum(v == 99 for v in final.values()), 'moved max', max(ch or [0]))
open('ovr.js', 'w').write('/* Varsity player overalls (OVR): fb by tools/ovr/update_ovr.py, bb by tools/ovr/update_ovr_bb.py. Do not edit by hand. */\nwindow.OVR_ALL=' + json.dumps(OVR, separators=(',', ':')) + ';\n')
json.dump(new_state, open(STATE, 'w'), separators=(',', ':'))
