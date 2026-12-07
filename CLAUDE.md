# Varsity: working notes for Claude

Fantasy-sports PWA for San Diego high school sports. Repo `varsityfantasy/varsityfantasy.github.io` (site: varsityfantasy.com), work on `main`, push every change. Owner = the person chatting.

## HOW TO WORK (owner, Nov 28: credits are tight)
- Do only what the task needs. No extra checks, no extra features, no re-reading old chats.
- NEVER cat/print big files (index.html 1.6 MB, games.js, stats.js, ovr.js, HISTORY.md, NOTES.md). Use `grep -n` / `sed -n 'a,bp'` / python filters that print only the needed lines. Cap output (`| head -20`, `cut -c1-200`).
- Find code with `grep -n "name" index.html`. Read feature history with `grep -n "vNNN\|keyword" docs/HISTORY.md` (do not open it whole). Old rules/background: `grep -n "^## " docs/NOTES.md` then read one section.
- Test once (syntax check + one quick browser check only when the change is visual). Short replies, caveman style ok.
- Efficiency rules (owner, Dec 7): (a) do small one-file fixes directly instead of sending an agent, whenever that doesn't hurt quality; (b) bundle related small fixes into ONE agent run, never one run per fix; (c) scale testing to risk: low-risk visual/copy changes = one sport, one width (400px), no old-build comparison; full testing (both sports, 360/400/1280, old-vs-new comparison, Supabase scans) only for data, scoring, money/tokens and anything that can lose user data.
- Do NOT touch `stats.js` unless the owner asks about player stats. Scores task is ON again (owner, Dec 1): a scheduled task runs daily at 10:30pm Pacific, past games only; do not run score checks by hand unless asked.

- Box scores (Nov 29): basketball = `python3 tools/sync_bb_box.py write` (from the daily players collector, which now re-reads recent games until both teams post), then make_basketball. Football finals/playoffs = run `collect_week.js` in the browser by fetching it from raw.githubusercontent (no pasting), copy back only `__Z` plus a roster subset filtered to the players in those games. Never copy big data through the chat.
- Card fonts live in `cardfonts.css` (data URLs, 250 KB): never open it. Cap grep output with `| cut -c1-200` (index.html line ~1262 is a 32 KB CSS line).

## How the repo works
- `index.html` is the football app and the single source of truth. Single file, no build step. Supabase for accounts and leagues.
- `basketball.html` is GENERATED. Never edit it by hand. After any change to `index.html` or `tools/make_basketball.py`, run `python3 tools/make_basketball.py` and commit both files. All basketball-only changes go in `tools/make_basketball.py` (string replacements on the football source, plus data and CSS).
- `tools/data/bb_2526_players.txt`: real 2025-26 San Diego Section boys basketball rosters and season per-game stats from MaxPreps (127 schools). `tools/data/bb_2627_games.txt`: the real 2026-27 schedule (about 1,456 games, Nov 14 2026 to Feb 13 2027, no scores yet).
- `stats.js`: football's MaxPreps box-score stats (`window.MAXPREPS`, about 1 MB), moved out of index.html in v364. **Only open or read it when the owner explicitly asks about player stats/MaxPreps data**; app changes never need it. `tools/fb_boxscores/merge.py` writes it. Basketball still bakes its own stats into basketball.html.
- `ovr.js`: player overalls shown on cards (`window.OVR_ALL`, each value `[OVR, 4 percentiles]` since v439). Football (v788): `tools/ovr/update_ovr.py` (never copy make_ovr.py football output over it). Basketball (v789): `tools/ovr/update_ovr_bb.py`. Rebuild and copy it after OVR changes. `sw.js` must never be empty (it was 0 bytes from v428 to v435): check `wc -c sw.js` before pushing.
- iOS app live updates (v855): the app downloads the files listed in `ota-files.txt` whenever sw.js CACHE goes up, and runs them next launch (`native/launcher.html`, 'OTA' block in index.html). A NEW code file the app loads must be added to `ota-files.txt`, or the app will not get it without an App Store build.
- `games.js`, `logos.js` (school logos), `sw.js` (service worker). **Bump `const CACHE='varsity-vNN'` in `sw.js` and `APP_BUILD` in `index.html` on every change.** Another contributor also pushes, so `git pull --rebase` before pushing; on a conflict keep both people's work and take max+1 for the version.
- Never commit conflict markers: after any rebase run `grep -c "<<<<<<<" basketball.html tools/make_basketball.py sw.js index.html`.
- Tools: `python3 tools/preview/check_syntax.py` (syntax-checks every inline script) and `python3 tools/preview/make_previews.py [out_dir]` (builds the two single-file demo previews). `python3 tools/preview/make_newuser_preview.py [out_dir]` builds `varsity-*-newuser.html`: the real sign-up flow with a fake in-memory Supabase ("Fill demo answers" button), works inside the claude.ai file viewer's sandbox. `tools/cleanup/` (v365): dead-CSS/JS finders and a 130-screen pixel-diff harness (`shots.py` + `diff.py`) for checking big refactors.

