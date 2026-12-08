# performance-engineer lessons
- v993 sizes: users load one index.html of 1.87 MB (app.html shell 22 KB + 18 css files 0.54 MB + 46 js files 1.31 MB, joined). Biggest other weight: stats.js ~1 MB, cardfonts.css 0.25 MB. Admin-only code is js/34-37.
- Serving the css/ js/ files separately was rejected (v993): separate scripts change timing/TDZ behaviour for signed-in users. Keep users on the single built file.
- tools/cleanup: cssdead.py + jsdead.js find dead code; prove "no change" with shots.py + diff2.py (~127 screens, wait 5 s: basketball renders at ~3.4 s).
- Signed-in refresh timing harness: scratchpad perf_boot.py pattern = async Playwright (sync route handlers that sleep serialize ALL requests), fake Supabase via ctx.route, seed `varsity-auth` on a non-index page (same-URL hash goto doesn't reload), match name case-insensitively (innerText applies uppercase).
- v-quick: own profile+picks cached in localStorage `vs-me`; boot renders from it before getSession; ME.early blocks touch() side effects and data-act clicks until fresh data arrives.
