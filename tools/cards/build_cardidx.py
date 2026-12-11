#!/usr/bin/env python3
"""Build cardidx/: every rated football player outside San Diego, for State and National packs (owner Dec 10: the full state
or the whole country, not a select few). One small file per section so State packs load only their state.

    cardidx/index.json   {"sec": {"<section>": {"st": "TX", "n": 1234}}}
    cardidx/<section>.json  {"s": [schools...], "p": [[key, name, school_index, pos, ovr], ...]}

Run from ~/varsity:  python3 tools/cards/build_cardidx.py
"""
import json, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'cardidx')
ST = {'az': 'AZ', 'fl': 'FL', 'ga': 'GA', 'nv': 'NV', 'oh': 'OH', 'pa': 'PA', 'tx': 'TX', 'ut': 'UT'}
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
idx, total = {}, 0
for sec in sorted(os.listdir(os.path.join(ROOT, 'api/v1/sections'))):
    if sec == 'san-diego':
        continue
    wk, ov = os.path.join(ROOT, 'api/v1/sections', sec, 'fb/weekly.json'), os.path.join(ROOT, 'ovr', sec + '.json')
    if not (os.path.exists(wk) and os.path.exists(ov)):
        continue
    ovr = json.load(open(ov)).get('ovr', {})
    schools, si, rows = [], {}, []
    for r in json.load(open(wk)).get('players', []):
        o = ovr.get('x' + r[0])
        if not o:
            continue
        if r[2] not in si:
            si[r[2]] = len(schools); schools.append(r[2])
        rows.append(['x' + r[0], r[1], si[r[2]], r[3] or '', int(o)])
    if rows:
        json.dump({'s': schools, 'p': rows}, open(os.path.join(OUT, sec + '.json'), 'w'), separators=(',', ':'))
        idx[sec] = {'st': ST.get(sec.split('-')[0], 'CA'), 'n': len(rows)}
        total += len(rows)
json.dump({'v': 2, 'sec': idx}, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
kb = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024
print(f'cardidx/: {len(idx)} sections, {total} players, {kb} KB')
