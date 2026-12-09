# Shipping (team lessons)
- Ship with `tools/ship.sh "what changed" <changed files>` (ship-release skill): pull, bump, basketball rebuild, checks, HISTORY line, commit, push in one go. Last shipped: v1015 (Dec 8).
- A collaborator pushes several times a day, often to the big index.html: build_index.py folds their edits into the small files (on a conflict it writes nothing: keep both people's work).
- The GitHub token on the owner's Mac cannot change `.github/workflows/*` (no workflow scope): leave workflow edits out of the commit and tell the owner.
- A pre-commit hook (tools/hooks) blocks conflict markers, a stale index.html and an empty sw.js: fix the cause, never --no-verify.
