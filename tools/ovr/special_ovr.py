#!/usr/bin/env python3
"""O-line, kick returner and punt returner overalls for every football section (owner Dec 18 + Dec 25). Not in packs yet.

O-line: one shared overall for every listed lineman on a team (starters are not known). No 6/8/9-man teams. A team with no listed
  linemen still gets its line rating, but no player on it gets a lineman card (owner Dec 25: no listed position = not shown as a lineman).
  60% how the line played: 20% sacks allowed, 17% TFLs allowed, 18% yards per carry, 5% points (each per game, compared with what that opponent
  usually makes / allows; sacks and TFLs only count games where the opponent entered defensive stats) + 40% strength of schedule (average opponent rating),
  then x a division factor, 1.0 for the strongest division down to .875 for the weakest (halved Dec 25). San Diego's divisions are the owner's (D1 1.0 .. D5AA .875);
  elsewhere divisions (or leagues where a section has no divisions) are put in order by their teams' average rating.
Returners: KR and PR are separate, min 4 returns of that kind; 60% yards per return, 35% return TDs, 5% total yards.
Everything is a percentile within the section; a section with fewer than MIN_N rated is ranked together with the rest of its state.
Scale (owner Dec 25: up to 99, 99s very rare): the section ranking gives 60-95. 96-99 are earned nationally: the same score ranked against every rated
  line / returner in the country, top 1.5% / .75% / .3% / .1%, and only with 6+ games measured (O-line) or 8+ returns. So about 1 in 1,000 is a 99.
Team ratings: same ridge method as team_ratings.py, over every section's games. Kick vs punt TDs of players who did both in one game: ret_td_split.py.
usage: special_ovr.py [section ...]   (names only limit what is printed as top 10s; every section is always built)
  -> data/special/<section>.json {ol: {team id: [OVR, sacks allowed/g, TFLs allowed/g, yards per carry, points/g, games measured]},
                                  kr / pr: {player id: [OVR, returns, yards, TDs]}}"""
import collections, glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = lambda *a: os.path.join(ROOT, 'data', *a)
OL = {'OL', 'OT', 'OG', 'C', 'T', 'G', 'LT', 'RT', 'LG', 'RG'}
NON11 = re.compile(r'\b(6|8|9)[- ]?man\b|eight|six|nine', re.I)
EIGHT_SD = {'St. Joseph Academy', 'Francis Parker', 'Borrego Springs', 'Julian', 'Warner'}   # owner Dec 1
DIV_SD = {'Division 1': 1.0, 'Division 2': .975, 'Division 3': .95, 'Division 4': .925, 'Division 5': .9, 'Division 5AA': .875}   # owner Dec 25: half the Dec 18 penalty
CAP, LAM, MIN_N, MIN_G, MIN_RET = 28, .5, 12, 3, 4
LO, HI, ELITE = 60, 95, [(99, .001), (98, .003), (97, .0075), (96, .015)]
avg = lambda xs: sum(xs) / len(xs) if xs else 0


def pct(vals, low_better=False):
    """{key: 0..1 percentile} (ties share the average rank)."""
    ks = sorted(vals, key=lambda k: vals[k], reverse=low_better); n = len(ks); out = {}; i = 0
    while i < n:
        j = i
        while j + 1 < n and vals[ks[j + 1]] == vals[ks[i]]: j += 1
        for k in ks[i:j + 1]: out[k] = ((i + j) / 2 + .5) / n   # the middle of its slot, so a tiny group is not stretched to both ends
        i = j + 1
    return out


def spread(score):
    p = pct(score); return {k: round(LO + (HI - LO) * p[k]) for k in score}


def elite(out, score, ok):
    """96-99 for the best in the country (score: {(section, id): national score}; ok: enough games / returns)."""
    r = sorted(score, key=lambda k: (-score[k], k)); n = len(r)
    for i, (sec, k) in enumerate(r):
        o = next((o for o, cut in ELITE if i < cut * n), None)
        if o is None: break
        if ok((sec, k)): out[sec][k] = max(out[sec][k], o)


