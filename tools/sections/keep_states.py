"""Copy non-California section player/roster files to /tmp/tx so the California publish step does not delete them."""
import json, glob, shutil
idx = json.load(open('data/sections/index.json')).get('sections', {})
for k, v in idx.items():
    if isinstance(v, dict) and v.get('state') and v['state'] != 'CA':
        for f in glob.glob(f'data/players/{k}.*.json'): shutil.copy(f, '/tmp/tx/p/')
        for f in glob.glob(f'data/rosters/{k}.*.json'): shutil.copy(f, '/tmp/tx/r/')
