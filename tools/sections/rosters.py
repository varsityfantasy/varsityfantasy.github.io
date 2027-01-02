"""Team rosters for every section: each player's real position(s) and class year, read from the team's roster page.

    python3 tools/sections/rosters.py --sport fb [--cache .mpcache] [--delay 0.5] [--workers 4] [--max-teams N] [--max-minutes M] [--max-age-days 6]

Box scores carry no positions, so until now a section's positions were guessed from the stats (no tight ends, no real DL / LB / DB, no grades).
San Diego has always taken them from the roster page (tools/fb_boxscores/collect.js, step 3: every table row that links a careerid is
[number, name, class, positions]); this is the same read for every team the collector knows, so every section gets the same positions.
Team addresses come from the school record ('urls', saved by the collector since v493) or, for data collected before that, from the
collector's page cache (--cache: every cached schedule page lists the teams on it with their address).
Writes data/rosters/<section>.<sport>.json  {players: {career id: [name, class, positions, school id]}, info: {career id: [jersey]}}
(height and weight are never kept: the players are minors and these files are public, owner Dec 26)
and    data/rosters/<sport>.done.json       {school id: date read}  (a team is read again after --max-age-days).
Owner Jan 2: basketball rosters come from this season only; --last-season is off by default. Until Jan 2 (v494) a team whose 2026-27 roster page is empty or missing was read from last season's roster (--last-season 25-26,
'<team>/basketball/25-26/roster/') the way San Diego's basketball app does: seniors removed, everyone else one class up. Those players
carry a 5th field 'ly'. The current roster replaces them as soon as the team posts it (a team read from last season is read again next run).
build_api.py merges it into players.json / weekly.json (position, defensive group, grade, full name)."""
import argparse, datetime, glob, html.parser, json, os, re, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import maxpreps as M  # noqa: E402

SPORT_WORD = {'fb': 'football', 'bb': 'basketball'}
GR = {'fr': 1, 'so': 2, 'jr': 3, 'sr': 4}
CLASS_RE = re.compile(r'^(fr|so|jr|sr)(\.|eshman|phomore|unior|enior)?$', re.I)
POS_RE = re.compile(r'^[A-Za-z]{1,4}$')


