# Shipping (team lessons)
- `tools/ship.sh "what changed" <changed files>` does everything (ship-release skill). It only commits the files you name.
- Several sessions share ~/varsity, and the state crawl pulls there with autostash, which has wiped uncommitted work. Bigger than a quick edit: use a git worktree (`git worktree add ~/varsity-<task> -b <task> origin/main`), rebase onto origin/main, ship from there.
- A collaborator pushes several times a day, sometimes straight to index.html: build_index.py folds those edits into the small files (on a conflict it writes nothing: keep both people's work).
- The GitHub token on the owner's Mac cannot change `.github/workflows/*`: leave workflow edits out of the commit and tell the owner.
- The pre-commit hook blocks conflict markers, a stale index.html and an empty sw.js: fix the cause, never --no-verify.
