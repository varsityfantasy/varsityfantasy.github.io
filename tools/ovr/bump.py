"""Next app version: APP_BUILD in app.html (then index.html is rebuilt) and CACHE in sw.js."""
import re, datetime as dt, zoneinfo
import sys; sys.path.insert(0, 'tools'); import build_index
build_index.sync()   # first fold any edit made straight to index.html (e.g. the overalls workflow commits index.html, not app.html) into app.html
sw = open('sw.js').read(); n = int(re.search(r"varsity-v(\d+)", sw).group(1)) + 1
open('sw.js', 'w').write(re.sub(r"varsity-v\d+", 'varsity-v%d' % n, sw))
d = dt.datetime.now(zoneinfo.ZoneInfo('America/Los_Angeles'))
for f in ('app.html', 'index.html'):   # v993: APP_BUILD lives in app.html; index.html gets the same edit, so the rebuild below finds no stray edit
    s = open(f).read()
    open(f, 'w').write(re.sub(r"const APP_BUILD='[^']*'", "const APP_BUILD='v%d · %s %d'" % (n, d.strftime('%b'), d.day), s, count=1))
print(build_index.sync())
