# DOCMAP: where every piece of knowledge lives (GENERATED)
Do not edit by hand: run `python3 tools/docmap/make_docmap.py` after changing any doc (release-manager does this when shipping).
Rule: open this first, then read ONLY the one section or line it points to. Never cat a big file.

## Docs
| File | Size | What is in it | When | How |
|---|---|---|---|---|
| `CLAUDE.md` | 8 KB | Rules, workflow, owner preferences, 'Rules to keep' | Every session, first | Read whole (small) |
| `docs/HANDOVER.md` | 7 KB | Catch-up: recent work, open items, owner answers, dashboard plan | Fresh session / new account | Read whole (small) |
| `docs/ROUTING.md` | 2 KB | Which agent fixes which problem | Before sending agents | Read whole (small) |
| `docs/DOCMAP.md` | 7 KB | This index | Before opening any other doc or big file | Read whole |
| `docs/NOTES.md` | 10 KB | Accounts, basketball decisions, other sections, MaxPreps, marketing, owner to-dos | Background on one topic | Pick a section below, read only its lines |
| `docs/HISTORY.md` | 87 KB | One note per version (why things are the way they are) | Only when you need why/when a feature changed | Use the topic index below, then sed -n that line |
| `docs/SCORES_TASK.md` | 4 KB | Daily scores scheduled-task prompt | Recreating the scores task | Read whole (small) |
| `docs/API.md` | 2 KB | Read-only public API v1 | API work only | Read whole (small) |
| `README.md` | 3 KB | Repo overview | Rarely | Read whole (small) |

## Big code/data files (never open whole)
| File | Size | What | How to look |
|---|---|---|---|
| `index.html` | 2,173 KB | Football app page shell (v993): HTML + tags; the code is in css/ and js/ | see docs/CODEMAP.md |
| `docs/CODEMAP.md` | 31 KB | GENERATED: every css/ js/ file of the app with its functions and classes | grep -n NAME docs/CODEMAP.md |
| `basketball.html` | 2,748 KB | GENERATED from index.html + css/ + js/; never edit or read | edit tools/make_basketball.py instead |
| `tools/gridiron/src/` | 4 KB | Varsity Bowl mini game source (built into varsity-bowl.html) | find NAME in docs/CODEMAP.md, grep that file, read 20-40 lines |
| `stats.js` | 1,093 KB | Football MaxPreps stats | only when the owner asks about player stats |
| `ovr.js` | 136 KB | Player overalls (generated) | never read; rebuild with tools/ovr/update_ovr.py |
| `games.js` | 43 KB | Schedules | grep -n 'School' games.js | cut -c1-200 |
| `cardfonts.css` | 211 KB | Card fonts as data URLs | never open |
| `claimidx.js` | 103 KB | Claim index (generated) | grep only |

## Sections of docs/NOTES.md
| Section | Read just this |
|---|---|
| Accounts, sign-in and profiles (Nov 9, v357-v379) | `sed -n '3,12p' docs/NOTES.md` |
| Basketball decisions already made (do not undo without asking) | `sed -n '13,28p' docs/NOTES.md` |
| Other sections (v490) | `sed -n '29,35p' docs/NOTES.md` |
| Daily score update | `sed -n '36,43p' docs/NOTES.md` |
| Getting MaxPreps data (if needed again) | `sed -n '44,48p' docs/NOTES.md` |
| Marketing | `sed -n '49,55p' docs/NOTES.md` |
| Things only the owner can do (still open as of Nov 9) | `sed -n '56,60p' docs/NOTES.md` |
| Texas (Dec 6) | `sed -n '61,62p' docs/NOTES.md` |

## Sections of docs/HANDOVER.md
| Section | Read just this |
|---|---|
| Who and what | `sed -n '5,10p' docs/HANDOVER.md` |
| Every change checklist | `sed -n '11,15p' docs/HANDOVER.md` |
| Test method for the Bowl | `sed -n '16,18p' docs/HANDOVER.md` |
| Recent work (v914 to v925), by theme | `sed -n '19,25p' docs/HANDOVER.md` |
| Open items and loose ends | `sed -n '26,32p' docs/HANDOVER.md` |
| Owner style | `sed -n '33,35p' docs/HANDOVER.md` |
| Owner answers (Dec 5) | `sed -n '36,46p' docs/HANDOVER.md` |
| Dashboard plan (owner answers, Dec 5) - NOT BUILT YET | `sed -n '47,56p' docs/HANDOVER.md` |

## HISTORY.md topic index (newest first, max 8 per topic)
258 version notes. Read one with `sed -n 'LINEp' docs/HISTORY.md | cut -c1-600`. Not listed? `grep -n 'keyword' docs/HISTORY.md | cut -c1-200 | tail`.

