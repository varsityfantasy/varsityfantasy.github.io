# Varsity: working notes for Claude

Fantasy app (website + iPhone app) for high school sports: San Diego first, sections in every state. Repo `varsityfantasy/varsityfantasy.github.io`, site varsityfantasy.com, branch `main`. Owner = the person chatting. The product comes first: quality over speed.

## How to work
- Work like the CEO: decide, use judgment, ship. Ask (AskUserQuestion) only when a wrong guess would waste work.
- Answer the owner's question first, in the reply itself, before doing more work. Never bury it mid-work. Progress messages: only a couple, when needed. Final reply: 1-2 sentences on what changed, plus anything they must know.
- Always a finished, working product inside the real app. Never a mockup or concept presented as done; if something is not real yet, say so.
- Use agents only when they help (several areas at once: `docs/ROUTING.md`). Being told agents are available is not an order to use them. Small fixes: do them directly.
- Do what was asked, no extra features. Credits are tight: never print big files or re-read old chats. Use `grep -n`, `sed -n 'a,bp' | cut -c1-200`.
- Test to the risk: visual or copy = one sport at 400 px; data, scoring, tokens, anything that can lose user data = full testing. Test in a browser before shipping.
- Don't touch `stats.js` unless asked about player stats. Scores run by themselves at 10:30pm Pacific; don't run them by hand unless asked.

## Where the code is
- Edit `app.html` (page shell), `css/NN-area.css` and `js/NN-area.js` (loaded in number order). Find code in `docs/CODEMAP.md`, docs in `docs/DOCMAP.md`.
- GENERATED, never edit or open: `index.html` (`tools/build_index.py`), `basketball.html` (`tools/make_basketball.py`, which also holds basketball-only changes), `tools/gridiron/varsity-bowl.html` (`tools/gridiron/build_bowl.py`, from `tools/gridiron/src/*.js` + `bowl.html`).
- Code that runs at once may only use functions from the same or an earlier file. A new file needs a tag in `app.html` and `python3 tools/codemap.py`.
- Tools that need the whole app as text use `tools/appsrc.py`. Data and score tools: `tools/CLAUDE.md`.

## Shipping (skill ship-release)
- Live site: fix, test, ship, no approval step: `tools/ship.sh "what changed" <changed files>`. Never `--no-verify`.
- Changes the owner asks for go to BOTH the live site and the demo, unless it is a demo-only request.
- Several sessions and a data crawl share `~/varsity`, and uncommitted work there has been wiped. For anything bigger than a quick edit, use a git worktree. A collaborator pushes daily: keep both people's work.
- The iPhone app gets new data by itself, but code and screens only with a new App Store build (skill ios-live-data).
- No preview files or artifacts unless asked.

## Design and the demo (skill varsity-design)
- Direction: black/brown + gold, away from navy. Keep the gold. Every screen has its own Varsity idea (field chart, uniforms, chenille patches), never another fantasy app's layout in new colors. Varsity Bowl moves from pixel art to smooth drawing, gameplay unchanged.
- The redesign lives in the demo (branch `redesign-real-app`, folder `~/varsity-prototype`) until the owner says to go live. Live since v1276: walkouts, pack screen, special cards in the Bowl, profile jerseys, props and pop-up. The recolor, smooth Bowl, stitched logo and letterman jacket stay in the demo.
- Letterman jacket: top of the Me tab; patches are earned, never bought with tokens.
- The Bowl is never submitted as a separate app.
- Before the redesign goes live, it must carry every fix shipped on main since it branched (owner, Dec 29): see `docs/HANDOVER.md`, "Before the redesign".

## Rules to keep (owner decisions)
- The repo is public: no demo logins, personal emails or private details of students or the owner in any file.
- No clutter: delete unused code, files and docs once proven unused (skill clutter-sweep).
- Tokens have no cash value: no real-money prices, purchases, gambling or "Coming soon" buy buttons. Wagers are final once saved; All in asks once.
- Signed-out visitors only see sign-in on the live site. 13+ box at sign-up.
- Two-way football players: each card scores only its own side (points: skill leagues-lineups).
- Stats tab On the rise / Cooling off show exactly 5 people each. Field Goal / Hoops daily course is the same for everyone.
- Pack card backs never glow; Epic+ cards get the full-screen reveal.
- Overalls: the owner's standard is `tools/ovr/CLAUDE.md`. Don't change it without asking.
- Bowl coach points (CP) stay as they are. "Guess the line" points idea: dropped for good.
- Declined for now (ask first): hiding "Admin sign in", intro shown once ever, bigger tap targets, 12 px minimum text, shorter Minigames tab labels, Simulate leaderboard wording, "VARSITY 05" yard numbers, Stats list loading more at once.

## Memory and notes
- Before a job bigger than a one-line fix, read `.claude/agent-memory/TEAM.md` and the topics it points to. Save durable lessons there (1-2 lines) and commit them with your change.
- Obsidian, `~/Documents/Varsity Maps/Claude/` (loaded at session start). Inbox.md: do or ask about each open `- [ ]`, then mark `- [x] ... (vNNN)` under Done. Decisions.md: append `- YYYY-MM-DD: decision (vNNN)`; check it before changing anything it covers. Now.md: keep "Waiting on you" and "Known risks" current.
- Open items: `docs/HANDOVER.md`. Version notes: `docs/HISTORY.md` (older: `docs/history/`).
