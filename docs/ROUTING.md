# Who to send (router)
Use agents only when they help: one-area work is done directly (the matching skill and that agent's memory are enough). For a job that spans several areas, send one agent per area it really touches, in parallel when their files do not overlap, plus a checker for visible changes.

| Problem | Send |
|---|---|
| Kick/FG/XP/kickoff looks wrong | kicking-engineer, then bowl-qa-tester |
| Run, handoff, scramble, tackle | run-game-engineer (+ defense-ai-engineer if defenders) |
| Passing | pass-game-engineer |
| Defense feels too easy/hard | defense-ai-engineer, balance-analyst |
| Formations, play calls | playbook-designer |
| Roster/My Team in the Bowl | roster-builder |
| Cards, packs, logos, "Player" cards | cards-engineer (+ roster-data-steward) |
| Locker, Shop, Me, rewards | locker-shop-engineer |
| Leagues, lineups, scoring | leagues-engineer |
| Stats tab, ranks | stats-ranks-engineer |
| Tokens, wagers, referrals | economy-guardian |
| Sign-up, tutorial, first session | onboarding-designer |
| Basketball-only | basketball-engineer |
| Scores | scores-clerk |
| Wrong/missing schedules, kickoff times | schedule-steward |
| Schools, aliases, logos | roster-data-steward |
| Player stats | stats-data-steward, ovr-analyst |
| Accounts, SQL | backend-guardian |
| iPhone app, App Store, live data | ios-engineer |
| Slow/heavy | performance-engineer |
| Code structure, splitting files, dead code, build tools | code-architect (+ performance-engineer for weight) |
| Memory or docs messy/outdated, after a big job, Obsidian maps | memory-steward |
| Not sure what is broken | qa-tester |
| Looks off (small fix) | ui-designer |
| Redesign, new screen, looks generic or AI-made, share image, marketing page | brand-designer |
| Camera, scoreboard/HUD, on-screen text in the Bowl | bowl-camera-hud |
| Small phones, fit, readability | accessibility-small-phones |
| Social, growth | growth-marketer |
| Data license, partners | partnerships-drafter |
| Legal/company questions | legal-prep-assistant |
| Push notifications | notifications-engineer |
| Dashboard, user metrics, funnels | dashboard-analyst |
| Nationwide data | sections-engineer |
| Several areas at once | executive-agent (it routes and checks quality) |

Flow: engineer, then qa-tester or bowl-qa-tester for visible changes, then ship (release-manager or the main session, `tools/ship.sh`).
