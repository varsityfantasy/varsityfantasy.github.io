#!/usr/bin/env python3
"""Kick vs punt return TDs for games where one player returned both and scored (the saved stats merge them into retTD). Used by special_ovr.py.
Reads only those box scores from MaxPreps (5 at a time), resumable. usage: ret_td_split.py -> tools/data/ret_td_split.json {game id: {player id: [kick TDs, punt TDs]}}"""
import glob, json, os, random, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, os.path.join(ROOT, 'tools', 'sections'))
import players as P
OUT = os.path.join(ROOT, 'tools', 'data', 'ret_td_split.json')


def read(g):
    try:
        html = urllib.request.urlopen(urllib.request.Request(P.box_url(g), headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read().decode('utf-8', 'replace')
        o = P.stats_obj(P.rsc_text(html))
    except Exception as e:
        return g['id'], None, str(e)
    finally:
        time.sleep(random.uniform(.8, 1.3))
    if not o: return g['id'], None, 'no stats on page'
    r = {}
    for St in (o.get('statsByTeamId') or {}).values():
        for grp in (St or {}).get('groups') or []:
            for sg in grp.get('subgroups') or []:
                if sg.get('name') != 'Touchdowns': continue
                for cid, name, N, C in P._rows(sg):
                    v = [int(P._num(C[N.index(c)]['value'])) if c in N else 0 for c in ('KickoffReturnedTDNum', 'PuntReturnedTDNum')]
                    if any(v): r[cid] = v
    return g['id'], r, None


def main():
    out = json.load(open(OUT)) if os.path.exists(OUT) else {}; todo = {}
    for f in glob.glob(os.path.join(ROOT, 'data', 'players', '*.fb.json')):
        d = json.load(open(f)); R = d.get('returns') or {}; need = set()
        for pid, e in R.items():
            gl = (d['players'].get(pid) or {}).get('gl') or {}
            need |= {gid for gid, x in e['gl'].items() if x[2][0] and x[2][3] and gid in gl and gl[gid][2].get('retTD') and gid not in out}
        if need:
            S = json.load(open(os.path.join(ROOT, 'data', 'sections', os.path.basename(f)[:-8] + '.json')))
            todo.update({g['id']: g for g in S['games'] if g['id'] in need and P.box_url(g)})
    print('%d box scores to read' % len(todo), flush=True); bad = 0
    with ThreadPoolExecutor(5) as ex:
        for n, f in enumerate(as_completed([ex.submit(read, g) for g in todo.values()]), 1):
            gid, r, err = f.result()
            if err: bad += 1; print('skip', gid, err, flush=True)
            else: out[gid] = r
            if n % 100 == 0: print(n, flush=True); json.dump(out, open(OUT, 'w'), separators=(',', ':'), sort_keys=True)
    json.dump(out, open(OUT, 'w'), separators=(',', ':'), sort_keys=True); print('done: %d games, %d skipped' % (len(out), bad))


if __name__ == '__main__':
    main()
