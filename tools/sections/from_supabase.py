"""Every state the crawler has filled (Texas, Florida, ...) from Supabase into the files the app and build_api.py read.

    python3 tools/sections/from_supabase.py [--root .]

The crawler fills the `mp` schema in Supabase. Supabase turns each section + sport into one export (mp.build_export, refreshed every
hour by pg_cron, one job per section+sport, read with the public RPC `mp_export_text`). This script fetches those exports with the app's publishable key and writes:
  data/sections/<id>.json            schools + games (both sports), sections_lib format
  data/players/<id>.<sport>.json     player totals + per-game lines (players.py format 2)
  data/rosters/<id>.<sport>.json     [full name, class, positions, school id] by career id (rosters.py format)
  data/sections/index.json           adds each section with its "state" (TX, FL, ...) so the app lists it under that state (secAdd in index.html)
Then run build_api.py. A section whose export is not built yet is skipped and keeps its old files. Needs network to supabase.co
(GitHub Actions has it; the claude.ai workspace does not)."""
import argparse, json, os, sys, urllib.request, datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rosters import jersey_info  # noqa: E402

URL = 'https://urdkamhsdjhzhrjwzyoq.supabase.co/rest/v1/rpc/'
KEY = 'sb_publishable_Kwc2VdtM1AbcKB7xgsOhlw_KOw02EOb'   # same public key the app uses
FULL = {  # nicer full names where we know them; anything else is '<state name> <section name>'
    'tx-region-1': 'UIL Region I', 'tx-region-2': 'UIL Region II', 'tx-region-3': 'UIL Region III', 'tx-region-4': 'UIL Region IV',
    'tx-private': 'Texas Private & Other (TAPPS, SPC, independents)',
    # Florida: MaxPreps puts every school in one 'Florida' section, so mp.v_schools splits it into 4 regions by ZIP prefix (map: secmap.js FL)
    'fl-north': 'Florida North (Panhandle, Jacksonville, Gainesville, Ocala)', 'fl-central': 'Florida Central (Orlando, Daytona, Space & Treasure Coast)',
    'fl-gulf': 'Florida Gulf Coast (Tampa Bay, Polk, Southwest)', 'fl-south': 'Florida South (Miami-Dade, Broward, Palm Beach, Keys)',
}

ST_NAMES = {'MI': 'Michigan', 'OK': 'Oklahoma', 'TN': 'Tennessee'}


