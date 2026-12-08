'use strict';
/* Varsity black hole map: an Obsidian view that draws the vault as star clusters around a black hole.
   Every note is a star (bigger = more links), lines are links, each top folder is a cluster.
   Shooting stars = LIVE activity only: when a note in the vault or a file in the Varsity repo (~/varsity) changes, a star
   flies from the note that did the work (the owning agent) to the note that changed. Nothing is replayed or invented.
   Source: tools/obsidian/black-hole/ in the Varsity repo; installed by tools/obsidian/install_black_hole.py. */
const obs = require('obsidian');
const VIEW = 'varsity-black-hole';
const TAU = Math.PI * 2;

function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ago = ms => { const m = Math.round(ms / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

// cluster tints (soft, mostly white stars like a real galaxy)
// owner (Dec 8): bright, crisp, near-white stars spread out like a real sky; each cluster keeps only a faint hint of its colour
const TINT = { Agents: [150, 190, 255], Memory: [120, 235, 220], Code: [255, 190, 120], Docs: [255, 150, 150], Skills: [170, 240, 160], Teams: [210, 170, 255] };
const tintOf = g => (TINT[g] || [220, 220, 230]).map(v => Math.round(v * 0.25 + 222 * 0.75));

function sprite(rgb, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, `rgba(${rgb},1)`); g.addColorStop(0.28, `rgba(${rgb},0.24)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}

class BlackHoleMap {
  constructor(host, opts) {
    this.host = host; this.opts = opts || {}; this.uses = this.opts.uses || {};   // path (or file: name) -> times used, kept by the plugin
    this.canvas = document.createElement('canvas'); this.canvas.className = 'vbh-canvas'; host.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    const bar = this.bar = document.createElement('div'); bar.className = 'vbh-bar'; host.appendChild(bar);
    this.btnHome = this.button('⌂ Home', () => this.home()); this.btnBack = this.button('← All groups', () => this.home()); this.btnBack.style.display = 'none';
    this.hud = document.createElement('div'); this.hud.className = 'vbh-hud'; host.appendChild(this.hud);
    this.tip = document.createElement('div'); this.tip.className = 'vbh-tip'; host.appendChild(this.tip);
    this.pill = document.createElement('button'); this.pill.className = 'vbh-pill'; this.pill.textContent = 'Varsity'; this.pill.onclick = () => this.home(); host.appendChild(this.pill);
    this.cam = { yaw: 0.6, pitch: 0.13, dist: 1450, tx: 0, ty: 0, tz: 0 };
    this.goal = { yaw: 0.6, pitch: 0.13, dist: 1450, tx: 0, ty: 0, tz: 0 };
    this.t = 0; this.last = 0; this.lastInput = -1e9; this.stars = []; this.groups = []; this.links = []; this.web = [];
    this.shots = []; this.flashes = []; this.focus = null; this.hover = null;
    this.makeDust(); this.makeComets(); this.bindInput();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize();
    this.frame = this.frame.bind(this); this.raf = requestAnimationFrame(this.frame);
  }
  button(label, fn) { const b = document.createElement('button'); b.className = 'vbh-btn'; b.textContent = label; b.onclick = fn; this.bar.appendChild(b); return b; }
  destroy() { cancelAnimationFrame(this.raf); this.dead = true; this.ro.disconnect(); }

  // ---------- data
  setData(data) {
    const old = new Map(this.stars.map(s => [s.path, s]));
    const names = data.groups.map(g => g.name);
    const n = names.length; this.groups = []; this.stars = []; const byPath = new Map();
    data.groups.forEach((g, gi) => {
      const r0 = rng(hashStr(g.name)); const root = g.name === 'Start';
      const a = (gi / Math.max(1, n - (names.includes('Start') ? 1 : 0))) * TAU + 0.4;
      const R = root ? 220 : 540 + r0() * 80;
      const c = { x: Math.cos(a) * R, y: gauss(r0) * 30, z: Math.sin(a) * R };
      const sig = 85 + Math.sqrt(g.notes.length) * 19;   // owner: stars less packed together
      const grp = { name: g.name, c, sig, count: g.notes.length, tint: tintOf(g.name), spr: sprite(tintOf(g.name).join(','), 48) };
      this.groups.push(grp);
      g.notes.forEach(nt => {
        const r = rng(hashStr(nt.path));
        const s = { path: nt.path, name: nt.name, group: grp, mtime: nt.mtime, deg: nt.deg,
          x: c.x + gauss(r) * sig, y: c.y + gauss(r) * sig * 0.45, z: c.z + gauss(r) * sig,
          size: 1.1 + Math.min(2.8, Math.sqrt(nt.deg) * 0.55) + Math.min(1.6, Math.log2(1 + (this.uses[nt.path] || 0)) * 0.3), tw: r() * TAU, boost: old.has(nt.path) ? old.get(nt.path).boost : 0 };
        this.stars.push(s); byPath.set(nt.path, s);
      });
    });
    this.byPath = byPath;
    this.links = data.links.map(([a, b]) => [byPath.get(a), byPath.get(b)]).filter(l => l[0] && l[1] && l[0] !== l[1]);
    // faint constellation web: each star to its 2 nearest neighbours in its cluster
    this.web = [];
    for (const g of this.groups) {
      const ss = this.stars.filter(s => s.group === g);
      for (const s of ss) {
        const near = ss.filter(o => o !== s).map(o => [o, (o.x - s.x) ** 2 + (o.y - s.y) ** 2 + (o.z - s.z) ** 2]).sort((p, q) => p[1] - q[1]).slice(0, 2);
        for (const [o] of near) this.web.push([s, o]);
      }
    }
    this.updateHud();
  }
  updateHud() {
    const n = this.seen || 0, last = this.lastAct, w = this.working || [];
    this.hud.innerHTML = `<span class="vbh-live">● Live</span>` + (this.watching ? ` <span>· vault + ~/varsity${this.agentsOn ? ' + agents' : ''}${this.gitOn ? ' + GitHub' : ''}</span>` : ` <span>· vault</span>`) +
      `<br><b>${n}</b> event${n === 1 ? "" : "s"} since you opened the map` + (last ? `<br><span>last: ${esc(last.name)} · ${ago(Date.now() - last.at)}</span>` : '<br><span>no activity yet</span>') +
      (Object.keys(this.uses).length ? `<div class="vbh-top"><b>Most used</b>` + this.topUsed(5).map(([nm, c]) => `<div>${esc(nm)}<span>${c}</span></div>`).join('') + `</div>` : '') +
      (w.length ? `<div class="vbh-work"><b>Working now</b>` + w.map(a => `<div>● ${esc(a.name)}<span>${a.task ? ' · ' + esc(a.task) : ''}</span></div>`).join('') + `</div>` : '');
  }
  setWorking(list) { this.working = list; this.active = new Set(list.map(a => this.byPath && this.byPath.get(a.note)).filter(Boolean)); this.updateHud(); }
  // a real change: star flies from the note that did the work (src, optional) to the note that changed
  // srcPath 'hole' = the main Claude session (the black hole itself); dim = a read or search (faint star, no label)
  activity(path, srcPath, verb, dim) {
    const s = this.byPath && this.byPath.get(path); if (!s) return false;
    const src = srcPath === 'hole' ? HOLE : srcPath ? this.byPath.get(srcPath) : this.sourceFor(s);
    s.mtime = Date.now(); this.count(s.name, verb); this.use(s); if (src && src !== HOLE && src !== s) this.use(src);
    this.shoot(s, src && src !== s ? src : null, dim); return true;
  }
  // a change to a repo file with no note of its own (games.js, tools/*.py, index.html...): a star falls into the black hole
  intoHole(name, verb, srcPath) {
    this.count(name, verb || 'changed');
    const src = srcPath && srcPath !== 'hole' && this.byPath ? this.byPath.get(srcPath) : null;
    this.use({ path: 'file:' + name, name }); if (src) this.use(src);
    this.shoot({ x: 0, y: 0, z: 0, name, group: null, boost: 0 }, src);
  }
  use(s) {   // one more use of a note, agent or repo file; saved by the plugin, grows the star a little
    const n = this.uses[s.path] = (this.uses[s.path] || 0) + 1;
    if (s.group) s.size = 1.1 + Math.min(2.8, Math.sqrt(s.deg || 0) * 0.55) + Math.min(1.6, Math.log2(1 + n) * 0.3);
    if (this.opts.save) this.opts.save();
  }
  topUsed(k) { return Object.entries(this.uses).sort((a, b) => b[1] - a[1]).slice(0, k).map(([p, n]) => [(this.byPath && this.byPath.get(p) || {}).name || p.replace(/^file:/, '').replace(/\.md$/, '').split('/').pop(), n]); }
  count(name, verb) { this.seen = (this.seen || 0) + 1; this.lastAct = { name: (verb ? verb + ' ' : '') + name, at: Date.now() }; this.updateHud(); }
  sourceFor(s) {   // nearest linked agent (1-2 links away), else any linked note
    const nb = new Map(); for (const [a, b] of this.links) { (nb.get(a) || nb.set(a, []).get(a)).push(b); (nb.get(b) || nb.set(b, []).get(b)).push(a); }
    const one = nb.get(s) || [];
    const ag = one.filter(o => o.group.name === 'Agents'); if (ag.length) return ag[0];
    for (const o of one) { const two = (nb.get(o) || []).filter(q => q.group.name === 'Agents'); if (two.length) return two[hashStr(s.path) % two.length]; }
    return one[0] || null;
  }
  shoot(s, src, dim) {
    const r = Math.random;
    if (src) { this.shots.push({ s, src, dim, t0: this.t, dur: 6.5, fx: src.x, fy: src.y, fz: src.z }); return; }
    const dx = s.x + (r() - 0.5) * 400, dz = s.z + (r() - 0.5) * 400, L = Math.hypot(dx, dz) || 1, d = 600 + r() * 400;
    this.shots.push({ s, dim, t0: this.t, dur: 5.5, fx: s.x + dx / L * d, fy: s.y - 250 - r() * 250, fz: s.z + dz / L * d });
  }

  // ---------- scenery
  // owner (Dec 8): a Milky Way fixed in one part of space (3D): directions on a far-away sphere, turned only by the camera angle
  makeSky() {
    const r = rng(11), n = norm3(0.32, 0.78, -0.54), e1 = norm3(...cross3(n, [0, 0, 1])), e2 = cross3(n, e1), sky = this.sky = { glow: [], dark: [], st: [], far: [] };
    const dir = (u, o) => norm3(...[0, 1, 2].map(i => Math.cos(u) * e1[i] + Math.sin(u) * e2[i] + o * n[i]));
    const wid = u => { const d = Math.atan2(Math.sin(u), Math.cos(u)); return 0.07 + 0.11 * Math.exp(-d * d / 0.35); };   // fatter bulge round the galactic centre (u=0)
    const lum = u => { const d = Math.atan2(Math.sin(u), Math.cos(u)); return 0.45 + 0.9 * Math.exp(-d * d / 0.5); };
    for (let i = 0; i < 1100; i++) { const u = r() * TAU, w = wid(u); sky.glow.push({ d: dir(u, gauss(r) * w * 0.55), s: w * (0.5 + r() * 0.8), a: 0.03 * lum(u) * (0.5 + r()), warm: r() < 0.5 }); }
    for (let i = 0; i < 260; i++) { const u = r() * TAU, w = wid(u); sky.dark.push({ d: dir(u, gauss(r) * w * 0.12 + w * 0.08), s: w * (0.15 + r() * 0.3), a: 0.12 + r() * 0.12 }); }   // the dark dust rift down the band
    for (let i = 0; i < 9000; i++) { const u = r() * TAU, w = wid(u); sky.st.push({ d: dir(u, gauss(r) * w * 0.5), a: (0.08 + r() * 0.35) * Math.min(1, lum(u)), z: r() < 0.03 ? 1.3 : 0.6 }); }
    for (let i = 0; i < 1400; i++) { const u = r() * 2 - 1, t = r() * TAU, q = Math.sqrt(1 - u * u); sky.far.push({ d: [q * Math.cos(t), u, q * Math.sin(t)], a: 0.12 + r() * 0.5, z: r() < 0.05 ? 1.4 : 0.7 }); }
    const g = this.puff = document.createElement('canvas'); g.width = g.height = 64; const gx = g.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  }
  skyProj(d) {   // a direction at infinite distance: only the camera's turn matters, not where it is
    const c = this.cam, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const x1 = d[0] * cy - d[2] * sy, z1 = d[0] * sy + d[2] * cy, y2 = d[1] * cp - z1 * sp, z2 = d[1] * sp + z1 * cp;
    if (z2 < 0.05) return null; const k = this.F / z2; return [this.W / 2 + x1 * k, this.H / 2 + y2 * k, k];
  }
  drawSky(X) {
    if (!this.sky) this.makeSky();
    const c = this.cam, key = c.yaw.toFixed(3) + ',' + c.pitch.toFixed(3) + ',' + this.W + 'x' + this.H;
    if (key !== this.skyKey) {
      this.skyKey = key; const W = this.W, H = this.H, cv = this.skyCv || (this.skyCv = document.createElement('canvas'));
      if (cv.width !== Math.round(W * this.dpr) || cv.height !== Math.round(H * this.dpr)) { cv.width = Math.round(W * this.dpr); cv.height = Math.round(H * this.dpr); }
      const x = cv.getContext('2d'); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, W, H);
      const on = p => p && p[0] > -300 && p[0] < W + 300 && p[1] > -300 && p[1] < H + 300;
      x.globalCompositeOperation = 'lighter';
      for (const f of this.sky.far) { const p = this.skyProj(f.d); if (on(p)) { x.fillStyle = `rgba(255,255,255,${f.a})`; x.fillRect(p[0], p[1], f.z, f.z); } }
      for (const g of this.sky.glow) { const p = this.skyProj(g.d); if (!on(p)) continue; const r = g.s * p[2]; x.globalAlpha = g.a; x.filter = 'none';
        x.drawImage(this.puff, p[0] - r, p[1] - r, r * 2, r * 2); }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      for (const g of this.sky.dark) { const p = this.skyProj(g.d); if (!on(p)) continue; const r = g.s * p[2], gr = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
        gr.addColorStop(0, `rgba(0,0,0,${g.a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); }
      x.globalCompositeOperation = 'lighter';
      for (const t of this.sky.st) { const p = this.skyProj(t.d); if (on(p)) { x.fillStyle = `rgba(255,248,236,${t.a})`; x.fillRect(p[0], p[1], t.z, t.z); } }
      x.globalCompositeOperation = 'source-over';
    }
    X.drawImage(this.skyCv, 0, 0, this.W, this.H);
  }
  makeDust() {
    const N = 5200, r = rng(7); this.dust = [];   // owner: a dense field of tiny stars like the reference
    for (let i = 0; i < N; i++) {
      const rad = 85 + Math.pow(r(), 1.6) * 1000;
      this.dust.push({ r: rad, a: r() * TAU, y: gauss(r) * (6 + rad * 0.05), w: 0.9 / Math.sqrt(rad / 40), s: 0.5 + r() * 1.1, al: 0.16 + r() * 0.55 * (rad < 260 ? 1.4 : 1), warm: rad < 260 ? 1 : 0 });
    }
  }
  makeComets() {
    const r = rng(42); this.comets = [];
    for (let i = 0; i < 12; i++) {
      const tilt = (r() - 0.5) * 1.3, rot = r() * TAU;
      // orthonormal basis of a tilted circle
      const u = { x: Math.cos(rot), y: 0, z: Math.sin(rot) };
      const v = { x: -Math.sin(rot) * Math.cos(tilt), y: Math.sin(tilt), z: Math.cos(rot) * Math.cos(tilt) };
      this.comets.push({ R: 720 + r() * 420, u, v, ph: r() * TAU, sp: (0.004 + r() * 0.006) * (r() < 0.5 ? 1 : -1), len: 0.6 + r() * 0.9 });   // faint, slow orbit lines (decoration, NOT activity)
    }
  }
  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); this.W = w; this.H = h; this.dpr = dpr;
    this.canvas.width = w * dpr; this.canvas.height = h * dpr; this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.F = Math.min(w, h) * 1.1;
    // nebula + far stars, drawn once per size
    const n = this.neb = document.createElement('canvas'); n.width = w * dpr; n.height = h * dpr; const x = n.getContext('2d'); x.scale(dpr, dpr);
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h); const r = rng(3);
    for (let i = 0; i < 18; i++) {
      const cx = r() * w, cy = r() * h, rad = (0.15 + r() * 0.4) * Math.max(w, h), al = 0.012 + r() * 0.03;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(150,150,165,${al})`); g.addColorStop(1, 'rgba(150,150,165,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    // smoky grey clouds around the middle (owner's reference)
    for (let i = 0; i < 26; i++) {
      const cx = w / 2 + gauss(r) * w * 0.22, cy = h / 2 + gauss(r) * h * 0.2, rad = (0.08 + r() * 0.22) * Math.max(w, h), al = 0.007 + r() * 0.018;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(175,175,185,${al})`); g.addColorStop(1, 'rgba(175,175,185,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    this.skyKey = '';   // the 3D sky (Milky Way + far stars) is redrawn when the view turns: see drawSky
    const vg = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)');
    x.fillStyle = vg; x.fillRect(0, 0, w, h);
  }

  // ---------- camera
  proj(x, y, z) {
    const c = this.cam; const dx = x - c.tx, dy = y - c.ty, dz = z - c.tz;
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const x1 = dx * cy - dz * sy, z1 = dx * sy + dz * cy;
    const y2 = dy * cp - z1 * sp, z2 = dy * sp + z1 * cp + c.dist;
    if (z2 < 30) return null;
    const s = this.F / z2; return [this.W / 2 + x1 * s, this.H / 2 + y2 * s, s, z2];
  }
  home() { Object.assign(this.goal, { tx: 0, ty: 0, tz: 0, dist: 1450, pitch: 0.13 }); this.focus = null; this.btnBack.style.display = 'none'; this.lastInput = this.t; }
  focusGroup(g) { Object.assign(this.goal, { tx: g.c.x, ty: g.c.y, tz: g.c.z, dist: 380 + g.sig * 4, pitch: 0.5 }); this.focus = g; this.btnBack.style.display = ''; this.lastInput = this.t; }

  bindInput() {
    const cv = this.canvas; let down = null;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); this.lastInput = this.t; });
    cv.addEventListener('pointermove', e => {
      const rect = cv.getBoundingClientRect(); this.mx = e.clientX - rect.left; this.my = e.clientY - rect.top;
      if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
      this.goal.yaw += dx * 0.005; this.goal.pitch = clamp(this.goal.pitch + dy * 0.004, -1.45, 1.45);   // all the way round: over the top and underneath this.cam.yaw = this.goal.yaw; this.cam.pitch = this.goal.pitch; this.lastInput = this.t;
    });
    cv.addEventListener('pointerup', e => { const click = down && down.moved < 5; down = null; if (click) this.click(); });
    cv.addEventListener('pointerleave', () => { this.mx = this.my = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.goal.dist = clamp(this.goal.dist * Math.exp(e.deltaY * 0.0012), 250, 3200); this.lastInput = this.t; }, { passive: false });
  }
  click() {
    if (this.mx == null) return;
    for (const g of this.groups) if (g.hit && this.mx > g.hit[0] && this.mx < g.hit[2] && this.my > g.hit[1] && this.my < g.hit[3]) return this.focusGroup(g);
    this.sel = this.hover;   // the clicked star keeps its lines lit until you click empty space
    if (this.hover) { if (this.opts.open) this.opts.open(this.hover.path); }
  }

  // ---------- drawing
  frame(ts) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.frame);
    if (!this.W || document.hidden || !this.host.isConnected) { this.last = ts; return; }
    const dt = clamp((ts - (this.last || ts)) / 1000, 0, 0.05); this.last = ts; this.t += dt;
    const c = this.cam, g = this.goal, k = Math.min(1, dt * 3.2);
    if (this.t - this.lastInput > 3) g.yaw += dt * 0.03;
    for (const key of ['yaw', 'pitch', 'dist', 'tx', 'ty', 'tz']) c[key] += (g[key] - c[key]) * k;
    if (this.lastAct && Math.floor(this.t) !== this.hudSec) { this.hudSec = Math.floor(this.t); if (this.hudSec % 20 === 0) this.updateHud(); }
    this.draw();
  }
  draw() {
    const x = this.ctx, W = this.W, H = this.H, t = this.t;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.globalCompositeOperation = 'source-over'; x.drawImage(this.neb, 0, 0, W, H); this.drawSky(x);
    const o = this.proj(0, 0, 0); const oz = o ? o[3] : 1e9;
    // dust projected once
    const dp = [];
    for (const d of this.dust) { const a = d.a + t * d.w * 0.12; const p = this.proj(Math.cos(a) * d.r, d.y, Math.sin(a) * d.r); if (p) dp.push([p, d]); }
    for (const s of this.stars) s.p = this.proj(s.x, s.y, s.z);
    const sp = this.stars.filter(s => s.p).map(s => [s.p, s]);
    x.globalCompositeOperation = 'lighter';
    this.drawComets(x);
    this.drawDust(x, dp, true, oz);
    this.drawLines(x);
    this.drawStars(x, sp, true, oz);
    if (o) this.drawHole(x, o);
    x.globalCompositeOperation = 'lighter';
    this.drawDust(x, dp, false, oz);
    this.drawStars(x, sp, false, oz);
    this.drawShots(x);
    x.globalCompositeOperation = 'source-over';
    this.drawLabels(x);
    this.pickHover(sp);
    if (o) { this.pill.style.display = ''; this.pill.style.left = o[0] + 'px'; this.pill.style.top = (o[1] + 62 * o[2] * 2.2) + "px"; } else this.pill.style.display = 'none';
  }
  drawComets(x) {
    for (const cm of this.comets) {
      const head = cm.ph + this.t * cm.sp; const pts = [];
      for (let i = 0; i <= 26; i++) {
        const th = head - cm.len * (1 - i / 26) * Math.sign(cm.sp);
        const px = cm.R * (Math.cos(th) * cm.u.x + Math.sin(th) * cm.v.x), py = cm.R * (Math.cos(th) * cm.u.y + Math.sin(th) * cm.v.y), pz = cm.R * (Math.cos(th) * cm.u.z + Math.sin(th) * cm.v.z);
        pts.push(this.proj(px, py, pz));
      }
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i]; if (!a || !b) continue;
        const k = Math.sin(Math.PI * i / pts.length); x.strokeStyle = `rgba(225,230,245,${0.13 * k})`; x.lineWidth = 0.5 + 0.6 * k * b[2];
        x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      }
    }
  }
  drawDust(x, dp, back, oz) {
    for (const [p, d] of dp) {
      if ((p[3] > oz) !== back) continue;
      const near = clamp(1.6 / p[2], 0, 1);   // fade dust that comes very close to the camera
      x.fillStyle = d.warm ? `rgba(235,225,210,${d.al * 0.55 * near})` : `rgba(215,218,228,${d.al * 0.65 * near})`;
      const s = Math.min(1.8, d.s * Math.max(0.6, p[2] * 1.2)); x.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
    }
  }
  drawLines(x) {
    x.lineWidth = 0.5; x.strokeStyle = 'rgba(255,255,255,0.016)'; x.beginPath();   // owner: lines faint while just viewing
    for (const [a, b] of this.web) if (a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
    x.stroke();
    x.strokeStyle = 'rgba(210,220,255,0.012)'; x.beginPath();
    for (const [a, b] of this.links) if (a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
    x.stroke();
    for (const s of new Set([this.hover, this.sel])) if (s) { // hovered or clicked star: its lines light up
      x.strokeStyle = 'rgba(255,220,160,0.6)'; x.lineWidth = 1; x.beginPath();
      for (const [a, b] of this.links) if ((a === s || b === s) && a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
      x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.28)'; x.lineWidth = 0.6; x.beginPath();
      for (const [a, b] of this.web) if ((a === s || b === s) && a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
      x.stroke();
    }
  }
  drawStars(x, sp, back, oz) {
    for (const [p, s] of sp) {
      if ((p[3] > oz) !== back) continue;
      const tw = 0.82 + 0.18 * Math.sin(this.t * 2.2 + s.tw);
      s.boost = Math.max(0, (s.boost || 0) - 0.006);
      const r = (s.size * 4.6 + s.boost * 22) * Math.max(0.45, p[2] * 1.5) * tw * (s === this.hover || s === this.sel ? 1.6 : 1);
      x.globalAlpha = clamp(0.95 + s.boost, 0, 1); x.drawImage(s.group.spr, p[0] - r / 2, p[1] - r / 2, r, r); x.globalAlpha = 1;
    }
  }
  drawHole(x, o) {
    const [ox, oy, so] = o;
    const R = 62 * so; // shadow radius in px
    if (this.gl === undefined) this.gl = GLHole.make();
    if (this.gl) {
      const S = Math.min(R * 13, Math.max(this.W, this.H) * 1.6);
      const pc = this.cam.pitch, cv = this.gl.render(R, S, Math.abs(pc), this.t, this.dpr, this.cam.yaw);   // owner (Dec 8): the hole changes with the view angle; from below it is the same shape mirrored
      x.globalCompositeOperation = 'lighter';
      let g = x.createRadialGradient(ox, oy, R, ox, oy, R * 10); g.addColorStop(0, 'rgba(255,185,115,0.12)'); g.addColorStop(0.35, 'rgba(255,150,80,0.03)'); g.addColorStop(1, 'rgba(255,150,80,0)');
      x.fillStyle = g; x.beginPath(); x.arc(ox, oy, R * 10, 0, TAU); x.fill();
      x.save(); x.translate(ox, oy); if (pc < 0) x.scale(1, -1);
      x.globalCompositeOperation = 'source-over'; x.drawImage(cv, -S / 2, -S / 2, S, S);
      x.globalCompositeOperation = 'lighter'; x.filter = `blur(${Math.max(3, R * 0.22)}px)`; x.globalAlpha = 0.5; x.drawImage(cv, -S / 2, -S / 2, S, S); x.restore();
      return;
    }
    const f = clamp(Math.sin(Math.abs(this.cam.pitch)) * 0.55, 0.07, 0.6);
    x.globalCompositeOperation = 'lighter';
    let g = x.createRadialGradient(ox, oy, R * 0.8, ox, oy, R * 9); g.addColorStop(0, 'rgba(255,190,120,0.22)'); g.addColorStop(0.3, 'rgba(255,160,90,0.07)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    x.fillStyle = g; x.beginPath(); x.arc(ox, oy, R * 9, 0, TAU); x.fill();
    this.disk(x, ox, oy, R, f, true);
    // lensed halo: the far side of the disk bent over and under the shadow
    x.save(); x.shadowColor = 'rgba(255,190,120,0.9)'; x.shadowBlur = R * 0.7;
    x.strokeStyle = 'rgba(255,214,165,0.6)'; x.lineWidth = R * 0.3; x.beginPath(); x.ellipse(ox, oy, R * 1.33, R * 1.24, 0, 0, TAU); x.stroke(); x.restore();
    x.strokeStyle = 'rgba(255,236,205,0.35)'; x.lineWidth = R * 0.1; x.beginPath(); x.ellipse(ox, oy - R * 0.02, R * 1.62, R * 1.5, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000'; x.beginPath(); x.arc(ox, oy, R, 0, TAU); x.fill();
    x.globalCompositeOperation = 'lighter';
    x.save(); x.shadowColor = 'rgba(255,240,220,1)'; x.shadowBlur = R * 0.25;
    x.strokeStyle = 'rgba(255,246,232,0.95)'; x.lineWidth = Math.max(1, R * 0.05); x.beginPath(); x.arc(ox, oy, R * 1.04, 0, TAU); x.stroke(); x.restore();
    this.disk(x, ox, oy, R, f, false);
  }
  disk(x, ox, oy, R, f, back) {
    const rIn = R * 1.35, rOut = R * 6.2, big = R * 20, roll = -0.05;
    x.save(); x.translate(ox, oy); x.rotate(roll);
    x.beginPath(); if (back) x.rect(-big, -big, 2 * big, big); else x.rect(-big, 0, 2 * big, big); x.clip();
    x.scale(1, f);
    const g = x.createRadialGradient(0, 0, rIn, 0, 0, rOut);
    g.addColorStop(0, 'rgba(255,248,236,0.95)'); g.addColorStop(0.08, 'rgba(255,226,180,0.8)'); g.addColorStop(0.3, 'rgba(245,170,100,0.38)'); g.addColorStop(0.65, 'rgba(210,120,60,0.1)'); g.addColorStop(1, 'rgba(200,100,50,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, rOut, 0, TAU); x.arc(0, 0, rIn, 0, TAU, true); x.fill();
    // swirling streaks (left side brighter: the side spinning toward us)
    if (!this.streaks) { const r = rng(9); this.streaks = Array.from({ length: 90 }, () => ({ r: 1.4 + Math.pow(r(), 1.3) * 4.4, a: r() * TAU, len: 0.2 + r() * 0.9, al: 0.15 + r() * 0.5, w: 0.5 + r() * 1.6 })); }
    for (const s of this.streaks) {
      const a = s.a + this.t * 0.9 / Math.pow(s.r, 1.5); const mid = a + s.len / 2;
      const dop = 0.45 + 0.55 * Math.max(0, -Math.cos(mid));
      x.strokeStyle = `rgba(255,${200 + Math.round(40 / s.r)},${150 + Math.round(60 / s.r)},${s.al * dop})`; x.lineWidth = s.w * R * 0.03 / f * f + 0.4;
      x.beginPath(); x.arc(0, 0, s.r * R, a, a + s.len); x.stroke();
    }
    x.restore();
  }
  drawShots(x) {
    const out = [];
    for (const sh of this.shots) {
      const p = (this.t - sh.t0) / sh.dur;
      if (p >= 1) { sh.s.boost = sh.dim ? 0.4 : 1; if (!sh.dim) this.flashes.push({ s: sh.s, t0: this.t, live: true }); continue; }
      if (p === 0 || (sh.src && !sh.lit)) { sh.lit = true; if (sh.src) sh.src.boost = 0.6; }
      out.push(sh);
      const s = sh.s, ez = q => sh.src ? q * q * (3 - 2 * q) : q * q * (2.2 - 1.2 * q);   // glide in, ease out
      // between two stars the path arcs up and over (a quadratic curve); from space it is a straight dive
      const lift = sh.src ? Math.hypot(s.x - sh.fx, s.z - sh.fz) * 0.35 + 60 : 0;
      const at = q => { const e = ez(q), m = 4 * e * (1 - e); return [sh.fx + (s.x - sh.fx) * e, sh.fy + (s.y - sh.fy) * e - lift * m, sh.fz + (s.z - sh.fz) * e]; };
      // tail: 28 points over the last 35% of the path, tapering from a bright head to nothing
      const N = 28, pts = []; for (let i = 0; i <= N; i++) { const P = this.proj(...at(Math.max(0, p - 0.35 + 0.35 * i / N))); if (P) pts.push(P); }
      if (pts.length < 2) continue; const H = pts[pts.length - 1], k = sh.dim ? 0.45 : 1, sc = Math.max(0.7, H[2] * 1.6);
      const fade = Math.min(1, p * 6, (1 - p) * 8);   // soft start and end
      x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
      for (let i = 1; i < pts.length; i++) {
        const a = i / pts.length;
        x.strokeStyle = `rgba(150,180,255,${0.18 * k * a * fade})`; x.lineWidth = (2 + 7 * a) * k * sc;   // cool outer glow
        x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke();
        x.strokeStyle = `rgba(255,255,255,${0.95 * k * a * a * fade})`; x.lineWidth = (0.4 + 1.9 * a) * k * sc;   // white core
        x.beginPath(); x.moveTo(pts[i - 1][0], pts[i - 1][1]); x.lineTo(pts[i][0], pts[i][1]); x.stroke();
      }
      // a few sparks shed behind the head, drifting and fading
      for (let i = 0; i < 5; i++) { const q = pts[Math.max(0, pts.length - 4 - i * 4)]; if (!q) continue; const w = Math.sin(this.t * 9 + i * 2.1 + sh.t0) * 3;
        x.fillStyle = `rgba(255,255,255,${0.5 * k * fade * (1 - i / 5)})`; x.beginPath(); x.arc(q[0] + w, q[1] - w * 0.6, 0.9 * sc, 0, TAU); x.fill(); }
      const R = 14 * k * sc, gl = x.createRadialGradient(H[0], H[1], 0, H[0], H[1], R);
      gl.addColorStop(0, `rgba(255,255,255,${fade})`); gl.addColorStop(0.25, `rgba(225,235,255,${0.55 * fade})`); gl.addColorStop(1, 'rgba(160,190,255,0)');
      x.fillStyle = gl; x.beginPath(); x.arc(H[0], H[1], R, 0, TAU); x.fill();
      const fl = (5 + 2 * Math.sin(this.t * 6 + sh.t0)) * k * sc;   // small 4-point twinkle on the head
      x.strokeStyle = `rgba(255,255,255,${0.6 * fade})`; x.lineWidth = 0.8;
      x.beginPath(); x.moveTo(H[0] - fl, H[1]); x.lineTo(H[0] + fl, H[1]); x.moveTo(H[0], H[1] - fl); x.lineTo(H[0], H[1] + fl); x.stroke();
      x.globalCompositeOperation = 'source-over';
    }
    this.shots = out;
    const keep = [];
    x.font = '600 11px var(--font-interface, system-ui)'; x.textAlign = 'center';
    for (const fl of this.flashes) {
      const a = (this.t - fl.t0) / 5; if (a >= 1) continue; keep.push(fl); if (!fl.s.p && fl.s.group) continue;
      const showLabel = true;
      const p = fl.s.group ? fl.s.p : this.proj(fl.s.x, fl.s.y, fl.s.z); if (!p) continue; const ring = Math.min(1, (this.t - fl.t0) / 1.2);
      if (ring < 1) { x.strokeStyle = `rgba(255,255,255,${0.8 * (1 - ring)})`; x.lineWidth = 1.5; x.beginPath(); x.arc(p[0], p[1], 4 + ring * 30, 0, TAU); x.stroke(); }
      if (showLabel) { x.fillStyle = `rgba(255,255,255,${0.95 * (1 - a * a)})`; x.fillText(fl.s.name, p[0], p[1] - 14); }
    }
    this.flashes = keep;
  }
  drawLabels(x) {
    x.textAlign = 'center';
    if (this.active) for (const s of this.active) if (s.p) {
      const k = 0.5 + 0.5 * Math.sin(this.t * 3);
      x.strokeStyle = `rgba(255,255,255,${0.35 + 0.4 * k})`; x.lineWidth = 1.2; x.beginPath(); x.arc(s.p[0], s.p[1], 9 + 4 * k, 0, TAU); x.stroke();
      x.font = '600 11px var(--font-interface, system-ui)'; x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillText(s.name, s.p[0], s.p[1] - 18);
    }
    for (const g of this.groups) {
      const p = this.proj(g.c.x, g.c.y - g.sig * 1.25, g.c.z); g.hit = null; if (!p) continue;
      const big = this.focus === g; const fs = big ? 15 : 12;
      x.font = `700 ${fs}px var(--font-interface, system-ui)`; x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillText(g.name, p[0], p[1]);
      x.font = `500 ${fs - 2}px var(--font-interface, system-ui)`; x.fillStyle = 'rgba(200,200,210,0.6)'; x.fillText(g.count + (g.count === 1 ? ' note' : ' notes'), p[0], p[1] + fs);
      const w = Math.max(60, g.name.length * fs * 0.62); g.hit = [p[0] - w / 2, p[1] - fs - 4, p[0] + w / 2, p[1] + fs + 6];
    }
  }
  pickHover(sp) {
    let best = null, bd = 144;
    if (this.mx != null) for (const [p, s] of sp) { const d = (p[0] - this.mx) ** 2 + (p[1] - this.my) ** 2; if (d < bd) { bd = d; best = s; } }
    this.hover = best; this.canvas.style.cursor = best ? 'pointer' : 'grab';
    if (best) { this.tip.style.display = 'block'; this.tip.style.left = best.p[0] + 14 + 'px'; this.tip.style.top = best.p[1] - 10 + 'px'; this.tip.innerHTML = `<b>${esc(best.name)}</b><br><span>${esc(best.group.name)} · ${best.deg} link${best.deg === 1 ? '' : 's'} · changed ${ago(Date.now() - best.mtime)}<br>used ${this.uses[best.path] || 0} time${this.uses[best.path] === 1 ? '' : 's'}</span>`; }
    else this.tip.style.display = 'none';
  }
}
// Ray-traced black hole (GPU): light rays bend around a Schwarzschild hole; the accretion disk is lensed over and under the shadow.
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform float uR,uS,uTime,uPitch,uYaw;varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p*=2.07;a*=.5;}return s;}
void main(){
  vec2 uv=(vUv-.5)*uS*(2.6/uR);
  float D=34.;float cp=cos(uPitch),sp=sin(uPitch);
  vec3 cam=vec3(0.,D*sp,-D*cp);vec3 fw=normalize(-cam);vec3 rt=normalize(cross(vec3(0.,1.,0.),fw));vec3 up=cross(fw,rt);
  vec3 pos=cam,vel=normalize(rt*uv.x+up*uv.y-cam);
  vec3 hh=cross(pos,vel);float h2=dot(hh,hh);
  vec3 col=vec3(0.);float al=0.;bool esc=false;
  for(int i=0;i<220;i++){
    float r=length(pos);
    if(r<1.){al=1.;break;}
    if(r>D*1.7){esc=true;break;}if(al>.995)break;
    float dt=clamp(.06*r,.03,1.5);
    vec3 np=pos+vel*dt;vel+=-1.5*h2*pos/pow(r,5.)*dt;
    if(pos.y*np.y<0.){
      vec3 c=mix(pos,np,pos.y/(pos.y-np.y));float rr=length(c.xz);
      if(rr>2.6&&rr<12.){
        float ang=atan(c.z,c.x)+uYaw;float w=uTime*2.2*pow(rr,-1.5);
        float n=.55*fbm(vec2(rr*2.2,(ang-w)*5.))+.45*fbm(vec2(rr*9.,(ang-w)*16.));
        n=pow(n,1.8)*2.1;
        float temp=pow(3./rr,1.5);
        vec3 tg=normalize(vec3(-c.z,0.,c.x));float beta=sqrt(.5/rr)*.9;
        float dop=pow(1./(1.-beta*dot(tg,normalize(vel))),3.);
        float edge=smoothstep(2.6,3.2,rr)*(1.-smoothstep(4.8,10.5,rr));
        float I=temp*n*edge*dop*2.2;
        vec3 em=mix(vec3(1.,.5,.2),vec3(1.,.92,.78),clamp(temp*1.1,0.,1.))*I;
        float a=clamp(I*2.4,0.,1.);   // near-opaque disk: no muddy see-through band over the shadow
        col+=em*(1.-al);al+=a*(1.-al);
      }
    }
    pos=np;
  }
  if(!esc)al=1.;
  col=1.-exp(-col*1.3);
  float m=max(col.r,max(col.g,col.b));
  gl_FragColor=vec4(col,max(al,m));
}`;
const GLHole = {
  make() {
    try {
      const c = document.createElement('canvas'); const gl = c.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return null;
      const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const u = n => gl.getUniformLocation(pr, n); const U = { R: u('uR'), S: u('uS'), T: u('uTime'), P: u('uPitch'), Y: u('uYaw') };
      return {
        render(R, S, pitch, t, dpr, yaw) {
          const q = Math.min(dpr, 1100 / S), px = Math.max(64, Math.round(S * q));
          if (c.width !== px) { c.width = c.height = px; gl.viewport(0, 0, px, px); }
          gl.uniform1f(U.R, R); gl.uniform1f(U.S, S); gl.uniform1f(U.T, t); gl.uniform1f(U.P, clamp(pitch, 0.03, 1.45)); gl.uniform1f(U.Y, yaw || 0);
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return c;
        }
      };
    } catch (e) { console.warn('black hole map: WebGL off', e); return null; }
  }
};

const HOLE = { x: 0, y: 0, z: 0, name: 'Claude', group: null, boost: 0 };
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ---------- Obsidian side
function vaultData(app) {
  const files = app.vault.getMarkdownFiles(); const set = new Set(files.map(f => f.path));
  const deg = new Map(); const links = [];
  const rl = app.metadataCache.resolvedLinks || {};
  for (const src in rl) for (const dst in rl[src]) if (set.has(src) && set.has(dst) && src !== dst) { links.push([src, dst]); deg.set(src, (deg.get(src) || 0) + 1); deg.set(dst, (deg.get(dst) || 0) + 1); }
  const groups = new Map();
  for (const f of files) {
    const top = f.path.includes('/') ? f.path.split('/')[0] : 'Start';
    if (!groups.has(top)) groups.set(top, []);
    groups.get(top).push({ path: f.path, name: f.basename === 'MEMORY' && f.parent ? f.parent.name + ' memory' : f.basename, mtime: f.stat.mtime, deg: deg.get(f.path) || 0 });
  }
  const order = [...groups.keys()].sort((a, b) => (a === 'Start') - (b === 'Start') || a.localeCompare(b));
  return { groups: order.map(n => ({ name: n, notes: groups.get(n) })), links };
}

class BlackHoleView extends obs.ItemView {
  constructor(leaf, plugin) { super(leaf); this.plugin = plugin; }
  getViewType() { return VIEW; }
  getDisplayText() { return 'Black hole map'; }
  getIcon() { return 'orbit'; }
  async onOpen() {
    const el = this.contentEl; el.empty(); el.addClass('vbh-view');
    const pl = this.plugin;
    this.map = new BlackHoleMap(el, { uses: pl && pl.store.uses, save: pl && pl.saveSoon, open: p => { const f = this.app.vault.getAbstractFileByPath(p); if (f) this.app.workspace.getLeaf('tab').openFile(f); } });
    const refresh = obs.debounce(() => this.map && this.map.setData(vaultData(this.app)), 1200, true);
    this.map.setData(vaultData(this.app));
    const fired = new Map();
    const fire = (p, src, verb) => {   // one star per note per 3 s (editors save several times)
      if (!this.map || !p) return; const now = Date.now(); if (now - (fired.get(p) || 0) < 3000) return; fired.set(p, now);
      if (!this.map.activity(p, src, verb)) { refresh(); setTimeout(() => this.map && this.map.activity(p, src, verb), 1500); }
    };
    this.fireHole = rel => { if (!this.map) return; const now = Date.now(); if (now - (fired.get(rel) || 0) < 3000) return; fired.set(rel, now); this.map.intoHole(rel.split('/').pop()); };
    const onVault = verb => f => { if (f && f.extension === 'md') fire(f.path, null, verb); };
    this.registerEvent(this.app.vault.on('modify', onVault('edited')));
    this.registerEvent(this.app.vault.on('create', onVault('created')));
    this.registerEvent(this.app.vault.on('rename', onVault('renamed')));
    // opening a note: a star flies from the note you were on to the one you opened
    let prev = null;
    this.registerEvent(this.app.workspace.on('file-open', f => {
      if (!f || f.extension !== 'md' || !this.map) return;
      const from = prev; prev = f.path;
      if (from !== f.path) this.map.activity(f.path, from || undefined, 'opened');
    }));
    this.watchRepo(fire);
    this.watchAgents(fire);
    this.watchGitHub();
    this.registerEvent(this.app.vault.on('delete', refresh));
    this.registerEvent(this.app.vault.on('rename', refresh));
    this.registerEvent(this.app.metadataCache.on('resolved', refresh));
  }
  // the Varsity repo is outside the vault: watch it too and map each changed file to its note
  watchRepo(fire) {
    let fs, path, os; try { fs = require('fs'); path = require('path'); os = require('os'); } catch (e) { return; }
    const repo = path.join(os.homedir(), 'varsity'); if (!fs.existsSync(path.join(repo, 'app.html'))) return;
    this.repo = repo;
    const has = p => !!this.app.vault.getAbstractFileByPath(p);
    const agentNote = n => { const t = n.replace(/-/g, ' ').toLowerCase(); const f = this.app.vault.getMarkdownFiles().find(f => f.path.startsWith('Agents/') && f.basename.toLowerCase() === t); return f && f.path; };
    const map = rel => {
      let m;
      if ((m = rel.match(/^(css|js)\/([\w.-]+\.(?:css|js))$/))) return has('Code/files/' + m[2] + '.md') ? 'Code/files/' + m[2] + '.md' : null;
      if (rel === 'app.html') return 'Code/App shell (app.html).md';
      if ((m = rel.match(/^\.claude\/agent-memory\/(.+\.md)$/))) return 'Memory/Agent memory/' + m[1];
      if ((m = rel.match(/^\.claude\/agents\/([\w-]+)\.md$/))) return agentNote(m[1]);
      if ((m = rel.match(/^\.claude\/skills\/([\w-]+)\/SKILL\.md$/))) return has('Skills/' + m[1] + '.md') ? 'Skills/' + m[1] + '.md' : null;
      if ((m = rel.match(/^(?:docs\/)?([\w.-]+)\.md$/))) return has('Docs/' + m[1] + '.md') ? 'Docs/' + m[1] + '.md' : null;
      return null;
    };
    this.noteForRel = map; this.agentNote = agentNote;
    try {
      this.watcher = fs.watch(repo, { recursive: true }, (ev, rel) => {
        if (!rel) return; rel = rel.split(path.sep).join('/');
        if (rel.startsWith('.git/') || rel === '.git' || rel.includes('node_modules') || rel.includes('.DS_Store') || /(^|\/)\.|~$|\.(swp|tmp)$/.test(rel.replace(/^\.claude\//, ''))) return;
        const p = map(rel); if (p && has(p)) fire(p, null, 'changed'); else if (fs.existsSync(path.join(repo, rel)) && fs.statSync(path.join(repo, rel)).isFile()) this.fireHole(rel);
      });
      this.map.watching = true; this.map.updateHud();
    } catch (e) { console.warn('black hole map: cannot watch ~/varsity', e); }
  }
  // Claude Code writes a log of every session on this Mac (~/.claude/projects/**.jsonl). Reading it costs nothing:
  // every file an agent reads or edits becomes a star from that agent (main session = the black hole) to the file.
  watchAgents(fire) {
    let fs, path, os; try { fs = require('fs'); path = require('path'); os = require('os'); } catch (e) { return; }
    const dir = path.join(os.homedir(), '.claude', 'projects'); if (!fs.existsSync(dir) || !this.repo) return;
    const vault = this.app.vault.adapter.basePath || '';
    const off = new Map(), rest = new Map(), meta = new Map(), seen = new Map();
    const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.jsonl')) off.set(p, fs.statSync(p).size); } };
    try { walk(dir); } catch (e) { return; }   // start at the end of every log: nothing old is replayed
    const who = file => {
      const m = file.match(/subagents\/agent-([\w]+)\.jsonl$/); if (!m) return { key: file, name: 'Claude (main)', note: 'hole', task: '' };
      if (!meta.has(file)) { let j = {}; try { j = JSON.parse(fs.readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8')); } catch (e) {} meta.set(file, j); }
      const j = meta.get(file), type = j.agentType || 'agent';
      return { key: file, name: type, note: this.agentNote(type) || 'hole', task: j.description || '' };
    };
    const noteFor = abs => {
      if (!abs || typeof abs !== 'string') return null;
      if (vault && abs.startsWith(vault + '/')) return abs.slice(vault.length + 1);
      if (abs.startsWith(this.repo + '/')) return this.noteForRel(abs.slice(this.repo.length + 1));
      return null;
    };
    const touches = abs => typeof abs === 'string' && (abs.startsWith(this.repo + '/') || abs === this.repo || (vault && abs.startsWith(vault)));
    // repo files a shell command names (grep, sed, python, git add ...): each counts as one use per command
    const RX = /(?:^|[\s'"=(:])((?:css|js|docs|tools|data|\.claude)\/[\w.\/-]+\.\w+|(?:app|index|basketball)\.html|(?:games|stats|ovr|logos|sw)\.js|CLAUDE\.md)(?=$|[\s'"):;,|>])/g;
    const cmdFiles = cmd => { const out = new Set(); let m; RX.lastIndex = 0; while ((m = RX.exec(cmd))) out.add(m[1].replace(/^\.\//, '')); return [...out]; };
    const keyFor = rel => this.noteForRel(rel) || 'file:' + rel.split('/').pop();
    const tally = (key, a) => { const m = this.map; if (!m) return; m.uses[key] = (m.uses[key] || 0) + 1; if (a.note !== 'hole') m.uses[a.note] = (m.uses[a.note] || 0) + 1; };
    const handle = (file, e, quiet) => {   // quiet: an old log line read once to count past uses (no stars)
      if (e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) return;
      const a = who(file);
      for (const c of e.message.content) {
        if (c.type !== 'tool_use' || !c.input) continue;
        const i = c.input, f = i.file_path || i.notebook_path || i.path || null;
        const cmd = typeof i.command === 'string' ? i.command : '';
        const varsity = touches(f) || cmd.includes('varsity') || (e.cwd || '').includes('varsity');
        if (!varsity) continue;
        const note = noteFor(f);
        if (quiet) {
          if (/^(Edit|Write|MultiEdit|NotebookEdit|Read|Grep|Glob)$/.test(c.name) && (note || (f && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(c.name)))) tally(note || 'file:' + path.basename(f), a);
          else if (c.name === 'Bash') { for (const r of cmdFiles(cmd)) tally(keyFor(r), a); if (/git push/.test(cmd)) tally('file:GitHub', a); }
          continue;
        }
        seen.set(a.key, { ...a, at: Date.now() });
        if (c.name === 'Bash' && this.map) { for (const r of cmdFiles(cmd)) { const k = keyFor(r); this.map.uses[k] = (this.map.uses[k] || 0) + 1; } if (this.plugin) this.plugin.saveSoon(); }
        if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(c.name)) { if (note) fire(note, a.note, a.name + ' edited'); else if (f) this.map && this.map.intoHole(path.basename(f), a.name + ' edited', a.note); }
        else if (/^(Read|Grep|Glob)$/.test(c.name) && note && this.map) this.map.activity(note, a.note, a.name + (c.name === 'Read' ? ' read' : ' searched'), true);
        else if (c.name === 'Bash' && /git (push|commit)/.test(cmd) && this.map) this.map.intoHole(/git push/.test(cmd) ? 'GitHub' : 'a commit', a.name + (/git push/.test(cmd) ? ' pushed to' : ' made'), a.note);
      }
    };
    const read = file => {
      let size; try { size = fs.statSync(file).size; } catch (e) { return; }
      const from = off.has(file) ? off.get(file) : 0; if (size <= from) { off.set(file, size); return; }
      const fd = fs.openSync(file, 'r'), buf = Buffer.alloc(Math.min(size - from, 4e6)); fs.readSync(fd, buf, 0, buf.length, from); fs.closeSync(fd);
      off.set(file, from + buf.length);
      const lines = ((rest.get(file) || '') + buf.toString('utf8')).split('\n'); rest.set(file, lines.pop());
      for (const l of lines) { if (!l.includes('tool_use')) continue; try { handle(file, JSON.parse(l)); } catch (e) {} }
    };
    // once per Mac: count every past use in the old logs (up to where live reading starts), so totals include all history
    const pl = this.plugin;
    if (pl && !pl.store.counted) {
      const files = [...off.entries()]; let i = 0;
      const step = () => {
        if (!this.map) return;
        if (i >= files.length) { pl.store.counted = Date.now(); pl.saveSoon(); this.map.setData(vaultData(this.app)); this.map.updateHud(); return; }
        const [file, end] = files[i++];
        try { const fd = fs.openSync(file, 'r'), buf = Buffer.alloc(end); fs.readSync(fd, buf, 0, end, 0); fs.closeSync(fd);
          for (const l of buf.toString('utf8').split('\n')) { if (!l.includes('tool_use')) continue; try { handle(file, JSON.parse(l), true); } catch (e) {} } } catch (e) {}
        setTimeout(step, 0);   // one log at a time so Obsidian stays responsive
      };
      setTimeout(step, 500);
    }
    try {
      this.agentWatcher = fs.watch(dir, { recursive: true }, (ev, rel) => { if (rel && rel.endsWith('.jsonl')) read(path.join(dir, rel)); });
    } catch (e) { return; }
    this.registerInterval(window.setInterval(() => {   // "working now": agents active in the last 90 s
      if (!this.map) return; const now = Date.now();
      const list = [...seen.values()].filter(a => now - a.at < 90000).sort((p, q) => q.at - p.at);
      this.map.setWorking(list);
    }, 3000));
    this.map.agentsOn = true; this.map.updateHud();
  }
  // teammates: every 3 min fetch GitHub (reads only, changes no files) and show each file in new commits by someone else
  watchGitHub() {
    let cp; try { cp = require('child_process'); } catch (e) { return; }
    if (!this.repo) return;
    const git = (args, cb) => cp.execFile('/usr/bin/git', ['-C', this.repo, ...args], { timeout: 60000 }, (err, out) => cb(err ? null : String(out).trim()));
    let last = null, me = '';
    git(['config', 'user.name'], n => { me = n || ''; });
    const poll = () => git(['fetch', '-q', 'origin'], () => git(['rev-parse', 'origin/main'], head => {
      if (!head || !this.map) return; if (last === null || head === last) { last = head; return; }
      const from = last; last = head;
      git(['log', '--format=%H%x09%an', from + '..' + head], log => {
        for (const ln of (log || '').split('\n').filter(Boolean).slice(0, 10)) {
          const [h, author] = ln.split('\t'); if (!h || author === me) continue;
          git(['diff-tree', '--no-commit-id', '--name-only', '-r', h], files => {
            for (const rel of (files || '').split('\n').filter(Boolean).slice(0, 25)) {
              const n = this.noteForRel(rel);
              if (n && this.map.activity(n, undefined, author + ' pushed')) continue;
              this.map.intoHole(rel.split('/').pop(), author + ' pushed');
            }
          });
        }
      });
    }));
    poll(); this.registerInterval(window.setInterval(poll, 180000));
    this.map.gitOn = true; this.map.updateHud();
  }
  async onClose() { if (this.watcher) this.watcher.close(); if (this.agentWatcher) this.agentWatcher.close(); if (this.map) this.map.destroy(); this.map = null; }
}

class VarsityBlackHole extends obs.Plugin {
  async onload() {
    this.store = Object.assign({ uses: {} }, await this.loadData());
    this.saveSoon = obs.debounce(() => this.saveData(this.store), 4000, false);
    this.registerView(VIEW, leaf => new BlackHoleView(leaf, this));
    this.addRibbonIcon('orbit', 'Black hole map', () => this.open());
    this.addCommand({ id: 'open-black-hole-map', name: 'Open black hole map', callback: () => this.open() });
  }
  async open() {
    const ex = this.app.workspace.getLeavesOfType(VIEW);
    if (ex.length) { this.app.workspace.revealLeaf(ex[0]); return; }
    const leaf = this.app.workspace.getLeaf('tab'); await leaf.setViewState({ type: VIEW, active: true }); this.app.workspace.revealLeaf(leaf);
  }
}
module.exports = VarsityBlackHole;
module.exports.BlackHoleMap = BlackHoleMap;
