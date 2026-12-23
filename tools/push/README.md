# Varsity phone notifications (Web Push, league events only)

Dec 2026. Replaces the Nov GitHub Actions sender (removed v720: it failed every 5 minutes because its secrets were never added, and each failure emailed the owner). No GitHub secrets or workflow any more: everything runs in Supabase.

- **App** (`js/33-player-sheet-push-gate.js`): opt-in only. Asks at a meaningful moment (just joined/made a league, or the league draft is waiting/live), never on first open, once per device, and only opens Notification settings; the phone's own prompt comes from the Turn on button. One switch per kind: Draft (`clock`), Trades (`trade`), Waivers (`waiver`), Matchup results (`results`), Empty lineup spot (`lineup`), plus quiet hours (default 9 PM-8 AM). iPhone: only from the Home Screen (iOS 16.4+), the app says so instead of showing Turn on. The App Store app cannot get web push, so there the same switches register an Apple push token through the `VarsityNative` plugin (`natPush`, saved with `push_save_apns`). `PUSH_OFF=true` turns it all off again and unsubscribes phones once.
- **Queue** (`tools/sql/push_league.sql`, after `tools/sql/push.sql`): `push_queue` rows, one per alert. A trigger on league docs writes draft started / on the clock / trade offer / trade accepted; the app reports matchup finals (`push_results`) and 3am waiver results (`push_waivers`), any member's app, first report wins, and its own empty starter spots (`push_lineup`, reminder 3 h before the week's first kickoff). Rows are only made for people with a subscription.
- **Sender** (`tools/functions/push-send/`, edge function): sends due rows, skips switched-off kinds, holds during quiet hours, drops expired rows (on the clock: 10 min), max 3 per phone per run, removes dead phones. Woken by the trigger (pg_net) and by pg_cron every minute. `POST {"dry":true}` = dry run.
- Not built: "draft starting soon" (drafts have no scheduled time; the commissioner starts them, so we send "Your draft started").

- **App Store phones** (`tools/sql/push_apns.sql`, `tools/functions/push-send/apns.mjs`): a `push_subs` row with `kind='apns'` and endpoint `apns:<token>`. Same queue, switches, quiet hours and text as web phones. Sent to Apple's live server, then its test server for Xcode builds. Dead tokens are removed.

- `mod_alert` (`tools/sql/mod_alerts.sql`) queues cat `mod` rows: every admin account with alerts on hears about a new report or a photo to approve. Alerts from somebody you blocked are dropped (`push_block_guard`, `tools/sql/safety_alerts.sql`).
- **Is the Apple key in?** Run in the SQL Editor, then look at `net._http_response` a few seconds later: `apple_key` says `ok` or `missing or bad`, and nothing is sent.
  `select net.http_post(url := url, body := '{"dry":true}'::jsonb, headers := jsonb_build_object('Content-Type','application/json','x-push-secret',secret)) from public.push_cfg where id = 1;`
  `select status_code, content from net._http_response order by id desc limit 1;`
- **No key at release time:** set `APP_PUSH=false` in `js/33-player-sheet-push-gate.js`, rebuild, and the App Store build shows no alert buttons at all.

## App Store push: owner steps (once)
1. developer.apple.com > Certificates, Identifiers & Profiles > Identifiers > `com.varsityfantasy.app`: tick **Push Notifications**, Save.
2. Same site > Keys > **+**: name it "Varsity push", tick **Apple Push Notifications service (APNs)**, Configure: environment **Sandbox & Production**, Team Scoped. Register, then download the `.p8` file (Apple lets you download it only once). Note the **Key ID**; the **Team ID** is under Membership details.
3. Supabase > SQL Editor: run all of `tools/sql/push_apns.sql`.
4. Supabase > Edge Functions > Secrets: add `APNS_KEY_P8` (the whole text of the .p8 file, BEGIN and END lines included), `APNS_KEY_ID`, `APNS_TEAM_ID`. Never put the .p8 in this repo.
5. Deploy `push-send` with all three files (`index.ts`, `plan.mjs`, `apns.mjs`) and JWT checking off: `supabase functions deploy push-send --no-verify-jwt`. The CLI expects them in `supabase/functions/push-send/`, so copy the folder there first.
6. In a new app build on a real iPhone: Settings > Notification settings > Turn on. If nothing arrives, look for `apns` lines in the push-send logs.

## Owner setup (web push)
See `~/Documents/Varsity Maps/Claude/Push setup.md` (step by step).

## Tests (no network)
`node tools/push/test.mjs` (planner: who gets what, quiet hours, expiry, per-kind switches, 3-per-run cap; Apple push: key signing, live/test server, dead tokens).
