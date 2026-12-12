"""Input guards for the overall engines (owner approved, Dec 6 2026). Bad rows stop counting; real stats are never changed.
- fake players ('null Player #3', 'Player Player', 'Team Stats', 'TEAM RUSH', '? ?') get no overall
- a game line that appears twice in one player's log (same date, opponent and stat line) counts once
- the same name at the same school twice (two ids, same side of the ball) is one player: his game logs are joined, the extra card gets no
  overall. If both logs have the same date with different lines, they are two people and stay apart.
- the same name at another school is NOT a duplicate unless the two game logs are identical copies (then the copy gets no overall)
- game dates outside the season window are left out (football: 2027 fall dates; basketball: summer/fall circuit before Nov 1)
- schedules: the same two teams on the same day twice count once (the scored copy is kept)
- placeholder opponents ('Varsity Opponent', 'Tournament Opponent', 'TBA') are neutral for opponent strength and stay out of team ratings"""
import os, re, sys, collections
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from fake_players import is_fake  # noqa: E402  the one fake-row rule (owner Dec 7), shared with every data writer and the app
PLACEHOLDER = re.compile(r'^\s*(non[- ]?varsity\s+|varsity\s+)?(tournament\s+)?(opponent|opp\.?)\s*$|^\s*(tba|tbd|unknown)\s*$', re.I)
low = lambda s: re.sub(r'[^a-z]', '', (s or '').lower())


def is_placeholder(name):
    n = (name or '').strip()
    return bool(n) and bool(PLACEHOLDER.match(n))


def dedupe_games(games):
    """[{date, home_id, away_id, hs, as ...}] -> same list without same-day repeats of the same two teams (scored copy kept)."""
    best = {}
    for x in games:
        k = (x['date'][:10], frozenset((x['home_id'], x['away_id'])))
        if k not in best or (best[k].get('hs') is None and x.get('hs') is not None): best[k] = x
    keep = {id(x) for x in best.values()}
    return [x for x in games if id(x) in keep]


def _lines(p):
    out = []
    for e in p['g']:
        for y in (e.get('gl') or [e]):
            out.append(dict(w=e['w'], d=y.get('d') or e.get('d') or '', o=y.get('o') or '', f=y['f'], st=y['st']))
    return out


def _rebuild(L):
    by = collections.defaultdict(list)
    for y in L: by[y['w']].append(y)
    out = []
    for w in sorted(by):
        G = by[w]
        if len(G) == 1:
            y = G[0]; out.append(dict(w=w, f=y['f'], n=1, st=y['st'], o=y['o'], d=y['d'], gl=[]))
        else:
            st = collections.Counter()
            for y in G:
                for k, v in y['st'].items():
                    if isinstance(v, (int, float)): st[k] += v
            out.append(dict(w=w, f=sum(y['f'] for y in G), n=len(G), st=dict(st), o=G[0]['o'], d=G[0]['d'], gl=[dict(d=y['d'], o=y['o'], f=y['f'], st=y['st']) for y in G]))
    return out


def _sig(y): return (y['d'][:10], low(y['o']), tuple(sorted((k, v) for k, v in y['st'].items() if v)))


