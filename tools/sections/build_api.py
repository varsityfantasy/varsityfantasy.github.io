"""Build the Varsity read-only API: static JSON files under api/v1/, made from data/sections/*.json.

    python3 tools/sections/build_api.py [--data data/sections] [--out api/v1]

No server and no keys: the files are served by GitHub Pages next to the app
(https://varsityfantasy.github.io/api/v1/index.json) and Pages sends CORS headers, so any site or app can fetch them.
Layout (sport is fb or bb):
  index.json                                  every section, counts, links
  sections/<id>/<sport>/teams.json            teams with record, league, division
  sections/<id>/<sport>/standings.json        teams grouped by league, best record first
  sections/<id>/<sport>/games.json            every game
  sections/<id>/<sport>/weeks/<monday>.json   one week of games (Monday's date)
  sections/<id>/<sport>/teams/<team id>.json  one team: record and its games ("mp:123" is written as mp-123)
  sections/<id>/<sport>/players.json          every player, best fantasy points first (from data/players, see players.py); `columns` names each array slot
  sections/<id>/<sport>/weekly.json           every player's line for every game (date, opponent, stats): the app's Players of the Week, trends and game logs
Everything is rebuilt from scratch on each run, so a removed team or game disappears. Output is deterministic (sorted keys, no timestamps
except the source's own), so an unchanged data set produces no git diff. See docs/API.md."""
import argparse, datetime, json, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
import players as PL  # noqa: E402
import rosters as RO  # noqa: E402
sys.path.insert(0, os.path.dirname(HERE))
from fake_players import is_fake  # noqa: E402  the one fake-row rule (owner Dec 7)
from dedupe_players import merge_section  # noqa: E402  one person, one player (owner Dec 7)
TOP = None   # None = every player (the app pages them with Show more)
SPORTS = ('fb', 'bb')
VERSION = 1


def monday(d):
    x = datetime.date.fromisoformat(d)
    return (x - datetime.timedelta(days=x.weekday())).isoformat()


def fid(i):
    return str(i).replace(':', '-')


def final(g):
    return g.get('hs') is not None and g.get('as') is not None


