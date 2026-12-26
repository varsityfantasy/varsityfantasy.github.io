---
name: basketball-build
description: Change anything basketball: generator, data, cards.
---

# Basketball
- `basketball.html` is GENERATED from the football app (the built index.html, from app.html + css/ + js/; make_basketball runs tools/build_index.py first) by `python3 tools/make_basketball.py`. Never edit it by hand; basketball-only changes go in make_basketball.py (string replacements + data + CSS). Commit both files.
- Data: `tools/data/bb_2526_players.txt` (127 schools' 2025-26 rosters/stats from MaxPreps), `bb_2627_games.txt` (2026-27 schedule, ~1,456 games), `bb_gone_extra.json` (players no longer on rosters, merged into `mp['gone']`), `bb_2627_box.txt`.
- Known gaps: ~10 unrecoverable players, 4 schools without logos. Check with the data-audit skill.
- Declined/decided basketball rules: `grep -n "^## Basketball" docs/NOTES.md`.