## Standing preferences from the owner
- After each change: commit and push to `main`. Do NOT send preview files after app changes (owner, Nov 9 2026): only send them (`make_previews.py`, then SendUserFile both `varsity-basketball.html` and `varsity-football.html`) when the owner asks for them.
- The owner also has a private artifact page with both previews: https://claude.ai/artifact/2xj2HfG4M4WiKrj7TnxFmL (slug `0fe0f16f-75c5-4b8c-a206-03dac0615e2b`; the files are `index.html` = basketball, `varsity-basketball.html`, `varsity-football.html`). Republish it with the new preview files after changes if asked to show it in the side panel.
- Agents/skills work mode (owner, Dec 5): fix, test, ship; but ask the owner clarifying questions with AskUserQuestion whenever insight would help (he welcomes them). Quality and effort must be high: he gets angry at sloppy work, not at questions. Priority this month: get more users. Top pain points: Bowl animations, Bowl feel, data problems, slow/buggy app.
- Short replies. Say what changed in one or two sentences, mention anything the owner should know.
- No approval step (owner, Nov 6 2026): make the change, test it, ship it. (Earlier the owner wanted a picture before each change; that is withdrawn.)
- Test changes in a browser (Playwright with `/usr/bin/google-chrome --no-sandbox`, open a preview file) before shipping.

## Rules to keep (owner decisions that are easy to break)
- Declined for now (do not do without asking): hiding "Admin sign in", intro shown once ever, bigger tap targets, 12 px minimum text, shorter Minigames tab labels, Simulate leaderboard wording, "VARSITY 05" yard numbers, Stats list loading more at once.
- Wagers are final once saved (no Remove); All in asks once to confirm. Tokens have no cash value; no real-money prices or 'Coming soon' purchase buttons (v459; no purchases, no gambling). Pay-for-tokens was NOT built.
- Signed-out visitors only see the sign-in screen on the real site (previews run in demo mode). 13+ box at sign-up.
- Two-way football players: each card scores only its own side. Football defense scoring: tackle 1.25, TFL 2, sack 3, INT 5, PBU 2, FF 4, FR 3, def TD 6.
- Stats tab On the rise / Cooling off show exactly 5 people each.
- Field Goal / Hoops: the daily course must be identical for everyone (everything random is seeded per goal). Pack card backs never glow; Epic+ cards get the full-screen reveal.
- `games.js` was filled from MaxPreps schedule pages on Nov 8 (v335); `Castle` = `Castle Park` in team_aliases.txt is wrong for MaxPreps' 'Castle'.

- OVERALL STANDARD (owner, Dec 5, v933): every football section's overalls come from `tools/ovr/update_ovr.py` with 65% position key stats per game / 25% fantasy ppg / 10% fantasy season total (all within position, then ranked section-wide); opponent strength 90% vs section average + 10% vs the player's own team; QB +3, DB +3.0 flat (equal points, not a percent). 99s (owner, Dec 6): only if earned (the standard's score rounds to 99) with 6+ games, at most 1 per 500 players per section in football and 1 per 400 in basketball, rounded UP (200 -> 1, 501 -> 2, 4,000 -> 8; v961; a max, never a quota). Every state's sections use this engine (basketball: `update_ovr_bb.py`). Also Dec 6: no overall for 6/8/9-man football (MaxPreps league labels); basketball games before Nov 1 do not count; listed roster positions win, otherwise an estimate from dominant stats shown with a quiet 'est.'; fake/duplicate rows skipped (`tools/ovr/clean.py`). Do not change without asking. `overalls.yml` rebuilds automatically after every data workflow plus weekly; `tools/ovr/health.py` writes `ovr/health.json` and blocks publishing on hard problems.

## Where details are
- `docs/DOCMAP.md` (GENERATED, read this before any other doc): every doc and big file, what is in it, a `sed -n` line for each NOTES/HANDOVER section, and a topic index into HISTORY.md (newest versions with line numbers). Rebuild with `python3 tools/docmap/make_docmap.py` whenever a doc changes.
- `docs/NOTES.md`: accounts/profiles, basketball decisions, other sections, daily score update, MaxPreps, marketing, owner-only to-dos.
- `docs/HANDOVER.md`: catch-up for a fresh session (recent work, open items, checklist).
- `docs/SCORES_TASK.md`: the daily score-update scheduled task prompt. Scheduled tasks are per account: recreate it on a new account.
- Visual work: read `.claude/skills/varsity-design/SKILL.md` first (tokens, Friday-night-lights look, AI-made tells to avoid); redesigns go to `brand-designer`.
- `.claude/skills/`: saved skills (ship-release, bowl-qa-harness, game-feel-check, bowl-kicking, ...). Use them; `tools/gridiron/qa/` holds the Bowl test harness.
- `.claude/agents/` (36 agents) and `docs/ROUTING.md` (which agents to send for which problem). When the owner reports something bigger than a one-line fix, send `executive-agent` first: it routes with that table, sends only the 1-3 that fit, checks quality, then release-manager ships. Small one-file fixes: do them directly.
- Solar system live feed (owner, Dec 5): the owner's artifact "Varsity agent system" (slug `97967e95-ac01-441a-a011-fd3c2b1f094d`) shows agent work live. Report with the claude-artifacts `db_write` tool (find it with ToolSearch `db_write`), one set op, path `events/e<unix seconds>`, data `{kind, t, ts}` (ts = unix ms):
  - task start: `kind:"task"`, `t:` the task in under 80 chars, `agents:["exact-agent-name",...]` (the ones you are sending). The page launches a rocket and the ships.
  - big step or handoff (optional, max 3 per task): `kind:"step"`, `t`, `agent`.
  - after the push: `kind:"done"`, `t:` the commit subject, `agent:"release-manager"`.
  If the tool is missing or refuses (e.g. the other contributor, who does not own the page), skip silently: never block work on it, never mention it in chat.
- Agent memory (Dec 5): every agent has `memory: project`, so its lessons live in `.claude/agent-memory/<agent>/MEMORY.md` and are committed, so both contributors' agents share them. Commit those files with your change (they are small); on a rebase conflict keep both sides' lessons.
- `docs/HISTORY.md`: one note per version from v900 on (append new notes there, not here). Older notes are archived by month in `docs/history/` (e.g. `docs/history/2026-11.md`): grep there for old features.
