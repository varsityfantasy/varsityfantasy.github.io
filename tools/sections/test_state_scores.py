"""Offline tests for state_scores.py (no network): python3 -I tools/sections/test_state_scores.py"""
import datetime, json, os, sys, tempfile
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import maxpreps as M  # noqa: E402
import state_scores as S  # noqa: E402

ok = 0


def check(c, what):
    global ok
    assert c, what
    ok += 1


def uid(n):
    return '%08x-0000-4000-8000-%012x' % (n, n)


def turl(n, st='tx'):
    return 'https://www.maxpreps.com/%s/town/team-%d/basketball/' % (st, n)


def side(n, ha, score=None, other=None):
    t = [None] * 25
    t[1], t[11], t[13], t[14], t[15], t[16] = uid(n), ha, turl(n), 'Team %d' % n, 'Town', 'TX'
    if score is not None:
        t[5], t[6] = ('W' if score > other else 'L' if score < other else 'T'), score
    return t


def row(cid, date, home, away, hs=None, as_=None):
    r = [None] * 39
    r[1], r[11], r[18] = uid(cid), date + 'T19:00:00', 'https://www.maxpreps.com/game/?c=' + uid(cid)
    r[28] = 'ContestState is %s.' % ('Boxscore' if hs is not None else 'Pregame')
    r[29] = 'Final %d-%d' % (max(hs, as_), min(hs, as_)) if hs is not None else ''
    r[37], r[38] = side(home, 0, hs, as_), side(away, 1, as_, hs)
    return r


def game(cid, date, home, away, **k):
    return dict({'id': 'mp:' + uid(cid), 'sport': 'bb', 'date': date, 'time': '18:00', 'home': 'Team %d' % home, 'away': 'Team %d' % away,
                 'home_id': 'mp:' + uid(home), 'away_id': 'mp:' + uid(away)}, **k)


def school(n):
    return {'id': 'mp:' + uid(n), 'name': 'Team %d' % n, 'urls': {'bb': turl(n)}}


class Fake:
    def __init__(self, by, block_at=None):
        self.by, self.seen, self.block_at = by, [], block_at

    def schedule(self, url):
        self.seen.append(url)
        if self.block_at and len(self.seen) >= self.block_at:
            raise M.Blocked('HTTP 403 from ' + url)
        return {'contests': self.by.get(url, []), 'meta': {}}


TODAY = datetime.date(2026, 12, 22)


def setup(games, schools=(1, 2, 3, 4), source='supabase'):
    d = tempfile.mkdtemp()
    json.dump({'sections': {'tx-a': {'state': 'TX'}, 'or-a': {'state': 'OR'}}}, open(os.path.join(d, 'index.json'), 'w'))
    json.dump({'section': 'tx-a', 'source': source, 'synced': 'old', 'schools': [school(n) for n in schools], 'games': games}, open(os.path.join(d, 'tx-a.json'), 'w'))
    json.dump({'section': 'or-a', 'source': 'varsity-crawler', 'synced': 'old', 'schools': [school(9)], 'games': [game(90, '2026-12-20', 9, 1)]}, open(os.path.join(d, 'or-a.json'), 'w'))
    return d


def go(d, fake, **k):
    out = []
    rc = S.run(SimpleNamespace(**dict(dict(states=['TX'], data=d, days=14, delay=0, cache=None, max_age_h=0, max_minutes=0, dry_run=False), **k)), fetcher=fake, today=TODAY, log=out.append)
    f = json.load(open(os.path.join(d, 'tx-a.json')))
    return rc, {g['id']: g for g in f['games']}, f, out


G = [game(10, '2026-12-15', 1, 2), game(11, '2026-12-16', 3, 1), game(12, '2026-12-17', 1, 4), game(13, '2026-12-28', 2, 3),
     game(14, '2026-12-01', 2, 3, hs=50, **{'as': 40}), game(15, '2026-12-18', 1, 3)]
