#!/usr/bin/env python3
"""Head coach cards (owner Dec 18): one card per football head coach MaxPreps lists (no coach listed -> no card; 6/8/9-man skipped).
Specialty = what the team is best at in its section (highest percentile among the SPEC stats below).
Rarity = team strength in its section (avg scoring margin capped at 28 a game, adjusted for opponents' strength), which also sets the size of the Bowl boost (small).
Usage: coach_cards.py [section ...]   (default: every section) -> data/coaches/<section>.json  {school id: [coach, school, specialty, rarity]}"""
import json, os, re, sys, glob, collections
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = lambda *a: os.path.join(ROOT, 'data', *a)
NON11 = re.compile(r'\b(6|8|9)[- ]?man\b|eight|six|nine', re.I)
EIGHT_SD = {'St. Joseph Academy', 'Francis Parker', 'Borrego Springs', 'Julian', 'Warner'}   # owner Dec 1
# key: (label, higher is better). Order breaks ties. Keep in sync with HC_SPEC in the app (js).
SPEC = [('ground', 1), ('air', 1), ('iron', 0), ('blitz', 1), ('hawk', 1), ('wall', 0), ('st', 1), ('twomin', 1), ('sling', 1), ('turn', 1), ('old', 1)]
BANDS = [(.97, 'm'), (.90, 'l'), (.75, 'e'), (.55, 'r'), (.30, 'u'), (0, 'c')]


def pct(vals, low_better=False):
    ks = sorted(vals, key=lambda k: vals[k], reverse=low_better); n = len(ks); out = {}; i = 0
    while i < n:
        j = i
        while j + 1 < n and vals[ks[j + 1]] == vals[ks[i]]: j += 1
        for k in ks[i:j + 1]: out[k] = ((i + j) / 2) / max(n - 1, 1)
        i = j + 1
    return out


def build(sec):
    S = json.load(open(D('sections', sec + '.json')))
    pf = D('players', sec + '.fb.json')
    P = json.load(open(pf)).get('players', {}) if os.path.exists(pf) else {}
    sch = {s['id']: s for s in S.get('schools') or [] if (s.get('coach') or {}).get('fb')
           and not NON11.search('%s %s' % (s.get('division') or '', s.get('league') or '')) and s.get('size') not in (6, 8, 9)
           and not (sec == 'san-diego' and s['name'] in EIGHT_SD)}
    games = {g['id']: g for g in S.get('games') or [] if g.get('sport') == 'fb' and g.get('hs') is not None and not g.get('forfeit')}
    gp = collections.defaultdict(list)   # team -> [(game id, us, them)]
    for gid, g in games.items():
        gp[g['home_id']].append((gid, g['hs'], g['as'])); gp[g['away_id']].append((gid, g['as'], g['hs']))
    tot = collections.defaultdict(collections.Counter); gs = collections.defaultdict(set)
    for p in P.values():
        for gid, (_, _, st) in (p.get('gl') or {}).items():
            if gid in games: tot[p.get('i')].update(st); gs[p.get('i')].add(gid)
    sk_by = collections.defaultdict(float)   # (game, team) sacks made
    for p in P.values():
        for gid, (_, _, st) in (p.get('gl') or {}).items():
            if gid in games: sk_by[(gid, p.get('i'))] += st.get('sack', 0)
    m = {k: {} for k, _ in SPEC}; strength = {}
    for t, s in sch.items():
        G = gp.get(t) or []
        if len(G) < 4: continue
        strength[t] = sum(max(-28, min(28, a - b)) for _, a, b in G) / len(G)
        m['iron'][t] = sum(b for _, a, b in G) / len(G); m['twomin'][t] = sum(a for _, a, b in G) / len(G)
        n = len(gs[t]); T = tot[t]
        if n >= 3:   # the team entered box scores
            m['ground'][t] = T['rushYd'] / n; m['air'][t] = T['passYd'] / n; m['blitz'][t] = T['sack'] / n; m['hawk'][t] = T['dInt'] / n
            m['st'][t] = (T['retTD'] * 3 + T['fgm']) / n; m['sling'][t] = T['passTD'] / n
            m['turn'][t] = (T['dInt'] + T['fr'] - T['int'] - T['fumLost']) / n
            win = sum(a > b for _, a, b in G) / len(G); ru = T['rushYd'] / max(1, T['rushYd'] + T['passYd'])
            m['old'][t] = win * ru if ru > .7 else 0
        opp = [(gid, g['away_id'] if g['home_id'] == t else g['home_id']) for gid, g in games.items() if t in (g['home_id'], g['away_id'])]
        sa = [sk_by[(gid, o)] for gid, o in opp if (gid, o) in sk_by]
        if len(sa) >= 3: m['wall'][t] = sum(sa) / len(sa)
    # schedule-adjusted strength (simple rating system): margin + the opponent's own rating, iterated; unknown opponents count as 0
    raw = {t: v for t, v in strength.items()}; srs = dict(raw)
    for _ in range(20):
        srs = {t: raw[t] + sum(srs.get(g['away_id'] if g['home_id'] == t else g['home_id'], 0) for g in games.values() if t in (g['home_id'], g['away_id']))
               / max(1, len(gp[t])) for t in raw}
    strength = srs
    P_ = {k: pct(v, low_better=not hi) for (k, hi) in SPEC for v in [m[k]]}
    sp = pct(strength); out = {}
    for t in strength:
        best = max(SPEC, key=lambda kh: (P_[kh[0]].get(t, -1), -SPEC.index(kh)))[0]
        r = next(b for cut, b in BANDS if sp[t] >= cut)
        nm = sch[t]['coach']['fb'].strip(); nm = nm.title() if nm.isupper() else nm
        out[t] = [nm, sch[t]['name'], best, r]
    return out


def main(secs):
    os.makedirs(D('coaches'), exist_ok=True); n = collections.Counter()
    for sec in secs:
        try: out = build(sec)
        except FileNotFoundError: continue
        json.dump(out, open(D('coaches', sec + '.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
        n['sections'] += 1; n['coaches'] += len(out); n.update(v[2] for v in out.values())
    print(dict(n))


if __name__ == '__main__':
    main(sys.argv[1:] or sorted(os.path.basename(f)[:-5] for f in glob.glob(D('sections', '*.json')) if not f.endswith('index.json')))