class _Rows(html.parser.HTMLParser):
    """Every <tr> as (cells' text, career id of the first athlete link in it)."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows, self.cells, self.cur, self.cid, self.link_cell = [], None, None, None, None

    def handle_starttag(self, tag, attrs):
        if tag == 'tr':
            self.cells, self.cid, self.link_cell = [], None, None
        elif tag in ('td', 'th') and self.cells is not None:
            self.cur = []
        elif tag == 'a' and self.cells is not None and self.cid is None:
            m = re.search(r'careerid=([\w-]+)', dict(attrs).get('href') or '')
            if m:
                self.cid, self.link_cell = m.group(1), len(self.cells)

    def handle_endtag(self, tag):
        if tag in ('td', 'th') and self.cur is not None:
            self.cells.append(re.sub(r'\s+', ' ', ''.join(self.cur)).strip())
            self.cur = None
        elif tag == 'tr' and self.cells is not None:
            if self.cid:
                self.rows.append((self.cells, self.cid, self.link_cell))
            self.cells = None

    def handle_data(self, data):
        if self.cur is not None:
            self.cur.append(data)


def clean_pos(s):
    """'QB, FS' / 'WR/CB' -> 'QB,FS' (upper case, only position-looking words)."""
    return ','.join(p.upper() for p in re.split(r'[,/\s]+', s or '') if POS_RE.match(p))


def jersey_info(info):
    """The only roster extra that may be saved: {career id: [jersey]}. Older files and work folders hold [jersey, height, weight]; those
    are cut here (owner Dec 26: no height or weight of a student in any public file). Every script that saves a roster file uses this."""
    return {cid: [v[0]] for cid, v in (info or {}).items() if v and v[0]}


def parse_roster(page, info=None):
    """-> {career id: [name, class ('Fr.' 'So.' 'Jr.' 'Sr.' or ''), positions 'QB,FS']} from a roster page.
    info (a dict) also gets {career id: [jersey number]} for the rows that list one."""
    pr = _Rows()
    pr.feed(page)
    out = {}
    for cells, cid, li in pr.rows:
        if li is None or li >= len(cells) or not cells[li]:
            continue
        name = re.sub(r'\s*Claimed profile\s*$', '', cells[li], flags=re.I).strip()  # MaxPreps badge text, not part of the name
        rest = cells[li + 1:]
        ci = next((i for i, c in enumerate(rest) if CLASS_RE.match(c)), None)
        cls = ''
        if ci is not None:
            cls = rest[ci][:2].capitalize() + '.'
            pos = clean_pos(rest[ci + 1]) if ci + 1 < len(rest) else ''
        else:
            pos = clean_pos(rest[1]) if len(rest) > 1 else ''
        out[cid] = [name, cls, pos]
        if info is not None:
            num = cells[li - 1] if li > 0 and re.fullmatch(r'\d{1,3}', cells[li - 1] or '') else ''
            if num:
                info[cid] = [num]
    return out


def bump(cls):
    """last season's class -> this season's ('Fr.' -> 'So.' ...), None for a senior (graduated)."""
    g = GR.get((cls or '')[:2].lower(), 0)
    if g == 4:
        return None
    return {1: 'So.', 2: 'Jr.', 3: 'Sr.'}.get(g, '')


BB5 = ('PG', 'SG', 'SF', 'PF', 'C')
BB_ONE = {'PG': 'PG', 'SG': 'SG', 'SF': 'SF', 'PF': 'PF', 'C': 'C', 'G': 'G', 'F': 'F', 'W': 'W', 'POG': 'PG', 'CG': 'SG', 'GF': 'SF', 'FC': 'PF', 'WF': 'SF', 'WING': 'W'}


def bb_guess(t, gp):
    """owner Dec 6: basketball position from the dominant per-game profile (only when the roster lists none): playmaking vs size."""
    g = lambda x: (t.get(x, 0) or 0) / max(gp, 1)
    guard, big = g('ast') + .5 * g('stl') + .5 * g('tpm'), .5 * g('reb') + 1.5 * g('blk')
    if big > 1.6 * guard and big > 0:
        return 'C' if g('reb') >= 8 or g('blk') >= 1.5 else 'PF'
    if guard > big:
        return 'PG' if g('ast') >= 1.5 * g('tpm') and g('ast') >= 2 else 'SG'
    return 'SF'


def basketball_team_pos_est(rows):
    """One team's players -> {id: (PG/SG/SF/PF/C, estimated)}. owner Dec 6: a listed PG..C is kept (not estimated). Listed G / F / W keep
    their group and the split is the estimate: guards PG (best passers, about 40%) / SG, forwards PF (best rebounders, about half) / SF,
    wings SF (better rebounders, about half) / SG. A blank position is a guess from his dominant stats; with no stats at all he is an SF
    (estimated). Nothing is cycled any more.
    rows: [(id, roster positions 'G,F', games, season totals {pts reb ast stl blk tov tpm})]"""
    out, G, F, W = {}, [], [], []
    for i, ps, gp, t in rows:
        L = [BB_ONE.get(p.strip().upper()) for p in (ps or '').split(',') if BB_ONE.get(p.strip().upper())]
        first = next((p for p in L if p in BB5), None) or (L[0] if L else '')
        if first in BB5:
            out[i] = (first, 0)
        elif first in ('G', 'F', 'W'):
            {'G': G, 'F': F, 'W': W}[first].append((i, gp, t))
        else:
            out[i] = (bb_guess(t, gp) if gp and any(t.get(x) for x in ('pts', 'reb', 'ast')) else 'SF', 1)
    pg = lambda r: (r[2].get('ast', 0) * 3 + r[2].get('pts', 0) * .1) / max(1, r[1])
    rb = lambda r: r[2].get('reb', 0) / max(1, r[1])
    for L, a, b, share, key in ((G, 'PG', 'SG', .4, pg), (F, 'PF', 'SF', .5, rb), (W, 'SF', 'SG', .5, rb)):
        L.sort(key=lambda r: (-key(r), r[0]))
        for n, r in enumerate(L):
            out[r[0]] = (a if n < max(1, round(len(L) * share)) else b, 1)
    return out


def basketball_team_pos(rows):
    """{id: position}: basketball_team_pos_est without the estimated flag."""
    return {i: p for i, (p, e) in basketball_team_pos_est(rows).items()}


def grade(cls):
    return GR.get((cls or '')[:2].lower(), 0)


OFF = {'QB': 'QB', 'RB': 'RB', 'HB': 'RB', 'TB': 'RB', 'FB': 'RB', 'WR': 'WR', 'SB': 'WR', 'SE': 'WR', 'FL': 'WR', 'TE': 'TE'}
DEF = {'DL': 'DL', 'DE': 'DL', 'DT': 'DL', 'NT': 'DL', 'NG': 'DL', 'LB': 'LB', 'ILB': 'LB', 'OLB': 'LB', 'MLB': 'LB',
       'CB': 'DB', 'S': 'DB', 'SS': 'DB', 'FS': 'DB', 'DB': 'DB'}
KICK = {'K', 'P'}


def fb_guess_off(t):
    """owner Dec 6: offense position from the DOMINANT stat profile (an estimate, only when the roster lists none for this side).
    QB only when passing is most of his yards (one trick-play pass never makes a QB); else RB or WR by rushing vs receiving."""
    g = lambda k: t.get(k, 0) or 0
    if g('passYd') > g('rushYd') + g('recYd') and (g('passYd') >= 100 or g('passTD') >= 2):
        return 'QB'
    if g('rushYd') or g('recYd'):
        return 'RB' if g('rushYd') >= g('recYd') else 'WR'
    return 'RB' if g('rushTD') > g('recTD') + g('rec') else 'WR'


def fb_guess_def(t):
    """owner Dec 6: defensive group from the dominant profile: pass rush (sacks, half of TFL) vs coverage (INT, half of PBU), each against
    his tackles. Mostly tackles = LB."""
    g = lambda k: t.get(k, 0) or 0
    n = max(g('tkl'), 1)
    rush, cov = (g('sack') + .5 * g('tfl')) / n, (g('dInt') + .5 * g('pbu')) / n
    if rush >= .15 and rush >= cov:
        return 'DL'
    if cov >= .10:
        return 'DB'
    return 'LB'


def _fb_side_pts(t):
    g = lambda k: t.get(k, 0) or 0
    off = .04 * g('passYd') + 4 * g('passTD') + .1 * (g('rushYd') + g('recYd')) + 6 * (g('rushTD') + g('recTD') + g('retTD'))
    dfn = 1.25 * g('tkl') + 2 * g('tfl') + 3 * g('sack') + 5 * g('dInt') + 2 * g('pbu') + 4 * g('ff') + 3 * g('fr') + 6 * g('dTD')
    kick = g('xpm') + 3 * g('fgm') + .5 * g('punts')
    return off, dfn, kick


def football_pos_est(positions, t):
    """owner Dec 6: (pos, sub, alt, estimated). The position he is LISTED at always wins. The card's side of the ball is the side with more
    of his production; when the roster lists nothing for that side (no position, ATH, OL with skill stats, or only the other side), the
    position is an educated guess from his dominant stats and estimated = 1. alt: his listed position on the other side ('' if none)."""
    ps = [p.strip().upper() for p in (positions or '').split(',') if p.strip()]
    o = next((OFF[p] for p in ps if p in OFF), '')
    d = next((DEF[p] for p in ps if p in DEF), '')
    k = any(p in KICK for p in ps)
    off, dfn, kick = _fb_side_pts(t)
    if (kick and kick >= max(off, dfn)) or (k and not o and not d and not off and not dfn):
        return 'K', 'K', '', 0 if k else 1
    if not off and not dfn:   # no stats: only the roster can say
        if o: return o, o, d, 0
        if d: return 'DEF', d, '', 0
        return 'RB', 'RB', '', 1
    if off >= dfn:
        p = o or fb_guess_off(t)
        return p, p, d, 0 if o else 1
    s = d or fb_guess_def(t)
    return 'DEF', s, o, 0 if d else 1


def football_pos(positions, guess, t):
    """(pos, sub, alt): football_pos_est without the estimated flag. guess is no longer used (owner Dec 6: never from a stats guess when listed)."""
    return football_pos_est(positions, t)[:3]


def urls_from_cache(cache, sport):
    """{school id: team address} from the collector's cached schedule pages."""
    out = {}
    word = SPORT_WORD[sport]
    for fn in glob.glob(os.path.join(cache or '', '*.json')):
        try:
            c = json.load(open(fn))
        except (ValueError, OSError):
            continue
        for sid, t in M.teams_in(c.get('contests')).items():
            m = M.TEAM_URL_RE.match(t.get('url') or '')
            if m and m.group(1) == word:
                out.setdefault(sid, t['url'])
    return out


