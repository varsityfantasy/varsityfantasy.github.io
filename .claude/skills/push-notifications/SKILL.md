---
name: push-notifications
description: Work on phone push notifications (league alerts: draft clock, trades, waivers, matchup final, empty lineup spot).
---

# Push
- Read `tools/push/README.md` first. App: `js/33-player-sheet-push-gate.js` (`PUSH_OFF`, `PUSH_CATS`, `pushAskMaybe`, `pushLeagueSync`). Queue + trigger + RPCs: `tools/sql/push_league.sql`. Sender: Supabase edge function `tools/functions/push-send` (pure logic in its `plan.mjs`, tested by `node tools/push/test.mjs`).
- The old GitHub workflow sender is gone (it failed every 5 min without secrets and emailed the owner, v720). Never add a scheduled sender that can fail loudly.
- Before going live: the edge function dry run (`POST {"dry":true}` with the x-push-secret header). Owner steps: `~/Documents/Varsity Maps/Claude/Push setup.md`.
- Opt-in only, short copy, league events only, nothing that markets to minors; quiet hours on by default.
