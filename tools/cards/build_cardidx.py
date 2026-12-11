#!/usr/bin/env python3
"""Build cardidx.json: the player pool for State and National packs (owner Dec 10).

For every football section except San Diego (the app has San Diego's players already), take a fixed-size set of 50 players
spread across the rarity bands (so pack odds mean the same thing everywhere, not just the top 50), picked best-first inside
each band, and keep only what a card needs: key, name, school, position, overall. Loading every section's weekly
file would be ~39 MB; this file is a few hundred KB.

    python3 tools/cards/build_cardidx.py          (run from ~/varsity; writes cardidx.json)
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TOP = 50
# players per rarity band (same OVR bands as the app's OVR_BANDS): Immortal+Mythical, Legendary, Epic, Rare, Uncommon, Common
BANDS = [(94, 4), (87, 6), (80, 8), (73, 10), (65, 10), (0, 12)]
ST = {'az': 'AZ', 'fl': 'FL', 'ga': 'GA', 'nv': 'NV', 'oh': 'OH', 'pa': 'PA', 'tx': 'TX', 'ut': 'UT'}
out, total = {}, 0
for sec in sorted(os.listdir(os.path.join(ROOT, 'api/v1/sections'))):
    if sec == 'san-diego':
        continue
    wk, ov = os.path.join(ROOT, 'api/v1/sections', sec, 'fb/weekly.json'), os.path.join(ROOT, 'ovr', sec + '.json')
    if not (os.path.exists(wk) and os.path.exists(ov)):
        continue
    ovr = json.load(open(ov)).get('ovr', {})
    j = json.load(open(wk))
    rows = []
    for r in j.get('players', []):
        k = 'x' + r[0]
        o = ovr.get(k)
        if o:
            rows.append([k, r[1], r[2], r[3] or '', int(o)])
    rows.sort(key=lambda x: -x[4])
    pick, hi = [], 1000
    for lo, n in BANDS:
        pick += [x for x in rows if lo <= x[4] < hi][:n]
        hi = lo
    if pick:
        out[sec] = {'st': ST.get(sec.split('-')[0], 'CA'), 'p': pick}
        total += len(out[sec]['p'])
json.dump({'v': 1, 'top': TOP, 'sec': out}, open(os.path.join(ROOT, 'cardidx.json'), 'w'), separators=(',', ':'))
print(f'cardidx.json: {len(out)} sections, {total} players, {os.path.getsize(os.path.join(ROOT, "cardidx.json")) // 1024} KB')
