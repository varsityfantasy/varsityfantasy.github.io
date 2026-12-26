"""Drop from this run's own copy (/tmp/keep) the player and roster files of sections main no longer lists (a state re-split into regions,
a renamed section), so a long run that started before the change does not put them back.
Until Dec 26 this also kept main's copies of other states' files, because crawl_state.py wrote those states' box scores on the owner's
computer. Since the nightly Country run (country.yml, owner Dec 26: one run for the whole country) players.py and rosters.py read every
state themselves (--all-states), so this run's copy is the newest one for every section and nothing is copied from main."""
import json, glob, os, re
idx = json.load(open('data/sections/index.json')).get('sections', {})
for f in glob.glob('/tmp/keep/players/*.json') + glob.glob('/tmp/keep/rosters/*.json'):
    m = re.match(r'^(.+)\.(fb|bb)\.json$', os.path.basename(f))
    if m and m.group(1) not in idx:
        os.remove(f)
