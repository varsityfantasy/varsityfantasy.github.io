---
name: section-pipeline
description: Understand and use the data pipeline that builds sections (San Diego now, nationwide later).
---

# Sections pipeline (tools/sections/, api/v1)
- Files: `maxpreps.py`, `players.py`, `rosters.py`, `sync.py`, `build_api.py`, `sections_lib.py`, `seeds/`, tests `test_*.py`; README in `tools/sections/README.md` (read it first).
- Purpose: build per-section data for expansion beyond San Diego; output API in `api/v1`.
- RISK: sources are MaxPreps pages; automated scraping breaks their terms and from the cloud pages are often stale. Do not scale scraping up without the owner deciding on a license (see `partnership-outreach`).
- Run the tests before changing anything.
