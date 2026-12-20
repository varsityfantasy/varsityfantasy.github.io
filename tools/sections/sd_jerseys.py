"""San Diego jersey numbers for the app (props cards print each player's number on his school jersey).

    python3 tools/sections/sd_jerseys.py

Reads the San Diego MaxPreps rosters (data/rosters/san-diego.<fb|bb>.json, written by rosters.py: info = {career id: [jersey, height, weight]})
and the app's San Diego players (stats.js for football, the MAXPREPS block baked into basketball.html for basketball), matches them by name
(and school when a name is on two rosters: each roster school is tied to the app school most of its unique names land on) and writes
jerseys.js = window.JERSEYS={fb:{'name|school': '8'}, bb:{...}} (lower-case keys; js/02-section-map-schools.js puts it on p.jn).
Refresh the rosters first:  rosters.py --sport fb|bb  (San Diego teams carry only a basketball address; football's is the same with /football/).
"""
import collections, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
nk = lambda x: re.sub(r'\s+', ' ', re.sub(r'[’‘`]', "'", str(x or '').strip().lower()))


def app_players(fn):
    s = open(os.path.join(ROOT, fn), encoding='utf-8').read()
    return json.JSONDecoder().raw_decode(s[s.index('window.MAXPREPS=') + 16:])[0]['players']


def match(sport, players):
    R = json.load(open(os.path.join(ROOT, 'data', 'rosters', 'san-diego.%s.json' % sport), encoding='utf-8'))
    info = R.get('info') or {}
    by = collections.defaultdict(list)   # name -> [(roster school id, jersey)]
    for cid, r in R['players'].items():
        j = str((info.get(cid) or [''])[0] or '').strip()
        if j.isdigit():
            by[nk(r[0])].append((r[3], str(int(j))))
    vote = collections.defaultdict(collections.Counter)   # roster school id -> app school votes, from names found once
    for p in players:
        c = by.get(nk(p['n']))
        if c and len({x[0] for x in c}) == 1:
            vote[c[0][0]][nk(p['s'])] += 1
    sch = {sid: v.most_common(1)[0][0] for sid, v in vote.items()}
    out = {}
    for p in players:
        c = [x for x in by.get(nk(p['n']), []) if sch.get(x[0]) == nk(p['s'])]
        if len({x[1] for x in c}) == 1:
            out[nk(p['n']) + '|' + nk(p['s'])] = c[0][1]
    # owner Dec 19 (kicker with no number): the crawled player files carry the MaxPreps number too (field j); use it where the roster match found none
    F = json.load(open(os.path.join(ROOT, 'data', 'players', 'san-diego.%s.json' % sport), encoding='utf-8'))
    pl = F.get('players', F); pl = pl if isinstance(pl, list) else list(pl.values())
    num = {nk(q['n']) + '|' + nk(q['s']): str(int(str(q['j']).strip())) for q in pl if str(q.get('j') or '').strip().isdigit()}
    for p in players:
        k = nk(p['n']) + '|' + nk(p['s'])
        if k not in out and k in num:
            out[k] = num[k]
        elif k not in out and re.match(r'^[A-Za-z]\. ', p['n']):   # the app shows some players as 'J. Nunez': one 'J... Nunez' on that school's file
            c = {v for kk, v in num.items() if kk.split('|')[1] == nk(p['s']) and kk.split('|')[0].split(' ')[-1] == nk(p['n']).split(' ')[-1] and kk.split('|')[0][0] == nk(p['n'])[0]}
            if len(c) == 1:
                out[k] = c.pop()
    return out, len({nk(p['n']) + '|' + nk(p['s']) for p in players})


def main():
    J = {}
    for sp, fn in (('fb', 'stats.js'), ('bb', 'basketball.html')):
        J[sp], n = match(sp, app_players(fn))
        print('%s: %d of %d San Diego players have a jersey number' % (sp, len(J[sp]), n))
    with open(os.path.join(ROOT, 'jerseys.js'), 'w', encoding='utf-8') as f:
        f.write('window.JERSEYS=' + json.dumps(J, sort_keys=True, ensure_ascii=False, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main()
