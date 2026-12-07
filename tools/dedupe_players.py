"""One person, one player (owner, Dec 7 2026: "there are duplicate players (not two-way players), fix all of this").

MaxPreps gives some athletes two career ids, so they showed up twice at the same school. Same name + same school is ONE player unless
something says they are two people:
  - they are in the same game under two different class years, or
  - they are in the same game with a different number for the same stat and no class year shows they match, or
  - an initial-only name ('B. Williams') with no game that both entries have with the very same line.
Two-way cards are not duplicates: football San Diego entries are merged only within their own side (offense / defense / kicking).
Used by tools/sections/build_api.py (every section) and tools/fb_boxscores/merge.py (San Diego football).
Run this file to merge duplicates already in stats.js: python3 tools/dedupe_players.py [write]"""
import json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]', '', s)


def initial_only(name):
    t = (name or '').split()
    return len(t) == 2 and len(t[0].rstrip('.')) < 2


def same_person(name, class_a, class_b, lines_a, lines_b):
    """lines_*: {game: {stat: value}}"""
    shared = set(lines_a) & set(lines_b)
    if shared and class_a and class_b and class_a != class_b:
        return False
    if not (class_a and class_a == class_b):
        for g in shared:
            a, b = lines_a[g], lines_b[g]
            if any(a[k] and b[k] and a[k] != b[k] for k in set(a) & set(b)):
                return False
    if initial_only(name):
        return bool(shared) and all(lines_a[g] == lines_b[g] for g in shared)
    return True


def merge_section(pl, R):
    """pl: {career id: {n, s, i, g, t, gl: {game id: [date, opp, stats]}}}, R: {career id: [name, class, positions, school id]}.
    Changes pl (and R's entry for the kept id) in place. Returns {dropped id: kept id}."""
    groups, alias = {}, {}
    for cid, e in pl.items():
        groups.setdefault((norm(e.get('n')), e.get('i') or norm(e.get('s'))), []).append(cid)
    for ids in groups.values():
        if len(ids) < 2:
            continue
        ids.sort(key=lambda c: (-(pl[c].get('g') or 0), not (R.get(c) or ['', '', ''])[2], c))
        kept = []
        for cid in ids:
            e = pl[cid]
            r = R.get(cid) or ['', '', '', '']
            gl = e.get('gl') or {}
            for k in kept:
                m = pl[k]
                mr = R.get(k) or ['', '', '', '']
                mgl = m.get('gl') or {}
                if not same_person(e.get('n'), mr[1], r[1], {g: v[2] for g, v in mgl.items()}, {g: v[2] for g, v in gl.items()}):
                    continue
                t = dict(m.get('t') or {})
                for key, v in (e.get('t') or {}).items():
                    t[key] = round(t.get(key, 0) + v, 2)
                new_gl, repeats = dict(mgl), 0
                for g, v in gl.items():
                    if g not in new_gl:
                        new_gl[g] = v
                        continue
                    repeats += 1
                    st = dict(new_gl[g][2])
                    for key, n in v[2].items():
                        if st.get(key) and n:   # one game entered twice counts once (the larger number when they differ)
                            t[key] = round(t.get(key, 0) - min(st[key], n), 2)
                            st[key] = max(st[key], n)
                        elif n:
                            st[key] = n
                    new_gl[g] = [new_gl[g][0], new_gl[g][1], st]
                pl[k] = dict(m, t=t, gl=new_gl, g=max((m.get('g') or 0) + (e.get('g') or 0) - repeats, len(new_gl)))
                if cid in R or k in R:
                    R[k] = [mr[0] or r[0], mr[1] or r[1], mr[2] or r[2], mr[3] or r[3]]
                alias[cid] = k
                del pl[cid]
                break
            else:
                kept.append(cid)
    return alias


def merge_sd(D):
    """D: window.MAXPREPS of stats.js. Merges duplicate entries in place and records D['alias'] {old card key: key now} so saved cards
    and lineups keep working. Returns the list of (name, school, old key, new key)."""
    P = D['players']
    side = lambda p: 'K' if p['p'] == 'K' else 'D' if p['p'] == 'DEF' else 'O'
    lines = lambda p: {w: {i: v for i, v in enumerate(a) if v} for w, a in p['w'].items()}
    groups, drop, done = {}, set(), []
    for p in P:
        groups.setdefault((norm(p['n']), p['s'], side(p)), []).append(p)
    for G in groups.values():
        if len(G) < 2:
            continue
        G.sort(key=lambda p: (not p.get('tw'), -len(p['w']), len(p['id']), p['id']))   # keep the two-way card (it has a partner), then the longest log
        kept = []
        for p in G:
            for m in kept:
                if not same_person(p['n'], m.get('g'), p.get('g'), lines(m), lines(p)):
                    continue
                for w, a in p['w'].items():
                    b = m['w'].get(w, [])
                    n = max(len(a), len(b))
                    pad = lambda x: list(x) + [0] * (n - len(x))
                    m['w'][w] = [max(x, y) if x and y else x or y for x, y in zip(pad(a), pad(b))]
                m['w'] = dict(sorted(m['w'].items(), key=lambda t: int(t[0])))
                if p.get('gm'):
                    gm = m.setdefault('gm', {})
                    for w, L in p['gm'].items():
                        gm.setdefault(w, L)
                if not m.get('g') and p.get('g'):
                    m['g'] = p['g']
                alias = D.setdefault('alias', {})
                old, new = 'mp' + p['id'], 'mp' + m['id']
                for k, v in list(alias.items()):
                    if v == old:
                        alias[k] = new
                alias[old] = new
                alias[old + 'x'] = new
                drop.add(id(p))
                done.append((p['n'], p['s'], old, new))
                break
            else:
                kept.append(p)
    D['players'] = [p for p in P if id(p) not in drop]
    return done


def main():
    path = os.path.join(ROOT, 'stats.js')
    s = open(path, encoding='utf-8').read()
    i = s.index('window.MAXPREPS=') + len('window.MAXPREPS=')
    D, end = json.JSONDecoder().raw_decode(s, i)
    done = merge_sd(D)
    for row in done:
        print(*row, sep=' | ')
    print(len(done), 'duplicate entries merged')
    if 'write' in sys.argv and done:
        open(path, 'w', encoding='utf-8').write(s[:i] + json.dumps(D, separators=(',', ':'), ensure_ascii=False) + s[end:])
        print('written')


if __name__ == '__main__':
    main()
