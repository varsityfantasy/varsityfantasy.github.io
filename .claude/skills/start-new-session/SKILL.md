---
name: start-new-session
description: First steps for a fresh Claude session on Varsity (new account or new chat): get oriented cheaply.
---

# Start of session
1. Read `CLAUDE.md` and `docs/HANDOVER.md` (nothing else yet). Site is varsityfantasy.com (repo name stays varsityfantasy.github.io).
2. Check your scheduled tasks: the daily scores task is per Claude account; if it is missing, recreate it from `docs/SCORES_TASK.md` (ask the owner to confirm).
3. Code: edit `app.html` + the small `css/` and `js/` files; `index.html` is GENERATED (`python3 tools/build_index.py`), never open or edit it. Find code with `docs/CODEMAP.md`, docs with `docs/DOCMAP.md`.
4. Memory: before any job bigger than a one-line fix read `.claude/agent-memory/TEAM.md` and the `team/` topic files it points to (agents also load their own MEMORY.md). Save durable lessons there (1-2 lines).
5. No clutter: delete unused code, CSS, files and docs (prove unused first; `clutter-sweep` skill finds them).
6. Commits pass a safety check (`tools/hooks/pre-commit`: stale index.html, conflict markers, empty sw.js). The first build turns it on; or run `git config core.hooksPath tools/hooks`. Never skip it with --no-verify.
7. Obsidian maps (optional, for people): `python3 tools/obsidian/make_vault.py` builds the vault in ~/Documents/Varsity Maps; open that folder in Obsidian and trust the plugin. Builds keep it current.
8. Skills in `.claude/skills/` cover shipping, Bowl QA, game feel, kicking, run game, playbook/roster, data, OVR, basketball, iOS, new-user QA, balance, clutter sweep.
9. Owner style: blunt, wants it to look like real football, short replies, push every change, credits are tight. Do only what is asked.
