"""Read and write the app's split source (v987+).

app.html is a small shell (index.html, what users load, is GENERATED from it by tools/build_index.py): its CSS lives
in css/*.css and its main code in js/*.js, loaded in order by
<link rel="stylesheet" href="css/..."> and <script src="js/..."></script> tags. Build tools that used to search the
one big index.html (make_basketball.py, previews, overalls, sections, social posts, syntax check) call read_app(),
which returns the same page with every css/ and js/ file inlined, in place, as
    <style data-file="css/x.css">...</style>   and   <script data-file="js/x.js">...</script>
so string searches and patches keep working on one text.

    read_app(root, name='index.html') -> assembled text (name 'index.html' reads the source shell app.html)
    write_back(root, text, name='index.html') -> writes each data-file block back to its file and the shell to app.html
    (after write_back, run tools/build_index.py so index.html follows)
    externalize(root, text) -> for generated pages (basketball.html): blocks whose text still equals the shared file
                               become <link>/<script src> tags again; changed blocks stay inline (no data-file)

Only paths under css/ and js/ are treated this way; fonts.css, logos.js, games.js and the rest stay as they are.
"""
import os
import re

LINK = re.compile(r'<link rel="stylesheet" href="((?:css|js)/[A-Za-z0-9._/-]+\.css)"([^>]*)>')
SCRIPT = re.compile(r'<script src="(js/[A-Za-z0-9._/-]+\.js)"([^>]*)></script>')
BLOCK = re.compile(r'<(style|script) data-file="([A-Za-z0-9._/-]+)"([^>]*)>(.*?)</\1>', re.S)


def _read(p):
    with open(p, encoding='utf-8', newline='') as f:
        return f.read()


def _write(p, s):
    os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s)


def assemble(root, html):
    html = LINK.sub(lambda m: '<style data-file="%s"%s>%s</style>' % (m.group(1), m.group(2), _read(os.path.join(root, m.group(1)))), html)
    return SCRIPT.sub(lambda m: '<script data-file="%s"%s>%s</script>' % (m.group(1), m.group(2), _read(os.path.join(root, m.group(1)))), html)


def _src(name):
    return 'app.html' if name == 'index.html' else name   # index.html is generated from app.html (tools/build_index.py)


def read_app(root, name='index.html'):
    return assemble(root, _read(os.path.join(root, _src(name))))


def _tag(kind, path, attrs):
    return ('<link rel="stylesheet" href="%s"%s>' if kind == 'style' else '<script src="%s"%s></script>') % (path, attrs)


def write_back(root, text, name='index.html'):
    """Inverse of read_app: write every data-file block to its file, the rest to the shell."""
    def put(m):
        kind, path, attrs, body = m.groups()
        _write(os.path.join(root, path), body)
        return _tag(kind, path, attrs)
    _write(os.path.join(root, _src(name)), BLOCK.sub(put, text))


def externalize(root, text):
    """For generated pages: unchanged blocks load the shared file, changed ones stay inline."""
    def put(m):
        kind, path, attrs, body = m.groups()
        p = os.path.join(root, path)
        if os.path.exists(p) and _read(p) == body:
            return _tag(kind, path, attrs)
        return '<%s%s>%s</%s>' % (kind, attrs, body, kind)
    return BLOCK.sub(put, text)


def strip_markers(text):
    """Assembled text with the data-file attributes removed (what the page looked like before the split)."""
    return BLOCK.sub(lambda m: '<%s%s>%s</%s>' % (m.group(1), m.group(3), m.group(4), m.group(1)), text)
