# Handover: open items for a fresh session (updated 2026-12-24)

Read `CLAUDE.md` first. This file holds only what is open or decided but not built. The owner's own lists (Inbox, Now, Decisions) are in `~/Documents/Varsity Maps/Claude/`. When something here is done, delete it.

## In progress (each on its own branch and folder)
- Redesign demo: branch `redesign-real-app` (`~/varsity-redesign-app`), demo folder `~/varsity-prototype` (`python3 ~/varsity-prototype/serve.py --open`: new design on port 8940, current on 8941).
- Varsity Bowl smooth drawing: branch `bowl-smooth-dec24` (`~/varsity-bowl-smooth`).
- Fixes approved for the live site: branch `live-fixes-dec24` (`~/varsity-live-fixes`).
- App Store: resubmission after the 4.3(a) rejection. Steps in `native/APP_STORE_STEPS.md`, texts in `docs/appstore/`.
- Crawl of the remaining states: `tools/sections/run_states.sh`, runs in its own time and pulls often.

## Before the redesign (`redesign-real-app`) goes live (owner, Dec 29: everything shipped now must carry over to the new look)
- v1300 (launch fixes) changed the data layer in `js/03-auth-setup.js` (`supaDb`: reads in pages of 1,000, then only rows changed since, Realtime only for leagues, mocks, 1v1 and settings) and needs `tools/sql/launch_scale.sql` (already applied to the database). Without it, everyone past the first 1,000 accounts disappears from the app.
- It also carries fixes 1 to 7 (Dec 25 audit: SD basketball schedule from `tools/sync_bb_games.py`, trophy badge, stamp week, Locker 'Cosmetics collected', same-position heading, total TD, 2026 season, pack reveal scroll) and the data-job retries.
- So: `git fetch origin && git rebase origin/main` (or merge) on `redesign-real-app` before shipping, keep main's `supaDb` unless the redesign changed it on purpose, then rebuild `index.html` and `basketball.html` (never take either side of those two by hand). Check: `grep -c "coll=in.(" index.html basketball.html` must print 1 for each. Apply the same to the demo folder `~/varsity-prototype`.

## Waiting on the owner's yes (branch `claude/final-sweep`, Dec 29)
- Not live. `tools/sql/final_sweep.sql` (account wipe for admin removal, waiver alert word filter, Portal auctions settle every 5 min, push_lease, small cleanups), edge functions push-send (chunked reads, 20 sends at a time, one run at a time, quiet-hour holds moved back) and push-scan (reads every row in pages), plus small app fixes (sign-up note, safety check, privacy page wording, dead cupGo handlers).
- Order to go live: SQL first, then deploy push-send and push-scan, then merge the branch and ship. The redesign must carry these too (see the section above).

## Loose ends
- Bowl: onside, squib and out-of-bounds kicks and the end-of-play timing of kickoffs were never checked on screen.
- Games without a loaded kickoff time count as 7pm Pacific (`KICK` in js/03).
- About 10 basketball players and 4 school logos could not be found.
- iPhone alerts are off until the Apple push key is set (`tools/push/README.md`).
- `bowl-app/` and the `?vbapp=1` mode were made for a separate Bowl app, which the owner decided never to submit: they can go once the Bowl branches are merged. `bowl/` (its privacy and support pages) too, if no App Store Connect record uses those links.

## What the owner cares about
- Next goal: more users (onboarding, sharing, social, alerts). Likely drop-off: right after the first pack.
- People find Varsity by word of mouth at school and Instagram posts about games and players.
- Pain points: Bowl animations and feel, data problems (missing players or logos, wrong schedules, missing scores), slow or buggy app. He wants no user to notice slowness.
- Style: blunt, short replies, wants football that looks real (real speed, real tackles).

## Dashboard (asked Dec 5, partly built)
Built: sign-up funnel and day 1/7/30 return on the admin Growth page. Still to build, counts only (no personal data, admin accounts left out, SQL as a file for the owner to run):
1. First Bowl game started and finished as funnel steps.
2. Where users come from: a source tag on links, counts per source.
3. A weekly plain-language summary (what grew, what dropped, one suggestion) and an alert when sign-ups or errors jump. Needs a scheduled task.
Agent `dashboard-analyst`, skill `owner-dashboard`.
