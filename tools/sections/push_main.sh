#!/bin/bash
# Rebase this checkout's commits onto origin/main and push, settling index-file conflicts with resolve_index.py.
# Exit 0 only when the push really went through; on any other conflict the rebase is aborted (nothing half-done is left) and it exits 1.
cd "$(dirname "$0")/../.." || exit 1
R=$(mktemp -t resolve_index).py; cp tools/sections/resolve_index.py "$R"   # the rebase swaps the working tree to older commits: keep this copy
for try in 1 2 3; do
  git fetch -q origin main || { sleep 20; continue; }
  if ! git rebase -q --autostash origin/main > "$R.log" 2>&1; then
    if [ ! -d "$(git rev-parse --git-path rebase-merge)" ] && [ ! -d "$(git rev-parse --git-path rebase-apply)" ]; then
      echo "push_main: the rebase could not start:"; tail -4 "$R.log"; exit 1   # e.g. a stray untracked file in the way
    fi
    n=0
    # a worktree keeps its rebase state under .git/worktrees/<name>/, so ask git where it is
    while [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; do
      n=$((n+1))
      if [ $n -gt 20 ] || ! python3 "$R"; then git rebase --abort; echo "push_main: conflict it cannot settle"; exit 1; fi
      GIT_EDITOR=true git rebase --continue >/dev/null 2>&1
    done
  fi
  if [ -n "$(git diff --name-only --diff-filter=U)" ] || [ -d "$(git rev-parse --git-path rebase-merge)" ]; then
    git rebase --abort 2>/dev/null; echo "push_main: the rebase did not finish"; exit 1
  fi
  if git push -q origin HEAD:main && git fetch -q origin main && git merge-base --is-ancestor HEAD origin/main; then exit 0; fi
  sleep 20
done
echo "push_main: push failed 3 times"; exit 1
