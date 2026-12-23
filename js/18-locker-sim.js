/* boost chips on a locked-in pick that hasn't started */
async function invUse(id,extra){const v=invOf(ME.uid),use=Object.assign({},v.use,{[id]:(+((v.use||{})[id])||0)+1}),patch=Object.assign({use},extra||{});
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});try{await upsert('picks/'+ME.uid,{inv:patch})}catch(_){}}
function bxChips(kind,id,b){
  if(!b||!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||(NOBET&&!b.fr))return '';
  const nb=invLeft(ME.uid,'t_boost'),ni=b.fr?0:invLeft(ME.uid,'t_insure');
  if(!b.bx&&!nb&&!ni)return '';
  const chip=(f,id2,label,n)=>`<button class="chip bx ${b.bx===f?'on':''}" data-act="bxSet" data-kind="${kind}" data-id="${esc(id)}" data-f="${f}" aria-pressed="${b.bx===f}" ${b.bx===f||n?'':'disabled'}>${label}${b.bx===f?' · on':` (${n})`}</button>`;
  return `<div class="bx-row">${chip('b','t_boost','+25% boost',nb)}${b.fr?'':chip('i','t_insure','Insurance',ni)}</div>`}
/* v356 (owner): Active picks, right under the token leaderboard on Pick ’em and Player props: every pick
   and over/under you have locked in that is not settled yet */