def load():
    idx = json.load(open(D('sections', 'index.json')))['sections']
    sf = D('..', 'tools', 'data', 'ret_td_split.json'); split = json.load(open(sf)) if os.path.exists(sf) else {}
    W = dict(state={}, schools={}, sch={}, games={}, rush=collections.defaultdict(lambda: [0., 0.]), dstat=collections.defaultdict(lambda: [0., 0.]),
             dent=set(), nline=collections.Counter(), ret={}, guessed=0)
    non = set()
    for sec, v in idx.items():
        if not isinstance(v, dict) or not os.path.exists(D('sections', sec + '.json')): continue
        W['state'][sec] = v.get('state') or 'CA'; S = json.load(open(D('sections', sec + '.json')))
        for s in S['schools']:
            if s.get('size') in (6, 8, 9) or NON11.search('%s %s' % (s.get('division') or '', s.get('league') or '')) or (sec == 'san-diego' and s['name'] in EIGHT_SD): non.add(s['id'])
        W['schools'][sec] = {s['id']: s for s in S['schools']}; W['sch'].update(W['schools'][sec])
        for g in S['games']:
            if g.get('sport') == 'fb' and g.get('hs') is not None and g.get('as') is not None and not g.get('forfeit'): W['games'][g['id']] = g
    W['games'] = {i: g for i, g in W['games'].items() if g['home_id'] not in non and g['away_id'] not in non}
    for sec in W['schools']:
        W['schools'][sec] = {t: s for t, s in W['schools'][sec].items() if t not in non}
        rf, pf = D('rosters', sec + '.fb.json'), D('players', sec + '.fb.json')
        for r in ((json.load(open(rf)).get('players') or {}).values() if os.path.exists(rf) else ()):
            if len(r) > 3 and set((r[2] or '').upper().split(',')) & OL: W['nline'][r[3]] += 1
        P = json.load(open(pf)) if os.path.exists(pf) else {'players': {}}
        for p in P['players'].values():
            for gid, (_, _, st) in (p.get('gl') or {}).items():
                k = (gid, p.get('i'))
                if gid not in W['games']: continue
                if st.get('rushAtt'): x = W['rush'][k]; x[0] += st.get('rushYd', 0); x[1] += st['rushAtt']
                if st.get('tkl') or st.get('sack') or st.get('tfl'):
                    x = W['dstat'][k]; x[0] += st.get('sack', 0); x[1] += st.get('tfl', 0); W['dent'].add(k)
        kr, pr = {}, {}
        for pid, e in (P.get('returns') or {}).items():
            if e.get('i') not in W['schools'][sec]: continue
            k, q = [0, 0, 0], [0, 0, 0]; gl = (P['players'].get(pid) or {}).get('gl') or {}
            for gid, (_, _, r) in e['gl'].items():
                if gid not in W['games']: continue
                td = (gl.get(gid) or [0, 0, {}])[2].get('retTD', 0)
                if td and r[0] and r[3]:
                    s = split.get(gid, {}).get(pid)
                    if s is None: W['guessed'] += 1; s = (td, 0) if r[1] >= r[4] else (0, td)
                else: s = (td, 0) if r[0] else (0, td)
                for x, n, y, t in ((k, r[0], r[1], s[0]), (q, r[3], r[4], s[1])):
                    if 0 < n <= 12 and y / n <= 105: x[0] += n; x[1] += y; x[2] += min(t, n)   # over 105 yards a return, or 12 returns in a game, is a typing mistake
            if k[0] >= MIN_RET: kr[pid] = (k, e)
            if q[0] >= MIN_RET: pr[pid] = (q, e)
        W['ret'][sec] = (kr, pr)
    return W


def ratings(games):
    """Ridge least squares on capped margins, solved by repeated sweeps (no numpy on the owner's Mac)."""
    N, b = collections.defaultdict(list), collections.defaultdict(float)
    for g in games.values():
        h, a = g['home_id'], g['away_id']
        if not h or not a: continue
        m = max(-CAP, min(CAP, g['hs'] - g['as'])); N[h].append(a); N[a].append(h); b[h] += m; b[a] -= m
    r = dict.fromkeys(N, 0.)
    for _ in range(1500):
        d = 0
        for t, L in N.items():
            x = (b[t] + sum([r[o] for o in L])) / (len(L) + LAM); d = max(d, abs(x - r[t])); r[t] = x
        if d < .005: break
    return r


