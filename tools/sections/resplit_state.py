"""Re-split a state (crawler states, and since Jan 2 the old database states, Texas and New York) that is already published into its metro regions (tools/sections/regions.json, metro_regions.py), with no new crawl.

    python3 tools/sections/resplit_state.py ST [ST ...] [--work]      then: python3 tools/sections/build_api.py

Reads the state's current section files (data/sections/<id>.json, data/players/<id>.<sport>.json, data/rosters/<id>.<sport>.json,
ovr/<id>.json, ovr/bb-<id>.json), gives every school its region (regions_lib.split, the same rule crawl_state.py now uses), and writes one
set of files per region: schools, games with a school of the region (a game between two regions is in both, like other states), players
and roster entries by their school, overalls by their player. The old files and index.json entries go. A state already split this way
is left alone; one whose regions changed is re-split in place. --work does the same in the crawler's work folder (~/.varsity-cache/states/<ST>/players and rosters) so the next crawl
adds to the region files instead of starting them empty (crawl_state.py calls split_work itself after a re-split).
"""
import argparse, collections, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import regions_lib as RL  # noqa: E402
from rosters import jersey_info  # noqa: E402

SOURCE = 'varsity-crawler'
WORK = os.path.expanduser('~/.varsity-cache/states')


def jsave(p, o):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(o, f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p)


def pid(k):
    """overall key ('x<id>', 'x<id>x' for a two-way player's other side) -> player id"""
    k = k[1:] if k.startswith('x') else k
    return k[:-1] if k.endswith('x') else k


def split_people(d, olds, of, sids, kind):
    """players / rosters files of the old sections in folder d -> one file per region (by each player's school). Returns files written."""
    n = 0
    # players of a school that no section lists (New York, Jan 2: two schools, 10 players) go to the region that holds most of its games
    games_in = collections.defaultdict(collections.Counter)
    for sid in sids:
        for g in (RL.jload(os.path.join(ROOT, 'data', 'sections', sid + '.json')) or {}).get('games') or []:
            for k in (g.get('home_id'), g.get('away_id')):
                games_in[k][sid] += 1
    fallback = {k: c.most_common(1)[0][0] for k, c in games_in.items()}
    biggest = collections.Counter(of.values()).most_common(1)[0][0]
    for sp in ('fb', 'bb'):
        src = [(s, RL.jload(os.path.join(d, '%s.%s.json' % (s, sp)))) for s in olds]
        src = [(s, o) for s, o in src if o]
        if not src:
            continue
        out = {sid: (RL.jload(os.path.join(d, '%s.%s.json' % (sid, sp))) if sid not in olds else None) for sid in sids}   # a region file already there keeps its players
        for s, o in src:
            for cid, e in (o.get('players') or {}).items():
                school = e.get('i') if kind == 'players' else (e[3] if len(e) > 3 else None)
                sid = of.get(school) or fallback.get(school) or biggest   # Jan 2: a school no section lists still keeps its players
                if out[sid] is None:
                    out[sid] = {k: v for k, v in o.items() if k not in ('players', 'info')}
                    out[sid].update(section=sid, players={})
                    if kind == 'rosters':
                        out[sid]['info'] = {}
                have = out[sid]['players'].get(cid)
                if kind == 'players' and have and have is not e:   # one player in two old files: keep every game line once, totals from the lines
                    gl = dict(have.get('gl') or {}); gl.update(e.get('gl') or {})
                    t = collections.Counter()
                    for ln in gl.values():
                        for k, v in (ln[2] if len(ln) > 2 and isinstance(ln[2], dict) else {}).items():
                            t[k] += v
                    e = dict(have, **{k: v for k, v in e.items() if k not in ('gl', 't', 'g')}, gl=gl, g=len(gl), t={k: round(v, 2) for k, v in t.items()})
                out[sid]['players'][cid] = e
                if kind == 'rosters' and cid in (o.get('info') or {}):
                    out[sid]['info'][cid] = o['info'][cid]
        for s, _ in src:
            if s not in sids:
                os.remove(os.path.join(d, '%s.%s.json' % (s, sp)))
        for sid, o in out.items():
            if o:
                if kind == 'rosters':   # an old file's height / weight is not carried on
                    o['info'] = jersey_info(o.get('info'))
                jsave(os.path.join(d, '%s.%s.json' % (sid, sp)), o)
                n += 1
    return n


def split_work(st, olds, of, sids):
    w = os.path.join(WORK, st)
    return sum(split_people(os.path.join(w, k), olds, of, sids, k) for k in ('players', 'rosters') if os.path.isdir(os.path.join(w, k)))


