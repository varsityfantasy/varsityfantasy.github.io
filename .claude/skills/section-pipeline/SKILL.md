---
name: section-pipeline
description: Understand and use the data pipeline that builds sections (every state).
---

# Sections pipeline (tools/sections/, api/v1)
- Files: `maxpreps.py`, `players.py`, `rosters.py`, `sync.py`, `build_api.py`, `sections_lib.py`, `seeds/`, tests `test_*.py`; README in `tools/sections/README.md` (read it first).
- Purpose: schools, games, rosters and box scores for every section; output API in `api/v1`.
- Other states come from our crawler: `crawl_state.py`, run in bulk by `run_states.sh` (owner, 2026-12-12). It pulls with autostash and resets tracked files: do other data work in a git worktree while it runs.
- Source: MaxPreps pages (owner's decision, 2026-12-12). Don't add sources or crawl faster without asking (license ask: `partnership-outreach`).
- Run the tests before changing anything.
