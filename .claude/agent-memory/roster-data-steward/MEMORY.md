# roster-data-steward lessons
- Never save a student's height or weight (owner Dec 26, minors + public repo). Roster `info` rows are `[jersey]` only: save through `rosters.jersey_info`; `python3 tools/sections/strip_height_weight.py --check` proves it. ~/.varsity-cache work folders and old branches still hold the old rows.
- `git grep -E` on this Mac ignores `\b`; use `-P` or a "nothing found" is false.
