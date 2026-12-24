"""California: head coaches (staff pages), then re-read every football box score for kick / punt returns (owner Dec 15: every state gets the same fields).
usage: python3 tools/sections/reread_ca.py [--delay 1.5] [--workers 3]
Works in ~/.varsity-cache/states/CA (its own done list, so the cloud players job's data/players/fb.done.json is untouched), starting
from the published data/players/<id>.fb.json, then copies them back. players.py only adds returns, jersey and class to games
already in a player's log, so stats are never counted twice."""
import argparse, json, os, shutil, sys
from types import SimpleNamespace
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); sys.path.insert(0, HERE)
import players as PL
ap = argparse.ArgumentParser(); ap.add_argument('--delay', type=float, default=1.5); ap.add_argument('--workers', type=int, default=3)
ap.add_argument('--resume', action='store_true', help='carry on a run that stopped part-way (keeps its done list and what it has read)'); a = ap.parse_args()
W = os.path.expanduser('~/.varsity-cache/states/CA'); S, P = os.path.join(W, 'sections'), os.path.join(W, 'players')
idx = json.load(open(os.path.join(ROOT, 'data', 'sections', 'index.json')))['sections']
ca = [k for k, v in idx.items() if isinstance(v, dict) and v.get('state') in (None, 'CA')]
# head coaches (every other state has them): CA schools carry only a basketball address; the football one is the same path
for sid in ca:
    f = os.path.join(ROOT, 'data', 'sections', sid + '.json'); d = json.load(open(f, encoding='utf-8'))
    for sc in d.get('schools', []):
        u = sc.get('urls') or {}
        if not u.get('fb') and (u.get('bb') or '').endswith('/basketball/'):
            sc['urls'] = dict(u, fb=u['bb'][:-len('basketball/')] + 'football/')
    json.dump(d, open(f + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); os.replace(f + '.tmp', f)
resume = a.resume and os.path.exists(os.path.join(P, 'fb.done.json'))
if not resume:
    import coaches
    coaches.run(ca, delay=a.delay)
shutil.rmtree(S, ignore_errors=True); os.makedirs(S); os.makedirs(P, exist_ok=True)
for sid in ca:
    shutil.copy(os.path.join(ROOT, 'data', 'sections', sid + '.json'), S)
    pub = os.path.join(ROOT, 'data', 'players', sid + '.fb.json')
    if os.path.exists(pub) and not (resume and os.path.exists(os.path.join(P, sid + '.fb.json'))):
        shutil.copy(pub, P)
if not resume: json.dump({'fmt': PL.FMT, 'games': []}, open(os.path.join(P, 'fb.done.json'), 'w'))
rc = PL.run(SimpleNamespace(sport='fb', data=S, out=P, delay=a.delay, workers=a.workers, max_games=0, max_minutes=0, crawler=False))
if rc == 0:
    for sid in ca:
        f = os.path.join(P, sid + '.fb.json')
        pub = os.path.join(ROOT, 'data', 'players', sid + '.fb.json')
        if os.path.exists(f):
            if os.path.exists(pub):   # games the cloud players job added while this ran
                from crawl_state import merge_players
                M = json.load(open(f, encoding='utf-8')); merge_players(M, json.load(open(pub, encoding='utf-8')))
                json.dump(M, open(f, 'w', encoding='utf-8'), sort_keys=True, ensure_ascii=False, separators=(',', ':'))
            shutil.copy(f, pub)
sys.exit(rc)