def resplit(st, work=False):
    ip = os.path.join(ROOT, 'data', 'sections', 'index.json')
    idx = json.load(open(ip, encoding='utf-8'))
    olds = sorted(k for k, v in idx['sections'].items() if isinstance(v, dict) and v.get('state') == st and v.get('source') in (SOURCE, None)
                  and os.path.exists(os.path.join(ROOT, 'data', 'sections', k + '.json')))   # owner Jan 2: the old database states too
    if not olds or st not in RL.regions():
        print('%s: no crawler sections or no regions, skipped' % st)
        return False
    secs = {s: RL.jload(os.path.join(ROOT, 'data', 'sections', s + '.json')) for s in olds}
    schools, games, brackets = {}, {}, {}
    for o in secs.values():
        for sc in o.get('schools') or []:
            schools[sc['id']] = sc
        for g in o.get('games') or []:
            games[g['id']] = g
        brackets.update(o.get('brackets') or {})
    of, names = RL.split(st, list(schools.values()), list(games.values()))
    sids = sorted(set(of.values()))
    cur = {sc['id']: s for s, o in secs.items() for sc in o.get('schools') or []}
    if sids == olds and all(cur[i] == s for i, s in of.items()):
        print('%s: already split (%s)' % (st, ' '.join(olds)))
        return False
    sn = idx['sections'][olds[0]].get('state_name') or st
    live = any(idx['sections'][s].get('status') == 'live' for s in olds)
    base = secs[olds[0]]
    for sid in sids:
        mine = {i for i, s in of.items() if s == sid}
        full = names[sid] if names[sid] == sn else '%s %s' % (sn, names[sid])
        gs = sorted((g for g in games.values() if g.get('home_id') in mine or g.get('away_id') in mine), key=lambda g: (g.get('date') or '', g['id']))
        used = {g.get('bracket') for g in gs if g.get('bracket')}
        part = {'section': sid, 'source': SOURCE, 'players': [], 'lines': [], 'synced': base.get('synced'), 'partial': any(o.get('partial') for o in secs.values()),
                'schools': sorted((dict(schools[i], section=full) for i in mine), key=lambda s: s['id']), 'games': gs,
                'brackets': {k: v for k, v in brackets.items() if k in used}}
        jsave(os.path.join(ROOT, 'data', 'sections', sid + '.json'), part)
        idx['sections'][sid] = {'name': names[sid], 'full': full, 'state': st, 'state_name': sn, 'status': 'live' if live else 'off', 'source': SOURCE,
                                'schools': len(part['schools']), 'games': len(gs), 'played': sum(1 for g in gs if g.get('hs') is not None)}
    # players and rosters (by school), then overalls (by player, and 'end' by school name)
    np_ = split_people(os.path.join(ROOT, 'data', 'players'), olds, of, sids, 'players')
    nr = split_people(os.path.join(ROOT, 'data', 'rosters'), olds, of, sids, 'rosters')
    who = {}
    for sid in sids:
        for sp in ('fb', 'bb'):
            for d in ('rosters', 'players'):   # overalls also rate roster players with no stats yet
                o = RL.jload(os.path.join(ROOT, 'data', d, '%s.%s.json' % (sid, sp))) or {}
                for cid in o.get('players') or {}:
                    who[(sp, cid)] = sid
    by_name = collections.defaultdict(set)
    for i, s in of.items():
        by_name[schools[i].get('name')].add(s)
    for sp, pre in (('fb', ''), ('bb', 'bb-')):
        src = [RL.jload(os.path.join(ROOT, 'ovr', '%s%s.json' % (pre, s))) for s in olds]
        src = [o for o in src if o]
        if not src:
            continue
        out = {sid: {} for sid in sids}
        for o in src:
            for k, v in (o.get('ovr') or {}).items():
                sid = who.get((sp, pid(k)))
                if sid:
                    out[sid].setdefault('ovr', {})[k] = v
            for nm, v in (o.get('end') or {}).items():
                for sid in by_name.get(nm, ()):
                    out[sid].setdefault('end', {})[nm] = v
        for s in olds:
            if s not in sids and os.path.exists(os.path.join(ROOT, 'ovr', '%s%s.json' % (pre, s))):
                os.remove(os.path.join(ROOT, 'ovr', '%s%s.json' % (pre, s)))
        for sid, o in out.items():
            if o.get('ovr'):
                jsave(os.path.join(ROOT, 'ovr', '%s%s.json' % (pre, sid)), o)
    for s in olds:
        if s not in sids:
            del idx['sections'][s]
            p = os.path.join(ROOT, 'data', 'sections', s + '.json')
            if os.path.exists(p):
                os.remove(p)
    jsave(ip, idx)
    if work:
        split_work(st, olds, of, sids)
    print('%s: %s -> %s (%d player files, %d roster files)' % (st, ' '.join(olds), ', '.join('%s %d' % (s, idx['sections'][s]['schools']) for s in sids), np_, nr))
    return True


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('states', nargs='+')
    ap.add_argument('--work', action='store_true', help="also split the crawler's work folder (on the computer that runs crawl_state.py)")
    a = ap.parse_args()
    for st in a.states:
        resplit(st.upper(), a.work)
