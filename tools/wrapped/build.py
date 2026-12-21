"""Regenerates wrapped/index.html (the Season Wrapped story) from design.html.

design.html  = the design file (DC runtime page; art points at wrapped/img/*).
Step 1 (app mode): ?app=1 talks to the parent app by postMessage (balance, share, gift, claim, close).
Step 2 (any player): the page renders from one player object p instead of the Zed Hornby sample:
  app mode posts {wr:'ready'} and waits for {wr:'player', p} from the same origin; design preview uses WR_SAMPLE.
Run: python3 tools/wrapped/build.py   (blank_jerseys.py makes wrapped/img/jersey-*.webp once from jersey-src/)
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(HERE, 'design.html')).read()


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:70])
    s = s.replace(a, b)


def rx(pat, b, n=1, flags=re.S):
    """Regex replace; b is a literal string or a function of the match."""
    global s
    assert n is None or len(re.findall(pat, s, flags)) == n, (len(re.findall(pat, s, flags)), pat[:70])
    s = re.sub(pat, (lambda m: b) if isinstance(b, str) else b, s, flags=flags)


def drop_slide(k):
    """Delete the <sc-if value="{{ sK }}"> block (slides that need data the player object does not carry)."""
    global s
    L = s.split('\n')
    i = next(j for j, l in enumerate(L) if l.startswith('<sc-if value="{{ s%d }}"' % k))
    e = next(j for j in range(i + 1, len(L)) if L[j] == '</sc-if>')
    assert not any(l.startswith('<sc-if') for l in L[i + 1:e])
    del L[i:e + 1]
    s = '\n'.join(L)


# ---------------- step 1: app mode (balance / share / gift / claim over postMessage) ----------------
rep("  this.audioInit();\n  try {\n    const el = new Audio();", "  this.audioInit();\n  try {\n    if (!S.url) throw new Error('no audio file');\n    const el = new Audio();")
rep("  const sa = this.props.startAt ?? 'pack';",
"""  const q = new URLSearchParams(location.search);
  this._app = q.get('app') === '1';
  this._wcode = q.get('w') || '';
  if (this._app) {
    const b0 = Math.max(0, +q.get('b') || 0);
    this.setState({ bal: b0, rbal: b0, shared: q.get('sh') === '1' });
    this._onMsg = (e) => {
      if (e.origin !== location.origin) return;
      const d = e.data;
      if (!d || d.wr !== 'state') return;
      const p = {};
      if (d.bal != null) { p.bal = d.bal; p.rbal = d.bal; }
      if (d.shared != null) p.shared = !!d.shared;
      if (d.link) { p.link = d.link; p.giftSent = true; }
      if (d.claim) { p.claimRes = d.claim; p.claimed = d.claim === 'ok'; }
      this.setState(p);
    };
    window.addEventListener('message', this._onMsg);
    this._fit = () => {
      const k = Math.min(window.innerWidth / 405, window.innerHeight / 720);
      const root = document.body.firstElementChild;
      if (root) root.style.cssText = 'position: fixed; left: 50%; top: 50%; width: 405px; height: 720px; transform-origin: 0 0; transform: translate(' + (-202.5 * k) + 'px, ' + (-360 * k) + 'px) scale(' + k + ')';
      document.body.style.background = '#000';
      document.body.style.overflow = 'hidden';
    };
    this._fit();
    window.addEventListener('resize', this._fit);
  }
  const sa = (this._app && q.get('mode') === 'recv') ? 'recv' : (this.props.startAt ?? 'pack');""")
rep("componentWillUnmount() {", "componentWillUnmount() {\n  try { window.removeEventListener('message', this._onMsg); window.removeEventListener('resize', this._fit); } catch (e) {}")
rep("  out.doShare = () => { const s2 = this.state || {}; if (s2.shared) return;", "  out.doShare = () => { const s2 = this.state || {}; if (s2.shared) return; if (this._app) { this.post({ wr: 'share' }); return; }")
rep("  out.sendGift = () => { if ((this.state || {}).giftSent) return;", "  out.sendGift = () => { if ((this.state || {}).giftSent) return; if (this._app) { this.post({ wr: 'gift' }); return; }")
rep("  out.claimGift = () => { const s2 = this.state || {}; if (s2.claimed) return;", "  out.claimGift = () => { const s2 = this.state || {}; if (this._app) { this.post(s2.claimed ? { wr: 'close' } : { wr: 'claim', code: this._wcode }); return; } if (s2.claimed) return;")
rep("  out.backToGift = () => this.setState({ stage: 'story', sheet: 'gift' });", "  out.backToGift = () => { if (this._app) { this.post({ wr: 'close' }); return; } this.setState({ stage: 'story', sheet: 'gift' }); };")
rep("out.recvMsg = st.claimed ?", "const claimErr = { own: 'That is your own link.', used: 'You already claimed a gift.', bad: 'That link is not valid.', login: 'Sign in first, then open the link again.', full: 'This gift has hit its limit.' };\n  out.recvMsg = (st.claimRes && st.claimRes !== 'ok') ? (claimErr[st.claimRes] || 'Could not claim this gift.') : st.claimed ?")
rep("  out.giftSent = !!st.giftSent;", "  out.giftSent = !!st.giftSent; out.canPreview = !!st.giftSent && !this._app;")
rep('<sc-if value="{{ giftSent }}" hint-placeholder-val="{{ false }}">\n<button onClick="{{ previewRecv }}"', '<sc-if value="{{ canPreview }}" hint-placeholder-val="{{ false }}">\n<button onClick="{{ previewRecv }}"')
rep("cardList() {", "post(m) { try { parent.postMessage(m, location.origin); } catch (e) {} }\ncardList() {")
rep("out.linkTxt = st.link || 'varsityfantasy.com/?w=ZED8K2Q';", "out.linkTxt = st.link || (this._app ? 'Your link is made when you send' : 'varsityfantasy.com/?w=ZED8K2Q');")
# copy link: only after a link exists in app mode
rep("out.copyLink = () => { try {", "out.copyLink = () => { if (this._app && !st.link) return; try {")
rep("WHAT YOUR FRIEND SEES</div>", "{{ recvHdr }}</div>")
rep("  out.balTxt = fmt(bal);", "  out.recvHdr = this._app ? 'A GIFT FOR YOU' : 'WHAT YOUR FRIEND SEES';\n  out.balTxt = fmt(bal);")
rep("<title>Varsity Wrapped: full flow</title>", "<title>Varsity Wrapped</title>")


# ---------------- step 2: render any player ----------------
rep('class Component extends DCLogic {', open(os.path.join(HERE, 'player.js')).read() + 'class Component extends DCLogic {')

# slides that need data the player object does not carry (archetype, quiz, connections, stat twins, game log...) are removed
for k in (1, 2, 4, 5, 7, 8, 9, 10, 11, 12):
    drop_slide(k)

# protocol: ask for the player, wait for it, show a black loading state meanwhile
rep("    this._onMsg = (e) => {\n      if (e.origin !== location.origin) return;\n      const d = e.data;\n      if (!d || d.wr !== 'state') return;",
    "    this._onMsg = (e) => {\n      if (e.origin !== location.origin) return;\n      const d = e.data;\n      if (d && d.wr === 'player' && d.p) { this._P = d.p; this._got = true; this.setState({ pv: Date.now() }); return; }\n      if (!d || d.wr !== 'state') return;")
rep("    window.addEventListener('message', this._onMsg);\n", "    window.addEventListener('message', this._onMsg);\n    this.post({ wr: 'ready' });\n")
rep("post(m) { try { parent.postMessage(m, location.origin); } catch (e) {} }\n",
"""post(m) { try { parent.postMessage(m, location.origin); } catch (e) {} }
P() { if (!this._P) this._P = new URLSearchParams(location.search).get('app') === '1' ? WR_EMPTY : WR_SAMPLE; return this._P; }
V() { const p = this.P(); if (this._Vp !== p) { this._Vp = p; this._V = wrView(p); } return this._V; }
txt() {
  const V = this.V();
  const ln = Math.max(V.posA.length, V.posB.length);
  return {
    fullName: V.full, lastName: V.last, number: V.num, school: V.schoolUp, schoolName: V.schoolUp, firstUp: V.firstUp,
    ttlStyle: 'font-size: ' + wrFit(V.firstUp + '.', 345, 120) + 'px;',
    ttlPill: [V.schoolUp, V.num ? '#' + V.num : '', V.pos].filter(Boolean).join(' '),
    posName: V.posName, posA: V.posA, posB: V.posB, posFit: 'font-size: ' + wrFit('x'.repeat(ln), 350, 84) + 'px;',
    schFit: 'font-size: ' + wrFit(V.schoolUp, 350, 80) + 'px;',
    nameFit: 'font-size: ' + wrFit(V.full, 370, 76) + 'px; white-space: nowrap;',
    fieldSub: [V.num ? '#' + V.num : '', V.schoolUp].filter(Boolean).join(' · '),
    numTxt: V.num ? '#' + V.num : '–', seasonHdr: V.gl || 'YOUR SEASON IN NUMBERS',
    loadStyle: this._app && !this._got ? 'display: flex;' : 'display: none;'
  };
}
jerseyTxt() {
  const V = this.V(), nf = (t) => 'font-size: ' + wrFit(t, 112, 24, 0.6) + 'px;';
  return { jNum: V.num, jNumStyle: 'font-size: ' + wrFit(V.num, 84, 100, 0.52) + 'px;', jNameF: V.schoolUp, jNameFStyle: nf(V.schoolUp), jNameB: V.last, jNameBStyle: nf(V.last) };
}
""")

# the Zed sample leaves the generator: every name / number / school / photo / logo comes from p
rep("  const number = '8';", "  const number = this.V().num;")
rep("    lastName: 'HORNBY',\n    fullName: 'ZED HORNBY',\n    school: 'BISHOP\\'S · LA JOLLA',\n    ...tun,", "    ...this.txt(),\n    ...this.jerseyTxt(),\n    ...tun,")

# --- card list: style per kind stays, text comes from p.cards ---
a = s.index("cardList() {\n")
b = s.index("uiVals() {\n")
old = s[a:b]
def keep(kind):
    m = re.search(r"A\(\{ id: '%s',.*?\}\)[,\n]" % kind, old, re.S)
    t = m.group(0)
    for key in ('why', 'week', 'weekNote', 'title', 'name', 'sub', 'no'):
        t = re.sub(r"\b%s: '(?:[^'\\]|\\.)*',? ?" % key, '', t, count=1)
    t = re.sub(r"stats: \[.*?\], (?=\w+:)", '', t, count=1, flags=re.S)
    return t.rstrip(',\n')
kinds = ['season', 'section', 'state', 'american', 'potw']
new_card = """cardList() {
  const A = (o) => Object.assign({ numGrad: 'linear-gradient(160deg, #FFFFFF, #E8E8EE 40%, #A9AEBD 72%, #F4F4F8)', holo: 'linear-gradient(115deg, rgba(255,255,255,0) 25%, rgba(255,255,255,0.6) 40%, rgba(255,255,255,0.85) 46%, rgba(255,255,255,0.45) 54%, rgba(255,255,255,0) 66%)' }, o);
  const rays = (c) => 'repeating-conic-gradient(from 0deg at 55% 38%, ' + c + ' 0deg 5deg, rgba(0,0,0,0) 5deg 20deg)';
  const K = {
""" + ',\n'.join('    %s: %s' % (k, keep(k)) for k in kinds) + """
  };
  const V = this.V(), line = [V.schoolUp, V.pos].filter(Boolean).join(' · ');
  return V.cards.map((c, i) => Object.assign({}, K[c.kind], c, { id: c.kind + i, no: 'NO. 000' + (i + 1), num: V.num, pos: V.pos, last: V.last, full: V.full, line: line, photoBg: 'url("' + V.photo + '")', logoBg: 'url("' + V.logo + '")', school: V.school, lastFit: 'font-size: ' + wrFit(V.last, 320, 38) + 'px', lineFit: 'font-size: ' + wrFit(line, 205, 9, 0.62) + 'px', nameFit: 'font-size: ' + wrFit(V.full, 200, 23, 0.46) + 'px' }));
}
"""
s = s[:a] + new_card + s[b:]

# uiVals: copy that named Zed, finale for N cards
rep("  out.recvFine = st.claimed ? 'Zed got 100 tokens too.' : 'One gift per account.';",
    "  out.recvFine = st.claimed ? (this.V().first || 'They') + ' got 100 tokens too.' : 'One gift per account.';")
rep("  const out = {};\n  out.cards = list;", "  const out = Object.assign({}, this.txt());\n  out.cards = list;")
rep("  out.giftCards = [list[0]];", "  out.giftCards = [list[0]];\n  out.finCards = [list[0]];\n  out.finCap = list.length > 1 ? list.length + ' CARDS ADDED' : '1 CARD ADDED';\n  out.finSub = list.length > 1 ? 'All added to your locker. Forever.' : 'Added to your locker. Forever.';\n  out.hasMore = list.length > 1;\n  out.moreSub = (list.length - 1) + (list.length > 2 ? ' MORE' : ' MORE CARD');")
rep("'varsityfantasy.com/?w=ZED8K2Q'", "'varsityfantasy.com/?w=' + (this.V().init || 'VW') + (this.V().num || '8') + 'K2Q'", 2)

# --- story: only the slides the player object can fill (title, season numbers, best game, cards) ---
rep("  for (let i = 0; i < 14; i++) out['s' + i] = si === i;\n  const onGold = si === 2;\n  out.hdrInk = onGold ? 'color: #1A1406;' : '';\n  out.segs = [];\n  for (let i = 0; i < 14; i++) out.segs.push(",
    "  const V = this.V(), ORD = V.ord;\n  [0, 3, 6, 13].forEach((k) => { out['s' + k] = ORD[si] === k; });\n  out.segs = [];\n  for (let i = 0; i < ORD.length; i++) out.segs.push(")
rep("track: onGold ? 'background: rgba(26,20,6,0.25);' : '', style: 'width: '", "track: '', style: 'width: '")
rep("+ '%;' + (onGold ? ' background: #1A1406;' : '') + (i === si", "+ '%;' + (i === si")
rx(r"  out\.cYds = Math\.round\(614 \* e\);.*?out\.qMsgStyle = [^\n]*\n",
"""  const fmt = (n) => String(n).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');
  const cnt = (v) => { const m = /^(\\D*)(\\d[\\d,]*)(\\D*)$/.exec(String(v)); return m ? m[1] + fmt(Math.round(+m[2].replace(/,/g, '') * e)) + m[3] : String(v); };
  const st3 = V.stats;
  out.c0 = st3[0] ? cnt(st3[0].v) : ''; out.c0l = st3[0] ? st3[0].l : '';
  out.cRest = st3.slice(1).map((t, i) => ({ v: cnt(t.v), l: t.l, d: (0.85 + 0.14 * i).toFixed(2), fs: wrFit(t.v, 100, 52, 0.5) }));
  out.cCols = 'grid-template-columns: repeat(' + Math.max(1, st3.length - 1) + ', minmax(0, 1fr));';
  const mq = (a) => Array(16).fill(a.join(' ')).join(' • ') + ' • ';
  out.mq3 = mq(st3.map((t) => t.v)); 
  const B = V.best || { head: '', big: { v: '', l: '' }, rest: [] };
  out.mq6 = mq([B.big.v].concat(B.rest.map((t) => t.v)));
  out.bgHead = B.head; out.bgBig = B.big.v; out.bgLabel = B.big.l;
  out.bgBigStyle = 'font-size: ' + wrFit(B.big.v, 345, 92, 0.5) + 'px;';
  out.bgRest = B.rest.map((t, i) => ({ v: t.v, l: t.l, d: (0.99 + 0.14 * i).toFixed(2), fs: wrFit(t.v, 330 / Math.max(1, B.rest.length), 50, 0.5) }));
  out.bgCols = 'grid-template-columns: repeat(' + Math.max(1, B.rest.length) + ', minmax(0, 1fr));';
