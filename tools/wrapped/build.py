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


def slide(k, fn):
    """Edit the <sc-if value="{{ sK }}"> block of one story slide with fn(text) -> text."""
    global s
    L = s.split('\n')
    i = next(j for j, l in enumerate(L) if l.startswith('<sc-if value="{{ s%d }}"' % k))
    e = next(j for j in range(i + 1, len(L)) if L[j] == '</sc-if>')
    s = '\n'.join(L[:i] + fn('\n'.join(L[i:e + 1])).split('\n') + L[e + 1:])


def sub1(t, a, b, n=1):
    assert t.count(a) == n, (t.count(a), a[:90])
    return t.replace(a, b)


def marq(t, word, key):
    """a scrolling background line: '<word> • ' repeated -> {{ key }}"""
    t, n = re.subn(r'>(?:%s • )+<' % re.escape(word), '>{{ %s }}<' % key, t)
    assert n >= 1, word
    return t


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
rep("out.recvMsg = st.claimed ?", "const claimErr = { own: 'That is your own link.', used: 'You already claimed a gift.', bad: 'That link is not valid.', taken: 'Someone already claimed this gift.', login: 'Sign in first, then open the link again.', full: 'This gift has hit its limit.' };\n  out.recvMsg = (st.claimRes && st.claimRes !== 'ok') ? (claimErr[st.claimRes] || 'Could not claim this gift.') : st.claimed ?")
rep("  out.giftSent = !!st.giftSent;", "  out.giftSent = !!st.giftSent; out.canPreview = !!st.giftSent && !this._app;")
rep('<sc-if value="{{ giftSent }}" hint-placeholder-val="{{ false }}">\n<button onClick="{{ previewRecv }}"', '<sc-if value="{{ canPreview }}" hint-placeholder-val="{{ false }}">\n<button onClick="{{ previewRecv }}"')
rep("cardList() {", "post(m) { try { parent.postMessage(m, location.origin); } catch (e) {} }\ncardList() {")
rep("out.linkTxt = st.link || 'varsityfantasy.com/?w=ZED8K2Q';", "out.linkTxt = (st.link || '').replace(/^https?:\\/\\//, '') || (this._app ? 'Your link is made when you send' : 'varsityfantasy.com/?w=ZED8K2Q');")
# copy link: only after a link exists in app mode
rx(r"  out\.copyLink = \(\) => \{ try \{ if \(navigator\.clipboard\).*?\n", """  out.copyLink = () => {
    if (this._app && !st.link) return;
    const t = 'https://' + (st.link || 'varsityfantasy.com/?w=ZED8K2Q').replace(/^https?:\\/\\//, ''), ok = () => this.setState({ copied: true });
    const old = () => { try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position: fixed; left: 0; top: 0; opacity: 0'; document.body.appendChild(a); a.select(); const y = document.execCommand('copy'); a.remove(); if (y) ok(); } catch (e) {} };
    try { navigator.clipboard.writeText(t).then(ok, old); } catch (e) { old(); }
  };
""")
rep("WHAT YOUR FRIEND SEES</div>", "{{ recvHdr }}</div>")
rep("  out.balTxt = fmt(bal);", "  out.recvHdr = this._app ? 'A GIFT FOR YOU' : 'WHAT YOUR FRIEND SEES';\n  out.balTxt = fmt(bal);")
rep("<title>Varsity Wrapped: full flow</title>", "<title>Varsity Wrapped</title>")


# ---------------- step 2: render any player ----------------
rep('class Component extends DCLogic {', open(os.path.join(HERE, 'player.js')).read() + 'class Component extends DCLogic {')

# protocol: ask for the player, wait for it, show a black loading state meanwhile
rep("    this._onMsg = (e) => {\n      if (e.origin !== location.origin) return;\n      const d = e.data;\n      if (!d || d.wr !== 'state') return;",
    "    this._onMsg = (e) => {\n      if (e.origin !== location.origin) return;\n      const d = e.data;\n      if (d && d.wr === 'player' && d.p) { this.gotPlayer(d); return; }\n      if (!d || d.wr !== 'state') return;")
