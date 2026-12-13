"""Dump football players (every section, all states) from the app itself, so keys match. usage: python3 tools/ovr/dump_all.py <out dir> [fb|bb]"""
import sys, os, json, subprocess, tempfile, shutil, threading, functools, http.server
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
pv = tempfile.mkdtemp(); subprocess.run([sys.executable, os.path.join(ROOT, 'tools/preview/make_previews.py'), pv], check=True, capture_output=True)
SPORT = sys.argv[2] if len(sys.argv) > 2 else 'fb'; PAGE = 'varsity-%s.html' % ('football' if SPORT == 'fb' else 'basketball')
for d in ('api', 'data', 'ovr'):
    if os.path.isdir(os.path.join(ROOT, d)): os.symlink(os.path.join(ROOT, d), os.path.join(pv, d))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=pv)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """L=>L.filter(p=>p.key!=='me'&&!p.sample).map(p=>({key:p.key,name:p.name,school:p.school,sub:p.pos==='DEF'?(p.sub||'DEF'):p.pos,est:p.est||0,
  g:(p.games||[]).map((x,i)=>x&&x.stat&&!x.tot?{gl:(x.gl||[]).map(y=>({d:y.d,o:y.o||'',f:pts(y.stat),st:y.stat})),w:i+1,f:pts(x.stat),n:x.n||1,st:x.stat,o:x.o||'',d:x.d||''}:null).filter(Boolean)}))"""
with sync_playwright() as p:
    kw = dict(args=['--no-sandbox'])
    for cp in ('/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'):   # GitHub runner, or the owner's Mac
        if os.path.exists(cp): kw['executable_path'] = cp; break
    # owner Nov 29: local files only. On GitHub runners the app could reach the internet and reloaded itself (live data refresh, sign-in library retry),
    # so every read failed with "Execution context was destroyed". Outside requests are blocked, the service worker too.
    b = p.chromium.launch(**kw); ctx = b.new_context(service_workers='block'); ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('http://127.0.0.1', 'data:', 'blob:')) else r.abort()); g = ctx.new_page(); g.on('framenavigated', lambda f: f == g.main_frame and print('NAV', f.url, flush=True)); g.on('console', lambda m: m.type in ('error','warning') and print('CONSOLE', m.type, m.text[:200], flush=True)); g.on('crash', lambda *_: print('PAGE CRASH', flush=True)); g.goto('http://127.0.0.1:%d/%s' % (srv.server_port, PAGE)); g.wait_for_load_state('load'); g.wait_for_timeout(4000)
    _ev = g.evaluate
    def _retry(*a, **k):
        for n in range(4):
            try: return _ev(*a, **k)
            except Exception as e:
                if 'context was destroyed' not in str(e) or n == 3: raise
                g.wait_for_load_state('load'); g.wait_for_timeout(4000)
    g.evaluate = _retry
    json.dump({'players': g.evaluate('()=>(' + JS + ')(players())'), 'games': g.evaluate('()=>GAMES.games')}, open(OUT + '/san-diego.json', 'w'))
    # v952: the app adds every non-CA section from data/sections/index.json (secAdd) a moment after load; wait for them, or only the 9 hand-listed CA sections get dumped
    g.evaluate('()=>{try{sbIdx()}catch(e){}return 1}')   # football page opens on #me, which never asks for the section index
    try: g.wait_for_function('()=>{sbIdx();return !!SBR.idx&&Object.keys(SECTIONS).length>12}', timeout=90000, polling=500)   # owner Dec 6: every state, not just CA
    except Exception: print('warning: no extra sections registered', flush=True)
    g.wait_for_timeout(2000)
    only = [x for x in os.environ.get('ONLY', '').split(',') if x]   # ONLY=or-oregon,...: just these sections (crawl_state runs, one state at a time)
    for s in g.evaluate('()=>Object.keys(SECTIONS).filter(k=>k!==HOME_SEC)'):
        if only and s not in only: continue
        g.wait_for_function('s=>{secPl(s);return !!SECP[s]||!!SBR.err["wk:"+s]}', arg=s, timeout=90000, polling=500)
        # in chunks: one big transfer of Southern's ~15k players ran the runner's browser out of memory ("Execution context was destroyed")
        n = g.evaluate('s=>{const S_=SECP[s];if(!S_||S_.tot)return -1;delete S_.ov;delete S_.ovr;return S_.list.length}', s)
        d = None
        if n >= 0:
            pl = []
            for a in range(0, n, 2000): pl += g.evaluate('([s,a])=>(' + JS + ')(SECP[s].list.slice(a,a+2000))', [s, a])
            d = {'players': pl, 'live': g.evaluate('s=>secOvr(s)', s)}
        print(s, d and len(d['players']), flush=True)
        if d: json.dump(d, open('%s/%s.json' % (OUT, s), 'w'))
    b.close()
srv.shutdown(); shutil.rmtree(pv)