one = [row(10, '2026-12-15', 1, 2, 61, 55), row(11, '2026-12-16', 3, 1, 40, 70), row(12, '2026-12-17', 4, 1, 33, 44), row(13, '2026-12-29', 2, 3),
       row(14, '2026-12-01', 2, 3), row(15, '2026-12-18', 1, 3), row(20, '2026-12-19', 1, 8, 80, 20), row(21, '2027-01-05', 1, 2), row(22, '2026-12-10', 1, 2)]

# one page settles every open game of a team, both teams' scores land on the right side, nothing is blanked
d = setup([dict(g) for g in G]); fk = Fake({turl(1): one})
rc, g, f, out = go(d, fk)
gid = lambda n: 'mp:' + uid(n)
check(rc == 0 and fk.seen == [turl(1)], 'team 1 plays in all open games, so only its page is read: %s' % fk.seen)
check((g[gid(10)]['hs'], g[gid(10)]['as']) == (61, 55) and (g[gid(11)]['hs'], g[gid(11)]['as']) == (40, 70), 'scores written')
check((g[gid(12)]['hs'], g[gid(12)]['as']) == (44, 33), 'home and away swapped on MaxPreps: each score stays with its team')
check((g[gid(14)]['hs'], g[gid(14)]['as']) == (50, 40), 'a score we have is never blanked')
check(g[gid(15)].get('hs') is None, 'a game MaxPreps has no score for stays open')
check(g[gid(13)]['date'] == '2026-12-29' and g[gid(13)]['time'] == '19:00', 'a moved upcoming game gets its new date')
check(g[gid(20)]['hs'] == 80 and gid(21) in g and gid(22) not in g, 'new games: scored or upcoming are added, dead unscored past ones are not')
check('ha' not in g[gid(20)] and g[gid(10)]['url'].endswith(uid(10)) and f['synced'] != 'old' and f['source'] == 'supabase', 'file fields')
check(json.load(open(os.path.join(d, 'or-a.json')))['synced'] == 'old', 'a state not asked for is not touched')
check(go(d, Fake({turl(1): one}))[3][-1].startswith('done: read 1 pages; 0 scores filled, 0 corrected'), 'a second run changes nothing')
check(not S.waiting(S.load(d, {'TX'}), '2026-12-15', '2026-12-17'), 'nothing left waiting for the scored dates')

notime = row(13, '2026-12-28', 2, 3); notime[11] = '2026-12-28T00:00:00'
d = setup([dict(x) for x in G]); rc, g, f, out = go(d, Fake({turl(1): one[:3] + one[4:] + [notime]}))
check(g[gid(13)]['time'] == '18:00', 'a game MaxPreps has no time for keeps the time we have')

# a state crawl_state.py owns: only empty scores are filled, nothing it has is changed
own = [dict(x) for x in G]; own[4].update(hs=51)
fix = one[:4] + [row(14, '2026-12-01', 2, 3, 50, 40)] + one[5:]
d = setup(own, source='varsity-crawler'); rc, g, f, out = go(d, Fake({turl(1): fix}))
check(g[gid(14)]['hs'] == 51 and g[gid(13)]['date'] == '2026-12-28' and g[gid(10)]['hs'] == 61 and g[gid(20)]['hs'] == 80, 'a section crawl_state.py owns keeps the scores and dates it has')
check('  TX: 3 of 4 filled' in out, 'per-state count: %s' % out[-3:])
d = setup([dict(x) for x in own]); rc, g, f, out = go(d, Fake({turl(1): fix}))
check(g[gid(14)]['hs'] == 50, 'without it a corrected score is taken')

