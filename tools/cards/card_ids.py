"""Card id registry (v983, owner Dec 7: "fix the unidentified cards"; no saved card may turn into a blank 'Player' card).

Every player id the app has published (football stats.js, basketball basketball.html) is kept in tools/data/card_ids.json
{sport: {key: [name, school, pos]}}, append-only. A saved card stores only the key ('pc:mp4016'), so a key that later drops out of the
published data (roster refresh, renamed/merged player) would show as 'Player'. Users' cards are in Supabase, which CI cannot read, so this
registry stands in for "every key a card could hold".

- make_basketball.py: before writing, every registered basketball key that the new build no longer has becomes an alias (same school and
  name still on a roster under another id -> tools/data/bb_id_alias.json) or a gone player (tools/data/bb_gone_extra.json); after writing it
  registers the new keys of both sports (update()).
- tools/ovr/health.py: lists registered keys that no longer resolve (missing()) as a flag in ovr/health.json.
- python3 tools/cards/card_ids.py         prints keys that no longer resolve (exit 1 if any)
- Fake rows (tools/fake_players.py) are never registered: they are team totals, not players (v979).
Only checks what CI can see. To check every card users really own, run tools/cards/owned_scan.py (needs a Supabase export).
"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from fake_players import is_fake  # noqa: E402
REG = os.path.join(ROOT, 'tools', 'data', 'card_ids.json')
SRC = {'fb': 'stats.js', 'bb': 'basketball.html'}


def maxpreps(sp, text=None):
    t = text if text is not None else open(os.path.join(ROOT, SRC[sp]), encoding='utf-8').read()
    return json.JSONDecoder().raw_decode(t[t.index('window.MAXPREPS=') + 16:])[0]


def resolvable(m):
    """keys the app can show by name: players + gone + alias (an alias counts only if its target resolves)"""
    k = {'mp' + str(p['id']): [p.get('n') or '', p.get('s') or '', p.get('p') or ''] for p in m.get('players', [])}
    for g, v in (m.get('gone') or {}).items():
        k.setdefault(g, [v[0], v[1], v[2] if len(v) > 2 else ''])
    for a, b in (m.get('alias') or {}).items():
        if b in k:
            k.setdefault(a, k[b])
    return k


def load():
    try:
        return json.load(open(REG, encoding='utf-8'))
    except (OSError, ValueError):
        return {'fb': {}, 'bb': {}}


def update(mps):
    """mps: {sport: MAXPREPS dict}. Adds keys not registered yet (never removes). Returns the number added."""
    reg, n = load(), 0
    for sp, m in mps.items():
        r = reg.setdefault(sp, {})
        for k, v in resolvable(m).items():
            if k not in r and v[0] and not is_fake(v[0], v[1]):
                r[k] = v
                n += 1
    if n:
        json.dump({sp: dict(sorted(reg[sp].items())) for sp in sorted(reg)}, open(REG, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
        open(REG, 'a').write('\n')
    return n


def missing(mps=None):
    """[(sport, key, name, school)] registered but no longer shown by name"""
    reg, out = load(), []
    for sp in ('fb', 'bb'):
        if not os.path.exists(os.path.join(ROOT, SRC[sp])):
            continue
        have = resolvable((mps or {}).get(sp) or maxpreps(sp))
        out += [(sp, k, v[0], v[1]) for k, v in sorted((reg.get(sp) or {}).items()) if k not in have]
    return out


if __name__ == '__main__':
    miss = missing()
    for x in miss[:40]:
        print('NOT RESOLVABLE %s %s %s (%s)' % x)
    print('card ids: %d registered, %d no longer resolve' % (sum(len(v) for v in load().values()), len(miss)))
    sys.exit(1 if miss else 0)
