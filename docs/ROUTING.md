# Who to send (router). executive-agent uses this table for any job bigger than a one-line fix. Send every agent whose area the job really touches (usually 1-4, up to 6 for big jobs), in parallel when their files do not overlap; plus a checker (qa-tester etc.) for visible changes. Not every agent: only areas the job touches.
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
| iOS/OTA | ios-engineer |
| Slow/heavy | performance-engineer |
| Code structure, refactor, moving/splitting code files, dead code / clutter sweep (clutter-sweep skill), build tools (build_index, appsrc, codemap) | code-architect (+ performance-engineer for weight) |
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
| Anything multi-step, or not sure who | executive-agent (it routes, checks quality, ships) |
ALWAYS last: release-manager ships. Fix flow: executive-agent -> engineer -> qa-tester -> release-manager.
