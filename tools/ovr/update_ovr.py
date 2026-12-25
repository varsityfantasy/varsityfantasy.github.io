"""Football overalls, every section in every state (owner, Nov 28 2026, v788). usage: python3 tools/ovr/update_ovr.py   (needs numpy, scipy, playwright)
Writes the fb part of ovr.js (San Diego; bb untouched), ovr/<section>.json and tools/data/ovr_state.json. Then bump APP_BUILD + sw.js CACHE.
Rules: team ratings from all results; each game's stats weighted by that opponent (scaled within the player's section); players ranked only in
their section; 25% fantasy points per game / 10% fantasy season total / 65% position stats per game (owner Dec 5); no game = bye; teammates have stats but he has none = 0; a team
with no stats = skipped; 99 only if earned with 6+ games, at most 1 per 500 players per section, rounded up (owner Dec 6, v961); playoff loss (week 12+) or finished schedule locks the rating; moves at most 3.5 per new week (first run: San Diego 5 from the
old live number, a new section straight to its target); new season starts 15% of the way back to average and counts like 4 games (new players 62); The owner's manual
99s stay 99. Seniors are NOT removed (owner will say when). Do not run make_ovr.py's football output over this."""
import os, sys, json, glob, subprocess, tempfile, collections, datetime as dt, re
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import clean as CL
from scipy.stats import norm
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(ROOT)
D = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()
if not os.path.exists(D + '/san-diego.json'): subprocess.run([sys.executable, 'tools/ovr/dump_all.py', D], check=True)
STEP, FIRST, PULL, PRIOR_G, NEW, PO_WEEK = 3.5, 5, .15, 4, 62, 12
_QP = [(0, 98.4), (.002, 98.4), (.008, 94.5), (.025, 89.5), (.070, 84.5), (.160, 79.5), (.420, 69.5), (.750, 60), (1, 45)]   # owner Dec 1: stricter. 99 is separate: at most N99 per section (8 per 3,900 players)   # top share -> rating (~40 players 95+ of 3,900)
EARN99 = 98.5   # owner Dec 6: a 99 must be earned: the standard's own score (70 + 11 x normal score of the section rank, QB +3, DB +3, WR/DL -0.3) rounds to 99 or more
MIN99G = 6   # owner Dec 6: a 99 needs 6 or more games played
def MAX99(n): return -(-n // 500)   # owner Dec 6 (v961): at most 1 per 500 players in a section, rounded UP (200 -> 1, 501 -> 2, 4,000 -> 8); a max, never a quota to fill
def QUOTA(p): return float(np.interp(p, [a for a, b in _QP], [b for a, b in _QP]))
MANUAL99_FILE = 'tools/data/ovr_state.json'
OUTSIDE = json.load(open('tools/data/outside_teams.json'))['fb']   # hand-set opponents (any team outside a section)
KEY = {'QB': ['passYd', 'passTD', 'rushYd'], 'RB': ['rushYd', 'rushTD', 'recYd'], 'WR': ['recYd', 'rec', 'recTD'], 'TE': ['recYd', 'rec', 'recTD'],
       'DL': ['sack', 'tfl', 'tkl'], 'LB': ['tkl', 'tfl', 'sack'], 'DB': ['tkl', 'dInt', 'pbu'], 'DEF': ['tkl', 'tfl', 'sack', 'dInt'], 'K': ['fgm', 'xpm']}
DIVM = {'Open Division': 1.05, 'Division I': 1.0, 'Division II': .96, 'Division III': .92, 'Division IV': .88, 'Division V': .84, 'Division V-AA': .80}   # owner Dec 1: softened (was 1.10 ... .60)
sys.path.insert(0, 'tools'); import appsrc; src = appsrc.read_app('.'); part = src[src.index('const PO_DEFS='):src.index('function buildBrackets')]; DIV = {}
for ln in part.split('\n'):
    m = re.search(r"(Open Division|Division [IVA-]+)'", ln)
    if m:
        names = [x or y for x, y in re.findall(r"T\((?:'([^']+)'|\"([^\"]+)\")", ln)]
        by = re.search(r"\]\],\[(.+?)\]\)", ln)
        if by: names += [x or y for x, y in re.findall(r"'([^']+)'|\"([^\"]+)\"", by.group(1))]
        DIV.update({n: m.group(1) for n in names})
AL = {'Army-Navy': 'Army and Navy Academy', 'Central': 'Central Union', 'Christian': 'Christian High', 'Mt. Carmel': 'Mount Carmel', "O'Farrell Charter": "O'Farrell", 'Southwest EC': 'Southwest (El Centro)', 'Southwest SD': 'Southwest San Diego'}
sd = json.load(open(D + '/san-diego.json'))
g0 = next(g for g in sd['games'] if g.get('w') and g.get('d')); m0 = dt.date.fromisoformat(g0['d'])   # same as the app's SEC_W1
W1 = m0 - dt.timedelta(days=m0.weekday(), weeks=g0['w'] - 1)
wk = lambda d: max(1, (dt.date.fromisoformat(d[:10]) - W1).days // 7 + 1)
SEASON = W1.year
LO, HI = '%d-01-01' % SEASON, '%d-01-01' % (SEASON + 1)   # owner Dec 6: games dated in the next season (fall 2027) are left out
# ---- all games, statewide, by team id ----
api, secg = {}, {}
for f in glob.glob('api/v1/sections/*/fb/games.json'):
    s = f.split('/')[3]; secg[s] = CL.dedupe_games([x for x in json.load(open(f))['games'] if x['date'][:10] < HI])   # owner Dec 6: no 2027 dates, same game twice = once
    for x in secg[s]: api[x['id']] = x
low = lambda s: re.sub(r'[^a-z]', '', s.lower())
ID = collections.defaultdict(collections.Counter)
bydate = collections.defaultdict(list)
for x in secg['san-diego']: bydate[x['date'][:10]].append(x)
for a in sd['games']:
    if a.get('hs') is None: continue
    for x in bydate[a['d']]:
        for t, ts, o, os_ in (('h', 'hs', 'a', 'as'), ('a', 'as', 'h', 'hs')):
            for side, oth, s1, s2 in (('home', 'away', 'hs', 'as'), ('away', 'home', 'as', 'hs')):
                if x.get(s1) == a[ts] and x.get(s2) == a[os_] and (low(x[side])[:5] == low(a[t])[:5] or low(x[oth])[:5] == low(a[o])[:5]): ID[a[t]][x[side + '_id']] += 1
ID = {k: v.most_common(1)[0][0] for k, v in ID.items()}
ALL = {}; NAME = {}
for x in api.values():
    for s in ('home', 'away'): NAME[x[s + '_id']] = x[s]
    if x.get('hs') is not None and not x.get('forfeit'): ALL[(x['date'][:10], frozenset((x['home_id'], x['away_id'])))] = (x['home_id'], x['away_id'], x['hs'], x['as'])
for a in sd['games']:
    h, v = ID.get(a['h'], a['h']), ID.get(a['a'], a['a'])
    NAME.setdefault(h, a['h']); NAME.setdefault(v, a['a'])
    if a.get('hs') is not None: ALL.setdefault((a['d'], frozenset((h, v))), (h, v, a['hs'], a['as']))
_rc = {}
PH = {t for t, n in NAME.items() if CL.is_placeholder(n)}   # owner Dec 6: 'Varsity Opponent', 'Tournament Opponent' ...: neutral (x1.00)
# owner Dec 1: team strength comes from MaxPreps rating (tools/data/maxpreps_ca_<season>.json, one scale for every California section; refresh weekly in season).
# Each game's stats are weighted by the opponent's latest rating; teams MaxPreps does not list (out of state, 8-man) get my results-only rating mapped onto the MaxPreps scale.
_mf = 'tools/data/maxpreps_ca_%d.json' % SEASON
MP = json.load(open(_mf))['teams'] if os.path.exists(_mf) else None
if MP:
    _all = np.array([v[0] for d_ in MP.values() for v in d_.values()]); MPMU, MPSD = float(_all.mean()), float(_all.std())
    _cnt = collections.defaultdict(collections.Counter)
    for s_, L_ in secg.items():
        for x_ in L_:
            for k_ in ('home_id', 'away_id'): _cnt[x_[k_]][s_] += 1
    _sec = {t_: c_.most_common(1)[0][0] for t_, c_ in _cnt.items()}
    _idx = {sec_: {low(n_): v_[0] for n_, v_ in d_.items()} for sec_, d_ in MP.items()}
    def mp_rating(t):
        d_ = _idx.get(_sec.get(t, ''), {}); n_ = low(NAME.get(t, ''))
        if n_ in d_: return d_[n_]
        c_ = [v_ for k_, v_ in d_.items() if n_ and len(n_) >= 6 and (k_.startswith(n_[:8]) or n_.startswith(k_[:8]))]
        return c_[0] if len(c_) == 1 else None
_pf = 'tools/data/team_ratings_%d.json' % (SEASON - 1)
PRIOR = {x['id']: x['p'] for x in json.load(open(_pf))['teams']} if os.path.exists(_pf) else {}
def ratings(week):
    if week not in _rc:
        res = collections.defaultdict(list)
        for (d, _), (h, a, hs, as_) in ALL.items():
            if h in PH or a in PH: continue   # owner Dec 6: placeholder opponents stay out of team ratings
            if wk(d) <= week: m = max(-28, min(28, hs - as_)); res[h].append((a, m)); res[a].append((h, -m))
        fixed = {t: v for t in res for n, v in OUTSIDE.items() if NAME.get(t) == n}
        P = {t: PRIOR.get(t, 0.) for t in res}; K = 8 if PRIOR else 2   # owner Dec 1: last season's rating (tools/ovr/team_ratings.py) counts as K=8 games, so a 1-0 Division V team stays below a 0-1 Division I team
        R = {t: fixed.get(t, P[t]) for t in res}
        for _ in range(60): R = {t: fixed[t] if t in fixed else (K * P[t] + sum(m + R[o] for o, m in v)) / (len(v) + K) for t, v in res.items()}
        if MP:   # map onto the MaxPreps scale
            got = {t: mp_rating(t) for t in R}; pairs = [(R[t], g) for t, g in got.items() if g is not None]
            sl, ic = np.polyfit([p[0] for p in pairs], [p[1] for p in pairs], 1)
            R = {t: (got[t] if got[t] is not None else float(ic + sl * R[t])) for t in R}
            if week == 1 or not hasattr(ratings, 'told'): ratings.told = 1; print('maxpreps matched %d of %d teams (fit %.2f x + %.1f)' % (len(pairs), len(R), sl, ic))
        _rc[week] = R
    return _rc[week]
# owner Dec 6: six-man, eight-man and nine-man football players get no overall and do not count in their section. Source: MaxPreps' own
# league/division labels in api/v1/sections/*/fb/teams.json and data/sections/*.json ('(6 Man)', '8-Man Freelance', 'Division 8 Man', '(9 Man)').
_NM = re.compile(r'\b(6|six|8|eight|9|nine)[ -]?man\b', re.I)
NON11, NON11_NAME = set(), collections.defaultdict(set)
for f in glob.glob('api/v1/sections/*/fb/teams.json') + glob.glob('data/sections/*.json'):   # both: a stale committed api once lacked the labels
    if f.endswith('index.json'): continue
    sec_ = f.split('/')[3] if f.startswith('api') else os.path.basename(f)[:-5]
    for t in json.load(open(f)).get('teams' if f.startswith('api') else 'schools') or []:
        if _NM.search('%s | %s' % (t.get('division') or '', t.get('league') or '')) or t.get('size') in (6, 8, 9): NON11.add(t['id']); NON11_NAME[sec_].add(low(t['name']))
def pctiles(v):
    v = np.asarray(v, float); s = np.sort(v)
    return (np.searchsorted(s, v, 'left') + np.searchsorted(s, v, 'right')) / 2 / len(v)
def section(sec):
    d = json.load(open('%s/%s.json' % (D, sec))); home = sec == 'san-diego'
    allk = {p['key'] for p in d['players']}
    P, cc = CL.clean_players(d['players'], LO, HI, lambda p: 'K' if p['sub'] == 'K' else 'D' if p['sub'] in ('DL', 'LB', 'DB', 'DEF') else 'O'); d['players'] = P
    if cc: print(sec, 'input guards:', dict(cc), flush=True)
    d['_info'] = {'guards': dict(cc), 'non11_schools': [], 'unlabeled_non11': [], 'est': {p['key'] for p in P if p.get('est')}}
    d['dropped'] = allk - {p['key'] for p in P}
    # each school's games: week -> (opponent id, result known, won)
    sched = collections.defaultdict(dict); sid = {}
    if home:
        for s in {p['school'] for p in P}:
            n = AL.get(s, s)
            for g in d['games']:
                if n not in (g['h'], g['a']): continue
                me, other = ('h', 'a') if g['h'] == n else ('a', 'h'); sc = g.get('hs') is not None
                won = sc and (g['hs'] > g['as']) == (me == 'h') and g['hs'] != g['as']
                sched[s][g['w']] = (ID.get(g[other], g[other]), sc, won, g.get('k') == 'P'); sid[s] = ID.get(n, n)
    else:
        found = collections.defaultdict(collections.Counter)
        idx = collections.defaultdict(list)
        for x in secg[sec]: idx[x['date'][:10]].append(x)
        for p in P:
            for g in p['g']:
                for x in idx[g['d'][:10]]:
                    if x['away'] == g['o']: found[p['school']][x['home_id']] += 1
                    if x['home'] == g['o']: found[p['school']][x['away_id']] += 1
        sid = {s: c.most_common(1)[0][0] for s, c in found.items()}
        drop = {s for s in {p['school'] for p in P} if sid.get(s) in NON11 or (s not in sid and low(s) in NON11_NAME[sec])}
        if drop:
            d['dropped11'] = {p['key'] for p in P if p['school'] in drop}; P = [p for p in P if p['school'] not in drop]; d['players'] = P
            for s in drop: sid.pop(s, None)
            print(sec, 'non-11-man schools left out:', len(drop), flush=True); d['_info']['non11_schools'] = sorted(drop)
        # owner Dec 6: rank each card at the position he is LISTED at (his roster); with none listed, the pipeline's estimate from his dominant stats
        rp = 'data/rosters/%s.fb.json' % sec; RO_ = json.load(open(rp))['players'] if os.path.exists(rp) else {}; pc = collections.Counter()
        for p in P:
            lp = CL.listed_pos(p, RO_)
            if lp is None: pc['estimated position'] += 1; d['_info']['est'].add(p['key'])
            elif lp != p['sub']: pc['listed position used'] += 1; p['sub'] = lp
        print(sec, 'positions:', dict(pc), flush=True)
        # teams with no MaxPreps label that mostly play non-11-man teams: listed for the owner, not left out
        for s, t in sid.items():
            op = [x['away_id'] if x['home_id'] == t else x['home_id'] for x in secg[sec] if t in (x['home_id'], x['away_id']) and x.get('hs') is not None]
            if len(op) >= 3 and sum(o in NON11 for o in op) * 2 >= len(op): d['_info']['unlabeled_non11'].append(s); print(sec, 'UNLABELED, plays mostly non-11-man teams:', s, sum(o in NON11 for o in op), 'of', len(op), flush=True)
        for s, t in sid.items():
            for x in secg[sec]:
                if t not in (x['home_id'], x['away_id']): continue
                me = x['home_id'] == t; sc = x.get('hs') is not None; w = wk(x['date'])
                won = sc and x['hs'] != x['as'] and (x['hs'] > x['as']) == me
                sched[s][w] = (x['away_id'] if me else x['home_id'], sc, won, w >= PO_WEEK)
    if not any(p['g'] for p in P): return None   # owner Dec 12: nothing to rate (e.g. every school is 6/8/9-man)
    latest = max([w for s in sched.values() for w, g in s.items() if g[1]] or [max(g['w'] for p in P for g in p['g'])])
    end, elim, locked = {}, {}, {}
    for s, G in sched.items():
        out = [w for w, g in G.items() if g[3] and g[1] and not g[2]]
        end[s] = min(out) if out else max(G)
        locked[s] = bool(out) or (all(g[1] for g in G.values()) and max(G) <= latest - 2)
    boxed = collections.defaultdict(set)
    for p in P:
        for g in p['g']: boxed[p['school']].add(g['w'])
    cut = {p['key']: min(latest, end.get(p['school'], latest)) if locked.get(p['school']) else latest for p in P}
    def run(c):
        R = ratings(c); vals = [R[t] for t in sid.values() if t in R]; mu, sdv = np.mean(vals), (np.std(vals) or 1)  # owner Dec 1: compare to own section only
        om = lambda t: 1. if t in PH else float(np.clip(1 + .22 * (R.get(t, mu) - mu) / sdv, .70, 1.30)) if t is not None else 1.  # owner Dec 1: harder schedule earns more, softer schedule earns less (was .06, .92-1.08)
        REL = .10   # owner Dec 5: 10% of the opponent-strength multiplier compares the opponent with the player's own team, 90% with the section average
        omr = lambda t, me: om(t) if (t is None or t in PH or me is None or me not in R) else float(np.clip((1 - REL) * (1 + .22 * (R.get(t, mu) - mu) / sdv) + REL * (1 + .22 * (R.get(t, mu) - R[me]) / sdv), .70, 1.30))
        rows = []
        for p in P:
            s = p['school']; G = sched.get(s, {}); mine = {g['w']: g for g in p['g'] if g['w'] <= c}
            if not mine: continue
            weeks = sorted(set(mine) | {w for w in boxed[s] if w <= min(c, end.get(s, c)) and (w in G)})
            tot = 0; st = collections.Counter(); n = 0; gp = 0
            dmult = 1.   # owner Dec 1: NO division weighting (divisions are only set at the playoffs, ratings change weekly); level comes from each opponent's results rating only
            for w in weeks:
                g = mine.get(w); n += g['n'] if g else 1; gp += g['n'] if g else 0
                if not g: continue
                m = omr(G[w][0] if w in G else None, sid.get(s)) * dmult; tot += g['f'] * m
                for k, v in g['st'].items():
                    if isinstance(v, (int, float)): st[k] += v * m
            ms = [om(g[0]) for w, g in G.items() if w <= c and g[1]]
            dm = DIVM[DIV[AL.get(s, s)]] - .85 if home and AL.get(s, s) in DIV else 0
            rows.append(dict(key=p['key'], school=s, sub=p['sub'], tot=tot, n=n, gp=gp, st=st, lvl=(np.mean(ms) if ms else 1) - 1))   # owner Dec 1: schedule strength only; no credit for the team's own division/strength
        if not any(r['tot'] for r in rows): return {}
        grp = collections.defaultdict(list)
        for r in rows: grp[r['sub']].append(r)
        for g, L in grp.items():
            mean = sum(r['tot'] for r in L) / sum(r['n'] for r in L)
            a = np.array([(r['tot'] + 2 * mean) / (r['n'] + 2) for r in L]); b = np.array([r['tot'] for r in L])
            ks = KEY.get(g, KEY['DEF']); kp = np.mean([pctiles([r['st'].get(k, 0) / (r['n'] + 2) for r in L]) for k in ks], axis=0)
            for i, r in enumerate(L):
                r['za'] = (a[i] - a.mean()) / (a.std() or 1); r['zb'] = (b[i] - b.mean()) / (b.std() or 1); r['pk'] = kp[i]
        A = pctiles([r['za'] for r in rows]); B = pctiles([r['zb'] for r in rows])
        w = [.25 * A[i] + .1 * B[i] + .65 * r["pk"] for i, r in enumerate(rows)]; C = pctiles(w); ml = np.mean([r['lvl'] for r in rows]); S = pctiles([r['lvl'] for r in rows])
        out = {}
        for i, r in enumerate(rows):
            v = 70 + 11 * norm.ppf(min(C[i], 1 - .5 / len(rows)))
            if r['sub'] == 'QB': v += 3
            if r['sub'] in ('WR', 'DL'): v -= .3
            if r['sub'] == 'DB': v += 3.0   # owner Dec 5: equal boost for every DB (+3.0 points = 4% of a 75 rating); was x0.97, which hurt high ratings more
            out[r['key']] = (float(v) if r['gp'] >= MIN99G else min(float(v), EARN99 - .01), [max(1, min(99, int(round(x * 100)))) for x in (A[i], B[i], r['pk'], S[i])])
        order = sorted(out, key=lambda k: -out[k][0]); n = len(order); j = 0   # owner Dec 1: fixed quotas by rank, so the top stays rare; equal scores share one rating
        while j < n:
            e = j
            while e + 1 < n and abs(out[order[e + 1]][0] - out[order[j]][0]) < 1e-9: e += 1
            for k in order[j:e + 1]: q_ = QUOTA((j + e + 1) / 2 / n); out[k] = (99. if out[k][0] >= EARN99 else q_, out[k][1], out[k][0], q_)   # owner Dec 6: 99 only if earned; the max per section is applied after all lock weeks
            j = e + 1
        return out
    runs = {c: run(c) for c in set(cut.values())}
    target = {p['key']: runs[cut[p['key']]][p['key']] for p in P if p['key'] in runs[cut[p['key']]]}
    # owner Dec 12: a player whose only games come after his team's lock week (e.g. a Week 13 playoff line after the schedule ended) still gets an overall, from the latest week
    late = [p['key'] for p in P if p['key'] not in target and p['g']]
    if late:
        lw = max([latest] + [g['w'] for p in P if p['key'] in set(late) for g in p['g']])   # Dec 25: a game newer than the last scored week (its score is not in yet) counts too
        if lw not in runs: runs[lw] = run(lw)
        target.update({k: runs[lw][k] for k in late if k in runs[lw]})
        print(sec, 'games only after the lock week, rated at the latest week:', sum(k in target for k in late), flush=True)
    return d, target, cut, {s: end[s] for s in end}, {p['key']: locked.get(p['school'], False) for p in P}, latest
js = open('ovr.js').read(); OVR = json.loads(js[js.index('OVR_ALL=') + 8:js.rindex(';')])
state = json.load(open(MANUAL99_FILE)) if os.path.exists(MANUAL99_FILE) else None
REBASE = not (state or {}).get('quota')
man99 = set()   # owner Dec 1: the 99 cap is rank-based now (top 8 per 3,900 players); no hand-picked list
new_state = {'season': SEASON, 'manual99': sorted(man99), 'quota': 1, 'sections': {}}
os.makedirs('ovr', exist_ok=True)
RUN = {'sport': 'fb', 'built': dt.datetime.utcnow().strftime('%Y-%m-%dT%H:%MZ'), 'sections': {}}
for sec in ['san-diego'] + sorted(s for s in secg if s != 'san-diego'):
    if not os.path.exists('%s/%s.json' % (D, sec)): continue
    r_ = section(sec)
    if r_ is None: print(sec, 'no 11-man players with games: skipped', flush=True); continue
    d, target, cut, end, lock, latest = r_
    old = (state or {}).get('sections', {}).get(sec)
    live = {k: v[0] for k, v in OVR['fb'].items()} if sec == 'san-diego' else d['live']
    prevP = old['players'] if old else {}
    avg = np.mean([v[1] for v in prevP.values()]) if prevP else 70
    def values(tg):
        val, st = {}, {}
        for k, (t, pc, raw, _q) in tg.items():
            if REBASE: val[k] = float(t); st[k] = [round(float(t), 2), round(float(t), 2), lock[k], SEASON]; continue   # one-time reset to the quota scale
            q = prevP.get(k)
            if q and len(q) == 4 and q[0] == NEW and q[3] == SEASON: q = None   # Dec 25: first seen mid-season and held within 3.5 of 62: start over at his target
            if old and not q and any(x[3] == SEASON for x in prevP.values()): val[k] = float(t); st[k] = [round(float(t), 2), round(float(t), 2), lock[k], SEASON]; continue   # Dec 25: a player id first seen mid-season starts at his target, like a new section
            # [base before this week, value, locked, season, (1 = base is the old live number from the first run)]
            flag = []
            if not old:
                base = (live.get(k) or None) if sec == 'san-diego' else None   # owner Dec 6: a new section starts at its target (its live number was the app's old formula)
                v = float(np.clip(t, base - FIRST, base + FIRST)) if base else t; flag = [1] if base else []
                if base is None: base = t
            elif q and q[3] == SEASON:
                if q[2]: val[k] = q[1]; st[k] = q; continue
                base = q[1] if latest > old['week'] else q[0]
                flag = [1] if latest <= old['week'] and len(q) > 4 else []; lim = FIRST if flag else STEP
                v = t if base is None else float(np.clip(t, base - lim, base + lim))
            else:   # new season
                start = q[1] - PULL * (q[1] - avg) if q else NEW; n = len([1 for p in d['players'] if p['key'] == k for g in p['g']])
                blend = (PRIOR_G * start + n * t) / (PRIOR_G + n); base = start; v = float(np.clip(blend, start - STEP, start + STEP))
            val[k] = v; st[k] = [None if base is None else round(base, 2), round(v, 2), lock[k], SEASON] + flag
        return val, st
    # owner Dec 6: at most MAX99 earned 99s per section, best standard scores first, counted among the players who would really show 99
    # (locked and stepped values included); a tie that would pass the max gets none; the others get their rank's rating
    val, st = values(target)
    cand = sorted((k for k in target if target[k][0] == 99 and round(round(val[k], 2)) >= 99), key=lambda k: -target[k][2])
    cap = MAX99(len(set(target) | (set(OVR['fb']) if sec == 'san-diego' else set())))
    while 0 < cap < len(cand) and abs(target[cand[cap]][2] - target[cand[cap - 1]][2]) < 1e-9: cap -= 1
    top = set(cand[:cap])
    if any(target[k][0] == 99 and k not in top for k in target):
        val, st = values({k: ((v[3],) + v[1:] if v[0] == 99 and k not in top else v) for k, v in target.items()})
    for k, q in prevP.items(): st.setdefault(k, q)   # nobody drops off (seniors stay for now)
    final = {k: int(max(45, min(99, round(round(v, 2))))) for k, v in val.items()}
    # owner Dec 6: a 99 only for the players picked above (weekly steps and locked old values cannot add more); any other 99 becomes 98
    final = {k: (98 if v == 99 and k not in top else v) for k, v in final.items()}
    new_state['sections'][sec] = {'week': latest, 'players': st}
    prev = {k: v[0] for k, v in OVR['fb'].items()} if sec == 'san-diego' else (json.load(open('ovr/%s.json' % sec))['ovr'] if os.path.exists('ovr/%s.json' % sec) else {})
    if sec == 'san-diego':
        new = {k: v for k, v in OVR['fb'].items()}
        for k in final: new[k] = [final[k]] + target[k][1]
        for k in d['dropped'] | set(d.get('dropped11', ())): new.pop(k, None)   # owner Dec 6: fake / duplicate / non-11-man rows get no overall
        for k in new:
            if new[k][0] == 99 and k not in top: new[k][0] = 98   # owner Dec 6: no unearned 99s left over from players without a target
        OVR['fb'] = new; final = {k: v[0] for k, v in new.items()}
    else:
        # owner Dec 12: a rostered 11-man player with no box-score stats (his school entered none) still gets a card, at the lowest overall (45)
        nostat = [p['key'] for p in d['players'] if not p['g'] and p['key'] not in final]
        final.update({k: 45 for k in nostat})
        if nostat: print(sec, 'rostered players with no stats, set to 45:', len(nostat), flush=True)
        json.dump({'ovr': final, 'end': end}, open('ovr/%s.json' % sec, 'w'), separators=(',', ':'))
    ch = [final[k] - live[k] for k in final if live.get(k)]
    RUN['sections'][sec] = CL.section_report(final, prev, d, MAX99(len(final)), latest)
    print(sec, 'week', latest, 'players', len(final), '99s', sum(v == 99 for v in final.values()), 'moved max', max(map(abs, ch or [0])), 'avg %.1f' % np.mean(np.abs(ch or [0])))
open('ovr.js', 'w').write('/* Varsity player overalls (OVR): fb by tools/ovr/update_ovr.py, bb by tools/ovr/update_ovr_bb.py. Do not edit by hand. */\nwindow.OVR_ALL=' + json.dumps(OVR, separators=(',', ':')) + ';\n')
json.dump(new_state, open(MANUAL99_FILE, 'w'), separators=(',', ':'))
json.dump(RUN, open('tools/data/ovr_run_fb.json', 'w'), indent=0, sort_keys=True)   # read by tools/ovr/health.py
