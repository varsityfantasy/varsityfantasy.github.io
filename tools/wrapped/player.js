const WR_SAMPLE = {
  name: 'Zed Hornby', school: 'Bishop\'s', num: '8', pos: 'WR/FS', posGroup: 'WR', photo: 'img/player.png', logo: 'img/school.webp',
  season: { games: 14, weeks: [1, 13], stats: [{ label: 'REC YDS', val: '614' }, { label: 'CATCHES', val: '58' }, { label: 'TOUCHDOWNS', val: '8' }],
    biggest: { week: 'WEEK 7', opp: 'Coastal Academy', lines: [{ label: 'YARDS', val: '149' }, { label: 'CATCHES', val: '10' }, { label: 'TD', val: '2' }, { label: 'LONG', val: '52' }] } },
  cards: [
    { kind: 'season', title: '2026 SEASON', week: 'WEEKS 1–13', date: 'AUG 21 – NOV 13', opp: '', why: 'YOUR FULL 2026 STAT LINE · WEEKS 1–13', stats: [{ label: 'REC', val: '58' }, { label: 'REC YDS', val: '614' }, { label: 'TD', val: '8' }] },
    { kind: 'section', title: 'ALL-SECTION', week: 'WEEK 14', date: 'NOV 20', opp: '', why: '2 INTERCEPTIONS + 7 TACKLES IN WEEK 14', stats: [{ label: 'INT', val: '2' }, { label: 'TKL', val: '7' }] },
    { kind: 'state', title: 'ALL-STATE', week: 'WEEK 12', date: 'NOV 6', opp: '', why: '186 RECEIVING YARDS + 2 TDS IN WEEK 12', stats: [{ label: 'REC YDS', val: '186' }, { label: 'TD', val: '2' }] },
    { kind: 'american', title: 'ALL-AMERICAN', week: 'WEEK 13', date: 'NOV 13', opp: '', why: '221 RECEIVING YARDS + 3 TDS IN WEEK 13', stats: [{ label: 'REC YDS', val: '221' }, { label: 'TD', val: '3' }] },
    { kind: 'potw', title: 'PLAYER OF THE WEEK', week: 'WEEK 7', date: 'OCT 2', opp: 'Coastal Academy', why: '142 RECEIVING YARDS + 3 TDS IN WEEK 7', stats: [{ label: 'REC YDS', val: '142' }, { label: 'TD', val: '3' }] }
  ]
};
const WR_EMPTY = { name: '', school: '', num: '', pos: '', posGroup: 'ATH', photo: '', season: { games: 0, weeks: [], stats: [], biggest: null }, cards: [] };
const WR_POS = { QB: 'QUARTERBACK', RB: 'RUNNING BACK', WR: 'WIDE RECEIVER', TE: 'TIGHT END', OL: 'OFFENSIVE LINE', DL: 'DEFENSIVE LINE', LB: 'LINEBACKER', DB: 'DEFENSIVE BACK', K: 'KICKER', ATH: 'ATHLETE' };
// kind -> [default title, share name, sub line]
const WR_KIND = { season: ['2026 SEASON', 'Season Card', 'FOOTBALL · WRAPPED'], section: ['ALL-SECTION', 'All-Section card', 'SECTION · 2026'], state: ['ALL-STATE', 'All-State card', 'STATE · 2026'], american: ['ALL-AMERICAN', 'All-American card', 'NATIONAL · 2026'], potw: ['PLAYER OF THE WEEK', 'Player of the Week card', 'WEEKLY HONOR · 2026'] };
// font size that fits `t` into `w` px (Anton is about 0.5 em per capital)
function wrFit(t, w, max, k) { return Math.max(10, Math.min(max, Math.floor(w / (Math.max(1, String(t).length) * (k || 0.5))))); }
function wrUri(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
function wrView(p) {
  p = p || {};
  const T = (x) => String(x == null ? '' : x).trim();
  const U = (x) => T(x).toUpperCase();
  const core = T(p.name).split(/\s+/).filter((w) => w && !/^(jr|sr|ii|iii|iv)\.?$/i.test(w));
  const first = core[0] || '', last = core.length > 1 ? core[core.length - 1] : first;
  const init = (first.charAt(0) + (core.length > 1 ? last.charAt(0) : '')).toUpperCase();
  const school = T(p.school), schoolUp = school.toUpperCase();
  const sIni = school.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(of|the|high|school)$/i.test(w)).slice(0, 3).map((w) => w.charAt(0)).join('').toUpperCase();
  const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const photo = T(p.photo) || wrUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 189 250"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A4F5C"/><stop offset="1" stop-color="#1A1D25"/></linearGradient></defs><circle cx="94.5" cy="96" r="42" fill="url(#g)"/><path d="M12 250C12 190 52 152 94.5 152S177 190 177 250Z" fill="url(#g)"/><text x="94.5" y="96" text-anchor="middle" dominant-baseline="central" font-family="Impact,Arial Narrow,sans-serif" font-size="40" fill="#E6C25A" opacity="0.9">' + esc(init) + '</text></svg>');
  const logo = T(p.logo) || wrUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="60" fill="#4A0611" stroke="#E6C25A" stroke-width="6"/><text x="64" y="64" text-anchor="middle" dominant-baseline="central" font-family="Impact,Arial Narrow,sans-serif" font-size="' + (sIni.length > 2 ? 40 : 54) + '" fill="#F3DE9A">' + esc(sIni || init) + '</text></svg>');
  const posName = WR_POS[p.posGroup] || WR_POS.ATH;
  const ok = (x) => x && T(x.val) !== '';
  const S = p.season || {};
  const stats = (S.stats || []).filter(ok).slice(0, 3).map((x) => ({ l: U(x.label), v: T(x.val) }));
  const bg = S.biggest || null;
  const bl = bg ? (bg.lines || []).filter(ok).slice(0, 5).map((x) => ({ l: U(x.label), v: T(x.val) })) : [];
  const wk = S.weeks || [];
  const gl = [S.games ? S.games + ' GAME' + (+S.games === 1 ? '' : 'S') : '', wk.length > 1 ? (wk[0] === wk[1] ? 'WEEK ' + wk[0] : 'WEEKS ' + wk[0] + '–' + wk[1]) : ''].filter(Boolean).join(' · ');
  let cs = (p.cards || []).slice(0, 5);
  if (!cs.length) cs = [{ kind: 'season', title: '', week: '', date: '', opp: '', why: '', stats: S.stats || [] }];
  const cards = cs.map((c) => {
    const k = WR_KIND[c.kind] ? c.kind : 'season';
    return { kind: k, title: U(c.title) || WR_KIND[k][0], name: WR_KIND[k][1], sub: WR_KIND[k][2], why: U(c.why), week: U(c.week),
      weekNote: U([c.date, c.opp ? 'VS ' + c.opp : ''].filter(Boolean).join(' · ')),
      stats: (c.stats || []).filter(ok).slice(0, 3).map((x, i) => ({ v: T(x.val), l: U(x.label), sep: i ? 'border-left: 1px solid rgba(255,255,255,0.18)' : '' })) };
  });
  const posWords = U(posName).split(' ');
  return { name: U(p.name), first: first, firstUp: first.toUpperCase(), full: U(p.name), last: last.toUpperCase(), init: init, school: school, schoolUp: schoolUp, num: T(p.num).replace(/^#/, ''), pos: U(p.pos),
    posName: posName, posA: posWords.length > 1 ? posWords[0] : posName, posB: posWords.length > 1 ? posWords.slice(1).join(' ') : '', photo: photo, logo: logo,
    stats: stats, best: bg && bl.length ? { head: U([bg.week, bg.opp ? 'VS ' + bg.opp : ''].filter(Boolean).join(' · ')), big: bl[0], rest: bl.slice(1, 5) } : null, gl: gl, cards: cards,
    ord: [0].concat(stats.length ? [3] : [], bg && bl.length ? [6] : [], [13]) };
}

