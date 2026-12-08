# qa-tester lessons
- Previews do not bundle the Bowl: copy tools/gridiron/ next to the preview files (or the Bowl iframe 404s) before testing Play > Varsity Bowl.
- index.html has a bare global `.live{width:8px;height:8px;border-radius:50%}` (+ gold pulse): any new element with class "live" collapses into a dot. Check new markup for it.
- Overflow checks: skip 1px sr-only elements (h1 "Varsity", "Rank by"); fixed overlays have offsetParent null, so do not use it to find visible buttons.
- Mock drafts live under Fantasy (#groups, ltab mock); Play has no mock entry (never had one).
- Playwright here: launch Chrome with executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' (the bundled headless shell may be missing); WebKit is installed. Basketball needs ~5 s before screenshots.
- DISP_NM (js/01) rewrites school names in text nodes as they appear (e.g. "Christian High" -> "Christian"): expected, not a bug.
