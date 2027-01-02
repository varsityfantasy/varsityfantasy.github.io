"""Split every state except CA, TX and NY into MaxPreps' own metros ('DMA' pages), rewriting tools/sections/regions.json.

    python3 tools/sections/metro_regions.py [--fetch ST ...]     then: resplit_state.py (crawler states), region_sql.py (database states)

1. School -> metro: every school on a metro's football and basketball rankings pages (every page of
   /<st>/dma/<slug>/<sport>/rankings/<n>/?dmaid=...) belongs to that metro. Saved in tools/data/school_metro.json
   ({ST: {metros: {slug: MaxPreps name}, schools: {slug: [MaxPreps school ids]}}}); a state already saved there is not fetched
   again unless it is named with --fetch. crawl_state.py, resplit_state.py (regions_lib.split) and Supabase (region_sql.py) reuse it.
2. Our schools: the crawler's data/sections files, or for database states the published files in Supabase Storage. A school on no
   metro page takes its city's metro, then its county's, its league's, its opponents' (regions_lib.split).
3. A metro under MIN schools joins the nearest metro (smallest first, repeat until all are big enough or one is left), named
   'A & B' / 'A, B & C', biggest first; a metro's short name is MaxPreps' name cut at the first '-', ',', '(' or ' & '. A state left with
   one section keeps (or gets) one whole-state section.
4. Counties (maps, and the database's ZIP fallback for schools not on the list): a county takes the metro most of its schools are
   in; a county with no schools takes the nearest metro by us-atlas county centroid (tools/data/counties-albers-10m.json).
"""
import argparse, collections, json, math, os, re, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import regions_lib as RL  # noqa: E402

MIN = 50
KEEP = ('CA',)   # owner Jan 2: every state by metro, Texas and New York too (no Regions I-IV or Sections 1-11); California keeps its CIF sections
SM_PATH = os.path.join(ROOT, 'tools', 'data', 'school_metro.json')
STORE = 'https://urdkamhsdjhzhrjwzyoq.supabase.co/storage/v1/object/public/sections/'
CACHE = os.path.expanduser('~/.varsity-cache/metros')
FIPS = {'AL': '01', 'AK': '02', 'AZ': '04', 'AR': '05', 'CA': '06', 'CO': '08', 'CT': '09', 'DE': '10', 'DC': '11', 'FL': '12', 'GA': '13',
        'HI': '15', 'ID': '16', 'IL': '17', 'IN': '18', 'IA': '19', 'KS': '20', 'KY': '21', 'LA': '22', 'ME': '23', 'MD': '24', 'MA': '25',
        'MI': '26', 'MN': '27', 'MS': '28', 'MO': '29', 'MT': '30', 'NE': '31', 'NV': '32', 'NH': '33', 'NJ': '34', 'NM': '35', 'NY': '36',
        'NC': '37', 'ND': '38', 'OH': '39', 'OK': '40', 'OR': '41', 'PA': '42', 'RI': '44', 'SC': '45', 'SD': '46', 'TN': '47', 'TX': '48',
        'UT': '49', 'VT': '50', 'VA': '51', 'WA': '53', 'WV': '54', 'WI': '55', 'WY': '56'}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def short(name):
    return re.split(r'[-,(]| & ', name)[0].strip() or name


def join(names):
    return names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' & ' + names[-1]


# ---- 1. MaxPreps metros -------------------------------------------------------------------------------------------------------
def fetch_state(st, f):
    import maxpreps as M
    low = st.lower()
    pp = M.next_data(f._open('%s/%s/football/rankings/1/' % (M.BASE, low)))['props']['pageProps']
    dmas = pp['initRankingsStoreData']['currentStateContexts'].get('dmas') or []
    metros, schools, seen = {}, collections.defaultdict(list), set()
    for d in dmas:
        u = d['rankingsCanonicalUrl']
        m = re.search(r'/dma/([^/]+)/football/rankings/\d+/(\?dmaid=[0-9a-f-]+)', u)
        sg, q = m.group(1), m.group(2)
        metros[sg] = d['name']
        for sport in ('football', 'basketball'):
            n = 1
            while True:
                try:
                    r = M.next_data(f._open('%s/%s/dma/%s/%s/rankings/%d/%s' % (M.BASE, low, sg, sport, n, q)))['props']['pageProps']['rankingsListData']
                except M.NotFound:
                    break
                for x in r.get('rankings') or []:
                    if (x.get('stateCode') or '').upper() == st and x['schoolId'] not in seen:
                        seen.add(x['schoolId'])
                        schools[sg].append(x['schoolId'])
                if not r.get('rankings') or n * 25 >= (r.get('totalCount') or 0):
                    break
                n += 1
    print('%s: %d metros, %d schools' % (st, len(metros), len(seen)), flush=True)
    return {'metros': metros, 'schools': {k: sorted(v) for k, v in schools.items()}}


