---
name: ship-release
description: Ship any Varsity change safely: version bump, basketball rebuild, checks, HISTORY note, commit, push. Use after EVERY change to app.html, css/, js/, make_basketball.py or the Bowl.
---

# Ship a change
**Normal way:** `tools/ship.sh "what changed" <changed files...>`. It pulls, runs the click-through test of both sports (`tools/preview/smoke.py`), bumps the version, builds basketball + index.html + the Bowl, checks syntax and conflicts, adds the `docs/HISTORY.md` line, commits only the named files, pulls again and pushes. It stops on the first failure and keeps a patch of your edit in `~/.varsity-ship-backup/`.
- Name every changed file, including `.claude/agent-memory`. Add `ovr/*.json ovr.js tools/data/ovr_state*.json` only after an overalls rebuild.
- The redesign is not for the live site: only ship what the owner approved for it (CLAUDE.md "Design and the demo").
- css/ js/ reach web users inside the built index.html. The iPhone app gets code only with a new App Store build. A new file the app loads must be in `native/build-www.sh` (skill ios-live-data).
- Previews only when the owner asks: `python3 tools/preview/make_previews.py <dir>`, send both files (private artifact slug `0fe0f16f-75c5-4b8c-a206-03dac0615e2b`).
- Docs or tools only: no version bump. Commit with a subject starting `Tooling:` or `Docs:`, `git pull --rebase --autostash`, push.

## By hand (only if the script fails; same order, stop on any failure)
1. `git pull --rebase --autostash` (a collaborator pushes daily; keep both people's work).
2. `python3 tools/ovr/bump.py`. Never bump with sed: `APP_BUILD` is a STRING and a sed once broke the build (v924). Version clash: take the higher number + 1.
3. `python3 tools/make_basketball.py`, then `python3 tools/gridiron/build_bowl.py` if the Bowl changed.
4. `python3 tools/preview/check_syntax.py` says ok; `wc -c sw.js` is not 0; `git grep -l "^<<<<<<<"` prints nothing.
5. Append one line to `docs/HISTORY.md`: `- vNNN: what changed`.
6. `git add` explicit paths: sw.js app.html index.html basketball.html bb-data.js docs/HISTORY.md docs/DOCMAP.md docs/CODEMAP.md + your files. Commit with the attribution lines from the session reminder, pull again, push.

After the push: post `kind:"done"` to the owner's live feed (`docs/AGENT_FEED.md`; skip silently if the tool is missing). Reply in 1-2 sentences: what changed, anything the owner must know.
