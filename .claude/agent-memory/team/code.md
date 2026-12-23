# Code (team lessons)
- Edit `app.html` + `css/*.css` + `js/*.js`; `index.html` and `basketball.html` are generated. Find code with `docs/CODEMAP.md` or `grep -n "function NAME" js/*.js`, then open only that file.
- Load order: code that runs at once may only use functions from the same or an earlier file (numbered order in app.html).
- make_basketball.py patches strings in the football code and asserts each match count: renaming or deleting code it patches (e.g. spreadFor) breaks the basketball build. Run it after any js/ change.
- Delete unused code whenever you find it (owner rule: no clutter). First prove nothing still uses it: vbKey looked unused but vbCutPx needed it. Then remove and run the pixel check (team/testing.md).
- jsdead.js always flags spreadFor, vbKey, vbCutPx, vbCut: the football page does not call them but make_basketball.py patches them into basketball. Keep them.
- Grep any class name before using it: bare global rules on .live (8px dot), .rk/.pt (grid-area), .sl, .nm, .pv, .t2-pw broke new markup. Prefix new classes (e.g. dx-*).
- DISP_NM (js/01) rewrites school names in text nodes (e.g. "Christian High" -> "Christian"): expected, not a bug.
- Bowl: `G.rec` belongs to the replay recorder; the "season result saved" flag is `G.saved`. Sharing one name made every played game unsaved (Dec 23). Never reuse a G field: grep it first.