rep("    window.addEventListener('message', this._onMsg);\n", "    window.addEventListener('message', this._onMsg);\n    this.post({ wr: 'ready' });\n")
rep("post(m) { try { parent.postMessage(m, location.origin); } catch (e) {} }\n",
"""post(m) { try { parent.postMessage(m, location.origin); } catch (e) {} }
// the app sends the player twice: at once (cards, season line) and again when his whole story is ready. A story that is already playing never changes under him: the new one is used on REPLAY.
gotPlayer(d) {
  this._lock = !!d.lock; this._why = d.why || ''; this._got = true; this._pend = !!(d.p && !d.p.full && !d.lock && !d.gift);
  if (d.p) { if (((this.state || {}).stage) === 'story' && this._P && !this._P.wait) this._next = d.p; else this._P = d.p; }
  this._shots = {}; this.setState({ pv: Date.now() });
}
P() { if (!this._P) this._P = new URLSearchParams(location.search).get('app') === '1' ? WR_EMPTY : WR_SAMPLE; return this._P; }
V() { const p = this.P(); if (this._Vp !== p) { this._Vp = p; this._V = wrView(p); } return this._V; }
txt() {
  const V = this.V();
  const ln = Math.max(V.posA.length, V.posB.length);
  return {
    fullName: V.full, lastName: V.last, number: V.num, school: V.schoolUp, schoolName: V.schoolUp, firstUp: V.firstUp,
    ttlStyle: 'font-size: ' + wrFit(V.firstUp + '.', 345, 120) + 'px;',
    ttlPill: [[V.schoolUp, V.num ? '#' + V.num : ''].filter(Boolean).join(' '), V.pos].filter(Boolean).join(' · '),
    clsTop: V.classOf ? 'CLASS OF' : 'NUMBER', clsTxt: V.classOf || (V.num ? '#' + V.num : '–'), jerseyAlt: V.full + ' jersey',
    posName: V.posName, posA: V.posA, posB: V.posB, posFit: 'font-size: ' + wrFit('x'.repeat(ln), 350, 84) + 'px;',
    schFit: 'font-size: ' + wrFit(V.schoolUp, 350, 80) + 'px;',
    nameFit: 'font-size: ' + wrFit(V.full, 370, 76) + 'px; white-space: nowrap;',
    fieldSub: [V.num ? '#' + V.num : '', V.schoolUp].filter(Boolean).join(' · '),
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
kinds = ['season', 'section', 'state', 'potw']
new_card = """cardList() {
  const A = (o) => Object.assign({ numGrad: 'linear-gradient(160deg, #FFFFFF, #E8E8EE 40%, #A9AEBD 72%, #F4F4F8)', holo: 'linear-gradient(115deg, rgba(255,255,255,0) 25%, rgba(255,255,255,0.6) 40%, rgba(255,255,255,0.85) 46%, rgba(255,255,255,0.45) 54%, rgba(255,255,255,0) 66%)' }, o);
  const rays = (c) => 'repeating-conic-gradient(from 0deg at 55% 38%, ' + c + ' 0deg 5deg, rgba(0,0,0,0) 5deg 20deg)';
  const K = {
""" + ',\n'.join('    %s: %s' % (k, keep(k)) for k in kinds) + """
  };
  const V = this.V();
  return V.cards.map((c, i) => Object.assign({}, K[c.kind], c, { id: c.kind + i, titleFit: 'font-size: ' + wrFit(c.title, 196, 21, 0.56) + 'px', whyFit: 'font-size: ' + (c.why.length > 62 ? 8 : 9) + 'px', no: 'NO. 000' + (i + 1), last: V.last, full: V.full, line: [V.schoolUp, c.line || c.pos].filter(Boolean).join(' · '), bigFit: 'font-size: ' + wrFit(c.big, 96, 58, 0.52) + 'px', photoCss: V.photoCss, shine: V.shine, grade: V.grade, isDef: c.side === 'def', logoBg: 'url("' + V.logo + '")', school: V.school, lastFit: 'font-size: ' + wrFit(V.last, 320, 38) + 'px', lineFit: 'font-size: ' + Math.max(5.5, Math.min(9, 190 / (Math.max(1, [V.schoolUp, c.line || c.pos].filter(Boolean).join(' · ').length) * 0.62))) + 'px', nameFit: 'font-size: ' + wrFit(V.full, 194, 23, 0.51) + 'px' }));
}
"""
s = s[:a] + new_card + s[b:]

# uiVals: copy that named Zed, finale for N cards
rep("  out.recvFine = st.claimed ? 'Zed got 100 tokens too.' : 'One gift per account.';",
    "  out.recvFine = st.claimed ? (this.V().first || 'They') + ' got 100 tokens too.' : 'One gift per account.';")
rep("  const out = {};\n  out.cards = list;", "  const out = Object.assign({}, this.txt());\n  out.cards = list;")
rep("  out.balTxt = fmt(bal);", "  out.balTxt = fmt(bal);\n  const fin = list.filter((c) => c.kind === 'season'), two = fin.length > 1, more = list.length - fin.length;\n  out.finA = fin.slice(0, 1); out.finB = fin.slice(1, 2);\n  out.finCap = two ? '2-WAY PLAYER · 2 CARDS · TAP TO SWITCH' : 'YOUR 2026 SEASON CARD';\n  out.finSub = two ? 'Both yours to keep. Save them, post them.' : 'Yours to keep. Save it, post it.';\n  out.finHdr = two ? 'YOUR 2026 SEASON CARDS' : 'YOUR 2026 SEASON CARD';\n  out.finCur = two ? 'cursor: pointer;' : '';\n  out.hasMore = more > 0;\n  out.moreSub = more + (more === 1 ? ' HONOR' : ' HONORS');\n  const front = st.stage === 'cards' ? cur : (two && st.bFront ? fin[1] : fin[0]) || cur;\n  out.curCard = [front]; out.curName = front.name; out.giftCards = this.V().name ? [st.stage === 'recv' ? list[0] : front] : [];\n  this._front = front;\n  out.saveCard = () => this.saveCard(); out.saveTop = st.saving ? 'SAVING' : 'SAVE';")
rep("'varsityfantasy.com/?w=ZED8K2Q'", "'varsityfantasy.com/?w=' + (this.V().init || 'VW') + (this.V().num || '8') + 'K2Q'", 2)
rep("if (d.link) { p.link = d.link; p.giftSent = true; }", "if (d.link) p.link = d.link;\n      if (d.sent) p.giftSent = true;")
rep("if (this._app) { this.post({ wr: 'share' }); return; }", "if (this._app) { this.withShot(true, (b) => this.post({ wr: 'share', blob: b })); return; }")
rep("if (this._app) { this.post({ wr: 'gift' }); return; }", "if (this._app) { this.post({ wr: 'gift', link: (this.state || {}).link || '' }); return; }")
rep("  out.doShare = () => { const s2 = this.state || {}; if (s2.shared) return;", "  out.doShare = () => { const s2 = this.state || {}; if (s2.shared && !this._app) return;")
rep("  out.openShare = () => this.setState({ sheet: 'share' });", "  out.openShare = () => { this.setState({ sheet: 'share' }); this.withShot(true, () => {}); };")
rep("  out.sharePost = st.shared ? 'POSTED TO INSTAGRAM' : 'POST TO INSTAGRAM STORY';", "  out.sharePost = st.shared ? 'SHARE IT AGAIN' : 'SHARE TO MY STORY';")
rep("as a full-screen story, tagged to Varsity.</div>", "as a full-screen picture. Pick Instagram when the share menu opens.</div>")

# --- story: only the slides the player object can fill (title, season numbers, best game, cards) ---
rep("  for (let i = 0; i < 14; i++) out['s' + i] = si === i;\n  const onGold = si === 2;",
    "  const V = this.V(), S = V.S, ORD = V.ord, now = ORD[si];\n  for (let i = 0; i < 14; i++) out['s' + i] = now === i;\n  const onGold = now === 2;")
rep("  for (let i = 0; i < 14; i++) out.segs.push(", "  for (let i = 0; i < ORD.length; i++) out.segs.push(")
rx(r"  out\.cYds = Math\.round\(614 \* e\);.*?out\.qMsgStyle = [^\n]*\n", open(os.path.join(HERE, 'slides.js')).read())
rep("    let dur = (BARS[st.si] || 3) * bar;\n    if (st.si === 1) dur = st.qa ? (this._qaAt - this._slideStart) + 2 * bar : 8 * bar;\n    if (st.si === 13) dur = 1e9;",
    "    const ORD = this.V().ord, k = ORD[st.si];\n    let dur = (BARS[k] || 3) * bar;\n    if (k === 1) dur = st.qa == null ? 8 * bar : this._qaAt >= this._slideStart ? (this._qaAt - this._slideStart) + 2 * bar : 3 * bar;\n    if (k === 13) dur = 1e9;")
rep("if (st.si < 13) this.toSlide(st.si + 1); }", "if (st.si < this.V().ord.length - 1) this.toSlide(st.si + 1); }")
rep("  if (big[i] != null) {", "  const k = this.V().ord[i];\n  if (big[k] != null) {")
rep("navigator.vibrate(i === 2 || i === 6 || i === 13 ? [40, 30, 90] : 35)", "navigator.vibrate(k === 2 || k === 6 || k === 13 ? [40, 30, 90] : 35)")
rep("    }, big[i]);", "    }, big[k]);")
rep("  out.replay = () => { this._storyAt = null;", "  out.replay = () => { if (this._next) { this._P = this._next; this._next = null; } this._storyAt = null;")
rep("    else if (i < 13) this.toSlide(i + 1);", "    else if (i < this.V().ord.length - 1) this.toSlide(i + 1);")
rep("this.setState({ si: 13, sp: 1, sheet: sa });", "this.setState({ si: this.V().ord.length - 1, sp: 1, sheet: sa });")
rep("  out.swapCards = () => { this.setState(", "  out.swapCards = () => { if (V.cards.filter((c) => c.kind === 'season').length < 2) return; this.setState(")
# the field scene waits a little longer when the whole story is still loading (never more than 20 s)
rep("  this._ft = setTimeout(() => { this.go('story'); }, wait * 1000);", """  const t0 = Date.now(), next = () => {
    if (this._pend && Date.now() - t0 < 20000) { this._ft = setTimeout(next, 150); if (Date.now() - t0 > 5000 && !(this.state || {}).slow) this.setState({ slow: true }); return; }
    if (Date.now() - t0 > wait * 1000 + 300) this._storyAt = null;
    this.go('story');
  };
  this._ft = setTimeout(next, wait * 1000);""")

# ---------------- template ----------------

# title slide
rep('font-size: 120px; line-height: 0.9; color: #FFFFFF">OK<br>ZED.</div>', 'font-size: 120px; line-height: 0.9; color: #FFFFFF; {{ ttlStyle }}">OK<br>{{ firstUp }}.</div>')
rep("BISHOP&#39;S #8 · WR + FREE SAFETY</div>", "{{ ttlPill }}</div>")
exec(open(os.path.join(HERE, 'slides.py')).read())
# finale: the purple card, and for a two-way player the blue defense card behind it (tap to switch)
L = s.split('\n')
iB = next(i for i, l in enumerate(L) if '{{ cardB }}' in l)
iA = next(i for i, l in enumerate(L) if '{{ cardA }}' in l)
iC = next(i for i, l in enumerate(L) if '2-WAY PLAYER' in l)
assert iB < iA < iC and L[iC - 1] == '</div>' and 'swapCards' in L[iB - 1]
L[iB - 1] = L[iB - 1].replace('; cursor: pointer', '; {{ finCur }}')
L[iB] = '<sc-for list="{{ finB }}" as="c" hint-placeholder-count="1">' + L[iB]
L[iA - 1] += '</sc-for>'
L[iA] = '<sc-for list="{{ finA }}" as="c" hint-placeholder-count="1">' + L[iA]
L[iC - 2] += '</sc-for>'
s = '\n'.join(L)
STAT = ('<sc-for list="{{ c.stats }}" as="t" hint-placeholder-count="3"><div style="flex: 1; display: flex; flex-direction: column; align-items: center; {{ t.sep }}"><div style="font-family: Anton, sans-serif; font-size: 18px; line-height: 1; color: #FFFFFF">{{ t.v }}</div><div style="font-family: \'Barlow Condensed\', sans-serif; font-weight: 700; font-size: 7.5px; letter-spacing: 0.16em; color: rgba(255,255,255,0.65)">{{ t.l }}</div></div></sc-for>\n</div>\n')
rx(r'<div style="flex: 1; display: flex; flex-direction: column; align-items: center"><div style="font-family: Anton, sans-serif; font-size: 18px; line-height: 1; color: #FFFFFF">(?:4|614)</div>.*?(<div style="display: flex; gap: 4px; margin-top: 6px">)\n(<span style="[^"]*">)#1 SD INT</span>.*?BALL HAWK</span>\n</div>',
   lambda m: STAT + m.group(1) + '<sc-for list="{{ c.tags }}" as="g" hint-placeholder-count="3">' + m.group(2).replace('style="', 'style="white-space: nowrap; ') + '{{ g.t }}</span></sc-for>\n</div>', 2)
rx(r'(<div style="display: flex; gap: 8px; width: 300px">\n<button onClick="\{\{ openShare \}\}".*?</div>\n)\1', lambda m: m.group(1))  # the design file has the share row twice
rep("2-WAY PLAYER &middot; 2 CARDS &middot; TAP TO SWITCH</div>", "{{ finCap }}</div>")
rep("Both added to your locker. Forever.</div>", "{{ finSub }}</div>")
rep("YOUR 2026 SEASON CARDS</div>", "{{ finHdr }}</div>")
rx(r'<button onClick="\{\{ noop \}\}"([^>]*)>SAVE</button>', lambda m: '<button onClick="{{ saveCard }}"' + m.group(1) + '>{{ saveTop }}</button>', 1)
rep("HE SENT YOU HIS CARD</div>", "SENT YOU A CARD</div>")
rx(r'(<button onClick="\{\{ openCards \}\}" class="pop" style="animation-delay: 1\.48s.*?)MORE CARDS</span>(<span [^>]*>)4 ACCOLADES</span></button>',
   lambda m: '<sc-if value="{{ hasMore }}" hint-placeholder-val="{{ true }}">' + m.group(1) + 'MORE CARDS</span>' + m.group(2) + '{{ moreSub }}</span></button></sc-if>')

# every card (carousel, gift, share sheet, finale)
def bgdiv(src, w, h, alt, key, pos, n):
    rx(r'<img src="%s" width="%d" height="%d" alt="[^"]*" style="([^"]*)">' % (src, w, h),
       lambda m: '<div role="img" aria-label="%s" style="width: %dpx; height: %dpx; background: {{ %s }} no-repeat %s / contain; %s"></div>' % (alt, w, h, key, pos, m.group(1)), n)
rx(r'<img src="img/player\.png" width="189" height="250" alt="[^"]*" style="([^"]*)">', lambda m: '<div role="img" aria-label="{{ c.full }}" style="width: 189px; height: 250px; %s"><div style="width: 189px; height: 250px; {{ c.photoCss }}"></div></div>' % m.group(1), 5)
rx(r'-webkit-mask-image: url\(img/player\.png\);[^"]*"', '{{ c.shine }}"', 2)
bgdiv(r'img/school\.webp', 230, 230, '', 'c.logoBg', '50% 50%', 5)
bgdiv(r'img/school\.webp', 40, 40, '{{ c.school }}', 'c.logoBg', '50% 50%', 5)
rx(r'">HORNBY</div>', '; {{ c.lastFit }}">{{ c.last }}</div>', 5)
rx(r'letter-spacing: 0\.03em; color: #FFFFFF">ZED HORNBY</div>', 'letter-spacing: 0.03em; color: #FFFFFF; white-space: nowrap; {{ c.nameFit }}">{{ c.full }}</div>', 5)
rx(r'color: #E9D49A">BISHOP&#39;S &middot; (?:THE BALL HAWK|DEFENSE)</div>', 'color: #E9D49A; white-space: nowrap; {{ c.lineFit }}">{{ c.line }}</div>', 5)
rx(r'drop-shadow\(0 2px 4px rgba\(0,0,0,0\.5\)\)">8[46]</div>', 'drop-shadow(0 2px 4px rgba(0,0,0,0.5)); {{ c.bigFit }}">{{ c.big }}</div>', 5)
rep('letter-spacing: 0.06em; color: {{ c.ribbonInk }}">{{ c.title }}</div>', 'letter-spacing: 0.06em; white-space: nowrap; color: {{ c.ribbonInk }}; {{ c.titleFit }}">{{ c.title }}</div>', 3)
rep('letter-spacing: 0.12em; color: #E9D49A">{{ c.why }}</div>', 'letter-spacing: 0.08em; color: #E9D49A; {{ c.whyFit }}">{{ c.why }}</div>', 3)
rx(r'(<span style="[^"]*">)(?:WR|FS)</span>(<span style="[^"]*">)SO</span>', lambda m: m.group(1) + '{{ c.pos }}</span>' + m.group(2) + '{{ c.grade }}</span>', 5)
# the label sits on the jersey's sleeve, so it needs a dark edge to stay readable on yellow and white jerseys
rx(r'<div style="display: flex; align-items: baseline; gap: 5px">(?=<span style="[^"]*">\{\{ c\.pos \}\})', lambda m: '<div style="display: flex; align-items: baseline; gap: 5px; text-shadow: 0 1px 3px rgba(0,0,0,0.95), 0 0 8px rgba(0,0,0,0.8)">', 5)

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
rep(">CLASS OF</div>", ">{{ clsTop }}</div>")
rep("color: transparent\">2029</div>", "color: transparent\">{{ clsTxt }}</div>")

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
for face_k, nk, nameTop in (('front', 'jNameF', 86), ('back', 'jNameB', 86)):
    old = '<img src="img/jersey-%s.webp" width="300" height="300" alt="Zed Hornby\'s Bishop\'s jersey, %s, %s" style="position: absolute; left: -10px; top: -6px; display: block">' % (
        face_k, face_k, 'number 8' if face_k == 'front' else 'HORNBY 8')
    new = '<img src="img/jersey-%s.webp" width="300" height="300" alt="{{ fullName }} jersey, %s" style="position: absolute; left: -10px; top: -6px; display: block">' % (face_k, face_k)
    rep(old, face(new, '', nk, 146, nameTop, False))
for face_k, nk in (('front', 'jNameF'), ('back', 'jNameB')):
    old = '<img src="img/glow-%s.png" width="300" height="300" alt="" style="position: absolute; left: -10px; top: -6px; display: block; {{ glowStyle }}">' % face_k
    wrap = '<div style="position: absolute; left: 0; top: 0; width: 280px; height: 320px; pointer-events: none; {{ glowStyle }}">'
    inner = ('<div style="%stop: 86px; letter-spacing: 0.08em; {{ %sStyle }}">{{ %s }}</div><div style="%stop: 146px; {{ jNumStyle }}">{{ jNum }}</div>' % (jtxt(0, 0, True), nk, nk, jtxt(0, 0, True)))
    rep(old, wrap + inner + '</div>')

# loading state (app mode, before the player arrives): plain black, never a sample player
rep("</sc-if>\n</div>\n</x-dc>", "</sc-if>\n<div style=\"position: absolute; left: 0; top: 0; width: 405px; height: 720px; z-index: 50; align-items: center; justify-content: center; background: #000; font-family: 'Barlow Condensed', sans-serif; font-weight: 700; letter-spacing: 0.3em; font-size: 12px; color: #5C5640; {{ loadStyle }}\">LOADING</div>\n</div>\n</x-dc>")

# ---------------- step 3: locked pack (owner, Dec 21) ----------------
# Anyone in the football app can open the pack; it only tears for a claimed player. The app sends {wr:'player', p (or null), lock:true};
# the hint becomes CLAIM YOUR PROFILE TO UNLOCK with a button that asks the app to open profile setup ({wr:'unlock'}).
rep("if (d && d.wr === 'player' && d.p) { this.gotPlayer(d);", "if (d && d.wr === 'player' && (d.p || d.lock || d.gift)) { this.gotPlayer(d);")
rep("      if (st.torn) return;\n      const r = e.currentTarget.getBoundingClientRect();",
    "      if (st.torn) return;\n      if (this._lock) { this.setState({ lockNudge: Date.now() }); return; }\n      const r = e.currentTarget.getBoundingClientRect();")
rep("letter-spacing: 0.3em; color: #E9D49A\">SWIPE ACROSS THE TOP TO TEAR<svg",
    "letter-spacing: 0.3em; color: #E9D49A; {{ hint1Style }}\">SWIPE ACROSS THE TOP TO TEAR<svg")
rep("color: #9C927A\">CLAIM YOUR PROFILE TO UNLOCK</div>\n</div>\n",
    "color: #9C927A; {{ hint2Style }}\">{{ hint2 }}</div>\n</div>\n"
    "<div style=\"position: absolute; left: 0; right: 0; top: 646px; justify-content: center; {{ lockStyle }}\">"
    "<button type=\"button\" onClick=\"{{ goClaim }}\" style=\"appearance: none; border: 0; cursor: pointer; padding: 13px 26px; border-radius: 999px; "
    "background: linear-gradient(180deg, #F3DA8C, #C99A2E); color: #14110A; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 15px; "
    "letter-spacing: 0.18em; box-shadow: 0 8px 22px rgba(201,154,46,0.35)\">{{ lockBtn }}</button></div>\n")
rep("  out.recvHdr = this._app ?",
    "  const lk = !!this._lock;\n"
    "  out.hint1Style = lk ? 'display: none;' : '';\n"
    "  const LK = { load: ['YOUR STATS DID NOT LOAD', 'TRY AGAIN'], stats: ['NO 2026 GAME STATS FOR YOU YET', 'CHECK MY PROFILE'], fan: ['WRAPPED IS FOR PLAYERS', 'I AM A PLAYER'] }[this._why] || ['CLAIM YOUR PROFILE TO UNLOCK', 'CLAIM MY PROFILE'];\n"
    "  out.lockBtn = LK[1];\n"
    "  out.hint2 = lk ? LK[0] : (this._app ? 'YOUR 2026 SEASON IS INSIDE' : 'CLAIM YOUR PROFILE TO UNLOCK');\n"
    "  out.hint2Style = lk ? 'font-size: 15px; font-weight: 700; letter-spacing: 0.22em; color: #E9D49A;' : '';\n"
    "  out.lockStyle = lk && !st.torn ? 'display: flex;' : 'display: none;';\n"
    "  out.goClaim = () => { if (this._why === 'load') { this._got = false; this._lock = false; this.setState({ pv: Date.now() }); this.post({ wr: 'ready', retry: 1 }); return; } this.post({ wr: 'unlock' }); };\n"
    "  out.recvHdr = this._app ?")

# a swipe may start anywhere on the left two thirds and only has to reach the pack's right edge (it used to need the far left, so many swipes did nothing)
rep("      if (xIn > 110) return;", "      if (xIn > 180) return;")
rep("      this._w = 270 * scale;", "      this._w = Math.min(270, Math.max(110, 280 - Math.max(0, xIn))) * scale;")
rep("      document.body.style.overflow = 'hidden';", "      document.body.style.overflow = 'hidden';\n      document.body.style.userSelect = 'none'; document.body.style.webkitUserSelect = 'none';")

# seen in a real browser on the live page (Dec 23): label boxes had their text pushed to the left edge, the second card covered its caption,
# and the lock dropped off at 97% while the door still said LOCKED
def _pad(m):
    b = re.search(r'padding: \d+(?:px)? (\d+)px;', m.group(0))
    return re.sub(r'padding-left: (0?\.\d+em)', r'padding-left: calc(%spx + \1)' % b.group(1), m.group(0)) if b else m.group(0)
s, n_ = re.sub(r'style="[^"]*"', _pad, s), len(re.findall(r'style="[^"]*padding: \d+(?:px)? \d+px;[^"]*padding-left: 0?\.\d+em', s))
assert n_ == 5, n_
rep("'px, 10px) rotate(' + r + 'deg) scale(0.9)", "'px, -6px) rotate(' + r + 'deg) scale(0.9)")
rep("  if (dmg >= 1) this.breakWall();", "  if (dmg >= 0.97) this.breakWall();")
rx(r'EVERY HERO NEEDS<br>(<span style="[^"]*">)HIS THEME MUSIC', lambda m: 'EVERY HERO NEEDS<br>' + m.group(1) + 'THEME MUSIC', 1)

# no leftovers of the sample
T_ = re.sub(r'<style>.*?</style>', '', s[:s.index('<script type="text/x-dc"')], flags=re.S)
left = [t for t in re.findall(r'>([^<>{}]*[A-Za-z0-9][^<>{}]*)<', T_) if re.search(r'\d|MAYE|PFISTER|CALIFORNIA|NEVADA|SAN DIEGO|HAWK|INTERCEPT|RECEIV', t) and 'cashed out' not in t]
assert all(re.search(r'^\+100$|2026 (?:SEASON|WRAPPED)|^1/1$|^NO\. 0001$|DOOR|2 CHAINZ|RAGS', t) for t in left), left
# v1239 (owner, Dec 21): only the songs that have a file (Money Longer added Dec 23: owner says they have the rights), a clearer sound before the drop, and sound with the iPhone's silent switch on
rep('{"url": "", "title": "MONEY LONGER"', '{"url": "audio/money-longer.mp4", "title": "MONEY LONGER"')
for k in (0, 1, 2, 3, 5):
    rx(r'<button onClick="\{\{ pick%d \}\}".*?</button>\n' % k, '', 1)
for k, d in ((4, '0.90'), (6, '1.02'), (7, '1.14'), (8, '1.26')):
    rx(r'(<button onClick="\{\{ pick%d \}\}" class="pop" style="animation-delay: )[\d.]+s' % k, lambda m: m.group(1) + d + 's', 1)
rep("this.setLp(380 + 320 * w, 0.2)", "this.setLp(2200 + 1200 * w, 0.2)")
rep("dk ? 0.03 : 0.7", "dk ? 0.25 : 0.7")
rep("lp.type = 'lowpass'; lp.frequency.value = 380;", "lp.type = 'lowpass'; lp.frequency.value = 2200;")
rep("this.setLp(320 + dmg * 800, 0.1)", "this.setLp(2200 + dmg * 3000, 0.1)")
rep("this.setLp(1100, 0.1)", "this.setLp(8000, 0.1)")
rep("audioInit() {\n", "audioInit() {\n  // iPhone silent switch mutes Web Audio unless the page asks for playback (iOS 16.4+)\n  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}\n")

# the fonts come with the app instead of from Google
rx(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\n<link href="https://fonts\.googleapis\.com[^>]*>', '<style>' + ''.join(
    "@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:block;src:url(%s) format('woff2')}" % f for f in (
        ('Anton', 400, 'fonts/anton-latin-400-normal.woff2'), ('Barlow Condensed', 500, 'fonts/barlow-condensed-latin-500-normal.woff2'),
        ('Barlow Condensed', 600, '../fonts/barlow-condensed-latin-600-normal.woff2'), ('Barlow Condensed', 700, '../fonts/barlow-condensed-latin-700-normal.woff2'))) + '</style>')
rep("cardList() {", open(os.path.join(HERE, 'shot.js')).read() + "cardList() {")

assert not re.search(r'Zed|HORNBY|Hornby|BISHOP|Bishop', s[:s.index('<script type="text/x-dc"')]), re.findall(r'.{30}(?:Zed|HORNBY|Hornby|BISHOP|Bishop).{30}', s[:s.index('<script type="text/x-dc"')])[:5]

open(os.path.join(HERE, '..', '..', 'wrapped', 'index.html'), 'w').write(s)
print(len(s))
