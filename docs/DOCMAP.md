# DOCMAP: where every piece of knowledge lives (GENERATED)
Do not edit by hand: run `python3 tools/docmap/make_docmap.py` after changing any doc (release-manager does this when shipping).
Rule: open this first, then read ONLY the one section or line it points to. Never cat a big file.

## Docs
| File | Size | What is in it | When | How |
|---|---|---|---|---|
| `CLAUDE.md` | 10 KB | Rules, workflow, owner preferences, 'Rules to keep' | Every session, first | Read whole (small) |
| `docs/HANDOVER.md` | 7 KB | Catch-up: recent work, open items, owner answers, dashboard plan | Fresh session / new account | Read whole (small) |
| `docs/ROUTING.md` | 2 KB | Which agent fixes which problem | Before sending agents | Read whole (small) |
| `docs/DOCMAP.md` | 7 KB | This index | Before opening any other doc or big file | Read whole |
| `docs/NOTES.md` | 10 KB | Accounts, basketball decisions, other sections, MaxPreps, marketing, owner to-dos | Background on one topic | Pick a section below, read only its lines |
| `docs/HISTORY.md` | 435 KB | One note per version (why things are the way they are) | Only when you need why/when a feature changed | Use the topic index below, then sed -n that line |
| `docs/SCORES_TASK.md` | 4 KB | Daily scores scheduled-task prompt | Recreating the scores task | Read whole (small) |
| `docs/API.md` | 2 KB | Read-only public API v1 | API work only | Read whole (small) |
| `README.md` | 3 KB | Repo overview | Rarely | Read whole (small) |

## Big code/data files (never open whole)
| File | Size | What | How to look |
|---|---|---|---|
| `index.html` | 1,808 KB | Football app, source of truth | grep -n NAME index.html | cut -c1-200 | head |
| `basketball.html` | 2,228 KB | GENERATED from index.html; never edit or read | edit tools/make_basketball.py instead |
| `tools/gridiron/varsity-bowl.html` | 426 KB | Varsity Bowl mini game | grep -n 'function NAME' then read 20-40 lines |
| `stats.js` | 1,094 KB | Football MaxPreps stats | only when the owner asks about player stats |
| `ovr.js` | 133 KB | Player overalls (generated) | never read; rebuild with tools/ovr/update_ovr.py |
| `games.js` | 42 KB | Schedules | grep -n 'School' games.js | cut -c1-200 |
| `cardfonts.css` | 211 KB | Card fonts as data URLs | never open |
| `claimidx.js` | 102 KB | Claim index (generated) | grep only |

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
654 version notes. Read one with `sed -n 'LINEp' docs/HISTORY.md | cut -c1-600`. Not listed? `grep -n 'keyword' docs/HISTORY.md | cut -c1-200 | tail`.

