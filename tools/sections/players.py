"""Player stats for every section from MaxPreps game box scores. Run on a GitHub Actions runner or any machine that can reach maxpreps.com.

    python3 tools/sections/players.py --sport fb [--cache .mpcache] [--delay 1.0] [--max-games N] [--max-minutes M] [--data data/sections] [--out data/players]

Reads the games the collector saved in data/sections/*.json (played games with a box-score url), fetches each box score once, adds the
players' lines up per player and writes data/players/<section>.<sport>.json plus data/players/<sport>.done.json (the games already counted),
so a later run only fetches new games and a run cut short by --max-minutes loses nothing. The page format and the football stat mapping
are the same ones tools/fb_boxscores/collect.js has used for San Diego since Nov 5 (the box page's embedded 'teams' / 'statsByTeamId' JSON).
Basketball column names are matched by name (BB_COLS); columns that match nothing are listed at the end of the run so the map can be fixed.
A player's section is the section of the school the box score lists them for (found by matching the team name against the game's two teams),
so players from a game against another section land in their own section. Positions are guessed from the stats (football: QB, RB, WR, DEF, K;
basketball: none) until rosters are collected. Totals are never double counted: a game is in the done list only after its lines were added."""
import argparse, collections, json, os, re, sys, time, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import maxpreps as M  # noqa: E402

BASE = 'https://www.maxpreps.com'
FMT = 2
FB_KEYS = ['passYd', 'passTD', 'int', 'rushYd', 'rushTD', 'rec', 'recYd', 'recTD', 'fumLost', 'tkl', 'sack', 'dInt', 'ff', 'fr', 'dTD', 'retTD',
           'xpm', 'xpMiss', 'fgm', 'fgMiss', 'puntYd', 'in20', 'punts', 'tfl', 'pbu', 'rushAtt']   # rushAtt last: API rows are read by position
