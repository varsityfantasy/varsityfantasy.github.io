"""Move edits made to an OLD single-file index.html (before the v993 split) into the split css/ + js/ files.

    python3 tools/port_old_edit.py <your-old-index.html> [--base REV]     (from the repo root, after `git pull`)

Use it when you changed index.html in a copy made before the split (or git refused your push because index.html was
split). It finds the version your copy started from (its APP_BUILD), does a 3-way merge of your changes into today's
code (git merge-file), writes the result into app.html + css/*.css + js/*.js and rebuilds index.html. If your change overlaps
something that changed since, it stops, writes nothing and prints the conflicting lines.
--base REV: the commit your copy started from (default: found from your copy's APP_BUILD).
Afterwards: review `git diff`, then ship as usual (ship-release skill). APP_BUILD is left as it is now; bump.py bumps it.
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import appsrc  # noqa: E402

AB_LINE = re.compile(r"\nconst APP_BUILD='[^']*';\n")
AB_SHELL = re.compile(r"<script>const APP_BUILD='[^']*';</script>\n")


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def base_for(build):
    """The old single-file index.html whose APP_BUILD equals `build`."""
    for h in git('log', '--format=%H', '--', 'index.html').split():
        try:
            s = git('show', h + ':index.html')
        except subprocess.CalledProcessError:
            continue
        if 'src="js/' in s or '/*@file ' in s:
            continue
        m = re.search(r"const APP_BUILD='([^']*)'", s)
        if m and m.group(1) == build:
            return h, s
    return None, None


def main():
    args = sys.argv[1:]
    rev = None
    if '--base' in args:
        i = args.index('--base'); rev = args[i + 1]; del args[i:i + 2]
    if len(args) != 1:
        sys.exit(__doc__)
    theirs = open(args[0], encoding='utf-8', newline='').read()
    if '/*@file ' in theirs:
        sys.exit('That file is a built v993+ index.html: just run python3 tools/build_index.py (it merges edits made to index.html).')
    if 'src="js/' in theirs:
        sys.exit('That file is already the split shell: edit the css/ and js/ files directly.')
    m = re.search(r"const APP_BUILD='([^']*)'", theirs)
    if not m:
        sys.exit('No APP_BUILD in that file.')
    h, base = (rev, git('show', rev + ':index.html')) if rev else base_for(m.group(1))
    if base == theirs:
        sys.exit('Your copy equals the base version: nothing to merge (pass --base with the version it started from).')
    if not base:
        sys.exit('Could not find the version %r in git history. Run `git fetch` and try again.' % m.group(1))
    ours = appsrc.read_app(ROOT)
    shell_ab = AB_SHELL.search(ours)
    ours = AB_SHELL.sub('', ours, count=1)
    base = AB_LINE.sub('\n', base, count=1)
    theirs = AB_LINE.sub('\n', theirs, count=1)
    with tempfile.TemporaryDirectory() as d:
        paths = []
        for n, s in (('ours', ours), ('base', base), ('theirs', theirs)):
            p = os.path.join(d, n)
            open(p, 'w', encoding='utf-8', newline='').write(s)
            paths.append(p)
        r = subprocess.run(['git', 'merge-file', '-p', '-L', 'current', '-L', 'base ' + h[:8], '-L', 'your copy', *paths],
                           capture_output=True, text=True)
    if r.returncode != 0:
        lines = r.stdout.split('\n')
        hits = [i for i, l in enumerate(lines) if l.startswith('<<<<<<< ')]
        print('%d conflict(s); nothing written. First one:' % len(hits))
        if hits:
            print('\n'.join(x[:200] for x in lines[hits[0]:hits[0] + 30]))
        sys.exit(1)
    merged = r.stdout
    if shell_ab:   # put APP_BUILD back in the shell, just before the first js/ file
        i = merged.index('<script data-file="js/')
        merged = merged[:i] + shell_ab.group(0) + merged[i:]
    appsrc.write_back(ROOT, merged)
    import build_index
    build_index.sync(force=True)
    print('Merged your changes (from %s, base %s) into the split files. Check `git diff`, then ship.' % (m.group(1), h[:8]))


if __name__ == '__main__':
    main()