def build_sport(sec, sport, out):
    games = [g for g in sec.get('games', []) if g.get('sport') == sport]
    if not games:
        return None
    schools = {s['id']: s for s in sec.get('schools', [])}
    T = {}

    def team(i, name):
        k = i or 'n:' + name
        if k not in T:
            s = schools.get(i) or {}
            T[k] = {'id': k, 'name': s.get('name') or name, 'city': s.get('city') or '', 'league': s.get('league') or '', 'division': s.get('division') or '',
                    'w': 0, 'l': 0, 't': 0, 'pf': 0, 'pa': 0}
        return T[k]
    for g in games:
        h, a = team(g.get('home_id'), g['home']), team(g.get('away_id'), g['away'])
        if not final(g):
            continue
        for x, f, o in ((h, g['hs'], g['as']), (a, g['as'], g['hs'])):
            x['pf'] += f
            x['pa'] += o
            x['w' if f > o else 'l' if f < o else 't'] += 1
    games.sort(key=lambda g: (g.get('date') or '', g.get('time') or '', g['home']))
    base = os.path.join(out, 'sections', sec['section'], sport)

    def put(rel, obj):
        p = os.path.join(base, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(obj, f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    pub = lambda g: {k: g.get(k) for k in ('id', 'date', 'time', 'home', 'away', 'home_id', 'away_id', 'hs', 'as', 'forfeit', 'state') if g.get(k) is not None}
    teams = sorted(T.values(), key=lambda t: t['name'])
    put('teams.json', {'section': sec['section'], 'sport': sport, 'teams': teams})
    by = {}
    for t in teams:
        if t['w'] + t['l'] + t['t']:
            by.setdefault(t['league'] or t['division'] or 'Other', []).append(t)
    pct = lambda t: t['w'] / ((t['w'] + t['l'] + t['t']) or 1)
    put('standings.json', {'section': sec['section'], 'sport': sport,
                           'leagues': [{'league': k, 'teams': sorted(v, key=lambda t: (-pct(t), -(t['pf'] - t['pa']), t['name']))} for k, v in sorted(by.items())]})
    put('games.json', {'section': sec['section'], 'sport': sport, 'games': [pub(g) for g in games]})
    weeks = {}
    for g in games:
        if g.get('date'):
            weeks.setdefault(monday(g['date']), []).append(pub(g))
    for w, gs in weeks.items():
        put('weeks/%s.json' % w, {'section': sec['section'], 'sport': sport, 'week': w, 'games': gs})
    for k, t in T.items():
        put('teams/%s.json' % fid(k), {'section': sec['section'], 'sport': sport, 'team': t,
                                      'games': [pub(g) for g in games if (g.get('home_id') or 'n:' + g['home']) == k or (g.get('away_id') or 'n:' + g['away']) == k]})
    return {'teams': len(T), 'games': len(games), 'played': sum(1 for g in games if final(g)), 'weeks': len(weeks)}


def build_players(sec_id, sport, src, out, rosters=None, schools=None):
    """players.json: every player by fantasy points (all of them when TOP is None), as arrays [name, school, pos, games, fp, v1, v2 ...] in `keys` order (smaller than objects).
    Both sports also list every rostered player with no box-score line yet (0 games), so every team has its roster from day one;
    with PG/SG/SF/PF/C from the roster (rosters.basketball_team_pos, the San Diego rule)."""
    p = os.path.join(src, '%s.%s.json' % (sec_id, sport))
    pl = json.load(open(p, encoding='utf-8'))['players'] if os.path.exists(p) else {}
    keys = PL.KEYS[sport]
    # rosters (rosters.py): real positions, class year and the full name. Without one the position is guessed from the stats, as before.
    rp = os.path.join(rosters or '', '%s.%s.json' % (sec_id, sport))
    RJ = json.load(open(rp, encoding='utf-8')) if rosters and os.path.exists(rp) else {}
    R, RI = RJ.get('players') or {}, RJ.get('info') or {}   # info: {career id: [jersey, height, weight]}
    # every rostered player with no box-score line yet (0 games) is listed too: basketball since v494, football since Dec 12 (owner: every
    # rostered player gets a card; the overall engine gives an 11-man one 45 until he has stats)
    names = schools or {}
    for cid, r in R.items():
        if cid not in pl and names.get(r[3]) and not is_fake(r[0], names[r[3]]):
            pl[cid] = {'n': r[0], 's': names[r[3]], 'i': r[3], 'g': 0, 't': {}, 'gl': {}}
    # fake rows ('null Player #0', '_ TEAM', 'Team Stats') are never players in the app (owner Dec 7). The roster's full name wins as before (a
    # real roster name rescues a 'Player #21' box line); a fake roster name decides even when the box shows it shortened ('T. Stats').
    # Their numbers are real team numbers (team rushing, a tackle by an unnamed player), so they go to teamx: school -> season totals,
    # which the app adds to that team's Team stats only. The collector caches (data/players, data/rosters) keep the raw rows.
    teamx = {}
    for cid in list(pl):
        r, e = R.get(cid), pl[cid]
        n = r[0] if r and r[0] else e.get('n')
        if is_fake(n, e.get('s')):
            tx = teamx.setdefault(e['s'], {})
            for k, v in (e.get('t') or {}).items():
                if v and k in keys:
                    tx[k] = round(tx.get(k, 0) + v, 2)
            del pl[cid]
        else:
            pl[cid] = dict(e, n=n)
    teamx = {s: t for s, t in sorted(teamx.items()) if t}
    if not pl:
        return None
    alias = merge_section(pl, R)   # MaxPreps' second career id for the same person: joined, old id -> kept id for saved cards
    BBP = {}
    if sport == 'bb':
        team = {}
        for cid, e in pl.items():
            r = R.get(cid)
            team.setdefault(e.get('i') or (r[3] if r else '') or e['s'], []).append((cid, r[2] if r else '', e.get('g', 0), e.get('t') or {}))
        for L in team.values():
            BBP.update(RO.basketball_team_pos_est(L))
    rows = []
    for cid, e in pl.items():
        t = e['t']
        r = R.get(cid)
        if sport == 'fb':   # owner Dec 6: the listed (roster) position always wins; otherwise an estimate from his dominant stats, flagged
            pos, sub, alt, est = RO.football_pos_est(r[2] if r else '', t)
        else:
            pos, est = BBP.get(cid) or (None, 0)
            sub, alt = pos or '', ''
        e = dict(e, _pos=pos, _sub=sub, _alt=alt, _gr=RO.grade(r[1] if r and r[1] else e.get('c') or ''), _est=est,
                 _jn=str((RI.get(cid) or [''])[0] or e.get('j') or '').strip())   # jersey: roster, else the box score's Jersey column   # class: roster, else the box score's '(Jr)'
        rows.append((PL.fantasy(t, sport), e, t, cid))
    rows.sort(key=lambda r: (-r[0], -r[1]['_gr'] if sport == 'bb' else 0, r[1]['n']))   # basketball before its first games: seniors first
    body = [[e['n'], e['s'], e['_pos'], e['g'], fp] + [t.get(k, 0) for k in keys] for fp, e, t, cid in (rows if TOP is None else rows[:TOP])]
    base = os.path.join(out, 'sections', sec_id, sport)
    os.makedirs(base, exist_ok=True)
    with open(os.path.join(base, 'players.json'), 'w', encoding='utf-8') as f:
        json.dump({'section': sec_id, 'sport': sport, 'total': len(rows), 'keys': keys, 'columns': ['name', 'school', 'pos', 'games', 'fp'] + keys, 'players': body,
                   **({'teamx': teamx} if teamx else {})},
                  f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    build_weekly(sec_id, sport, rows, keys, base, teamx, alias)
    return len(rows)


def build_weekly(sec_id, sport, rows, keys, base, teamx=None, alias=None):
    """weekly.json: every player's line for every game (needs the format-2 player files that keep 'gl'). This is what the app loads to give a
    section the same pages San Diego has: Players of the Week, TOP 10, trends, best single games, game logs.
    players: [id, name, school, pos, [[date, opponent, [key index, value, key index, value ...]], ...], sub, grade, alt] in fantasy-points order.
    sub: DL / LB / DB for a defender, grade: 1-4 (0 unknown), alt: his listed position on the other side of the ball for a two-way player's
    second card, est: 1 when pos/sub is an estimate from his dominant stats because his roster lists none for that side (owner Dec 6),
    jn: jersey number ('' unknown; props cards print it)."""
    ki = {k: i for i, k in enumerate(keys)}
    out = []
    for fp, e, t, cid in rows:
        gl = e.get('gl') or {}   # a rostered player with no games yet is listed with an empty game log
        games = []
        for gid in sorted(gl, key=lambda x: (gl[x][0], x)):
            d, opp, st = gl[gid]
            flat = []
            for k in keys:
                v = st.get(k)
                if v:
                    flat += [ki[k], int(v) if float(v).is_integer() else v]
            games.append([d, opp, flat])
        out.append([cid, e['n'], e['s'], e['_pos'], games, e['_sub'], e['_gr'], e['_alt'], e.get('_est', 0), e.get('_jn', '')])
    if not out:
        return 0
    with open(os.path.join(base, 'weekly.json'), 'w', encoding='utf-8') as f:
        json.dump({'section': sec_id, 'sport': sport, 'keys': keys, 'columns': ['id', 'name', 'school', 'pos', 'games', 'sub', 'grade', 'alt', 'est', 'jn'], 'players': out,
                   **({'teamx': teamx} if teamx else {}), **({'alias': alias} if alias else {})},
                  f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
    return len(out)


LOGO_BASE = 'https://image.maxpreps.io/school-mascot/'


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default=os.path.join(ROOT, 'data', 'sections'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'api', 'v1'))
    ap.add_argument('--players', default=os.path.join(ROOT, 'data', 'players'))
    ap.add_argument('--rosters', default=os.path.join(ROOT, 'data', 'rosters'))
    a = ap.parse_args(argv)
    if not os.path.isdir(a.data):
        print('no data folder at %s; nothing to build' % a.data)
        return 0
    if os.path.isdir(a.out):
        shutil.rmtree(a.out)
    idx, updated = {}, ''
    # owner Dec 12: every team on a section's schedule gets its logo and colour, opponents from other sections and states too.
    # By MaxPreps school id, from every section's school list, then tools/data/opponent_logos.json (logos found on MaxPreps by
    # tools/sections/opponent_logos.py for teams that are in no section's school list).
    LOGO_ID, COL_ID = {}, {}
    for fn in sorted(os.listdir(a.data)):
        if fn.endswith('.json') and fn != 'index.json':
            for sc in json.load(open(os.path.join(a.data, fn), encoding='utf-8')).get('schools', []):
                u, c = sc.get('logo') or '', (sc.get('color') or '').strip().lstrip('#')
                if u.startswith(LOGO_BASE): LOGO_ID.setdefault(sc.get('id'), u[len(LOGO_BASE):].split('&width=')[0])
                if len(c) == 6: COL_ID.setdefault(sc.get('id'), '#' + c.lower())
    lc = os.path.join(ROOT, 'tools', 'data', 'logo_colors.json')
    LOGO_COL = json.load(open(lc)) if os.path.exists(lc) else {}
    ol = os.path.join(ROOT, 'tools', 'data', 'opponent_logos.json')
    for i, p in (json.load(open(ol)) if os.path.exists(ol) else {}).items(): LOGO_ID.setdefault(i, p)
    for fn in sorted(os.listdir(a.data)):
        if not fn.endswith('.json') or fn == 'index.json':
            continue
        sec = json.load(open(os.path.join(a.data, fn), encoding='utf-8'))
        sec.setdefault('section', fn[:-5])
        updated = max(updated, sec.get('synced') or '')
        info = {s: build_sport(sec, s, a.out) for s in SPORTS}
        for s in SPORTS:
            np = build_players(sec['section'], s, a.players, a.out, a.rosters, {sc['id']: sc['name'] for sc in sec.get('schools', [])})
            if np:
                if not info.get(s):   # build_sport gives None for a sport with no games yet (key exists, value None): replace it, don't setdefault
                    info[s] = {'teams': 0, 'games': 0, 'played': 0, 'weeks': 0}
                info[s]['players'] = np
        info = {s: v for s, v in info.items() if v}
        # logos.json: {school name: logo path}. The app shows https://image.maxpreps.io/school-mascot/<path>&width=96&height=96
        logos, cols = {}, {}
        for sc in sec.get('schools', []):
            u = sc.get('logo') or ''
            if u.startswith(LOGO_BASE):
                logos.setdefault(sc['name'], u[len(LOGO_BASE):].split('&width=')[0])
        team = {sc['name']: sc.get('id') for sc in sec.get('schools', [])}
        for g in sec.get('games', []):
            for k in ('home', 'away'):
                if g.get(k) and g.get(k + '_id'): team.setdefault(g[k], g[k + '_id'])
        for n, i in team.items():
            if n not in logos and i in LOGO_ID: logos[n] = LOGO_ID[i]
            if i in COL_ID: cols[n] = COL_ID[i]
            elif LOGO_COL.get(logos.get(n, '').split('?')[0]): cols[n] = LOGO_COL[logos[n].split('?')[0]]   # colour read from the logo (logo_colors.py)
        if logos and info:
            os.makedirs(os.path.join(a.out, 'sections', sec['section']), exist_ok=True)
            with open(os.path.join(a.out, 'sections', sec['section'], 'logos.json'), 'w', encoding='utf-8') as f:
                json.dump({'base': LOGO_BASE, 'logos': logos}, f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
        if cols and info:   # card colour per school (MaxPreps' own school colour); the app reads it in secLogos
            os.makedirs(os.path.join(a.out, 'sections', sec['section']), exist_ok=True)
            with open(os.path.join(a.out, 'sections', sec['section'], 'colors.json'), 'w', encoding='utf-8') as f:
                json.dump({'colors': cols}, f, sort_keys=True, ensure_ascii=False, separators=(',', ':'))
        if info:
            idx[sec['section']] = {'id': sec['section'], 'partial': bool(sec.get('partial')), 'sports': info,
                                   'links': {s: 'sections/%s/%s/' % (sec['section'], s) for s in info}}
    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump({'version': VERSION, 'updated': updated, 'sections': [idx[k] for k in sorted(idx)]}, f, sort_keys=True, separators=(',', ':'))
    print('api: %d sections -> %s' % (len(idx), a.out))
    return 0


if __name__ == '__main__':
    sys.exit(main())
