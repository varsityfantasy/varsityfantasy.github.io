---
name: start-new-session
description: First steps for a fresh Claude session on Varsity (new account or new chat): get oriented cheaply.
---

# Start of session
1. Read `CLAUDE.md` (rules, where the code is) and `docs/HANDOVER.md` (open items). Nothing else yet.
2. New Claude account only: scheduled tasks don't move with the repo. If the daily scores task is missing, ask the owner, then recreate it from `docs/SCORES_TASK.md`.
3. New clone: `python3 tools/build_index.py` turns on the commit safety check. Browser tests need the setup at the top of `tools/preview/smoke.py`.
4. Before a job bigger than a one-line fix: read `.claude/agent-memory/TEAM.md` and the `team/` topics it points to.
5. The owner's Obsidian vault (optional): `python3 tools/obsidian/make_vault.py`, run from `~/varsity`, not a worktree.
