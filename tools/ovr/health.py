"""Overall health check (owner, Dec 6 2026). Runs at the end of every overall rebuild (.github/workflows/overalls.yml), no Claude needed.
usage: python3 tools/ovr/health.py      reads tools/data/ovr_run_fb.json + ovr_run_bb.json (written by update_ovr.py / update_ovr_bb.py)
Writes ovr/health.json (served with the site, so the admin dashboard can read /ovr/health.json): per section players, 99s and the max allowed,
% at 95+, estimated positions, guard counts (fake rows, duplicates, games outside the season), non-11-man schools left out, biggest moves.
Exit 1 (the workflow then publishes nothing) only on a HARD problem: more 99s than the owner's max (1 per 500 players, bb 375, rounded up), an overall outside 45-99, a section
that had players and now has none, or a fake row (tools/fake_players.py: '_ TEAM', 'null Player #0') in published player data (owner Dec 7). Everything unusual but possible is a FLAG in the file: the run still publishes."""
import glob, json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from fake_players import is_fake  # noqa: E402
CAP_PER = {'fb': 500, 'bb': 375}
EST_PCT, MOVE, P95 = {'fb': 35, 'bb': 80}, 12, 2.5   # flag: over 35% (football) / 80% (basketball: listed G/F splits count as estimates) on estimated positions, a move of 12+ in one run, over 2.5% at 95+


def prev_run(sp):
    try:
        return json.loads(subprocess.run(['git', 'show', 'HEAD:tools/data/ovr_run_%s.json' % sp], capture_output=True, text=True, check=True).stdout)
    except Exception:
        return {'sections': {}}


hard, flags, out = [], [], {}
for sp in ('fb', 'bb'):
    f = 'tools/data/ovr_run_%s.json' % sp
    if not os.path.exists(f): flags.append('%s: no run file' % sp); continue
    run, old = json.load(open(f)), prev_run(sp)
    S = {}
    for sec, r in sorted(run['sections'].items()):
        o = old['sections'].get(sec) or {}
        tag = '%s %s' % (sp, sec)
        cap = -(-r['players'] // CAP_PER[sp])   # owner: 1 per 500 players (Dec 6), basketball 375 (Dec 8), rounded up; checked here on its own, not taken from the engine
        if r['n99'] > min(cap, r['cap99']): hard.append('%s: %d 99s, max allowed %d' % (tag, r['n99'], cap))
        if r['players'] and (r['min'] < 45 or r['max'] > 99): hard.append('%s: overall outside 45-99 (%s-%s)' % (tag, r['min'], r['max']))
        if not r['players'] and o.get('players', 0) > 50: hard.append('%s: 0 players (had %d)' % (tag, o['players']))
        if r['estimated_pct'] > EST_PCT[sp]: flags.append('%s: %.0f%% of players on estimated positions' % (tag, r['estimated_pct']))
        if r['pct95'] > P95: flags.append('%s: %.1f%% at 95+' % (tag, r['pct95']))
        big = [m for m in r['movers'] if abs(m['to'] - m['from']) >= MOVE]
        if big and o: flags.append('%s: %d big moves, e.g. %s %s %d -> %d' % (tag, len(big), big[0]['name'], big[0]['school'], big[0]['from'], big[0]['to']))
        g, go = r['guards'], o.get('guards', {})
        for k in ('fake rows', 'same name and school, joined', 'identical copy at another school'):
            if go and g.get(k, 0) > 1.5 * go.get(k, 0) + 10: flags.append('%s: %s up from %d to %d' % (tag, k, go.get(k, 0), g.get(k, 0)))
        if r.get('unlabeled_non11'): flags.append('%s: teams with no 6/8/9-man label that mostly play such teams: %s' % (tag, ', '.join(r['unlabeled_non11'])))
        if o and abs(r['players'] - o.get('players', 0)) > max(50, .1 * o.get('players', 0)): flags.append('%s: players %d -> %d' % (tag, o.get('players', 0), r['players']))
        S[sec] = {k: r[k] for k in ('week', 'players', 'n99', 'cap99', 'pct95', 'estimated', 'estimated_pct', 'new_players', 'guards')}
        S[sec]['non11_schools'] = len(r.get('non11_schools', [])); S[sec]['movers'] = r['movers'][:3]
    for sec in old['sections']:
        if sec not in run['sections']: flags.append('%s %s: not rebuilt this run (kept its last file)' % (sp, sec))
    out[sp] = {'built': run.get('built'), 'sections': S}


def published_fakes():
    """Fake rows in the player data the app loads (owner Dec 7: they must never be published as players): stats.js, basketball.html, api/v1.
    (Raw collector caches - data/players, data/rosters, tools/data/*.txt - keep them on purpose: the publishers turn them into team totals, 'teamx'.)"""
    F = []
    for f in ('stats.js', 'basketball.html'):
        if os.path.exists(f):
            t = open(f, encoding='utf-8').read(); i = t.index('window.MAXPREPS=') + 16
            F += [(f, p['n'], p['s']) for p in json.loads(t[i:t.index('\n', i)].rstrip().rstrip(';'))['players'] if is_fake(p['n'], p['s'])]
    for f in glob.glob('api/v1/sections/*/*/players.json') + glob.glob('api/v1/sections/*/*/weekly.json'):
        d = json.load(open(f, encoding='utf-8')); c = d.get('columns') or []
        if 'name' in c:
            a, b = c.index('name'), c.index('school')
            F += [(f, r[a], r[b]) for r in d.get('players') or [] if is_fake(r[a], r[b])]
    return F


fk = published_fakes()
try:   # v983: every player id ever published (tools/data/card_ids.json) must still show by name, or saved cards of it turn into blank 'Player' cards
    sys.path.insert(0, os.path.join(ROOT, 'tools', 'cards'))
    import card_ids
    for sp, k, n, sc in card_ids.missing()[:20]:
        flags.append('%s card id %s (%s, %s) no longer in the published data: saved cards of it show as Player (add it to the alias/gone data)' % (sp, k, n, sc))
except Exception as e:
    flags.append('card id check failed: %s' % e)
if fk: hard.append('%d fake player rows published, e.g. %s' % (len(fk), '; '.join('%s: %r (%s)' % x for x in fk[:5])))
H = {'ok': not hard, 'hard': hard, 'flags': flags,
     'rules': '99 only if earned (standard score rounds to 99) with 6+ games, at most 1 per 500 players per section (basketball 375), rounded up; '
              'no 6/8/9-man football; basketball games before Nov 1 dropped; listed positions win, estimates marked; fake/duplicate rows skipped',
     **out}
os.makedirs('ovr', exist_ok=True)
json.dump(H, open('ovr/health.json', 'w'), indent=1, sort_keys=True)
print('overall health:', 'OK' if not hard else 'HARD PROBLEMS', '| flags', len(flags))
for x in hard: print('HARD', x)
for x in flags[:40]: print('FLAG', x)
sys.exit(1 if hard else 0)
