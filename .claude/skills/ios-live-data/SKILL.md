---
name: ios-live-data
description: What the iOS app updates live (data files) and what needs a new App Store build (code). Use when adding a file the app loads or changing a data file's format.
---

# iOS live data
- The app NEVER downloads code (App Review Guideline 2.5.2). HTML, JS, CSS and the games are fixed in the build: a code change reaches the app only with a new App Store build.
- Live, read with JSON.parse and never run ('Live data' block in app.html): games.js, stats.js, ovr.js, jerseys.js, logos.js, usmap.js, secmap.js, claimidx.js, tools/gridiron/vb-data.js, and bb-data.js (basketball's schedule, scores and stats; written by make_basketball.py). Section, coach and card-list JSON and config.json are read from the web too.
- A new data file must be one line `window.NAME=<JSON>;`, with a row in that block's START (read while the app starts) or LATER list. Never add a file with functions in it.
- Old app builds keep reading today's data files: add fields, never rename or remove them. A change that old code can't read needs a new file name.
- ANY new file the app loads (code, picture, sound) goes in `native/build-www.sh`, or it is missing from the app. Then `cd native && sh build-www.sh && cp -r www/. ios/App/App/public/`.