- **Bowl kicking:** v1212 (L383), v1166 (L355), v1122 (L323), v1021 (L232), v924 (L85), v923 (L84), v911 (L58)
- **Bowl run game:** v1205 (L381), v1166 (L355), v1110 (L313), v1028 (L238), v1017 (L228), v1006 (L217), v1004 (L215), v997 (L208)
- **Bowl pass game:** v1166 (L355), v1135 (L336), v1020 (L231), v1019 (L230), v1007 (L218), v992 (L203), v978 (L166), v970 (L146)
- **Bowl defense AI:** v1212 (L383), v1189 (L365), v992 (L203), v924 (L85), v923 (L84)
- **Bowl playbook/roster:** v1212 (L383), v1189 (L365), v1185 (L361), v1153 (L350), v1127 (L328), v1087 (L290), v1084 (L287), v1051 (L260)
- **Bowl camera/HUD:** v1193 (L370), v1170 (L358), v1141 (L342), v1136 (L337), v1134 (L335), v1133 (L334), v1132 (L333), v1125 (L326)
- **Cards & packs:** v1234 (L392), v1233 (L391), v1232 (L390), v1222 (L388), v1219 (L387), v1211 (L382), v1198 (L375), v1196 (L373)
- **Locker/Shop/Me:** v1211 (L382), v1199 (L376), v1198 (L375), v1197 (L374), v1196 (L373), v1188 (L364), v1131 (L332), v1126 (L327)
- **Leagues & lineups:** v1204 (L380), v1196 (L373), v1192 (L369), v1191 (L368), v1190 (L366), v1189 (L365), v1046 (L255), v1045 (L254)
- **Stats & ranks:** v1222 (L388), v1200 (L377), v1199 (L376), v1194 (L371), v1143 (L344), v1141 (L342), v1123 (L324), v1079 (L282)
- **Overalls (OVR):** v1198 (L375), v1156 (L353), v1155 (L352), v1154 (L351), v1123 (L324), v1122 (L323), v1079 (L282), v1077 (L280)
- **Tokens/wagers/rewards:** v1219 (L387), v1211 (L382), v1198 (L375), v1184 (L360), v1139 (L340), v1098 (L301), v1090 (L293), v1041 (L250)
- **Onboarding/sign-up:** v1169 (L357), v1152 (L349), v1151 (L348), v1140 (L341), v1138 (L339), v1137 (L338), v1136 (L337), v1135 (L336)
- **Basketball:** v1227 (L389), v1217 (L386), v1214 (L385), v1205 (L381), v1170 (L358), v1169 (L357), v1160 (L354), v1115 (L318)
- **Scores & box scores:** v1227 (L389), v1222 (L388), v1217 (L386), v1205 (L381), v1170 (L358), v1160 (L354), v1115 (L318), v1075 (L278)
- **Schedules:** v992 (L203), v991 (L202), v990 (L201), v927 (L88), v918 (L78)
- **Logos & schools:** v1214 (L385), v1193 (L370), v1191 (L368), v1186 (L362), v1185 (L361), v1160 (L354), v1145 (L346), v1143 (L344)
- **Accounts/Supabase:** v1233 (L391), v1232 (L390), v1222 (L388), v1199 (L376), v1197 (L374), v1187 (L363), v1144 (L345), v1143 (L344)
- **Notifications:** v1235 (L393), v1021 (L232)
- **iOS/OTA:** v1235 (L393), v963 (L139)
- **Performance:** v1072 (L276), v1002 (L213), v1001 (L212), v997 (L208), v912 (L65)
- **Service worker/PWA:** v1004 (L215), v1003 (L214), v979 (L167), v965 (L141), v947 (L112)

Latest 10 notes: v1235 (L393), v1234 (L392), v1233 (L391), v1232 (L390), v1227 (L389), v1222 (L388), v1219 (L387), v1217 (L386), v1214 (L385), v1213 (L384)

## Agents and skills
- Agents: `.claude/agents/*.md` (router: docs/ROUTING.md). Agent memory: `.claude/agent-memory/<agent>/MEMORY.md`.
- Skills: `.claude/skills/<name>/SKILL.md`: basketball-build, big-file-navigation, bowl-balance-sim, bowl-defense-ai, bowl-kicking, bowl-pass-game, bowl-playbook-roster, bowl-qa-harness, bowl-run-game, bug-triage, cards-packs, clutter-sweep, daily-scores, data-audit, design-review, exit-readiness, game-feel-check, ios-ota-update, leagues-lineups, legal-prep, locker-shop-me, new-user-walkthrough, onboarding-tutorial, ovr-rebuild, owner-dashboard, partnership-outreach, performance-audit, push-notifications, pwa-service-worker, section-pipeline, ship-release, skillify, social-posts, start-new-session, stats-ranks, supabase-backend, tokens-economy, varsity-design
