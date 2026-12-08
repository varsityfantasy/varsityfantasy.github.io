"""Clutter sweep (owner rule: no unused code, CSS, files or docs). REPORTS candidates; it deletes nothing.

    python3 tools/cleanup/sweep.py            (~1.5 min: the CSS check is slow)
    python3 tools/cleanup/sweep.py --fast     (skip the CSS check)

1. CSS: declarations overridden later and rules whose class/id is used nowhere (cssdead.py; apply with --apply there).
2. JS: top-level functions/consts that nothing references (jsdead.js on the built index.html; needs node).
3. Files: assets and root files that no code, config or doc mentions by name; tools/ scripts nothing mentions (FYI).
Names in tools/cleanup/keep.txt are skipped (things that look unused but must stay: add the reason there).
How to remove safely: see .claude/skills/clutter-sweep/SKILL.md.
"""
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.join(ROOT, 'tools', 'cleanup')
KEEP = {l.split('#')[0].strip() for l in open(os.path.join(HERE, 'keep.txt')) if l.split('#')[0].strip()}


def run(cmd, **k):
    return subprocess.run(cmd, cwd=HERE, capture_output=True, text=True, **k)


def css():
    r = run([sys.executable, 'cssdead.py'], env={**os.environ, 'CSSPLAN': os.path.join(HERE, '.cssplan.json')}, timeout=600)
    line = [l for l in r.stdout.splitlines() if l.startswith('rules ')]
    return line[-1] if line else 'cssdead.py failed: ' + (r.stderr or r.stdout)[-300:]


def js():
    node = shutil.which('node') or '/usr/local/bin/node'
    if not os.path.exists(node):
        return ['(skipped: node not installed)']
    if not os.path.isdir(os.path.join(HERE, 'node_modules', 'acorn')):
        return ['(skipped: run `cd tools/cleanup && npm install --no-save acorn acorn-walk` once)']
    r = run([node, 'jsdead.js'], timeout=300)
    out = r.stdout.strip().splitlines()
    names = re.findall(r'([\w$]+)\(\d+\)', out[-1]) if out else []
    return [n for n in names if n not in KEEP]


def files():
    tracked = subprocess.run(['git', 'ls-files'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
    # where references can live: code, config, docs, tools, agents/skills (not the big data folders)
    corpus_files = [f for f in tracked if f and re.match(r'(app\.html|sw\.js|manifest\.webmanifest|ota-files\.txt|[^/]+\.(js|css|md|html)$|css/|js/|native/|tools/|docs/|\.claude/|\.github/|api/|bowl|flyover)', f)
                    and not f.startswith(('logos/', 'data/', 'ovr/')) and os.path.getsize(os.path.join(ROOT, f)) < 4e6]
    text = {}
    for f in corpus_files:
        try:
            text[f] = open(os.path.join(ROOT, f), encoding='utf-8', errors='ignore').read()
        except OSError:
            pass
    big = '\n'.join(text.values())
    cand = [f for f in tracked if f and ('/' not in f or f.startswith(('icons/', 'fonts/', 'vendor/', 'ads/'))) and not f.startswith('.')]
    unused = [f for f in cand if os.path.basename(f) not in KEEP and big.count(os.path.basename(f)) <= (1 if f in text and os.path.basename(f) in text[f] else 0)]
    tools = [f for f in tracked if f.startswith('tools/') and f.endswith(('.py', '.js', '.sh')) and '/node_modules/' not in f]
    lonely = []
    for f in tools:
        b = os.path.basename(f)
        if b in KEEP:
            continue
        key = b.rsplit('.', 1)[0] if b.endswith('.py') else b   # python modules are imported by stem
        others = big.count(key) - text.get(f, '').count(key)
        if not others:
            lonely.append(f)
    return unused, lonely


def main():
    print('Clutter sweep (report only; nothing is deleted)\n')
    if '--fast' not in sys.argv:
        print('1. CSS:', css(), '\n   details: tools/cleanup/.cssplan.json; remove with `python3 tools/cleanup/cssdead.py --apply`')
    j = js()
    print('2. JS, unused top-level names:', ', '.join(j) if j else 'none')
    u, t = files()
    print('3. Files nothing mentions:', ', '.join(u) if u else 'none')
    print('   tools/ scripts nothing mentions (check before deleting; some are run by hand):', ', '.join(t) if t else 'none')


if __name__ == '__main__':
    main()