# no state named: every state in the index, California included (its sections have no state, or CA)
d = setup([dict(x) for x in G]); ix = os.path.join(d, 'index.json'); j = json.load(open(ix)); j['sections']['los-angeles'] = {'status': 'live'}; j['sections']['ca-x'] = {'state': 'CA'}
json.dump(j, open(ix, 'w')); [json.dump({'schools': [], 'games': []}, open(os.path.join(d, k + '.json'), 'w')) for k in ('los-angeles', 'ca-x')]
check(sorted(S.load(d, set())) == [k for k in sorted(j['sections']) if os.path.exists(os.path.join(d, k + '.json'))], 'default states: every state')
check(sorted(S.load(d, {'CA'})) == ['ca-x', 'los-angeles'], 'CA: the sections with no state, and any marked CA')
json.dump({'section': 'los-angeles', 'schools': [school(1)], 'games': [game(95, '2026-12-20', 1, 2)]}, open(os.path.join(d, 'los-angeles.json'), 'w'))
rc, g, f, out = go(d, Fake({turl(1): [row(95, '2026-12-20', 1, 2, 60, 50)]}), states=[])
check(rc == 0 and '  CA: 1 of 1 filled' in out, 'a run over every state counts California too (Dec 26 run crashed here): %s' % out[-3:])

# the re-run (owner Dec 26): older games that a school which normally posts has not posted yet are read again
U = 'https://www.maxpreps.com/game/?c='
hist = [game(200 + n, '2026-11-%02d' % (10 + n), 1, 2, hs=50, **{'as': 40, 'url': U + uid(200 + n)}) for n in range(5)]   # Team 1 always posts
quiet = [game(300 + n, '2026-11-%02d' % (10 + n), 3, 4) for n in range(5)]   # Teams 3 and 4 never post
miss = game(400, '2026-12-01', 1, 3)                                         # 21 days old, no score: Team 1 normally posts
nolink = game(401, '2026-12-02', 2, 1, hs=60, **{'as': 55})                  # scored, no box-score link yet
never = game(402, '2026-12-03', 3, 4)                                        # neither school ever posts
L = S.late({'tx-a': {'games': hist + quiet + [miss, nolink, never]}}, '2026-11-22', '2026-12-22')
check(set(L) == {miss['id'], nolink['id']}, 're-run picks the games of schools that normally post: %s' % sorted(L))
d = setup([dict(x) for x in hist + quiet + [miss, nolink, never]])
fx = {turl(1): [row(400, '2026-12-01', 1, 3, 70, 65), row(401, '2026-12-02', 2, 1, 60, 55)]}
rc, g, f, out = go(d, Fake(fx), days=5, late_days=30, late_pages=10)
check(g[miss['id']]['hs'] == 70 and g[nolink['id']].get('url') == U + uid(401), 'the re-run fills the late score and the late box-score link: %s' % out[-2:])
check(any('re-run: 2 older games' in m for m in out) and '1 box-score links' in out[-1], 're-run is logged: %s' % out[-1])
rc, g, f, out = go(setup([dict(x) for x in hist + quiet + [miss, nolink, never]]), Fake(fx), days=5, late_days=30, late_pages=0)
check(g[miss['id']].get('hs') is None, 'late_pages 0 turns the re-run off')
d = setup([dict(x) for x in hist + [nolink]], source='varsity-crawler'); rc, g, f, out = go(d, Fake(fx), days=5, late_days=30, late_pages=10)
check(g[nolink['id']].get('url') == U + uid(401) and g[nolink['id']]['hs'] == 60, 'a crawl_state.py section takes a late link and keeps its score')

d = setup([dict(x) for x in G]); rc, g, f, out = go(d, Fake({turl(1): one}), dry_run=True)
check(rc == 0 and f['synced'] == 'old' and g[gid(10)].get('hs') is None, 'dry run saves nothing')
d = setup([dict(x) for x in G]); rc, g, f, out = go(d, Fake({turl(1): one}, block_at=1))
check(rc == 1 and 'STOPPED: HTTP 403' in out[-1] and f['synced'] == 'old', 'a refusal stops the run and fails it')
d = setup([game(30 + n, '2026-12-15', 100 + n, 200 + n) for n in range(60)], schools=range(100, 160))
pg = {turl(100 + n): [row(30 + n, '2026-12-15', 100 + n, 200 + n, 5, 4)] for n in range(60)}
fk = Fake(pg, block_at=52); rc, g, f, out = go(d, fk)
check(rc == 1 and len(fk.seen) == 52 and sum(x.get('hs') is not None for x in g.values()) == 51, 'refused on page 52: no more requests, the 51 scores read are kept')
print('ok: %d checks passed' % ok)
