"""Basketball overalls, every section in every state (owner, Nov 28 2026, v789). usage: python3 tools/ovr/update_ovr_bb.py [dump dir] [--reset]
--reset (owner Dec 8, run once): players with games this season get exactly this season's score, no old-rating pull and no weekly cap; the next normal run caps at 3.5 a week from there.
Same engine as update_ovr.py: statewide team ratings, each game's stats weighted by the opponent (scaled within the section), players ranked
in their section with ALL positions together (owner Dec 8): 70% fantasy points per game played (opponent-adjusted, blended with 3 games of the
section average so 1-2 game players don't jump) / 20% all-around (how many of pts, reb, ast, stl, blk, 3s he is clearly above most players in) / 10% season total.
This season counts against a starting rating (old overall pulled 15% to average, new player 62) that is worth 4 games. First run: at most 5
from the old number; after that at most 3.5 per new week. Playoff loss (from Feb 13) locks. 99 only if earned, 6+ games, at most 1 per 375 players per section, rounded up (owner Dec 8). Seniors are not removed.
Writes ovr.js bb, ovr/bb-<section>.json, tools/data/ovr_state_bb.json."""
import os, sys, json, glob, subprocess, tempfile, collections, datetime as dt, re
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import clean as CL
from scipy.stats import norm
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(ROOT)
RESET = '--reset' in sys.argv   # owner Dec 8: one-time catch-up: every player with games this season goes straight to this season's score (no old-rating pull, no 3.5 cap); later weekly runs cap from there
ARGS = [a for a in sys.argv[1:] if a != '--reset']
D = ARGS[0] if ARGS else tempfile.mkdtemp()
if not os.path.exists(D + '/san-diego.json'): subprocess.run([sys.executable, 'tools/ovr/dump_all.py', D, 'bb'], check=True)
STEP, FIRST, PULL, PRIOR_G, NEW, PO = 3.5, 5, .15, 4, 62, '2027-02-13'
W1 = dt.date(2026, 11, 9); SEASON = 2026
STATE = 'tools/data/ovr_state_bb.json'
EARN99, MIN99G = 98.5, 6   # owner Dec 6: a 99 must be earned (score rounds to 99) with 6+ games
def MAX99(n): return -(-n // 375)   # owner Dec 8: at most 1 per 375 players per section, rounded UP (1,248 -> 4); a max, not a quota
OUTSIDE = json.load(open('tools/data/outside_teams.json'))['bb']
low = lambda s: re.sub(r'[^a-z]', '', s.lower())
LO, HI = '2026-11-01', '2027-07-01'   # owner Dec 6: games before Nov 1 (summer/fall circuit) do not count; the same game twice counts once
secg = {f.split('/')[3]: CL.dedupe_games([x for x in json.load(open(f))['games'] if LO <= x['date'][:10] < HI]) for f in glob.glob('api/v1/sections/*/bb/games.json')}
ALL, NAME = {}, {}
for g in secg.values():
    for x in g:
        for s in ('home', 'away'): NAME[x[s + '_id']] = x[s]
        if x.get('hs') is not None and not x.get('forfeit'): ALL[x['id']] = (x['date'][:10], x['home_id'], x['away_id'], x['hs'], x['as'])
res = collections.defaultdict(list)
PH = {t for t, n in NAME.items() if CL.is_placeholder(n)}   # owner Dec 6: placeholder opponents: neutral, not in team ratings
for d, h, a, hs, as_ in ALL.values():
    if h in PH or a in PH: continue
    m = max(-25, min(25, hs - as_)); res[h].append((a, m)); res[a].append((h, -m))
fixed = {t: OUTSIDE[NAME[t]] for t in res if NAME.get(t) in OUTSIDE}
R = {t: fixed.get(t, 0.) for t in res}
for _ in range(60): R = {t: fixed[t] if t in fixed else sum(m + R[o] for o, m in v) / (len(v) + 2) for t, v in res.items()}
def pctiles(v):
    v = np.asarray(v, float); s = np.sort(v)
    return (np.searchsorted(s, v, 'left') + np.searchsorted(s, v, 'right')) / 2 / len(v)
def section(sec):
    d = json.load(open('%s/%s.json' % (D, sec)))
    allk = {p['key'] for p in d['players']}
    P, cc = CL.clean_players(d['players'], LO, HI); d['players'] = P; d['dropped'] = allk - {p['key'] for p in P}
    if cc: print(sec, 'input guards:', dict(cc), flush=True)
    d['_info'] = {'guards': dict(cc), 'est': {p['key'] for p in P if p.get('est')}}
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
    om = lambda t: 1. if t in PH else float(np.clip(1 + .06 * (R[t] - mu) / sdv, .92, 1.08)) if t in R else 1.  # owner Nov 29: halved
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
    if rows:   # owner Dec 8: basketball players are compared across ALL positions; fantasy points per game lead, single stats don't
        CATS = [k for k in ('pts', 'reb', 'ast', 'stl', 'blk', 'tpm') if any(r['st'].get(k) for r in rows)]   # 3s are not in every section's box scores
        mean = sum(r['tot'] for r in rows) / max(1, sum(r['played'] for r in rows))
        a = [(r['tot'] + 3 * mean) / (r['played'] + 3) for r in rows]   # per game PLAYED, 3 games of section average blended in
        b = [r['tot'] for r in rows]
        cp = [pctiles([r['st'].get(k, 0) / (r['played'] + 1) for r in rows]) for k in CATS]
        br = [sum(1 for c in cp if c[i] >= .75) + float(np.mean([c[i] for c in cp])) for i in range(len(rows))]   # categories he is top-quarter in, mean rank breaks ties
        A, B, K = pctiles(a), pctiles(b), pctiles(br)
        C = pctiles([.7 * A[i] + .1 * B[i] + .2 * K[i] for i in range(len(rows))]); S = pctiles([r['lvl'] for r in rows]); ml = np.mean([r['lvl'] for r in rows])
        for i, r in enumerate(rows):
            v = 70 + 11 * norm.ppf(min(C[i], 1 - .5 / len(rows))) + 15.4 * (r['lvl'] - ml)
            target[r['key']] = (float(v), r['played'], [max(1, min(99, int(round(x * 100)))) for x in (A[i], B[i], K[i], S[i])])
    return d, target, latest, {p['key'] for p in P if p['school'] in out}
js = open('ovr.js').read(); OVR = json.loads(js[js.index('OVR_ALL=') + 8:js.rindex(';')])
state = json.load(open(STATE)) if os.path.exists(STATE) else None
new_state = {'season': SEASON, 'sections': {}}
os.makedirs('ovr', exist_ok=True)
RUN = {'sport': 'bb', 'built': dt.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 'sections': {}}
for sec in ['san-diego'] + sorted(s for s in secg if s != 'san-diego'):
    if not os.path.exists('%s/%s.json' % (D, sec)): continue
    d, target, latest, out = section(sec)
    old = (state or {}).get('sections', {}).get(sec); prevP = old['players'] if old else {}
    live = {k: v[0] for k, v in OVR['bb'].items()} if sec == 'san-diego' else (d['live'] if not old else {})
    base_vals = list(live.values()) if not old else [v[1] for v in prevP.values()]
    avg = np.mean(base_vals) if base_vals else 70
    keys = (set(target) | set(prevP) | (set(live) if sec == 'san-diego' else set())) - d['dropped']   # owner Dec 6: fake / duplicate rows get no overall
    st = {}
    for k in sorted(keys):
        q = prevP.get(k)   # [base, value, locked, season, first-run flag, season start]
        t, n = (target[k][0], target[k][1]) if k in target else (None, 0)
        if q and q[3] == SEASON and (q[2] or (t is None and not RESET)): st[k] = q; continue
        if q and q[3] == SEASON: start = q[5]
        elif q: start = q[1] - PULL * (q[1] - avg)
        elif not old and live.get(k) and sec == 'san-diego': start = live[k] - PULL * (live[k] - avg)
        elif not old and t is not None: start = t   # owner Dec 6: a new section starts at its target (its live number was the app's old formula)
        else: start = NEW
        v = start if t is None else (PRIOR_G * start + n * t) / (PRIOR_G + n)
        flag = 0; base = None
        if not old and live.get(k) and sec == 'san-diego': base, flag = live[k], 1
        elif q and q[3] == SEASON: flag = 1 if latest <= old['week'] and q[4] else 0; base = q[1] if latest > old['week'] else q[0]
        elif q: base = start
        if base is not None: lim = FIRST if flag else STEP; v = float(np.clip(v, base - lim, base + lim))
        if RESET and t is not None: v, start, base, flag = float(t), float(t), float(t), 0
        elif RESET and q: v = min(88., q[1] - .45 * (q[1] - avg)); start, base, flag = v, v, 0   # owner Dec 8: no games yet this season: last year's level, pulled 45% to average, at most 88
        st[k] = [None if base is None else round(float(base), 2), round(float(v), 2), k in out, SEASON, flag, round(float(start), 2)]
    final = {k: int(max(45, min(99, round(q[1])))) for k, q in st.items()}
    # owner Dec 6: a 99 only if earned (this run's score rounds to 99 and 6+ games), at most MAX99 in the section,
    # best scores first; a tie that would pass the max gets none; any other 99 becomes 98
    cand = sorted((k for k in final if final[k] == 99 and k in target and target[k][0] >= EARN99 and target[k][1] >= MIN99G), key=lambda k: -target[k][0])
    cap = MAX99(len(final))
    while 0 < cap < len(cand) and abs(target[cand[cap]][0] - target[cand[cap - 1]][0]) < 1e-9: cap -= 1
    top = set(cand[:cap]); final = {k: (98 if v == 99 and k not in top else v) for k, v in final.items()}
    new_state['sections'][sec] = {'week': latest, 'players': st}
    prev = {k: v[0] for k, v in OVR['bb'].items()} if sec == 'san-diego' else (json.load(open('ovr/bb-%s.json' % sec))['ovr'] if os.path.exists('ovr/bb-%s.json' % sec) else {})
    RUN['sections'][sec] = CL.section_report(final if sec != 'san-diego' else {**{k: v[0] for k, v in OVR['bb'].items() if k not in d['dropped']}, **final}, prev, d, MAX99(len(final)), latest)
    if sec == 'san-diego':
        for k in d['dropped']: OVR['bb'].pop(k, None)
        for k, v in final.items(): OVR['bb'][k] = [v] + (target[k][2] if k in target else (OVR['bb'].get(k) or [0, 50, 50, 50, 50])[1:])
    else:
        json.dump({'ovr': final}, open('ovr/bb-%s.json' % sec, 'w'), separators=(',', ':'))
    ch = [abs(final[k] - live[k]) for k in final if live.get(k)]
    print(sec, 'week', latest, 'players', len(final), 'with games', len(target), '99s', sum(v == 99 for v in final.values()), 'moved max', max(ch or [0]))
open('ovr.js', 'w').write('/* Varsity player overalls (OVR): fb by tools/ovr/update_ovr.py, bb by tools/ovr/update_ovr_bb.py. Do not edit by hand. */\nwindow.OVR_ALL=' + json.dumps(OVR, separators=(',', ':')) + ';\n')
json.dump(new_state, open(STATE, 'w'), separators=(',', ':'))
json.dump(RUN, open('tools/data/ovr_run_bb.json', 'w'), indent=0, sort_keys=True)   # read by tools/ovr/health.py
