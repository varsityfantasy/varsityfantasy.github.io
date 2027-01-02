"""Varsity's own crawler for a whole state (replaces the old Supabase crawler, which stopped on Dec 8, 2026).

    python3 tools/sections/crawl_state.py OR [WA ...] [--sport both|fb|bb] [--steps games,rosters,players] [--max-minutes M] [--dry-run]

For each state, from MaxPreps team pages (maxpreps.py; polite: robots.txt, delays, stops on 403/429):
  1. games:   snowballs from seeds/states.txt through every in-state opponent, football and boys basketball. Every school gets its
              name, city, MaxPreps section / league / division, logo, colour and team pages; every game its date, time, teams, score,
              playoff bracket. Schools are split into sections by the section MaxPreps lists (sections under MIN_SEC schools are pooled
              into '<st>-other'; a state with one section is '<st>-<state name>'). Writes data/sections/<id>.json and index.json.
  2. rosters: rosters.py for this state's teams: positions, class year, jersey number.
  3. players: players.py: every played game's box score, per-game stat lines and season totals.
Rosters and box scores keep their own 'done' lists in ~/.varsity-cache/states/<st>/ (separate from the California job), so a re-run only
reads new games. Then run build_api.py (and the overall engine) to publish. Sections written here carry source 'varsity-crawler':
from_supabase.py never deletes them, and the cloud players job leaves them to this script.
"""
import argparse, datetime, json, os, re, shutil, sys, time
from types import SimpleNamespace

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import maxpreps as M  # noqa: E402
import sections_lib as L  # noqa: E402
import regions_lib as RL  # noqa: E402

SOURCE = 'varsity-crawler'
MIN_SEC = 40
CACHE = os.path.expanduser('~/.varsity-cache/maxpreps')
WORK = os.path.expanduser('~/.varsity-cache/states')
NAMES = {'AK': 'Alaska', 'AR': 'Arkansas', 'CO': 'Colorado', 'CT': 'Connecticut', 'DC': 'District of Columbia', 'DE': 'Delaware', 'HI': 'Hawaii',
         'IA': 'Iowa', 'ID': 'Idaho', 'IN': 'Indiana', 'KS': 'Kansas', 'KY': 'Kentucky', 'MA': 'Massachusetts', 'MD': 'Maryland', 'ME': 'Maine',
         'MN': 'Minnesota', 'MO': 'Missouri', 'MS': 'Mississippi', 'MT': 'Montana', 'ND': 'North Dakota', 'NE': 'Nebraska', 'NH': 'New Hampshire',
         'NJ': 'New Jersey', 'NM': 'New Mexico', 'OR': 'Oregon', 'RI': 'Rhode Island', 'SC': 'South Carolina', 'SD': 'South Dakota',
         'VA': 'Virginia', 'VT': 'Vermont', 'WA': 'Washington', 'WI': 'Wisconsin', 'WV': 'West Virginia', 'WY': 'Wyoming'}
# --fill: the collaborator's Supabase states. Their sections keep their games; the crawler only adds what the Supabase crawl never
# collected: MaxPreps team / game addresses, football head coaches, roster jersey numbers, football kick and punt returns.
FILL_NAMES = {'AL': 'Alabama', 'AZ': 'Arizona', 'FL': 'Florida', 'GA': 'Georgia', 'IL': 'Illinois', 'LA': 'Louisiana', 'MI': 'Michigan',
              'NC': 'North Carolina', 'NV': 'Nevada', 'NY': 'New York', 'OH': 'Ohio', 'OK': 'Oklahoma', 'PA': 'Pennsylvania', 'TN': 'Tennessee',
              'TX': 'Texas', 'UT': 'Utah'}
# closest to California first (the owner's order)
ORDER = ['OR', 'WA', 'ID', 'NM', 'CO', 'MT', 'WY', 'HI', 'AK', 'NE', 'SD', 'ND', 'KS', 'MN', 'IA', 'MO', 'AR', 'MS', 'WI', 'IN', 'KY',
         'SC', 'WV', 'VA', 'MD', 'DC', 'DE', 'NJ', 'CT', 'RI', 'MA', 'VT', 'NH', 'ME']


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', (s or '').lower()).strip('-')


