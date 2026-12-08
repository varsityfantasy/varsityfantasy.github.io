"""Add the app's code files to the owner's Obsidian vault (v993 split) as linked notes + a canvas.

    python3 tools/obsidian/make_code_map.py ["/path/to/vault"]     (default: ~/Documents/Varsity Maps)

Writes (and only ever rewrites) these, so the owner's other notes are never touched:
  Code/<area>.md              one hub per area: which files, which agents and team own it
  Code/files/<file>.md        one note per css/ and js/ file: size, load order, what it holds, its functions
  Code/App shell (app.html).md
  5 Code map.canvas           every area as a box, its files inside, arrows in load order
It also adds a 'path:Code' colour to the graph and a line to 'Start here.md' (once). Run it again after big code moves.
"""
import json
import os
import re
import sys
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VAULT = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Documents/Varsity Maps')

# area: (keywords in the file name, agents, team, colour)
AREAS = [
    ('Core & page shell', ['core', 'head', 'base', 'display-fix', 'nav', 'dropdowns', 'school-pickers', 'pull-refresh', 'opening-animation', 'ads-start'], ['code-architect', 'ui-designer', 'performance-engineer'], 'Release & platform', '#2F6BFF'),
    ('Sections & schools', ['section', 'schools'], ['sections-engineer', 'roster-data-steward'], 'Data', '#5AD1A5'),
    ('Accounts & onboarding', ['auth', 'landing', 'tutorial', 'invites', 'guest', 'groups-profile', 'referrals'], ['backend-guardian', 'onboarding-designer', 'growth-marketer'], 'Accounts & backend', '#B48CFF'),
    ('Leagues & draft', ['roster', 'league', 'draft', 'budget', 'matchups', 'playoffs', 'standings', 'brackets', 'ratings'], ['leagues-engineer'], 'Football app', '#FFC23D'),
    ('Cards & packs', ['card', 'pack', 'bobblehead', 'portal', 'achievements', 'walkout', 'reveal'], ['cards-engineer'], 'Football app', '#FF7A52'),
    ('Locker, shop & Me', ['locker', 'shop', 'cosmetics', 'gifts', 'trophies', 'avatars', 'me-account', 'me-tab', 'player-sheet'], ['locker-shop-engineer', 'notifications-engineer'], 'Football app', '#FF9F1C'),
    ('Picks, sims & tokens', ['sim', 'props', 'slips', 'pickem', 'parlays', 'duos', 'rewards', 'fantasy-cup', 'items', 'daily-games', 'cup'], ['economy-guardian'], 'Growth & business', '#E8D44D'),
    ('Minigames & Bowl', ['field-goal', 'recruit', 'hoops', 'bowl', 'minigames'], ['bowl-qa-tester', 'balance-analyst'], 'Varsity Bowl', '#FF5D8F'),
    ('Scores & stats', ['scoreboard', 'stats', 'leaders', 'ranks', 'games', 'hub', 'teams-compare'], ['stats-ranks-engineer', 'scores-clerk', 'schedule-steward'], 'Data', '#4DC3FF'),
    ('Admin & owner dashboard', ['admin'], ['dashboard-analyst'], 'Release & platform', '#9AA7BD'),
]


def area_of(name):
    base = re.sub(r'^\d+-|\.(css|js)$', '', name)
    best = None
    for a in AREAS:
        for k in a[1]:
            if k in base and (best is None or len(k) > best[0]):
                best = (len(k), a)
    return (best[1] if best else AREAS[0])


def agent_note(slug, have):
    want = slug.replace('-', ' ').lower()
    for n in have:
        if n.lower() == want:
            return n
    return None


