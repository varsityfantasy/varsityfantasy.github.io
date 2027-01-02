"""Counts of what a state holds, so a re-split can prove it lost nothing (owner Jan 2: never delete a player).
    python3 tools/sections/count_people.py ST [ST ...] > counts.json          before
    python3 tools/sections/count_people.py --check counts.json ST [ST ...]    after: exit 1 if any count went down
Per state: schools, games, and per sport the distinct player ids with stats, their game lines, and the distinct roster player ids."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def counts(st):
    idx = json.load(open(os.path.join(ROOT, 'data', 'sections', 'index.json'), encoding='utf-8'))['sections']
    sids = [k for k, v in idx.items() if isinstance(v, dict) and v.get('state') == st]
    c = {'schools': set(), 'games': set()}
    for sp in ('fb', 'bb'):
        c[sp + ' players'], c[sp + ' lines'], c[sp + ' roster'] = set(), set(), set()
    for sid in sids:
        p = os.path.join(ROOT, 'data', 'sections', sid + '.json')
        if os.path.exists(p):
            d = json.load(open(p, encoding='utf-8'))
            c['schools'] |= {s['id'] for s in d.get('schools', [])}
            c['games'] |= {g['id'] for g in d.get('games', [])}
        for sp in ('fb', 'bb'):
            for kind in ('players', 'rosters'):
                p = os.path.join(ROOT, 'data', kind, '%s.%s.json' % (sid, sp))
                if not os.path.exists(p):
                    continue
                for cid, e in (json.load(open(p, encoding='utf-8')).get('players') or {}).items():
                    if kind == 'players':
                        c[sp + ' players'].add(cid)
                        c[sp + ' lines'] |= {(cid, g) for g in (e.get('gl') or {})}
                    else:
                        c[sp + ' roster'].add(cid)
    return {k: len(v) for k, v in c.items()}, len(sids)


def main(a):
    if a and a[0] == '--check':
        before = json.load(open(a[1]))
        bad = 0
        for st in a[2:]:
            now, n = counts(st)
            lost = {k: (before[st][k], v) for k, v in now.items() if v < before[st][k]}
            print('%s: %d sections; %s%s' % (st, n, ', '.join('%s %d' % kv for kv in now.items()), ('  LOST: %s' % lost) if lost else ''))
            bad += bool(lost)
        return 1 if bad else 0
    json.dump({st: counts(st)[0] for st in a}, sys.stdout)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