def school_metro():
    return json.load(open(SM_PATH, encoding='utf-8')) if os.path.exists(SM_PATH) else {}


def save_sm(sm):
    with open(SM_PATH, 'w', encoding='utf-8') as fh:
        json.dump({k: sm[k] for k in sorted(sm)}, fh, sort_keys=True, separators=(',', ':'))


# ---- 2. our schools -----------------------------------------------------------------------------------------------------------
def _get(url, cache_name):
    p = os.path.join(CACHE, cache_name)
    if not os.path.exists(p):
        os.makedirs(CACHE, exist_ok=True)
        with urllib.request.urlopen(url, timeout=60) as r, open(p, 'wb') as fh:
            fh.write(r.read())
    return json.load(open(p, encoding='utf-8'))


def our_schools(st, idx, store_idx):
    """-> (schools, games) of a state, from its section files in the repo (Supabase Storage only if the repo has none)."""
    # every state's files are in the repo since Dec 26 (the Country run keeps them current), the old database states included
    mine = [k for k, v in idx.items() if isinstance(v, dict) and v.get('state') == st and os.path.exists(os.path.join(ROOT, 'data', 'sections', k + '.json'))]
    files = [RL.jload(os.path.join(ROOT, 'data', 'sections', k + '.json')) for k in mine]
    if not mine:
        files = [_get(STORE + 'data/sections/%s.json' % k, '%s.json' % k) for k, v in store_idx.items() if isinstance(v, dict) and v.get('state') == st]
    schools, games = {}, {}
    for o in files:
        for sc in (o or {}).get('schools') or []:
            schools[sc['id']] = sc
        for g in (o or {}).get('games') or []:
            games[g.get('id')] = g
    return sorted(schools.values(), key=lambda x: x['id']), sorted(games.values(), key=lambda x: str(x.get('id')))


# ---- 4. county geometry -------------------------------------------------------------------------------------------------------
def centroids(fips):
    """{us-atlas county name: (x, y)}: the mean of its outline points (the atlas is already projected, so plain distances work)."""
    T = json.load(open(os.path.join(ROOT, 'tools', 'data', 'counties-albers-10m.json')))
    arcs = []
    for a in T['arcs']:
        x = y = 0
        pts = []
        for dx, dy in a:
            x, y = x + dx, y + dy
            pts.append((x, y))
        arcs.append(pts)
    out = {}
    for g in T['objects']['counties']['geometries']:
        if g['id'][:2] != fips:
            continue
        rings = g['arcs'] if g['type'] == 'Polygon' else [r for p in g['arcs'] for r in p]
        pts = [p for ring in rings for i in ring for p in arcs[i if i >= 0 else ~i]]
        out[g['properties']['name']] = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    return out


