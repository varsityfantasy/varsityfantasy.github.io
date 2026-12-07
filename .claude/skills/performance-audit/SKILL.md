---
name: performance-audit
description: Measure and improve Varsity load time and weight (index.html ~1.8 MB, built from app.html + css/ + js/).
---

# Performance
- Known weight: the app code ~1.8 MB in 64 css/js files since v993 (sources: app.html + 64 css/js files; users load the one generated index.html), `stats.js` ~1 MB, `cardfonts.css` 250 KB of data URLs, `games.js`, `logos.js`. One CSS line (~1262) is 32 KB.
- Measure first: Playwright with mobile viewport and CPU throttle, record load time, long tasks, transfer sizes. Report before/after numbers.
- Safe wins: defer big data files, lazy-load fonts/logos, remove dead CSS/JS (`tools/cleanup/` has finders and a 130-screen pixel-diff harness `shots.py` + `diff.py`: use it for any big refactor).
- Never change behavior while optimizing; run the pixel diff.
