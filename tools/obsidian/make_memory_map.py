"""Show the agents' memory in the owner's Obsidian vault, as the REAL files (edits in Obsidian change what agents load).

    python3 tools/obsidian/make_memory_map.py ["/path/to/vault"]     (default: ~/Documents/Varsity Maps)

Makes, in the vault:
  Memory/Agent memory   -> link (symlink) to this repo's .claude/agent-memory (one MEMORY.md per agent + TEAM.md)
  Memory/Claude main memory -> link to the main Claude session's memory folder (if it exists on this Mac)
  Memory/Memory hub.md  every agent: its memory, how many lessons, last change; team lessons first
  a 'Memory: ...' line in each Agents/<agent>.md note, a line in 'Start here.md', a 'path:Memory' graph colour.
Only these are written, so the owner's other notes are never touched. Run it again after agents learn a lot.
Edits made in Obsidian are files in the repo: commit them with the next change (.claude/agent-memory).
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _vaultio import open  # noqa: E402,A001  (notes are written only when changed)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VAULT = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Documents/Varsity Maps')
MEM = os.path.join(ROOT, '.claude', 'agent-memory')
def _main_memory():
    """This Mac's main Claude session memory for Varsity: a ~/.claude/projects/*/memory folder whose project is the repo
    or the folder Varsity sessions run in (Downloads on the owner's Mac)."""
    base = os.path.expanduser('~/.claude/projects')
    if not os.path.isdir(base):
        return ''
    dirs = [d for d in os.listdir(base) if os.path.isfile(os.path.join(base, d, 'memory', 'MEMORY.md'))]
    for want in ('varsity', 'Downloads'):
        for d in dirs:
            if want.lower() in d.lower():
                return os.path.join(base, d, 'memory')
    return ''


MAIN = _main_memory()


def link(target, name):
    p = os.path.join(VAULT, 'Memory', name)
    if os.path.islink(p) and os.readlink(p) != target:
        os.remove(p)
    if not os.path.lexists(p) and os.path.isdir(target):
        os.symlink(target, p)


def lessons(path):
    try:
        return sum(1 for l in open(path, encoding='utf-8') if l.startswith('- '))
    except OSError:
        return 0


def last_change(path):
    r = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', path], cwd=ROOT, capture_output=True, text=True)
    return r.stdout.strip() or 'not committed yet'


def title(agent):
    """The vault note name for an agent (e.g. qa-tester -> 'QA tester'), matched to the existing note's spelling."""
    t = agent.replace('-', ' ').capitalize()
    d = os.path.join(VAULT, 'Agents')
    for n in (os.listdir(d) if os.path.isdir(d) else []):
        if n.lower() == t.lower() + '.md':
            return n[:-3]
    return t


def main():
    os.makedirs(os.path.join(VAULT, 'Memory'), exist_ok=True)
    link(MEM, 'Agent memory')
    if MAIN:
        link(MAIN, 'Claude main memory')
    agents = sorted(d for d in os.listdir(MEM) if os.path.isfile(os.path.join(MEM, d, 'MEMORY.md')))
    topics = sorted(f[:-3] for f in os.listdir(os.path.join(MEM, 'team')) if f.endswith('.md')) if os.path.isdir(os.path.join(MEM, 'team')) else []
    rows = []
    for a in agents:
        f = os.path.join(MEM, a, 'MEMORY.md')
        rows.append((lessons(f), a, last_change(f)))
    rows.sort(key=lambda r: (-r[0], r[1]))
    hub = ['---', 'tags: [memory, lead]', '---', '# Memory hub', '',
           'What the agents have learned, so they never start from scratch. Each agent loads its own memory file at the start of every job '
           'and adds 1-2 line lessons when it learns something durable (an owner correction, a trap, a fix that worked).',
           'These are the real files from the repo: **edit or delete a lesson here and the agent sees the change**. '
           'They are saved in the repo with the next change an agent ships.', '',
           '## Team lessons (all agents)', 'Index: [[Memory/Agent memory/TEAM|TEAM]] (every agent reads it, then only the topics its job needs).', ''] + ['- [[Memory/Agent memory/team/%s|%s]] (%d)' % (t, t.capitalize(), lessons(os.path.join(MEM, 'team', t + '.md'))) for t in topics] + ['',
           '## Each agent (%d lessons in all)' % sum(r[0] for r in rows), '',
           '| Agent | Memory | Lessons | Last saved |', '|---|---|---|---|']
    hub += ['| [[%s]] | [[Memory/Agent memory/%s/MEMORY\\|%s memory]] | %d | %s |' % (title(a), a, a, n, d) for n, a, d in rows]
    if MAIN and os.path.isdir(MAIN):
        hub += ['', '## Main Claude session', 'What the chat session remembers about you and how you like to work: [[Memory/Claude main memory/MEMORY|Main memory index]].']
    hub += ['', 'Rules every agent reads: [[CLAUDE]] · Code: [[App shell (app.html)]]']
    open(os.path.join(VAULT, 'Memory', 'Memory hub.md'), 'w', encoding='utf-8').write('\n'.join(hub) + '\n')

    for a in agents:   # link each agent note to its memory
        p = os.path.join(VAULT, 'Agents', title(a) + '.md')
        if not os.path.exists(p):
            continue
        s = open(p, encoding='utf-8').read()
        line = 'Memory: [[Memory/Agent memory/%s/MEMORY|%s memory]] · [[Memory hub]]' % (a, a)
        if 'Memory: [[Memory/Agent memory/' not in s:
            open(p, 'w', encoding='utf-8').write(s.rstrip('\n') + '\n' + line + '\n')

    sp = os.path.join(VAULT, 'Start here.md')
    if os.path.exists(sp):
        s = open(sp, encoding='utf-8').read()
        if 'Memory hub' not in s:
            s = s.rstrip('\n') + '\n\n**Memory**: [[Memory hub]] shows what every agent has learned (real files: edit them here).\n'
            open(sp, 'w', encoding='utf-8').write(s)
    gp = os.path.join(VAULT, '.obsidian', 'graph.json')
    if os.path.exists(gp):
        g = json.load(open(gp))
        cg = g.setdefault('colorGroups', [])
        if not any(x.get('query') == 'path:Memory' for x in cg):
            cg.append({'query': 'path:Memory', 'color': {'a': 1, 'rgb': 0x2EC4B6}})
            json.dump(g, open(gp, 'w'), indent=1)
    print('vault:', VAULT, '|', len(agents), 'agent memories,', sum(r[0] for r in rows), 'lessons, hub written')


if __name__ == '__main__':
    main()
