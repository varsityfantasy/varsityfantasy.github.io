'use strict';
/* Varsity black hole map: an Obsidian view that draws the vault as star clusters around a black hole.
   Every note is a star (bigger = more links), lines are links, each top folder is a cluster.
   Shooting stars = activity: a note changed in the last 7 days (replayed when the map opens) or just now (live).
   Source: tools/obsidian/black-hole/ in the Varsity repo; installed by tools/obsidian/install_black_hole.py. */
const obs = require('obsidian');
const VIEW = 'varsity-black-hole';
const TAU = Math.PI * 2;
const WEEK = 7 * 864e5;

function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ago = ms => { const m = Math.round(ms / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

// cluster tints (soft, mostly white stars like a real galaxy)
const TINT = { Agents: [150, 190, 255], Memory: [120, 235, 220], Code: [255, 190, 120], Docs: [255, 150, 150], Skills: [170, 240, 160], Teams: [210, 170, 255] };
const tintOf = g => TINT[g] || [220, 220, 230];

function sprite(rgb, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, `rgba(${rgb},0.9)`); g.addColorStop(0.35, `rgba(${rgb},0.22)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}

class BlackHoleMap {
  constructor(host, opts) {
    this.host = host; this.opts = opts || {};
    this.canvas = document.createElement('canvas'); this.canvas.className = 'vbh-canvas'; host.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    const bar = this.bar = document.createElement('div'); bar.className = 'vbh-bar'; host.appendChild(bar);
    this.btnHome = this.button('⌂ Home', () => this.home()); this.btnBack = this.button('← All groups', () => this.home()); this.btnBack.style.display = 'none';
    this.hud = document.createElement('div'); this.hud.className = 'vbh-hud'; host.appendChild(this.hud);
    this.tip = document.createElement('div'); this.tip.className = 'vbh-tip'; host.appendChild(this.tip);
    this.pill = document.createElement('button'); this.pill.className = 'vbh-pill'; this.pill.textContent = 'Varsity'; this.pill.onclick = () => this.home(); host.appendChild(this.pill);
    this.cam = { yaw: 0.6, pitch: 0.24, dist: 1450, tx: 0, ty: 0, tz: 0 };
    this.goal = { yaw: 0.6, pitch: 0.24, dist: 1450, tx: 0, ty: 0, tz: 0 };
    this.t = 0; this.last = 0; this.lastInput = -1e9; this.stars = []; this.groups = []; this.links = []; this.web = [];
    this.shots = []; this.flashes = []; this.queue = []; this.recent = []; this.nextReplay = 0; this.focus = null; this.hover = null;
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
      const R = root ? 200 : 430 + r0() * 60;
      const c = { x: Math.cos(a) * R, y: gauss(r0) * 30, z: Math.sin(a) * R };
      const sig = 45 + Math.sqrt(g.notes.length) * 10;
      const grp = { name: g.name, c, sig, count: g.notes.length, tint: tintOf(g.name), spr: sprite(tintOf(g.name).join(','), 48) };
      this.groups.push(grp);
      g.notes.forEach(nt => {
        const r = rng(hashStr(nt.path));
        const s = { path: nt.path, name: nt.name, group: grp, mtime: nt.mtime, deg: nt.deg,
          x: c.x + gauss(r) * sig, y: c.y + gauss(r) * sig * 0.45, z: c.z + gauss(r) * sig,
          size: 1.1 + Math.min(2.8, Math.sqrt(nt.deg) * 0.55), tw: r() * TAU, boost: old.has(nt.path) ? old.get(nt.path).boost : 0 };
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
    const now = Date.now();
    this.recent = this.stars.filter(s => now - s.mtime < WEEK).sort((a, b) => b.mtime - a.mtime);
    if (!this.replayed) { this.replayed = true; this.queue = this.recent.slice(0, 40).reverse().map((s, i) => ({ s, at: this.t + 1.2 + i * 0.7 })); }
    this.nextReplay = this.t + 4;
    this.updateHud();
  }
  updateHud(live) {
    const now = Date.now(); const last = this.recent[0];
    this.hud.innerHTML = `<b>✦ ${this.recent.length}</b> notes changed this week` + (last ? `<br><span>last: ${esc(last.name)} · ${ago(now - last.mtime)}</span>` : '') + (live ? `<br><span class="vbh-live">● live</span>` : '');
  }
  activity(path, live) {
    const s = this.byPath && this.byPath.get(path); if (!s) return;
    s.mtime = Date.now(); this.recent = [s].concat(this.recent.filter(x => x !== s)); this.updateHud(true);
    this.shoot(s, live);
  }
  shoot(s, live) {
    const r = Math.random; let dx = s.x + (r() - 0.5) * 400, dz = s.z + (r() - 0.5) * 400; const L = Math.hypot(dx, dz) || 1;
    const d = 600 + r() * 400;
    this.shots.push({ s, live, t0: this.t, dur: live ? 1.3 : 1.7, fx: s.x + dx / L * d, fy: s.y - 250 - r() * 250, fz: s.z + dz / L * d });
  }

  // ---------- scenery
  makeDust() {
    const N = 2600, r = rng(7); this.dust = [];
    for (let i = 0; i < N; i++) {
      const rad = 85 + Math.pow(r(), 1.6) * 1000;
      this.dust.push({ r: rad, a: r() * TAU, y: gauss(r) * (6 + rad * 0.05), w: 0.9 / Math.sqrt(rad / 40), s: 0.5 + r() * 1.1, al: 0.12 + r() * 0.5 * (rad < 260 ? 1.4 : 1), warm: rad < 260 ? 1 : 0 });
    }
  }
  makeComets() {
    const r = rng(42); this.comets = [];
    for (let i = 0; i < 12; i++) {
      const tilt = (r() - 0.5) * 1.3, rot = r() * TAU;
      // orthonormal basis of a tilted circle
      const u = { x: Math.cos(rot), y: 0, z: Math.sin(rot) };
      const v = { x: -Math.sin(rot) * Math.cos(tilt), y: Math.sin(tilt), z: Math.cos(rot) * Math.cos(tilt) };
      this.comets.push({ R: 720 + r() * 420, u, v, ph: r() * TAU, sp: (0.025 + r() * 0.05) * (r() < 0.5 ? 1 : -1), len: 0.3 + r() * 0.55 });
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
      const cx = r() * w, cy = r() * h, rad = (0.15 + r() * 0.4) * Math.max(w, h), al = 0.025 + r() * 0.05;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(150,150,165,${al})`); g.addColorStop(1, 'rgba(150,150,165,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.45})`; const s = r() < 0.06 ? 1.4 : 0.7; x.fillRect(r() * w, r() * h, s, s); }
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
  home() { Object.assign(this.goal, { tx: 0, ty: 0, tz: 0, dist: 1450, pitch: 0.24 }); this.focus = null; this.btnBack.style.display = 'none'; this.lastInput = this.t; }
  focusGroup(g) { Object.assign(this.goal, { tx: g.c.x, ty: g.c.y, tz: g.c.z, dist: 380 + g.sig * 4, pitch: 0.5 }); this.focus = g; this.btnBack.style.display = ''; this.lastInput = this.t; }

  bindInput() {
    const cv = this.canvas; let down = null;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); this.lastInput = this.t; });
    cv.addEventListener('pointermove', e => {
      const rect = cv.getBoundingClientRect(); this.mx = e.clientX - rect.left; this.my = e.clientY - rect.top;
      if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
      this.goal.yaw += dx * 0.005; this.goal.pitch = clamp(this.goal.pitch + dy * 0.004, 0.06, 1.25); this.cam.yaw = this.goal.yaw; this.cam.pitch = this.goal.pitch; this.lastInput = this.t;
    });
    cv.addEventListener('pointerup', e => { const click = down && down.moved < 5; down = null; if (click) this.click(); });
    cv.addEventListener('pointerleave', () => { this.mx = this.my = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.goal.dist = clamp(this.goal.dist * Math.exp(e.deltaY * 0.0012), 250, 3200); this.lastInput = this.t; }, { passive: false });
  }
  click() {
    if (this.mx == null) return;
    for (const g of this.groups) if (g.hit && this.mx > g.hit[0] && this.mx < g.hit[2] && this.my > g.hit[1] && this.my < g.hit[3]) return this.focusGroup(g);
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
    while (this.queue.length && this.queue[0].at <= this.t) this.shoot(this.queue.shift().s, false);
    if (!this.queue.length && this.recent.length && this.t > this.nextReplay) {
      this.shoot(this.recent[Math.floor(Math.pow(Math.random(), 1.5) * this.recent.length)], false);
      this.nextReplay = this.t + Math.max(2.2, 30 / this.recent.length) * (0.6 + Math.random() * 0.8);
    }
    this.draw();
  }
  draw() {
    const x = this.ctx, W = this.W, H = this.H, t = this.t;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.globalCompositeOperation = 'source-over'; x.drawImage(this.neb, 0, 0, W, H);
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
        x.strokeStyle = `rgba(235,240,255,${0.5 * (i / pts.length) ** 2})`; x.lineWidth = 0.6 + 1.1 * (i / pts.length) * b[2];
        x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      }
      const h = pts[pts.length - 1]; if (h) { x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(h[0], h[1], 1.1 + 1.2 * h[2], 0, TAU); x.fill(); }
    }
  }
  drawDust(x, dp, back, oz) {
    for (const [p, d] of dp) {
      if ((p[3] > oz) !== back) continue;
      const near = clamp(1.6 / p[2], 0, 1);   // fade dust that comes very close to the camera
      x.fillStyle = d.warm ? `rgba(255,215,170,${d.al * 0.6 * near})` : `rgba(220,225,235,${d.al * 0.75 * near})`;
      const s = Math.min(1.8, d.s * Math.max(0.6, p[2] * 1.2)); x.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
    }
  }
  drawLines(x) {
    x.lineWidth = 0.5; x.strokeStyle = 'rgba(255,255,255,0.045)'; x.beginPath();
    for (const [a, b] of this.web) if (a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
    x.stroke();
    x.strokeStyle = 'rgba(210,220,255,0.03)'; x.beginPath();
    for (const [a, b] of this.links) if (a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
    x.stroke();
    if (this.hover) { // highlight the hovered note's links
      x.strokeStyle = 'rgba(255,210,140,0.55)'; x.lineWidth = 1; x.beginPath();
      for (const [a, b] of this.links) if ((a === this.hover || b === this.hover) && a.p && b.p) { x.moveTo(a.p[0], a.p[1]); x.lineTo(b.p[0], b.p[1]); }
      x.stroke();
    }
  }
  drawStars(x, sp, back, oz) {
    for (const [p, s] of sp) {
      if ((p[3] > oz) !== back) continue;
      const tw = 0.82 + 0.18 * Math.sin(this.t * 2.2 + s.tw);
      s.boost = Math.max(0, (s.boost || 0) - 0.006);
      const r = (s.size * 6.5 + s.boost * 22) * Math.max(0.45, p[2] * 1.5) * tw * (s === this.hover ? 1.6 : 1);
      x.globalAlpha = clamp(0.8 + s.boost, 0, 1); x.drawImage(s.group.spr, p[0] - r / 2, p[1] - r / 2, r, r); x.globalAlpha = 1;
    }
  }
  drawHole(x, o) {
    const [ox, oy, so] = o;
    const R = 62 * so; // shadow radius in px
    if (this.gl === undefined) this.gl = GLHole.make();
    if (this.gl) {
      const S = Math.min(R * 13, Math.max(this.W, this.H) * 1.6);
      const cv = this.gl.render(R, S, this.cam.pitch, this.t, this.dpr);
      x.globalCompositeOperation = 'lighter';
      let g = x.createRadialGradient(ox, oy, R, ox, oy, R * 10); g.addColorStop(0, 'rgba(255,185,115,0.12)'); g.addColorStop(0.35, 'rgba(255,150,80,0.03)'); g.addColorStop(1, 'rgba(255,150,80,0)');
      x.fillStyle = g; x.beginPath(); x.arc(ox, oy, R * 10, 0, TAU); x.fill();
      x.globalCompositeOperation = 'source-over'; x.drawImage(cv, ox - S / 2, oy - S / 2, S, S);
      x.globalCompositeOperation = 'lighter'; x.filter = `blur(${Math.max(3, R * 0.22)}px)`; x.globalAlpha = 0.5; x.drawImage(cv, ox - S / 2, oy - S / 2, S, S); x.filter = 'none'; x.globalAlpha = 1;
      return;
    }
    const f = clamp(Math.abs(Math.sin(this.cam.pitch)) * 0.55, 0.07, 0.6);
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
      if (p >= 1) { sh.s.boost = 1; this.flashes.push({ s: sh.s, t0: this.t, live: sh.live }); continue; }
      out.push(sh);
      const e = p * p, e0 = Math.max(0, p - 0.22) ** 2, s = sh.s;
      const hx = sh.fx + (s.x - sh.fx) * e, hy = sh.fy + (s.y - sh.fy) * e, hz = sh.fz + (s.z - sh.fz) * e;
      const tx = sh.fx + (s.x - sh.fx) * e0, ty = sh.fy + (s.y - sh.fy) * e0, tz = sh.fz + (s.z - sh.fz) * e0;
      const H = this.proj(hx, hy, hz), T = this.proj(tx, ty, tz); if (!H || !T) continue;
      const g = x.createLinearGradient(T[0], T[1], H[0], H[1]); g.addColorStop(0, 'rgba(255,200,120,0)'); g.addColorStop(1, sh.live ? 'rgba(255,225,160,1)' : 'rgba(255,205,130,0.85)');
      x.strokeStyle = g; x.lineWidth = (sh.live ? 2.2 : 1.5) * Math.max(0.7, H[2] * 1.6); x.lineCap = 'round';
      x.beginPath(); x.moveTo(T[0], T[1]); x.lineTo(H[0], H[1]); x.stroke();
      const gl = x.createRadialGradient(H[0], H[1], 0, H[0], H[1], 9); gl.addColorStop(0, 'rgba(255,240,210,1)'); gl.addColorStop(1, 'rgba(255,190,110,0)');
      x.fillStyle = gl; x.beginPath(); x.arc(H[0], H[1], 9, 0, TAU); x.fill();
    }
    this.shots = out;
    const keep = [];
    x.font = '600 11px var(--font-interface, system-ui)'; x.textAlign = 'center';
    for (const fl of this.flashes) {
      const a = (this.t - fl.t0) / (fl.live ? 5 : 3); if (a >= 1) continue; keep.push(fl); if (!fl.s.p) continue;
      const showLabel = fl.live || this.flashes.filter(o => !o.live && o.t0 > fl.t0).length < 2;
      const p = fl.s.p, ring = Math.min(1, (this.t - fl.t0) / 1.2);
      if (ring < 1) { x.strokeStyle = `rgba(255,210,140,${0.8 * (1 - ring)})`; x.lineWidth = 1.5; x.beginPath(); x.arc(p[0], p[1], 4 + ring * 30, 0, TAU); x.stroke(); }
      if (showLabel) { x.fillStyle = `rgba(255,222,170,${0.95 * (1 - a * a)})`; x.fillText(fl.s.name, p[0], p[1] - 14); }
    }
    this.flashes = keep;
  }
  drawLabels(x) {
    x.textAlign = 'center';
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
    if (best) { this.tip.style.display = 'block'; this.tip.style.left = best.p[0] + 14 + 'px'; this.tip.style.top = best.p[1] - 10 + 'px'; this.tip.innerHTML = `<b>${esc(best.name)}</b><br><span>${esc(best.group.name)} · ${best.deg} link${best.deg === 1 ? '' : 's'} · changed ${ago(Date.now() - best.mtime)}</span>`; }
    else this.tip.style.display = 'none';
  }
}
// Ray-traced black hole (GPU): light rays bend around a Schwarzschild hole; the accretion disk is lensed over and under the shadow.
const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform float uR,uS,uTime,uPitch;varying vec2 vUv;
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
      if(rr>2.6&&rr<16.){
        float ang=atan(c.z,c.x);float w=uTime*2.2*pow(rr,-1.5);
        float n=.55*fbm(vec2(rr*2.2,(ang-w)*5.))+.45*fbm(vec2(rr*9.,(ang-w)*16.));
        n=pow(n,1.8)*2.1;
        float temp=pow(3./rr,1.5);
        vec3 tg=normalize(vec3(-c.z,0.,c.x));float beta=sqrt(.5/rr)*.9;
        float dop=pow(1./(1.-beta*dot(tg,normalize(vel))),3.);
        float edge=smoothstep(2.6,3.2,rr)*(1.-smoothstep(6.5,14.,rr));
        float I=temp*n*edge*dop*2.2;
        vec3 em=mix(vec3(1.,.5,.2),vec3(1.,.92,.78),clamp(temp*1.1,0.,1.))*I;
        float a=clamp(I*.9,0.,1.);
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
      const u = n => gl.getUniformLocation(pr, n); const U = { R: u('uR'), S: u('uS'), T: u('uTime'), P: u('uPitch') };
      return {
        render(R, S, pitch, t, dpr) {
          const q = Math.min(dpr, 1100 / S), px = Math.max(64, Math.round(S * q));
          if (c.width !== px) { c.width = c.height = px; gl.viewport(0, 0, px, px); }
          gl.uniform1f(U.R, R); gl.uniform1f(U.S, S); gl.uniform1f(U.T, t); gl.uniform1f(U.P, clamp(pitch, 0.04, 1.3));
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return c;
        }
      };
    } catch (e) { console.warn('black hole map: WebGL off', e); return null; }
  }
};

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
  getViewType() { return VIEW; }
  getDisplayText() { return 'Black hole map'; }
  getIcon() { return 'orbit'; }
  async onOpen() {
    const el = this.contentEl; el.empty(); el.addClass('vbh-view');
    this.map = new BlackHoleMap(el, { open: p => { const f = this.app.vault.getAbstractFileByPath(p); if (f) this.app.workspace.getLeaf('tab').openFile(f); } });
    const refresh = obs.debounce(() => this.map && this.map.setData(vaultData(this.app)), 1200, true);
    this.map.setData(vaultData(this.app));
    const live = f => { if (f && f.extension === 'md' && this.map) { if (this.map.byPath && this.map.byPath.has(f.path)) this.map.activity(f.path, true); else { refresh(); setTimeout(() => this.map && this.map.activity(f.path, true), 1500); } } };
    this.registerEvent(this.app.vault.on('modify', live));
    this.registerEvent(this.app.vault.on('create', live));
    this.registerEvent(this.app.vault.on('delete', refresh));
    this.registerEvent(this.app.vault.on('rename', refresh));
    this.registerEvent(this.app.metadataCache.on('resolved', refresh));
  }
  async onClose() { if (this.map) this.map.destroy(); this.map = null; }
}

class VarsityBlackHole extends obs.Plugin {
  async onload() {
    this.registerView(VIEW, leaf => new BlackHoleView(leaf));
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