def clean_players(P, lo, hi, side=lambda p: ''):
    """P: dumped players ({key, name, school, sub, g}). lo/hi: 'YYYY-MM-DD' window for game dates (hi exclusive). Returns (players, counts)."""
    c = collections.Counter()
    Q = []
    for p in P:
        if is_fake(p.get('name'), p.get('school')): c['fake rows'] += 1; continue
        L, seen = [], set()
        for y in _lines(p):
            if y['d'] and not (lo <= y['d'][:10] < hi): c['games outside the season'] += 1; continue
            s = _sig(y)
            if y['d'] and s in seen: c['repeated game lines'] += 1; continue   # an undated line is a two-way player's 0 line for a week: never a repeat
            seen.add(s); L.append(y)
        Q.append(dict(p, g=_rebuild(L), _L=L))
    # same name, same school, same side of the ball
    grp = collections.defaultdict(list)
    for p in Q: grp[(low(p['name']), p['school'], side(p))].append(p)
    drop = set()
    # owner Dec 12: two people with the same name at one school (their cards on one side of the ball played the same day with different lines) stay apart on the other side too
    base = lambda k: k[:-1] if k.endswith('x') else k
    def _md(p):
        md = {}
        for y in p['_L']: md.setdefault(y['d'][:10], set()).add(_sig(y))
        return md
    apart = set()
    for G in grp.values():
        for i, a in enumerate(G):
            ma = _md(a)
            for b in G[i + 1:]:
                if any(y['d'] and y['d'][:10] in ma and _sig(y) not in ma[y['d'][:10]] for y in b['_L']): apart.add(frozenset((base(a['key']), base(b['key']))))
    for G in grp.values():
        if len(G) < 2: continue
        G.sort(key=lambda p: (-len(p['_L']), p['key']))
        main = G[0]
        for o in G[1:]:
            if any(not y['d'] and any(y['st'].values()) for y in main['_L'] + o['_L']): c['same name and school, no game dates: left alone'] += 1; continue
            md = _md(main)
            if any(y['d'] and y['d'][:10] in md and _sig(y) not in md[y['d'][:10]] for y in o['_L']): c['same name and school, kept apart (both played the same day)'] += 1; continue
            if frozenset((base(main['key']), base(o['key']))) in apart: c['same name and school, kept apart (two people on the other side of the ball)'] += 1; continue
            add = [y for y in o['_L'] if y['d'] and y['d'][:10] not in md]
            main['_L'] = main['_L'] + add; main['g'] = _rebuild(main['_L']); drop.add(o['key']); c['same name and school, joined'] += 1
    Q = [p for p in Q if p['key'] not in drop]
    # same name at another school: only an identical copy of the log is a duplicate
    seen = {}
    for p in sorted(Q, key=lambda p: p['key']):
        if not p['_L']: continue
        s = (low(p['name']), side(p), tuple(sorted(_sig(y) for y in p['_L'] if y['d'])))
        if not s[2]: continue
        if s in seen: drop.add(p['key']); c['identical copy at another school'] += 1
        else: seen[s] = p['key']
    Q = [p for p in Q if p['key'] not in drop]
    for p in Q: p.pop('_L', None)
    return Q, c


# owner Dec 6: football positions come from the position the player is LISTED at (his MaxPreps roster, data/rosters/<section>.fb.json),
# never from his stats (with none listed, tools/sections/rosters.py estimates one from his dominant stats and flags it).
OFF = {'QB': 'QB', 'RB': 'RB', 'HB': 'RB', 'TB': 'RB', 'FB': 'RB', 'WR': 'WR', 'SB': 'WR', 'SE': 'WR', 'FL': 'WR', 'TE': 'TE'}
DEF = {'DL': 'DL', 'DE': 'DL', 'DT': 'DL', 'NT': 'DL', 'NG': 'DL', 'LB': 'LB', 'ILB': 'LB', 'OLB': 'LB', 'MLB': 'LB',
       'CB': 'DB', 'S': 'DB', 'SS': 'DB', 'FS': 'DB', 'DB': 'DB'}


def listed_pos(p, roster):
    """The listed position for this card's side of the ball, or None. Keys are 'x' + roster id (+ 'x' for a two-way player's second card)."""
    k = p['key'][1:]
    r = roster.get(k) or (roster.get(k[:-1]) if k.endswith('x') else None)
    ps = [x.strip().upper() for x in ((r[2] if r else '') or '').split(',') if x.strip()]
    if p['sub'] == 'K': return 'K' if any(x in ('K', 'P') for x in ps) else None
    M = DEF if p['sub'] in ('DL', 'LB', 'DB', 'DEF') else OFF
    return next((M[x] for x in ps if x in M), None)


def section_report(final, prev, d, cap, week):
    """One section's line for the health summary (tools/ovr/health.py): size, 99s, share at 95+, estimated positions, guards, biggest moves."""
    info = d.get('_info') or {}
    names = {p['key']: (p.get('name'), p.get('school')) for p in d['players']}
    v = list(final.values()); n = len(v)
    mv = sorted(((final[k] - prev[k], k) for k in final if k in prev and final[k] != prev[k]), key=lambda x: (-abs(x[0]), x[1]))[:5]
    est = sum(1 for k in final if k in info.get('est', ()))
    return {'week': week, 'players': n, 'cap99': cap, 'n99': sum(x == 99 for x in v), 'pct95': round(100 * sum(x >= 95 for x in v) / max(n, 1), 2),
            'min': min(v) if v else None, 'max': max(v) if v else None, 'estimated': est, 'estimated_pct': round(100 * est / max(n, 1), 1),
            'new_players': sum(1 for k in final if k not in prev), 'guards': info.get('guards', {}), 'non11_schools': info.get('non11_schools', []),
            'unlabeled_non11': info.get('unlabeled_non11', []),
            'movers': [{'name': names.get(k, ('?', '?'))[0], 'school': names.get(k, ('?', '?'))[1], 'from': prev[k], 'to': final[k]} for dlt, k in mv]}
