  /* what each slide shows, from the player's story (js/23d-wrapped-story.js). Only the slide on screen is filled in */
  const fit = (t, w, max, k) => 'font-size: ' + wrFit(t, w, max, k) + 'px;';
  const cnt = (v) => { const s = String(v), m = /^(\D*)(\d[\d,]*)(\D*)$/.exec(s); return m ? m[1] + wrFmt(Math.round(+m[2].replace(/,/g, '') * e)) + m[3] : s; };
  const mq = (w) => Array(16).fill(w).join(' • ') + ' • ', gone = 'display: none;', at = (a, b, i) => (a + b * i).toFixed(2);
  if (now === 1) {
    const Q = S.quiz, qa = st.qa, wd = Math.max.apply(null, Q.o.map((v) => wrFmt(v).length));
    out.mq1 = mq([Q.w, Q.w, Q.w].join(' ')); out.qQ = Q.q;
    out.qO = Q.o.map((v, i) => ({ id: i, v: wrFmt(v), d: at(0.71, 0.14, i), fs: wd > 3 ? 32 : 44,
      style: qa == null ? '' : v === Q.a ? 'background: #F3DE9A; color: #0A1A44; border-color: #F3DE9A; transform: scale(1.12); transition: transform 0.25s;' : v === qa ? 'background: rgba(255,60,90,0.25); border-color: #FF5A78; opacity: 0.6;' : 'opacity: 0.3;',
      pick: () => {
        if ((this.state || {}).qa != null) return;
        this._qaAt = this._stime; this.setState({ qa: v }); this.sfx(v === Q.a ? 'right' : 'wrong');
        try { if (navigator.vibrate) navigator.vibrate(v === Q.a ? [30, 40, 60] : 120); } catch (x) {}
      } }));
    out.qMsg = qa == null ? '' : qa === Q.a ? Q.ok : Q.no;
    out.qMsgStyle = 'opacity: ' + (qa == null ? 0 : 1) + '; transition: opacity 0.3s; font-size: ' + (Math.max(Q.ok.length, Q.no.length) > 56 ? 24 : 30) + 'px;';
  }
  if (now === 2) { const R = S.rank; out.rkHead = R.head; { const n = R.head.length; out.rkHeadStyle = n > 33 ? 'max-width: 365px; text-align: center; line-height: 1.35; font-size: ' + (n > 46 ? 11 : 12) + 'px; padding-left: 0; letter-spacing: ' + (n > 40 ? 0.1 : 0.16) + 'em;' : ''; } out.rkBig = R.big; out.rkBigStyle = fit(R.big, 353, 210, 0.52); out.rkLine = R.line; out.rkTxt = R.txt; out.rkPill = R.pill; out.rkPillStyle = R.pill ? '' : gone; }
  if (now === 3) {
    const N = S.season, r = N.rest;
    out.snHead = ['YOUR SEASON IN NUMBERS', N.head].filter(Boolean).join(' · '); out.sn0 = cnt(wrFmt(N.v)); out.sn0Style = fit(wrFmt(N.v), 353, 150, 0.52); out.sn0l = N.l;
    out.snRest = r.map((t, i) => ({ id: i, v: cnt(wrFmt(t.v)), l: t.l, d: at(0.85, 0.14, i), fs: wrFit(wrFmt(t.v), 330 / r.length, 52, 0.52) }));
    out.snCols = 'grid-template-columns: repeat(' + Math.max(1, r.length) + ', minmax(0, 1fr));' + (r.length ? '' : gone); out.snTxt = N.txt || '';
    out.mq3 = mq([N.v].concat(r.map((t) => t.v)).map(wrFmt).join(' '));
  }
  if (now === 4) {
    const Y = S.type, w = Y.n[0].length > Y.n[1].length ? Y.n[0] : Y.n[1];
    out.mq4 = mq(Y.n.join(' ')); out.tyA = Y.n[0]; out.tyB = Y.n[1]; out.tyStyle = fit(w, 353, 100, 0.47); out.tyTxt = Y.txt; out.tyLh = Y.lh; out.tyLhStyle = Y.lh ? '' : gone;
    out.tyLead = Y.lead.map((t, i) => ({ id: i, l: t.l, d: at(0.99, 0.14, i) }));
  }
  if (now === 5) {
    const M = S.moments, n = M.rows.length, h = Math.min(31, Math.floor(446 / n));
    out.moA = M.h[0]; out.moB = M.h[1] || ''; out.moAStyle = fit(M.h[0], 361, 46, 0.47); out.moBStyle = M.h[1] ? fit(M.h[1], 361, 46, 0.47) : gone;
    out.moRows = M.rows.map((r, i) => ({ id: i, d: r.d, o: r.o, r: r.r, rs: r.r === 'W' ? 'color: #F3DE9A;' : 'color: #6F6758;', os: r.o.length > 20 ? 'font-size: 12px;' : '', st: 'height: ' + h + 'px; animation-delay: ' + at(0.4, Math.min(0.16, 1.6 / n), i) + 's;',
      c: r.c.slice(0, 6).map((c, j) => ({ id: j, t: c.t, s: 'animation-delay: ' + at(0.55 + Math.min(0.16, 1.6 / n) * i, 0.06, j) + 's; ' + (c.w ? 'min-width: 30px; padding: 0 7px;' : 'width: 30px;') + (c.k === 'g' ? ' background: linear-gradient(120deg, #8A6414 0%, #E6C25A 22%, #FFF3C4 40%, #C9A227 58%, #F2D57E 80%, #B8860B 100%); color: #1A1406;' : ' background: #2B6BFF; color: #FFFFFF;') })) }));
  }
  if (now === 6) {
    const B = S.best, n = B.rest.length;
    out.mq6 = mq([B.big.replace(/^[WLT] /, ''), B.big.replace(/^[WLT] /, '')].join(' ')); out.bgHead = B.head; out.bgHeadStyle = B.head.length > 30 ? 'font-size: 12px; letter-spacing: 0.2em;' : ''; out.bgBig = B.big; out.bgBigStyle = fit(B.big, 353, 92, 0.5); out.bgTxt = B.txt;
    out.bgRest = B.rest.map((t, i) => ({ id: i, v: t.v, l: t.l, d: at(0.99, 0.14, i), fs: wrFit(t.v, 330 / n, 50, 0.52) }));
    out.bgCols = 'grid-template-columns: repeat(' + Math.max(1, n) + ', minmax(0, 1fr));';
  }
  if (now === 7) {
    const G = S.bars, n = G.b.length, gap = n > 12 ? 3 : 6, wd = Math.max.apply(null, G.b.map((b) => wrFmt(b.v).length)), fs = Math.min(13, Math.floor((353 / n - 1) / (wd * 0.5)));
    out.brH = G.h; out.brGap = 'gap: ' + gap + 'px;'; out.brDot = G.dot; out.brDotStyle = G.dot ? '' : gone; out.brTxt = G.txt;
    out.bars = G.b.map((b, i) => ({ id: i, o: b.o, v: wrFmt(b.v), os: n > 12 ? 'font-size: 8.5px;' : '', labStyle: 'font-size: ' + fs + 'px; ' + (b.m ? 'color: #F3DE9A;' : 'opacity: 0.75;'),
      barStyle: 'height: ' + Math.max(4, Math.round(Math.max(0, b.v) / G.mx * 220)) + 'px; background: ' + (b.p ? 'linear-gradient(180deg, #8DB0FF, #2B6BFF)' : 'linear-gradient(180deg, #FFF0B8, #C9A227)') + '; animation-delay: ' + at(0.5, 0.07, i) + 's;' }));
  }
  if (now === 8) {
    const L = S.link, la = (t) => wrView({ name: t }).last;
    out.mq8 = mq(la(L.a) + ' TO ' + la(L.b)); out.lkA = L.a; out.lkB = L.b; out.lkStyle = 'white-space: nowrap; ' + fit(L.a.length > L.b.length ? L.a : L.b, 353, 54, 0.48); out.lkTxt = L.txt;
    out.lkV = L.v.map((t, i) => ({ id: i, v: cnt(t.v), l: t.l, d: at(0.85, 0.14, i) }));
  }
  if (now === 9) {
    const M = S.team, n = M.wl.length, w = Math.min(24, Math.floor(353 / Math.max(1, n)) - (n > 13 ? 3 : 5));
    out.tmH = M.h; out.tmRec = M.rec; out.tmRecStyle = M.rec ? '' : gone; out.tmSub = M.sub; out.tmGap = 'gap: ' + (n > 13 ? 3 : 5) + 'px;'; out.tmPc = M.pc; out.tmPcStyle = M.pc ? '' : gone; out.tmTxt = M.txt;
    out.wl = M.wl.map((r, i) => ({ id: i, r: r, style: 'width: ' + w + 'px; animation-delay: ' + at(0.5, 0.06, i) + 's; ' + (r === 'W' ? 'background: #F3DE9A; color: #2A0309;' : 'background: rgba(0,0,0,0.3); color: rgba(255,255,255,0.45); border: 1px solid rgba(255,255,255,0.2); box-sizing: border-box;') }));
  }
  if (now >= 10 && now <= 12) {
    const C = now === 10 ? S.mate : now === 11 ? S.twinIn : S.twinOut, wd = Math.max.apply(null, C.rows.map((r) => Math.max(r.a.length, r.b.length))), cw = Math.max(46, Math.round(wd * 13.5)), pc = (v, m) => Math.max(v > 0 ? 3 : 0, Math.round(Math.max(0, v) / Math.max(m, 0.1) * 100));
    out.cpH = C.h; out.cpA = C.a; out.cpB = C.b; out.cpSub = C.sub; out.cpTxt = C.txt; out.cpNameStyle = 'white-space: nowrap; ' + fit(C.a + ' VS ' + C.b, 353, 26, 0.54);
    out.cpSubStyle = C.sub.length > 32 ? 'font-size: 11px; letter-spacing: 0.16em;' : '';
    out.cpRows = C.rows.map((r, i) => { const m = Math.max(r.x, r.y); return { id: i, l: r.l, a: r.a, b: r.b, st: 'grid-template-columns: ' + cw + 'px minmax(0, 1fr) ' + cw + 'px; animation-delay: ' + at(0.5, 0.12, i) + 's;', sa: 'width: ' + pc(r.x, m) + '%; animation-delay: ' + at(0.6, 0.12, i) + 's;', sb: 'width: ' + pc(r.y, m) + '%; animation-delay: ' + at(0.6, 0.12, i) + 's;' }; });
  }
