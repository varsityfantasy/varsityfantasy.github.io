---
name: data-audit
description: Audit Varsity data for problems: 'Player' placeholder cards, missing logos, removed schools, duplicates, bad aliases.
---

# Data audit (read-only first, report, then fix only what is clearly wrong)
Checks:
- Basketball/football cards that show the name "Player" or the old design: players missing from rosters (see `t['gone']`, `bb_gone_extra.json`, `goneByKey` in js/: `grep -n goneByKey js/*.js`).
- Schools with no logo (`logos.js`, `logoFor` aliases): known: 4 schools.
- Removed teams must stay out: St. Joseph, Francis Parker and other 8-man teams.
- `tools/data/team_aliases.txt`: wrong aliases (Castle vs Castle Park), duplicate teams in games lists.
- Games with past dates and no score: `python3 tools/add_scores.py --pending`.
Use python filters that print only offending names (cap at 30). Never open big data files whole. Fix, then ship-release.
