---
name: daily-scores
description: Update Varsity game scores and box scores from past games (also what the scheduled 10:30pm task does).
---

# Scores
Full prompt: `docs/SCORES_TASK.md`. Summary:
- Only games that already passed. `python3 tools/add_scores.py --pending` lists played games with no score.
- Sources: news scoreboards/recaps (High School On SI, San Diego Union-Tribune, local papers, school/league pages). Never guess; conflicts get listed, not written.
- Lines: `sport|YYYY-MM-DD|home|hs|away|as|source` in a scratch file; `add_scores.py file --dry-run`, then for real. Spellings go in `tools/data/team_aliases.txt` only when clearly right (Castle != Castle Park for MaxPreps).
- Football scores live in `games.js`; basketball scores are a trailing `64-58` (home first) on the line in `tools/data/bb_2627_games.txt`.
- Basketball box scores: `python3 tools/sync_bb_box.py write` then rebuild. Trigger collectors by pushing `.github/triggers/players-bb` or `players` (one at a time).
- Each time scores come in, add the next round so props move on (owner Nov 24).
- The scores task itself reads news and school pages, not MaxPreps (its pages come back stale from the cloud). Ship with the ship-release skill.
