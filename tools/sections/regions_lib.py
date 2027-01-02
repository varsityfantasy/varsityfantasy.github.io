"""County regions for states split by area (tools/sections/regions.json), shared by region_sql.py (Supabase states, by ZIP),
crawl_state.py (crawler states, by city) and resplit_state.py (re-splits a crawler state's files already published).

regions.json: {ST: {fips, regions: [{id, name, schools, metros: [MaxPreps metro slugs], counties: [us-atlas county names]}]}}, written by
metro_regions.py; make_secmap.js draws the county lists. A school goes to the region of its MaxPreps metro (tools/data/school_metro.json,
by school id); a school on no metro page takes the region most schools of its city are in, then its county's region. Its county comes from its city (tools/data/city_county.json, built from two free city lists by
`python3 tools/sections/regions_lib.py --build-cities`, needs network). A school whose city is unknown takes the region most schools
of its league are in, then the region most of its opponents are in, then the biggest region.
"""
import collections, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ZIP_CSV = 'https://raw.githubusercontent.com/scpike/us-state-county-zip/master/geo-data.csv'
CITY_CSV = 'https://raw.githubusercontent.com/kelvins/US-Cities-Database/main/csv/us_cities.csv'
CITY_JSON = os.path.join(ROOT, 'tools', 'data', 'city_county.json')


def regions():
    return json.load(open(os.path.join(HERE, 'regions.json'), encoding='utf-8'))


def jload(p):
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None


_SM = None


def school_metro(st):
    """{MaxPreps school id: metro slug} of a state (tools/data/school_metro.json, written by metro_regions.py)."""
    global _SM
    if _SM is None:
        _SM = jload(os.path.join(ROOT, 'tools', 'data', 'school_metro.json')) or {}
    return {i: m for m, ids in ((_SM.get(st) or {}).get('schools') or {}).items() for i in ids}


def uid(school_id):
    """'mp:<uuid>' / 'mp-<uuid>' -> '<uuid>' (MaxPreps' school id)."""
    return re.sub(r'^mp[:-]', '', school_id or '')


def norm(c):
    """city / county name -> comparison key ('St. Louis' == 'Saint Louis', "O'Fallon" == 'OFallon')."""
    c = (c or '').lower().strip()
    c = re.sub(r'^(st|ste)\.? ', lambda m: 'saint ' if m.group(1) == 'st' else 'sainte ', c)
    c = re.sub(r' (st|ste)\.? ', ' saint ', c)
    c = c.replace("'", '').replace('.', '').replace('-', ' ').replace('ft ', 'fort ').replace('mt ', 'mount ')
    return re.sub(r'\s+', ' ', c)


def _ckey(c):
    c = re.sub(r' (parish|county|borough|census area|city and borough|municipality)$', '', norm(c))
    return c.replace('saint ', 'st ').replace(' and ', ' ').replace(' ', '')


_ATLAS = None


def atlas_names(fips):
    global _ATLAS
    if _ATLAS is None:
        T = json.load(open(os.path.join(ROOT, 'tools', 'data', 'counties-albers-10m.json')))
        _ATLAS = collections.defaultdict(list)
        for g in T['objects']['counties']['geometries']:
            _ATLAS[g['id'][:2]].append(g['properties']['name'])
    return _ATLAS[fips]


def canon(fips, county):
    """Any spelling of a county ('Lafayette Parish', 'Saint Louis', 'Mcpherson') -> its us-atlas name, or None."""
    names = {_ckey(n): n for n in atlas_names(fips)}
    k = _ckey(county)
    if k in names:
        return names[k]
    for kk, n in names.items():
        if kk.startswith(k) or k.startswith(kk):
            return n
    return None


_CITY = None


def county_of_city(st, city):
    global _CITY
    if _CITY is None:
        _CITY = json.load(open(CITY_JSON, encoding='utf-8')) if os.path.exists(CITY_JSON) else {}
    return (_CITY.get(st) or {}).get(norm(city))


