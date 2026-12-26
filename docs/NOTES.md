# Varsity detail notes (background by topic; read ONE section, docs/DOCMAP.md has the lines)

## Accounts, sign-in and profiles (Nov 9, v357-v379)
- Sign-in is required (signed-out visitors only get the sign-in screen). Right after it, the profile step is required too (`mustSetup()`, `setupCheck()`, no Not now): Player or Fan → players pick a main sport (`NM_SP`, football QB/RB/WR/TE/DL/LB/DB/K, basketball PG/SG/SF/PF/C) → name, school (fans: school they root for), position. Saved profiles carry `ob:2`, `sport`, `posLabel`.
- A player profile IS its box-score player when name+school match (`mpFind()`: exact, else edit distance ≤1, ≤2 for long names, same school; the name is corrected on save). No duplicate empty entry; the Me tab shows their stats.
- The app opens on a player's main sport once per visit (`landCheck()`).
- One-off account fixes live in the app and run when that person next opens it: `CARD_FIX` (remove/restore cards, new welcome pack), `PROFILE_FIX` (put an account on a player profile), `REDO` (force sign-out + profile redo). Match by profile name (or email for PROFILE_FIX). `ODDS_PIN` sets a game's win chance.
- Tokens: start 200 (`TOK0`), starter rewards 10 each (`RW_PAY`). Token leaderboard ranks by lifetime tokens earned (`earned()`), shows current balance too. Packs have no guaranteed rarities (v380). Pick Your Team pack = 1 card from a team you choose, Pro odds, 1,100 tokens.


