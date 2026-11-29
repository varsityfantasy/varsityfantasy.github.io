"""Next app version: APP_BUILD in index.html and CACHE in sw.js."""
import re, datetime as dt, zoneinfo
sw = open('sw.js').read(); n = int(re.search(r"varsity-v(\d+)", sw).group(1)) + 1
open('sw.js', 'w').write(re.sub(r"varsity-v\d+", 'varsity-v%d' % n, sw))
d = dt.datetime.now(zoneinfo.ZoneInfo('America/Los_Angeles'))
s = open('index.html').read()
open('index.html', 'w').write(re.sub(r"const APP_BUILD='[^']*'", "const APP_BUILD='v%d · %s %d'" % (n, d.strftime('%b'), d.day), s, count=1))
