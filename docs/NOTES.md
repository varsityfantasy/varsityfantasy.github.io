# Varsity detail notes (moved out of CLAUDE.md; grep a heading, do not read whole file)

## Accounts, sign-in and profiles (Nov 9, v357-v379)
- Sign-in is required (signed-out visitors only get the sign-in screen). Right after it, the profile step is required too (`mustSetup()`, `setupCheck()`, no Not now): Player or Fan → players pick a main sport (`NM_SP`, football QB/RB/WR/TE/DL/LB/DB/K, basketball PG/SG/SF/PF/C) → name, school (fans: school they root for), position. Saved profiles carry `ob:2`, `sport`, `posLabel`.
- Everyone signed in before 2026-11-09 22:20 UTC is signed out once per device (`REAUTH_AT`) and redoes the step.
- A player profile IS its box-score player when name+school match (`mpFind()`: exact, else edit distance ≤1, ≤2 for long names, same school; the name is corrected on save). No duplicate empty entry; the Me tab shows their stats.
- The app opens on a player's main sport once per visit (`landCheck()`).
- One-off account fixes live in the app and run when that person next opens it: `CARD_FIX` (remove/restore cards, new welcome pack), `PROFILE_FIX` (put an account on a player profile, e.g. Isaac Smedra), `REDO` (force sign-out + profile redo). Match by profile name (or email for PROFILE_FIX). `ODDS_PIN` sets a game's win chance (Carlsbad 80% vs Santa Fe Christian, Nov 13).
- Tokens: start 200 (`TOK0`), starter rewards 10 each (`RW_PAY`). Token leaderboard ranks by lifetime tokens earned (`earned()`), shows current balance too. Packs have no guaranteed rarities (v380). Pick Your Team pack = 1 card from a team you choose, Pro odds, 1,100 tokens.
- Another contributor (maybe another Claude chat) pushes often (v382-v387: new welcome pack with team choice + walkout + 10 cards, Admin controls page, God Picks back in the Shop). Always `git pull --rebase` first and read the newest HISTORY.md notes.


