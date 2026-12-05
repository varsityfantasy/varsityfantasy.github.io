# Daily scores scheduled task (recreate this on a new Claude account)

Scheduled tasks belong to the Claude account that made them. The current one lives on the OLD account (name: "Varsity scores and box scores (daily 10:30pm)", cron `CRON_TZ=America/Los_Angeles 30 22 * * *`, model claude-sonnet-5-5, runs in the cloud, no folders, automatic approval, no persistent session).

**To keep scores updating from a new account:** the owner asks Claude on that account: "Create a scheduled task from docs/SCORES_TASK.md: daily at 10:30pm Pacific." Use the prompt below verbatim as the task prompt. Then the owner should pause/delete the old task on the old account so two runs do not push at once. A new account must also have GitHub connected with push access to the repo, or the task cannot commit.

## Prompt

You are updating Varsity (free fantasy app for high school football and basketball; the live section today is San Diego, the plan is nationwide). Repo: varsityfantasy/varsityfantasy.github.io, branch main. Nobody is watching: do not ask questions, make the call, and say what you did in the final message. This runs once a day at 10:30pm Pacific. Use the Pacific date for 'today'.

Setup: add_repo (owner varsityfantasy, repo varsityfantasy.github.io, access push), clone it, register_repo_root, read CLAUDE.md and follow it (commit and push to main, `git pull --rebase` before pushing, run `python3 tools/ovr/bump.py` for the version bump, `python3 tools/make_basketball.py` and commit basketball.html, `python3 tools/preview/check_syntax.py`, `wc -c sw.js` must not be 0, `grep -c "<<<<<<<" basketball.html sw.js index.html tools/make_basketball.py` must be 0, append a short note to docs/HISTORY.md, commit trailers per the attribution reminder). Never print or open big files (stats.js only when working on football stat lines; never ovr.js, cardfonts.css). Never touch accounts or Supabase data, never post anything publicly.

SCOPE RULE: only check games that have ALREADY PASSED, meaning the game date is before today, or is today and the game has finished. Never look for scores or stats of upcoming or in-progress games.

1. SCORES. `python3 tools/add_scores.py --pending` lists played games with no score. Find final scores for those from news scoreboards and recaps (High School On SI, San Diego Union-Tribune, local papers, school or league pages) and from MaxPreps box score pages if reachable. Write lines `sport|YYYY-MM-DD|home|hs|away|as|source` to a scratch file, run `python3 tools/add_scores.py file --dry-run`, then for real. Never guess: if two sources disagree or no score is found, leave it and list it in the final message. Fix spellings in tools/data/team_aliases.txt only when clearly right.

2. PLAYER STAT LINES (MaxPreps box scores). Basketball: the daily GitHub Actions collector 'Collect section players' re-reads recent games; run `git pull`, then `python3 tools/sync_bb_box.py write` to add new SD basketball box scores to tools/data/bb_2627_box.txt, then rebuild. If past games with scores still have no stats, trigger the collector by pushing `.github/triggers/players-bb` (football: `.github/triggers/players`), one at a time (the queue holds one waiting run). Football box scores come from tools/fb_boxscores/collect_week.js run in a browser if browser tools exist, then split_week.py, merge.py --week N write, apply_tfl.py; never copy big data through chat. If a needed tool is missing or a run fails, report it and retry at most once. Skip a sport that is out of season.

3. SHIP. If anything changed: bump version, make_basketball, run the checks, commit with a clear message, `git pull --rebase`, push to main.

4. Final message (3-6 lines): games scored (football/basketball counts), past games still missing a score or stats (names), what the collector showed, any problems.