def run(a, log=print, fetcher=None):
    sport = a.sport
    secs = {}
    for fn in sorted(os.listdir(a.data)):
        if fn.endswith('.json') and fn != 'index.json':
            d = json.load(open(os.path.join(a.data, fn), encoding='utf-8'))
            if d.get('source') == 'varsity-crawler' and not getattr(a, 'crawler', False):
                continue   # crawl_state.py reads those states itself
            secs[d.get('section') or fn[:-5]] = d
    cached = urls_from_cache(a.cache, sport) if a.cache else {}
    teams = []   # (section, school id, address)
    for sid, d in secs.items():
        for sc in d.get('schools', []):
            u = (sc.get('urls') or {}).get(sport) or cached.get(sc['id'])
            if u and M.TEAM_URL_RE.match(u):
                teams.append((sid, sc['id'], u))
    n_all = sum(len(d.get('schools', [])) for d in secs.values())
    os.makedirs(a.out, exist_ok=True)
    done_path = os.path.join(a.out, sport + '.done.json')
    done = json.load(open(done_path)) if os.path.exists(done_path) else {}
    store, extra = {}, {}   # extra: {section: {career id: [jersey]}}
    for sid in secs:
        p = os.path.join(a.out, '%s.%s.json' % (sid, sport))
        old = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
        store[sid], extra[sid] = old.get('players') or {}, jersey_info(old.get('info'))
    # owner Jan 2: each player saved once, and basketball rosters from this season only. A player kept in a section that does not list his
    # school (a state split into regions left a copy in every region) moves to his school's section if it does not have him, and the copy
    # goes; players are matched by MaxPreps career id, never by name, so two players with the same name both stay. Last season's lists go.
    home = {sc['id']: sid for sid, d in secs.items() for sc in d.get('schools', [])}
    is_ly = lambda v: len(v) > 4 and v[4] == 'ly'
    for sid in store:
        mine = {sc['id'] for sc in secs[sid].get('schools', [])}
        for cid, v in list(store[sid].items()):
            if is_ly(v):
                del store[sid][cid]; extra[sid].pop(cid, None)
            elif v[3] not in mine and home.get(v[3]) in store:
                o = home[v[3]]
                if cid not in store[o] or is_ly(store[o][cid]):
                    store[o][cid] = v
                    if cid in extra[sid]:
                        extra[o][cid] = extra[sid][cid]
                del store[sid][cid]; extra[sid].pop(cid, None)
    today = datetime.date.today()
    old = lambda s: (today - datetime.date.fromisoformat(s)).days >= a.max_age_days
    todo = [t for t in teams if t[1] not in done or old(done[t[1]])]
    # schools that have posted a roster before come first, and only their pages count for the format check below: since the Country run
    # reads every state (Dec 26), the first teams in the list were often small schools that never post, which looked like a format change
    posted = {v[3] for pl in store.values() for v in pl.values() if isinstance(v, (list, tuple)) and len(v) > 3}
    todo.sort(key=lambda t: t[1] not in posted)
    posted = posted or {t[1] for t in todo}   # a first run: every page counts
    log('rosters %s: %d schools, %d with a team address (%d from the page cache), %d to read' % (sport, n_all, len(teams), sum(1 for t in teams if t[1] in cached), len(todo)))
    if a.max_teams:
        todo = todo[:a.max_teams]
    fetcher = fetcher or M.Fetcher(delay=a.delay, cache=None, max_age_h=0, log=log)
    stat = {'read': 0, 'empty': 0, 'notfound': 0, 'players': 0, 'probe': 0, 'probe_empty': 0}
    stop, t0, diag = None, time.time(), ''

    def save():
        now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        for sid, pl in store.items():
            if pl:
                tmp = os.path.join(a.out, '%s.%s.json.tmp' % (sid, sport))
                json.dump({'section': sid, 'sport': sport, 'synced': now, 'players': pl, 'info': {k: v for k, v in extra[sid].items() if k in pl}}, open(tmp, 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
                os.replace(tmp, os.path.join(a.out, '%s.%s.json' % (sid, sport)))
        json.dump(done, open(done_path + '.tmp', 'w'), sort_keys=True, separators=(',', ':'))
        os.replace(done_path + '.tmp', done_path)

    import concurrent.futures, random

    def page_of(u):
        page = fetcher.get(u) if getattr(fetcher, 'get', None) else fetcher._open(u)
        time.sleep(a.delay * random.uniform(0.8, 1.2) if a.delay else 0)
        return page

    ly = getattr(a, 'last_season', '') or ''

    def fetch_one(t):
        try:
            try:
                page = page_of(t[2] + 'roster/')
            except M.NotFound:
                page = None
            if page is not None and (parse_roster(page) or not ly):
                return ('ok', page, False)
            if ly:   # basketball: no 2026-27 roster yet, so last season's (seniors out, one class up)
                try:
                    old = page_of(t[2] + ly + '/roster/')
                except M.NotFound:
                    old = None
                if old is not None and parse_roster(old):
                    return ('ok', old, True)
            return ('ok', page, False) if page is not None else ('notfound',)
        except M.NotFound:
            return ('notfound',)
        except M.Blocked as e:
            return ('blocked', str(e))

    if todo and not fetcher.allowed(todo[0][2] + 'roster/'):
        stop, todo = 'robots.txt disallows roster pages', []
    workers = max(1, a.workers)
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=workers)
    for start in range(0, len(todo), workers * 6):
        if stop:
            break
        if a.max_minutes and time.time() - t0 > a.max_minutes * 60:
            stop = 'time limit (%s min)' % a.max_minutes
            break
        batch = todo[start:start + workers * 6]
        for t, res in zip(batch, pool.map(fetch_one, batch)):
            if res[0] == 'blocked':
                stop = 'STOPPED: %s' % res[1]
                break
            if res[0] == 'notfound':
                stat['notfound'] += 1
                done[t[1]] = today.isoformat()
                continue
            inf = {}
            R = parse_roster(res[1], inf)
            stat['read'] += 1
            stat['probe'] += t[1] in posted
            if not R:
                stat['empty'] += 1
                stat['probe_empty'] += t[1] in posted
                if not diag:   # what the page does hold, so the parser can be fixed from the run's own report
                    pg = res[1]
                    i = pg.find('careerid')
                    diag = 'first empty page %sroster/: %d chars, %d <tr>, %d careerid, near the first one: %r' % (
                        t[2], len(pg), pg.count('<tr'), pg.count('careerid'), pg[max(0, i - 300):i + 200] if i >= 0 else pg[:300])
                if stat['probe'] >= 30 and stat['probe_empty'] == stat['probe']:
                    stop = 'STOPPED: the first %d roster pages of schools that post rosters had no player rows (page format changed?)' % stat['probe']
                    break
                continue
            for cid in ([c for c, v in store[t[0]].items() if v[3] == t[1]] if ly else []):
                del store[t[0]][cid]   # the team's roster as it is now (players who left, last season's list once the new one is up)
            for cid, (name, cls, pos) in R.items():
                if res[2]:
                    cls = bump(cls)
                    if cls is None:
                        continue   # last season's senior: graduated
                    store[t[0]][cid] = [name, cls, pos, t[1], 'ly']
                else:
                    store[t[0]][cid] = [name, cls, pos, t[1]]
            extra[t[0]].update(inf)
            stat['players'] += len(R)
            if res[2]:
                stat['last'] = stat.get('last', 0) + 1
            else:
                done[t[1]] = today.isoformat()   # a team read from last season is read again next run, for its new roster
        if (start // (workers * 6)) % 10 == 9:
            save()
            log('  %d/%d rosters, %d players so far' % (min(len(todo), start + len(batch)), len(todo), stat['players']))
    pool.shutdown(wait=True)
    save()
    with_pos = sum(1 for pl in store.values() for v in pl.values() if v[2])
    with_cls = sum(1 for pl in store.values() for v in pl.values() if v[1])
    total = sum(len(pl) for pl in store.values())
    log('rosters done: %s. read %d, no player rows %d, not found %d; %d players on file, %d with a position, %d with a class' % (
        stop or 'all teams read', stat['read'], stat['empty'], stat['notfound'], total, with_pos, with_cls))
    if ly:
        log('  %d teams from their %s roster (no %s roster posted yet)' % (stat.get('last', 0), ly, 'current'))
    if diag:
        log('  ' + diag)
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sport', required=True, choices=['fb', 'bb'])
    ap.add_argument('--data', default=os.path.join(ROOT, 'data', 'sections'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'data', 'rosters'))
    ap.add_argument('--cache', default='')
    ap.add_argument('--delay', type=float, default=0.5)
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--max-teams', type=int, default=0)
    ap.add_argument('--max-minutes', type=float, default=0)
    ap.add_argument('--all-states', dest='crawler', action='store_true', help="every state, crawl_state.py's own included (the nightly Country run)")
    ap.add_argument('--max-age-days', type=int, default=6)
    ap.add_argument('--last-season', default='', help="season folder to fall back to when a team has no roster yet (owner Jan 2: none; basketball rosters come from this season only)")
    a = ap.parse_args()
    return run(a)


if __name__ == '__main__':
    sys.exit(main())