def seeds(st):
    out = []
    for line in open(os.path.join(HERE, 'seeds', 'states.txt'), encoding='utf-8'):
        a, _, p = line.strip().partition('|')
        if a == st and p:
            out.append('https://www.maxpreps.com/' + p.strip().strip('/') + '/')
    return out + rank_seeds(st)


def rank_seeds(st, delay=1.5):
    """Every team on MaxPreps' state rankings pages (football and basketball), as extra starting points: a state whose listed seeds are
    prep schools that only play each other (New Hampshire) is otherwise never reached. Saved in the state's work folder for a week."""
    p = os.path.join(WORK, st, 'rank_seeds.json')
    if os.path.exists(p) and time.time() - os.path.getmtime(p) < 7 * 86400:
        return json.load(open(p))
    f, low, teams = M.Fetcher(delay=delay), st.lower(), set()
    for word in ('football', 'basketball'):
        for n in range(1, 60):
            try:
                h = f._open('https://www.maxpreps.com/%s/%s/rankings/%d/' % (low, word, n))
            except (M.NotFound, M.Blocked):
                break
            t = {'https://www.maxpreps.com/%s/' % x for x in re.findall(r'/(%s/[a-z0-9-]+/[a-z0-9-]+)/%s/' % (low, word), h)
                 if not x.split('/')[1] in ('association', 'dma', 'conference', 'league')}
            if not t - teams:
                break
            teams |= t
    out = sorted(teams)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(out, open(p, 'w'))
    print('%s: %d teams from the state rankings pages added as starting points' % (st, len(out)))
    return out


def section_ids(st, schools, games=()):
    """{school id: section id} and {section id: (short name, full name)}. A state in regions.json is split by MaxPreps metro (regions_lib)."""
    sn = NAMES[st]
    rg = RL.split(st, schools, games)
    if rg:
        of, rn = rg
        return of, {sid: (rn[sid], rn[sid] if rn[sid] == sn else '%s %s' % (sn, rn[sid])) for sid in set(of.values())}
    by = {}
    for sc in schools:
        by.setdefault((sc.get('section') or '').strip(), []).append(sc['id'])
    big = {k: v for k, v in by.items() if k and len(v) >= MIN_SEC}
    if len(big) <= 1:   # one section (or none big enough): the whole state is one
        sid = '%s-%s' % (st.lower(), slug(sn))
        return {i: sid for v in by.values() for i in v}, {sid: (sn, sn)}
    of, names = {}, {}
    for k, v in by.items():
        if k in big:
            short = re.sub(r'\s+Section$', '', k).strip()
            sid = '%s-%s' % (st.lower(), slug(short))
            names[sid] = (short, '%s %s' % (sn, short))
        else:
            sid = '%s-other' % st.lower()
            names[sid] = ('Other', '%s Other' % sn)
        for i in v:
            of[i] = sid
    return of, names


def crawl_games(st, sports, a):
    fetcher = M.Fetcher(delay=a.delay, cache=CACHE, max_age_h=a.max_age_h)
    schools, games, brackets, blocked = {}, {}, {}, None
    # basketball first: nearly every school has a team, so its crawl finds the whole state. Football is then seeded with every
    # school basketball found, so leagues that only play each other (6-man, 8-man) are reached too.
    for sp in sorted(sports, key=lambda x: x != 'bb'):
        word = 'football' if sp == 'fb' else 'basketball'
        base = list(seeds(st)) + [re.sub(r'(football|basketball)/.*$', '', u) for s in schools.values() for u in (s.get('urls') or {}).values()]
        sd = [u for u in dict.fromkeys(b + word + '/' for b in base) if M.TEAM_URL_RE.match(u)]
        if not sd:
            print('%s %s: no seeds' % (st, sp)); continue
        teams, g, rep = M.crawl(sd, sp, names=None, state=st, max_teams=a.max_teams, fetcher=fetcher)
        print('%s %s: crawled %d teams, %d games, %d rows rejected%s' % (st, sp, rep['teams_crawled'], len(g), rep['rejects'],
              ', STOPPED: ' + rep['blocked'] if rep['blocked'] else ''))
        blocked = blocked or rep['blocked']
        for sid, t in teams.items():
            if t.get('state') != st:
                continue
            keep = schools.get(sid) or {}
            s = {'id': sid, 'name': t['name'], 'city': t['city']}
            for k in ('section', 'league', 'division', 'size', 'logo', 'color'):
                if t.get(k) or keep.get(k):
                    s[k] = t.get(k) or keep.get(k)
            urls = dict(keep.get('urls') or {})
            if t.get('url'):
                urls[sp] = t['url']
            if urls:
                s['urls'] = urls
            schools[sid] = s
        games.update(g)
        brackets.update(rep.get('brackets') or {})
    return list(schools.values()), list(games.values()), brackets, blocked


