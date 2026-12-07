#!/usr/bin/env python3
"""Rewrites tools/data/bb_2627_rosters.txt from the daily roster collector (data/rosters/san-diego.bb.json, MaxPreps).

  #slug|name,grade(9-12),positions;...   the school's real 2026-27 roster (as posted on MaxPreps)
  @slug|name,grade(9-12),positions;...   no 2026-27 roster posted yet: last season's MaxPreps roster, seniors out, one class up

A blank class is filled from the previous file, then the player's 2026-27 box scores, then last season's class + 1.
Junk rows ('null Player #2', 'Leo Lastname') and the same player listed twice ('Josh Chang' / 'Joshua Chang') are dropped.
Run: python3 tools/refresh_bb_rosters.py   then   python3 tools/make_basketball.py
"""
import collections, difflib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import make_basketball as MB  # noqa: E402

G = {'Fr.': 9, 'So.': 10, 'Jr.': 11, 'Sr.': 12}


def same(a, b):
    """two roster names that are the same player (typo / short first name)"""
    ka, kb = MB.nkey(a), MB.nkey(b)
    if ka == kb or difflib.SequenceMatcher(None, ka, kb).ratio() > .9:
        return True
    wa, wb = a.lower().split(), b.lower().split()
    return len(wa) > 1 and len(wb) > 1 and wa[-1] == wb[-1] and (wa[0].startswith(wb[0]) or wb[0].startswith(wa[0])) and min(len(wa[0]), len(wb[0])) >= 3


def main():
    sch = json.load(open(os.path.join(ROOT, 'data', 'sections', 'san-diego.json')))['schools']
    sid = {}
    for s in sch:
        for u in (s.get('urls') or {}).values():   # any sport's link has the same school slug (the bb link is sometimes missing)
            m = re.search(r'/ca/[^/]+/([^/]+)/[a-z-]+/', u or '')
            if m:
                sid.setdefault(m.group(1), s['id'])
    store = json.load(open(os.path.join(ROOT, 'data', 'rosters', 'san-diego.bb.json')))['players']
    by = collections.defaultdict(list)
    for v in store.values():
        by[v[3]].append(v)
    real = MB.load_real()
    prev = MB.load_rosters_2627()
    # class from this season's box scores
    box = collections.defaultdict(dict)
    team = None
    for ln in open(MB.BOX_FILE, encoding='utf-8').read().split('\n'):
        if ln.startswith('#'):
            team = ln[1:].split('|')[1]
        elif ln.strip() and not ln.startswith('//') and team:
            f = ln.split('|')
            if f[1] in ('Fr', 'So', 'Jr', 'Sr'):
                box[team][MB.nkey(' '.join(f[0].split('-')))] = {'Fr': 9, 'So': 10, 'Jr': 11, 'Sr': 12}[f[1]]
    out = ['# Real 2026-27 boys basketball rosters (MaxPreps, via the daily roster collector; written by tools/refresh_bb_rosters.py).',
           '# #slug|name,grade(9-12),positions;...  = posted 2026-27 roster.  @slug|... = none posted yet: last season\'s roster, seniors out, one class up.']
    n = collections.Counter()
    for t in real:
        pl = by.get(sid.get(t['slug']), [])
        cur = [p for p in pl if len(p) == 4]
        rows = cur or [p for p in pl if len(p) > 4]
        if not rows:
            n['none'] += 1
            continue
        pk = {MB.nkey(r['n']): r['g'] + 8 for r in prev.get(t['slug'], []) if r['g']}
        lk = {MB.nkey(x['n']): x['g'] for x in t['rows'] if x['g']}
        bk = box.get(t['name'], {})
        kept = []
        for p in rows:
            nm = MB.clean_name(p[0])
            if MB.is_fake(nm) or re.search(r'\blast ?name\b', nm, re.I):   # the shared fake-row rule (tools/fake_players.py)
                n['junk'] += 1
                continue
            g = G.get(p[1], 0)
            if not g:
                k = MB.nkey(nm)
                g = pk.get(k) or bk.get(k) or (lk[k] + 9 if lk.get(k) in (1, 2, 3) else 0)
                n['filled' if g else 'blank'] += 1
            dup = next((q for q in kept if same(q[0], nm)), None)
            if dup:
                n['dup'] += 1
                if not dup[1] and g:
                    dup[1] = g
                continue
            kept.append([nm, g, p[2] or ''])
        n['cur' if cur else 'ly'] += 1
        n['players'] += len(kept)
        out.append(('#' if cur else '@') + t['slug'] + '|' + ';'.join('%s,%s,%s' % (a.replace(',', ' ').replace(';', ' '), g or '', pos) for a, g, pos in kept))
    open(MB.ROSTERS_FILE, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('rosters: %(cur)d schools posted, %(ly)d from last season, %(none)d none; %(players)d players; '
          '%(filled)d blank classes filled, %(blank)d still blank, %(dup)d duplicates and %(junk)d junk rows dropped' % n)


if __name__ == '__main__':
    main()
