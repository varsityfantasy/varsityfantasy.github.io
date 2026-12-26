"""Build (or refresh) the Varsity Obsidian vault from the repo: one command, same vault on every Mac.

    python3 tools/obsidian/make_vault.py ["/path/to/vault"] [--quiet]     (default: ~/Documents/Varsity Maps)

Then open that folder in Obsidian (Open folder as vault) and trust the community plugin when asked.
Makes: Agents/ (one note per .claude/agents file), Skills/, Teams/, Docs/, Code/ + '5 Code map' canvas
(make_code_map.py), Memory/ (make_memory_map.py: the real memory files), the black hole map plugin
(install_black_hole.py), graph colours, and 'Start here.md' (only if missing). New agents and skills appear on their
own; notes for removed ones are deleted. Notes are rewritten only when their text changed (the black hole map shows a
shooting star for every real change), so build_index.py runs this after every build on a Mac that has the vault.
The automatic run (--quiet) does nothing in a git worktree, so the vault always shows the main folder.
Only these generated notes are touched: the owner's own notes are never changed.
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _vaultio import open  # noqa: E402,A001  (notes are written only when changed)

ROOT = os.path.dirname(os.path.dirname(HERE))
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
VAULT = ARGS[0] if ARGS else os.path.expanduser('~/Documents/Varsity Maps')
QUIET = '--quiet' in sys.argv
LEAD = 'executive-agent'

TEAMS = {   # team -> agents (file names); an agent missing here goes to 'Other'
    'Accounts & backend': ['backend-guardian', 'notifications-engineer', 'dashboard-analyst'],
    'Basketball': ['basketball-engineer'],
    'Data': ['scores-clerk', 'schedule-steward', 'roster-data-steward', 'stats-data-steward', 'ovr-analyst', 'sections-engineer'],
    'Football app': ['ui-designer', 'brand-designer', 'cards-engineer', 'locker-shop-engineer', 'leagues-engineer',
                     'stats-ranks-engineer', 'economy-guardian', 'onboarding-designer', 'accessibility-small-phones'],
    'Growth & business': ['growth-marketer', 'partnerships-drafter', 'legal-prep-assistant'],
    'Quality': ['qa-tester', 'bowl-qa-tester', 'memory-steward'],
    'Release & platform': ['release-manager', 'ios-engineer', 'performance-engineer', 'code-architect'],
    'Varsity Bowl': ['kicking-engineer', 'run-game-engineer', 'pass-game-engineer', 'defense-ai-engineer',
                     'playbook-designer', 'roster-builder', 'balance-analyst', 'bowl-camera-hud'],
}
ORDER = ['Varsity Bowl', 'Football app', 'Data', 'Basketball', 'Accounts & backend', 'Release & platform', 'Quality', 'Growth & business']
DOCS = [   # note name, what it is, group
    ('API', 'Read-only public API', 'Background'), ('CLAUDE', 'Rules, workflow, owner preferences', 'Read first'),
    ('DOCMAP', 'Index of every doc and big file', 'Read first'), ('HANDOVER', 'Catch-up for a fresh session', 'Read first'),
    ('HISTORY', 'One note per version: why things are how they are', 'Background'),
    ('NOTES', 'Accounts, basketball rules, MaxPreps, marketing', 'Background'),
    ('ROUTING', 'Which agent fixes which problem', 'Read first'), ('SCORES_TASK', 'Daily scores scheduled task', 'Background'),
    ('basketball', 'Generated from index.html, never edit', 'Big files'), ('games', 'Schedules', 'Big files'),
    ('index', 'The football app users load: one file GENERATED (since v993) from app.html (21 KB shell) + css/ + js/. Edit those: see [[App shell (app.html)]] and the **5 Code map** canvas.', 'Big files'), ('ovr', 'Player overalls (generated)', 'Big files'),
    ('stats', 'Football box-score stats', 'Big files'), ('varsity-bowl', 'The Varsity Bowl game: one file BUILT by tools/gridiron/build_bowl.py from tools/gridiron/bowl.html (CSS/HTML) + tools/gridiron/src/*.js (12 game-code files, split Dec 16). Edit those, never this file; docs/CODEMAP.md lists which file holds each function.', 'Big files'),
]
FILE_OF = {'API': 'docs/API.md', 'DOCMAP': 'docs/DOCMAP.md', 'HANDOVER': 'docs/HANDOVER.md', 'HISTORY': 'docs/HISTORY.md',
           'NOTES': 'docs/NOTES.md', 'ROUTING': 'docs/ROUTING.md', 'SCORES_TASK': 'docs/SCORES_TASK.md', 'CLAUDE': 'CLAUDE.md',
           'basketball': 'basketball.html', 'games': 'games.js', 'index': 'index.html', 'ovr': 'ovr.js', 'stats': 'stats.js',
           'varsity-bowl': 'tools/gridiron/varsity-bowl.html'}
SPECIAL = {'qa': 'QA', 'ovr': 'OVR', 'ios': 'IOS', 'ui': 'UI', 'ai': 'AI', 'hud': 'HUD'}
COLORS = [('tag:#lead', 0xFFC13D), ('path:Teams', 0xB48CFF), ('path:Agents', 0x5AA8FF), ('path:Skills', 0x4FE0A5),
          ('path:Docs', 0xFF6B6B), ('path:Code', 0xFFA01C), ('path:Memory', 0x2EC4B6)]


def title(agent):
    """qa-tester -> 'QA tester', defense-ai-engineer -> 'Defense AI engineer'."""
    w = agent.split('-')
    w = [SPECIAL.get(x, x) for x in w]
    return (w[0][:1].upper() + w[0][1:] + ' ' + ' '.join(w[1:])).strip()


def front(path):
    """Frontmatter fields + body of a .claude agent/skill file."""
    s = open(path, encoding='utf-8').read()
    m = re.match(r'---\n(.*?)\n---\n?(.*)', s, re.S)
    if not m:
        return {}, s
    meta = {}
    for line in m.group(1).split('\n'):
        k, _, v = line.partition(':')
        if v:
            meta[k.strip()] = v.strip().strip('"')
    return meta, m.group(2)


def short(desc):
    return re.sub(r'\s*Use when the task touches this area; skip otherwise\.?$', '', desc).strip()


def reads(body):
    """Extra notes an agent reads: the big files and the app shell its instructions name."""
    out = ['[[%s]]' % n for n, _, g in DOCS if g == 'Big files' and os.path.basename(FILE_OF[n]) in body]
    return out + (['[[App shell (app.html)]]'] if 'app.html' in body else [])


def note(rel, lines):
    p = os.path.join(VAULT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write('\n'.join(lines).rstrip('\n') + '\n')
    return p


def prune(folder, wanted, tag):
    """Delete generated notes (tagged `tag`) in folder whose agent/skill no longer exists."""
    d = os.path.join(VAULT, folder)
    for n in os.listdir(d) if os.path.isdir(d) else []:
        p = os.path.join(d, n)
        if n.endswith('.md') and n[:-3] not in wanted:
            head = open(p, encoding='utf-8').read(80)
            if re.match(r'---\ntags: \[%s[\],]' % tag, head):
                os.remove(p)


def config():
    ob = os.path.join(VAULT, '.obsidian')
    os.makedirs(ob, exist_ok=True)
    gp = os.path.join(ob, 'graph.json')
    g = json.load(open(gp)) if os.path.exists(gp) else {'showArrow': True, 'nodeSizeMultiplier': 1.4}
    cg = g.setdefault('colorGroups', [])
    for q, rgb in COLORS:
        if not any(x.get('query') == q for x in cg):
            cg.append({'query': q, 'color': {'a': 1, 'rgb': rgb}})
    json.dump(g, open(gp, 'w'), indent=1)   # appearance.json: install_black_hole.py


def main():
    config()
    adir, sdir = os.path.join(ROOT, '.claude', 'agents'), os.path.join(ROOT, '.claude', 'skills')
    skills = {}
    for n in sorted(os.listdir(sdir)):
        f = os.path.join(sdir, n, 'SKILL.md')
        if os.path.isfile(f):
            skills[n] = short(front(f)[0].get('description', ''))
    agents = {}
    for n in sorted(os.listdir(adir)):
        if n.endswith('.md'):
            meta, body = front(os.path.join(adir, n))
            a = n[:-3]
            agents[a] = (short(meta.get('description', '')), body, sorted(s for s in skills if re.search(r'(?<![\w-])%s(?![\w-])' % re.escape(s), body)))
    team_of = {a: t for t, l in TEAMS.items() for a in l}
    teams = {t: [a for a in l if a in agents] for t, l in TEAMS.items()}
    other = [a for a in agents if a != LEAD and a not in team_of]
    if other:
        teams['Other'] = other
    names = [t for t in ORDER if teams.get(t)] + [t for t in teams if t not in ORDER and teams[t]]
    mem = lambda a: 'Memory: [[Memory/Agent memory/%s/MEMORY|%s memory]] · [[Memory hub]]' % (a, a)   # noqa: E731

    used_by = {s: [] for s in skills}
    for a, (desc, body, sk) in agents.items():
        if a == LEAD:
            lines = ['---', 'tags: [agent, lead]', '---', '# ' + title(a), desc, '',
                     'Runs: ' + ', '.join('[[%s]]' % t for t in names), '', 'Reads: [[ROUTING]], [[DOCMAP]], [[CLAUDE]]', mem(a)]
        else:
            t = team_of.get(a, 'Other')
            lines = ['---', 'tags: [agent]', '---', '# ' + title(a), desc, '', 'Team: [[%s]]' % t, '']
            if sk:
                lines.append('Skills: ' + ', '.join('[[%s]]' % s for s in sk))
            lines += ['Reads: ' + ', '.join(['[[CLAUDE]]', '[[DOCMAP]]'] + reads(body)), mem(a)]
        for s in sk:
            used_by[s].append(title(a))
        note('Agents/%s.md' % title(a), lines)
    for s, desc in skills.items():
        lines = ['---', 'tags: [skill]', '---', '# ' + s, desc]
        if used_by[s]:
            lines += ['', 'Used by: ' + ', '.join('[[%s]]' % x for x in used_by[s])]
        note('Skills/%s.md' % s, lines)
    for t in names:
        note('Teams/%s.md' % t, ['---', 'tags: [team]', '---', '# ' + t, 'Led by [[%s]].' % title(LEAD), ''] + ['- [[%s]]' % title(a) for a in teams[t]])
    for n, desc, grp in DOCS:
        if os.path.exists(os.path.join(ROOT, FILE_OF[n])):
            note('Docs/%s.md' % n, ['---', 'tags: [doc]', '---', '# ' + FILE_OF[n], desc, '', 'Group: ' + grp])
    prune('Agents', {title(a) for a in agents}, 'agent')
    prune('Skills', set(skills), 'skill')
    prune('Teams', set(names), 'team')

    sp = os.path.join(VAULT, 'Start here.md')
    if not os.path.exists(sp):
        note('Start here.md', ['---', 'tags: [home]', '---', '# Varsity maps', '',
                               '- **Black hole map**: the icon in the left ribbon (or Cmd+P, "black hole"). Every folder is a cluster of stars; '
                               'a white shooting star flies when something really happens: a note or repo file changes or opens, an agent reads or edits, a teammate pushes.',
                               '- **5 Code map** (left sidebar): the app\'s code files by area, with what each holds.',
                               '- **Graph view** (Cmd+G): the web of everything. Gold = executive, blue = agents, green = skills, red = docs, purple = teams, orange = code, teal = memory.',
                               '', '[[%s]]' % title(LEAD)])
    for script in ('make_code_map.py', 'make_memory_map.py', 'make_work_summary.py', 'install_black_hole.py'):
        r = subprocess.run([sys.executable, os.path.join(HERE, script), VAULT], cwd=ROOT, capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit('%s failed:\n%s' % (script, r.stderr[-2000:]))
    if not QUIET:
        print('vault ready: %s | %d agents, %d skills, %d teams, %d docs. Open it in Obsidian: Open folder as vault.'
              % (VAULT, len(agents), len(skills), len(names), len(DOCS)))


if __name__ == '__main__':
    if QUIET and os.path.isfile(os.path.join(ROOT, '.git')):   # a git worktree: building there must not re-point the owner's vault at it
        sys.exit()
    main()
