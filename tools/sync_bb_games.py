#!/usr/bin/env python3
"""Keep the San Diego basketball schedule (tools/data/bb_2627_games.txt) in step with the section crawl
(data/sections/san-diego.json, written twice a day by the 'Collect section data' workflow from MaxPreps team pages).

    python3 tools/sync_bb_games.py            show what would change
    python3 tools/sync_bb_games.py write      write it, then run python3 tools/make_basketball.py

Why (Dec 25): the schedule was copied from MaxPreps once on Nov 4 and only scores were added after that. It still held
placeholder games MaxPreps later dropped (Torrey Pines 'vs Wood' and 'vs Elsinore' every day of a holiday tournament),
missed games added since (Torrey Pines vs Eastside Catholic) and had no score for games the crawl already has.

What it does:
  1. Scores: every final in the crawl goes through tools/add_scores.py (same matching; a different score already in the
     file is a CONFLICT and stays as it is).
  2. Games with no score yet: a crawl game that is missing is added (with its tip-off time); a game in the file that the
     crawl does not have on that day (or the day either side) is removed, but only for San Diego teams the crawl covers,
     and never a game that has a score. A '0000' time gets the crawl's time.
Safety: step 2 is skipped when the crawl is more than 3 days old, and stops if it would remove over 40% of the open games."""
import datetime, json, os, sys, tempfile

H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
sys.path.insert(0, H)
import add_scores as A

CRAWL = os.path.join(R, 'data', 'sections', 'san-diego.json')
import re
PLACEHOLDER = re.compile(r'\b(tournament opponent|opponent|tba|tbd)\b', re.I)   # MaxPreps fills a tournament slot it doesn't know yet with these


def main(argv):
    write = 'write' in argv
    d = json.load(open(CRAWL, encoding='utf-8'))
    crawl = [g for g in d['games'] if g.get('sport') == 'bb' and g.get('date', '') >= '2026-11-01']

    # 1. scores, through add_scores.py
    lines = ['bb|%s|%s|%d|%s|%d|maxpreps section crawl' % (g['date'], g['home'], g['hs'], g['away'], g['as'])
             for g in crawl if g.get('hs') is not None and g.get('as') is not None and not g.get('forfeit')]
    if lines:
        f = tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False, encoding='utf-8')
        f.write('\n'.join(lines) + '\n'); f.close()
        import io, contextlib
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            A.main([f.name] + ([] if write else ['--dry-run']))
        os.unlink(f.name)
        out = buf.getvalue().split('\n')
        cnt = {}
        for ln in out:
            k = ln.split(' ', 1)[0]
            if k in ('ADDED', 'SCORED', 'CONFLICT', 'SKIPPED', 'BAD'):
                cnt[k] = cnt.get(k, 0) + 1
        print('scores: ' + (', '.join('%s %d' % kv for kv in sorted(cnt.items())) or 'nothing new'))
        for ln in out:
            if ln.startswith(('SCORED', 'ADDED')):
                print('  ' + ln)

    # 2. games with no score yet
    synced = datetime.datetime.fromisoformat(d['synced'].replace('Z', '+00:00'))
    if datetime.datetime.now(datetime.timezone.utc) - synced > datetime.timedelta(days=3):
        print('schedule: crawl is from %s, more than 3 days old: skipped' % d['synced'])
        return 0
    names, games = A.bb_load()
    sd = set(names)
    nms = A.Names(set(names) | {x for g in games for x in (g['h'], g['a'])}, A.load_aliases())
    fix = lambda n: nms.find(n) or n
    keys, covered, cg = set(), set(), {}
    for g in crawl:
        if g.get('state') == 'Date is TBA':
            continue
        h, a = fix(g['home']), fix(g['away'])
        if h == a or not ({h, a} & sd) or PLACEHOLDER.search(h + ' ' + a):
            continue
        dt = datetime.date.fromisoformat(g['date'])
        k = (dt, frozenset((h, a)))
        keys.add(k); covered |= {h, a} & sd
        tm = (g.get('time') or '').replace(':', '')[:4]
        cg.setdefault(k, (h, a, tm if '0600' <= tm else '0000'))   # MaxPreps gives some out-of-state tip-offs in another time zone (Lincoln 4:30 AM): show no time rather than a wrong one
    near = lambda dt, pair: any((dt + datetime.timedelta(days=o), pair) in keys for o in (-1, 0, 1))
    have = {(g['d'], frozenset((g['h'], g['a']))) for g in games}
    open_ = [g for g in games if g['hs'] is None]
    drop = [g for g in open_ if ({g['h'], g['a']} & covered) and not near(g['d'], frozenset((g['h'], g['a'])))]
    if open_ and len(drop) > 0.4 * len(open_):
        print('schedule: would remove %d of %d open games, too many: stopped' % (len(drop), len(open_)))
        return 1
    today = A.today_pacific()
    add, moved = [], 0
    for k, v in cg.items():
        if k[0] < today or k in have:
            continue
        # the same two teams a day before or after: the game moved, so move that line instead of adding a second one
        mv = [g for g in open_ if frozenset((g['h'], g['a'])) == k[1] and abs((g['d'] - k[0]).days) == 1 and (g['d'], k[1]) not in keys]
        if mv:
            g = mv[0]; g['d'] = k[0]; g['md'] = k[0].strftime('%m%d'); moved += 1
            if len(v[2]) == 4 and v[2] != '0000':
                g['hm'] = v[2]
            continue
        add.append((k, v))
    times = 0
    for g in open_:
        v = cg.get((g['d'], frozenset((g['h'], g['a']))))
        if g['hm'] == '0000' and v and len(v[2]) == 4 and v[2] != '0000':
            g['hm'] = v[2]; times += 1
    dropped = {id(g) for g in drop}
    games = [g for g in games if id(g) not in dropped]
    tok = lambda n: str(names.index(n)) if n in names else '~' + n
    for (dt, _), (h, a, hm) in add:
        games.append({'md': dt.strftime('%m%d'), 'hm': hm if len(hm) == 4 else '0000', 'ht': tok(h), 'at': tok(a),
                      'h': h, 'a': a, 'd': dt, 'hs': None, 'as': None})
    print('schedule: %d games added, %d moved to their new day, %d placeholders removed, %d tip-off times filled' % (len(add), moved, len(drop), times))
    for (dt, _), (h, a, hm) in sorted(add, key=lambda x: x[0][0]):
        print('  ADD    %s %s vs %s' % (dt, h, a))
    for g in drop:
        print('  REMOVE %s %s vs %s' % (g['d'], g['h'], g['a']))
    if write and (add or drop or times or moved):
        A.bb_save(names, games)
    print('written' if write else 'dry run (add "write" to save)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
