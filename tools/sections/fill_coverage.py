"""Per-state coverage of what crawl_state.py --fill adds: head coaches, kick / punt returns, O-line pancake blocks, jersey numbers.
usage: python3 tools/sections/fill_coverage.py [ST ...]   (default: every state in data/sections/index.json except CA)
Reads data/sections/<id>.json, data/players/<id>.<sp>.json, data/rosters/<id>.<sp>.json. A section whose files are not in this
checkout (Storage-only and not filled yet) counts as 'no files'.
  coach%   schools with a head coach            ret%   11-man football teams with a played game and any kick or punt return line
  ol%      same teams with any pancake block    jersey%  players (football + basketball) with a jersey number (box score or roster)"""
import json, os, sys, collections
sys.path.insert(0, os.path.dirname(__file__))
from players import non11
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
J = lambda *p: os.path.join(ROOT, 'data', *p)
load = lambda p: json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None
idx = load(J('sections', 'index.json'))['sections']
want = {s.upper() for s in sys.argv[1:]}
by = collections.defaultdict(list)
for k, v in idx.items():
    if isinstance(v, dict) and v.get('state') and v['state'] != 'CA' and (not want or v['state'] in want):
        by[v['state']].append(k)
print('%-3s %4s %6s %7s %6s %5s %8s  %s' % ('st', 'secs', 'schools', 'coach%', 'ret%', 'ol%', 'jersey%', 'notes'))
for st in sorted(by):
    c = collections.Counter(); miss = []
    for sid in by[st]:
        d = load(J('sections', sid + '.json'))
        if not d:
            miss.append(sid); continue
        c['sch'] += len(d.get('schools') or []); c['coach'] += sum(1 for s in d.get('schools') or [] if s.get('coach'))
        big = {s['id'] for s in d.get('schools') or [] if not non11(s)}
        teams = {g[k] for g in d.get('games') or [] if g.get('sport') == 'fb' and g.get('hs') is not None for k in ('home_id', 'away_id') if g.get(k) in big}
        fb = load(J('players', sid + '.fb.json')) or {}
        c['teams'] += len(teams)
        c['ret'] += len(teams & {e.get('i') for e in (fb.get('returns') or {}).values()})
        c['ol'] += len(teams & {e.get('i') for e in (fb.get('ol') or {}).values()})
        for sp in ('fb', 'bb'):
            P = (fb if sp == 'fb' else load(J('players', sid + '.bb.json')) or {}).get('players') or {}
            R = (load(J('rosters', '%s.%s.json' % (sid, sp))) or {}).get('info') or {}
            c['pl'] += len(P); c['j'] += sum(1 for cid, e in P.items() if e.get('j') or (R.get(cid) or [''])[0])
    pc = lambda a, b: ('%5.0f%%' % (100.0 * c[a] / c[b])) if c[b] else '    -'
    print('%-3s %4d %6d %7s %6s %5s %8s  %s' % (st, len(by[st]), c['sch'], pc('coach', 'sch'), pc('ret', 'teams'), pc('ol', 'teams'), pc('j', 'pl'),
          ('no files: ' + ','.join(miss)) if miss else ''))
