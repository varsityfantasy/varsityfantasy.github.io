#!/bin/bash
# Rebase this checkout's commits onto origin/main and push, settling index-file conflicts with resolve_index.py.
# Exit 0 only when the push really went through; on any other conflict the rebase is aborted (nothing half-done is left) and it exits 1.
cd "$(dirname "$0")/../.." || exit 1
R=$(mktemp -t resolve_index).py; cp tools/sections/resolve_index.py "$R"   # the rebase swaps the working tree to older commits: keep this copy
for try in 1 2 3; do
  git fetch -q origin main || { sleep 20; continue; }
  if ! git rebase -q --autostash origin/main >/dev/null 2>&1; then
    n=0
    while [ -d .git/rebase-merge ] || [ -d .git/rebase-apply ]; do
      n=$((n+1))
      if [ $n -gt 20 ] || ! python3 "$R"; then git rebase --abort; echo "push_main: conflict it cannot settle"; exit 1; fi
      GIT_EDITOR=true git rebase --continue >/dev/null 2>&1
    done
  fi
  git push -q origin HEAD:main && exit 0
  sleep 20
done
echo "push_main: push failed 3 times"; exit 1
