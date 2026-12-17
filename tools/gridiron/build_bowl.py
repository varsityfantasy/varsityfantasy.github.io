"""Build tools/gridiron/varsity-bowl.html (what players load) from its split source:
tools/gridiron/bowl.html (page shell: CSS + HTML) and tools/gridiron/src/*.js (the game code, in file-number order).

    python3 tools/gridiron/build_bowl.py           build (ship.sh runs this)
    python3 tools/gridiron/build_bowl.py --check   exit 1 if varsity-bowl.html is out of date
    python3 tools/gridiron/build_bowl.py --split   re-cut the src/ files from varsity-bowl.html

Edit bowl.html and src/*.js, never varsity-bowl.html. Players still get ONE file: every src/ file is put back
inline into one <script> block, each starting with a /*@file src/NAME.js*/ comment, so it runs exactly as before.
If someone edited varsity-bowl.html itself and left src/ alone, the build first copies that edit back into src/.
If both were edited, it stops and writes nothing.
"""
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SHELL, OUT, SRC = 'bowl.html', 'varsity-bowl.html', 'src'
SLOT = '<script>/*@bowl-src*/</script>'
MARK = re.compile(r'/\*@file (src/[A-Za-z0-9._-]+\.js)\*/\n')


def rd(p):
    with open(os.path.join(HERE, p), encoding='utf-8', newline='') as f:
        return f.read()


def wr(p, s):
    p = os.path.join(HERE, p)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def files():
    return sorted(f for f in os.listdir(os.path.join(HERE, SRC)) if f.endswith('.js'))


def build():
    sh = rd(SHELL)
    if sh.count(SLOT) != 1:
        sys.exit('bowl.html must contain ' + SLOT + ' exactly once')
    body = ''.join('/*@file %s/%s*/\n%s' % (SRC, f, rd(os.path.join(SRC, f))) for f in files())
    return sh.replace(SLOT, '<script>' + body + '</script>')


def split(out):
    """Cut varsity-bowl.html back into bowl.html + src/*.js. Returns {path: text}."""
    m = MARK.search(out)
    if not m:
        sys.exit('varsity-bowl.html has no /*@file*/ markers: cannot split it')
    a = out.rfind('<script>', 0, m.start()) + len('<script>')
    if a != m.start():
        sys.exit('the first /*@file*/ marker must open its <script> block')
    b = out.find('</script>', a)
    parts, body = {}, out[a:b]
    ms = list(MARK.finditer(body))
    for i, x in enumerate(ms):
        parts[x.group(1)] = body[x.end():ms[i + 1].start() if i + 1 < len(ms) else len(body)]
    parts[SHELL] = out[:a - len('<script>')] + SLOT + out[b + len('</script>'):]
    return parts


def at_head(p):
    r = subprocess.run(['git', 'show', 'HEAD:./' + p], cwd=HERE, capture_output=True)
    return r.stdout.decode('utf-8') if r.returncode == 0 else None


def syntax(html):
    """node --check the game script, so a typo in src/ never ships."""
    import tempfile
    a = html.find('<script>/*@file ') + len('<script>')
    js = html[a:html.find('</script>', a)]
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(js)
    try:
        r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
    except FileNotFoundError:
        return print('node not found: skipped the syntax check')
    finally:
        os.unlink(f.name)
    if r.returncode:
        sys.exit('syntax error in the Bowl code, nothing written:\n' + r.stderr[-1500:])


def main():
    a = sys.argv[1:]
    out = rd(OUT) if os.path.exists(os.path.join(HERE, OUT)) else ''
    if '--split' in a:
        for p, s in split(out).items():
            wr(p, s)
        print('split varsity-bowl.html into bowl.html + %d src files' % len(files()))
        return
    new = build()
    if new == out:
        print('varsity-bowl.html is up to date')
        return
    if '--check' in a:
        print('varsity-bowl.html is OUT OF DATE: run python3 tools/gridiron/build_bowl.py')
        sys.exit(1)
    # 3-way, per file: base = last commit, mine = bowl.html/src now, theirs = what varsity-bowl.html holds now
    if out and MARK.search(out):
        theirs = split(out)
        mine = {SHELL: rd(SHELL)}
        mine.update({SRC + '/' + f: rd(os.path.join(SRC, f)) for f in files()})
        took, clash = [], []
        for p in sorted(set(theirs) | set(mine)):
            t, m, base = theirs.get(p), mine.get(p), at_head(p)
            if t == m or t == base:
                continue
            if m == base:
                took.append(p)
            else:
                clash.append(p)
        if clash:
            sys.exit('varsity-bowl.html and its source were both edited in: ' + ', '.join(clash) +
                     '. Move the varsity-bowl.html edit into the source by hand (git diff tools/gridiron/varsity-bowl.html),'
                     ' then build again. Nothing written.')
        for p in took:
            if theirs.get(p) is None:
                os.remove(os.path.join(HERE, p))
            else:
                wr(p, theirs[p])
        if took:
            print('varsity-bowl.html was edited directly: copied that edit into ' + ', '.join(took))
            new = build()
    syntax(new)
    wr(OUT, new)
    print('built varsity-bowl.html from bowl.html + %d src files' % len(files()))


if __name__ == '__main__':
    main()
