"""Split big metros by city (owner Jan 2: "no state should end up with fewer" groups than its old regions, and every school must land
in the group of its real city, with a name users recognize).

    python3 tools/sections/split_metros.py [ST ...] [--write]     then: resplit_state.py ST ..., build_api.py, make_secmap.js

For each state, while it has no more groups than it had regions before Jan 2 (OLD), the biggest group is cut in two along its
geography: every school's county comes from its own city (tools/data/city_county.json), counties stay whole, and the cut runs across
the group's long side so each half has at least MIN (50, owner v1119) schools. A group that cannot be cut that way is left as it is,
so a state with too few schools for more groups of 50 keeps fewer (printed). Each half is named after the city with the most schools
in it (a second city is added where two names would clash, or where the group spans two areas). Counties of school cities missing from
city_county.json come first from the Census (place_counties.js). A school still without a county goes with its MaxPreps metro or a
school of the same city; failing both, to the group it plays most games against within its own MaxPreps metro ('force' in
regions.json). Those are listed for a check by hand. Without --write nothing is saved.
"""
import argparse, collections, json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import regions_lib as RL  # noqa: E402
import metro_regions as MR  # noqa: E402

MIN = MR.MIN
FAR = 3500   # ~140 km in the county atlas's units (MR.centroids: Salt Lake to Washington County, ~400 km, is ~10,300)
# groups each state had before the Jan 2 metro split (index.json of Jan 2 07:16 UTC)
OLD = {'AL': 5, 'AZ': 3, 'FL': 4, 'GA': 6, 'IL': 6, 'LA': 4, 'MI': 5, 'NC': 6, 'NV': 2, 'NY': 11, 'OH': 5, 'OK': 6, 'PA': 6, 'TN': 4,
       'TX': 5, 'UT': 5}


def state_files(st):
    idx = json.load(open(os.path.join(ROOT, 'data', 'sections', 'index.json'), encoding='utf-8'))['sections']
    schools, games = {}, {}
    for k, v in idx.items():
        if isinstance(v, dict) and v.get('state') == st:
            d = RL.jload(os.path.join(ROOT, 'data', 'sections', k + '.json')) or {}
            for sc in d.get('schools') or []:
                schools[sc['id']] = sc
            for g in d.get('games') or []:
                games[g['id']] = g
    return list(schools.values()), list(games.values())


def state_name(st):
    idx = json.load(open(os.path.join(ROOT, 'data', 'sections', 'index.json'), encoding='utf-8'))['sections']
    return next((v.get('state_name') for v in idx.values() if isinstance(v, dict) and v.get('state') == st and v.get('state_name')), st)


