---
name: big-file-navigation
description: How to find things in Varsity cheaply (app code split into css/ + js/ files since v993; big data files stats.js, games.js, ovr.js, cardfonts.css, basketball.html, HISTORY.md, NOTES.md). Use before reading any code.
---

# Navigate cheaply (owner: credits are tight)
- Code: open `docs/CODEMAP.md` (or `grep -n "NAME" docs/CODEMAP.md`): it lists every `css/NN-*.css` and `js/NN-*.js` file with its functions/classes. Then open ONLY that one file (30-50 KB), or a range of it.
- Find across the code: `grep -n "function NAME\|const NAME" js/*.js | cut -c1-200`; CSS: `grep -n "\.class-name" css/*.css | cut -c1-200`. Edit `app.html` (21 KB page shell) and these files; index.html is the 1.8 MB GENERATED single file users load (tools/build_index.py): never open or edit it.
- Docs: open `docs/DOCMAP.md` first: it says which doc/section/history line holds what, with the exact `sed -n` command. Read only that.
- NEVER cat/print/Read whole: basketball.html (generated), stats.js, games.js, ovr.js, logos.js, cardfonts.css, docs/HISTORY.md, docs/NOTES.md.
- Read a range: `sed -n 'a,bp' file | cut -c1-300`. Some CSS lines are very long: always cut.
- History: `grep -n "v9[0-9][0-9]\|keyword" docs/HISTORY.md | head`; older: `grep -rn keyword docs/history/`. Rules/background: `grep -n "^## " docs/NOTES.md` then read ONE section.
- Bowl: edit `tools/gridiron/src/*.js` (12 files, 30-60 KB) + `tools/gridiron/bowl.html` (CSS/HTML); `varsity-bowl.html` is BUILT from them by `tools/gridiron/build_bowl.py` (ship.sh runs it). Find a name in docs/CODEMAP.md, then grep that file and read ~20-40 lines.
- Start of any session: read CLAUDE.md and docs/HANDOVER.md only.
- Test once. Short replies.
