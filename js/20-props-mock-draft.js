/* owner Dec 13: tapping a card under Top Player Card Boosts goes to that player's game and opens his lines
   (team card: his team's game; duo: the first of the two players with a line; special card: its player) */
function tcGo(id){const pm=Object.values(propMap()),c=cardInfo(id)||{};
  const ks=id.startsWith('dc:')?duoKeys(id):id.startsWith('sc:')?[id.split(':')[2]]:id.startsWith('pc:')?[id.slice(3)]:[];
  const open=L=>L.find(x=>!started(x.game))||L[0];
  let x=null;for(const k of ks){x=open(pm.filter(y=>y.k===k));if(x)break}
  if(!x&&id.startsWith('tc:')&&c.school)x=open(pm.filter(y=>y.game.h===c.school||y.game.a===c.school));
  if(!x){say((c.name||'That card')+(id.startsWith('tc:')?' has no player lines right now.':' has no line right now.'));return}
  if(!ppDvOK(x.game))UI.bf.dv='';UI.ppG=gid(x.game);
  if(!id.startsWith('tc:')){UI.ppFull=x.k;UI.ppFullId=x.id;UI.ppAn=1;document.documentElement.classList.add('ppf-on')}
  render(true);if(id.startsWith('tc:')){const h=document.querySelector('.pp-gh');if(h)h.scrollIntoView({behavior:'smooth',block:'start'})}}
function advisorHTML(){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly')return '';
  const L=topCardsList(),N=Math.min(L.length,UI.tcN||3),more=L.length-N;
  const row=(x,i)=>{const c=cardInfo(x.id),R=RAR[x.r]||RAR.c;
    return `<li class="adv-r adv-go" style="--rc:${R.c}" data-act="tcGo" data-id="${esc(x.id)}" role="button" tabindex="0" aria-label="${esc(c.name)}: go to the game"><span class="adv-k">${i+1}</span><span class="adv-a">${x.id.startsWith('ac:')?achArt(x.id,58):cardArt(x.id,x.r,c.duo?72:58)}</span><div class="adv-i"><b>${esc(c.name)}</b><small style="color:${R.c}">${x.r==='x'?'Immortal':R.n}${c.spc?' · '+esc(SPEC[c.spc].n):c.duo?' Duo':c.team?' team card':''}</small><span class="adv-m">${esc(x.w)}</span></div><div class="adv-p"><b>${esc(x.t)}</b></div></li>`};
  const open=!!UI.tcOpen;   /* v580 (owner): Top Cards is a dropdown, closed until tapped */
  return `<section class="card adv"><button type="button" class="adv-dd adv-top" data-act="tcOpen" aria-expanded="${open}"><span><b>Top Player Card Boosts</b></span><i aria-hidden="true">${open?'▴':'▾'}</i></button>
    ${!open?'':L.length?`<ol class="adv-l">${L.slice(0,N).map(row).join('')}</ol>${L.length>3?`<button type="button" class="adv-dd" data-act="tcMore" aria-expanded="${more<=0}"><span>${more>0?'Show '+Math.min(5,more)+' more':'Hide the rest'}</span><i aria-hidden="true">${more>0?'▾':'▴'}</i></button>`:''}`:'<p class="muted">You have no cards yet. Open packs in the Shop to get some.</p>'}
    ${open?'<small class="muted adv-n">'+(NOBET?'Each card adds this much to your points when a pick it applies to is right.':'Each card adds this much to your winnings when you win a bet it applies to.')+' Best to worst.</small>':''}</section>`}
