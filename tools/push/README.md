# Varsity phone notifications (Web Push, league events only)

Dec 2026. Replaces the Nov GitHub Actions sender (removed v720: it failed every 5 minutes because its secrets were never added, and each failure emailed the owner). No GitHub secrets or workflow any more: everything runs in Supabase.

- **App** (`js/33-player-sheet-push-gate.js`): opt-in only. Asks at a meaningful moment (just joined/made a league, or the league draft is waiting/live), never on first open, once per device, and only opens Notification settings; the phone's own prompt comes from the Turn on button. One switch per kind: Draft (`clock`), Trades (`trade`), Waivers (`waiver`), Matchup results (`results`), Empty lineup spot (`lineup`), plus quiet hours (default 9 PM-8 AM). iPhone: only from the Home Screen (iOS 16.4+), the app says so instead of showing Turn on. The App Store wrapper (Capacitor) cannot get web push. `PUSH_OFF=true` turns it all off again and unsubscribes phones once.
- **Queue** (`tools/sql/push_league.sql`, after `tools/sql/push.sql`): `push_queue` rows, one per alert. A trigger on league docs writes draft started / on the clock / trade offer / trade accepted; the app reports matchup finals (`push_results`) and 3am waiver results (`push_waivers`), any member's app, first report wins, and its own empty starter spots (`push_lineup`, reminder 3 h before the week's first kickoff). Rows are only made for people with a subscription.
- **Sender** (`tools/functions/push-send/`, edge function): sends due rows, skips switched-off kinds, holds during quiet hours, drops expired rows (on the clock: 10 min), max 3 per phone per run, removes dead phones. Woken by the trigger (pg_net) and by pg_cron every minute. `POST {"dry":true}` = dry run.
- Not built: "draft starting soon" (drafts have no scheduled time; the commissioner starts them, so we send "Your draft started").

## Owner setup
See `~/Documents/Varsity Maps/Claude/Push setup.md` (step by step).

## Tests (no network)
`node tools/push/test.mjs` (planner: who gets what, quiet hours, expiry, per-kind switches, 3-per-run cap).
