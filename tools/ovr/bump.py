"""Next app version: APP_BUILD in app.html (then index.html is rebuilt) and CACHE in sw.js."""
import re, datetime as dt, zoneinfo
sw = open('sw.js').read(); n = int(re.search(r"varsity-v(\d+)", sw).group(1)) + 1
open('sw.js', 'w').write(re.sub(r"varsity-v\d+", 'varsity-v%d' % n, sw))
d = dt.datetime.now(zoneinfo.ZoneInfo('America/Los_Angeles'))
s = open('app.html').read()   # v993: APP_BUILD lives in app.html; index.html is rebuilt from it (tools/build_index.py)
open('app.html', 'w').write(re.sub(r"const APP_BUILD='[^']*'", "const APP_BUILD='v%d · %s %d'" % (n, d.strftime('%b'), d.day), s, count=1))
import sys, os; sys.path.insert(0, 'tools'); import build_index; print(build_index.sync())
