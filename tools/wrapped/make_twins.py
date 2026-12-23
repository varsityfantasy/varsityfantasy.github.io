"""Season Wrapped: the state-wide data the story needs (state ranks and stat twins), made from data/players/<section>.fb.json.

Writes data/wrapped/<ST>.json       {st, name, one: 1 when the state is a single section, nb: [states to look for the out-of-state twin in], rk: {stat: [[value, players], ...]}}
       data/wrapped/<ST>-<GROUP>.json {k: stat keys, s: [[school, city], ...], p: [[name, school no., jersey, grade 1-4, games, [stat no., value, ...]], ...]}
GROUP = QB RB WR TE K DL LB DB. Twins need 3+ games and a real season (MIN_PTS fantasy points), so the files stay small.
Run from the repo root after player stats change: python3 tools/wrapped/make_twins.py
"""
import collections, glob, json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'data', 'wrapped')
SEASON = '2026-07'  # lines dated before this belong to last season
MIN_PTS = 30
PTS = dict(passYd=.04, passTD=4, rushYd=.1, rushTD=6, rec=1, recYd=.1, recTD=6, tkl=1.25, sack=3, dInt=5.5, ff=4, fr=3, dTD=6, retTD=6, xpm=1, fgm=3, tfl=2, pbu=2)
KEYS = ['passYd', 'passTD', 'int', 'rushYd', 'rushTD', 'rec', 'recYd', 'recTD', 'tkl', 'tfl', 'sack', 'dInt', 'pbu', 'fgm', 'xpm']
RANK = ['passYd', 'passTD', 'rushYd', 'rushTD', 'rec', 'recYd', 'recTD', 'tkl', 'tfl', 'sack', 'dInt', 'pbu', 'ff', 'fr', 'dTD', 'fgm', 'xpm']
GROUPS = ['QB', 'RB', 'WR', 'TE', 'K', 'DL', 'LB', 'DB']
GR = {'Fr.': 1, 'So.': 2, 'Jr.': 3, 'Sr.': 4}
# neighbours by land (AK and HI: the west coast), nearest first
NB = {'AL': 'GA FL TN MS', 'AK': 'WA OR', 'AZ': 'NV NM UT CA', 'AR': 'TX OK TN LA', 'CA': 'NV AZ OR', 'CO': 'UT KS NM NE', 'CT': 'NY MA RI', 'DE': 'MD PA NJ', 'DC': 'MD VA', 'FL': 'GA AL', 'GA': 'FL AL SC TN',
      'HI': 'CA WA', 'ID': 'UT WA OR MT', 'IL': 'IN MO WI IA', 'IN': 'OH IL MI KY', 'IA': 'IL MO NE MN', 'KS': 'MO OK NE CO', 'KY': 'TN IN OH WV', 'LA': 'TX MS AR', 'ME': 'NH MA', 'MD': 'VA PA DE', 'MA': 'CT NY RI NH',
      'MI': 'OH IN WI', 'MN': 'WI IA ND SD', 'MS': 'AL LA TN', 'MO': 'KS IL AR OK', 'MT': 'ID WY ND', 'NE': 'KS IA CO', 'NV': 'CA AZ UT ID', 'NH': 'MA ME VT', 'NJ': 'PA NY DE', 'NM': 'TX AZ CO', 'NY': 'PA NJ CT',
      'NC': 'SC VA TN GA', 'ND': 'SD MN MT', 'OH': 'PA IN MI KY', 'OK': 'TX KS AR', 'OR': 'WA CA ID', 'PA': 'OH NJ NY MD', 'RI': 'CT MA', 'SC': 'NC GA', 'SD': 'NE ND MN', 'TN': 'GA AL KY NC', 'TX': 'OK LA NM', 'UT': 'NV ID CO AZ',
      'VT': 'NH NY MA', 'VA': 'NC MD WV', 'WA': 'OR ID', 'WV': 'OH VA PA KY', 'WI': 'IL MN MI', 'WY': 'CO UT MT'}


def num(v):
    v = round(float(v), 1)
    return int(v) if v == int(v) else v