function activeCard(){
  if(!ME.uid||ME.mode==='guest')return '';
  const gm=gameMap(),dt=g=>g?g.d+(g.t||''):'9';
  const pk=Object.entries(frOnly(betsOf(ME.uid))).map(([id,b])=>({b,g:gm[id]})).filter(x=>x.g&&!gDone(x.g)).sort((a,b)=>dt(a.g)<dt(b.g)?-1:1);
  const pp=Object.values(frOnly(propsOf(ME.uid))).map(b=>({b,g:gm[b.g]})).filter(x=>propResult(x.b,gm)==='open').sort((a,b)=>dt(a.g)<dt(b.g)?-1:1);
  if(!pk.length&&!pp.length)return '';
  const pay=b=>{const st=+b.stake||0;return st+(st*b.odds-st)*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100)};
  const right=b=>b.fr?`<span class="bt-pay"><b>${frPts(b)} pts</b><small class="muted">if you’re right</small></span>`:`<span class="bt-pay"><b>${tk(pay(b))}</b><small class="muted">${tk(b.stake)} at ${(+b.odds).toFixed(2)}x</small></span>`;
  const pkRow=x=>{const t=x.b.s==='h'?x.g.h:x.g.a,o=x.b.s==='h'?x.g.a:x.g.h;
    return `<div class="bt-h"><span class="bt-pk">${slogo(t,22)}<span><b>${esc(t)} to win</b><small class="muted">${x.b.s==='h'?'vs':'at'} ${esc(o)} · ${esc(fmtDate(x.g.d))}${started(x.g)?' · locked':''}</small></span></span>${right(x.b)}</div>`};
  const ppRow=x=>{const p=pByKey(x.b.k),M=PP_MK[x.b.m]||{l:x.b.m||''},g=x.g;
    return `<div class="bt-h"><span class="bt-pk">${slogo(p?p.school:'',22)}<span><b>${esc(p?p.name:'Player')} ${x.b.s==='o'?'Over':'Under'} ${fmtN(+x.b.line)}</b><small class="muted">${esc(M.l)}${g?' · '+esc(abbr(g.a))+' at '+esc(abbr(g.h))+' · '+esc(fmtDate(g.d)):''}${g&&started(g)?' · locked':''}</small></span></span>${right(x.b)}</div>`};
  const par=Object.values(frOnly(parlOf(ME.uid))).filter(b=>parlResult(b,gm)==='open');
  const parRow=b=>{const st=+b.stake||0,pot=st+(st*b.odds-st)*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100);
    return `<div class="bt-h"><span class="bt-pk"><span><b>${b.legs.length}-pick parlay</b><small class="muted">${b.legs.map(l=>esc(lastN((pByKey(l.k)||{}).name))+' '+(l.s==='o'?'O':'U')+' '+fmtN(+l.line)).join(' · ')}</small></span></span><span class="bt-pay"><b>${tk(pot)}</b><small class="muted">${tk(st)} at ${(+b.odds).toFixed(2)}x</small></span></div>`};
  const n=pk.length+pp.length+par.length,wag=[...pk,...pp,...par].reduce((t,x)=>t+(+(x.b||x).stake||0),0);
  /* v457: compact; first 3 rows, the rest behind one button */
  const all=[...pk.map(x=>[pkRow(x),'Pick ’em']),...pp.map(x=>[ppRow(x),'Player Props']),...par.map(b=>[parRow(b),'Parlays'])],cap=UI.apOpen?all.length:3;
  let last='',body='';all.slice(0,cap).forEach(([h,l])=>{if(l!==last){body+=`<div class="act-l">${l} <span class="muted">${all.filter(y=>y[1]===l).length}</span></div>`;last=l}body+=h});
  return `<section class="card bt-mine act-picks${n?'':' act-0'}"><div class="qh"><h3>Active picks</h3><span class="muted">${n?`${n} open${wag?` · ${tk(wag)} wagered`:''}`:'None open'}</span></div>${n?body+(all.length>3?`<button type="button" class="btn sm ghost bt-more" data-act="apMore">${UI.apOpen?'Show less':'Show all '+all.length+' picks'}</button>`:''):''}</section>`;
}
/* Minigame headers (owner, Dec 14): each game opens on its own stadium art instead of a plain box title. */
const MG_ART=(()=>{const lamp=x=>`<g transform="translate(${x} 14)"><rect x="-15" y="0" width="30" height="13" rx="2" fill="#0d1a33"/>${[-9,0,9].map(d=>`<circle cx="${d}" cy="4" r="2.6" fill="#fff6d5"/><circle cx="${d}" cy="10" r="2.6" fill="#fff6d5"/>`).join('')}<path d="M0 13v16" stroke="#0d1a33" stroke-width="3"/><path d="M-13 13L-44 120H44L13 13z" fill="#fff6d5" opacity=".06"/></g>`;
  const turf='<path d="M0 98H360V128H0z" fill="#14532d"/><path d="M0 98H360" stroke="#eef3fb" stroke-width="2" opacity=".7"/>'+[30,90,150,210,270,330].map(x=>`<path d="M${x} 98L${180+(x-180)*1.5} 128" stroke="#eef3fb" stroke-width="1.5" opacity=".35"/>`).join('');
  const ball=(x,y,a,s)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><ellipse rx="15" ry="9" fill="#9a4a24"/><path d="M-6 0H6M-3 -3V3M0 -3V3M3 -3V3" stroke="#fff" stroke-width="1.4"/></g>`;
  const card=(a,c,t)=>`<g transform="translate(294 150) rotate(${a})"><rect x="-24" y="-130" width="48" height="68" rx="5" fill="#0b1730" stroke="${c}" stroke-width="2.5"/><rect x="-19" y="-125" width="38" height="12" rx="2" fill="${c}"/><text y="-84" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="900" font-size="22" fill="#eef3fb">${t}</text></g>`;
  const dig=(x,t,c)=>`<text x="${x}" y="82" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="900" font-size="52" fill="${c}">${t}</text>`;
  return {
   fg:lamp(150)+lamp(330)+turf+'<g stroke="#ffc23d" stroke-width="5" fill="none" stroke-linecap="round"><path d="M262 110V76"/><path d="M230 26V76H294V26"/></g>'+'<path d="M112 106Q180 4 252 44" stroke="#eef3fb" stroke-width="2" stroke-dasharray="2 8" fill="none" opacity=".75"/>'+ball(258,48,-18,1),
   hoop:lamp(150)+lamp(330)+'<path d="M0 104H360V128H0z" fill="#8a5a2b"/><rect x="232" y="22" width="68" height="46" rx="3" fill="none" stroke="#eef3fb" stroke-width="3"/><ellipse cx="266" cy="68" rx="22" ry="5" fill="none" stroke="#ff8a4c" stroke-width="4"/><path d="M246 70l8 24h24l8-24M256 72l4 22M276 72l-4 22" stroke="#eef3fb" stroke-width="1.5" fill="none" opacity=".8"/><path d="M128 110Q190 -6 258 50" stroke="#eef3fb" stroke-width="2" stroke-dasharray="2 8" fill="none" opacity=".75"/><circle cx="262" cy="50" r="11" fill="#e8731f"/><path d="M251 50h22M262 39v22" stroke="#3b1c05" stroke-width="1.4"/>',
   sim:lamp(318)+turf+'<path d="M206 98v-6M316 98v-6" stroke="#3a4a6b" stroke-width="6"/><rect x="180" y="24" width="162" height="70" rx="6" fill="#02060f" stroke="#3a4a6b" stroke-width="3"/>'+dig(218,'10','#ffc23d')+dig(262,'-','#93a3bf')+dig(306,'0','#eef3fb'),
   rc:lamp(150)+lamp(330)+turf+'<g transform="translate(266 66)"><ellipse cy="14" rx="40" ry="34" fill="none" stroke="#c98a12" stroke-width="13"/><ellipse cy="11" rx="40" ry="34" fill="none" stroke="#ffc23d" stroke-width="9"/><path d="M-34 -22L-20 -42H20L34 -22L20 -6H-20z" fill="#ffc23d" stroke="#fff1c4" stroke-width="2"/><path d="M-20 -26L-10 -35H10L20 -26L10 -16H-10z" fill="#3d7bff" stroke="#cfe0ff" stroke-width="1.5"/></g><path d="M314 24l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff"/>',
   draw:lamp(330)+turf+card(-24,'#ff8a4c','QB')+card(-12,'#35d0b5','RB')+card(24,'#9aa8bf','DEF')+card(12,'#c690ff','TE')+card(0,'#6fa8ff','WR')}})();
const mgHd=(k,title,extra)=>`<div class="mgh mgh-${k}"><svg viewBox="0 0 360 128" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${MG_ART[k]}</svg><h3>${title}</h3>${extra||''}</div>`;
const mgPrz=(label,won,top=50)=>`<div class="mg-prz" role="group" aria-label="${label}"><small>${label}</small><ul><li class="p1"><b>1st</b><span>${esc(PACKS.player.n)}</span></li><li><b>2nd–3rd</b><span>${esc(PACKS.rookie.n)}</span></li><li><b>Top ${top}%</b><span>+${LB_TOK} tokens</span></li></ul>${won?'<a href="#shop">You have a prize waiting</a>':''}</div>`;
function mgBoard(title,rows,empty,sub){
  if(!rows.length)return `<section class="card bt-board"><div class="qh"><h3>${title}</h3></div><p class="muted">${empty||'No one is on the board yet. Lock in a pick to be first.'}</p></section>`;
  const shown=Math.min(rows.length,3+10*(+UI.mgN||0)),more=shown>=rows.length&&rows.length>3,top=rows.slice(0,shown),meI=rows.findIndex(x=>x.u===ME.uid),line=(x,i)=>{const bn=eqOf(x.u,'banner');return `<div class="bt-h ${x.u===ME.uid?'me':''} ${bn?'bn bn-row '+bn:''}" style="${bn?cosStyle(bn):''}"><span><span class="rk">${i+1}</span> <b>${nmC(x.u,esc(nm(x.u)))}${x.u===ME.uid?' (you)':''}</b></span>${x.h||'<b>'+x.v+'</b>'}</div>`};
  return `<section class="card bt-board${title==='Token leaderboard'?' tk-board':''}"><div class="qh"><h3>${title}</h3></div>${sub?`<p class="muted tk-sub">${sub}</p>`:''}${top.map(line).join('')}${shown<rows.length&&meI>=shown?`<div class="bt-gap muted">···</div>${line(rows[meI],meI)}`:''}${rows.length>3?`<button class="btn sm ghost bt-more" data-act="mgMore" ${more?'data-reset="1"':''}>${more?'Show less':'Show more ('+Math.min(10,rows.length-shown)+')'}</button>`:''}</section>`;
}
const n1=v=>Math.round(v);
function resCard(hist,label){
  if(!hist.length)return '';
  const more=!!UI.mgRes,L=more?hist:hist.slice(0,5);
  return `<details class="card bt-res"${UI.resOpen?' open':''}><summary data-act="resTgl"><h3>Your results</h3><span>${hist.length}</span></summary>${L.map(x=>{const ps=x.b.s==='h'?x.g.hs:x.g.as,os=x.b.s==='h'?x.g.as:x.g.hs;
    return `<div class="bt-r ${x.res}"><b>${label(x)}</b><small class="muted">${ps}-${os}</small><b class="d">${x.b.fr?frRes(x.b,x.res):x.res==='won'?'+'+n1(x.b.stake*(x.b.odds-1)):x.res==='push'?'Push':'-'+n1(x.b.stake)}</b></div>`}).join('')}${hist.length>5?`<button class="btn sm ghost bt-more" data-act="mgRes">${more?'Show less':'Show all ('+hist.length+')'}</button>`:''}</details>`;
}
/* only weeks that still have games to play get a section; finished weeks live in Your results */
function wkOrder(arr){return [...new Set(arr.filter(g=>!gDone(g)).map(g=>g.w))].sort((a,b)=>a-b)}
function recordCard(results,pts){
  const n=results.length,w=results.filter(x=>x==='won').length,l=results.filter(x=>x==='lost').length,dec=w+l,pct=dec?Math.round(w/dec*100):null,open=results.filter(x=>x==='open').length;
  if(!dec)return '';
  return `<section class="card bt-rec">${NOBET?`<div class="bt-rc"><b>${pts||0}</b><small>Points</small></div>`:`<div class="bt-rc"><b>${n}</b><small>Predicted</small></div>`}<div class="bt-rc bt-rc-wl${w?' on':''}"><b>${w}-${l}</b><small>Right-wrong</small></div><div class="bt-rc"><b>${pct===null?'-':pct+'%'}</b><small>${open?`Correct · ${open} open`:'Correct'}</small></div></section>`;
}
/* only the next week of games is drawn at first (a basketball season is ~1,400 games, far too many for a phone),
   and Show more adds the following week each time */
function pkWeeksHTML(list,card,nextW){
  if(BBPP){const ds=[...new Set(list.filter(g=>!gDone(g)).map(g=>g.d))].sort();return ds.map(d=>{const L=list.filter(g=>g.d===d&&!gDone(g));return `<div class="qh"><h3>${esc(dayLab(d))}</h3><span class="muted">${L.length} ${L.length===1?'game':'games'}${d===ds[0]&&!NOBET?', odds set by Varsity':''}</span></div><div class="gm-grid">${L.map(card).join('')}</div>`}).join('')+(NOBET?'<p class="muted pk-note">Pick ’em covers today and the next 2 days. A pick is final once you lock it in.</p>':'<p class="muted pk-note">Pick ’em covers today and the next 2 days. Odds can shift if team news or scores change before tip-off; a pick you lock in keeps its odds.</p>')}
  const ws=wkOrder(list),shown=UI.bf.w?ws:ws.slice(0,UI.pkWeeks||1),rest=ws.slice(shown.length).reduce((t,w)=>t+list.filter(g=>g.w===w).length,0);
  return shown.map(w=>{const L=list.filter(g=>g.w===w);return `<div class="qh"><h3>Week ${w} pick ’em</h3><span class="muted">${L.length} games${w===nextW&&!NOBET?', odds set by Varsity':''}</span></div><div class="gm-grid">${L.map(card).join('')}</div>`}).join('')
    +(rest?`<button class="btn ghost bt-more pk-more" data-act="pkMoreW">Show more games (${fmtK(rest)} left)</button>`:'');
}
function picksHTML(){
  const gs=(GAMES&&GAMES.games)||[],today=TODAY();
  const open=gs.filter(g=>!gDone(g)),nextW=open.length?Math.min(...open.map(g=>g.w)):null;
  const mine0=ME.uid?betsOf(ME.uid):{};
  const list=gs.filter(g=>bbWin(g)&&(!gDone(g)||mine0[gid(g)])&&(gDone(g)||bfOK(g))).sort((a,b)=>(a.w-b.w)||(a.d<b.d?-1:a.d>b.d?1:0)||(a.dv||'').localeCompare(b.dv||'')||a.h.localeCompare(b.h));
  const none=!list.some(g=>!gDone(g))&&!(UI.bf.dv||UI.bf.w||UI.bf.sc||UI.bf.d);
  const can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly',mine=betsOf(ME.uid),gm=gameMap();
  const bal=ME.uid?bank(ME.uid):TOK0;
  const staked=Object.entries(mine).reduce((a,[id,b])=>a+(betResult(b,gm[id])==='open'?+b.stake||0:0),0);
  const avail=Math.round((bal-0)*100)/100;
  const bankCard=`<section class="card bt-bank"><div><span class="lbl">Your tokens</span><div class="bt-n">${coinIc(ME.uid)}${Math.round(avail)}</div></div><div class="muted">Everyone starts with ${TOK0}. ${staked?`${tk(staked)} are riding on open picks. `:''}Pick the winners, a right pick pays your stake times the odds, a wrong one loses the stake.</div></section>`;
  const card=g=>{
    const id=gid(g),o=oddsFor(g),b=mine[id],locked=started(g)||gDone(g),res=b?betResult(b,g):'open',ui=UI.pk[id]||{},side=ui.s||(b&&b.s)||'',stake=ui.stake||(b&&b.stake)||5;
    const btn=(sd,n)=>{const odd=o[sd],pr=Math.round((sd==='h'?o.ph:1-o.ph)*100);
      return `<button class="bt-t ${side===sd?'on':''} ${b&&b.s===sd?'saved':''}" data-act="pkSide" data-g="${esc(id)}" data-s="${sd}" ${locked||b||!can?'disabled':''}>${slogo(n,28)}<b>${esc(n)}</b>${NOBET?'':`<span class="bt-o">${odd.toFixed(2)}x</span>`}<small>${pr}% to win</small>${ME.uid?cardTag(ME.uid,'tc:'+n):''}</button>`};
    const od=side?o[side]:0,room=avail+(b?+b.stake:0);
    let foot='';
    if(!ME.uid||ME.mode==='guest')foot='<p class="muted">Log in to play Pick ’em.</p>';
    else if(b&&NOBET&&!b.fr)foot=`<p class="muted">You picked ${esc(b.s==='h'?g.h:g.a)} on the website.</p>`;
    else if(b&&b.fr)foot=gDone(g)?`<p class="bt-fin ${res}"><b>${res==='won'?'Correct':res==='lost'?'Wrong':'Push'}</b> · Final ${esc(g.a)} ${g.as}, ${esc(g.h)} ${g.hs} · ${frRes(b,res)}</p>`:`<p class="muted">Locked in: ${esc(b.s==='h'?g.h:g.a)} for ${frPts(b)} points.</p>`;
    else if(ME.mode==='readonly')foot=b?`<p class="muted">Picked ${esc(b.s==='h'?g.h:g.a)} for ${tk(b.stake)}.</p>`:'';
    else if(gDone(g)&&b)foot=`<p class="bt-fin ${res}"><b>${res==='won'?'Correct':res==='lost'?'Wrong':'Push'}</b> · Final ${esc(g.a)} ${g.as}, ${esc(g.h)} ${g.hs} · ${res==='won'?'+'+tk(b.stake*(b.odds-1)):res==='push'?'stake back':'-'+tk(b.stake)}</p>`
    else if(locked||b)foot=b?`<p class="muted">Locked in: ${esc(b.s==='h'?g.h:g.a)} for ${tk(b.stake)} to win ${tk(b.stake*b.odds)}.</p>`:'<p class="muted">Pick ’em is closed for this game.</p>';
    else if(side&&NOBET)foot='<p class="muted">A right pick scores '+PICK_PTS+' points.</p>';
    else if(side){
      const chips=[5,10,25,50].filter(v=>v<=room);
      foot=`<div class="bt-stk"><span class="muted">Wager</span>${chips.map(v=>`<button class="chip" data-act="pkStake" data-g="${esc(id)}" data-v="${v}" aria-pressed="${stake===v}">${v}</button>`).join('')}${room>=1?`<button class="chip allin" data-act="pkStake" data-g="${esc(id)}" data-v="${Math.floor(room)}" aria-pressed="${stake===Math.floor(room)}">All in</button>`:''}<input class="bt-amt" type="number" min="1" max="${Math.floor(room)}" step="1" inputmode="numeric" value="${Math.floor(stake)}" data-k="pk" data-g="${esc(id)}" data-o="${od}" data-room="${Math.floor(room)}" aria-label="Wager amount in tokens"></div>
      <div class="bt-go"><span>Win <b>${tk(Math.min(stake,room)*od)}</b></span></div>`}
    else foot=b?`<p class="muted">Your pick: ${esc(b.s==='h'?g.h:g.a)} for ${tk(b.stake)}.</p>`:'<p class="muted">Tap a team to pick the winner.</p>';
    if(b&&!locked)foot+=bxChips('pk',id,b);else if(b&&b.bx&&(!NOBET||b.fr))foot+=`<p class="bx-tag">${b.bx==='b'?'+25% boost':'Insured'}</p>`;
    if(b&&b.cb&&(!NOBET||b.fr))foot+=`<p class="bx-tag cbx">Card boost +${b.cb}% ${b.fr?'points':'on winnings'}</p>`;else if(side&&!b&&!locked&&ME.uid&&cardPct(ME.uid,'tc:'+(side==='h'?g.h:g.a)))foot+=`<p class="bx-tag cbx">Your ${esc(side==='h'?g.h:g.a)} card adds +${cardPct(ME.uid,'tc:'+(side==='h'?g.h:g.a))}% ${NOBET?'points ':''}if it wins</p>`;
    return `<article class="gm bt-g ${res==='won'||res==='lost'?'res-'+res:''}"><div class="gm-h"><span>${esc(fmtDate(g.d))}</span>${g.dv?`<span class="gm-k p">${esc(g.dv)}</span>`:''}</div><div class="bt-row">${btn('a',g.a)}<span class="bt-at">at</span>${btn('h',g.h)}</div>${foot}</article>`};
  /* history and the board */
  const hist=Object.entries(frOnly(mine)).map(([id,b])=>({id,b,g:gm[id],res:betResult(b,gm[id])})).filter(x=>x.g&&x.res!=='open').sort((a,b)=>a.g.d<b.g.d?1:-1);
  const histCard=resCard(hist,x=>esc(x.b.s==='h'?x.g.h:x.g.a));
  /* v1009 (owner): games first; active picks and record below them, no leaderboard here */
  /* lock in everything at once */
  const staged=can?list.filter(g=>{const u=UI.pk[gid(g)],b=mine[gid(g)];return u&&u.s&&!started(g)&&!gDone(g)&&(!b||b.s!==u.s||(u.stake&&u.stake!==b.stake))}):[];
  const stakeOf=g=>{if(NOBET)return 0;const u=UI.pk[gid(g)],b=mine[gid(g)];return Math.floor(u.stake||(b&&b.stake)||5)};
  const need=staged.reduce((t,g)=>t+stakeOf(g)-(mine[gid(g)]?+mine[gid(g)].stake:0),0),over=NOBET?0:need-avail;
  const allBar=staged.length?`<section class="card bt-all"><div><b>${staged.length} ${staged.length===1?'pick':'picks'} ready</b><div class="muted">${over>0?`That is ${tk(need)}, and you have ${tk(avail)}. Lower some wagers to lock them in together.`:NOBET?`Each right pick scores ${PICK_PTS} points. A pick is final once you lock it in.`:`Wagering ${tk(need)} in total. Hit the button to save your picks.`}</div></div><div class="bt-go"><button class="btn" data-act="pkAll" ${over>0?'disabled':''}>${staged.length===1?'Lock in pick':'Lock in all '+staged.length}</button><button class="btn ghost" data-act="pkClear">Clear</button></div></section>`:'';
  return (none?'':bfBar())+allBar+(none?pausedHTML('No upcoming games to pick yet. New matchups show up here as they are set.'):list.length?pkWeeksHTML(list,card,nextW):`<p class="empty">${UI.bf.dv||UI.bf.w||UI.bf.sc?'No games match those filters. Try clearing them.':'No upcoming games to pick yet. New matchups show up here as they are set.'}</p>`)+activeCard()+recordCard(Object.entries(frOnly(mine)).map(([id,b])=>betResult(b,gm[id])),hist.reduce((t,x)=>t+(x.b.fr&&x.res==='won'?frPts(x.b):0),0))+histCard;
}
/* most anticipated: the best teams, closest to each other. Upcoming games first, then the biggest finals. */
function anticipated(){
  const gs=((GAMES&&GAMES.games)||[]),r=ratings(),bbR=GAME_L==='Game'?ridgeRatings().r:null,R=bbR?(n=>(bbR[n]||0)):(n=>r[n]===undefined?1500:r[n]);   /* basketball: ridge ratings (last season's scoring until 20 games are final), so a day's best game is not decided by two results */
  const score=g=>bbR?((R(g.h)+R(g.a))/2-Math.abs(R(g.h)-R(g.a))*.1):(R(g.h)+R(g.a))/2-Math.abs(R(g.h)-R(g.a))*.4;
  /* v555 (owner: "fix the game of the week"): it picked Escondido Charter at Vincent Memorial (Division V-AA) over the Open Division game, because small-division teams pile up rating points against each other.
     Now: only the next week with games, and in the playoffs the highest division comes first (Open, then I, II, ...); the rating score only breaks ties. */
  const DV=['Open Division','Division I','Division II','Division III','Division IV','Division V','Division V-AA','Division VI'],dvr=g=>{const i=DV.indexOf(g.dv||'');return i<0?(g.dv?DV.length:DV.length+1):i};
  /* v570 (owner): basketball has a Game of the DAY: the best game on the next day that still has an unfinished game (so a new one every day there are games) */
  const kf=GAME_L==='Game'?(g=>g.d):(g=>g.w),all=gs.filter(g=>!gDone(g)&&(GAME_L!=='Game'||g.d>=TODAY())),w0=all.length?all.reduce((m,g)=>kf(g)<m?kf(g):m,kf(all[0])):0;
  const up=all.filter(g=>kf(g)===w0).sort((a,b)=>dvr(a)-dvr(b)||score(b)-score(a)).concat(all.filter(g=>kf(g)!==w0).sort((a,b)=>(kf(a)<kf(b)?-1:kf(a)>kf(b)?1:0)||dvr(a)-dvr(b)||score(b)-score(a)));
  return up;
}
function anticipatedHTML(){
  const list=anticipated();
  if(!list.length)return'<p class="empty">No upcoming games yet. New matchups show up here as they are set.</p>';
  const g=list[0],o=oddsFor(g),pa=Math.round((1-o.ph)*100),ph=100-pa;
  const side=(n,p,fav)=>`<div class="gotw-t ${fav?'fav':''}">${slogo(n,58)}<b>${tlk(n)}</b><span>${p}%</span></div>`;
  return `<div class="qh"><h2 class="h-sec">Game of the ${GAME_L==='Game'?'Day':'Week'}</h2></div>
    <section class="card gotw"><div class="gm-h"><span>${esc(fmtDate(g.d)+(g.time?' · '+g.time:''))}</span>${g.dv?`<span class="gm-k p">${esc(g.dv)}</span>`:g.k==='P'?'<span class="gm-k p">Playoffs</span>':''}</div>
      <div class="gotw-row">${side(g.a,pa,pa>ph)}<span class="gotw-at">at</span>${side(g.h,ph,ph>=pa)}</div>
      <div class="gotw-bar" aria-label="Win chances"><i style="width:${pa}%"></i></div>
      <p class="muted">${g.dv?'The top playoff game this week: the highest division on the schedule.':(GAME_L==='Game'?'The closest, highest-rated matchup of the day, by Varsity’s team ratings.':'The closest, highest-rated matchup this week, by Varsity’s team ratings.')}</p></section>`;
}
/* ---------- Simulate: build the best team you can ---------- */
const SIM_RESPINS=5;
/* 10-0 team rules version: v2 = 12 players (2 DL, 2 LB, 2 DB). Bests from older 17-player teams don't count. */
const SIM_V=2,simRec=u=>{const r=(S.picks[u]||{}).sim||{};return r.v===SIM_V?r:{}};
const SIM_SLOTS=[
  {k:'QB',label:'QB',elig:['QB']},{k:'RB',label:'RB',elig:['RB']},{k:'WR1',label:'WR',elig:['WR']},{k:'WR2',label:'WR',elig:['WR']},
  {k:'TE',label:'TE',elig:['TE']},{k:'FLEX',label:'FLEX',elig:['RB','WR','TE']},
  ...[1,2].map(n=>({k:'DB'+n,label:'DB',elig:['DEF'],sub:['DB']})),
  ...[1,2].map(n=>({k:'LB'+n,label:'LB',elig:['DEF'],sub:['LB']})),
  ...[1,2].map(n=>({k:'DL'+n,label:'DL',elig:['DEF'],sub:['DL']}))];
/* formation spots, as [left %, top %] on the field. Offense and defense each get a full field of their own. */
const SIM_POS={WR1:[11,40],TE:[72,40],WR2:[90,40],FLEX:[30,57],QB:[50,64],RB:[50,87],
  DL1:[30,62],DL2:[70,62],LB1:[22,37],LB2:[78,37],DB1:[30,12],DB2:[70,12]};
const SIM_UNIT=k=>['QB','RB','WR1','WR2','TE','FLEX'].includes(k)?'off':'def';
const SIM_COL={QB:'#E65B28',RB:'#079B82',WR:'#2868E8',TE:'#9655D8',FLEX:'#E8A317',DB:'#22A6D9',LB:'#E0455B',DL:'#7FB432'};
const simKey=p=>((p.name||'')+'|'+(p.school||'')).toLowerCase();
/* v584 (owner): basketball's 82-0 must be playable from day one. A player with fewer than 2 games this season is counted as if his missing games (up to 2) were last season's average (BB_PST), so everyone with last-season stats can be drawn. */
const simPr=p=>{const r=(window.BB_PST||{})[p.key];return r&&r[4]>=8?r:null},simPf=p=>{const r=simPr(p);return r?r[0]+1.2*r[1]+1.5*r[2]:0};
const simOk=p=>agg(p,'season').n>=(GAME_L==='Game'?1:2);   /* v612 (owner): 82-0 only deals players with a real 2026-27 stat line (basketball: 1+ game); no more last-season fill-ins */
const simTot=p=>{const a=agg(p,'season');return GAME_L==='Game'&&a.n<2&&simPr(p)?a.v+(2-a.n)*simPf(p):a.v};
/* points per game: the 10-0 leaderboard ranks teams by the players' combined PPG (owner, Nov 6), so games played don't decide it */
const simPPG=p=>{const a=agg(p,'season');if(GAME_L==='Game'&&a.n<2&&simPr(p))return simTot(p)/2;return a.n?a.v/a.n:0},teamPPG=c=>c.reduce((t,k)=>t+(pByKey(k)?simPPG(pByKey(k)):0),0);
const simPool=(slot,ex)=>players().filter(p=>p.mp&&mgOk(p)&&!ex.has(simKey(p))&&slotOk(slot,p)&&simOk(p));
/* the best team that could have been drawn: top player at each spot, FLEX goes to the best one left over */
function simBest(){
  const by=(pos,sub)=>{const seen=new Set();return players().filter(p=>p.mp&&mgOk(p)&&p.pos===pos&&(!sub||p.sub===sub)&&agg(p,'season').n>=2).sort((a,b)=>simTot(b)-simTot(a)).filter(p=>{const k=simKey(p);if(seen.has(k))return false;seen.add(k);return true})};
  const QB=by('QB'),RB=by('RB'),WR=by('WR'),TE=by('TE'),DB=by('DEF','DB'),LB=by('DEF','LB'),DL=by('DEF','DL');
  const pick=[['QB',QB[0]],['RB',RB[0]],['WR',WR[0]],['WR',WR[1]],['TE',TE[0]],...[0,1,2,3].map(n=>['DB',DB[n]]),...[0,1,2].map(n=>['LB',LB[n]]),...[0,1,2,3].map(n=>['DL',DL[n]])];
  const fx=[RB[1],WR[2],TE[1]].filter(Boolean).sort((a,b)=>simTot(b)-simTot(a))[0];
  pick.splice(5,0,['FLEX',fx]);
  const list=pick.filter(x=>x[1]).map(([l,p])=>({l,p}));
  return {list,total:list.reduce((t,x)=>t+simTot(x.p),0)};
}
function simStart(daily){
  const ex=new Set(),c=[],rg=daily?fgSeed(hash('sim|'+FG_SPORT+'|'+TODAY())):null;
  for(const sl of SIM_SLOTS){const pool=simPool(sl,ex);if(!pool.length){say('Not enough players to build a team yet');return}
    const p=pool[rg?Math.floor(rg()*pool.length):fcRnd(pool.length)];ex.add(simKey(p));c.push(p.key)}
  UI.simSeenDef=false;UI.simTab='off';
  UI.sim={c,left:{off:SIM_RESPINS,def:SIM_RESPINS},done:false,seen:[...ex],flip:'deal',res:null,daily:!!daily};render();
  setTimeout(()=>{if(UI.sim&&UI.sim.flip==='deal'){UI.sim.flip=null;render()}},1200);   /* v525 (owner): faster deal and respin flips, respin stays clickable while cards turn */
}
function simRespin(i){
  const m=UI.sim;if(!m)return;const u=SIM_UNIT(SIM_SLOTS[i].k);if(m.done||m.left[u]<1||(m.fl&&m.fl[i]))return;
  const ex=new Set(m.seen),pool=simPool(SIM_SLOTS[i],ex);if(!pool.length){say('No new players to draw at that spot');return}
  const rs=(m.rs=m.rs||{});rs[i]=(rs[i]||0)+1;const p=pool[m.daily?Math.floor(fgSeed(hash('simr|'+FG_SPORT+'|'+TODAY()+'|'+i+'|'+rs[i]))()*pool.length):fcRnd(pool.length)];m.c[i]=p.key;m.seen.push(simKey(p));m.left[u]--;if(m.flip==='deal')m.flip=null;(m.fl=m.fl||{})[i]=1;render();
  setTimeout(()=>{if(UI.sim&&UI.sim.fl&&UI.sim.fl[i]){delete UI.sim.fl[i];render()}},450);
}
async function simFinish(go){
  const m=UI.sim;if(!m||m.done)return;
  const total=m.c.reduce((t,k)=>t+(pByKey(k)?simTot(pByKey(k)):0),0),b=simBest(),max=b.total||1;
  /* how a random, no-respin draw does, so the grade means something */
  const pools=SIM_SLOTS.map(sl=>simPool(sl,new Set()).map(simTot)),N=400;let beat=0,sm=0,sq=0;
  for(let n=0;n<N;n++){let t=0;for(const pl of pools)if(pl.length)t+=pl[fcRnd(pl.length)];if(t<total)beat++;sm+=t;sq+=t*t}
  const mean=sm/N,sd=Math.sqrt(Math.max(1,sq/N-mean*mean));
  m.done=true;m.res={total,max,pct:Math.min(1,total/max),beat:beat/N,best:b,mean,sd};if(go){m.stage='pick';UI.simQ='';UI.simSel=''}render();if(go)window.scrollTo(0,0);
  if(ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'){
    if(m.daily)dgScore('sim',total);
    const old=simRec(ME.uid);
    const ppg=Math.round(teamPPG(m.c)*10)/10;
    await act(()=>upsert('picks/'+ME.uid,{sim:{v:SIM_V,best:Math.max(+old.best||0,Math.round(total*10)/10),bppg:Math.max(+old.bppg||0,ppg),lppg:ppg,runs:(+old.runs||0)+1,last:Math.round(total*10)/10,max:Math.round(max*10)/10,at:NOW()}}),'Team saved');render()}
}
/* the field: end zone with the Varsity wordmark and goal posts, mowed stripes, yard lines, hash marks, yard numbers with arrows,
   the line of scrimmage, the first-down line, and the opposite unit shown as faint markers */
function simField(tab){
  const W=400,H=520,Y0=56,YD=11,los=Math.round(H*(tab==='off'?.46:.62)),fd=los-110;
  const F="font-family=\"'Barlow Condensed','Arial Narrow',sans-serif\"";
  let g=`<defs><linearGradient id="sfEz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12307c"/><stop offset="1" stop-color="#0b2057"/></linearGradient>
    <pattern id="sfHatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="14" fill="#fff" fill-opacity=".05"/></pattern>
    <radialGradient id="sfVig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
    <linearGradient id="sfLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="sfGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .5 0"/></filter>
    <filter id="sfGlow" x="-10%" y="-400%" width="120%" height="900%"><feGaussianBlur stdDeviation="3"/></filter></defs>
    <rect width="${W}" height="${H}" fill="#175a2d"/>`;
  for(let k=0;k<9;k++)g+=`<rect x="0" y="${Y0+k*55}" width="${W}" height="55" fill="${k%2?'#16572b':'#1c6c37'}"/>`;
  g+=`<rect x="0" y="0" width="14" height="${H}" fill="#000" fill-opacity=".28"/><rect x="386" y="0" width="14" height="${H}" fill="#000" fill-opacity=".28"/>`;
  g+=`<rect x="14" y="0" width="372" height="${Y0}" fill="url(#sfEz)"/><rect x="14" y="0" width="372" height="${Y0}" fill="url(#sfHatch)"/>`;
  g+=`<text x="200" y="39" text-anchor="middle" ${F} font-weight="900" font-style="italic" font-size="32" letter-spacing="9" fill="#fff" fill-opacity=".92" stroke="#2F6BFF" stroke-width="1.2" paint-order="stroke">VARSITY</text>`;
  g+=`<image href="logo.png" x="24" y="10" width="36" height="36" opacity=".95"/><image href="logo.png" x="340" y="10" width="36" height="36" opacity=".95"/>`;
  g+=`<path d="M178 11V3M222 11V3M178 11H222M200 11V20" stroke="#FFD23D" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  for(let k=1;k<=8;k++){const y=Y0+k*55,ten=k%2===0;g+=`<line x1="14" x2="386" y1="${y}" y2="${y}" stroke="#fff" stroke-opacity="${ten?.85:.6}" stroke-width="${ten?2.4:1.8}"/>`}
  for(let yd=1;yd<=41;yd++){if(yd%5===0)continue;const y=Y0+yd*YD;g+=`<path d="M14 ${y}h8M378 ${y}h8M168 ${y}h10M222 ${y}h10" stroke="#fff" stroke-opacity=".5" stroke-width="1.3"/>`}
  [[10,166],[20,276],[30,386],[40,496]].forEach(([n,y])=>{
    g+=`<g fill="#fff" fill-opacity=".78" ${F} font-weight="900" font-size="26" text-anchor="middle"><text transform="translate(58 ${y}) rotate(90)" dominant-baseline="middle">${n}</text><text transform="translate(342 ${y}) rotate(-90)" dominant-baseline="middle">${n}</text><path d="M58 ${y-30}l-6 10h12z"/><path d="M342 ${y-30}l-6 10h12z"/></g>`});
  g+=`<line x1="14" x2="386" y1="56" y2="56" stroke="#fff" stroke-width="3.4"/><line x1="14" x2="14" y1="0" y2="${H}" stroke="#fff" stroke-width="3.4"/><line x1="386" x2="386" y1="0" y2="${H}" stroke="#fff" stroke-width="3.4"/><line x1="14" x2="386" y1="1.5" y2="1.5" stroke="#fff" stroke-width="3"/>`;
  g+=`<rect x="14" y="${los-1.5}" width="372" height="3" fill="#4B86FF" filter="url(#sfGlow)"/><rect x="14" y="${los-1.5}" width="372" height="3" fill="#8DB4FF"/><rect x="18" y="${los-9}" width="36" height="18" rx="9" fill="#2F6BFF"/><text x="36" y="${los+4}" text-anchor="middle" ${F} font-weight="800" font-size="12" letter-spacing="1.5" fill="#fff">LOS</text>`;
  if(tab==='off')g+=`<rect x="14" y="${fd-1.5}" width="372" height="3" fill="#FFD23D" filter="url(#sfGlow)"/><rect x="14" y="${fd-1.5}" width="372" height="3" fill="#FFD23D"/><rect x="346" y="${fd-9}" width="36" height="18" rx="9" fill="#FFD23D"/><text x="364" y="${fd+4}" text-anchor="middle" ${F} font-weight="800" font-size="12" letter-spacing="1.5" fill="#241a00">1ST</text>`;
  const dot=(x,y,t,c)=>`<circle cx="${x}" cy="${y}" r="9.5" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-opacity=".7" stroke-width="1.4" stroke-dasharray="3 2.4"/><text x="${x}" y="${y+3.6}" text-anchor="middle" ${F} font-weight="800" font-size="10" fill="#fff" fill-opacity=".8">${t}</text>`;
  if(tab==='off'){[160,180,200,220,240].forEach(x=>g+=dot(x,los+11,'OL','#fff'))}
  else{[160,180,200,220,240].forEach(x=>g+=dot(x,los+36,'OL','#FF9DB0'));g+=dot(200,los+78,'QB','#FF9DB0')+dot(200,los+118,'RB','#FF9DB0')+dot(48,los+36,'WR','#FF9DB0')+dot(352,los+36,'WR','#FF9DB0')+dot(272,los+36,'TE','#FF9DB0')}
  g+=`<rect width="${W}" height="${H}" fill="url(#sfLight)"/><rect width="${W}" height="${H}" filter="url(#sfGrain)" opacity=".30" style="mix-blend-mode:multiply"/><rect width="${W}" height="${H}" fill="url(#sfVig)"/>`;
  return `<svg class="sb-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
}

/* ---- play a season as a school ---- */
const SIM_PO=['Round of 16','Quarterfinal','Semifinal','Final'],SIM_GAMES=10;
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
const SIM_SD=22;
function simScore(mu){
  let ms=Math.round(mu+SIM_SD*gauss());if(ms===0)ms=mu>=0?1:-1;
  const tot=Math.max(18,Math.min(84,Math.round(44+8*gauss())));
  let a,b;
  if(ms>0){b=Math.max(0,Math.round((tot-ms)/2));a=b+ms}else{a=Math.max(0,Math.round((tot+ms)/2));b=a-ms}
  return [a,b];
}
const simSchools=()=>{const R=ridgeRatings(),set=new Set();((GAMES&&GAMES.games)||[]).forEach(g=>{set.add(g.h);set.add(g.a)});return [...set].sort((a,b)=>(R.r[b]||0)-(R.r[a]||0))};
function simRun(school){
  const m=UI.sim;if(!m||!m.res||m.season)return;   /* one season per team */
  const R=ridgeRatings(),z=(m.res.total-m.res.mean)/(m.res.sd||1),bonus=Math.max(-8,Math.min(16,z*4.5)),K=ATS_K;
  const mine=R.r[school]||0;let W=0,L=0,PF=0,PA=0;
  /* always a 10-game regular season: the school's real regular-season games (playoff games left out), and any open weeks
     filled with the closest-rated schools it did not play */
  const sched=((GAMES&&GAMES.games)||[]).filter(g=>(g.h===school||g.a===school)&&g.k!=='P'&&g.w<=11).sort((a,b)=>(a.w-b.w)||(a.d<b.d?-1:a.d>b.d?1:0))
    .slice(0,SIM_GAMES).map(g=>({w:g.w,opp:g.h===school?g.a:g.h,home:g.h===school}));
  if(sched.length<SIM_GAMES){const used=new Set([school,...sched.map(x=>x.opp)]),weeks=new Set(sched.map(x=>x.w));
    const near=simSchools().filter(x=>!used.has(x)&&R.r[x]!=null).sort((a,b)=>Math.abs((R.r[a]||0)-mine)-Math.abs((R.r[b]||0)-mine));
    let wk=1,i=0;while(sched.length<SIM_GAMES&&i<near.length){while(weeks.has(wk))wk++;weeks.add(wk);sched.push({w:wk,opp:near[i++],home:sched.length%2===0,add:true})}
    sched.sort((a,b)=>a.w-b.w)}
  const games=sched.map(g=>{const {home,opp}=g,mu=K*(mine-(R.r[opp]||0)+(home?R.H:-R.H))+bonus,[a,b]=simScore(mu),win=a>b;
    W+=win?1:0;L+=win?0:1;PF+=a;PA+=b;return {w:g.w,opp,home,a,b,win,add:!!g.add}});
  const n=games.length,qual=n>0&&W>=Math.max(4,Math.ceil(n*.55));
  const po=[];let title=false,out=null;
  if(qual){
    const pool=simSchools().filter(x=>x!==school);const pick=[11,7,3,0].map(i=>pool[Math.min(i,pool.length-1)]);
    for(let r=0;r<4;r++){const opp=pick[r],mu=K*(mine-(R.r[opp]||0))+bonus,[a,b]=simScore(mu),win=a>b;po.push({round:SIM_PO[r],opp,a,b,win});if(!win){out=SIM_PO[r];break}}
    title=po.length===4&&po[3].win;
  }
  m.season={school,bonus,games,W,L,PF,PA,qual,po,title,out};m.stage='season';render();
  if(title)setTimeout(()=>simChamp(school,W,L),250);
}
