# Handover for a fresh Claude session (written Dec 4 2026, at v925)

Read `CLAUDE.md` first (rules, workflow, owner preferences). This file is the extra context that lived only in chat.

## Who and what
- Owner = the person chatting. Credit-conscious: short replies, do only what is asked, push every change to `main`, no approval step, no preview files unless asked.
- Product: Varsity, fantasy sports PWA for San Diego high school sports. Site is **varsityfantasy.com** (say that, not the github.io name; the repo name `varsityfantasy.github.io` must stay or GitHub Pages breaks).
- Football = `index.html` (source of truth). Basketball = generated `basketball.html` (never hand edit; run `python3 tools/make_basketball.py`).
- Varsity Bowl (the football mini game) = `tools/gridiron/varsity-bowl.html`, a 480x250 canvas game. Its own globals: G, P, CFG, YD=12, FL, FT, FH, CY.

## Every change checklist
1. Edit. 2. Bump `const CACHE='varsity-vNN'` in `sw.js` AND `const APP_BUILD='vNN · Mon D'` in index.html (line ~4182; it is a STRING, do not turn it into a number; line ~3438 uses `'APP_BUILD='`). 3. `python3 tools/make_basketball.py`. 4. `python3 tools/preview/check_syntax.py`. 5. `grep -c "<<<<<<<" basketball.html tools/make_basketball.py sw.js index.html`, `wc -c sw.js`. 6. Append a line to `docs/HISTORY.md`. 7. `git add` explicit paths (never `ovr/*.json` or `tools/data/ovr_state.json`: uncommitted 20/10/70 overall rebuild, do NOT commit), commit, `git pull --rebase --autostash`, push.
- Another contributor also pushes: take max+1 for the version on conflicts.
- Never print big files (index.html 1.6 MB, stats.js, games.js, ovr.js, cardfonts.css). Use grep -n / sed -n with `| cut -c1-200`.

## Test method for the Bowl
Playwright with `/usr/bin/google-chrome --no-sandbox`. Build a preview with `python3 tools/preview/make_previews.py /tmp/x` and drive `window` globals (`qmGo('school','Carlsbad')`, `choosePlay`, `snap`, `update(1/60)`, `draw()`). Kicks only advance through `draw()`, so loops must call `update(1/60);draw()`. Scratch scripts from past sessions were in /tmp and are gone in a new container.

## Recent work (v914 to v925), by theme
- v914: 121 item audit list implemented. St. Joseph, Francis Parker and other 8-man teams removed from the app.
- v915-921: starter rewards show only undone items; Locker/Shop header buttons brighter cyan; Me tab shows Locker and Shop without a profile; Welcome pack sits in the Locker (not auto granted); first-pack explainer that cards feed "My Team" in the Bowl; share-rank-card-to-Instagram is the first daily task; basketball cards that said "Player"/old design or lacked logos fixed (`gone` handling in make_basketball.py, `tools/data/bb_gone_extra.json`).
- v922: Bowl roster fills every spot: 11 defense (4 DL, 3 LB, 4 DB), offense 1 QB, 1 RB (or 2), 1 TE (or 2), 3 WR, no OL. Second RB lines up as the H-back (`ros.twoBack`, he sits in the TE slot `P.te`); two-back formations get more common.
- v923-924: field goal/XP rework (fast arc through the uprights, bigger ball, kicker/holder animate); own kickoff now a real run: coverage sprints, returner caught and tackled.
- v925: scramble nerfed (speed x.8, less immunity, defenders react in .12 s), handoff delay .3 s (.55 draws), tap either back before the snap in a two-back set to hand off (RB and H-back get different runs via `pickRun(fm,'te',notId)`, `G.runPick2`).

## Open items and loose ends
- Owner never answered: "Do you want to reformat the Varsity Bowl entirely, and what should it look like?" Ask again only if relevant.
- Not verified on screen: onside/squib/out-of-bounds kicks, kickoff end-of-play timing. Scramble nerf amount is a guess (~20 percent); owner may want more or less.
- Football kickoff-time data missing (picks lock flat 7pm PT). Sponsor video captions. About 10 unrecoverable basketball players. Missing logos for 4 schools. Orphaned `gschool`/`cupGo` handlers. Welcome pack legacy free pack vs pick-a-team duplication.
- Scores: a scheduled task runs daily at 10:30pm Pacific (past games only). Do not run score checks by hand unless asked. **It lives on the OLD Claude account and does NOT move with the repo.** A new account must recreate it: see `docs/SCORES_TASK.md` (full prompt). If you are a fresh session on a new account, check your scheduled tasks and, if none exists, ask the owner to confirm, then create it from that file. Do not touch `stats.js` unless asked about player stats.
- Owner is moving to a Team plan on another account: this chat, memory (was off) and projects do not transfer. The repo is the only durable context.

## Owner style
Blunt, informal, sometimes frustrated by slow or floaty animations. Wants things to look like real football (real speed, real tackles). Wants a one or two sentence summary of what changed, plus anything he should know. Declined ideas live in CLAUDE.md "Rules to keep".

## Owner answers (Dec 5)
- Pain points: Bowl animations, Bowl gameplay feel, data problems, slow/buggy app.
- Priority next month: get more users (onboarding, sharing, social, notifications).
- Autonomy: fix, test, ship; ask interactive clarifying questions when it helps. Poor quality/effort is what makes him angry.
- Extra agents wanted: Bowl camera/HUD, accessibility and small phones (both added).
- Agents/skills live in `.claude/agents` (32) and `.claude/skills` (34); router in `docs/ROUTING.md`.
- Slow/buggy: owner rarely notices it but wants NO user to notice (performance-engineer, accessibility-small-phones).
- Data problems that hit most: missing players or logos, wrong schedules, missing scores (cards-engineer, roster-data-steward, schedule-steward, scores-clerk).
- Discovery: word of mouth/school plus Instagram posts about games and certain players (@varsity fantasy Instagram). Likely drop-off: right after the first pack (owner unsure, no analytics yet): onboarding-designer should measure/guess taps and clarity from sign-up to first Bowl game.
- Agents now 33 (schedule-steward added).

## Dashboard plan (owner answers, Dec 5) - NOT BUILT YET
Use agent `dashboard-analyst` + skill `owner-dashboard`. An admin dashboard and `tools/sql/owner_brief.sql` already exist (sign-ups, active users, minutes, tabs, packs, errors, leagues).
Add (counts only, no personal data, admin accounts excluded, SQL delivered as a file for the owner to run):
1. First-session steps: first pack opened, first Bowl game started, first Bowl game finished.
2. Return visits: share of users back on day 1 and day 7.
3. Where users come from: which link/Instagram post/school brought them (a source tag on the link; counts per source).
Reporting the owner chose: a weekly plain-language summary (what grew, what dropped, one suggestion) AND alerts on big changes (sign-ups or errors spike/drop). Not on-demand only.
Alerts/weekly summary need a scheduled task on the new account (see docs/SCORES_TASK.md for how tasks are recreated); keep each run short to save credits.

- Overalls (v933, Dec 5): weights 25% fantasy ppg / 10% season total / 65% position key stats, all within position then ranked section-wide; opponent strength 90% vs section avg + 10% vs own team; QB +3, DB +3.0 flat. Ranks are shared, so boosts ripple to other positions (owner was told; a DB-only separate ranking was offered, undecided).