def div_factor(sec, schools, TR):
    """{team: factor}: 1.0 strongest division .. .875 weakest."""
    if sec == 'san-diego': return {t: DIV_SD.get(s.get('division'), .925) for t, s in schools.items()}
    T = [t for t in schools if t in TR]; key = 'division' if sum(1 for t in T if schools[t].get('division')) >= .5 * len(T) else 'league'
    grp = collections.defaultdict(list)
    for t in T: grp[schools[t].get(key) or ''].append(TR[t])
    m = {g: avg(v) for g, v in grp.items() if g and len(v) >= 4}
    if len(m) < 2: return {t: 1.0 for t in schools}
    # by strength, not just order: the gap to the strongest division decides the cut
    hi, lo = max(m.values()), min(m.values()); f = lambda x: .875 + .125 * max(0, min(1, (x - lo) / (hi - lo)))
    return {t: f(m.get(schools[t].get(key) or '', TR.get(t, lo))) for t in schools}   # tiny or missing division: the team's own rating


def main(show):
    W = load(); G, TR = W['games'], ratings(W['games']); by = collections.defaultdict(list)
    for gid, g in G.items(): by[g['home_id']].append((gid, g['away_id'], g['hs'], g['as'])); by[g['away_id']].append((gid, g['home_id'], g['as'], g['hs']))
    ypc = {k: v[0] / v[1] for k, v in W['rush'].items() if v[1] >= 5}
    dm, ra = {}, {}   # what a defense usually makes [sacks, TFLs] / allows [yards per carry, points]
    for t, L in by.items():
        a = [W['dstat'][(i, t)] for i, o, us, th in L if (i, t) in W['dent']]
        if a: dm[t] = [avg([x[0] for x in a]), avg([x[1] for x in a])]
        ra[t] = [avg([ypc[(i, o)] for i, o, us, th in L if (i, o) in ypc]) or None, avg([th for i, o, us, th in L])]
    lg = avg([v[0] for v in ra.values() if v[0]]); row, why = {}, collections.Counter()
    for sec, schools in W['schools'].items():
        DF = div_factor(sec, schools, TR)
        for t in schools:
            L = by.get(t) or []
            if len(L) < 4: why['fewer than 4 games'] += 1; continue
            a = [(W['dstat'][(i, o)], dm[o]) for i, o, us, th in L if (i, o) in W['dent']]; r = [(ypc[(i, t)], ra[o][0] or lg) for i, o, us, th in L if (i, t) in ypc]
            if len(a) < MIN_G or len(r) < MIN_G: why['fewer than %d games with stats entered' % MIN_G] += 1; continue
            row[(sec, t)] = dict(sk=avg([x[0] - e[0] for x, e in a]), tf=avg([x[1] - e[1] for x, e in a]), ry=avg([x - e for x, e in r]), pp=avg([us - ra[o][1] for i, o, us, th in L]),
                                 sos=avg([TR[o] for i, o, us, th in L if o in TR]), f=DF[t],
                                 raw=[round(avg([x[0] for x, e in a]), 2), round(avg([x[1] for x, e in a]), 2), round(avg([x for x, e in r]), 1), round(avg([us for i, o, us, th in L]), 1), len(a)])

    def rate(items, fn, ok):
        """{section: {id: ...}} -> OVRs, a small section ranked with its whole state."""
        out = {}
        for sec, m in items.items():
            pool = {(sec, k): v for k, v in m.items()}
            if len(m) < MIN_N: pool = {(s2, k): v for s2, m2 in items.items() if W['state'][s2] == W['state'][sec] for k, v in m2.items()}
            o = spread(fn(pool)); out[sec] = {k: o[(sec, k)] for k in m}
        elite(out, fn({(s, k): v for s, m in items.items() for k, v in m.items()}), ok)
        return out

    def ol_fn(d):
        p = {c: pct({k: v[c] for k, v in d.items()}, c in ('sk', 'tf')) for c in ('sk', 'tf', 'ry', 'pp', 'sos')}
        return ({k: (.20 * p['sk'][k] + .17 * p['tf'][k] + .18 * p['ry'][k] + .05 * p['pp'][k] + .40 * p['sos'][k]) * d[k]['f'] for k in d})

    def ret_fn(d):
        y, t, ty = pct({p: v[0][1] / v[0][0] for p, v in d.items()}), pct({p: v[0][2] for p, v in d.items()}), pct({p: v[0][1] for p, v in d.items()})
        return ({p: .60 * y[p] + .35 * t[p] + .05 * ty[p] for p in d})
    ol = rate({s: {t: row[(s, t)] for t in W['schools'][s] if (s, t) in row} for s in W['schools']}, ol_fn, lambda k: row[k]['raw'][4] >= 6)
    kr, pr = (rate({s: W['ret'][s][i] for s in W['ret']}, ret_fn, lambda k, i=i: W['ret'][k[0]][i][k[1]][0][0] >= 8) for i in (0, 1))
    os.makedirs(D('special'), exist_ok=True); tot = collections.Counter()
    for sec in W['schools']:
        num = lambda x: [int(x[0]), int(x[1]), int(x[2])]
        o = {'ol': {t: [v] + row[(sec, t)]['raw'] for t, v in ol[sec].items()}, 'kr': {p: [v] + num(W['ret'][sec][0][p][0]) for p, v in kr[sec].items()}, 'pr': {p: [v] + num(W['ret'][sec][1][p][0]) for p, v in pr[sec].items()}}
        for k in o: tot[k] += len(o[k]); tot[k + ' sections'] += bool(o[k])
        tot['linemen'] += sum(W['nline'][t] for t in o['ol'])
        json.dump(o, open(D('special', sec + '.json'), 'w'), separators=(',', ':'), sort_keys=True)
    print(dict(tot)); print('teams without an O-line rating:', dict(why)); print('return TDs guessed (kick or punt):', W['guessed'])
    for lab, o in (('O-line', ol), ('KR', kr), ('PR', pr)):
        c = collections.Counter(v for m in o.values() for v in m.values()); print(lab, {v: c[v] for v in range(99, 89, -1)})
        print('   99s:', [((W['schools'][s][k]['name'] if o is ol else W['ret'][s][0 if o is kr else 1][k][1]['n'] + ', ' + W['ret'][s][0 if o is kr else 1][k][1]['s']), s, row[(s, k)]['raw'] if o is ol else W['ret'][s][0 if o is kr else 1][k][0]) for s, m in o.items() for k, v in m.items() if v == 99])
    print('fewest teams rated:', sorted((len(v), s, len(W['schools'][s])) for s, v in ol.items())[:14])
    for sec in show:
        S = W['schools'][sec]; print('\n== %s: %d O-lines, %d KR, %d PR' % (sec, len(ol[sec]), len(kr[sec]), len(pr[sec])))
        for t in sorted(ol[sec], key=lambda t: -ol[sec][t])[:10]:
            x = row[(sec, t)]; print('  %d %-28s %-16s sk %.2f tfl %.2f ypc %.1f pts %.1f (%d g) sos %.1f x%.2f' % ((ol[sec][t], S[t]['name'][:28], (S[t].get('division') or S[t].get('league') or '')[:16]) + tuple(x['raw']) + (x['sos'], x['f'])))
        for lab, o, d in (('KR', kr[sec], W['ret'][sec][0]), ('PR', pr[sec], W['ret'][sec][1])):
            print('  ' + lab + ': ' + '; '.join('%d %s (%s) %d ret %.1f avg %d TD' % (o[p], d[p][1]['n'], d[p][1]['s'], d[p][0][0], d[p][0][1] / d[p][0][0], d[p][0][2]) for p in sorted(o, key=lambda p: -o[p])[:5]))


if __name__ == '__main__':
    main(sys.argv[1:] or ['san-diego'])