def rpc(fn, **args):
    req = urllib.request.Request(URL + fn, data=json.dumps(args).encode(), method='POST',
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.loads(r.read() or b'null')


def put(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def num(v):
    v = float(v)
    return int(v) if v.is_integer() else round(v, 2)


SNAP = {}   # path -> the file as it was when this run started (main() fills it before removing anything)


def old(path):
    if path in SNAP:
        return SNAP[path]
    try:
        return json.load(open(path, encoding='utf-8'))
    except (OSError, ValueError):
        return {}


def pooled(paths):
    """Old files merged, the last one winning: a state's sections all together, so what --fill added survives a re-split."""
    out = {}
    for p in paths:
        for k, v in old(p).items():
            if isinstance(v, dict):
                out.setdefault(k, {}).update(v)
            elif isinstance(v, list):
                out.setdefault(k, []).extend(v)
            else:
                out[k] = v
    return out


def keep_filled(paths, new, kind):
    """What crawl_state.py --fill added to a section's files (MaxPreps addresses, head coaches, jersey numbers, football
    kick and punt returns, box-score jersey and class) is not in the Supabase export: carry it over so a refresh never wipes it.
    paths: the state's old files of this kind, the section's own last (a re-split section finds its schools in the old ones)."""
    o = pooled(paths)
    if not o:
        return new
    if kind == 'sections':
        sc = {x.get('id'): x for x in o.get('schools') or []}
        for x in new['schools']:
            for k in ('urls', 'coach'):
                if not x.get(k) and (sc.get(x.get('id')) or {}).get(k):
                    x[k] = sc[x['id']][k]
        gm = {g.get('id'): g for g in o.get('games') or []}
        for g in new['games']:
            if not g.get('url') and (gm.get(g.get('id')) or {}).get('url'):
                g['url'] = gm[g['id']]['url']
    elif kind == 'players':
        op = o.get('players') or {}
        for cid, p in new['players'].items():
            for k in ('j', 'c'):
                if not p.get(k) and (op.get(cid) or {}).get(k):
                    p[k] = op[cid][k]
        for k in ('returns', 'alias'):
            if o.get(k):
                new[k] = o[k]
    elif kind == 'rosters':
        for cid, v in (o.get('players') or {}).items():
            new['players'].setdefault(cid, v)
        if o.get('info'):
            new['info'] = {k: v for k, v in jersey_info(o['info']).items() if k in new['players']}
    return new


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    a = ap.parse_args(argv)
    D = lambda *p: os.path.join(a.root, 'data', *p)
    idx_p = D('sections', 'index.json')
    idx = json.load(open(idx_p, encoding='utf-8')) if os.path.exists(idx_p) else {'sections': {}}
    wrote = 0
    secs = [e for e in (rpc('mp_export_sections') or []) if (e.get('schools') or 0) >= 10]   # every state's sections (Texas, Florida, ...); skip stubs
    # a state with a section not built yet (just re-split) stays exactly as it is until all its new sections are built
    pending = sorted({e['state'] for e in secs if not e.get('built')})
    if pending:
        print('not built yet, left as they are: %s' % ' '.join(pending))
    secs = [e for e in secs if e['state'] not in pending]
    keep = {e['section'] for e in secs}
    olds = {}   # state -> its sections' old files, read before anything is removed (keep_filled)
    for sid, x in idx['sections'].items():
        if isinstance(x, dict) and x.get('state'):
            olds.setdefault(x['state'], []).append(sid)
    pool = lambda st, sid, d, sp='': [D(d, '%s%s.json' % (s, sp)) for s in olds.get(st, []) if s != sid] + [D(d, '%s%s.json' % (sid, sp))]
    for st, sids in olds.items():
        for p in {p for sid in sids for d, sp in (('sections', ''), ('players', '.fb'), ('players', '.bb'), ('rosters', '.fb'), ('rosters', '.bb')) for p in pool(st, sid, d, sp)}:
            if os.path.exists(p):
                SNAP[p] = old(p)
    # a section Supabase no longer lists (renamed or merged by the crawler) is removed, so the app never shows a dead one
    for sid, x in list(idx['sections'].items()):
        if isinstance(x, dict) and x.get('state') and x.get('state') != 'CA' and x.get('state') not in pending and sid not in keep and x.get('source') != 'varsity-crawler':   # crawl_state.py's own
            del idx['sections'][sid]
            for f in [D('sections', sid + '.json')] + [D(d, '%s.%s.json' % (sid, sp)) for d in ('players', 'rosters') for sp in ('fb', 'bb')]:
                if os.path.exists(f):
                    os.remove(f)
            print('%s: no longer in Supabase, removed' % sid)
    for e in secs:
        sid, name, st, st_name = e['section'], e['name'], e['state'], e['state_name']
        st_name = ST_NAMES.get(st_name, st_name)   # Supabase gives some states only their code ('MI')
        full = FULL.get(sid) or (name if name == st_name else '%s %s' % (st_name, name))
        if not e.get('built'):
            print('%s: not built yet, skipped' % sid)
            continue
        ex = {}
        for sp in ('fb', 'bb'):
            body = rpc('mp_export_text', p_sec=sid, p_sport=sp)   # the export as pre-rendered JSON text (fast to serve)
            ex[sp] = json.loads(body) if isinstance(body, str) else body
        ex = {sp: e for sp, e in ex.items() if e}
        if not ex:
            print('%s: no export yet, skipped' % sid)
            continue
        synced = max(str(e.get('built') or '') for e in ex.values())
        schools = next(iter(ex.values()))['schools']
        for s in schools:
            s['section'] = full
        for sp in ex:   # a game with no name for one side (MaxPreps 'TBA') is unusable: drop it
            ex[sp]['games'] = [g for g in ex[sp]['games'] if g.get('home') and g.get('away') and g.get('date')]
        games = [g for sp in ('fb', 'bb') if sp in ex for g in ex[sp]['games']]
        put(D('sections', sid + '.json'), keep_filled(pool(st, sid, 'sections'), {'section': sid, 'synced': synced, 'source': 'supabase', 'partial': True,
                                           'schools': schools, 'games': games, 'players': [], 'lines': [], 'brackets': []}, 'sections'))
        counts = {}
        for sp, e in ex.items():
            pl = {}
            for cid, p in (e.get('players') or {}).items():
                p['t'] = {k: num(v) for k, v in (p.get('t') or {}).items()}
                p['gl'] = {g: [x[0], x[1], {k: num(v) for k, v in (x[2] or {}).items()}] for g, x in (p.get('gl') or {}).items()}
                pl[cid] = p
            pp, rp = D('players', '%s.%s.json' % (sid, sp)), D('rosters', '%s.%s.json' % (sid, sp))
            put(pp, keep_filled(pool(st, sid, 'players', '.' + sp), {'fmt': 2, 'section': sid, 'sport': sp, 'synced': synced, 'players': pl}, 'players'))
            put(rp, keep_filled(pool(st, sid, 'rosters', '.' + sp), {'section': sid, 'sport': sp, 'synced': synced, 'players': e.get('rosters') or {}}, 'rosters'))
            counts[sp] = (len(e['games']), sum(1 for g in e['games'] if g.get('hs') is not None), len(pl))
        idx['sections'][sid] = {'name': name, 'full': full, 'state': st, 'state_name': st_name, 'status': 'live',   # leagues playable (v936) until section players are draftable
                                'schools': len(schools), 'games': len(games), 'played': sum(1 for g in games if g.get('hs') is not None)}
        print('%s: %d schools, %s' % (sid, len(schools), ', '.join('%s %d games (%d final) %d players' % ((sp,) + c) for sp, c in counts.items())))
        wrote += 1
    idx['updated'] = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    put(idx_p, idx)
    print('supabase: %d sections written (%s)' % (wrote, ', '.join(sorted({e['state'] for e in secs}))))
    return 0 if wrote else 1


if __name__ == '__main__':
    sys.exit(main())
