# Shipping (team lessons)
- A collaborator pushes several times a day, often to the big index.html: `git pull --rebase --autostash` first; build_index.py folds their index.html edits into the small files (on a conflict it writes nothing: keep both people's work).
- The GitHub token on the owner's Mac cannot change `.github/workflows/*` (no workflow scope): leave workflow edits out of the commit and tell the owner.