def main():
    shell = open(os.path.join(ROOT, 'app.html'), encoding='utf-8').read()
    files = re.findall(r'(?:href|src)="((?:css|js)/[\w.-]+\.(?:css|js))"', shell)
    agents = [f[:-3] for f in os.listdir(os.path.join(VAULT, 'Agents'))] if os.path.isdir(os.path.join(VAULT, 'Agents')) else []
    os.makedirs(os.path.join(VAULT, 'Code', 'files'), exist_ok=True)
    for old in os.listdir(os.path.join(VAULT, 'Code', 'files')):   # files that no longer exist
        if old.endswith('.md') and old[:-3] not in [os.path.basename(f) for f in files]:
            os.remove(os.path.join(VAULT, 'Code', 'files', old))
    info = []
    for i, f in enumerate(files):
        s = open(os.path.join(ROOT, f), encoding='utf-8').read()
        name = os.path.basename(f)
        a = area_of(name)
        kb = round(len(s.encode('utf-8')) / 1024)
        if f.endswith('.js'):
            names = [x or y for x, y in re.findall(r'^(?:async\s+)?function\s*\*?\s*([\w$]+)|^(?:const|let|var)\s+([\w$]+)\s*=', s, re.M)]
            m = re.match(r'\s*/\*\s*(.{10,160}?)(?:\*/|\n)', s)
            about = m.group(1).strip() if m else ''
            what = '**Functions and constants:** ' + (', '.join('`%s`' % n for n in names[:80]) + (' ...' if len(names) > 80 else '') if names else '(none at top level)')
        else:
            sels = re.findall(r'(?:^|[}\s,])\.([a-zA-Z][\w-]*)', re.sub(r'/\*.*?\*/', '', s, flags=re.S))
            pre = {}
            for x in sels:
                k = re.split(r'[-_]', x)[0]
                pre[k] = pre.get(k, 0) + 1
            about = ''
            what = '**Main class groups:** ' + ', '.join('`.%s*` (%d)' % (k, n) for k, n in sorted(pre.items(), key=lambda t: -t[1])[:16])
        info.append((f, name, a, kb))
        prev = os.path.basename(files[i - 1]) if i else None
        nxt = os.path.basename(files[i + 1]) if i + 1 < len(files) else None
        lines = ['---', 'tags: [code, %s]' % ('css' if f.endswith('.css') else 'js'), '---',
                 '# %s' % f, '']
        if about:
            lines += ['> ' + about, '']
        lines += ['Area: [[%s]] · %d KB · loads #%d of %d' % (a[0], kb, i + 1, len(files)), '',
                  what, '',
                  'Loads after: %s · before: %s' % ('[[%s]]' % prev if prev else '[[App shell (app.html)]]', '[[%s]]' % nxt if nxt else 'nothing (last)'), '',
                  'Open it: `~/varsity/%s` (find a function: `grep -n "function NAME" ~/varsity/%s`)' % (f, f)]
        open(os.path.join(VAULT, 'Code', 'files', name + '.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    # area hubs
    for a in AREAS:
        mine = [x for x in info if x[2] is a]
        ags = [agent_note(s, agents) for s in a[2]]
        lines = ['---', 'tags: [code, area]', '---', '# %s' % a[0], '',
                 'Team: [[%s]]' % a[3], '',
                 'Agents: ' + ', '.join('[[%s]]' % n for n in ags if n), '',
                 '## Files (%d, %d KB)' % (len(mine), sum(x[3] for x in mine))]
        lines += ['- [[%s]] (%d KB)' % (x[1], x[3]) for x in mine]
        lines += ['', 'Part of [[App shell (app.html)]].']
        open(os.path.join(VAULT, 'Code', a[0] + '.md'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    total = sum(x[3] for x in info)
    hub = ['---', 'tags: [code, lead]', '---', '# App shell (app.html)', '',
           'Since v993 the code is kept in small files so agents open only what they need. `app.html` is the %d KB page shell (page HTML, login library, iOS updater, `APP_BUILD`); it loads %d code files (%d KB) in order: %d CSS files, then %d JS files. Users still get ONE `index.html`: `tools/build_index.py` joins everything back into it.' % (
               round(len(shell.encode('utf-8')) / 1024), len(files), total, sum(1 for f in files if f.endswith('.css')), sum(1 for f in files if f.endswith('.js'))), '',
           'Agents open only the file they need, found through `docs/CODEMAP.md` (the same list as these notes).', '',
           '## Areas'] + ['- [[%s]]' % a[0] for a in AREAS] + ['', 'Basketball: `basketball.html` is generated from the built index.html by `tools/make_basketball.py`. See [[Basketball]].',
                                                             '', 'Rules: [[CLAUDE]] · Docs map: [[DOCMAP]]']
    open(os.path.join(VAULT, 'Code', 'App shell (app.html).md'), 'w', encoding='utf-8').write('\n'.join(hub) + '\n')

    # canvas: one group per area (3 per row), file nodes inside, load-order arrows
    nodes, edges = [], []
    nid = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())[:14] + '%08x' % zlib.crc32(s.encode())
    W, H, GAP = 300, 60, 14
    hub_id = 'shellhub0000'
    nodes.append({'id': hub_id, 'type': 'file', 'file': 'Code/App shell (app.html).md', 'x': -340, 'y': -520, 'width': 680, 'height': 300, 'color': '#FFC23D'})
    col_x = [-1500, -340, 820]
    col_y = [0, 0, 0]
    ids = {}
    for k, a in enumerate(AREAS):
        mine = [x for x in info if x[2] is a]
        c = k % 3
        gh = 110 + len(mine) * (H + GAP) + 20
        gx, gy = col_x[c], col_y[c]
        gid = 'grp' + nid(a[0])
        nodes.append({'id': gid, 'type': 'group', 'label': '%s (%d files, %d KB)' % (a[0], len(mine), sum(x[3] for x in mine)), 'x': gx, 'y': gy, 'width': 680, 'height': gh, 'color': a[4]})
        aid = 'area' + nid(a[0])
        nodes.append({'id': aid, 'type': 'file', 'file': 'Code/%s.md' % a[0], 'x': gx + 20, 'y': gy + 20, 'width': 640, 'height': 70, 'color': a[4]})
        edges.append({'id': 'e' + aid, 'fromNode': hub_id, 'toNode': aid, 'toEnd': 'arrow', 'color': a[4]})
        for j, x in enumerate(mine):
            fid = 'file' + nid(x[1])
            ids[x[1]] = fid
            nodes.append({'id': fid, 'type': 'file', 'file': 'Code/files/%s.md' % x[1], 'x': gx + 20 + (j % 2) * (W + 40), 'y': gy + 110 + (j // 2) * (H + GAP), 'width': W, 'height': H})
        rows = (len(mine) + 1) // 2
        nodes[-len(mine) - 2]['height'] = 110 + rows * (H + GAP) + 20 if mine else 120
        col_y[c] += (110 + rows * (H + GAP) + 20 if mine else 120) + 80
    json.dump({'nodes': nodes, 'edges': edges}, open(os.path.join(VAULT, '5 Code map.canvas'), 'w', encoding='utf-8'), indent=1)

    # graph colour for Code, Start here link (once each)
    gp = os.path.join(VAULT, '.obsidian', 'graph.json')
    if os.path.exists(gp):
        g = json.load(open(gp))
        cg = g.setdefault('colorGroups', [])
        if not any(x.get('query') == 'path:Code' for x in cg):
            cg.append({'query': 'path:Code', 'color': {'a': 1, 'rgb': 0xFF9F1C}})
            json.dump(g, open(gp, 'w'), indent=1)
    ip = os.path.join(VAULT, 'Docs', 'index.md')   # the old "big file" note: now the page shell
    if os.path.exists(ip):
        open(ip, 'w', encoding='utf-8').write('---\ntags: [doc]\n---\n# index.html\nThe football app users load: one file GENERATED (since v993) from app.html (%d KB shell) + css/ + js/. Edit those: see [[App shell (app.html)]] and the **5 Code map** canvas.\n\nGroup: Big files\n' % round(len(shell.encode('utf-8')) / 1024))
    sp = os.path.join(VAULT, 'Start here.md')
    if os.path.exists(sp):
        s = open(sp, encoding='utf-8').read()
        if '5 Code map' not in s:
            s = s.replace('- **4 Docs map**', '- **5 Code map**: the app\'s code files (v993 split), by area, with what each holds\n- **4 Docs map**', 1)
            s = s.replace('purple = teams.', 'purple = teams, orange = code.', 1)
            open(sp, 'w', encoding='utf-8').write(s)
    print('vault:', VAULT, '|', len(files), 'file notes,', len(AREAS), 'areas, canvas written')


if __name__ == '__main__':
    main()
