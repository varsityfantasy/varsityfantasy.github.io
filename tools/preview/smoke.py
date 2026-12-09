#!/usr/bin/env python3
"""One-command click-through test: builds both demo previews, opens every main tab and every Play sub-tab in
football and basketball at phone size, and reports JavaScript errors. Exit code 1 if any error.

    tools/preview/smoke.py              (run from ~/varsity; re-runs itself with ~/.cache/varsity-venv if needed)
    tools/preview/smoke.py --shots DIR  (also save a screenshot of each screen to DIR)

Setup once: python3 -m venv ~/.cache/varsity-venv && ~/.cache/varsity-venv/bin/pip install playwright
(WebKit browser comes from ~/Library/Caches/ms-playwright; else: ~/.cache/varsity-venv/bin/playwright install webkit)"""
import os, subprocess, sys, tempfile

VENV = os.path.expanduser('~/.cache/varsity-venv/bin/python')
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    if os.path.exists(VENV) and sys.executable != VENV:
        os.execv(VENV, [VENV] + sys.argv)
    sys.exit('playwright missing: see setup in ' + __file__)

HERE = os.path.dirname(os.path.abspath(__file__))
ROUTES = ['groups', 'league', 'minigames', 'games', 'me', 'locker', 'shop']
NOISE = ('CORS', 'Cross origin', 'access control', 'file://', 'Failed to load resource', 'NetworkError', 'Load failed',
         'net::', 'Content Security Policy', 'Fetch API cannot load', 'XMLHttpRequest cannot load', 'origin null')
shots = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
if shots: os.makedirs(shots, exist_ok=True)

out = tempfile.mkdtemp(prefix='vs-smoke-')
print('building previews...', flush=True)
subprocess.check_call([sys.executable, os.path.join(HERE, 'make_previews.py'), out], stdout=subprocess.DEVNULL)

problems, screens = [], 0
with sync_playwright() as p:
    b = p.webkit.launch()
    for sport, f in (('football', 'varsity-football.html'), ('basketball', 'varsity-basketball.html')):
        url = 'file://' + os.path.join(out, f)
        pg = b.new_page(viewport={'width': 390, 'height': 844})
        where = ['load']
        def err(msg, kind):
            if not any(n.lower() in msg.lower() for n in NOISE):
                problems.append('%s %s [%s] %s' % (sport, where[0], kind, msg[:200]))
        pg.on('pageerror', lambda e: err(str(e), 'exception'))
        pg.on('console', lambda m: m.type == 'error' and err(m.text, 'console'))
        pg.goto(url); pg.wait_for_timeout(2500)
        def visit(name):
            global screens
            screens += 1
            if pg.evaluate("document.body.innerText.trim().length") < 20:
                problems.append('%s %s blank screen' % (sport, name))
            if shots: pg.screenshot(path=os.path.join(shots, '%s-%s.png' % (sport, name.replace('#', '').replace('/', '-'))))
        for r in ROUTES:
            where[0] = '#' + r
            pg.evaluate("location.hash='#%s'" % r); pg.wait_for_timeout(700); visit('#' + r)
        pg.evaluate("location.hash='#minigames'"); pg.wait_for_timeout(600)
        subs = pg.evaluate("[...new Set([...document.querySelectorAll('[data-act=mtab]')].map(e=>e.dataset.v))]")
        for v in subs:
            where[0] = '#minigames/' + v
            pg.evaluate("location.hash='#minigames'"); pg.wait_for_timeout(400)
            el = pg.query_selector('[data-act=mtab][data-v="%s"]' % v)
            if not el or not el.is_visible():
                continue
            el.click(); pg.wait_for_timeout(800); visit('#minigames/' + v)
        pg.close()
    b.close()

print('%d screens checked in football + basketball' % screens)
if problems:
    print('%d problem(s):' % len(problems)); [print('  ' + x) for x in problems]; sys.exit(1)
print('ok: no errors')
