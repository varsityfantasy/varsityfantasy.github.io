---
name: clutter-sweep
description: Find and safely delete unused code, CSS, files and docs (owner rule: no clutter). Use after a big feature, when something looks unused, or when the owner asks for a cleanup.
---
# Clutter sweep (owner rule: delete unused code whenever you find it)
1. `python3 tools/cleanup/sweep.py` (about 1.5 min; `--fast` skips CSS). It only REPORTS:
   - CSS overridden or unused (cssdead.py), JS top-level names nothing uses (jsdead.js), files nothing mentions, tools/ scripts nothing mentions.
2. Prove each candidate is really unused before removing it:
   - JS name: `grep -rn "NAME" js/ app.html tools/make_basketball.py | head` (make_basketball.py patches code by text; a name used only there must stay).
   - File: `grep -rln "filename" --exclude-dir=.git . | head` (also check sw.js, ota-files.txt, manifest, native/).
   - Something used by something you are removing: remove both or neither (vbKey looked unused but vbCutPx needed it).
3. Remove:
   - CSS: `python3 tools/cleanup/cssdead.py --apply` (writes the css/ files), then `python3 tools/build_index.py`.
   - JS / files / docs: delete them by hand; docs: also drop their line in any index (docs/DOCMAP.md rebuilds itself on the next build).
   - Looks unused but must stay: add it with the reason to `tools/cleanup/keep.txt` instead.
4. Prove nothing changed for users (required for CSS/JS removals):
   - Previews before and after: `python3 tools/preview/make_previews.py <dir>` (+ `make_newuser_preview.py`) on the old and new code.
   - Screenshots: `SHOTS_DIR=<out> python3 tools/cleanup/shots.py <tag> <dir>/varsity-football.html <dir>/varsity-basketball.html <newuser.html>` twice for the old build (tags base, base2) and once for the new (after); macOS: set `CHROME` to Google Chrome's path (see team/testing.md).
   - `python3 tools/cleanup/diff2.py <out>/base <out>/base2 <out>/after`: 0 CHANGED, or explain every change.
   - `python3 tools/make_basketball.py` and `python3 tools/preview/check_syntax.py` must pass.
5. Ship with the ship-release skill. HISTORY line: what was removed and how many KB.
Owner: code-architect (performance-engineer for weight). Never remove data files (games.js, stats.js, ovr/, data/, logos/) without asking the owner.