## Basketball decisions already made (do not undo without asking)
- Scoring: point +1, rebound +1.2, assist +1.5, steal +2, block +2, turnover -2, no 3-pointer bonus.
- Basketball says "Week N" again (v311, owner): `gameify()` was removed, so basketball uses the same word as football. The data is bucketed by calendar week; a team that plays twice in a week counts as one "game" in the per-week stats. (Per-game stats were added in v312.)
- 2025-26 seniors (grade 4) are removed (graduated). Everyone else moved up one grade for 2026-27 (Nov 6, v219, in `make_basketball.py` where players are built): 446 Sr, 243 Jr, 116 So, no Fr (new freshmen are not in last year's rosters), 31 unknown.
- Last year's stats are hidden: `SHOW_LAST_YEAR = False`. Everyone shows 0.0. While nobody has a real stat line, `PRE()` makes every player count as one 0.0 game, and the leaderboard order and TOP 10 tags follow a hidden ranking from last season (`window.BB_RANK`, `window.BB_TOP10`). Last season's team scoring still drives preseason odds (`window.BB_PRIOR`) and the projected playoff bracket.
- The header court is one centered full court (cream lines, blue lane, wood floor) drawn in `_court_uri()`. The other contributor's navy and gold branded court is still used on the Simulate tab's court (`COURT_JS`).
- Basketball's 10-0 is called 82-0 (v228; every '10-0' label is swapped in make_basketball.py). Teams have 7 spots: PG, SG, SF, PF, C, G (PG or SG) and PF/C (SF, PF or C); rules version `SIM_V=3`, so older 5-player bests don't count. The season is 82 games: the school's real schedule first, the rest filled with similar teams (v894).
- Hoops (basketball's Field Goal game, v229): obstacles are hoops on their side (`fgRim`): back half of the rim + trailing net + pole drawn before the ball, front half after it, so the ball flies through the ring; the hit box under the gap is the rim's width. The ball is a spinning basketball (gradient, pebbles `FG_PEB`, seams, shine). Wording: 'Tap to tip off', 'Brick!'.
- Field Goal / Hoops always possible (v230-231): each new opening is kept within what the ball can climb (~3 px·s per frame, steady taps) or drop (60% of free fall) in the frames between goals at the current speed (`g.sp`, minus 110·s for the goals' width). A tap bot survived 3 minutes at top speed in 47 of 48 runs on two phone sizes. Hit areas match the drawings: the banner has a pointed bottom; in Hoops only the bottom of the rim and the pole are solid (the old flat bar under the rim failed you in empty space).
- Geometry Dash-style zones (v231): `FG_ZONES` (fb: Day Game, Golden Hour, Friday Night Lights, Snow Bowl, Neon Turf, Space Bowl; bb: Home Gym, Sunset Blacktop, Arena Lights, Ice Court, Neon Streetball, Zero Gravity) start at scores 0/8/18/30/45/65. Colours fade over 0.9 s (`fgMix`), effects in `fgFx` (sky tint, sun, stadium lights, stars, snow, neon glow), a ZONE title card (shrunk to fit) and a ZONE n tag under the clock.
- Field Goal uprights are shorter (v232, `fgUp` = 60% of the opening, max 115·s). Flying over their tops is NO GOOD: no points, red NO GOOD flash, the run continues (`p.miss`). Hoops is unaffected.
- Positions: MaxPreps gives PG/SG/SF/PF/C, G, F, W or blank; `assign_positions()` infers the rest from stats.
- 11 small schools have no roster at all in the 2025-26 data; 24 have fewer than 5 players.


## Data collection (what runs by itself)
- One nightly "Country run" (`country.yml`, owner Dec 26: no individual state or city runs) covers every state the same way, California included: scores, moved dates and new games for every team that played (`state_scores.yml`), then rosters and box scores for every section in every state (`players.yml`, `--all-states`, basketball then football), then the San Diego basketball app's files (`tools/sync_bb_box.py write`). Nothing runs on the owner's computer. `collect.yml` (full re-read of California's schools and team pages), `state_scores.yml` and `players.yml` have no schedule of their own; run any by hand from the Actions tab or by editing `.github/triggers/collect`, `players` or `players-bb` and pushing. `crawl_state.py` is only for a state that has never been crawled. `texas.yml` stays off.
- The re-run (owner Dec 26: many schools post late): each night the Country run also re-checks games up to 30 days old where a school that normally posts (70% of 4 or more games) has no score, no box-score link or no player stats yet. Scores: `state_scores.py --late-days 30 --late-pages 400` (at most 400 extra team pages a night). Box scores: `players.py` `late_rereads()` (at most 2000 a run). Nothing is counted twice.
- Overalls rebuild after every data workflow (`overalls.yml`).
- Every section's Players/Stats tabs run on the San Diego code from `api/v1/sections/<id>/fb/weekly.json` (`secPl`, `SECP`, `vpl`). Section players are view only (`ext`); never let them into `players()`.
- Positions, grades and full names come from team rosters (`tools/sections/rosters.py`). Players with 0 games show until their box scores come in.


## Scores and stats
- San Diego scores: daily task at 10:30pm Pacific, prompt in `docs/SCORES_TASK.md`; how-to in the daily-scores skill and the docstring of `tools/add_scores.py`.
- Player props only cover games in `games.js` with no score (`propCands`/`gDone`): every time a score comes in, also add the next round's games so props move to the upcoming games (owner, Nov 24, v711).
- Data license: the owner is asking MaxPreps/PlayOn for a license and ScoreStream for an API quote.


## Getting MaxPreps data by hand (if needed)
Use Claude in Chrome. `javascript_tool` output is cut off at about 1 KB and blocks query-string URLs, so write results into the page DOM and read them with `get_page_text`. Verify hand-transcribed data with a checksum computed in the browser and in Python.


## Marketing
- Branch `marketing-videos` holds the TikTok/Reels videos and tools (`tools/marketing/`, read its README). Set 3 (10 videos) is marked FIX and the owner stopped the fix pass: don't restart it unless asked.
- Real trending songs can't be embedded: ship each video with original music plus a `_nomusic` copy and name the trending sound to add in TikTok/IG.
- No real player's name or photo in an ad without consent (a parent's for minors).