function propsHTML(){
  const gm=gameMap(),today=TODAY(),mine=propsOf(ME.uid||''),can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const bal=ME.uid?bank(ME.uid):TOK0,pm=propMap();
  const cands=propCands(),none=!cands.length;
  /* owner Dec 3: only a Division filter. Football shows the current/next week that still has lines; basketball is already limited to the next few days. */
  const dvC=cands.filter(x=>ppDvOK(x.game)),wkN=BBPP?0:Math.min(...(dvC.filter(x=>!started(x.game)).length?dvC.filter(x=>!started(x.game)):dvC).map(x=>x.game.w||99));
  const all=dvC.filter(x=>BBPP||(x.game.w||99)===wkN||UI.sl.legs[x.id]||mine[x.id]);
  const shown=all.slice(0,UI.ppN);
  const allBar=can?slipHTML(bal):'';
  const hist=Object.entries(frOnly(mine)).map(([id,b])=>({id,b,res:propResult(b,gm)})).filter(x=>x.res!=='open').sort((a,b)=>b.b.w-a.b.w);
  const more=!!UI.mgRes,HL=more?hist:hist.slice(0,5);
  const phist=Object.values(frOnly(parlOf(ME.uid||''))).map(b=>({b,res:parlResult(b,gm)})).filter(x=>x.res!=='open').sort((a,b)=>(+b.b.at||0)-(+a.b.at||0));
  const parRes=(more?phist:phist.slice(0,5)).map(x=>{const L=parlLegs(x.b,gm),hit=L.filter(y=>y.r==='won').length;
    return `<div class="bt-r ${x.res}"><b>${x.b.legs.length}-pick parlay: ${x.b.legs.map(l=>esc(lastN((pByKey(l.k)||{}).name))+' '+(l.s==='o'?'O':'U')+' '+fmtN(+l.line)).join(', ')}</b><small class="muted">${hit} of ${L.length} hit</small><b class="d">${x.res==='won'?'+'+n1(parlWin(x.b,gm)):x.res==='push'?'Push':'-'+n1(+x.b.stake||0)}</b></div>`}).join('');
  const histCard=(hist.length||phist.length)?`<details class="card bt-res"${UI.resOpen?' open':''}><summary data-act="resTgl"><h3>Your results</h3><span>${hist.length+phist.length}</span></summary>${parRes}${HL.map(x=>{const p=pByKey(x.b.k),a=propActual(x.b),M=PP_MK[x.b.m]||{l:x.b.m};
    return `<div class="bt-r ${x.res}"><b>${esc(p?p.name:'Player')} ${x.b.s==='o'?'Over':'Under'} ${fmtN(x.b.line)} ${esc(M.l.toLowerCase())}</b><small class="muted">${a===null?'no stats':fmtN(a)}</small><b class="d">${x.b.fr?frRes(x.b,x.res):x.res==='won'?'+'+n1(x.b.stake*(x.b.odds-1)):x.res==='push'?'Push':'-'+n1(x.b.stake)}</b></div>`}).join('')}${hist.length>5||phist.length>5?`<button class="btn sm ghost bt-more" data-act="mgRes">${more?'Show less':'Show all ('+(hist.length+phist.length)+')'}</button>`:''}</details>`:'';
  const board=Object.keys(S.picks).filter(u=>Object.keys(propsOf(u)).length).map(u=>{const r=Object.values(propsOf(u)).map(b=>propResult(b,gm));return {u,w:r.filter(x=>x==='won').length,l:r.filter(x=>x==='lost').length}}).filter(x=>x.w+x.l).sort((a,b)=>(b.w/(b.w+b.l))-(a.w/(a.w+a.l))||b.w-a.w);
  if(ME.uid&&ME.mode!=='guest'&&!board.some(x=>x.u===ME.uid))board.push({u:ME.uid,w:0,l:0});
  /* v1009 (owner): no leaderboard or active picks above the bets: the lines come first, your picks and record follow */
  let body='',ppPick='';
  if(none)body=pausedHTML('No player lines yet. They appear once the next games are set and players have three games of stats.');
  else if(!all.length)body='<p class="empty">No lines match that division. Try clearing the filter.</p>';
  else{
    /* v270: pick a game, then see that game's player lines (no long scroll through every line) */
    const gl=[],seen={};all.forEach(x=>{const id=gid(x.game);if(!seen[id]){seen[id]={id,g:x.game,n:0,ps:{},mine:0};gl.push(seen[id])}seen[id].n++;seen[id].ps[x.k]=1;if(mine[x.id]||UI.sl.legs[x.id])seen[id].mine++});
    gl.sort((a,b)=>(a.g.d+(a.g.t||KICK))<(b.g.d+(b.g.t||KICK))?-1:1);
    const glOpen=gl.filter(x=>!started(x.g)||x.mine),glAll=gl.slice();gl.length=0;gl.push(...(glOpen.length?glOpen:glAll));   /* v701: the fallback copy was taken after gl was emptied, so with every game started cur was undefined (crash on 'cur.id') */
    const myS=(myProfile()||{}).school,mine1=myS&&gl.find(x=>!started(x.g)&&(x.g.h===myS||x.g.a===myS));
    if(mine1&&!BBPP){const i=gl.indexOf(mine1);gl.splice(i,1);gl.unshift(mine1)}   /* v287: your own school's game comes first */
    const cur=gl.find(x=>x.id===UI.ppG)||(BBPP?null:mine1)||gl.find(x=>!started(x.g))||gl[0];
    const gbtn=x=>`<button class="pp-gm${x===cur?' on':''}" data-act="ppG" data-v="${esc(x.id)}" aria-pressed="${x===cur}"><span class="pp-gl">${slogo(x.g.a,26)}<i>at</i>${slogo(x.g.h,26)}</span><b>${esc(abbr(x.g.a))} at ${esc(abbr(x.g.h))}</b><small>${esc(fmtDate(x.g.d))} · ${(n=>n+(n===1?' player':' players'))(Object.keys(x.ps).length)}${x.mine?` · <em>${x.mine} picked</em>`:''}</small></button>`;
    const pick=BBPP?[...new Set(gl.map(x=>x.g.d))].map(d=>`<div class="pp-day"><b>${esc(dayLab(d))}</b><span class="muted">${gl.filter(x=>x.g.d===d).length} ${gl.filter(x=>x.g.d===d).length===1?'game':'games'}</span></div><div class="pp-games" role="group" aria-label="Games on ${esc(fmtDate(d))}">${gl.filter(x=>x.g.d===d).map(gbtn).join('')}</div>`).join(''):`<div class="pp-games" role="group" aria-label="Choose a game">${gl.map(gbtn).join('')}</div>`;
    const L=!cur?[]:all.filter(x=>gid(x.game)===cur.id).sort((a,b)=>a.school===b.school?0:a.school===cur.g.a?-1:1);
    ppPick=pick;   /* owner Dec 13: no 'Pick a game' heading */
    /* v273: one card per player: the main line shows, the player's other lines are chips to switch to */
    const byP=[],pi={};L.forEach(x=>{if(!pi[x.k]){pi[x.k]=[];byP.push(pi[x.k])}pi[x.k].push(x)});
    const tile=grp=>{const sel=grp.find(y=>UI.sl.legs[y.id])||grp.find(y=>mine[y.id])||grp[0];return ppTile(sel,grp)};
    /* owner Dec 13: when both teams have lines, the left column is the away team and the right column the home team */
    const side=t=>byP.filter(grp=>grp[0].school===t),A=side(cur.g.a),H=side(cur.g.h),two=A.length&&H.length&&A.length+H.length===byP.length;
    const col=(t,G)=>`<div class="ppt-col"><div class="ppt-ch">${slogo(t,22)}<b>${esc(ppTm(t))}</b><span>${G.length} ${G.length===1?'player':'players'}</span></div>${G.map(tile).join('')}</div>`;
    const cards=two?[col(cur.g.a,A),col(cur.g.h,H)]:byP.map(tile);
    body=`<div class="qh pp-gh"><h3>${esc(cur.g.a)} at ${esc(cur.g.h)}</h3><span class="muted">${esc(fmtDate(cur.g.d))}${cur.g.time?' · '+esc(cur.g.time):''} · ${byP.length} players · ${L.length} lines</span></div>${parlHTML(cur,L)}<div class="${two?'ppt-cols':'ppt-grid'}">${cards.join('')}</div>`;
  }
  /* owner Dec 8: the record only once a pick has settled; no card boosts while lines are paused */
  const res=Object.values(frOnly(mine)).map(b=>propResult(b,gm)),rec=res.some(r=>r==='won'||r==='lost')?recordCard(res,hist.reduce((t,x)=>t+(x.b.fr&&x.res==='won'?frPts(x.b):0),0)):'';
  return (UI.ppFull?ppFullHTML(UI.ppFull):'')+(none||BBPP?'':bfBar(null,{dvOnly:1}))+ppPick+body+activeCard()+rec+(none?'':advisorHTML())+histCard+allBar+(allBar?'<div class="sl-sp"></div>':'');
}

