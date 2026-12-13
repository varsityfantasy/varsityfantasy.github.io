"""Fill roster gaps from each game's Roster tab (owner Dec 12: "lots of info is correct in the box scores").

    python3 tools/sections/game_rosters.py --sport fb --data <section files dir> --rosters <rosters dir> [--delay 1.5] [--workers 3]

A game page's Roster tab ('<game url>&tab=Roster') lists both teams' game-day players with jersey number, class year, positions, height
and weight, also for teams whose own roster page is empty. For every school whose own roster page lists nobody, this reads
the Roster tab of its played games and fills the rosters file (rosters.py format): players the roster page
does not list are added; a blank position, class, jersey, height or weight is filled; anything the team's own roster page gives is kept.
Games already read are listed in <rosters dir>/<sport>.games.done.json, so a re-run only reads new games.
"""
import argparse, json, os, sys, time, random, concurrent.futures

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import maxpreps as M  # noqa: E402

CLS = {9: 'Fr.', 10: 'So.', 11: 'Jr.', 12: 'Sr.'}


def teams_of(html):
    """[{teamId, name, players: [...]}] from a game's Roster tab."""
    out = []

    def walk(o):
        if isinstance(o, dict):
            pl = o.get('players')
            if isinstance(pl, list) and pl and isinstance(pl[0], dict) and 'jersey' in pl[0] and 'teamId' in o:
                out.append(o)
                return
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    for line in M._rsc_lines(html):
        if '"players":[{"jersey"' in line:
            try:
                walk(json.loads(line[line.index(':') + 1:]))
            except ValueError:
                pass
    seen, uniq = set(), []
    for t in out:
        if t['teamId'] not in seen:
            seen.add(t['teamId']); uniq.append(t)
    return uniq


def player_of(p):
    """-> (career id, [name, class, positions], [jersey, height, weight]) or None for 'Player #0' style rows."""
    u = p.get('careerCanonicalUrl') or ''
    cid = u.split('careerid=')[-1] if 'careerid=' in u else ''
    name = ('%s %s' % (p.get('firstName') or '', p.get('lastName') or '')).strip()
    if not cid or not p.get('firstName') or name.lower().startswith('player #'):
        return None
    pos = ','.join(x for x in (p.get('position1'), p.get('position2'), p.get('position3')) if x)
    ht = "%d'%d\"" % (p['heightFeet'], p.get('heightInches') or 0) if p.get('heightFeet') else ''
    return cid, [name, CLS.get(p.get('classYear'), ''), pos], [str(p.get('jersey') or ''), ht, str(p.get('weight') or '')]


def run(a, log=print):
    sport = a.sport
    secs = {}
    for fn in sorted(os.listdir(a.data)):
        if fn.endswith('.json') and fn != 'index.json':
            d = json.load(open(os.path.join(a.data, fn), encoding='utf-8'))
            secs[d.get('section') or fn[:-5]] = d
    store, sec_of = {}, {}
    for sid, d in secs.items():
        p = os.path.join(a.rosters, '%s.%s.json' % (sid, sport))
        store[sid] = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {'section': sid, 'sport': sport, 'players': {}}
        store[sid].setdefault('info', {})
        for sc in d.get('schools', []):
            sec_of[sc['id']] = sid
    # schools that need it: no roster, or roster players missing a position, class or jersey
    have = {}
    for sid, r in store.items():
        for cid, v in r['players'].items():
            inf = r['info'].get(cid) or ['', '', '']
            h = have.setdefault(v[3], [0, 0])
            h[0] += 1
            h[1] += (not v[1]) or (not v[2]) or (not inf[0])
    need = {s for s in sec_of if s not in have}   # only schools whose own roster page lists nobody (owner Dec 12: read only what is missing)
    done_p = os.path.join(a.rosters, sport + '.games.done.json')
    done = set(json.load(open(done_p))) if os.path.exists(done_p) else set()
    games = {}
    for d in secs.values():
        for g in d.get('games', []):
            if g.get('sport') == sport and g.get('hs') is not None and g.get('url') and g['id'] not in done and (g.get('home_id') in need or g.get('away_id') in need):
                games[g['id']] = g
    log('game rosters %s: %d schools need them, %d games to read' % (sport, len(need), len(games)))
    fetcher = M.Fetcher(delay=a.delay, cache=None, max_age_h=0, log=log)
    stat = {'read': 0, 'teams': 0, 'added': 0, 'filled': 0}
    stop, t0 = None, time.time()

    def one(g):
        try:
            u = g['url'] + ('&' if '?' in g['url'] else '?') + 'tab=Roster'
            page = fetcher.get(u)
            time.sleep(a.delay * random.uniform(0.8, 1.2))
            return g, teams_of(page), None
        except M.NotFound:
            return g, [], None
        except M.Blocked as e:
            return g, None, str(e)

    def save():
        for sid, r in store.items():
            if r['players']:
                p = os.path.join(a.rosters, '%s.%s.json' % (sid, sport))
                json.dump(r, open(p + '.tmp', 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
                os.replace(p + '.tmp', p)
        json.dump(sorted(done), open(done_p + '.tmp', 'w'))
        os.replace(done_p + '.tmp', done_p)

    os.makedirs(a.rosters, exist_ok=True)
    todo = list(games.values())
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=max(1, a.workers))
    for start in range(0, len(todo), 30):
        if a.max_minutes and time.time() - t0 > a.max_minutes * 60:
            stop = 'time limit'; break
        for g, teams, err in pool.map(one, todo[start:start + 30]):
            if err:
                stop = 'STOPPED: ' + err; break
            stat['read'] += 1
            for t in teams:
                sid_school = 'mp:' + str(t.get('teamId'))
                sid = sec_of.get(sid_school)
                if not sid or sid_school not in need:
                    continue
                stat['teams'] += 1
                R, I = store[sid]['players'], store[sid]['info']
                for p in t['players']:
                    x = player_of(p)
                    if not x:
                        continue
                    cid, base, inf = x
                    if cid not in R:
                        R[cid] = base + [sid_school]; stat['added'] += 1
                    else:
                        v = R[cid]
                        for i in (1, 2):
                            if not v[i] and base[i]:
                                v[i] = base[i]; stat['filled'] += 1
                    old = I.get(cid) or ['', '', '']
                    new = [old[i] or inf[i] for i in range(3)]
                    if new != old:
                        I[cid] = new; stat['filled'] += old != ['', '', '']
            done.add(g['id'])
        if stop:
            break
        if (start // 30) % 5 == 4:
            save(); log('  %d/%d games, %d players added, %d blanks filled' % (stat['read'], len(todo), stat['added'], stat['filled']))
    pool.shutdown(wait=True)
    save()
    log('game rosters done: %s. games read %d, team lists used %d, players added %d, blanks filled %d' % (
        stop or 'all games read', stat['read'], stat['teams'], stat['added'], stat['filled']))
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sport', required=True, choices=['fb', 'bb'])
    ap.add_argument('--data', required=True)
    ap.add_argument('--rosters', required=True)
    ap.add_argument('--delay', type=float, default=1.5)
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--max-minutes', type=float, default=0)
    return run(ap.parse_args())


if __name__ == '__main__':
    sys.exit(main())