# ---- 3. regions ---------------------------------------------------------------------------------------------------------------
def state_regions(st, sm, schools, games, idx, state_name):
    fips = FIPS[st]
    cen = centroids(fips)
    metros = sm.get('metros') or {}
    of_id = {i: m for m, ids in (sm.get('schools') or {}).items() for i in ids}
    # every school -> a MaxPreps metro (regions_lib.split with one region per metro)
    raw = {'fips': fips, 'regions': [{'id': m, 'name': m, 'metros': [m], 'counties': []} for m in metros]}
    of = RL.split(st, schools, games, R=raw, sm=sm)[0] if metros else {}
    cnt = collections.Counter(of.values())
    unknown_county = sum(1 for sc in schools if not RL.county_of_city(st, sc.get('city')))
    # counties: majority metro of their schools; the rest nearest metro centroid
    votes = collections.defaultdict(collections.Counter)
    for sc in schools:
        c = RL.county_of_city(st, sc.get('city'))
        if c and sc['id'] in of:
            votes[c][of[sc['id']]] += 1
    c2m = {c: v.most_common(1)[0][0] for c, v in votes.items()}

    def centre(cs, w):
        pts = [(cen[c], w.get(c, 1)) for c in cs if c in cen]
        tot = sum(k for _, k in pts) or 1
        return (sum(p[0] * k for p, k in pts) / tot, sum(p[1] * k for p, k in pts) / tot) if pts else None

    groups = {m: {'metros': [m], 'n': cnt.get(m, 0)} for m in metros if cnt.get(m, 0) or any(v == m for v in c2m.values())}
    wcount = collections.Counter()
    for sc in schools:
        c = RL.county_of_city(st, sc.get('city'))
        if c and sc['id'] in of:
            wcount[(of[sc['id']], c)] += 1

    def gcentre(g):
        cs = [c for c, m in c2m.items() if m in g['metros']]
        return centre(cs, {c: sum(wcount[(m, c)] for m in g['metros']) for c in cs})

    def recount():   # school counts the way the final split gives them (a school on no metro page follows its city, county, ...)
        R = {'regions': [{'id': k, 'name': k, 'metros': g['metros'], 'counties': [c for c, m in c2m.items() if m in g['metros']]} for k, g in groups.items()]}
        n = collections.Counter(RL.split(st, schools, games, R=R, sm=sm)[0].values())
        for k, g in groups.items():
            g['n'] = n.get(k, 0)

    while len(groups) > 1:
        recount()
        small = min(groups, key=lambda k: groups[k]['n'])
        if groups[small]['n'] >= MIN:
            break
        a = gcentre(groups[small])
        near = min((k for k in groups if k != small), key=lambda k: math.dist(a, gcentre(groups[k]) or a) if a else -groups[k]['n'])
        groups[near]['metros'] += groups[small]['metros']
        del groups[small]
    for c in cen:   # counties with no schools: nearest metro county that has some
        if c not in c2m and c2m:
            c2m[c] = c2m[min((k for k in c2m if k in cen), key=lambda k: math.dist(cen[c], cen[k]))]
    if len(groups) <= 1:
        olds = [k for k, v in idx.items() if isinstance(v, dict) and v.get('state') == st]
        sid = olds[0] if len(olds) == 1 else '%s-%s' % (st.lower(), slug(state_name))
        return [{'id': sid, 'name': state_name, 'schools': len(schools), 'metros': sorted(metros), 'counties': sorted(cen)}], unknown_county
    out = []
    recount()
    for g in sorted(groups.values(), key=lambda g: -g['n']):
        ms = sorted(g['metros'], key=lambda m: -cnt.get(m, 0))
        names = []
        for m in ms:
            nm = short(metros[m])
            if nm not in names:
                names.append(nm)
        name = join(names)
        out.append({'id': '%s-%s' % (st.lower(), slug(name)), 'name': name, 'schools': g['n'], 'metros': ms,
                    'counties': sorted(c for c, m in c2m.items() if m in ms)})
    return out, unknown_county


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fetch', nargs='*', default=[], help='states to (re)fetch from MaxPreps; states not yet in school_metro.json are always fetched')
    ap.add_argument('--states', nargs='*', help='only these states (default: every state except CA)')
    a = ap.parse_args()
    idx = json.load(open(os.path.join(ROOT, 'data', 'sections', 'index.json'), encoding='utf-8'))['sections']
    store_idx = _get(STORE + 'index.json', 'index.json').get('sections') or {}
    names = {v['state']: v.get('state_name') for v in list(store_idx.values()) + list(idx.values()) if isinstance(v, dict) and v.get('state')}
    sts = [s.upper() for s in a.states] if a.states else sorted(s for s in names if s in FIPS and s not in KEEP)
    sm = school_metro()
    fetch = {s.upper() for s in a.fetch} | {s for s in sts if s not in sm}
    if fetch:
        import maxpreps as M
        f = M.Fetcher(delay=2.0)
        for st in sorted(fetch):
            sm[st] = fetch_state(st, f)
            save_sm(sm)
    R = RL.regions()
    for st in sts:
        schools, games = our_schools(st, idx, store_idx)
        regs, unk = state_regions(st, sm[st], schools, games, idx, names[st])
        R[st] = {'fips': FIPS[st], 'regions': regs}
        print('%s: %s%s' % (st, ', '.join('%s %d' % (r['name'], r['schools']) for r in regs), '  (%d schools with unknown county)' % unk if unk else ''))
    with open(os.path.join(HERE, 'regions.json'), 'w', encoding='utf-8') as fh:   # one line per state
        fh.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in R.items()) + '\n}\n')


if __name__ == '__main__':
    main()
