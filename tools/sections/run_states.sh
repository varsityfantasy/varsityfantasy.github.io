#!/bin/bash
# Crawl the missing states one at a time (closest to California first) and put each one live as soon as it is done:
# crawl_state.py (schools, games, rosters with jersey numbers, box scores) -> build_api.py -> football + basketball overalls for that
# state only -> commit and push that state's files. Keeps going if one state fails; progress in ~/.varsity-cache/states/run.log.
#   tools/sections/run_states.sh [ST ...]      (run it under caffeinate so the Mac does not sleep)
#   CRAWL_ARGS="--fill" tools/sections/run_states.sh TX FL ...   the collaborator's Supabase states: add jerseys, coaches, returns
#   CRAWL_ARGS="--steps players,gamerosters --reread" tools/sections/run_states.sh OR   fill only what is missing in a state already done
cd "$(dirname "$0")/../.." || exit 1
PY=~/.cache/varsity-venv/bin/python      # playwright, numpy, scipy (the overall engine)
export VARSITY_CONTACT=https://varsityfantasy.com
L=~/.varsity-cache/states; mkdir -p "$L"
STATES="${*:-OR WA ID NM CO MT WY HI AK NE SD ND KS MN IA MO AR MS WI IN KY SC WV VA MD DC DE NJ CT RI MA VT NH ME}"
say() { echo "$(date '+%m-%d %H:%M') $*"; }
FILL=$(echo " $CRAWL_ARGS " | grep -q -- " --fill " && echo 1)
for st in $STATES; do
  say "$st: crawling"
  before=$(git diff --name-only)   # files someone was already editing here: never reset those
  if ! python3 -u tools/sections/crawl_state.py "$st" $CRAWL_ARGS > "$L/$st.log" 2>&1; then
    say "$st: CRAWL FAILED: $(grep -E 'STOPPED|Error|Traceback' "$L/$st.log" | tail -1)"
    # leave nothing of the failed state behind: stray files block the next rebase, and index.json would carry its half-made sections
    git clean -fq -- data/sections data/players data/rosters api ovr 2>/dev/null
    echo "$before" | grep -qxF data/sections/index.json || git checkout -q -- data/sections/index.json 2>/dev/null
    continue
  fi
  ids=$(python3 -c "import json;print(','.join(k for k,v in json.load(open('data/sections/index.json'))['sections'].items() if isinstance(v,dict) and v.get('state')=='$st' and (v.get('source')!='varsity-crawler' if '$FILL' else v.get('source')=='varsity-crawler')))")
  [ -z "$ids" ] && { say "$st: no sections written"; continue; }
  say "$st: sections $ids; building API and overalls"
  python3 tools/sections/build_api.py > /dev/null 2>> "$L/$st.log" || { say "$st: BUILD_API FAILED"; continue; }
  for sp in fb bb; do
    rm -rf "$L/dump-$st-$sp"
    ONLY="$ids" $PY tools/ovr/dump_all.py "$L/dump-$st-$sp" $sp >> "$L/$st.log" 2>&1 || say "$st: $sp dump failed"
  done
  $PY tools/ovr/update_ovr.py "$L/dump-$st-fb" >> "$L/$st.log" 2>&1 || say "$st: FOOTBALL OVERALLS FAILED"
  $PY tools/ovr/update_ovr_bb.py "$L/dump-$st-bb" >> "$L/$st.log" 2>&1 || say "$st: BASKETBALL OVERALLS FAILED"
  # publish this state's files only; everything else the builds touched goes back to what main has
  paths="data/sections/index.json api/v1/index.json"
  for id in ${ids//,/ }; do
    paths="$paths data/sections/$id.json api/v1/sections/$id"
    for f in data/players/$id.*.json data/rosters/$id.*.json ovr/$id.json ovr/bb-$id.json; do [ -e "$f" ] && paths="$paths $f"; done
  done
  git add -- $paths
  git checkout -q -- api ovr ovr.js tools/data 2>/dev/null
  for f in $(git diff --name-only); do   # anything else the builds touched (app.html, docs maps) goes back too
    echo "$before" | grep -qxF "$f" || git checkout -q -- "$f"
  done
  git clean -fdq -- api 2>/dev/null
  n=$(python3 -c "
import json
def c(p,k):
  try: return len(json.load(open(p))[k])
  except Exception: return 0
ids='$ids'.split(',')
fs=sum(c('data/players/%s.fb.json'%i,'players') for i in ids); fo=sum(c('ovr/%s.json'%i,'ovr') for i in ids)
bs=sum(c('data/players/%s.bb.json'%i,'players') for i in ids); bo=sum(c('ovr/bb-%s.json'%i,'ovr') for i in ids)
print('football: %d with stats, %d overalls; basketball: %d with stats, %d overalls' % (fs,fo,bs,bo))")
  msg="New state: $st"; [ -n "$FILL" ] && msg="Filled in $st"
  git commit -q -m "$msg ($ids): $( [ -n "$FILL" ] && echo 'jersey numbers, head coaches, kick and punt returns' || echo 'schools, games, box scores, rosters with jersey numbers, overalls') (crawl_state.py)" -- $paths || { say "$st: nothing to commit"; continue; }
  if tools/sections/push_main.sh >> "$L/$st.log" 2>&1; then say "$st: LIVE ($n)"; else say "$st: PUSH FAILED (committed locally; see $L/$st.log)"; fi
done
say "all done"
