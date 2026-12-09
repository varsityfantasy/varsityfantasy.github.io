"""Write 'Work summary.md' in the owner's Obsidian vault: every change the owner (Zed) committed, newest day first,
one short bullet per change, taken from git history (the repo's history starts Dec 6 2026).

    python3 tools/obsidian/make_work_summary.py ["/path/to/vault"]     (default: ~/Documents/Varsity Maps)

make_vault.py runs it, so the note refreshes on every build. Bot commits (scores, stats) and other people's are left out.
"""
import os
import re
import subprocess
import sys
from collections import OrderedDict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _vaultio import open  # noqa: E402,A001  (written only when changed)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
VAULT = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Documents/Varsity Maps')
AUTHOR = 'Zed Hornby'
OBS = ('tools/obsidian/',)


def short(s):
    """'v1009: bets first on Props (and more detail)' -> ('v1009', 'Bets first on Props')."""
    m = re.match(r'(?:Claude )?(v\d+):\s*(.*)', s)
    ver, s = (m.group(1), m.group(2)) if m else ('', s)
    s = re.sub(r'\s*\([^)]*\)?', '', s).strip()          # drop bracketed detail
    if len(s) > 110 and len(re.split(r';\s', s)[0]) >= 40:   # first clause when long (if it says enough)
        s = re.split(r';\s', s)[0]
    if len(s) > 110:
        s = s[:107].rsplit(' ', 1)[0] + '...'
    return ver, s[:1].upper() + s[1:]


def main():
    out = subprocess.run(['git', 'log', '--no-merges', '--author=' + AUTHOR, '--format=@@%ad\t%s', '--date=format:%a %b %-d %Y', '--name-only'],
                         cwd=ROOT, capture_output=True, text=True).stdout
    days = OrderedDict()
    for chunk in out.split('@@')[1:]:
        head, *files = [l for l in chunk.splitlines() if l.strip()]
        day, _, subj = head.partition('\t')
        if files and all(f.startswith(OBS) for f in files) or re.search(r'^(Black hole map|Obsidian|Tooling)\b|Obsidian vault', subj):
            continue   # owner: work on the Obsidian vault itself is not app work
        days.setdefault(day, []).append(short(subj))
    n = sum(len(v) for v in days.values())
    lines = ['---', 'tags: [work, lead]', '---', '# Work summary',
             'Every change Zed shipped, newest first: one line each. Rebuilt from git on every build '
             '(history in git starts Dec 6 2026; Obsidian vault work, scores/stats bots and other people are left out).', '',
             '**%d changes over %d days**' % (n, len(days)), '']
    for day, items in days.items():
        lines += ['## %s (%d)' % (day, len(items))]
        lines += ['- %s%s' % ('**%s** ' % v if v else '', s) for v, s in items]
        lines.append('')
    open(os.path.join(VAULT, 'Work summary.md'), 'w', encoding='utf-8').write('\n'.join(lines))
    sp = os.path.join(VAULT, 'Start here.md')
    if os.path.exists(sp):
        s = open(sp, encoding='utf-8').read()
        if 'Work summary' not in s:
            open(sp, 'w', encoding='utf-8').write(s.rstrip('\n') + '\n\n**Work summary**: [[Work summary]] lists every change you shipped, by date.\n')
    print('Work summary: %d changes, %d days' % (n, len(days)))


if __name__ == '__main__':
    main()
