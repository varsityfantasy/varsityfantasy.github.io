# Varsity

Fantasy football and basketball for high school sports. Draft real players into private leagues; teams score from real games. San Diego first, with sections in every state.

- Live app: https://varsityfantasy.com (install it from the browser's "Add to Home Screen")
- Edit `app.html` and the files in `css/` and `js/`. `index.html` (football) and `basketball.html` are generated: `python3 tools/make_basketball.py` builds both.
- Accounts and leagues: Supabase. Basketball keeps its own leagues, lineups and picks in `bb_` collections; profiles are shared.
- Where things are: `docs/DOCMAP.md` (docs), `docs/CODEMAP.md` (code), `CLAUDE.md` (rules and workflow).

## Basketball data

- `tools/data/bb_2526_players.txt`: 2025-26 San Diego boys rosters and season stats (127 schools, 88 with stats entered). MaxPreps lists many positions as G / F / W or nothing; `assign_positions()` in `make_basketball.py` maps them to PG/SG/SF/PF/C. Columns a school did not enter read 0.
- `tools/data/bb_2627_games.txt`: the 2026-27 schedule, with a trailing `64-58` (home first) once a game is final. `bb_2627_box.txt`: box scores.
- Last season's stats are hidden (`SHOW_LAST_YEAR = False`): everyone starts at 0.0. They still set positions, preseason team ratings (`window.BB_PRIOR`) and the order of players who have no stats yet (`window.BB_RANK`, `window.BB_TOP10`).
