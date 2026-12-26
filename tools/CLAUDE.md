# Data tools: notes

- Tools that read app code (SECTIONS, SD_SCHOOLS, LOGO_ALIAS, PTS, PO_DEFS...) use `tools/appsrc.py` `read_app(ROOT)` (app.html with css/ + js/ inlined). Tools that change app code write the small files (`write_back`), then run `tools/build_index.py` so index.html follows.
- Basketball schedule and scores (Dec 25): `python3 tools/sync_bb_games.py write` brings `bb_2627_games.txt` in step with the section crawl (`data/sections/san-diego.json`): scores, new games and times, placeholder games removed. `sync_bb_box.py write` runs it first, so the daily run keeps the schedule fresh.
- Basketball box scores (Nov 29): `python3 tools/sync_bb_box.py write` (from the daily players collector, which re-reads recent games until both teams post), then `python3 tools/make_basketball.py`.
- Football finals/playoffs: run `collect_week.js` in the browser by fetching it from raw.githubusercontent (no pasting); copy back only `__Z` plus a roster subset filtered to the players in those games. Never copy big data through the chat.
- `tools/data/bb_2526_players.txt`: real 2025-26 San Diego boys basketball rosters and per-game stats (MaxPreps, 127 schools). `tools/data/bb_2627_games.txt`: the 2026-27 schedule (~1,456 games).
- `stats.js` (football MaxPreps stats, `window.MAXPREPS`) is written by `tools/fb_boxscores/merge.py`; open it only when the owner asks about player stats. Basketball bakes its stats into basketball.html.
- `games.js` was filled from MaxPreps schedule pages on Nov 8 (v335); `Castle` = `Castle Park` in team_aliases.txt is wrong for MaxPreps' 'Castle'.
- Daily score task prompt: `docs/SCORES_TASK.md` (scheduled tasks are per account: recreate it on a new account).
- `tools/cleanup/`: `sweep.py` lists everything unused (CSS, JS, files, tools; `--fast` skips CSS; keepers in `keep.txt`), used by the clutter-sweep skill. Dead-CSS/JS finders (`cssdead.py` works on the split files through appsrc; `jsdead.js` needs `APP_HTML` = an assembled copy) and the ~130-screen pixel check (`shots.py` + `diff2.py`; on macOS set `SHOTS_DIR` and `CHROME`, see .claude/agent-memory/team/testing.md).