def write_sections(st, schools, games, brackets, partial, dry):
    of, names = section_ids(st, schools, games)
    idx_p = os.path.join(ROOT, 'data', 'sections', 'index.json')
    idx = json.load(open(idx_p, encoding='utf-8'))
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    # a section id this state used before but no longer (MaxPreps renamed a section, or it shrank into '<st>-other'): removed
    old = [k for k, v in idx['sections'].items() if isinstance(v, dict) and v.get('state') == st and v.get('source') == SOURCE and k not in names]
    written = []
    for sid, (short, full) in sorted(names.items()):
        mine = {i for i, s in of.items() if s == sid}
        part = {'section': sid, 'source': SOURCE, 'players': [], 'lines': [],
                'schools': [dict(sc, section=full) for sc in schools if sc['id'] in mine],
                'games': [g for g in games if g.get('home_id') in mine or g.get('away_id') in mine]}
        used = {g.get('bracket') for g in part['games'] if g.get('bracket')}
        part['brackets'] = {k: v for k, v in brackets.items() if k in used}
        path = os.path.join(ROOT, 'data', 'sections', sid + '.json')
        merged, ch = L.upsert(L.load(path), part)
        merged.update(synced=now, partial=bool(partial), source=SOURCE)
        # a new section stays 'off' (the app hides it) until this state's crawl finishes (go_live), so a half-crawled state that rides
        # along in another state's commit never shows up empty; a section already live stays live on a re-run
        was = (idx['sections'].get(sid) or {}).get('status')
        ent = {'name': short, 'full': full, 'state': st, 'state_name': NAMES[st], 'status': 'live' if was == 'live' else 'off', 'source': SOURCE,
               'schools': len(merged['schools']), 'games': len(merged['games']), 'played': sum(1 for g in merged['games'] if g.get('hs') is not None)}
        print('  %-22s %4d schools %5d games (%d played), %d new' % (sid, ent['schools'], ent['games'], ent['played'], ch['added_games']))
        if not dry:
            L.save(path, merged)
            idx['sections'][sid] = ent
        written.append(sid)
    if not dry:
        for k in old:
            del idx['sections'][k]
            for f in [os.path.join(ROOT, 'data', 'sections', k + '.json')] + [os.path.join(ROOT, 'data', d, '%s.%s.json' % (k, sp)) for d in ('players', 'rosters') for sp in ('fb', 'bb')]:
                if os.path.exists(f):
                    os.remove(f)
            print('  %s: no longer used, removed' % k)
        if old:   # re-split (regions.json): the work folder's player / roster files move to the new sections, so the next steps add to them
            import resplit_state
            resplit_state.split_work(st, old, of, written)
        idx['updated'] = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        json.dump(idx, open(idx_p, 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    return written


def go_live(sids):
    """This state's crawl is done: its sections show in the app (run_states.sh commits index.json right after)."""
    p = os.path.join(ROOT, 'data', 'sections', 'index.json')
    idx = json.load(open(p, encoding='utf-8'))
    for sid in sids:
        idx['sections'][sid]['status'] = 'live'
    json.dump(idx, open(p, 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def state_sections(st, fill=False):
    idx = json.load(open(os.path.join(ROOT, 'data', 'sections', 'index.json'), encoding='utf-8'))['sections']
    return [k for k, v in idx.items() if isinstance(v, dict) and v.get('state') == st and (v.get('source') != SOURCE if fill else v.get('source') == SOURCE)]


STORAGE = 'https://urdkamhsdjhzhrjwzyoq.supabase.co/storage/v1/object/public/sections/'


def sync_storage(st):
    """--fill: AL IL LA MI NC NY OK PA TN (and others texas.yml publishes) live only in Supabase Storage, not git: take this state's section
    list from the bucket's index.json, drop index entries the bucket no longer has (old whole-state / county ids), and fetch each section
    file this checkout lacks. Files already here (git) are never overwritten."""
    import urllib.request
    get = lambda p: urllib.request.urlopen(STORAGE + p, timeout=120).read()
    try:
        remote = {k: v for k, v in json.loads(get('index.json'))['sections'].items() if isinstance(v, dict) and v.get('state') == st and v.get('source') != SOURCE}
    except Exception as e:
        print('%s: Storage index not read (%s); using the local index' % (st, e)); return
    if not remote:
        return
    p = os.path.join(ROOT, 'data', 'sections', 'index.json')
    idx = json.load(open(p, encoding='utf-8'))
    for k, v in list(idx['sections'].items()):
        if isinstance(v, dict) and v.get('state') == st and v.get('source') != SOURCE and k not in remote:
            if not os.path.exists(os.path.join(ROOT, 'data', 'sections', k + '.json')):
                del idx['sections'][k]; print('%s: %s is not in Storage any more, dropped from the index' % (st, k))
    for k, v in remote.items():
        f = os.path.join(ROOT, 'data', 'sections', k + '.json')
        if not os.path.exists(f):
            b = get('data/sections/%s.json' % k)
            open(f + '.tmp', 'wb').write(b); os.replace(f + '.tmp', f)
            print('%s: %s fetched from Storage' % (st, k))
        idx['sections'].setdefault(k, v)
    json.dump(idx, open(p, 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def attach(sids, schools, games):
    """--fill: put the MaxPreps team addresses (schools) and box-score addresses (games) this crawl found into the collaborator's section
    files, matched by MaxPreps id. Nothing else in them changes."""
    gm = {g['id']: g for g in (games.values() if isinstance(games, dict) else games) if g.get('id')}
    schools = {x['id']: x for x in (schools.values() if isinstance(schools, dict) else schools)}
    for sid in sids:
        path = os.path.join(ROOT, 'data', 'sections', sid + '.json')
        d = json.load(open(path, encoding='utf-8'))
        ns = ng = 0
        for sc in d.get('schools', []):
            u = (schools.get(sc.get('id')) or {}).get('urls')
            if u and sc.get('urls') != u:
                sc['urls'] = dict(sc.get('urls') or {}, **u); ns += 1
        for g in d.get('games', []):
            x = gm.get(g.get('id')) or {}
            if x.get('url') and not g.get('url'):
                g['url'] = x['url']; ng += 1
            for k in ('hs', 'as'):
                if g.get(k) is None and x.get(k) is not None:
                    g[k] = x[k]
        json.dump(d, open(path + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        os.replace(path + '.tmp', path)
        print('  %-22s %d of %d schools and %d of %d games matched' % (sid, ns, len(d.get('schools', [])), ng, len(d.get('games', []))))


def adopt_rosters(st, sids):
    """--fill: start the work folder's roster files from the published ones, so rosters.py adds jersey numbers to them and keeps
    every player the Supabase crawl listed."""
    w = os.path.join(WORK, st, 'rosters')
    os.makedirs(w, exist_ok=True)
    for sid in sids:
        for sp in ('fb', 'bb'):
            pub, mine = os.path.join(ROOT, 'data', 'rosters', '%s.%s.json' % (sid, sp)), os.path.join(w, '%s.%s.json' % (sid, sp))
            if os.path.exists(pub) and not os.path.exists(mine):
                shutil.copy(pub, mine)


def stage(st, sids):
    """This state's section files in its own work folder (rosters.py / players.py read every file in --data)."""
    d = os.path.join(WORK, st, 'sections')
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    for sid in sids:
        shutil.copy(os.path.join(ROOT, 'data', 'sections', sid + '.json'), d)
    adopt_published(st, sids)
    return d


def adopt_published(st, sids):
    """Fold the published player files (data/players/) into the work folder's copies before a re-run. Other jobs add games to the
    published files after a crawl (the daily basketball stats update), and a re-run republishes the work copy, so without this a
    backfill would put a state back to the games it had when first crawled (Missouri basketball lost 172 players on Dec 14)."""
    w = os.path.join(WORK, st, 'players')
    for sid in sids:
        for sp in ('fb', 'bb'):
            pub, mine = os.path.join(ROOT, 'data', 'players', '%s.%s.json' % (sid, sp)), os.path.join(w, '%s.%s.json' % (sid, sp))
            if not os.path.exists(pub):
                continue
            if not os.path.exists(mine):
                os.makedirs(w, exist_ok=True)
                shutil.copy(pub, mine)
                continue
            P, M = json.load(open(pub, encoding='utf-8')), json.load(open(mine, encoding='utf-8'))
            added = merge_players(M, P)
            if added:
                json.dump(M, open(mine + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
                os.replace(mine + '.tmp', mine)
                print('%s %s: %d game lines from the published file folded into the work copy' % (sid, sp, added))


def merge_players(M, P):
    """Union of two player files into M: players, each player's game lines, and return lines. Returns how many game lines were added."""
    added = 0
    mp = M.setdefault('players', {})
    for cid, e in (P.get('players') or {}).items():
        if cid not in mp:
            mp[cid] = e
            added += len(e.get('gl') or {})
            continue
        m = mp[cid]
        for k, v in e.items():
            if k != 'gl' and not m.get(k) and v:
                m[k] = v
        gl, t = m.setdefault('gl', {}), m.setdefault('t', {})
        for gid, line in (e.get('gl') or {}).items():
            if gid not in gl:
                gl[gid] = line
                added += 1
                for k, v in (line[2] if len(line) > 2 and isinstance(line[2], dict) else {}).items():
                    t[k] = round(t.get(k, 0) + v, 2)   # season totals follow the game lines, as players.py keeps them
        m['g'] = len(gl)
    for key in ('returns', 'alias'):
        if P.get(key):
            dst = M.setdefault(key, {})
            for cid, v in P[key].items():
                if cid not in dst:
                    dst[cid] = v
                elif isinstance(v, dict) and isinstance(dst[cid], dict) and isinstance(v.get('gl'), dict):
                    dst[cid].setdefault('gl', {}).update({g: x for g, x in v['gl'].items() if g not in dst[cid].get('gl', {})})
    return added


def publish(st, sids, kind):
    """Copy this state's roster / player files from the work folder into data/<kind>/ (rosters without the height and
    weight an older work folder still holds)."""
    from rosters import jersey_info
    src, dst = os.path.join(WORK, st, kind), os.path.join(ROOT, 'data', kind)
    n = 0
    for sid in sids:
        for sp in ('fb', 'bb'):
            f = os.path.join(src, '%s.%s.json' % (sid, sp))
            if not os.path.exists(f):
                continue
            if kind == 'rosters':
                o = json.load(open(f, encoding='utf-8'))
                o['info'] = jersey_info(o.get('info'))
                json.dump(o, open(os.path.join(dst, os.path.basename(f)), 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
            else:
                shutil.copy(f, dst)
            n += 1
    return n


def reread(st, sids, sp):
    """Take out of the box-score done list every game that has a player whose roster gives no jersey or class and the box scores read so far
    gave none either, so the players step reads it again (players.py only adds jersey and class on a re-read, never stats twice)."""
    w = os.path.join(WORK, st)
    dp = os.path.join(w, 'players', sp + '.done.json')
    if not os.path.exists(dp):
        return
    done = json.load(open(dp))
    again = set()
    for sid in sids:
        pf, rf = [os.path.join(w, d, '%s.%s.json' % (sid, sp)) for d in ('players', 'rosters')]
        if not os.path.exists(pf):
            continue
        R = json.load(open(rf)) if os.path.exists(rf) else {}
        rp, ri = R.get('players') or {}, R.get('info') or {}
        for cid, e in json.load(open(pf))['players'].items():
            if not (((ri.get(cid) or [''])[0] or e.get('j')) and ((rp.get(cid) or ['', ''])[1] or e.get('c'))):
                again.update(e.get('gl') or {})
    n0 = len(done['games'])
    done['games'] = [g for g in done['games'] if g not in again]
    json.dump(done, open(dp, 'w'))
    print('%s %s: %d of %d box scores to read again for jersey / class' % (st, sp, n0 - len(done['games']), n0))


def fill(st, a):
    t0 = time.time()
    print('=== %s (%s), filling in' % (FILL_NAMES[st], st))
    sync_storage(st)
    sids = state_sections(st, fill=True)
    if not sids:
        print('%s: no sections' % st); return
    steps = set(a.steps.split(','))   # e.g. --steps players --returns: only re-read the football box scores (returns, O-line pancakes)
    if 'games' in steps:
        schools, games, _, blocked = crawl_games(st, ['fb', 'bb'], a)
        if blocked:
            print('%s: STOPPED (%s)' % (st, blocked)); sys.exit(1)
        attach(sids, schools, games)
    import coaches as CO, rosters as RO, players as PL
    if 'coaches' in steps:
        CO.run(sids, delay=a.delay)
    adopt_rosters(st, sids)
    data = stage(st, sids)
    for sp in (('fb', 'bb') if 'rosters' in steps else ()):
        RO.run(SimpleNamespace(sport=sp, data=data, out=os.path.join(WORK, st, 'rosters'), cache=CACHE, delay=a.delay, workers=a.workers,
                               max_teams=0, max_minutes=a.max_minutes, max_age_days=6, last_season='25-26' if sp == 'bb' else None, crawler=True))
    # football box scores: kick and punt returns, jersey and class (games already in a player's log keep their stats)
    # with no done list players.py starts from nothing and drops the published lines; an empty one makes it build on them
    dp = os.path.join(WORK, st, 'players', 'fb.done.json')
    if not os.path.exists(dp) or a.returns:
        os.makedirs(os.path.dirname(dp), exist_ok=True)
        json.dump({'fmt': PL.FMT, 'games': []}, open(dp, 'w'))
    PL.run(SimpleNamespace(sport='fb', data=data, out=os.path.join(WORK, st, 'players'), delay=a.delay, workers=a.workers,
                           max_games=0, max_minutes=a.max_minutes, crawler=True))
    print('%s: copied %d roster and %d player files into data/ (%.0f min)' % (
        st, publish(st, sids, 'rosters'), publish(st, sids, 'players'), (time.time() - t0) / 60))


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('states', nargs='*', help='two-letter states (default: every missing state, closest to California first)')
    ap.add_argument('--sport', default='both', choices=['fb', 'bb', 'both'])
    ap.add_argument('--steps', default='games,coaches,rosters,players,gamerosters')
    ap.add_argument('--returns', action='store_true', help='players step: read every football box score again for kick and punt returns (only adds those, plus jersey / class)')
    ap.add_argument('--fill', action='store_true', help="the collaborator's Supabase states (FILL_NAMES): keep their games, add addresses, coaches, jerseys and football returns")
    ap.add_argument('--reread', action='store_true', help='players step: read again the box scores of games whose players still lack a jersey or class (only adds those)')
    ap.add_argument('--delay', type=float, default=1.5)
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--max-teams', type=int, default=4000)
    ap.add_argument('--max-age-h', type=float, default=12)
    ap.add_argument('--max-minutes', type=float, default=0, help='per state and step (rosters / players)')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args(argv)
    sports = ['fb', 'bb'] if a.sport == 'both' else [a.sport]
    steps = set(a.steps.split(','))
    for st in [s.upper() for s in a.states] or ORDER:
        if a.fill:
            if st not in FILL_NAMES:
                print('%s: not a Supabase state' % st); continue
            fill(st, a); continue
        if st not in NAMES:
            print('%s: not a state this crawler handles' % st); continue
        t0 = time.time()
        print('=== %s (%s)' % (NAMES[st], st))
        if 'games' in steps:
            schools, games, brackets, blocked = crawl_games(st, sports, a)
            if not schools:
                print('%s: no schools found, skipped' % st); continue
            write_sections(st, schools, games, brackets, blocked, a.dry_run)
            if blocked:
                print('%s: STOPPED (%s); later steps skipped' % (st, blocked)); return 1
        if a.dry_run:
            continue
        sids = state_sections(st)
        if not sids:
            continue
        if 'coaches' in steps:
            import coaches as CO
            CO.run(sids, delay=a.delay)
        data = stage(st, sids)
        for sp in sports:
            if 'rosters' in steps:
                import rosters as RO
                RO.run(SimpleNamespace(sport=sp, data=data, out=os.path.join(WORK, st, 'rosters'), cache=CACHE, delay=a.delay, workers=a.workers,
                                       max_teams=0, max_minutes=a.max_minutes, max_age_days=6, last_season='25-26' if sp == 'bb' else None, crawler=True))
            if 'players' in steps and a.reread:
                reread(st, sids, sp)
            if 'players' in steps and a.returns and sp == 'fb':
                dp = os.path.join(WORK, st, 'players', 'fb.done.json')
                if os.path.exists(dp):
                    dn = json.load(open(dp))
                    print('%s fb: reading all %d box scores again for kick and punt returns' % (st, len(dn['games'])))
                    dn['games'] = []
                    json.dump(dn, open(dp, 'w'))
            if 'players' in steps:
                import players as PL
                PL.run(SimpleNamespace(sport=sp, data=data, out=os.path.join(WORK, st, 'players'), delay=a.delay, workers=a.workers,
                                       max_games=0, max_minutes=a.max_minutes, crawler=True))
            if 'gamerosters' in steps:
                import game_rosters as GRS
                GRS.run(SimpleNamespace(sport=sp, data=data, rosters=os.path.join(WORK, st, 'rosters'), delay=a.delay, workers=a.workers, max_minutes=a.max_minutes))
        print('%s: copied %d roster and %d player files into data/ (%.0f min)' % (
            st, publish(st, sids, 'rosters'), publish(st, sids, 'players'), (time.time() - t0) / 60))
        go_live(sids)
    return 0


def stall_guard(minutes=30, tries=3):
    """A dropped connection once left a crawl sleeping in retries for hours after the internet came back (FL, Dec 16). If nothing is
    printed for `minutes`, restart this same command (every step resumes from its saved work), at most `tries` times."""
    import threading

    class Out:
        def __init__(self, f):
            self.f, self.t = f, time.monotonic()

        def write(self, x):
            self.t = time.monotonic(); return self.f.write(x)

        def __getattr__(self, k):
            return getattr(self.f, k)
    sys.stdout = out = Out(sys.stdout)
    n = int(os.environ.get('CRAWL_RESTARTS', '0'))

    def watch():
        while True:
            time.sleep(min(60, minutes * 30))
            if time.monotonic() - out.t > minutes * 60:
                if n >= tries:
                    out.f.write('STALL GUARD: no progress for %d min and %d restarts used, giving up\n' % (minutes, n)); out.f.flush(); os._exit(3)
                out.f.write('STALL GUARD: no progress for %d min, restarting (%d of %d)\n' % (minutes, n + 1, tries)); out.f.flush()
                os.environ['CRAWL_RESTARTS'] = str(n + 1)
                os.execv(sys.executable, [sys.executable, '-u'] + sys.argv)
    threading.Thread(target=watch, daemon=True).start()


if __name__ == '__main__':
    stall_guard()
    sys.exit(main())
