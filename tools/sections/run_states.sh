#!/bin/bash
# Crawl the missing states one at a time (closest to California first) and put each one live as soon as it is done:
# crawl_state.py (schools, games, rosters with jersey numbers, box scores) -> build_api.py -> football + basketball overalls for that
# state only -> commit and push that state's files. Keeps going if one state fails; progress in ~/.varsity-cache/states/run.log.
#   tools/sections/run_states.sh [ST ...]      (run it under caffeinate so the Mac does not sleep)
#   CRAWL_ARGS="--steps players,gamerosters --reread" tools/sections/run_states.sh OR   fill only what is missing in a state already done
cd "$(dirname "$0")/../.." || exit 1
PY=~/.cache/varsity-venv/bin/python      # playwright, numpy, scipy (the overall engine)
export VARSITY_CONTACT=https://varsityfantasy.com
L=~/.varsity-cache/states; mkdir -p "$L"
STATES="${*:-OR WA ID NM CO MT WY HI AK NE SD ND KS MN IA MO AR MS WI IN KY SC WV VA MD DC DE NJ CT RI MA VT NH ME}"
say() { echo "$(date '+%m-%d %H:%M') $*"; }
for st in $STATES; do
  say "$st: crawling"
  if ! python3 -u tools/sections/crawl_state.py "$st" $CRAWL_ARGS > "$L/$st.log" 2>&1; then
    say "$st: CRAWL FAILED: $(grep -E 'STOPPED|Error|Traceback' "$L/$st.log" | tail -1)"; continue
  fi
  ids=$(python3 -c "import json;print(','.join(k for k,v in json.load(open('data/sections/index.json'))['sections'].items() if isinstance(v,dict) and v.get('state')=='$st' and v.get('source')=='varsity-crawler'))")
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
  git clean -fdq -- api 2>/dev/null
  n=$(python3 -c "
import json;t=0;o=0
for i in '$ids'.split(','):
  try: o+=len(json.load(open('ovr/%s.json'%i))['ovr'])
  except Exception: pass
  for sp in ('fb','bb'):
    try: t+=len(json.load(open('data/players/%s.%s.json'%(i,sp)))['players'])
    except Exception: pass
print(t,o)")
  git commit -q -m "New state: $st ($ids): schools, games, box scores, rosters with jersey numbers, overalls (crawl_state.py)" -- $paths || { say "$st: nothing to commit"; continue; }
  if tools/sections/push_main.sh >> "$L/$st.log" 2>&1; then say "$st: LIVE (players, football overalls: $n)"; else say "$st: PUSH FAILED (committed locally; see $L/$st.log)"; fi
done
say "all done"
