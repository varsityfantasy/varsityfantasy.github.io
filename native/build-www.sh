#!/bin/sh
# Copies the web app into native/www so Capacitor can bundle it. Run from anywhere.
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir www
for f in ../basketball.html ../cardfonts.css ../claimidx.js ../games.js ../logos.js ../stats.js ../ovr.js ../bh.js ../fonts.css ../logo.png ../manifest.webmanifest; do cp "$f" www/; done
# the app opens the live website (launcher.html is the bundle's index.html); the bundled copy of the app is app.html, used when offline
cp ../index.html www/app.html
cp launcher.html www/index.html
# the build this bundle came from: the launcher only runs a downloaded update (v855 OTA) when it is newer than this
grep -oE "varsity-v[0-9]+" ../sw.js | head -1 > www/bundled-version.txt
cp -r ../fonts ../logos ../icons ../vendor ../ads www/
# Varsity Bowl (Minigames iframe loads tools/gridiron/varsity-bowl.html; it was missing from the bundle)
mkdir -p www/tools/gridiron && cp ../tools/gridiron/varsity-bowl.html ../tools/gridiron/vb-data.js ../tools/gridiron/bowl-ads.js www/tools/gridiron/
# the service worker is for the website only; the app bundles its own files
echo "www ready: $(du -sh www | cut -f1)"