def cut(reg, schools_in, cen, st, need=1):
    """Two county lists for region reg, each with at least MIN of its schools, cut across its long side; None if it can't be."""
    w = collections.Counter(RL.county_of_city(st, sc.get('city')) for sc in schools_in)
    w.pop(None, None)
    cs = [c for c in reg['counties'] if c in cen]
    pts = [(c, cen[c], w.get(c, 0)) for c in cs]
    tot = sum(k for _, _, k in pts)
    if tot < 2 * MIN:
        return None
    mx = sum(p[0] * k for _, p, k in pts) / tot
    my = sum(p[1] * k for _, p, k in pts) / tot
    sxx = sum(k * (p[0] - mx) ** 2 for _, p, k in pts)
    syy = sum(k * (p[1] - my) ** 2 for _, p, k in pts)
    sxy = sum(k * (p[0] - mx) * (p[1] - my) for _, p, k in pts)
    ang = 0.5 * math.atan2(2 * sxy, sxx - syy)   # the long side of the group
    proj = sorted(pts, key=lambda t: (t[1][0] - mx) * math.cos(ang) + (t[1][1] - my) * math.sin(ang))
    best, run = None, 0
    for i, (_, _, k) in enumerate(proj[:-1]):
        run += k
        if run >= MIN and tot - run >= MIN:
            # when the state needs more cuts after this one, first leave halves that can still be cut again (Utah: 50 + 112, not
            # 83 + 79); then the most even cut
            cap = min(need + 1, run // MIN + (tot - run) // MIN)
            key = (-cap, abs(tot / 2 - run))
            if best is None or key < best[2]:
                best = (i, run, key)
    if not best:
        return None
    a = [c for c, _, _ in proj[:best[0] + 1]]
    b = [c for c, _, _ in proj[best[0] + 1:]]
    rest = [c for c in reg['counties'] if c not in cen]
    return a + rest, b


_POP = None


def pop(st, city):
    """The Census population of a city (POP_CSV: the Census city estimates file, sub-est2023.csv, read on GitHub), else 0."""
    global _POP
    if _POP is None:
        _POP = {}
        f = os.environ.get('POP_CSV')
        if f and os.path.exists(f):
            import csv
            ab = {v['fips']: k for k, v in RL.regions().items() if isinstance(v, dict) and v.get('fips')}
            for r in csv.DictReader(open(f, encoding='latin-1')):
                a = ab.get(r.get('STATE', '').zfill(2))
                if not a or r.get('SUMLEV') not in ('162', '170', '061', '071', '157'):
                    continue
                nm = re.sub(r' (city|town|village|borough|township|municipality|charter township|\(balance\)|city \(balance\))+$', '',
                            r['NAME'].strip())
                # a consolidated city goes by its own name too ('Nashville-Davidson metropolitan government (balance)' = Nashville)
                keys = {RL.norm(nm).replace(' ', '')}
                if re.search(r'government|consolidated|\(balance\)', r['NAME']):
                    keys.add(RL.norm(re.split(r'[-/]', r['NAME'])[0]).replace(' ', ''))
                try:
                    n = int(r.get('POPESTIMATE2023') or r.get('ESTIMATESBASE2020') or 0)
                except ValueError:
                    n = 0
                for k in keys:
                    _POP[(a, k)] = max(_POP.get((a, k), 0), n)
            for b in ('bronx', 'brooklyn', 'queens', 'manhattan', 'statenisland'):   # New York City's boroughs: the city's size
                _POP[('NY', b)] = _POP.get(('NY', 'newyork'), 0)
    return _POP.get((st, RL.norm(city).replace(' ', '')), 0)


def pick(cities, st):
    """The city users know best: the biggest by Census population among those with 2+ of these schools (any, if none has 2), most
    schools when the population is unknown."""
    c = collections.Counter(cities)
    two = [n for n, k in c.items() if k >= 2] or list(c)
    return max(two, key=lambda n: (pop(st, n), c[n], n)) if two else None


def name_of(sch, st, taken, cen=None):
    """The best-known city of these schools (pick). A second city is added when a fifth or more of the schools are far (over ~140 km)
    from the first city's county: the best-known city of those far schools (Utah: 'Provo & Saint George'), so a school at either end
    knows the group is theirs. A second city is also added when the first name is taken."""
    cities = [sc.get('city').strip() for sc in sch if sc.get('city')]
    first = pick(cities, st)
    if not first:
        return None
    second = None
    p0 = (cen or {}).get(RL.county_of_city(st, first))
    if p0:
        far = []
        for sc in sch:
            q = cen.get(RL.county_of_city(st, sc.get('city')))
            if q and math.hypot(q[0] - p0[0], q[1] - p0[1]) > FAR and sc.get('city'):
                far.append(sc['city'].strip())
        if len(far) * 5 >= len(sch):
            second = pick(far, st)
    if second is None and first in taken:
        second = pick([c for c in cities if c != first], st)
    return '%s & %s' % (first, second) if second else first


def regs_move(st, schools, games, RR, cen, log=print):
    """A county far (over FAR) from the middle of its own group, with another group's middle at most half as far, moves to that group
    while its own group keeps MIN schools (Illinois: St. Clair County, across the river from St. Louis, was cut into the Joliet half of
    the Chicago metro)."""
    for _ in range(50):
        of = RL.split(st, schools, games, R=RR)[0]
        w = collections.defaultdict(collections.Counter)
        for sc in schools:
            c = RL.county_of_city(st, sc.get('city'))
            if c in cen and sc['id'] in of:
                w[of[sc['id']]][c] += 1
        mid = {}
        for rid, cs in w.items():
            t = sum(cs.values())
            mid[rid] = (sum(cen[c][0] * k for c, k in cs.items()) / t, sum(cen[c][1] * k for c, k in cs.items()) / t)
        size = {rid: sum(cs.values()) for rid, cs in w.items()}
        best = None
        for rid, cs in w.items():
            for c, k in cs.items():
                d0 = math.hypot(cen[c][0] - mid[rid][0], cen[c][1] - mid[rid][1])
                if d0 <= FAR or size[rid] - k < MIN:
                    continue
                to, d1 = min(((o, math.hypot(cen[c][0] - m[0], cen[c][1] - m[1])) for o, m in mid.items() if o != rid), key=lambda t: t[1])
                if d1 * 2 <= d0 and (best is None or d0 - d1 > best[0]):
                    best = (d0 - d1, c, rid, to)
        if not best:
            return
        _, c, rid, to = best
        for r in RR['regions']:
            if r['id'] == rid:
                r['counties'] = [x for x in r['counties'] if x != c]
            elif r['id'] == to:
                r['counties'] = sorted(r['counties'] + [c])
        log('  %s County moved to the group next to it' % c)


def run(st, R, log=print):
    schools, games = state_files(st)
    cen = MR.centroids(R['fips'])
    regs = [dict(r) for r in R['regions']]
    unknown = [sc for sc in schools if not RL.county_of_city(st, sc.get('city'))]
    target = OLD.get(st, 0) + 1 if st != 'NV' else OLD['NV']   # owner: more groups than before; Nevada back to its old 2
    stuck = set()
    RR = {'fips': R['fips'], 'regions': regs}
    if R.get('by') or any(r.get('from') for r in regs):
        RR['by'] = 'county'   # a state cut on an earlier run stays by county: its county lists are already one group each
    if len(regs) < target and not RR.get('by'):
        # the whole state goes by each school's own county from here: every county belongs to one group, the one holding most of its
        # schools (MaxPreps lists a few schools in a far metro, like one Chicago school in the Paducah metro); a county with no school
        # stays with the first group that lists it
        of = RL.split(st, schools, games, R=RR)[0]
        votes = collections.defaultdict(collections.Counter)
        for sc in schools:
            c = RL.county_of_city(st, sc.get('city'))
            if c and sc['id'] in of:
                votes[c][of[sc['id']]] += 1
        owner = {c: v.most_common(1)[0][0] for c, v in votes.items()}
        seen = set()
        for r in regs:
            keep = [c for c in r['counties'] if owner.get(c, r['id']) == r['id'] and c not in seen]
            seen.update(keep)
            r['counties'] = keep
        for c, rid in owner.items():
            if c not in seen:
                next(r for r in regs if r['id'] == rid)['counties'].append(c)
                seen.add(c)
        for r in regs:
            r['counties'].sort()
        RR['by'] = 'county'
    while len(regs) < target:
        of = RL.split(st, schools, games, R=RR)[0]
        n = collections.Counter(of.values())
        cand = sorted((r for r in regs if r['id'] not in stuck), key=lambda r: -n.get(r['id'], 0))
        if not cand or n.get(cand[0]['id'], 0) < 2 * MIN:
            break
        r = cand[0]
        mine = [sc for sc in schools if of.get(sc['id']) == r['id']]
        parts = cut(r, mine, cen, st, target - len(regs))
        if not parts:
            stuck.add(r['id'])
            continue
        regs.remove(r)
        taken = {x['name'] for x in regs}
        new = []
        for cs in parts:
            sch = [sc for sc in mine if RL.county_of_city(st, sc.get('city')) in cs]
            nm = name_of(sch, st, taken, cen) or r['name']
            taken.add(nm)
            new.append({'id': '%s-%s' % (st.lower(), MR.slug(nm)), 'name': nm, 'metros': [], 'counties': sorted(cs),
                        'from': sorted(set(r.get('metros') or []) | set(r.get('from') or []))})
        # a school of the old group with no known county goes where most schools of its league went (regions_lib.split)
        regs += new
    if RR.get('by'):
        regs_move(st, schools, games, RR, cen)
    # a school whose city has no known county and which no MaxPreps metro or same-city school places: the group most of its opponents
    # this season are in (they play nearby), else its league's. Listed below, for a check by hand.
    sm = RL.school_metro(st)
    m2r = {m for r in regs for m in r.get('metros') or ()}
    known_city = {RL.norm(sc.get('city')) for sc in schools if RL.county_of_city(st, sc.get('city'))}
    of = RL.split(st, schools, games, R=RR)[0]
    opp = collections.defaultdict(collections.Counter)
    for g in games:
        h, a = g.get('home_id'), g.get('away_id')
        if h in of and a in of:
            opp[h][of[a]] += 1; opp[a][of[h]] += 1
    placed = {}
    for sc in unknown:
        if sm.get(RL.uid(sc['id'])) in m2r or RL.norm(sc.get('city')) in known_city:
            continue   # its MaxPreps metro or another school of its city already places it
        # only the groups cut from its own MaxPreps metro (a travelling private school's opponents can be far away)
        mine = {r['id'] for r in regs if sm.get(RL.uid(sc['id'])) in (r.get('from') or ())}
        c = collections.Counter({k: v for k, v in (opp.get(sc['id']) or {}).items() if not mine or k in mine})
        if c:
            placed[sc['id']] = c.most_common(1)[0][0]
    for r in regs:
        r['force'] = sorted(i for i, rid in placed.items() if rid == r['id'])
        if not r['force']:
            del r['force']
    of = RL.split(st, schools, games, R=RR)[0]
    n = collections.Counter(of.values())
    for r in regs:
        r['schools'] = n.get(r['id'], 0)
    # names: only cities of the group's own schools (MaxPreps names some metros after a city in the next state, like Paducah or Sherman)
    taken = set()
    for r in sorted(regs, key=lambda r: -n.get(r['id'], 0)):
        sch = [sc for sc in schools if of.get(sc['id']) == r['id']]
        cities = {RL.norm(sc.get('city')).title() for sc in sch if sc.get('city')}
        parts = [p.strip() for p in r['name'].replace(' & ', ', ').split(',') if p.strip()]
        # a MaxPreps metro's own name stays while its cities are in the group; a group cut by city is named afresh each run
        keep = [p for p in parts if p in cities or p == state_name(st)] if r.get('metros') else []
        if keep:
            # a kept MaxPreps name gets the far end's city too when a fifth of its schools are far from all named cities (Florida:
            # the West Palm Beach metro runs to Naples)
            pts = [cen.get(RL.county_of_city(st, k)) for k in keep]
            far = [sc['city'].strip() for sc in sch if sc.get('city') and cen.get(RL.county_of_city(st, sc['city'])) and all(
                p and math.hypot(cen[RL.county_of_city(st, sc['city'])][0] - p[0], cen[RL.county_of_city(st, sc['city'])][1] - p[1]) > FAR
                for p in pts)]
            if len(keep) == 1 and len(far) * 5 >= len(sch) and all(pts):
                keep.append(pick(far, st))
        nm = MR.join(keep) if keep else (name_of(sch, st, taken, cen) or r['name'])
        if nm in taken:
            nm = name_of(sch, st, taken | {name_of(sch, st, set(), cen)}, cen) or nm
        if nm != r['name']:
            r['name'], r['id'] = nm, '%s-%s' % (st.lower(), MR.slug(nm))
        taken.add(nm)
    regs.sort(key=lambda r: -r['schools'])
    log('%s: %d before, %d now: %s' % (st, OLD.get(st, 0), len(regs), ', '.join('%s %d' % (r['name'], r['schools']) for r in regs)))
    if len(regs) < target:
        log('  %s: only %d groups of %d+ schools fit (%d schools)' % (st, len(regs), MIN, len(schools)))
    if placed:
        log('  %d schools with no known county, placed by their opponents: %s' % (len(placed), '; '.join(
            '%s (%s) -> %s' % (sc.get('name'), sc.get('city') or 'no city', next((r['name'] for r in regs if r['id'] == of.get(sc['id'])), '?'))
            for sc in unknown if sc['id'] in placed)))
    return dict(RR, regions=regs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('states', nargs='*')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    R = RL.regions()
    for st in [s.upper() for s in a.states] or sorted(OLD):
        R[st] = run(st, R[st])
    if a.write:
        with open(os.path.join(HERE, 'regions.json'), 'w', encoding='utf-8') as fh:
            fh.write('{\n' + ',\n'.join('%s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in R.items()) + '\n}\n')


if __name__ == '__main__':
    main()
