"""Owned-card scan (v983, owner Dec 7): runs every card users own through the REAL app code (cardInfo / pByKey in the preview builds)
and lists the ones that would show as a blank 'Player' card. Needs a Supabase export, so it is a manual check (CI has no Supabase secret).

1. Export (Supabase SQL, read-only), save each result as JSON:
   owned.json:    select coll, k from docs, jsonb_object_keys(case when jsonb_typeof(data->'inv'->'cards')='object'
                  then data->'inv'->'cards' else '{}'::jsonb end) k where coll in ('picks','bb_picks') group by 1,2
   profiles.json: select id, data->>'pos' pos, data->>'school' school, data->>'name' nm from docs
                  where coll='profiles' and data->>'role'='player'
   (profiles hold minors' names: keep the files in /tmp, never commit them)
2. python3 tools/preview/make_previews.py /tmp/prev
3. python3 tools/cards/owned_scan.py /tmp/prev owned.json profiles.json     -> prints bad card ids per sport, exit 1 if any
Fix a bad id at the source (tools/data/bb_id_alias.json, bb_gone_extra.json, the app's cardAlias), not in the user's saved cards.
"""
import json, sys
from playwright.sync_api import sync_playwright

prev, owned, profs = sys.argv[1], json.load(open(sys.argv[2])), json.load(open(sys.argv[3]))
P = {p['id']: {'role': 'player', 'pos': p['pos'], 'name': p['nm'], 'school': p['school']} for p in profs}
ids = {'fb': [x['k'] for x in owned if x['coll'] == 'picks'], 'bb': [x['k'] for x in owned if x['coll'] == 'bb_picks']}
JS = '''([ids,profs])=>{Object.assign(S.profiles,profs);_rev++;_mpS=null;const bad=[];
  for(const id of ids){if(id.startsWith('tc:'))continue;let nm;
    try{nm=id.startsWith('dc:')?duoKeys(id).map(k=>{const p=pByKey(k);return p?p.name:'Player'}).join(' & '):(id.startsWith('ac:')?achInfo(id):cardInfo(id)).name}catch(e){nm='ERR '+e}
    if(!nm||/(^|& )Player( &|$)/.test(nm)||/^ERR/.test(nm))bad.push([id,nm||''])}
  return bad}'''
n = 0
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for sp, f in (('fb', 'varsity-football.html'), ('bb', 'varsity-basketball.html')):
        pg = b.new_page()
        pg.goto('file://%s/%s' % (prev.rstrip('/'), f))
        pg.wait_for_timeout(4000)
        bad = pg.evaluate(JS, [ids[sp], P])
        n += len(bad)
        print('%s: %d owned card ids, %d show as Player' % (sp, len(ids[sp]), len(bad)))
        for x in bad[:50]:
            print('  ', x[0], '->', x[1])
    b.close()
sys.exit(1 if n else 0)
