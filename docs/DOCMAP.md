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
| `docs/HISTORY.md` | 74 KB | One note per version (why things are the way they are) | Only when you need why/when a feature changed | Use the topic index below, then sed -n that line |
| `docs/SCORES_TASK.md` | 4 KB | Daily scores scheduled-task prompt | Recreating the scores task | Read whole (small) |
| `docs/API.md` | 2 KB | Read-only public API v1 | API work only | Read whole (small) |
| `README.md` | 3 KB | Repo overview | Rarely | Read whole (small) |

## Big code/data files (never open whole)
| File | Size | What | How to look |
|---|---|---|---|
| `index.html` | 2,131 KB | Football app page shell (v993): HTML + tags; the code is in css/ and js/ | see docs/CODEMAP.md |
| `docs/CODEMAP.md` | 24 KB | GENERATED: every css/ js/ file of the app with its functions and classes | grep -n NAME docs/CODEMAP.md |
| `basketball.html` | 2,597 KB | GENERATED from index.html + css/ + js/; never edit or read | edit tools/make_basketball.py instead |
| `tools/gridiron/varsity-bowl.html` | 444 KB | Varsity Bowl mini game | grep -n 'function NAME' then read 20-40 lines |
| `stats.js` | 1,093 KB | Football MaxPreps stats | only when the owner asks about player stats |
| `ovr.js` | 134 KB | Player overalls (generated) | never read; rebuild with tools/ovr/update_ovr.py |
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
184 version notes. Read one with `sed -n 'LINEp' docs/HISTORY.md | cut -c1-600`. Not listed? `grep -n 'keyword' docs/HISTORY.md | cut -c1-200 | tail`.

- **Bowl kicking:** v1021 (L232), v924 (L85), v923 (L84), v911 (L58)
- **Bowl run game:** v1110 (L313), v1028 (L238), v1017 (L228), v1006 (L217), v1004 (L215), v997 (L208), v979 (L167), v960 (L137)
- **Bowl pass game:** v1020 (L231), v1019 (L230), v1007 (L218), v992 (L203), v978 (L166), v970 (L146), v969 (L144), v968 (L143)
- **Bowl defense AI:** v992 (L203), v924 (L85), v923 (L84)
- **Bowl playbook/roster:** v1087 (L290), v1084 (L287), v1051 (L260), v992 (L203), v991 (L202), v979 (L167), v973 (L155), v969 (L144)
- **Bowl camera/HUD:** v1091 (L294), v996 (L207), v991 (L202), v966 (L142), v927 (L88), v923 (L84)
- **Cards & packs:** v1107 (L310), v1099 (L302), v1098 (L301), v1097 (L300), v1096 (L299), v1091 (L294), v1089 (L292), v1087 (L290)
- **Locker/Shop/Me:** v1109 (L312), v1108 (L311), v1102 (L305), v1083 (L286), v1082 (L285), v1081 (L284), v1080 (L283), v1077 (L280)
- **Leagues & lineups:** v1046 (L255), v1045 (L254), v1043 (L252), v1029 (L239), v1027 (L237), v1026 (L236), v1025 (L235), v1021 (L232)
- **Stats & ranks:** v1079 (L282), v1077 (L280), v1040 (L249), v1021 (L232), v1019 (L230), v1015 (L226), v1014 (L225), v1013 (L224)
- **Overalls (OVR):** v1079 (L282), v1077 (L280), v1069 (L274), v1067 (L273), v1012 (L223), v1008 (L219), v1007 (L218), v1006 (L217)
- **Tokens/wagers/rewards:** v1098 (L301), v1090 (L293), v1041 (L250), v1029 (L239), v1021 (L232), v1019 (L230), v1017 (L228), v1015 (L226)
- **Onboarding/sign-up:** v1065 (L272), v1063 (L270), v1021 (L232), v1019 (L230), v1004 (L215), v1003 (L214), v1002 (L213), v915 (L73)
- **Basketball:** v1115 (L318), v1110 (L313), v1106 (L309), v1105 (L308), v1104 (L307), v1101 (L304), v1098 (L301), v1094 (L297)
- **Scores & box scores:** v1115 (L318), v1075 (L278), v1071 (L275), v1055 (L264), v1029 (L239), v1020 (L231), v1000 (L211), v971 (L149)
- **Schedules:** v992 (L203), v991 (L202), v990 (L201), v927 (L88), v918 (L78)
- **Logos & schools:** v1115 (L318), v1114 (L317), v1113 (L316), v1112 (L315), v1111 (L314), v1109 (L312), v1108 (L311), v1107 (L310)
- **Accounts/Supabase:** v1084 (L287), v1044 (L253), v1040 (L249), v1034 (L244), v1033 (L243), v1031 (L241), v1030 (L240), v1029 (L239)
- **Notifications:** v1021 (L232)
- **iOS/OTA:** v963 (L139)
- **Performance:** v1072 (L276), v1002 (L213), v1001 (L212), v997 (L208), v912 (L65)
- **Service worker/PWA:** v1004 (L215), v1003 (L214), v979 (L167), v965 (L141), v947 (L112)

Latest 10 notes: v1115 (L318), v1114 (L317), v1113 (L316), v1112 (L315), v1111 (L314), v1110 (L313), v1109 (L312), v1108 (L311), v1107 (L310), v1106 (L309)

## Agents and skills
- Agents: `.claude/agents/*.md` (router: docs/ROUTING.md). Agent memory: `.claude/agent-memory/<agent>/MEMORY.md`.
- Skills: `.claude/skills/<name>/SKILL.md`: basketball-build, big-file-navigation, bowl-balance-sim, bowl-defense-ai, bowl-kicking, bowl-pass-game, bowl-playbook-roster, bowl-qa-harness, bowl-run-game, bug-triage, cards-packs, clutter-sweep, daily-scores, data-audit, design-review, exit-readiness, game-feel-check, ios-ota-update, leagues-lineups, legal-prep, locker-shop-me, new-user-walkthrough, onboarding-tutorial, ovr-rebuild, owner-dashboard, partnership-outreach, performance-audit, push-notifications, pwa-service-worker, section-pipeline, ship-release, skillify, social-posts, start-new-session, stats-ranks, supabase-backend, tokens-economy, varsity-design