""")
rep("    const BARS = [2, 0, 3, 3, 3, 4, 4, 4, 3, 3, 3, 3, 3, 0];\n    let dur = (BARS[st.si] || 3) * bar;\n    if (st.si === 1) dur = st.qa ? (this._qaAt - this._slideStart) + 2 * bar : 8 * bar;\n    if (st.si === 13) dur = 1e9;",
    "    const ORD = this.V().ord, BARS = { 0: 2, 3: 3, 6: 4, 13: 0 };\n    let dur = (BARS[ORD[st.si]] || 3) * bar;\n    if (st.si === ORD.length - 1) dur = 1e9;")
rep("if (st.si < 13) this.toSlide(st.si + 1); }", "if (st.si < this.V().ord.length - 1) this.toSlide(st.si + 1); }")
rep("  this.setState({ si: i, sp: 0, paused: false, qa: null });", "  this.setState({ si: i, sp: 0, paused: false });")
rep("  const big = { 0: 550, 2: 550, 3: 500, 4: 550, 6: 600, 9: 1450, 13: 900 };\n  if (big[i] != null) {", "  const k = this.V().ord[i], big = { 0: 550, 3: 500, 6: 600, 13: 900 };\n  if (big[k] != null) {")
rep("navigator.vibrate(i === 2 || i === 6 || i === 13 ? [40, 30, 90] : 35)", "navigator.vibrate(k === 6 || k === 13 ? [40, 30, 90] : 35)")
rep("    else if (i < 13) this.toSlide(i + 1);", "    else if (i < this.V().ord.length - 1) this.toSlide(i + 1);")
rep("this.setState({ si: 13, sp: 1, sheet: sa });", "this.setState({ si: this.V().ord.length - 1, sp: 1, sheet: sa });")
rep("  out.swapCards = () => { this.setState({ bFront: !(this.state || {}).bFront }); try { this.sfx('hit'); } catch (e) {} };\n", "")
rx(r"  const bf = !!st\.bFront;\n  const fr = [^\n]*\n  out\.cardA = [^\n]*\n  out\.cardB = [^\n]*\n", "")

# ---------------- template ----------------
rx(r"\{\{ hdrInk \}\}", "", 2)

# title slide
rep('font-size: 120px; line-height: 0.9; color: #FFFFFF">OK<br>ZED.</div>', 'font-size: 120px; line-height: 0.9; color: #FFFFFF; {{ ttlStyle }}">OK<br>{{ firstUp }}.</div>')
rep("BISHOP&#39;S #8 · WR + FREE SAFETY</div>", "{{ ttlPill }}</div>")
# season numbers slide
rx(r"YOUR SEASON IN NUMBERS</div>", "{{ seasonHdr }}</div>")
rx(r"(>\{\{ cYds \}\}</div>)(<div class=\"rise\" style=\"[^\"]*\">)RECEIVING YARDS</div>(<div style=\"[^\"]*?)grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);([^\"]*\">)<div class=\"pop\" style=\"([^\"]*)\"><div style=\"([^\"]*)\">\{\{ cRec \}\}</div><div style=\"([^\"]*)\">CATCHES</div></div>.*?<div class=\"rise\" style=\"[^\"]*\">Offense\. Defense\. Did you ever actually sit down\?</div>",
   lambda m: m.group(1).replace('cYds', 'c0') + m.group(2) + '{{ c0l }}</div>' + m.group(3) + '{{ cCols }}' + m.group(4)
   + '<sc-for list="{{ cRest }}" as="t" hint-placeholder-count="2"><div class="pop" style="' + re.sub(r'animation-delay: [\d.]+s', 'animation-delay: {{ t.d }}s', m.group(5)) + '"><div style="' + m.group(6) + '; font-size: {{ t.fs }}px">{{ t.v }}</div><div style="' + m.group(7) + '">{{ t.l }}</div></div></sc-for></div>')
# best game slide
rx(r'(37-36 37-36 • )+', '{{ mq6 }}', None)
rx(r'(614 48 8 37 • )+', '{{ mq3 }}', None)
rx(r"OCT 2 · VS COASTAL ACADEMY</div>", "{{ bgHead }}</div>")
rep("white-space: nowrap; color: #FFFFFF\">W 37–36</div>", "white-space: nowrap; color: #FFFFFF; {{ bgBigStyle }}\">{{ bgBig }}</div>")
rx(r"(<div class=\"rise\" style=\"[^\"]*max-width: 320px; color: #FFFFFF\">)Won by ONE\..*?</div>(<div style=\"[^\"]*?)grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);([^\"]*\">)<div class=\"pop\" style=\"([^\"]*)\"><div style=\"([^\"]*)\">10</div><div style=\"([^\"]*)\">CATCHES</div></div>.*?<div style=\"[^\"]*\">LONG</div></div></div>",
   lambda m: m.group(1) + '{{ bgLabel }}</div>' + m.group(2) + '{{ bgCols }}' + m.group(3)
   + '<sc-for list="{{ bgRest }}" as="t" hint-placeholder-count="3"><div class="pop" style="' + re.sub(r'animation-delay: [\d.]+s', 'animation-delay: {{ t.d }}s', m.group(4)) + '"><div style="' + m.group(5) + '; font-size: {{ t.fs }}px">{{ t.v }}</div><div style="' + m.group(6) + '">{{ t.l }}</div></div></sc-for></div>')

# finale: one card (the first), no swap
L = s.split('\n')
iB = next(i for i, l in enumerate(L) if '{{ cardB }}' in l)
iA = next(i for i, l in enumerate(L) if '{{ cardA }}' in l)
iC = next(i for i, l in enumerate(L) if '2-WAY PLAYER' in l)
assert iB < iA < iC and L[iC - 1] == '</div>' and 'swapCards' in L[iB - 1]
L[iB - 1] = L[iB - 1].replace(' onClick="{{ swapCards }}"', '').replace('; cursor: pointer', '')
L[iA] = '<sc-for list="{{ finCards }}" as="c" hint-placeholder-count="1">' + L[iA].replace('; {{ cardA }}"', '"', 1)
L[iC - 2] = L[iC - 2] + '</sc-for>'
del L[iB:iA]
s = '\n'.join(L)
rx(r'<div style="flex: 1; display: flex; flex-direction: column; align-items: center"><div style="font-family: Anton, sans-serif; font-size: 18px; line-height: 1; color: #FFFFFF">614</div>.*?BALL HAWK</span>\n</div>',
   '<sc-for list="{{ c.stats }}" as="t" hint-placeholder-count="3"><div style="flex: 1; display: flex; flex-direction: column; align-items: center; {{ t.sep }}"><div style="font-family: Anton, sans-serif; font-size: 18px; line-height: 1; color: #FFFFFF">{{ t.v }}</div><div style="font-family: \'Barlow Condensed\', sans-serif; font-weight: 700; letter-spacing: 0.24em; font-size: 7.5px; letter-spacing: 0.16em; color: rgba(255,255,255,0.65)">{{ t.l }}</div></div></sc-for>\n</div>')
rx(r'(<div style="display: flex; gap: 8px; width: 300px">\n<button onClick="\{\{ openShare \}\}".*?</div>\n)\1', lambda m: m.group(1))  # the design file has the share row twice
rep("&#9670; 2026 WRAPPED &middot; HOLO &#9670;", "&#9670; 2026 WRAPPED &#9670;")
rep("2-WAY PLAYER &middot; 2 CARDS &middot; TAP TO SWITCH</div>", "{{ finCap }}</div>")
rep("Both added to your locker. Forever.</div>", "{{ finSub }}</div>")
rx(r'(<button onClick="\{\{ openCards \}\}" class="pop" style="animation-delay: 1\.48s.*?)MORE CARDS</span>(<span [^>]*>)4 ACCOLADES</span></button>',
   lambda m: '<sc-if value="{{ hasMore }}" hint-placeholder-val="{{ true }}">' + m.group(1) + 'MORE CARDS</span>' + m.group(2) + '{{ moreSub }}</span></button></sc-if>')

# every card (carousel, gift, share sheet, finale)
def bgdiv(src, w, h, alt, key, pos, n):
    rx(r'<img src="%s" width="%d" height="%d" alt="[^"]*" style="([^"]*)">' % (src, w, h),
       lambda m: '<div role="img" aria-label="%s" style="width: %dpx; height: %dpx; background: {{ %s }} no-repeat %s / contain; %s"></div>' % (alt, w, h, key, pos, m.group(1)), n)
bgdiv(r'img/player\.png', 189, 250, '{{ c.full }}', 'c.photoBg', '50% 100%', 4)
bgdiv(r'img/school\.webp', 230, 230, '', 'c.logoBg', '50% 50%', 4)
bgdiv(r'img/school\.webp', 40, 40, '{{ c.school }}', 'c.logoBg', '50% 50%', 4)
rx(r'">HORNBY</div>', '; {{ c.lastFit }}">{{ c.last }}</div>', 4)
rx(r'letter-spacing: 0\.03em; color: #FFFFFF">ZED HORNBY</div>', 'letter-spacing: 0.03em; color: #FFFFFF; white-space: nowrap; {{ c.nameFit }}">{{ c.full }}</div>', 4)
rx(r'color: #E9D49A">BISHOP&#39;S &middot; THE BALL HAWK</div>', 'color: #E9D49A; white-space: nowrap; {{ c.lineFit }}">{{ c.line }}</div>', 4)
rx(r'drop-shadow\(0 2px 4px rgba\(0,0,0,0\.5\)\)">86</div>', 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))">{{ c.num }}</div>', 4)
rx(r'(<span style="[^"]*">)WR</span><span style="[^"]*">SO</span>', lambda m: m.group(1) + '{{ c.pos }}</span>', 4)

# gift screen + header + field + wall + position / school slams
rep(">A GIFT FROM ZED HORNBY</div>", ">A GIFT FROM {{ fullName }}</div>")
rep(">ZED HORNBY</div><div style=\"font-family: 'Barlow Condensed'", ">{{ fullName }}</div><div style=\"font-family: 'Barlow Condensed'")
rep('text-shadow: 0 6px 24px rgba(0,0,0,0.7)">ZED HORNBY</div>', 'text-shadow: 0 6px 24px rgba(0,0,0,0.7); {{ nameFit }}">{{ fullName }}</div>')
rep("#8 · BISHOP&#39;S</div>", "{{ fieldSub }}</div>")
rep("color: rgba(243,222,154,0.85)\">BISHOP&#39;S</div>", "color: rgba(243,222,154,0.85)\">{{ schoolName }}</div>")
rep("text-align: center\">WIDE<br>RECEIVER</div>", "text-align: center; {{ posFit }}\">{{ posA }}<br>{{ posB }}</div>")
rep("text-align: center\">BISHOP&#39;S</div>", "text-align: center; {{ schFit }}\">{{ schoolName }}</div>")
rep("color: transparent\">WIDE RECEIVER</div>", "color: transparent\">{{ posName }}</div>", 2)
rep("color: #FFFFFF\">BISHOP&#39;S</div>", "color: #FFFFFF\">{{ schoolName }}</div>")
rep(">CLASS OF</div>", ">NUMBER</div>")
rep("color: transparent\">2029</div>", "color: transparent\">{{ numTxt }}</div>")

# jersey: the art is blank (blank_jerseys.py); the player's own school / name / number are printed live on it
def jtxt(top_n, top_t, glow):
    base = 'position: absolute; left: 0; width: 280px; text-align: center; white-space: nowrap; transform: translateY(-50%); font-family: Anton, sans-serif; line-height: 1; '
    ink = ('color: #FFF4D6; text-shadow: 0 0 6px rgba(255,236,190,0.95), 0 0 16px rgba(255,214,140,0.75); ' if glow
           else 'color: #D3AB78; -webkit-text-stroke: 4px #F7F4EC; paint-order: stroke fill; text-shadow: 0 1px 2px rgba(60,4,14,0.8); ')
    return base + ink
def face(src_tag, alt, nameKey, numTop, nameTop, glow):
    wrap = '<div style="position: absolute; left: 0; top: 0; width: 280px; height: 320px; pointer-events: none">'
    inner = ('<div style="%stop: %spx; letter-spacing: 0.08em; {{ %sStyle }}">{{ %s }}</div>' % (jtxt(0, 0, glow), nameTop, nameKey, nameKey)
             + '<div style="%stop: %spx; {{ jNumStyle }}">{{ jNum }}</div>' % (jtxt(0, 0, glow), numTop))
    return src_tag + '\n' + wrap + inner + '</div>'
for face_k, nk, nameTop in (('front', 'jNameF', 88.7), ('back', 'jNameB', 88.7)):
    old = '<img src="img/jersey-%s.webp" width="300" height="300" alt="Zed Hornby\'s Bishop\'s jersey, %s, %s" style="position: absolute; left: -10px; top: -6px; display: block">' % (
        face_k, face_k, 'number 8' if face_k == 'front' else 'HORNBY 8')
    new = '<img src="img/jersey-%s.webp" width="300" height="300" alt="{{ fullName }} jersey, %s" style="position: absolute; left: -10px; top: -6px; display: block">' % (face_k, face_k)
    rep(old, face(new, '', nk, 138.5, nameTop, False))
for face_k, nk in (('front', 'jNameF'), ('back', 'jNameB')):
    old = '<img src="img/glow-%s.png" width="300" height="300" alt="" style="position: absolute; left: -10px; top: -6px; display: block; {{ glowStyle }}">' % face_k
    wrap = '<div style="position: absolute; left: 0; top: 0; width: 280px; height: 320px; pointer-events: none; {{ glowStyle }}">'
    inner = ('<div style="%stop: 88.7px; letter-spacing: 0.08em; {{ %sStyle }}">{{ %s }}</div><div style="%stop: 138.5px; {{ jNumStyle }}">{{ jNum }}</div>' % (jtxt(0, 0, True), nk, nk, jtxt(0, 0, True)))
    rep(old, wrap + inner + '</div>')

# loading state (app mode, before the player arrives): plain black, never a sample player
rep("</sc-if>\n</div>\n</x-dc>", "</sc-if>\n<div style=\"position: absolute; left: 0; top: 0; width: 405px; height: 720px; z-index: 50; align-items: center; justify-content: center; background: #000; font-family: 'Barlow Condensed', sans-serif; font-weight: 700; letter-spacing: 0.3em; font-size: 12px; color: #5C5640; {{ loadStyle }}\">LOADING</div>\n</div>\n</x-dc>")

# ---------------- step 3: locked pack (owner, Dec 21) ----------------
# Anyone in the football app can open the pack; it only tears for a claimed player. The app sends {wr:'player', p (or null), lock:true};
# the hint becomes CLAIM YOUR PROFILE TO UNLOCK with a button that asks the app to open profile setup ({wr:'unlock'}).
rep("if (d && d.wr === 'player' && d.p) { this._P = d.p; this._got = true;",
    "if (d && d.wr === 'player' && (d.p || d.lock)) { if (d.p) this._P = d.p; this._lock = !!d.lock; this._got = true;")
rep("      if (st.torn) return;\n      const r = e.currentTarget.getBoundingClientRect();",
    "      if (st.torn) return;\n      if (this._lock) { this.setState({ lockNudge: Date.now() }); return; }\n      const r = e.currentTarget.getBoundingClientRect();")
rep("letter-spacing: 0.3em; color: #E9D49A\">SWIPE ACROSS THE TOP TO TEAR<svg",
    "letter-spacing: 0.3em; color: #E9D49A; {{ hint1Style }}\">SWIPE ACROSS THE TOP TO TEAR<svg")
rep("color: #9C927A\">CLAIM YOUR PROFILE TO UNLOCK</div>\n</div>\n",
    "color: #9C927A; {{ hint2Style }}\">{{ hint2 }}</div>\n</div>\n"
    "<div style=\"position: absolute; left: 0; right: 0; top: 646px; justify-content: center; {{ lockStyle }}\">"
    "<button type=\"button\" onClick=\"{{ goClaim }}\" style=\"appearance: none; border: 0; cursor: pointer; padding: 13px 26px; border-radius: 999px; "
    "background: linear-gradient(180deg, #F3DA8C, #C99A2E); color: #14110A; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 15px; "
    "letter-spacing: 0.18em; box-shadow: 0 8px 22px rgba(201,154,46,0.35)\">CLAIM MY PROFILE</button></div>\n")
rep("  out.recvHdr = this._app ?",
    "  const lk = !!this._lock;\n"
    "  out.hint1Style = lk ? 'display: none;' : '';\n"
    "  out.hint2 = lk ? 'CLAIM YOUR PROFILE TO UNLOCK' : (this._app ? 'YOUR 2026 SEASON IS INSIDE' : 'CLAIM YOUR PROFILE TO UNLOCK');\n"
    "  out.hint2Style = lk ? 'font-size: 15px; font-weight: 700; letter-spacing: 0.22em; color: #E9D49A;' : '';\n"
    "  out.lockStyle = lk && !st.torn ? 'display: flex;' : 'display: none;';\n"
    "  out.goClaim = () => this.post({ wr: 'unlock' });\n"
    "  out.recvHdr = this._app ?")

rep("      document.body.style.overflow = 'hidden';", "      document.body.style.overflow = 'hidden';\n      document.body.style.userSelect = 'none'; document.body.style.webkitUserSelect = 'none';")

# no leftovers of the sample
assert not re.search(r'Zed|HORNBY|Hornby|BISHOP|Bishop', s[:s.index('<script type="text/x-dc"')]), re.findall(r'.{30}(?:Zed|HORNBY|Hornby|BISHOP|Bishop).{30}', s[:s.index('<script type="text/x-dc"')])[:5]

open(os.path.join(HERE, '..', '..', 'wrapped', 'index.html'), 'w').write(s)
print(len(s))
