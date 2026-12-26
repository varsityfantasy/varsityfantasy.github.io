---
name: big-file-navigation
description: How to find things in Varsity cheaply (code split into css/ + js/ files; big data files never to open). Use before reading any code.
---

# Navigate cheaply (owner: credits are tight)
- Code: open `docs/CODEMAP.md` (or `grep -n "NAME" docs/CODEMAP.md`): it lists every `css/NN-*.css` and `js/NN-*.js` file with its functions/classes. Then open ONLY that one file (30-50 KB), or a range of it.
- Find across the code: `grep -n "function NAME\|const NAME" js/*.js | cut -c1-200`; CSS: `grep -n "\.class-name" css/*.css | cut -c1-200`. Edit `app.html` (page shell) and these files; index.html is the GENERATED single file users load (tools/build_index.py): never open or edit it.
- Docs: open `docs/DOCMAP.md` first: it says which doc/section/history line holds what, with the exact `sed -n` command. Read only that.
- NEVER cat/print/Read whole: basketball.html (generated), stats.js, games.js, ovr.js, logos.js, cardfonts.css, docs/history/*.md.
- Read a range: `sed -n 'a,bp' file | cut -c1-300`. Some CSS lines are very long: always cut.
- History: `docs/HISTORY.md` holds the last few weeks; older: `grep -rn keyword docs/history/ | cut -c1-200`. Rules/background: `grep -n "^## " docs/NOTES.md` then read ONE section.
- Bowl: edit `tools/gridiron/src/*.js` (12 files, 30-60 KB) + `tools/gridiron/bowl.html` (CSS/HTML); `varsity-bowl.html` is BUILT from them by `tools/gridiron/build_bowl.py` (ship.sh runs it). Find a name in docs/CODEMAP.md, then grep that file and read ~20-40 lines.