/* ---- Mock drafts: practice against AI teams, or join other people's mock draft ---- */
S.mocks=S.mocks||{};
const AI_NAMES=['Blitz Bot','Coach Algo','Auto Al','Pixel Pete','Neural Nate','Sir Sacks-a-Lot','Captain Cache','Deep Dive Dan','Turbo Tom','Quantum Quinn','Byte Bryant'];
/* v973: a mock is either the starting spots only or the full roster with the bench (m.v=ROSTER_V, rounds = that count).
   Mocks made before v973 (no v: rounds 10 = starters, 13 = with bench) keep their old round count so a finished one never reopens. */
const MK_ST=rosterCount(ROSTER_DEFAULT),MK_ALL=slotsFromRoster(ROSTER_DEFAULT).length;
/* owner Dec 8: mocks have one setup: the full roster with the 5-spot bench, the league draft's standard 90 sec clock, AI that always drafts well. Only the team count (up to 32) and the area are chosen. */
const MK_CLOCK=90,MK_SIZES=[4,6,8,10,12,14,16,20,24,28,32];
UI.mk={set:{size:8,rounds:MK_ALL,clock:MK_CLOCK},id:null,loc:null,tab:'best',pos:'ALL',busy:''};
const mkMe=()=>ME.uid||'me';
const mkBench=m=>m.v===ROSTER_V?m.rounds>MK_ST:m.rounds>=13;
/* v997 (owner): bench on by default; the bench count is a choice (0 = starters only). rounds = starters + bench spots */
const mkSlots=m=>{let b=m.v===ROSTER_V?m.rounds-MK_ST:mkBench(m)?99:0;return slotsFromRoster(ROSTER_DEFAULT).filter(s=>!s.bench||b-->0)};
const mkRounds=m=>m.v===ROSTER_V?mkSlots(m).length:rosterSize0(Object.assign({},ROSTER_OLD,mkBench(m)?{}:{BN:0}));
const mkGet=()=>UI.mk.id==='local'?UI.mk.loc:(UI.mk.id&&S.mocks[UI.mk.id]?Object.assign({id:UI.mk.id},S.mocks[UI.mk.id]):null);
const mkName=(t,m)=>t.startsWith('ai')?(i=>AI_NAMES[i%AI_NAMES.length]+(i>=AI_NAMES.length?' '+(1+Math.floor(i/AI_NAMES.length)):'')+' (AI)')(+t.slice(2)-1):t===mkMe()?'You':nm(t);
function mkInfo(m){
  const order=m.order||[],picks=Object.keys(m.picks||{}).map(Number).sort((a,b)=>a-b).map(i=>m.picks[i]),n=order.length,total=n*mkRounds(m),i=picks.length;
  if(m.status!=='live')return{status:m.status||'lobby',order,picks,total,i};
  if(!n||i>=total)return{status:'done',order,picks,total,i};
  const r=Math.floor(i/n),j=i%n;
  return{status:'live',order,picks,total,i,round:r+1,t:r%2===0?order[j]:order[n-1-j]};
}
const mkTaken=m=>new Set(Object.values(m.picks||{}).map(x=>x.key));
function mkRoster(m,t){
  const slots=mkSlots(m),used={};
  Object.keys(m.picks||{}).map(Number).sort((a,b)=>a-b).map(i=>m.picks[i]).filter(x=>x.t===t).forEach(x=>{const p=pByKey(x.key);if(!p)return;
    const s=slots.find(s=>!used[s.k]&&!s.bench&&slotOk(s,p))||slots.find(s=>!used[s.k]&&s.bench&&slotOk(s,p));if(s)used[s.k]=x.key});
  return{used,open:slots.filter(s=>!used[s.k]),slots};
}
/* v984 (owner): a mock draft drafts from its own area (m.sec: section id, 'st:XX' or 'us', as leagues since v982); older mocks are San Diego */
const mkArea=m=>{const v=m&&m.sec;return areaMulti(v)||(v&&SECTIONS[v])?v:HOME_SEC};
const mkLeft=m=>{const a=mkArea(m);return a===HOME_SEC?0:areaLeft(a)};
const _mkP={};
function mkPool(m){
  const a=mkArea(m),c=_mkP[a];if(c&&c.rev===_rev)return c.list;
  const base=a===HOME_SEC?players():mkLeft(m)?[]:areaMulti(a)?areaPool(a):(secPl(a)||{list:[]}).list;
  let list=base.filter(p=>p.mp).map(p=>{const a=agg(p,'season'),per=a.n?a.v/a.n:0;return{p,v:per*(.5+.5*Math.min(a.n,8)/8),s:a.v}}).filter(x=>x.s>0).sort((a,b)=>b.v-a.v);
  /* v361: before anyone has points (basketball preseason) the pool was empty and nothing could be drafted: use last season's hidden rank */
  if(!list.length){const rk=k=>((window.BB_RANK||{})[k])||0;list=base.filter(p=>p.mp).map(p=>({p,v:rk(p.key),s:0})).sort((a,b)=>b.v-a.v||a.p.name.localeCompare(b.p.name))}
  if(a!==HOME_SEC&&!base.length)return list;   /* still loading: not cached */
  _mkP[a]={rev:_rev,list,by:new Map(list.map(x=>[x.p.key,x]))};return list;
}
function _rng(str){let h=2166136261;for(let k=0;k<str.length;k++){h^=str.charCodeAt(k);h=Math.imul(h,16777619)}return()=>{h+=0x6D2B79F5;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* the AI (and autopick) choice: deterministic for a given draft state so every screen agrees on it.
   AI teams fill starting spots first, leave kickers to the last rounds, then take one of the best 3 left (60/28/12) so the order is not exactly the projections. */
function mkChoice(m,t,i,best){
  const taken=mkTaken(m),ro=mkRoster(m,t),R=mkRounds(m),rnd=Math.floor(i/m.order.length)+1;
  let c=mkPool(m).filter(x=>!taken.has(x.p.key)&&ro.open.some(s=>slotOk(s,x.p)));
  const st=ro.open.filter(s=>!s.bench);if(st.length){const a=c.filter(x=>st.some(s=>slotOk(s,x.p)));if(a.length)c=a}
  if(rnd<R-2){const a=c.filter(x=>x.p.pos!=='K');if(a.length)c=a}
  if(!c.length){c=mkPool(m).filter(x=>!taken.has(x.p.key));if(!c.length)return null}   /* big drafts can run out of a position (32 kickers): take the best player left */
  const r=_rng(m.id+'|'+i)();
  if(best)return c[0].p.key;
  const w=[.6,.28,.12];let k=0,acc=0;for(;k<w.length-1;k++){acc+=w[k];if(r<acc)break}
  return c[Math.min(k,c.length-1)].p.key;
}
async function mkWrite(m,i,pk){
  if(m.local){m.picks[i]=pk;render();return}
  const d=S.mocks[m.id];if(d){d.picks=d.picks||{};d.picks[i]=pk;render()}
  try{await upsert('mocks/'+m.id,{picks:{[i]:pk}})}catch(_){say('That pick did not save. Try again.')}
}
function mkTick(){
  if(!((UI.view==='minigames'&&UI.mtab==='mock')||(UI.view==='groups'&&UI.ltab==='mock')))return;   /* 5B: mocks live under Fantasy too (the hash check left AI teams stuck there) */
  const m=mkGet();if(!m||m.status!=='live')return;
  const di=mkInfo(m);if(di.status!=='live')return;
  const picks=di.picks,last=picks.length?picks[picks.length-1].at:(m.startedAt||NOW()),el=NOW()-last,cl=m.clock||0;
  const left=cl?Math.max(0,cl-Math.floor(el/1000)):null;
  const bot=di.t.startsWith('ai'),key=m.id+'|'+di.i;
  if(UI.mk.busy===key)return;
  const mine=di.t===mkMe();
  /* your own clock runs out (or Autopick is on): your queue first. Someone else's: their best player, a moment later so their own app goes first */
  if((bot&&el>=900)||(!bot&&cl&&el>=cl*1000+(m.local||mine?0:1500))||(mine&&UI.mk.auto&&el>=700)){
    let k=null;if(mine){const ro=mkRoster(m,mkMe()),qp=dxQueueFirst('mk:'+m.id,mkMe(),mkTaken(m),p=>ro.open.some(s=>slotOk(s,p)));if(qp)k=qp.key}
    k=k||mkChoice(m,di.t,di.i,!bot);if(!k)return;
    UI.mk.busy=key;mkWrite(m,di.i,{t:di.t,key:k,at:NOW(),...(bot?{}:{auto:true})}).finally(()=>{UI.mk.busy=''});
  }
}
setInterval(()=>{if(!document.hidden)mkTick()},500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{mkTick()}catch(_){}});   /* paused while the tab is hidden, catches up at once on return */
function mkSetChips(){
  const s=UI.mk.set,row=(f,lab,opts)=>`<div class="mk-row"><small class="muted">${lab}</small><div class="chips">${opts.map(([v,l])=>`<button class="chip" data-act="mkSet" data-f="${f}" data-v="${v}" aria-pressed="${s[f]===v}">${l}</button>`).join('')}</div></div>`;
  return row('size','Teams',MK_SIZES.map(v=>[v,v]));
}
function mkHome(){
  const can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly',now=NOW(),day=864e5;
  const all=Object.entries(S.mocks).map(([id,m])=>Object.assign({id},m)).filter(m=>m.createdAt>now-day);
  const open=all.filter(m=>m.status==='lobby'&&!(m.members||{})[mkMe()]);
  const mine=all.filter(m=>(m.members||{})[mkMe()]&&m.status!=='cancelled').sort((a,b)=>b.createdAt-a.createdAt);
  const row=(m,btn)=>`<div class="mk-lb"><div><b>${esc(m.name)}</b><small class="muted">${Object.keys(m.members||{}).length} of ${m.size} seats · ${mkRounds(m)} rounds · ${m.clock?m.clock+' sec clock':'no clock'} · AI fills the rest</small></div>${btn}</div>`;
  const lob=UI.mk.loc&&UI.mk.loc.status==='live'?`<div class="mk-lb"><div><b>Draft vs AI in progress</b><small class="muted">${UI.mk.loc.size} teams</small></div><button class="btn sm" data-act="mkOpen" data-id="local">Resume</button></div>`:'';
  return `<section class="card mk-set"><div class="qh"><h3>Mock draft settings</h3></div>${mkSetChips()}${areaSel('mk-sec',UI.mk.set.sec||secOfProfile(myProfile()))}
    <div class="bt-go"><button class="btn" data-act="mkSolo">Draft against AI</button>${can?`<button class="btn ghost" data-act="mkLobby">Open a lobby</button>`:''}</div>
    <p class="muted">Practice only. Nothing here touches your leagues or tokens.${can?'':' Log in to draft with other people.'}</p></section>
    ${lob||mine.length?`<section class="card"><div class="qh"><h3>Your mock drafts</h3></div>${lob}${mine.slice(0,6).map(m=>row(m,`<button class="btn sm" data-act="mkOpen" data-id="${esc(m.id)}">${m.status==='done'?'Recap':m.status==='live'?'Resume':'Open lobby'}</button>`)).join('')}</section>`:''}
    <section class="card"><div class="qh"><h3>Join a mock draft</h3></div>${open.length?open.map(m=>row(m,`<button class="btn sm" data-act="mkJoin" data-id="${esc(m.id)}" ${can&&Object.keys(m.members||{}).length<m.size?'':'disabled'}>Join</button>`)).join(''):'<p class="muted">No open lobbies right now. Open one and others can join with a tap.</p>'}</section>`;
}
function mkBoard(m,di){
  const n=di.order.length,R=mkRounds(m);let rows='';
  for(let r=0;r<R;r++){let c='';for(let j=0;j<n;j++){const i=r*n+(r%2===0?j:n-1-j),x=di.picks[i],pl=x&&pByKey(x.key);
    c+=`<td class="${i===di.i&&di.status==='live'?'now':''} ${x&&x.t===mkMe()?'me':''}">${pl?`<span class="pos ${pl.pos}">${pl.sub&&pl.pos==='DEF'?pl.sub:pl.pos}</span><b>${esc(pl.name)}</b><small>${esc(pl.school)}</small>`:i===di.i&&di.status==='live'?'<span class="muted">on the clock</span>':''}</td>`}
    rows+=`<tr><th>Rd ${r+1}</th>${c}</tr>`}
  return `<div class="scroll"><table class="dboard"><thead><tr><th></th>${di.order.map(t=>`<th>${esc(mkName(t,m))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function mkTeamHTML(m,t){
  const ro=mkRoster(m,t);
  return `<ol class="lg-cards">${ro.slots.map(s=>{const p=pByKey(ro.used[s.k]);return p?`<li class="lg-card"><span class="lg-slot">${s.label}</span><span class="lg-who">${av(p.name,p.school,36)}<span class="lt"><b>${esc(p.name)}</b><i>${pb(p.pos,p.sub,p.est)}<span>${esc(p.school)}</span></i></span></span></li>`:`<li class="lg-card empty"><span class="lg-slot">${s.label}</span><span class="muted">open</span></li>`}).join('')}</ol>`;
}
function mkRoomHTML(m){
  if(m.status!=='lobby'&&mkLeft(m)){const a=mkArea(m);return areaLoad(a)}
  const di=mkInfo(m),back=`<button class="btn sm ghost" data-act="mkBack">← Mock drafts</button>`,hum=Object.keys(m.members||{});
  if(di.status==='lobby'){
    const own=m.ownerId===mkMe(),im=!!(m.members||{})[mkMe()],can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
    return `<section class="card"><div class="qh"><h3>${esc(m.name)}</h3><span class="pill pending">Lobby</span></div>
      <p class="muted">${hum.length} of ${m.size} seats taken. ${m.size-hum.length} AI ${m.size-hum.length===1?'team fills':'teams fill'} the rest when the draft starts. ${mkRounds(m)} rounds, ${m.clock?m.clock+' sec clock':'no clock'}.</p>
      <div class="lg-order">${hum.map(u=>`<span class="lg-ch">${av(nm(u),u,26)}${esc(u===mkMe()?'You':nm(u))}</span>`).join('')}</div>
      <div class="bt-go">${own?`<button class="btn" data-act="mkStart">Start the draft</button><button class="btn ghost" data-act="mkCancel">Cancel lobby</button>`:im?`<span class="hint">Waiting for ${esc(nm(m.ownerId))} to start. Keep this page open.</span>`:`<button class="btn" data-act="mkJoin" data-id="${esc(m.id)}" ${can&&hum.length<m.size?'':'disabled'}>Join</button>`}${back}</div></section>`;
  }
  if(di.status==='done'){
    const sc=di.order.map(t=>{const ro=mkRoster(m,t);return{t,v:Object.entries(ro.used).filter(([k])=>!(ro.slots.find(s=>s.k===k)||{}).bench).reduce((a,[,key])=>{mkPool(m);const x=_mkP[mkArea(m)]&&_mkP[mkArea(m)].by.get(key);return a+(x?x.v:0)},0)}}).sort((a,b)=>b.v-a.v);
    const G=['A+','A','A-','B+','B','B-','C+','C'],n=sc.length,grade=i=>G[Math.min(G.length-1,Math.round(i/Math.max(1,n-1)*(n>2?5:3)))],mi=sc.findIndex(x=>x.t===mkMe());
    return `<section class="card lg-draft done"><div class="qh"><h3>Mock draft recap</h3><span class="pill approved">Complete</span></div>
      ${mi>=0?`<div class="dr-grade"><b>${grade(mi)}</b><div><small>Your draft grade</small><span>${ordinal(mi+1)} of ${n} by projected points</span></div></div>`:''}
      <div class="lg-order">${sc.map((x,i)=>`<span class="lg-ch">${esc(mkName(x.t,m))} <b>${grade(i)}</b></span>`).join('')}</div>
      <div class="bt-go">${m.local?`<button class="btn" data-act="mkAgain">Draft again</button>`:''}${back}</div>
      <h4>Your team</h4>${mkTeamHTML(m,mkMe())}<details><summary>See the full draft board</summary>${mkBoard(m,di)}</details></section>`;
  }
  /* live: the draft itself happens in the full-screen room (dxMount); people watching someone else's mock see this */
  return `<section class="card lg-draft"><div class="qh"><h3>${esc(m.name||'Mock draft')}</h3><span class="pill live">Round ${di.round} of ${mkRounds(m)} · Pick ${di.i+1} of ${di.total}</span></div>
    <p class="dx-en">On the clock: <b>${esc(mkName(di.t,m))}</b>.</p><div class="bt-go">${back}</div></section>`;
}
function mockHTML(){
  const m=mkGet();
  if(UI.mk.id&&!m){UI.mk.id=null}
  return m?mkRoomHTML(m):mkHome();
}

/* ---------- privacy policy ---------- */
const meBack=()=>ME.mode==='guest'?'':`<div class="t2-back"><a href="#me">${t2ic('back',2.4)}<span>Me</span></a></div>`;
function viewPrivacy(){
  const sec=(h,b)=>`<section class="card pvs"><h3>${h}</h3>${b}</section>`;
  return (ME.mode==='guest'?`<p><a class="btn sm" href="#me">← Back to log in</a></p>`:meBack())+`<div class="head"><h2>Privacy policy &amp; terms of use</h2><p>Last updated January 2, 2027.</p></div>`+
  sec('Who we are','<p>Varsity is a free fantasy sports app for high school football and basketball. It has no purchases and no cash prizes. Tokens in the app have no cash value.</p>')+
  sec('What we collect from you','<ul><li><b>Account:</b> your email address and a password (stored by our login provider, Supabase, never in plain text).</li><li><b>Profile:</b> the name you enter and your school (both needed to play), whether you are a player or a fan, and if you are a player, your main sport and position.</li><li><b>Profile photo:</b> if you add one, we store a small cropped copy and show it on your player card and in player search. Our own server checks each new photo automatically before others can see it, and one of our admins looks at any photo the check does not pass. Admins can see a copy of each checked photo for up to 14 days. We do not read anything else in your photo library. You can remove it any time in Edit profile.</li><li><b>Claimed player:</b> if your name and school match a player in our stats, your account is linked to that player.</li><li><b>What you do in the app:</b> leagues you create or join, draft picks, lineups, trades, league chat messages, predictions and token balances. If you report something, we keep the report and what was reported, and if you block someone, who you blocked.</li><li><b>How you use the app:</b> while you are signed in we count how often and how long you use Varsity, which screens you open, the type of device and any errors. It is saved with your account, only our admins see it, and we use it to fix and improve the app.</li><li><b>Device storage and cookies:</b> Varsity itself sets no tracking cookies. It saves a few small settings on your device (for example, which sport you last viewed, sound and notification choices, and your login session) so the app works. These are needed to run the app, so there is no cookie banner. You can clear them any time in your browser or phone settings.</li><li><b>Notifications:</b> if you turn on push notifications, your device\u2019s notification address is saved so we can send them. You can turn them off at any time.</li><li><b>Ads:</b> Varsity may show ads, including an optional rewarded video in the iPhone app (Google AdMob) and ads on the website (Google AdSense). We ask Google for non-personalized ads only, and for teen-appropriate ones in the iPhone app. Google and its partners may still use cookies, a device identifier, your approximate location from your internet address and basic device data to show, limit and measure ads, under Google\u2019s privacy policy. The iPhone app does not track you across other companies\u2019 apps. You can report a bad ad from Settings → <b>Report an ad</b>. Apart from ads, Varsity does not set tracking cookies.</li></ul>')+
  sec('Player stats','<p>Player names, schools, positions, grades and game statistics come from publicly reported high school box scores. If you are a player and want your name or stat line removed, use Request removal while signed in. Parents and guardians can email varsityfantasysupport@gmail.com and we will remove it.</p>'+(remMine()?'<p><button class="btn sm" type="button" data-act="remOpen">Request removal</button></p>':''))+
  sec('How we use it','<p>To run the app: to sign you in, show your profile, leagues and standings, score games, keep leaderboards, send the alerts you turn on and show ads. We do not sell or rent your information. We do not give advertisers your name, email or league activity; the only data an ad provider receives is what its ad tool collects from your device, as described above.</p>')+
  sec('Who can see what','<p>Your name, school, position, grade and profile photo can be seen by other people who use Varsity. Your leagues’ rosters, standings and chat are shown to the members of those leagues. Leaderboards show names. Your email address is never shown to other users. Please do not share personal details (phone number, address) in league chat or your display name.</p>')+
  sec('Where it is stored','<p>Data is stored with Supabase, our database and login provider, in the United States, and protected by access rules so each person can only change their own data and the leagues they belong to.</p>')+
  sec('Deleting your account','<p>You can delete your account at any time from Settings → <b>Delete my account</b>. This permanently removes your login, profile, photo, picks, lineups, cards, card listings, trade offers, league chat messages and league memberships. Leagues you created pass to another member, or are removed if you were the only one.</p>')+
  sec('Children','<p>Varsity is meant for high school students, parents, coaches and fans aged 13 and older. We do not knowingly collect information from children under 13. If you believe a child under 13 has created an account, contact us and we will delete it.</p>')+
  sec('Terms of use','<p>By using Varsity you agree to these terms. If you do not agree, please do not use the app.</p><ul><li><b>Age:</b> you must be 13 or older. If you are under 18, use Varsity with a parent or guardian\u2019s permission.</li><li><b>Your account:</b> give accurate information, keep your password private, and tell us if someone else gets into your account. You are responsible for what happens on it.</li><li><b>Be a good teammate:</b> no harassment, bullying, hate, sexual content, threats, spam, or sharing other people\u2019s private information. No cheating, multiple accounts to gain an edge, or trying to break, scrape or hack the app. We may remove content or suspend accounts that break these rules.</li><li><b>Free to play, no money:</b> Varsity has no purchases and no cash prizes. Tokens, cards and rewards are for fun only, have no cash value, cannot be sold or traded for money, and may be changed or reset.</li><li><b>Stats and scores:</b> player information comes from public sources and may contain mistakes or be delayed. Scoring may be corrected after the fact. We do not guarantee any result.</li><li><b>Not affiliated:</b> Varsity is an independent project. It is not endorsed by or affiliated with any school, athletic association or league. School names and logos belong to their owners and are shown to identify teams.</li><li><b>Your content:</b> you keep what you write (like chat messages), and give us permission to display it in the app to the people it is meant for.</li><li><b>As is:</b> the app is provided \u201cas is\u201d without promises that it will always be available or error-free. To the fullest extent the law allows, Varsity is not liable for losses from using it.</li><li><b>Ending things:</b> you can delete your account any time (see above). We can suspend or remove accounts that break these terms, or change or end the app.</li></ul>')+
  sec('Community rules','<p>There is zero tolerance for objectionable content or abusive users. Photos are checked before they appear, automatically or by an admin. You can report or block anyone, and we remove reported content and abusive accounts within 24 hours. Contact: varsityfantasysupport@gmail.com.</p>')+
  sec('Changes and contact','<p>If this policy or these terms change, we will update the date at the top. Questions or removal requests: <b>varsityfantasysupport@gmail.com</b>.</p>');
}