## Basketball decisions already made (do not undo without asking)
- Scoring: point +1, rebound +1.2, assist +1.5, steal +2, block +2, turnover -2, no 3-pointer bonus.
- Basketball says "Week N" again (v311, owner): `gameify()` was removed, so basketball uses the same word as football. The data is bucketed by calendar week; a team that plays twice in a week counts as one "game" in the per-week stats. (Per-game stats were added in v312.)
- 2025-26 seniors (grade 4) are removed (graduated). Everyone else moved up one grade for 2026-27 (Nov 6, v219, in `make_basketball.py` where players are built): 446 Sr, 243 Jr, 116 So, no Fr (new freshmen are not in last year's rosters), 31 unknown.
- Last year's stats are hidden: `SHOW_LAST_YEAR = False`. Everyone shows 0.0. While nobody has a real stat line, `PRE()` makes every player count as one 0.0 game, and the leaderboard order and TOP 10 tags follow a hidden ranking from last season (`window.BB_RANK`, `window.BB_TOP10`). Last season's team scoring still drives preseason odds (`window.BB_PRIOR`) and the projected playoff bracket.
- The 2025-26 stats banner was removed from every tab. "Show more" on the Stats leaderboard reveals 10 players at a time.
- The header court is one centered full court (cream lines, blue lane, wood floor) drawn in `_court_uri()`. The other contributor's navy and gold branded court is still used on the Simulate tab's court (`COURT_JS`).
- Basketball's 10-0 is called 82-0 (v228; every '10-0' label is swapped in make_basketball.py). Teams have 7 spots: PG, SG, SF, PF, C, G (PG or SG) and PF/C (SF, PF or C); rules version `SIM_V=3`, so older 5-player bests don't count. The season is the school's whole real regular-season schedule (no 10-game cap or filler like football).
- Hoops (basketball's Field Goal game, v229): obstacles are hoops on their side (`fgRim`): back half of the rim + trailing net + pole drawn before the ball, front half after it, so the ball flies through the ring; the hit box under the gap is the rim's width. The ball is a spinning basketball (gradient, pebbles `FG_PEB`, seams, shine). Wording: 'Tap to tip off', 'Brick!'.
- Field Goal / Hoops always possible (v230-231): each new opening is kept within what the ball can climb (~3 px·s per frame, steady taps) or drop (60% of free fall) in the frames between goals at the current speed (`g.sp`, minus 110·s for the goals' width). A tap bot survived 3 minutes at top speed in 47 of 48 runs on two phone sizes. Hit areas match the drawings: the banner has a pointed bottom; in Hoops only the bottom of the rim and the pole are solid (the old flat bar under the rim failed you in empty space).
- Geometry Dash-style zones (v231): `FG_ZONES` (fb: Day Game, Golden Hour, Friday Night Lights, Snow Bowl, Neon Turf, Space Bowl; bb: Home Gym, Sunset Blacktop, Arena Lights, Ice Court, Neon Streetball, Zero Gravity) start at scores 0/8/18/30/45/65. Colours fade over 0.9 s (`fgMix`), effects in `fgFx` (sky tint, sun, stadium lights, stars, snow, neon glow), a ZONE title card (shrunk to fit) and a ZONE n tag under the clock.
- Field Goal uprights are shorter (v232, `fgUp` = 60% of the opening, max 115·s). Flying over their tops is NO GOOD: no points, red NO GOOD flash, the run continues (`p.miss`). Hoops is unaffected.
- Positions: MaxPreps gives PG/SG/SF/PF/C, G, F, W or blank; `assign_positions()` infers the rest from stats.
- 11 small schools have no roster at all in the 2025-26 data; 24 have fewer than 5 players.


## Other sections (v490)
- Every California section's Players/Stats tabs run on the San Diego code from `api/v1/sections/<id>/fb/weekly.json` (see HISTORY v490: `secPl`, `SECP`, `vpl`). Section players are view only (`ext`); never let them into `players()`.
- To refresh section player stats: run "Collect section data" (scores) then "Collect section players" (rosters + box scores), or edit `.github/triggers/collect` / `.github/triggers/players` and push. Both share one queue that holds ONE waiting run: push the second trigger only after the first run has started, or it cancels it. `data/players/last_run.txt` shows what the last player run did. No schedule is set (the owner has not decided on automatic MaxPreps collection).
- Positions, grades and full names for section players come from team rosters (`tools/sections/rosters.py`, HISTORY v493).
- Basketball (v496): every section team's roster is in the API (players with 0 games until their box scores come in; teams with no 2026-27 roster use last season's, seniors out). Refresh with "Collect section players" sport bb, or edit `.github/triggers/players-bb` and push.


## Daily score update
- The Claude scheduled task "Varsity scores and stats (8am + 10pm)" was PAUSED Nov 26; owner turned it back on Dec 1 2026 as "Varsity scores and box scores (daily 10:30pm)": once a day at 10:30pm Pacific, only games that already passed. it finds final scores in news scoreboards (High School On SI, local papers) and adds them with `tools/add_scores.py`. It does not scrape MaxPreps: from the cloud MaxPreps pages come back about a year stale, and automated scraping breaks their terms.
- `tools/add_scores.py` (read its docstring): input lines `fb|YYYY-MM-DD|home|hs|away|as|source`; fills scores for scheduled games, adds unscheduled games that involve a San Diego Section school, reports CONFLICT/SKIPPED and never guesses. `--pending` lists played games with no score, `--names fb|bb` lists team names, `--dry-run` previews. Other spellings go in `tools/data/team_aliases.txt`.
- Player props only cover games in `games.js` with no score (`propCands`/`gDone`): every time a score comes in, also add the next round's games so props move to the upcoming games (owner, Nov 24, v711).
- Football scores live in `games.js`; basketball scores are a trailing `64-58` (home first) on a line of `tools/data/bb_2627_games.txt`, read by `load_games()` and passed through to `basketball.html`.
- Player stats are not updated automatically (news sources rarely publish full box scores). The owner is asking MaxPreps/PlayOn for a data license and ScoreStream for an API quote; the owner wants to expand the app to the whole U.S. The app is free, with no purchases and no gambling (tokens have no cash value; no real-money prices anywhere, removed v459).


## Getting MaxPreps data (if needed again)
Use Claude in Chrome. `javascript_tool` output is cut off at about 1 KB and blocks query-string URLs, so write results into the page DOM and read them with `get_page_text`. Verify hand-transcribed data with a checksum computed in the browser and in Python.



## Marketing
- Set 3 (Nov 9): 10 videos planned by a strategy agent and built by two producer agents. Plan, data, build files and two independent reviews are on branch `marketing-videos` in `tools/marketing/set3/` (read its README). The rendered drafts were sent to the owner but every video is marked FIX (phone-speaker audio, wrong callouts, banned wording on screen, safe area, short end cards). The owner stopped the fix pass; don't restart it unless asked. Real trending songs can't be embedded: ship each video with original music plus a `_nomusic` copy and name the trending sound to add in TikTok/IG.
- Six TikTok/Reels videos (Nov 5) and the tools that made them are on branch `marketing-videos` (`tools/marketing/`, read its README). Player names in videos 1-6 are made up; video 7 ("6 ways to play", Nov 6) uses real players at the owner's request (Darian Webb, Hezekiah Manuel, top 5 Card Draw hand); the owner was told California needs consent (a parent's for minors) to use names in ads. Music is synthesized.




## Things only the owner can do (still open as of Nov 9)
- Supabase SQL editor: run `tools/sql/push.sql`, `owner_brief.sql`, `league_cap_32.sql`, `ring_chaser_online.sql`, `mocks_policies.sql`.
- GitHub secrets for the push sender: SUPABASE_URL, SUPABASE_SERVICE_KEY, VAPID_PRIVATE_KEY, then run the workflow once as a dry run.
- Fill the `[contact email]` placeholder on the privacy page; allow host urdkamhsdjhzhrjwzyoq.supabase.co in claude.ai network settings (owner brief).

## Texas (Dec 6)
- Source is Supabase (`mp` schema, filled by the owner's crawler), not MaxPreps pages. Flow: pg_cron -> mp.export_cache -> RPC mp_export_text -> texas.yml (every 30 min) -> data/ + api/v1. Never edit tx-* files by hand; they are overwritten. Section mapping lives in the SQL view mp.v_tx_schools.
