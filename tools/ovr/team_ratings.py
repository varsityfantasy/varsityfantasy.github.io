"""Statewide team power ratings from game results (owner, Dec 1 2026). usage: python3 tools/ovr/team_ratings.py <dump dir>   (dir from dump_all.py)
Method (same for every section, no divisions needed): ridge least squares on game margins (each margin capped at 28, ridge .5), so a team's rating =
points better than an average team after adjusting for opponents. Writes tools/data/team_ratings_<season>.json. Next season starts every team at
PRIOR = .8 x this rating (0 for new teams) worth K=8 games, so a 1-0 Division V team stays below a 0-1 Division I team (see update_ovr.py ratings())."""
import sys, os
__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'update_ovr.py')
src = open(__file__).read(); exec(compile(src[:src.index('def pctiles')], 'u', 'exec'))
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl, collections
CAP, LAM, CARRY = 28, .5, .8
cnt = collections.defaultdict(collections.Counter)
for s_, L in secg.items():
    for x in L:
        for k in ('home_id', 'away_id'): cnt[x[k]][s_] += 1
sec = {t: c.most_common(1)[0][0] for t, c in cnt.items()}   # the section where the team plays most of its games
EIGHT = {'St. Joseph Academy', 'Francis Parker', 'Borrego Springs', 'Julian', 'Warner'}   # owner Dec 1: 8-man programs (San Diego), kept out of the 11-man ratings
EX = {t for t, n in NAME.items() if n in EIGHT and sec.get(t) == 'san-diego'}
ALL = {k: v for k, v in ALL.items() if v[0] not in EX and v[1] not in EX}
ids = sorted({t for (d, _), (h, a, hs, as_) in ALL.items() for t in (h, a)}); ix = {t: i for i, t in enumerate(ids)}; n = len(ids)
rows, cols, vals, b = [], [], [], np.zeros(n); rec = collections.defaultdict(lambda: [0, 0, 0])
for (d, _), (h, a, hs, as_) in ALL.items():
    m = max(-CAP, min(CAP, hs - as_)); i, j = ix[h], ix[a]
    for x, y, v in ((i, i, 1), (j, j, 1), (i, j, -1), (j, i, -1)): rows.append(x); cols.append(y); vals.append(v)
    b[i] += m; b[j] -= m
    if hs != as_: rec[h][0 if hs > as_ else 1] += 1; rec[a][1 if hs > as_ else 0] += 1
    else: rec[h][2] += 1; rec[a][2] += 1
r = sl.spsolve((sp.csr_matrix((vals, (rows, cols)), shape=(n, n)) + LAM * sp.identity(n)).tocsc(), b); r -= r.mean()
out = [dict(id=t, name=NAME.get(t, str(t)), sec=sec.get(t, ''), w=rec[t][0], l=rec[t][1], t=rec[t][2], r=round(float(r[ix[t]]), 2), g=sum(rec[t]), p=round(float(r[ix[t]]) * CARRY * sum(rec[t]) / (sum(rec[t]) + 3), 2)) for t in ids]
out.sort(key=lambda x: -x['r'])
# owner Dec 1: head-to-head tiebreak. Teams within TIE rating points are ordered by who won their game(s) against each other.
TIE = 3; h2h = collections.defaultdict(int)
for (d, _), (h, a, hs, as_) in ALL.items():
    if hs != as_: h2h[(h, a)] += 1 if hs > as_ else -1; h2h[(a, h)] += -1 if hs > as_ else 1
for _ in range(10):   # a team that beat a higher-ranked team within TIE points moves just above it
    sw = False
    for i in range(len(out)):
        for j in range(i + 1, len(out)):
            if out[i]['r'] - out[j]['r'] > TIE: break
            if h2h[(out[j]['id'], out[i]['id'])] > 0: out.insert(i, out.pop(j)); sw = True; break
    if not sw: break
json.dump(dict(season=SEASON, cap=CAP, ridge=LAM, carry=CARRY, teams=out), open('tools/data/team_ratings_%d.json' % SEASON, 'w'), separators=(',', ':'))
big = [x for x in out if x['g'] >= 5]; print(SEASON, len(out), len(big)); [print(i + 1, x['name'], x['sec'], '%d-%d' % (x['w'], x['l']), x['r']) for i, x in enumerate(big[:12])]