- **Bowl kicking:** v924 (L1939), v923 (L1938), v911 (L1912), v903 (L1900), v901 (L1898), v899 (L1896), v888 (L1887), v847 (L1839)
- **Bowl run game:** v979 (L2021), v960 (L1991), v925 (L1940), v924 (L1939), v913 (L1921), v904 (L1901), v903 (L1900), v901 (L1898)
- **Bowl pass game:** v978 (L2020), v970 (L2000), v969 (L1998), v968 (L1997), v939 (L1952), v912 (L1919), v904 (L1901), v903 (L1900)
- **Bowl defense AI:** v924 (L1939), v923 (L1938), v846 (L1838), v815 (L1766), v783 (L1693), v777 (L1664), v776 (L1663), v774 (L1654)
- **Bowl playbook/roster:** v979 (L2021), v973 (L2009), v969 (L1998), v966 (L1996), v960 (L1991), v925 (L1940), v922 (L1936), v921 (L1934)
- **Bowl camera/HUD:** v966 (L1996), v927 (L1942), v923 (L1938), v896 (L1894), v888 (L1887), v880 (L1875), v847 (L1839), v783 (L1693)
- **Cards & packs:** v980 (L2023), v979 (L2021), v978 (L2020), v976 (L2018), v975 (L2015), v974 (L2012), v969 (L1998), v968 (L1997)
- **Locker/Shop/Me:** v968 (L1997), v966 (L1996), v942 (L1957), v932 (L1943), v915 (L1927), v904 (L1901), v893 (L1891), v892 (L1890)
- **Leagues & lineups:** v973 (L2009), v972 (L2006), v969 (L1998), v968 (L1997), v966 (L1996), v960 (L1991), v951 (L1973), v922 (L1936)
- **Stats & ranks:** v979 (L2021), v974 (L2012), v968 (L1997), v966 (L1996), v960 (L1991), v955 (L1984), v953 (L1983), v942 (L1957)
- **Overalls (OVR):** v979 (L2021), v974 (L2012), v960 (L1991), v942 (L1957), v933 (L1944), v886 (L1885), v885 (L1884), v884 (L1883)
- **Tokens/wagers/rewards:** v975 (L2015), v968 (L1997), v966 (L1996), v915 (L1927), v879 (L1874), v580 (L1076), v561 (L1015), v559 (L1009)
- **Onboarding/sign-up:** v915 (L1927), v854 (L1851), v853 (L1850), v787 (L1722), v785 (L1717), v553 (L985), v550 (L976), v488 (L750)
- **Basketball:** v979 (L2021), v973 (L2009), v961 (L1992), v960 (L1991), v927 (L1942), v921 (L1934), v918 (L1932), v902 (L1899)
- **Scores & box scores:** v971 (L2003), v966 (L1996), v927 (L1942), v918 (L1932), v902 (L1899), v896 (L1894), v894 (L1892), v881 (L1876)
- **Schedules:** v927 (L1942), v918 (L1932), v902 (L1899), v894 (L1893), v879 (L1874), v791 (L1730), v755 (L1626), v719 (L1548)
- **Logos & schools:** v979 (L2021), v978 (L2020), v960 (L1991), v953 (L1982), v950 (L1970), v942 (L1957), v927 (L1942), v921 (L1934)
- **Accounts/Supabase:** v968 (L1997), v966 (L1996), v959 (L1986), v953 (L1982), v950 (L1970), v915 (L1927), v849 (L1841), v827 (L1801)
- **Notifications:** v848 (L1840), v762 (L1632), v757 (L1628), v720 (L1553), v441 (L469), v436 (L451), v417 (L392), v396 (L287)
- **iOS/OTA:** v963 (L1993), v855 (L1852), v854 (L1851), v851 (L1843), v848 (L1840), v511 (L859), v501 (L810), v500 (L807)
- **Performance:** v912 (L1919), v894 (L1893), v880 (L1875), v844 (L1836), v752 (L1613), v748 (L1609), v745 (L1606), v738 (L1599)
- **Service worker/PWA:** v979 (L2021), v965 (L1995), v947 (L1966), v855 (L1852), v848 (L1840), v755 (L1626), v436 (L451), v415 (L382)

Latest 10 notes: v980 (L2023), v979 (L2021), v978 (L2020), v976 (L2018), v975 (L2015), v974 (L2012), v973 (L2009), v972 (L2006), v971 (L2003), v970 (L2000)

## Agents and skills
- Agents: `.claude/agents/*.md` (router: docs/ROUTING.md). Agent memory: `.claude/agent-memory/<agent>/MEMORY.md`.
- Skills: `.claude/skills/<name>/SKILL.md`: basketball-build, big-file-navigation, bowl-balance-sim, bowl-defense-ai, bowl-kicking, bowl-pass-game, bowl-playbook-roster, bowl-qa-harness, bowl-run-game, bug-triage, cards-packs, daily-scores, data-audit, design-review, exit-readiness, game-feel-check, ios-ota-update, leagues-lineups, legal-prep, locker-shop-me, new-user-walkthrough, onboarding-tutorial, ovr-rebuild, owner-dashboard, partnership-outreach, performance-audit, push-notifications, pwa-service-worker, section-pipeline, ship-release, social-posts, start-new-session, stats-ranks, supabase-backend, tokens-economy, varsity-design