BB_KEYS = ['pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'tpm']
KEYS = {'fb': FB_KEYS, 'bb': BB_KEYS}
FB_PTS = {'passYd': .04, 'passTD': 4, 'int': -2, 'rushYd': .1, 'rushTD': 6, 'rec': 1, 'recYd': .1, 'recTD': 6, 'fumLost': -2, 'tkl': 1.25, 'sack': 3, 'dInt': 5.5,
          'ff': 4, 'fr': 3, 'dTD': 6, 'retTD': 6, 'xpm': 1, 'xpMiss': -1, 'fgm': 3, 'fgMiss': -1, 'puntYd': 0, 'in20': 1, 'punts': 0, 'tfl': 2, 'pbu': 2}
BB_PTS = {'pts': 1, 'reb': 1.2, 'ast': 1.5, 'stl': 2, 'blk': 2, 'tov': -2, 'tpm': 0}
# basketball: normalised column name (lower case letters and digits) -> app key. The first matching column of a player wins.
BB_COLS = {'points': 'pts', 'pts': 'pts', 'totalpoints': 'pts', 'rebounds': 'reb', 'totalrebounds': 'reb', 'reb': 'reb', 'totreb': 'reb',
           'assists': 'ast', 'ast': 'ast', 'steals': 'stl', 'stl': 'stl', 'blocks': 'blk', 'blockedshots': 'blk', 'blk': 'blk', 'blocksnum': 'blk',
           'turnovers': 'tov', 'tov': 'tov', 'to': 'tov', 'threepointersmade': 'tpm', 'threepointfieldgoalsmade': 'tpm', '3ptmade': 'tpm',
           '3pm': 'tpm', 'threepointsmade': 'tpm', 'threepointfgm': 'tpm', 'fg3m': 'tpm', 'threepointersnum': 'tpm'}


# ---------------------------------------------------------------- parsing (offline-testable)
def rsc_text(html):
    out = []
    for m in re.finditer(r'self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)', html):
        try:
            out.append(json.loads('"' + m.group(1) + '"'))
        except ValueError:
            pass
    return ''.join(out)


def stats_obj(text):
    """The box score's stats object ({teams, statsByTeamId}) or None when the page has no stats."""
    k = text.find('{"teams":[')
    if k < 0:
        return None
    ls = text.rfind('\n', 0, k) + 1
    le = text.find('\n', k)
    line = text[ls:le if le >= 0 else len(text)]
    try:
        return json.loads(line[line.index(':') + 1:])[3]
    except (ValueError, IndexError):
        return None


def _num(x):
    try:
        v = float(x)
        return 0.0 if v != v else v
    except (TypeError, ValueError):
        return 0.0


def _rows(sg):
    st = sg.get('stats')
    if not st:
        return
    names = [c['name'] for c in st['columns']]
    ni = names.index('Name') if 'Name' in names else -1
    if ni < 0:
        return
    for r in st.get('rows') or []:
        nc = r['columns'][ni]
        m = re.search(r'athletes/([^/]+)/\?careerid=(\w+)', nc.get('href') or '')
        if m:
            yield m.group(2), full_name(nc.get('value') or '', m.group(1)), names, r['columns']


def full_name(shown, slug):
    """Box scores print 'J. Robertson'; the athlete link's slug carries the whole name ('john-robertson'). When the slug ends with the
    printed last name, use its first name: 'John Robertson' (the last name keeps the box score's own spelling and capitals)."""
    m = re.match(r'^([A-Za-z])\.\s+(.+)$', shown.strip())
    if not m or not slug:
        return shown
    last = m.group(2)
    nl = re.sub(r'[^a-z0-9]', '', last.lower())
    parts = [x for x in slug.lower().split('-') if x]
    for i in range(1, len(parts)):
        if ''.join(parts[i:]) == nl and parts[0][:1] == m.group(1).lower():
            first = ' '.join(w.capitalize() for w in parts[:i])
            return first + ' ' + last
    return shown


def _jc(p, N, C):
    """Jersey number (Jersey column) and class year (the '(Jr)' caption under the name) from a box-score row, kept on the player."""
    if 'Jersey' in N and str(C[N.index('Jersey')].get('value') or '').strip().isdigit():
        p['j'] = str(C[N.index('Jersey')]['value']).strip()
    cap = re.sub(r'[^A-Za-z]', '', str(C[N.index('Name')].get('caption') or '')) if 'Name' in N else ''
    if cap[:2].lower() in ('fr', 'so', 'jr', 'sr'):
        p['c'] = cap[:2].capitalize() + '.'


def football_lines(o):
    """-> [(team label, {careerid: {'n': name, 'k': {key: value}}})] from one box score."""
    out = []
    for tm in o.get('teams') or []:
        S = (o.get('statsByTeamId') or {}).get(tm['id'])
        P = {}
        if S:
            for grp in S.get('groups') or []:
                for sg in grp.get('subgroups') or []:
                    for cid, name, N, C in _rows(sg):
                        p = P.setdefault(cid, {'n': name, 'k': {}})
                        _jc(p, N, C)
                        k = p['k']
                        v = lambda n: _num(C[N.index(n)]['value']) if n in N else 0.0
                        add = lambda key, x: k.__setitem__(key, k.get(key, 0) + x) if x else None
                        g = sg.get('name')
                        if g == 'Passing': add('passYd', v('PassingYards')); add('passTD', v('PassingTD')); add('int', v('PassingInt'))
                        elif g == 'Rushing': add('rushYd', v('RushingYards')); add('rushTD', v('RushingTDNum')); add('rushAtt', v('RushingNum'))
                        elif g == 'Receiving': add('rec', v('ReceivingNum')); add('recYd', v('ReceivingYards')); add('recTD', v('ReceivingTDNum'))
                        elif g == 'Offensive Fumbles and Pancake Blocks': add('fumLost', v('OffensiveFumblesLost'))
                        elif g == 'Tackles': add('tkl', v('TotalTackles')); add('tfl', v('TacklesForLoss'))
                        elif g == 'Sacks': add('sack', v('Sacks'))
                        elif g == 'Defensive Statistics': add('dInt', v('INTs')); add('ff', v('CausedFumbles')); add('fr', v('FumbleRecoveries')); add('pbu', v('PassesDefensed'))
                        elif g == 'Touchdowns': add('dTD', v('FumbleReturnedTDNum') + v('IntReturnedTDNum')); add('retTD', v('PuntReturnedTDNum') + v('KickoffReturnedTDNum'))
                        elif g == 'PATs and Field Goals':
                            pm, fm = v('PATKickingMade'), v('FGMade')
                            add('xpm', pm); add('xpMiss', v('PATKickingAtt') - pm); add('fgm', fm); add('fgMiss', v('FGAttempted') - fm)
                        elif g == 'Punts': add('puntYd', v('PuntYards')); add('in20', v('PuntInside20')); add('punts', v('PuntNum'))
        out.append((tm.get('label') or '', {c: p for c, p in P.items() if p['k']}))
    return out


RET_COLS = ('KickoffReturnNum', 'KickoffReturnYards', 'KickoffReturnLong', 'PuntReturnNum', 'PuntReturnYards', 'PuntReturnLong')


def football_returns(o):
    """-> [(team label, {careerid: {'n': name, 'r': [kick returns, yards, long, punt returns, yards, long]}})] from one box score.
    Kept apart from the stats (owner Dec 13: collected for the Varsity Bowl, not part of fantasy points or overalls yet)."""
    out = []
    for tm in o.get('teams') or []:
        S = (o.get('statsByTeamId') or {}).get(tm['id'])
        P = {}
        for grp in (S or {}).get('groups') or []:
            for sg in grp.get('subgroups') or []:
                if sg.get('name') != 'Kickoff and Punt Returns':
                    continue
                for cid, name, N, C in _rows(sg):
                    r = [_num(C[N.index(n)]['value']) if n in N else 0.0 for n in RET_COLS]
                    if any(r):
                        P[cid] = {'n': name, 'r': r}
        out.append((tm.get('label') or '', P))
    return out


def basketball_lines(o, unknown=None):
    out = []
    for tm in o.get('teams') or []:
        S = (o.get('statsByTeamId') or {}).get(tm['id'])
        P = {}
        if S:
            for grp in S.get('groups') or []:
                for sg in grp.get('subgroups') or []:
                    for cid, name, N, C in _rows(sg):
                        p = P.setdefault(cid, {'n': name, 'k': {}})
                        _jc(p, N, C)
                        for i, cn in enumerate(N):
                            if cn == 'Name':
                                continue
                            key = BB_COLS.get(re.sub(r'[^a-z0-9]', '', cn.lower()))
                            if key is None:
                                if unknown is not None and not re.search(r'name|jersey|number|^gp$|games', cn, re.I):
                                    unknown[(sg.get('name'), cn)] = unknown.get((sg.get('name'), cn), 0) + 1
                            elif key not in p['k']:
                                p['k'][key] = _num(C[i]['value'])
        out.append((tm.get('label') or '', {c: p for c, p in P.items() if any(p['k'].values())}))
    return out


def team_school(label, game):
    """Which of the game's two teams a box-score team label is: 'home' / 'away' / None."""
    lb = M.norm(re.sub(r'\s*\([^)]*\)\s*$', '', label))
    for side in ('home', 'away'):
        if lb and lb == M.norm(game[side]):
            return side
    for side in ('home', 'away'):
        n = M.norm(game[side])
        if lb and n and (lb.startswith(n) or n.startswith(lb)):
            return side
    return None


def guess_pos(t):
    """Football position from season totals."""
    g = lambda k: t.get(k, 0)
    if g('passYd') >= 50 or g('passTD'):
        return 'QB'
    if g('xpm') + g('fgm') + g('xpMiss') + g('fgMiss') + g('punts') >= 2 and g('tkl') < 5 and g('rushYd') + g('recYd') < 30:
        return 'K'
    off = g('rushYd') + g('recYd') + 10 * (g('rushTD') + g('recTD'))
    if off > 20 and off >= 3 * (g('tkl') + 3 * g('sack')):
        return 'RB' if g('rushYd') >= g('recYd') else 'WR'
    if g('tkl') or g('sack') or g('dInt') or g('tfl') or g('pbu'):
        return 'DEF'
    return 'RB' if g('rushYd') >= g('recYd') and g('rushYd') else ('WR' if g('recYd') else None)


def fantasy(t, sport):
    if sport == 'bb':
        return round(sum(t.get(k, 0) * w for k, w in BB_PTS.items()), 1)
    s = sum(t.get(k, 0) * w for k, w in FB_PTS.items())
    n = t.get('punts', 0)
    if not n:
        s += t.get('puntYd', 0) * .05
    return round(s, 1)   # punt tiers are per game in the app; the API uses the season total only for ranking


# ---------------------------------------------------------------- the crawl
RETRY_DAYS = 14
OVER_DAYS = 14   # owner Jan 1: two weeks after a team's last game of the season, stop reading its games; nothing new shows up
LATE_DAYS, LATE_RATE, LATE_LEAST, LATE_MAX = 30, 0.7, 4, 2000   # the re-run (owner Dec 26), see late_rereads()
def late_rereads(games, done, store, today=None):
    """The re-run (owner Dec 26: many schools post late, so re-check schools that have not posted yet but normally do). Game ids in the
    done list, 15 to LATE_DAYS days old, where one of the two schools has no player lines although it usually posts: it has lines for at
    least LATE_RATE of the LATE_LEAST or more games of its that were read. Before LATE_DAYS such a game is read again every night; lines
    already logged are never counted twice. At most LATE_MAX a run, oldest first."""
    today = today or datetime.date.today()
    logged = collections.defaultdict(set)   # school id -> games it has player lines for
    for pl in store.values():
        for e in pl.values():
            logged[e.get('i')].update(e.get('gl') or {})
    read = collections.Counter()
    for gid in done:
        g = games.get(gid)
        if g:
            for k in (g.get('home_id'), g.get('away_id')):
                read[k] += 1
    def usual(k):
        return k and read[k] >= LATE_LEAST and len(logged[k] & done) >= LATE_RATE * read[k]
    first = (today - datetime.timedelta(days=LATE_DAYS)).isoformat()
    out = [gid for gid in sorted(done, key=lambda i: (games[i].get('date') or '') if i in games else '')
           if gid in games and first <= (games[gid].get('date') or '') and not recent(games[gid])
           and any(usual(k) and gid not in logged[k] for k in (games[gid].get('home_id'), games[gid].get('away_id')))]
    return out[:LATE_MAX]


def recent(g):
    try:
        return (datetime.date.today() - datetime.date.fromisoformat(g.get('date') or '')).days <= RETRY_DAYS
    except ValueError:
        return False


def box_url(g):
    u = g.get('url') or ''
    if not u:
        return None
    if u.startswith('/'):
        u = BASE + u
    if not u.startswith(BASE + '/'):
        return None
    return u + ('&' if '?' in u else '?') + 'tab=Stats'


def load_sections(data_dir, crawler=False):
    """Section files in data_dir. States crawled by crawl_state.py (source 'varsity-crawler') are read only when it runs this (crawler=True)."""
    secs = {}
    for fn in sorted(os.listdir(data_dir)):
        if fn.endswith('.json') and fn != 'index.json':
            d = json.load(open(os.path.join(data_dir, fn), encoding='utf-8'))
            if d.get('source') == 'varsity-crawler' and not crawler:
                continue
            secs[d.get('section') or fn[:-5]] = d
    return secs


def run(a, log=print, fetcher=None):
    sport = a.sport
    secs = load_sections(a.data, getattr(a, 'crawler', False))
    if not secs:
        log('no section data in %s; run the schools-and-games collector first' % a.data)
        return 2
    sec_of, games = {}, {}
    for sid, d in secs.items():
        for sc in d.get('schools', []):
            sec_of[sc['id']] = sid
        for g in d.get('games', []):
            if g.get('sport') == sport and g.get('hs') is not None and g.get('as') is not None and g['id'] not in games:
                games[g['id']] = g
    os.makedirs(a.out, exist_ok=True)
    done_path = os.path.join(a.out, sport + '.done.json')
    # format 2 (v490) keeps every game's own line per player ('gl'), which weekly features need (Player of the Week, trends, game logs).
    # Files from format 1 hold season totals only, so they and their done list are dropped and every box score is read again, once.
    dj = json.load(open(done_path)) if os.path.exists(done_path) else None
    fresh = not (isinstance(dj, dict) and dj.get('fmt') == FMT)
    done = set() if fresh else set(dj.get('games') or [])
    # games read today that are waiting for a team to post (recent, or the re-run) are not read again until tomorrow: the cloud job calls
    # this in 20-minute rounds, and from Dec 31 every round re-read the same ~3,000 such games and never reached the rest
    today_s = datetime.date.today().isoformat()
    tried = {} if fresh else {k: v for k, v in (dj.get('tried') or {}).items() if v >= (datetime.date.today() - datetime.timedelta(days=LATE_DAYS)).isoformat()}
    store, rets = {}, {}   # section -> {pid: player}; section -> {pid: kick and punt returns} (football)
    for sid in secs:
        p = os.path.join(a.out, '%s.%s.json' % (sid, sport))
        old = json.load(open(p, encoding='utf-8')) if os.path.exists(p) and not fresh else {}
        store[sid] = old.get('players', {}) if old.get('fmt') == FMT else {}
        rets[sid] = old.get('returns', {}) if old.get('fmt') == FMT else {}
    if fresh and dj is not None:
        log('%s: older totals-only files found; reading every box score again to keep each game\'s line' % sport)
    # games already in a published player file (crawl_state.py read them on the owner's computer, with its own done list) count as read,
    # so the first all-states run does not fetch them again. Recent ones are read again anyway: a team may not have posted yet.
    logged = {gid for pl in store.values() for e in pl.values() for gid in (e.get('gl') or {})}
    seeded = [gid for gid, g in games.items() if gid not in done and gid in logged and not recent(g)]
    if seeded:
        done.update(seeded)
        log('%s: %d games already in the published player files count as read' % (sport, len(seeded)))
    # owner Jan 1: football is read only for games with no box score read yet (no re-reads), and no team's games once its season is over
    again = [] if sport == 'fb' else [gid for gid in late_rereads(games, done, store) if tried.get(gid) != today_s]
    if again:
        done.difference_update(again)
        log('%s: re-run: %d games read again, a school that normally posts had no stats for them yet' % (sport, len(again)))
    # games of schools that have posted box scores before come first, and only they count for the format check below: since the Country
    # run reads every state (Dec 26) the oldest games were from schools that never post, so every run stopped at its first 40 games
    posted = {e.get('i') for pl in store.values() for e in pl.values()}
    poster = (lambda g: g.get('home_id') in posted or g.get('away_id') in posted) if posted else (lambda g: True)   # a first run: every page counts
    # the format check counts only recent games of such schools: an old game a school never posted says nothing about MaxPreps' page format
    # (football, Jan 1: the 9,300 games left are mostly ones nobody posted, and every run stopped on them)
    fresh_from = (datetime.date.today() - datetime.timedelta(days=2 * RETRY_DAYS)).isoformat()
    probe = (lambda g: poster(g) and (g.get('date') or '') >= fresh_from) if posted else (lambda g: True)
    last = {}   # school -> date of its last game this season in this sport, played or still to come
    for d in secs.values():
        for x in d.get('games', []):
            if x.get('sport') == sport:
                for k in (x.get('home_id'), x.get('away_id')):
                    if k and (x.get('date') or '') > last.get(k, ''):
                        last[k] = x.get('date') or ''
    over_by = (datetime.date.today() - datetime.timedelta(days=OVER_DAYS)).isoformat()
    over = lambda g: all(last.get(k, '') < over_by for k in (g.get('home_id'), g.get('away_id')))   # both teams' seasons ended 2+ weeks ago
    n_over = sum(1 for g in games.values() if g['id'] not in done and box_url(g) and over(g))
    if n_over:
        log('%s: %d games skipped: both teams played their last game more than %d days ago' % (sport, n_over, OVER_DAYS))
    todo = sorted((g for g in games.values() if g['id'] not in done and box_url(g) and tried.get(g['id']) != today_s and not over(g)),
                  key=lambda g: (not poster(g), g.get('date') or '', g['id']))
    if len(todo) < sum(1 for g in games.values() if g['id'] not in done and box_url(g)):
        log('%s: %d games already read today and still waiting for a team to post are left for tomorrow' % (
            sport, sum(1 for g in games.values() if g['id'] not in done and box_url(g)) - len(todo)))
    log('%s: %d played games, %d already counted, %d to fetch (%d have no box-score link)' % (sport, len(games), len(done), len(todo),
        sum(1 for g in games.values() if g['id'] not in done and not box_url(g))))
    if a.max_games:
        todo = todo[:a.max_games]
    fetcher = fetcher or M.Fetcher(delay=a.delay, cache=None, max_age_h=0, log=log)
    unknown, stat = {}, {'fetched': 0, 'nostats': 0, 'unmatched_team': 0, 'notfound': 0, 'probe': 0, 'probe_nostats': 0}
    stop, t0 = None, time.time()

    def save():
        now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        for sid, pl in store.items():
            if pl or rets.get(sid):
                tmp = os.path.join(a.out, '%s.%s.json.tmp' % (sid, sport))
                body = {'section': sid, 'sport': sport, 'fmt': FMT, 'synced': now, 'players': pl}
                if rets.get(sid):
                    body['returns'] = rets[sid]   # kick and punt returns per game: not read by the API or overalls
                json.dump(body, open(tmp, 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
                os.replace(tmp, os.path.join(a.out, '%s.%s.json' % (sid, sport)))
        json.dump({'fmt': FMT, 'games': sorted(done), 'tried': {k: v for k, v in sorted(tried.items()) if k not in done}}, open(done_path + '.tmp', 'w'), separators=(',', ':'))
        os.replace(done_path + '.tmp', done_path)

    import concurrent.futures, random

    def fetch_one(g):
        """-> ('ok', stats object or None) | ('notfound',) | ('blocked', message). Each worker paces itself, so W workers make about W requests per (delay + page time)."""
        url = box_url(g)
        try:
            if getattr(fetcher, 'get', None):
                html = fetcher.get(url)
            else:
                html = fetcher._open(url)
            time.sleep(a.delay * random.uniform(0.8, 1.2) if a.delay else 0)
            return ('ok', stats_obj(rsc_text(html)))
        except M.NotFound:
            return ('notfound',)
        except M.Blocked as e:
            return ('blocked', str(e))

    if not fetcher.allowed(box_url(todo[0]) if todo else BASE + '/'):
        stop = 'robots.txt disallows box score pages'
        todo = []
    workers = max(1, a.workers)
    batch_n = workers * 6
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=workers)
    done_n = 0
    for start in range(0, len(todo), batch_n):
        if stop:
            break
        if a.max_minutes and time.time() - t0 > a.max_minutes * 60:
            stop = 'time limit (%s min)' % a.max_minutes
            break
        batch = todo[start:start + batch_n]
        for g, res in zip(batch, pool.map(fetch_one, batch)):
            if res[0] == 'notfound':
                stat['notfound'] += 1
                done.add(g['id'])
                continue
            if res[0] == 'blocked':
                stop = 'STOPPED: %s' % res[1]
                break
            o = res[1]
            stat['fetched'] += 1
            tried[g['id']] = today_s
            stat['probe'] += probe(g)
            if not o:
                stat['nostats'] += 1
                stat['probe_nostats'] += probe(g)
                if not recent(g) or sport == 'fb':   # owner Nov 29: coaches post stats days later, so a recent game with none is read again next run (basketball; owner Jan 1: football is read once)
                    done.add(g['id'])
                if stat['probe'] >= 40 and stat['probe_nostats'] == stat['probe']:
                    stop = 'STOPPED: the first %d recent box scores of schools that post them had no stats object (wrong page address or MaxPreps changed); last page: %s' % (stat['probe'], box_url(g))
                    break
                continue
            empty = False
            for label, P in (football_lines(o) if sport == 'fb' else basketball_lines(o, unknown)):
                if not P:
                    empty = True
                side = team_school(label, g)
                sc_id = g.get(side + '_id') if side else None
                sid = sec_of.get(sc_id)
                if not sid:
                    stat['unmatched_team'] += 1
                    continue
                school, opp = g[side], g['away' if side == 'home' else 'home']
                for cid, p in P.items():
                    e = store[sid].setdefault(cid, {'n': p['n'], 's': school, 'i': sc_id, 'g': 0, 't': {}, 'gl': {}})
                    e.update({k: p[k] for k in ('j', 'c') if p.get(k)})   # jersey and class from the box score (a re-read only adds these)
                    if g['id'] in e['gl']:
                        gk = e['gl'][g['id']][2]
                        if isinstance(gk, dict) and p['k'].get('rushAtt') and 'rushAtt' not in gk:   # a re-read adds carries (collected from Dec 18) once, never twice
                            gk['rushAtt'] = round(p['k']['rushAtt'], 2)
                            e['t']['rushAtt'] = round(e['t'].get('rushAtt', 0) + p['k']['rushAtt'], 2)
                        continue   # this game is already in his log (a re-read, or a run that died between saving players and the done list)
                    # owner Jan 2: a player's name is saved once, the first time; later box scores only add stats
                    e['g'] += 1
                    e['gl'][g['id']] = [g.get('date') or '', opp, {k: round(v, 2) for k, v in p['k'].items() if v}]
                    for k, v in p['k'].items():
                        e['t'][k] = round(e['t'].get(k, 0) + v, 2)
            if sport == 'fb':
                for label, R in football_returns(o):
                    side = team_school(label, g)
                    sid = sec_of.get(g.get(side + '_id')) if side else None
                    if not sid:
                        continue
                    opp = g['away' if side == 'home' else 'home']
                    for cid, x in R.items():
                        e = rets[sid].setdefault(cid, {'n': x['n'], 's': g[side], 'i': g[side + '_id'], 'gl': {}})
                        e['gl'][g['id']] = [g.get('date') or '', opp, x['r']]   # keyed by game: a re-read replaces, never doubles
            if not (empty and recent(g)) or sport == 'fb':   # one team has not posted yet: read again (players already logged for this game are skipped)
                done.add(g['id'])
        if stat['fetched'] // 200 != done_n // 200:
            save()
            log('  %d/%d box scores, %d players so far' % (start + len(batch), len(todo), sum(len(v) for v in store.values())))
        done_n = stat['fetched']
    pool.shutdown(wait=True)
    if (stop or '').startswith('STOPPED') and stat['probe'] and stat['probe_nostats'] == stat['probe']:
        for g in todo[:stat['fetched']]:
            done.discard(g['id']); tried.pop(g['id'], None)
    save()
    log('done: %s. fetched %d, no stats on page %d, team not matched %d, not found %d' % (stop or 'all requested games read', stat['fetched'], stat['nostats'], stat['unmatched_team'], stat['notfound']))
    for sid, pl in sorted(store.items()):
        if pl:
            log('  %-14s %6d players' % (sid, len(pl)))
    if unknown:
        log('basketball columns that matched nothing (add to BB_COLS if they are stats): ' + '; '.join('%s/%s x%d' % (k[0], k[1], n) for k, n in sorted(unknown.items(), key=lambda x: -x[1])[:25]))
    return 1 if (stop or '').startswith('STOPPED') and stat['nostats'] == stat['fetched'] else 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sport', required=True, choices=['fb', 'bb'])
    ap.add_argument('--data', default=os.path.join(os.path.dirname(os.path.dirname(HERE)), 'data', 'sections'))
    ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.dirname(HERE)), 'data', 'players'))
    ap.add_argument('--delay', type=float, default=1.0)
    ap.add_argument('--workers', type=int, default=4, help='parallel requests (each pauses --delay after its own request)')
    ap.add_argument('--max-games', type=int, default=0)
    ap.add_argument('--max-minutes', type=float, default=0)
    ap.add_argument('--all-states', dest='crawler', action='store_true',
                    help="every state, crawl_state.py's own included (the nightly Country run; owner Dec 26: one run for the whole country)")
    a = ap.parse_args()
    return run(a)


if __name__ == '__main__':
    sys.exit(main())
