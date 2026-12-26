---
name: pwa-service-worker
description: Work on sw.js, caching, manifest and hosting.
---

# PWA and hosting
- `sw.js` CACHE `varsity-vNN` must go up on every change (`tools/ovr/bump.py`); `wc -c sw.js` must never be 0 (it was empty v428-v435).
- `manifest.webmanifest`, icons/, `CNAME` = varsityfantasy.com. Repo name must stay `varsityfantasy.github.io` or GitHub Pages breaks.
- New files the app needs offline must be added to the sw cache list and (for iOS) `native/build-www.sh`.
- After a change, test update behavior: load once, bump, reload: the new version must replace the old.