def split(st, schools, games=(), R=None, sm=None):
    """-> ({school id: region id}, {region id: name}) for a state in regions.json (or R), else None. sm: that state's
    school_metro.json entry (default: read from the file)."""
    R = R or regions().get(st)
    if not R:
        return None
    c2r = {c: r['id'] for r in R['regions'] for c in r['counties']}
    m2r = {m: r['id'] for r in R['regions'] for m in r.get('metros') or ()}
    names = {r['id']: r['name'] for r in R['regions']}
    sm = {i: m for m, ids in sm['schools'].items() for i in ids} if sm else school_metro(st)
    of = {i: r['id'] for r in R['regions'] for i in r.get('force') or ()}   # split_metros.py: a school with no known county, placed by its opponents
    if R.get('by') == 'county':   # split_metros.py: a state cut by city goes by each school's own county first, MaxPreps metros after
        for sc in schools:
            rid = sc['id'] not in of and c2r.get(county_of_city(st, sc.get('city')))
            if rid:
                of[sc['id']] = rid
    for sc in schools:
        if sc['id'] in of:
            continue
        rid = m2r.get(sm.get(uid(sc['id'])))
        if rid:
            of[sc['id']] = rid
    by_city = collections.defaultdict(collections.Counter)
    for sc in schools:
        if sc['id'] in of:
            by_city[norm(sc.get('city'))][of[sc['id']]] += 1
    for sc in schools:
        if sc['id'] not in of:
            c = by_city.get(norm(sc.get('city')))
            rid = c.most_common(1)[0][0] if c else c2r.get(county_of_city(st, sc.get('city')))
            if rid:
                of[sc['id']] = rid
    # unknown city: the league's region, then the opponents' region, then the biggest region
    by_league = collections.defaultdict(collections.Counter)
    for sc in schools:
        if sc['id'] in of and sc.get('league'):
            by_league[sc['league']][of[sc['id']]] += 1
    opp = collections.defaultdict(collections.Counter)
    for g in games:
        h, a = g.get('home_id'), g.get('away_id')
        if h in of:
            opp[a][of[h]] += 1
        if a in of:
            opp[h][of[a]] += 1
    big = collections.Counter(of.values()).most_common(1)
    for sc in schools:
        if sc['id'] in of:
            continue
        for c in (by_league.get(sc.get('league')), opp.get(sc['id'])):
            if c:
                of[sc['id']] = c.most_common(1)[0][0]
                break
        else:
            of[sc['id']] = big[0][0] if big else R['regions'][0]['id']
    return of, names


def build_cities():
    """tools/data/city_county.json: {ST: {city key: us-atlas county}} for every state."""
    import csv, io, urllib.request
    zc = list(csv.DictReader(io.StringIO(urllib.request.urlopen(ZIP_CSV).read().decode())))
    fips = {r['state_abbr']: r['state_fips'].zfill(2) for r in zc}
    votes = collections.defaultdict(collections.Counter)
    for r in zc:
        votes[(r['state_abbr'], norm(r['city']))][r['county']] += 1
    for r in csv.DictReader(io.StringIO(urllib.request.urlopen(CITY_CSV).read().decode('utf-8-sig'))):
        votes[(r['STATE_CODE'], norm(r['CITY']))][r['COUNTY']] += 100   # the city list names the city's own county: it wins over ZIP votes
    out = collections.defaultdict(dict)
    for (st, city), v in votes.items():
        if st in fips:
            n = canon(fips[st], v.most_common(1)[0][0])
            if n:
                out[st][city] = n
    json.dump({k: dict(sorted(v.items())) for k, v in sorted(out.items())}, open(CITY_JSON, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('%s: %d states, %d cities' % (CITY_JSON, len(out), sum(len(v) for v in out.values())))


if __name__ == '__main__' and '--build-cities' in sys.argv:
    build_cities()
