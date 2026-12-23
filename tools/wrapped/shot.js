// a picture of the card on screen: story = 1080 x 1920 for a story, otherwise the card alone. Drawn here because the page itself cannot be photographed.
async shot(story) {
  const V = this.V(), c = this._front; if (!c) return null;
  try { await Promise.all(['58px Anton', '600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"'].map((f) => document.fonts.load(f))); } catch (e) {}
  const img = (u) => new Promise((ok) => { if (!u) { ok(null); return; } const m = new Image(); if (/^https?:/.test(u) && u.indexOf(location.origin) !== 0) m.crossOrigin = 'anonymous'; const t = setTimeout(() => ok(null), 4000); m.onload = () => { clearTimeout(t); ok(m); }; m.onerror = () => { clearTimeout(t); ok(null); }; m.src = u; });
  const [art, logo, mark] = await Promise.all([img(V.art), img(V.logo), img('img/logo.png')]);
  const k = story ? 3.2 : 3, W = story ? 1080 : 262 * k, H = story ? 1920 : 384 * k, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); if (!g) return null;
  const grad = (css, x, y, w, h) => { // reads a CSS linear-gradient(angle, colour stop%, ...)
    const m = /linear-gradient\((-?[\d.]+)deg,\s*(.*)\)$/.exec(css || ''); if (!m) return '#E6C25A';
    const a = (+m[1] - 90) * Math.PI / 180, L = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), cx = x + w / 2, cy = y + h / 2, q = g.createLinearGradient(cx - Math.cos(a) * L / 2, cy - Math.sin(a) * L / 2, cx + Math.cos(a) * L / 2, cy + Math.sin(a) * L / 2);
    const P = m[2].split(/,(?![^(]*\))/).map((t) => t.trim()).map((t) => { const z = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(t); return [z[1], z[2] == null ? null : z[2] / 100]; });
    P.forEach((p, i) => { if (p[1] == null) p[1] = i / (P.length - 1); q.addColorStop(Math.min(1, Math.max(0, p[1])), p[0]); }); return q; };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const T = (t, x, y, f, col, o) => { o = o || {}; let z = o.size; const fam = f === 'A' ? 'Anton' : '"Barlow Condensed"', set = () => { g.font = (f === 'A' ? '' : (o.w || 700) + ' ') + z + 'px ' + fam; try { g.letterSpacing = (o.ls || 0) * z + 'px'; } catch (e) {} }; set();
    while (o.max && z > 5 && g.measureText(t).width > o.max) { z -= 0.5; set(); } g.textAlign = o.al || 'left'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, x, y); try { g.letterSpacing = '0px'; } catch (e) {} };
  const contain = (m, x, y, w, h, py) => { const s = Math.min(w / m.naturalWidth, h / m.naturalHeight), a = m.naturalWidth * s, b = m.naturalHeight * s; g.drawImage(m, x + (w - a) / 2, y + (h - b) * (py == null ? 0.5 : py), a, b); };
  if (story) {
    g.fillStyle = '#050507'; g.fillRect(0, 0, W, H);
    [[W / 2, H * 0.42, 900, 'rgba(230,194,90,0.34)'], [W / 2, H, 900, 'rgba(43,107,255,0.24)']].forEach((q) => { const z = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]); z.addColorStop(0, q[3]); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.fillRect(0, 0, W, H); });
    if (mark) g.drawImage(mark, W / 2 - 60, 90, 120, 120);
    T('2026 WRAPPED', W / 2, 262, 'A', '#F3DE9A', { size: 58, al: 'center', ls: 0.12 });
    T(V.full, W / 2, 1690, 'A', '#FFFFFF', { size: 84, al: 'center', max: 940 });
    T('varsityfantasy.com', W / 2, 1782, 'B', '#E9D49A', { size: 40, al: 'center', ls: 0.12 });
  }
  g.save(); if (story) g.translate((W - 262 * k) / 2, 350); g.scale(k, k);
  if (story) { g.shadowColor = 'rgba(230,194,90,0.5)'; g.shadowBlur = 60; }
  rr(0, 0, 262, 384, 14); g.fillStyle = grad(c.frame, 0, 0, 262, 384); g.fill(); g.shadowBlur = 0; g.shadowColor = 'transparent';
  rr(4, 4, 254, 376, 10); g.save(); g.clip(); g.translate(4, 4);
  const bg = g.createRadialGradient(140, 143, 0, 140, 143, 250); bg.addColorStop(0, '#3A0610'); bg.addColorStop(0.55, '#1E0208'); bg.addColorStop(1, '#0E0104'); g.fillStyle = bg; g.fillRect(0, 0, 254, 376);
  g.save(); g.globalAlpha = 0.16; g.fillStyle = '#FFE296'; for (let i = 0; i < 18; i++) { const a = i * 20 * Math.PI / 180; g.beginPath(); g.moveTo(140, 143); g.lineTo(140 + 420 * Math.cos(a), 143 + 420 * Math.sin(a)); g.lineTo(140 + 420 * Math.cos(a + 0.087), 143 + 420 * Math.sin(a + 0.087)); g.fill(); } g.restore();
  if (logo) { g.save(); g.globalAlpha = 0.6; contain(logo, 92, 66, 230, 230); g.restore(); }
  if (art) {
    const o = document.createElement('canvas'); o.width = 189 * k; o.height = 250 * k; const q = o.getContext('2d'), w = o.width, h = o.height;
    if (V.artOwn) { const s = Math.max(w / art.naturalWidth, h / art.naturalHeight), a = art.naturalWidth * s, b = art.naturalHeight * s; q.drawImage(art, (w - a) / 2, (h - b) * 0.4, a, b); q.globalCompositeOperation = 'destination-in';
      [[0, h, [[0, 0], [0.12, 1], [0.7, 1], [0.99, 0]]], [w, 0, [[0, 0], [0.14, 1], [0.86, 1], [1, 0]]]].forEach((m) => { const z = q.createLinearGradient(0, 0, m[0], m[1]); m[2].forEach((p) => z.addColorStop(p[0], 'rgba(0,0,0,' + p[1] + ')')); q.fillStyle = z; q.fillRect(0, 0, w, h); }); }
    else { const s = Math.min(w / art.naturalWidth, h / art.naturalHeight), a = art.naturalWidth * s, b = art.naturalHeight * s; q.drawImage(art, (w - a) / 2, (h - b) * (this.P().photo ? 1 : 0.02), a, b); }
    g.drawImage(o, 44, 56, 189, 250);
  }
  g.fillStyle = grad(c.frame, 0, 0, 254, 22); g.fillRect(0, 0, 254, 22); T(c.kind === 'season' ? '2026 WRAPPED' + (V.cards.filter((x) => x.kind === 'season').length > 1 ? (c.isDef ? ' · DEFENSE' : ' · OFFENSE') : '') : c.banner, 127, 11.5, 'B', c.ink, { size: 9.5, al: 'center', ls: 0.2 });
  g.fillStyle = 'rgba(42,3,9,0.82)'; g.fillRect(0, 22, 40, 354); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(40, 22, 1, 354);
  if (mark) g.drawImage(mark, 7, 30, 26, 26);
  g.save(); g.translate(22, 366); g.rotate(-Math.PI / 2); let ls = 38; g.font = ls + 'px Anton'; while (ls > 12 && g.measureText(V.last).width > 290) { ls -= 1; g.font = ls + 'px Anton'; } g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 1.1; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.strokeText(V.last, 0, 0); g.restore();
  let z = g.createLinearGradient(0, 226, 0, 376); z.addColorStop(0, 'rgba(20,2,6,0)'); z.addColorStop(0.46, 'rgba(20,2,6,0.92)'); z.addColorStop(1, 'rgba(20,2,6,0.92)'); g.fillStyle = z; g.fillRect(41, 226, 213, 150);
  T(c.big, 48, 56, 'A', grad(c.numGrad, 48, 28, 70, 56), { size: 58, max: 96 }); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 10; T(c.pos, 48, 95, 'A', '#FFFFFF', { size: 17 }); g.font = '17px Anton'; const pw = g.measureText(c.pos).width; if (c.grade) T(c.grade, 53 + pw, 97, 'B', 'rgba(255,255,255,0.75)', { size: 10, ls: 0.2 }); g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)';
  if (logo) contain(logo, 205, 30, 40, 40);
  g.fillStyle = grad(c.ribbon, 40, 206, 214, 40); g.fillRect(41, 206, 213, 40); T(c.title, 147, 221, 'A', c.ribbonInk, { size: 21, al: 'center', max: 200, ls: 0.06 }); T(c.sub, 147, 238, 'B', c.ribbonInk, { size: 9, al: 'center', max: 204, ls: 0.16 });
  const wk = [c.week, c.weekNote].filter(Boolean).join('  |  '); if (wk) { rr(52, 180, 190, 21, 10); g.fillStyle = 'rgba(8,6,10,0.82)'; g.fill(); g.strokeStyle = c.weekLine; g.lineWidth = 1; g.stroke(); T(wk, 147, 191, 'B', '#FFFFFF', { size: 9.5, al: 'center', max: 178, ls: 0.08 }); }
  T(V.full, 50, 269, 'A', '#FFFFFF', { size: 23, max: 194, ls: 0.03 }); T(c.line, 50, 286, 'B', '#E9D49A', { size: 9, max: 194, ls: 0.2 });
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(50, 296, 194, 1);
  c.stats.forEach((t, i) => { const w = 194 / c.stats.length, x = 50 + w * (i + 0.5); T(t.v, x, 312, 'A', '#FFFFFF', { size: 18, al: 'center' }); T(t.l, x, 327, 'B', '#E9D49A', { size: 7.5, al: 'center', ls: 0.14 }); if (i) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(50 + w * i, 302, 1, 28); } });
  T(c.why, 147, 346, 'B', '#E9D49A', { size: 8.5, al: 'center', max: 194, ls: 0.06 });
  g.restore(); g.restore();
  return await new Promise((ok) => { try { cv.toBlob((b) => ok(b), 'image/png'); } catch (e) { ok(null); } });
}
withShot(story, fn) {
  const c = this._front, id = (c ? c.id : '') + (story ? 's' : 'c'); this._shots = this._shots || {};
  if (!this._shots[id]) this._shots[id] = this.shot(story).catch(() => null);
  this._shots[id].then(fn);
}
saveCard() {
  if ((this.state || {}).saving) return; this.setState({ saving: true });
  const name = 'varsity-wrapped-' + String(this.V().full || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png';
  this.withShot(false, (b) => {
    this.setState({ saving: false });
    if (this._app) { this.post({ wr: 'save', blob: b, name: name }); return; }
    if (b) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); }
  });
}
