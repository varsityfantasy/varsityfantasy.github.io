---
name: ship-release
description: Ship any Varsity change safely: version bump, basketball rebuild, checks, HISTORY note, commit, push. Use after EVERY change to app.html, css/, js/, make_basketball.py or the Bowl.
---

# Ship a change
**Fast path:** `cd ~/varsity && tools/ship.sh "what changed" <changed files...>` runs steps 1-8 below (pull, bump, basketball rebuild, syntax + conflict checks, click-through test of both sports via tools/preview/smoke.py, HISTORY line, commit, pull, push) and stops on any failure. Add `ovr/*.json ovr.js tools/data/ovr_state.json` to the file list only after an overalls rebuild. Do steps by hand only if the script fails or the Bowl changed (then also `node --check` its script first).

## Manual steps (do these in order, stop on any failure)
1. `git pull --rebase --autostash` first (another contributor pushes).
2. Bump the version with `python3 tools/ovr/bump.py`. It edits `sw.js` CACHE and the `APP_BUILD` string in app.html, then rebuilds index.html. NEVER bump with sed: `APP_BUILD` is a STRING (`const APP_BUILD='v925 · Dec 4'`); a sed that strips the quotes broke the build once (v924). Version conflict with the other contributor: take max+1.
3. `python3 tools/make_basketball.py` (basketball.html is GENERATED, never hand-edit).
4. `python3 tools/preview/check_syntax.py` must say ok for index.html and basketball.html (it also fails if index.html is out of date: run `python3 tools/build_index.py`). If the Bowl changed, also syntax-check it (`node --check` on its inline script).
5. `wc -c sw.js` must not be 0. `grep -rc "<<<<<<<" basketball.html tools/make_basketball.py sw.js index.html app.html css js | grep -v ":0"` must print nothing.
6. Append ONE line to `docs/HISTORY.md`: `- vNNN: what changed`. (Never open the whole file.) Then `python3 tools/docmap/make_docmap.py` so docs/DOCMAP.md points at the new note.
7. `git add` explicit paths only: sw.js app.html index.html basketball.html bb-data.js docs/HISTORY.md docs/DOCMAP.md docs/CODEMAP.md .claude/agent-memory + the files you changed (including any `css/*.css` / `js/*.js`; the build refreshes both maps). Add `ovr/*.json`, `ovr.js` and `tools/data/ovr_state.json` only when you rebuilt overalls.
8. Commit with the attribution trailers from the session reminder, then `git pull --rebase --autostash`, then `git push`.
9. css/ js/ files reach users inside the generated index.html ; the iOS app only gets them with a new App Store build. A NEW other file the app loads must be in `native/build-www.sh` (see ios-live-data).
10. After the push, report `kind:"done"` with the commit subject to the solar system (CLAUDE.md "Solar system live feed"); skip silently if the tool is unavailable.
11. Reply in 1-2 sentences: what changed, anything the owner must know. Do NOT send preview files unless asked.
