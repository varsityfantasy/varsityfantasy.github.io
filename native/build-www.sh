#!/bin/sh
# Copies the web app into native/www so Capacitor can bundle it. Run from anywhere.
# Everything the app runs (HTML, JS, CSS) must be copied here: the app never downloads code, only data files ('Live data' in app.html).
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir -p www/tools/gridiron www/tools/battle
for f in basketball.html cardfonts.css fonts.css claimidx.js games.js bb-data.js logos.js stats.js ovr.js jerseys.js usmap.js secmap.js bh.js flyover.js logo.png manifest.webmanifest config.json; do cp "../$f" www/; done
# launcher.html is the bundle's index.html; it opens the app itself, app.html
cp ../index.html www/app.html
sed "s/@BUILD@/$(sed -n "s/.*const APP_BUILD='\(v[0-9]*\).*/\1/p" ../index.html | head -1)/" launcher.html > www/index.html
cp -r ../fonts ../logos ../icons ../vendor ../ads ../art ../flyover ../wrapped www/
# the games that open in their own frame: Varsity Bowl (its intro video streams from the website) and Hoops Battle
cp ../tools/gridiron/varsity-bowl.html ../tools/gridiron/vb-data.js ../tools/gridiron/bowl-ads.js www/tools/gridiron/
cp ../tools/battle/hoops-battle.html www/tools/battle/
# the service worker is for the website only; the app bundles its own files
echo "www ready: $(du -sh www | cut -f1), $(grep -o "BUILD='v[0-9]*'" www/index.html)"
