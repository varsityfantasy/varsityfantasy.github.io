# performance-engineer lessons
- Sizes on Dec 24: index.html 2.3 MB (was 1.87 MB in v993), stats.js 1.1 MB, bb-data.js 0.6 MB, cardfonts.css 0.2 MB, basketball.html 2.9 MB. Admin-only code is js/34 to js/37.
- Serving the css/ js/ files separately was rejected (v993): separate scripts change timing/TDZ behaviour for signed-in users. Keep users on the single built file.
- Signed-in refresh timing: async Playwright, fake Supabase via ctx.route, seed `varsity-auth` on a non-index page (same-URL hash goto doesn't reload). Guest timing without login: file://app.html with ME.mode='readonly' + closeGate().
- v-quick: own profile+picks cached in localStorage `vs-me`; boot renders from it before getSession; ME.early blocks touch() side effects and data-act clicks until fresh data arrives.
- "App feels slow": first check idle re-renders; the 20 s backstop re-fetch -> touch -> full render was the big cost (fixed Dec 8 with SUB_LAST in subscribe()).
