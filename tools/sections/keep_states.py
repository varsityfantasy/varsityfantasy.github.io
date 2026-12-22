"""Copy non-California section player/roster files to /tmp/tx so the California publish step does not delete them, and drop from this
run's own copy (/tmp/keep) the files of sections main no longer lists (a state re-split into regions, a renamed section), so a long run
that started before the change does not put them back.
Player files are kept from main only for crawl_state.py's own states: the 16 states the old Supabase crawler filled get their box scores from
this run (players.py reads them), and keeping main's copy threw those away while the done list still counted the games as read."""
import json, glob, os, re, shutil
idx = json.load(open('data/sections/index.json')).get('sections', {})
for k, v in idx.items():
    if isinstance(v, dict) and v.get('state') and v['state'] != 'CA':
        if v.get('source') == 'varsity-crawler':
            for f in glob.glob(f'data/players/{k}.*.json'): shutil.copy(f, '/tmp/tx/p/')
        for f in glob.glob(f'data/rosters/{k}.*.json'): shutil.copy(f, '/tmp/tx/r/')
for f in glob.glob('/tmp/keep/players/*.json') + glob.glob('/tmp/keep/rosters/*.json'):
    m = re.match(r'^(.+)\.(fb|bb)\.json$', os.path.basename(f))
    if m and m.group(1) not in idx:
        os.remove(f)
