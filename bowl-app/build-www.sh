#!/bin/sh
# Copies the game into bowl-app/www so Capacitor can bundle it. Run from anywhere.
set -e
cd "$(dirname "$0")"
rm -rf www && mkdir -p www/tools/gridiron www/vendor
cp ../tools/gridiron/varsity-bowl.html ../tools/gridiron/vb-data.js ../tools/gridiron/bowl-ads.js www/tools/gridiron/
cp ../vendor/supabase.min.js www/vendor/
cp launcher.html www/index.html
# the build number the bundled copy came from (the launcher compares it with the live site to decide whether to update)
grep -oE "varsity-v[0-9]+" ../sw.js | head -1 > www/bundled-version.txt
echo "www ready: $(du -sh www | cut -f1), bundled $(cat www/bundled-version.txt)"