def group(pos, sub, t):
    if pos in ('QB', 'RB', 'WR', 'TE', 'K'):
        return pos
    if sub in ('DL', 'LB', 'DB'):
        return sub
    g = lambda k: t.get(k, 0)
    if pos != 'DEF' and g('passYd') > g('rushYd') + g('recYd'):
        return 'QB'
    if pos != 'DEF' and g('rushYd') + g('recYd') > 0:
        return 'RB' if g('rushYd') >= g('recYd') else 'WR'
    n = max(g('tkl'), 1)
    ru, cv = (g('sack') + .5 * g('tfl')) / n, (g('dInt') + .5 * g('pbu')) / n
    return 'DL' if ru >= .15 and ru >= cv else 'DB' if cv >= .1 else 'LB'


def main():
    idx = json.load(open(os.path.join(ROOT, 'data/sections/index.json')))['sections']
    st = collections.defaultdict(lambda: dict(rk=collections.defaultdict(collections.Counter), g=collections.defaultdict(list), secs=0, name=''))
    for f in sorted(glob.glob(os.path.join(ROOT, 'data/players/*.fb.json'))):
        sec = os.path.basename(f)[:-8]
        meta = idx.get(sec, {})
        ab = meta.get('state') or 'CA'
        D = json.load(open(f))
        S = {s['id']: s for s in json.load(open(os.path.join(ROOT, 'data/sections/%s.json' % sec)))['schools']}
        try:
            W = {r[0]: r for r in json.load(open(os.path.join(ROOT, 'api/v1/sections/%s/fb/weekly.json' % sec)))['players']}
        except OSError:
            W = {}
        X = st[ab]
        X['secs'] += 1
        X['name'] = meta.get('state_name') or X['name'] or ('California' if ab == 'CA' else ab)
        for pid, p in D['players'].items():
            t = collections.Counter()
            g = 0
            for dt, _o, line in p['gl'].values():
                if dt < SEASON:
                    continue
                g += 1
                for k, v in line.items():
                    t[k] += v
            for k in RANK:
                if t[k] > 0:
                    X['rk'][k][num(t[k])] += 1
            w = W.get(pid)
            if g < 3 or sum(PTS[k] * t[k] for k in PTS) < MIN_PTS or len(p['n'].split()) < 2:
                continue
            nm = w[1] if w else p['n']  # the weekly file has the full name; the per-game file often only 'E. Mowery'
            if re.match(r'\W|\w\W', nm) or re.match(r'Player #|.*\bteam\b|unknown', nm, re.I):
                continue
            G = group(w[3] if w else '', w[5] if w and len(w) > 5 else '', t)
            line = []
            for i, k in enumerate(KEYS):
                if num(t[k]):
                    line += [i, num(t[k])]
            X['g'][G].append((nm, (p['s'], (S.get(p['i']) or {}).get('city', '')), p.get('j', ''), GR.get(p.get('c'), 0), g, line))
    os.makedirs(OUT, exist_ok=True)
    dump = lambda o, n: open(os.path.join(OUT, n), 'w').write(json.dumps(o, separators=(',', ':'), ensure_ascii=False))
    tot = 0
    for ab, X in sorted(st.items()):
        dump(dict(st=ab, name=X['name'], one=int(X['secs'] == 1), nb=[n for n in NB.get(ab, 'TX CA').split() if n in st],
                  rk={k: sorted(([v, c] for v, c in X['rk'][k].items()), reverse=True) for k in RANK if X['rk'][k]}), ab + '.json')
        for G in GROUPS:
            sch = {}
            rows = [[n, sch.setdefault(s, len(sch)), j, gr, g, line] for n, s, j, gr, g, line in X['g'][G]]
            tot += len(rows)
            dump(dict(k=KEYS, s=[list(s) for s in sch], p=rows), '%s-%s.json' % (ab, G))
    print(len(st), 'states', tot, 'players', sum(os.path.getsize(p) for p in glob.glob(os.path.join(OUT, '*.json'))) // 1024, 'KB')


if __name__ == '__main__':
    main()
