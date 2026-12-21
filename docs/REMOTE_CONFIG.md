# Remote config: change the app without an App Store build

Edit `config.json` in the main folder, commit and push. The website and the iPhone app read it at launch and when reopened (at most every 10 minutes).

**The rule: data only, never code.** The file can switch listed features on or off, change listed texts and show one announcement. It cannot add screens, scripts, HTML or links to other sites. **New screens still need a build.**

**For App Review:** don't use a switch to hide something from Apple and turn it on after approval. Apple treats hidden features as a violation. Submit with everything on.

## Keys
| Key | What it does |
|---|---|
| `flags` | `false` hides a feature, `true` or left out shows it (list below) |
| `kill.ads` | `true` stops sponsor videos and hides their main buttons (tokens, free daily pack, extra tries, revives). Website banner ads are separate. |
| `kill.push_promo` | `true` stops the "Turn on alerts?" pop-up. Alerts people already get keep coming. |
| `banner` | one announcement under the header, or `null` |
| `copy` | your wording for a listed text, up to 140 characters |
| `min_native_build` | iPhone app builds below this version number see "A new version of Varsity is in the App Store" (1240 means v1240; 0 = off) |
| `store_url` | the app's `https://apps.apple.com/...` link. The update message does not show without it. |

**Flags:** `wrapped` (Wrapped banner), `invite_card` (invite card on Me), and the Play tiles `game_fg` (Field Goal / Hoops), `game_rc` (Ring Chaser), `game_draw` (5 Card Draw), `game_sim` (10-0). A tile switch hides the tile only; an old link still opens the game.

**Copy:** `wrapped_line`, `wrapped_locked_line`, `invite_line` (Me, before your first invite), `sponsor_video_label` (Get tokens), `empty_games` (no schedule yet), `empty_portal` (Transfer Portal, no cards), `alerts_ask_line` (alerts pop-up).

**Banner:**
- `id`: letters, numbers, dashes. People who close a banner never see that `id` again, so use a new one each time.
- `text`: up to 140 characters; under 70 looks best.
- `cta_label` (up to 18 characters) and `cta_url`: optional button, both or neither. Links must start with `https://` and go to varsityfantasy.com, varsityfantasy.github.io or apps.apple.com. `https://varsityfantasy.com/#shop` opens the Shop inside the app (also `#minigames`, `#groups`, `#games`, `#league`, `#me`, `#locker`).
- `from`, `until`: optional, like `"2026-12-24"` (whole days, phone's time) or `"2026-12-24T18:00:00-08:00"`.
- `dismissible`: `false` removes the close button. Default is `true`.

## Example
```json
{
  "flags": { "game_rc": false },
  "kill": { "ads": false, "push_promo": false },
  "banner": {
    "id": "playoffs-1",
    "text": "Playoff brackets are open. Pick every winner.",
    "cta_label": "Make picks",
    "cta_url": "https://varsityfantasy.com/#minigames",
    "from": "2026-12-24",
    "until": "2026-12-27"
  },
  "copy": { "empty_portal": "No cards up right now. Be the first to list one." },
  "min_native_build": 0,
  "store_url": ""
}
```

## If something is wrong
A typo cannot break the app. Bad JSON is ignored and phones keep the last good copy; a bad value is skipped. A banner with a bad date does not show at all.
Check before pushing: `python3 -m json.tool config.json`. Checker tests: `node tools/preview/test_remote_config.mjs`.
Adding a new flag or text means adding it to the lists at the top of `js/42-remote-config.js`, which needs a build.
