#!/bin/zsh
# One-command release. Usage (from ~/varsity):
#   tools/ship.sh "what changed" js/foo.js css/bar.css ...
# Does: pull, bump version, rebuild basketball, syntax check, sanity checks,
# click-through test, HISTORY line, commit (explicit paths only), pull, push. Stops on the first failure.
set -e
cd "$(dirname "$0")/.."
[[ -z "$1" ]] && { echo 'usage: tools/ship.sh "what changed" <changed files...>'; exit 1; }
MSG="$1"; shift
# Never ship nothing: every named file must have uncommitted changes now (another session's pull/stash can wipe them).
# A patch copy goes outside the repo first; to restore a wiped edit: git apply ~/.varsity-ship-backup/<latest>.patch
(( $# )) || { echo 'name the changed files after the message'; exit 1; }
for f in "$@"; do [[ -n $(git status --porcelain -- "$f") ]] || { echo "ABORT: $f has no changes to ship (wiped by another session, or already committed). Re-apply your edit."; exit 1; }; done
mkdir -p ~/.varsity-ship-backup; git diff HEAD -- "$@" > ~/.varsity-ship-backup/$(date +%Y%m%d-%H%M%S).patch
git pull --rebase --autostash
for f in "$@"; do [[ -n $(git status --porcelain -- "$f") ]] || { echo "ABORT: $f lost its changes during the pull. Re-apply from ~/.varsity-ship-backup (latest .patch)."; exit 1; }; done
[[ -n "$NO_SMOKE" ]] || tools/preview/smoke.py   # click-through of both sports; NO_SMOKE=1 to skip
python3 tools/ovr/bump.py
python3 tools/make_basketball.py
python3 tools/gridiron/build_bowl.py   # Bowl: tools/gridiron/bowl.html + src/*.js -> varsity-bowl.html
python3 tools/preview/check_syntax.py
[[ $(wc -c < sw.js) -gt 0 ]] || { echo 'sw.js is empty'; exit 1; }
for f in basketball.html tools/make_basketball.py sw.js index.html app.html tools/gridiron/varsity-bowl.html; do
  if grep -q '^<<<<<<<' "$f"; then echo "conflict marker in $f"; exit 1; fi
done
V=$(grep -o 'varsity-v[0-9]*' sw.js | head -1 | sed 's/varsity-v//')
echo "- v$V: $MSG" >> docs/HISTORY.md
git add sw.js index.html app.html basketball.html bb-data.js docs/HISTORY.md tools/gridiron/varsity-bowl.html tools/gridiron/bowl.html tools/gridiron/src "$@"
git commit -q -m "v$V: $MSG" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
for f in "$@"; do git diff --quiet HEAD~1 HEAD -- "$f" && { echo "ABORT: the commit does not contain $f"; exit 1; }; done
git pull --rebase --autostash
git push -q
echo "shipped v$V"
