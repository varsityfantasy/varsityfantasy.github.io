
/* what the room shows, the same shape for a league draft and a mock draft (null when no room is open) */
function dxModel(){
  const v=UI.view;
  if(v==='groups'&&UI.ltab!=='mock'&&UI.lgk!=='pk'){
    const g0=typeof curGroup==='function'&&curGroup();if(!g0||lgMode(g0)!=='draft'||!g0.members||!g0.members[ME.uid]||UI.dxHide[g0.id]||(lgArea(g0)!==HOME_SEC&&areaLeft(lgArea(g0))))return null;
    const g=S.groups[g0.id]?Object.assign({id:g0.id},S.groups[g0.id]):g0,di=draftInfo(g);if(di.status!=='live')return null;
    const SL=slotsOf(g),taken=draftedSet(g);di.picks.forEach(x=>x&&taken.add(x.key));
    return{kind:'lg',key:'lg:'+g.id,g,name:g.name,me:ME.uid,order:di.order,n:di.order.length,R:draftRounds(g),total:di.total,i:di.i,on:di.uid,
      picks:di.picks.map(x=>({t:x.uid,key:x.key,auto:!!x.auto})),taken,clock:dPaused(g)?0:(g.draft&&g.draft.clock)||0,start:pickStart(g,di),paused:dPaused(g),
      auto:!!(g.draft&&g.draft.auto&&g.draft.auto[ME.uid]),ai:()=>false,tname:t=>t===ME.uid?'You':nm(t),
      pool:()=>lgPool(g).filter(p=>SL.some(s=>slotOk(s,p))),
      more:()=>{const a=lgArea(g);return areaMulti(a)?areaAll(a):[]},okp:p=>SL.some(s=>slotOk(s,p)),
      roster:t=>{const ro=lineupOf(g.id,t);return SL.map(s=>({s,key:pByKey(ro[s.k])?ro[s.k]:null}))},
      canPick:ME.mode!=='readonly'&&ME.mode!=='guest'&&!dPaused(g)};
  }
  if((v==='groups'&&UI.ltab==='mock')||(v==='minigames'&&UI.mtab==='mock')){
    const m=typeof mkGet==='function'&&mkGet();if(!m||mkLeft(m))return null;const di=mkInfo(m),me=mkMe();
    if(di.status!=='live'||!di.order.includes(me))return null;
    const SL=mkSlots(m);
    return{kind:'mk',key:'mk:'+m.id,m,name:m.local?'Mock draft':(m.name||'Mock draft'),me,order:di.order,n:di.order.length,R:mkRounds(m),total:di.total,i:di.i,on:di.t,
      picks:di.picks.map(x=>({t:x.t,key:x.key,auto:!!x.auto})),taken:mkTaken(m),clock:m.clock||0,start:di.picks.length?di.picks[di.picks.length-1].at:(m.startedAt||NOW()),
      auto:!!UI.mk.auto,ai:t=>String(t).startsWith('ai'),tname:t=>mkName(t,m),
      pool:()=>mkPool(m).map(x=>x.p).filter(p=>SL.some(s=>slotOk(s,p))),
      more:()=>{const a=mkArea(m);return areaMulti(a)?areaAll(a):[]},okp:p=>!!p.mp&&SL.some(s=>slotOk(s,p)),
      roster:t=>{const ro=mkRoster(m,t);return ro.slots.map(s=>({s,key:ro.used[s.k]||null}))},
      canPick:true};
  }
  return null;
}
const dxOwner=(M,j)=>{const r=Math.floor(j/M.n),k=j%M.n;return r%2===0?M.order[k]:M.order[M.n-1-k]};
const dxMine=M=>{const a=[];for(let j=M.i;j<M.total;j++)if(dxOwner(M,j)===M.me)a.push(j);return a};
const dxRP=(M,j)=>`R${Math.floor(j/M.n)+1}, P${j%M.n+1}`;
const dxLeft=M=>M.clock?Math.max(0,M.clock-Math.floor((NOW()-M.start)/1000)):null;
const dxFull=(M,t)=>t===M.me?'You':String(M.tname(t)).replace(/ \(AI\)$/,'');
const dxShort=(M,t)=>{const s=dxFull(M,t);return s.length<=9?s:s.split(/\s+/)[0]};
const dxOpen=M=>M._open||(M._open=M.roster(M.me).filter(x=>!x.key).map(x=>x.s));
const dxFits=(M,p)=>dxOpen(M).some(s=>slotOk(s,p));

/* RK: rank by projected points (PTS). ADP: where the player is expected to go, by points per game weighted by games
   played (the same value the AI teams draft by), so it can differ from RK. Both stay fixed through the draft. */
let _dxR=null;
function dxRanks(M){
  const pool=M.pool(),ck=M.key+'|'+pool.length+'|'+nextWeek()+'|'+Math.floor(Date.now()/6e5);   /* stats can land mid-draft: refresh every 10 minutes */
  if(_dxR&&_dxR.ck===ck)return _dxR;
  const BR=window.BB_RANK||{};
  const rows=pool.map(p=>{const a=agg(p,'season'),n=a.n||0,ppg=n?a.v/n:0;return{p,pts:proj(p).pts||0,tot:a.v,n,ppg,dv:ppg*(.5+.5*Math.min(n,8)/8),br:BR[p.key]||0}});
  rows.slice().sort((a,b)=>(b.dv-a.dv)||(b.br-a.br)||(b.pts-a.pts)||a.p.name.localeCompare(b.p.name)).forEach((r,i)=>{r.adp=i+1});
  rows.sort((a,b)=>(b.pts-a.pts)||(a.adp-b.adp));rows.forEach((r,i)=>{r.rk=i+1});
  /* a whole-state or whole-US pool is capped for the AI and autopick (AREA_TOP per position, projected above). The board lists EVERYONE: the rest get a light row (totals only, no projection until shown) */
  const by=new Map(rows.map(r=>[r.p.key,r]));let all=rows;
  const more=M.more?M.more():[];
  if(more.length){all=[];for(const p of more){if(!M.okp(p))continue;let r=by.get(p.key);if(!r){const a=agg(p,'season'),n=a.n||0;r={p,tot:a.v,n,ppg:n?a.v/n:0};by.set(p.key,r)}all.push(r)}}
  return _dxR={ck,rows,all,by,srt:{}};
}
/* the board's sorts: total points (default), points per game, games played, projected (the AI's order). Each full sort of everyone is made once per ranks refresh and kept; the rank numbers are stored on the rows (one field per sort) */
const DX_SORT=[['tot','Total'],['ppg','PPG'],['g','Games'],['proj','Proj']],DX_RK={tot:'rkT',ppg:'rkP',g:'rkG',proj:'rk'},DX_MG=[0,3,5,8];
function dxSorted(R,k){
  if(k==='proj')return R.rows;
  if(R.srt[k])return R.srt[k];
  const c=k==='tot'?(a,b)=>b.tot-a.tot||b.n-a.n:k==='ppg'?(a,b)=>b.ppg-a.ppg||b.tot-a.tot:(a,b)=>b.n-a.n||b.tot-a.tot,f=DX_RK[k];
  const a=R.all.slice().sort(c);for(let i=0;i<a.length;i++)a[i][f]=i+1;return R.srt[k]=a;
}
const dxPts=r=>r.pts==null?(r.pts=proj(r.p).pts||0):r.pts;   /* projection only when a row is shown or counted */
const dxRk=n=>n>=10000?Math.round(n/1000)+'k':n;

/* the queue: an ordered list of player keys on this device. Drafted players drop out of it. */
const DXQ='vs-dq:';
const dxQKey=(me,dk)=>DXQ+me+':'+dk;
function dxQRaw(me,dk){try{const o=JSON.parse(localStorage.getItem(dxQKey(me,dk))||'null');return o&&Array.isArray(o.q)?o:{q:[],auto:true}}catch(_){return{q:[],auto:true}}}
function dxQSave(me,dk,o){try{o.t=Date.now();localStorage.setItem(dxQKey(me,dk),JSON.stringify({q:o.q.slice(0,80),auto:o.auto!==false,t:o.t}));
  if(Math.random()<.2)for(let k=localStorage.length-1;k>=0;k--){const n=localStorage.key(k);if(n&&n.startsWith(DXQ)){try{const x=JSON.parse(localStorage.getItem(n));if(!x||Date.now()-(x.t||0)>30*864e5)localStorage.removeItem(n)}catch(_){localStorage.removeItem(n)}}}}catch(_){}}
/* autopick's choice from the queue: the top queued player still on the board who fits an open spot (null if none, or if Draft from queue is off) */
function dxQueueFirst(dk,me,taken,fits){const o=dxQRaw(me,dk);if(o.auto===false)return null;for(const k of o.q){if(taken.has(k))continue;const p=pByKey(k);if(p&&fits(p))return p}return null}
function dxQueue(M){const o=dxQRaw(M.me,M.key),R=dxRanks(M),q=o.q.filter(k=>!M.taken.has(k)&&R.by.has(k));
  if(q.length!==o.q.length){o.q=q;dxQSave(M.me,M.key,o)}return{q,auto:o.auto!==false}}

/* chance a player is still there at your next pick: his place among the players left (by ADP) against the picks
   made before yours, on a soft curve (a logistic), since other teams don't draft by ADP exactly */
function dxChance(aPos,k){if(k<=0)return 1;const s=Math.max(1.2,.8+.25*k);return 1/(1+Math.exp(-(aPos-k-.5)/s))}

function dxNeeds(M){
  const open=dxOpen(M);if(!open.length)return 'Your roster is full';
  const st=open.filter(s=>!s.bench);
  if(!st.length)return `${open.length} bench ${open.length===1?'spot':'spots'} left`;
  const L=[...new Set(st.map(s=>s.label))];
  if(L.length<=3)return 'Needs a '+(L.length===1?L[0]:L.slice(0,-1).join(', ')+' and '+L[L.length-1]);
  const more=st.filter(s=>!L.slice(0,3).includes(s.label)).length;
  return `Needs a ${L.slice(0,3).join(', ')} and ${more} more`;
}

function dxStrip(M,mine){
  const i=M.i,myTurn=M.on===M.me,nx=mine.find(j=>j>i);
  let c=myTurn||nx===i+1||nx==null?[i-2,i-1,i,i+1]:[i-1,i,i+1,nx];
  while(c[0]<0)c=c.slice(1).concat([Math.max(...c)+1]);
  c=c.filter(j=>j<M.total);
  return `<div class="dx-strip">${c.map(j=>{const t=dxOwner(M,j),me=t===M.me,lab=`<small>${j+1} ${esc(dxShort(M,t))}</small>`;
    if(j<i){const x=M.picks[j],p=x&&pByKey(x.key);return `<div class="dx-ce done">${lab}<span>${p?dxChip(p)+`<em>${esc(dxLast(p))}</em>`:'Pick'}</span></div>`}
    if(j===i)return `<div class="dx-ce now ${me?'gold':'blue'}">${lab}<span>Picking</span></div>`;
    if(me)return `<div class="dx-ce mine">${lab}<span>${j===i+1?'Up next':`R${Math.floor(j/M.n)+1} · in ${j-i}`}</span></div>`;
    return `<div class="dx-ce next">${lab}<span>${j===i+1?'Up next':'R'+(Math.floor(j/M.n)+1)}</span></div>`}).join('')}</div>`;
}

function dxPlayers(M,R,Q,mine){
  const U=UI.dx,myTurn=M.on===M.me,qpos=new Map(Q.q.map((k,n)=>[k,n+1]));
  const sk=U.sort||'tot',mg=U.mg||0,lim=U.lim||100,ql=(U.q||'').trim().toLowerCase(),src=dxSorted(R,sk),full=U.pos==='ALL'&&!ql&&sk==='proj'&&!mg;
  const shown=[];let total=0;
  for(const r of src){const p=r.p;
    if(M.taken.has(p.key)||(r.n||0)<mg||!dxPosOk(p,U.pos)||(ql&&!p.name.toLowerCase().includes(ql)&&!String(p.school).toLowerCase().includes(ql)))continue;
    total++;if(shown.length<lim)shown.push(r)}
  /* your future picks, marked where they fall: after the players the teams ahead of you are expected to take (only in the projected order) */
  const marks=new Map();if(full)mine.filter(j=>j>M.i).forEach(j=>{const k=j-M.i;if(k<=shown.length)marks.set(k,j)});
  const sel=myTurn?dxSelKey(M,R,Q):null;
  let rows='';
  shown.forEach((r,k)=>{
    if(marks.has(k))rows+=dxMark(M,marks.get(k));
    const p=r.p,qn=qpos.get(p.key),fit=!myTurn||dxFits(M,p);
    rows+=`<li class="dx-r${p.key===sel?' sel':''}${fit?'':' nofit'}" data-act="dxRow" data-key="${esc(p.key)}" tabindex="0">
      <span class="dx-rk">${dxRk(r[DX_RK[sk]])}</span><button class="dx-lgb" data-act="player" data-id="${esc(p.key)}" aria-label="Open ${esc(p.name)}’s card">${dxLogo(p)}</button>
      <div class="dx-nm"><b>${esc(p.name)}</b><small>${dxChip(p)}<span>${esc(p.school)} · ${r.n} GP · ${f1(r.ppg)} PPG</span></small></div>
      ${sk==='proj'?`<span class="dx-ad">${r.adp?dxRk(r.adp):'–'}</span>`:''}<span class="dx-pt">${sk==='tot'?f1(r.tot):sk==='ppg'?f1(r.ppg):sk==='g'?r.n:(dxPts(r)?f1(dxPts(r)):'–')}</span>
      ${myTurn?`<button class="dx-qb dx-db" data-act="dxDraft" data-key="${esc(p.key)}"${fit?'':' disabled'} aria-label="Draft ${esc(p.name)}">Draft</button>`   /* owner: on the clock you draft, you cannot queue */
        :`<button class="dx-qb${qn?' on':''}" data-act="dxQ" data-key="${esc(p.key)}" aria-label="${qn?'Remove '+esc(p.name)+' from your queue':'Add '+esc(p.name)+' to your queue'}">${qn?'Queued '+qn:'Queue'}</button>`}</li>`});
  if(marks.has(shown.length))rows+=dxMark(M,marks.get(shown.length));
  const POS=DX_POSF.map(x=>`<button class="${U.pos===x?'on':''}" data-act="dxPos" data-v="${x}" aria-pressed="${U.pos===x}">${x==='ALL'?'All':x==='FLEX'?'Flex':x}</button>`).join('');
  const SORT=`<div class="dx-flt dx-sorts"><div class="dx-seg" role="group" aria-label="Rank by">${DX_SORT.map(([k,l])=>`<button class="${sk===k?'on':''}" data-act="dxSort" data-v="${k}" aria-pressed="${sk===k}">${l}</button>`).join('')}</div><button class="dx-mgb" data-act="dxMg" aria-label="Minimum games played">${mg?mg+'+ GP':'Any GP'}</button></div>`;
  const flt=U.srch?`<div class="dx-flt srch"><input id="dx-q" type="search" placeholder="Search players or schools" value="${esc(U.q||'')}" autocomplete="off" enterkeyhint="search" aria-label="Search players or schools"><button class="dx-sr" data-act="dxSrch" aria-label="Close search">${dxIc('x')}</button></div>`
    :`<div class="dx-flt"><div class="dx-seg" role="group" aria-label="Position">${POS}</div><button class="dx-sr" data-act="dxSrch" aria-label="Search players">${dxIc('search')}</button></div>`;
  const empty=!shown.length?`<li class="dx-empty">${ql?`No one left matches “${esc(U.q)}”.`:U.pos==='ALL'?'Everyone has been drafted.':`No ${U.pos==='FLEX'?'flex players':U.pos+'s'} left.`}</li>`:'';
  const more=total>shown.length?`<li class="dx-more"><button data-act="dxLim">Show 100 more · ${total-shown.length} left</button></li>`:'';
  const na=sk==='proj'?'':' dx-na',ML={tot:'Pts',ppg:'PPG',g:'GP',proj:'Proj'}[sk];
  return `${flt}${SORT}<div class="dx-th${na}"><span class="dx-rk">Rk</span><span class="dx-nm">Player</span>${sk==='proj'?'<span class="dx-ad">ADP</span>':''}<span class="dx-pt on">${ML}</span><span></span></div><ol class="dx-ls${na}">${rows}${empty}${more}</ol>`;
}
const dxMark=(M,j)=>`<li class="dx-yp"><span>Your pick · ${dxRP(M,j)} (#${j+1})</span></li>`;
/* the player the Draft button takes: the one you tapped, else your top queued player who fits, else the best one who fits */
function dxSelKey(M,R,Q){
  const ok=k=>k&&!M.taken.has(k)&&R.by.has(k);
  if(ok(UI.dx.sel))return UI.dx.sel;
  const q=Q.q.find(k=>ok(k)&&dxFits(M,pByKey(k)));if(q)return q;
  const sk=UI.dx.sort||'tot',mg=UI.dx.mg||0,b=dxSorted(R,sk).find(r=>!M.taken.has(r.p.key)&&(r.n||0)>=mg&&dxFits(M,r.p));return b?b.p.key:null;   /* the Draft button takes the top of the list you are looking at */
}

function dxQueueTab(M,R,Q,mine){
  const myTurn=M.on===M.me,nx=mine.find(j=>j>M.i),k=nx==null?null:nx-M.i;
  const byAdp=R.rows.filter(r=>!M.taken.has(r.p.key)).sort((a,b)=>a.adp-b.adp),apos=new Map(byAdp.map((r,n)=>[r.p.key,n+1]));
  const items=Q.q.map((key,n)=>{const r=R.by.get(key),p=r.p,fit=dxFits(M,p);
    let right;
    if(myTurn)right=`<button class="dx-qd" data-act="dxDraft" data-key="${esc(key)}" ${fit&&M.canPick?'':'disabled'}>Draft</button>`;
    else if(k==null)right='<span class="dx-ch">–</span>';
    else{const c=dxChance(apos.get(key)||1,k),pc=Math.max(1,Math.min(99,Math.round(c*100)));right=`<span class="dx-ch ${pc>=50?'hi':'lo'}">${pc}%</span>`}
    return `<li class="dx-qi${fit?'':' nofit'}" data-key="${esc(key)}"><span class="dg" data-drag="${n}" role="button" tabindex="0" aria-label="Move ${esc(p.name)} (arrow keys)">${dxIc('drag')}</span><span class="n">${n+1}</span>
      <button class="dx-lgb" data-act="player" data-id="${esc(key)}" aria-label="Open ${esc(p.name)}’s card">${dxLogo(p)}</button>
      <div class="dx-nm"><b>${esc(p.name)}</b><small>${dxChip(p)}<span>${esc(p.school)} · ${dxPts(r)?f1(dxPts(r)):'0.0'} pts</span></small></div>${right}
      <button class="dx-x" data-act="dxQDel" data-key="${esc(key)}" aria-label="Remove ${esc(p.name)} from your queue">${dxIc('x')}</button></li>`}).join('');
  const sub=myTurn?'You’re on the clock':nx==null?'You have no picks left':`Chance he’s there at #${nx+1}`;
  return `<div class="dx-qh"><h2>Your queue</h2><span>${sub}</span></div>
    ${Q.q.length?`<ol class="dx-ql" id="dx-ql">${items}</ol><p class="dx-hint">Drag to reorder. Chances update after every pick.</p>`
      :`<p class="dx-qe">Your queue is empty. Tap <b>Queue</b> on any player in Players to line him up.</p>`}
    <div class="dx-auto"><p><b>Draft from queue</b>If your clock runs out or Autopick is on, we take your top queued player who’s still on the board.</p>
      <button class="dx-tgl${Q.auto?' on':''}" data-act="dxQAuto" role="switch" aria-checked="${Q.auto}" aria-label="Draft from queue"></button></div>`;
}

function dxBoard(M){
  const n=M.n;let rows='';
  for(let r=0;r<M.R;r++){let c='';
    for(let k=0;k<n;k++){const j=r*n+(r%2===0?k:n-1-k),x=M.picks[j],p=x&&pByKey(x.key),t=M.order[k];
      c+=j===M.i?`<td class="now"><small>#${j+1}</small><em>On the clock</em></td>`
        :p?`<td class="${t===M.me?'me':''}"><small>#${j+1}${x.auto?' · auto':''}</small><span>${dxChip(p)}<b>${esc(dxLast(p))}</b></span><i>${esc(p.school)}</i></td>`
        :`<td class="up${t===M.me?' me':''}"><small>#${j+1}</small></td>`}
    rows+=`<tr><th>R${r+1}</th>${c}</tr>`}
  return `<div class="dx-bdw"><table class="dx-bd"><thead><tr><th></th>${M.order.map(t=>`<th class="${t===M.me?'me':''}">${esc(dxShort(M,t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function dxRosters(M,R,mine){
  const t=M.order.includes(UI.dx.team)?UI.dx.team:M.me,ro=M.roster(t),fill=ro.filter(x=>x.key).length;
  const chips=`<div class="dx-tms" role="group" aria-label="Team">${M.order.map(u=>`<button class="${u===t?'on':''}" data-act="dxTeam" data-v="${esc(u)}" aria-pressed="${u===t}">${esc(dxShort(M,u))}</button>`).join('')}</div>`;
  const row=x=>{const p=x.key&&pByKey(x.key),r=p&&R.by.get(p.key);
    return p?`<li><span class="dx-sl">${esc(x.s.label)}</span><button class="dx-lgb" data-act="player" data-id="${esc(p.key)}" aria-label="Open ${esc(p.name)}’s card">${dxLogo(p)}</button><div class="dx-nm"><b>${esc(p.name)}</b><small>${dxChip(p)}<span>${esc(p.school)}</span></small></div><span class="dx-pt">${r&&r.pts?f1(r.pts):'–'}</span></li>`
      :`<li class="em"><span class="dx-sl">${esc(x.s.label)}</span><span class="op">Open</span></li>`};
  const st=ro.filter(x=>!x.s.bench),bn=ro.filter(x=>x.s.bench),tp=st.reduce((a,x)=>{const r=x.key&&R.by.get(x.key);return a+(r?dxPts(r):0)},0);
  const nxt=t===M.me?(mine.find(j=>j>=M.i)):(()=>{for(let j=M.i;j<M.total;j++)if(dxOwner(M,j)===t)return j})();
  return chips+`<div class="dx-rh"><h2>${esc(t===M.me?'Your team':dxFull(M,t))}</h2><span>${fill} of ${ro.length} filled${nxt!=null?` · ${nxt===M.i?'picking now':'next pick #'+(nxt+1)}`:''}</span></div>
    <ol class="dx-rl">${st.map(row).join('')}</ol>${bn.length?`<div class="dx-rs">Bench</div><ol class="dx-rl">${bn.map(row).join('')}</ol>`:''}
    <p class="dx-hint">Starters project to ${f1(tp)} points a game.</p>`;
}

function dxHTML(M){
  const U=UI.dx,myTurn=M.on===M.me,left=dxLeft(M),R=dxRanks(M),Q=dxQueue(M),mine=dxMine(M);
  const pct=M.clock&&left!=null?Math.max(0,Math.min(100,left/M.clock*100)):0;
  const head=`<header class="dx-hd"><button class="dx-bk" data-act="dxBack" aria-label="Leave the draft room">${dxIc('back')}</button>
    <div class="dx-t"><b>${esc(M.name)}</b><small>Round ${Math.floor(M.i/M.n)+1}, pick ${M.i+1} of ${M.total}</small></div>
    <button class="dx-ap" data-act="dxAuto" role="switch" aria-checked="${M.auto}">Autopick<span class="dx-tg${M.auto?' on':''}"></span></button></header>`;
  const clk=M.clock?`<span class="clk${myTurn&&left<=10?' low':''}" id="dx-clk">${dxClk(left)}</span>`:'';
  const bar=M.clock?`<div class="dx-tb"><i id="dx-bar" style="width:${pct.toFixed(1)}%"></i></div>`:'';
  const panel=M.paused?`<section class="dx-wb dx-pz"><div class="who"><small>Draft paused</small><b>${esc(M.g.ownerId===ME.uid?'You paused the draft':nm(M.g.ownerId)+' paused the draft')}</b></div><span class="nc">${myTurn?'You’re up next':'On deck: '+esc(dxShort(M,M.on))}</span></section>`
    :myTurn?`<section class="dx-otc" aria-live="polite"><div class="r"><div class="who"><strong>You’re up</strong><small>${esc(dxNeeds(M))}${M.clock?'':' · no pick clock'}</small></div>${clk}</div>${bar}</section>`
    :`<section class="dx-wb"><div class="who"><small>On the clock${M.ai(M.on)?' · AI team':''}</small><b>${esc(dxFull(M,M.on))}</b></div>${clk||'<span class="nc">No clock</span>'}${bar}</section>`;
  const tab=U.tab||'pl';
  const body=tab==='q'?dxQueueTab(M,R,Q,mine):tab==='bd'?dxBoard(M):tab==='ro'?dxRosters(M,R,mine):dxPlayers(M,R,Q,mine);
  let dbar='';
  if(myTurn&&tab==='pl'){const k=dxSelKey(M,R,Q),p=k&&pByKey(k),fit=p&&dxFits(M,p);
    dbar=`<div class="dx-dbar"><button class="dx-dbtn" data-act="dxDraft" data-key="${esc(k||'')}" ${p&&fit&&M.canPick?'':'disabled'}>${p?(fit?'Draft '+esc(p.name):'No open spot for a '+esc(dxPosL(p))):'No players left'}</button></div>`}
  const T=[['pl','Players','pl'],['q','Queue','q'],['bd','Board','bd'],['ro','Rosters','ro']];
  const nav=`<nav class="dx-dt" aria-label="Draft room">${T.map(([v,l,ic])=>`<button class="${tab===v?'on':''}" data-act="dxTab" data-v="${v}" aria-current="${tab===v?'page':'false'}">${dxIc(ic)}<span>${l}${v==='q'&&Q.q.length?`<i>${Q.q.length}</i>`:''}</span></button>`).join('')}</nav>`;
  return `<div class="dx-top">${head}${panel}${dxStrip(M,mine)}</div><div class="dx-body t-${tab}${dbar?' has-db':''}">${body}</div>${dbar}${nav}`;
}

/* mount: the room is its own layer over the app (outside #main), redrawn after every render(); the list keeps its scroll */
let _dxH='',_dxM=null,_dxDrag=false,_dxView='',_dxSeen={};
function dxMount(){
  let M=null;try{M=dxModel()}catch(e){console.error(e)}
  let el=document.getElementById('dx');
  _dxM=M;
  if(!M){if(el){el.remove();_dxH='';const b=document.getElementById('dr-ann');if(b&&b.classList.contains('mini'))b.remove()}document.documentElement.classList.remove('dx-on');return}
  if(UI.dx.id!==M.key){UI.dx={id:M.key,tab:'pl',pos:'ALL',q:'',srch:false,sel:null,team:M.me,sort:'tot',mg:0,lim:100};_dxH=''}
  if(!el){el=document.createElement('div');el.id='dx';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Draft room');el.innerHTML='<div id="dx-in"></div>';document.body.appendChild(el)}
  document.documentElement.classList.add('dx-on');
  dxNotice(M);
  if(_dxDrag)return;
  const h=dxHTML(M);if(h===_dxH)return;_dxH=h;
  const inn=el.querySelector('#dx-in'),b=inn.querySelector('.dx-body'),st=b?b.scrollTop:0,sg=inn.querySelector('.dx-seg'),sx=sg?sg.scrollLeft:-1;
  const ae=document.activeElement,fid=ae&&inn.contains(ae)&&ae.id,ss=fid&&ae.selectionStart!=null?ae.selectionStart:null;
  const vk=[UI.dx.tab,UI.dx.pos,UI.dx.q,UI.dx.team].join('|'),same=vk===_dxView;_dxView=vk;
  inn.innerHTML=h;
  const b2=inn.querySelector('.dx-body');if(b2&&same)b2.scrollTop=st;
  const sg2=inn.querySelector('.dx-seg');if(sg2){if(sx>=0)sg2.scrollLeft=sx;const on=sg2.querySelector('.on');if(on){const L=on.offsetLeft-sg2.offsetLeft;if(L<sg2.scrollLeft||L+on.offsetWidth>sg2.scrollLeft+sg2.clientWidth-30)sg2.scrollLeft=Math.max(0,L-40)}}
  if(sg2){const f=()=>sg2.classList.toggle('fl',sg2.scrollLeft>4);f();sg2.addEventListener('scroll',f,{passive:true})}
  /* the board opens on the pick being made */
  if(UI.dx.tab==='bd'&&!same&&b2){const c=inn.querySelector('.dx-bd td.now');if(c){const r=c.getBoundingClientRect(),br=b2.getBoundingClientRect();
    b2.scrollLeft=Math.max(0,b2.scrollLeft+r.left-br.left-(br.width-r.width)/2);b2.scrollTop=Math.max(0,b2.scrollTop+r.top-br.top-90)}}
  const tm=inn.querySelector('.dx-tms .on');if(tm&&!same)tm.scrollIntoView({block:'nearest',inline:'center'});
  {const bn=document.getElementById('dx-ban');if(bn)bn.style.bottom=dxBottom()+'px';const an=document.getElementById('dr-ann');if(an&&an.classList.contains('mini'))an.style.bottom=dxBottom()+'px'}
  if(fid){const f=document.getElementById(fid);if(f){f.focus({preventScroll:true});if(ss!=null&&f.setSelectionRange)try{f.setSelectionRange(ss,ss)}catch(_){}}}
}
/* a new pick shows as a small strip over the top of the list for a moment: it never covers your clock or blocks a tap */
function dxNotice(M){
  const n=M.picks.length,prev=_dxSeen[M.key];_dxSeen[M.key]=n;
  if(prev==null||n<=prev)return;
  const x=M.picks[n-1],p=x&&pByKey(x.key);if(!p)return;
  dxBanner(`<b>#${n}</b><span>${esc(dxFull(M,x.t))} took</span>${dxChip(p)}<b class="nmx">${esc(p.name)}</b>${x.auto?'<small>auto</small>':''}`);
}
function dxBanner(html){
  const el=document.getElementById('dx');if(!el)return;
  let b=document.getElementById('dx-ban');if(!b){b=document.createElement('div');b.id='dx-ban';b.setAttribute('role','status');el.appendChild(b)}
  b.style.bottom=dxBottom()+'px';
  b.innerHTML=html;b.classList.remove('show');void b.offsetWidth;b.classList.add('show');
  clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('show'),2600);
}
window.dxIsOpen=()=>!!document.getElementById('dx');
/* notes sit just above the Draft button (or the room's tabs): the clock and the filters at the top stay clear */
window.dxBottom=()=>{const el=document.getElementById('dx'),a=el&&(el.querySelector('.dx-dbtn')||el.querySelector('.dx-dt'));return a?Math.round(innerHeight-a.getBoundingClientRect().top+8):90};
/* the clock and its bar run on their own, so nothing redraws every second */
setInterval(()=>{const M=_dxM;if(!M||!M.clock)return;const e=document.getElementById('dx-clk');if(!e)return;const l=dxLeft(M);
  e.textContent=dxClk(l);e.classList.toggle('low',M.on===M.me&&l<=10);const b=document.getElementById('dx-bar');if(b)b.style.width=(l/M.clock*100).toFixed(1)+'%'},250);

async function dxDraftKey(M,key,btn){
  if(M.on!==M.me){say('It is not your pick yet.');return}
  if(M.paused){say('The draft is paused. Picks open again when the commissioner resumes it.');return}
  if(!M.canPick){say('Log in to draft.');return}
  const p=pByKey(key);if(!p||M.taken.has(key)){say('That player is gone. Pick another.');return}
  if(!dxFits(M,p)){say('No open spot for a '+dxPosL(p)+'.');return}
  if(btn)btn.disabled=true;UI.dx.sel=null;
  if(M.kind==='lg'){const s=openSlots(M.g,ME.uid).find(x=>slotOk(x,p));await window.draftPick(M.g,s.k,key)}
  else await mkWrite(M.m,M.i,{t:M.me,key,at:NOW()});
}
document.addEventListener('click',async e=>{
  const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;
  if(a==='dxOpen'){if(t.dataset.k==='lg'){delete UI.dxHide[t.dataset.id];render()}return}
  if(!a.startsWith('dx'))return;
  const M=_dxM;if(!M)return;const U=UI.dx;
  if(a==='dxTab'){U.tab=t.dataset.v;dxMount()}
  else if(a==='dxPos'){U.pos=t.dataset.v;U.lim=100;dxMount()}
  else if(a==='dxSort'){U.sort=t.dataset.v;if(U.sort==='ppg'&&!U.mg)U.mg=3;U.lim=100;dxMount()}
  else if(a==='dxMg'){U.mg=DX_MG[(DX_MG.indexOf(U.mg||0)+1)%DX_MG.length];U.lim=100;dxMount()}
  else if(a==='dxLim'){U.lim=(U.lim||100)+100;dxMount()}
  else if(a==='dxSrch'){U.srch=!U.srch;if(!U.srch)U.q='';dxMount();if(U.srch){const f=document.getElementById('dx-q');if(f)f.focus()}}
  else if(a==='dxRow'){if(M.on===M.me){U.sel=t.dataset.key;dxMount()}else openPlayer(t.dataset.key)}
  else if(a==='dxQ'){if(M.on===M.me)return;const o=dxQRaw(M.me,M.key),k=t.dataset.key,i=o.q.indexOf(k);if(i>=0)o.q.splice(i,1);else o.q.push(k);dxQSave(M.me,M.key,o);dxMount()}
  else if(a==='dxQDel'){const o=dxQRaw(M.me,M.key);o.q=o.q.filter(k=>k!==t.dataset.key);dxQSave(M.me,M.key,o);dxMount()}
  else if(a==='dxQAuto'){const o=dxQRaw(M.me,M.key);o.auto=o.auto===false;dxQSave(M.me,M.key,o);dxMount();say(o.auto?'Autopick takes your queue first.':'Autopick takes the best player for your open spots.')}
  else if(a==='dxAuto'){
    if(M.kind==='mk'){UI.mk.auto=!UI.mk.auto;dxMount();say(UI.mk.auto?'Autopick is on.':'Autopick is off.')}
    else{if(!M.canPick)return;const on=!M.auto;await act(()=>upsert('groups/'+M.g.id,{draft:{auto:{[ME.uid]:on}}}),on?'Autopick is on. Varsity picks from your queue, then the best player for your open spots.':'Autopick is off')}}
  else if(a==='dxDraft'){await dxDraftKey(M,t.dataset.key,t)}
  else if(a==='dxTeam'){U.team=t.dataset.v;dxMount()}
  else if(a==='dxBack'){if(M.kind==='lg'){UI.dxHide[M.g.id]=true}else{UI.mk.id=null}render()}
});
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t||!t.closest||!t.closest('#dx'))return;
  if(t.classList.contains('dx-r')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click();return}
  if(t.dataset&&t.dataset.drag!=null&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();const M=_dxM;if(!M)return;
    const o=dxQRaw(M.me,M.key),Q=dxQueue(M).q,i=+t.dataset.drag,j=i+(e.key==='ArrowUp'?-1:1);if(j<0||j>=Q.length)return;
    const a=Q.slice();[a[i],a[j]]=[a[j],a[i]];o.q=a;dxQSave(M.me,M.key,o);dxMount();const h=document.querySelector(`#dx [data-drag="${j}"]`);if(h)h.focus()}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='dx-q'){UI.dx.q=e.target.value;UI.dx.lim=100;dxMount()}});
/* drag to reorder the queue: the handle follows your finger (or mouse); rows slide out of the way; the order saves on release */
document.addEventListener('pointerdown',e=>{
  const h=e.target.closest&&e.target.closest('#dx [data-drag]');if(!h||e.button>0)return;
  const li=h.closest('li'),ol=li&&li.parentNode,M=_dxM;if(!li||!M)return;
  e.preventDefault();
  const items=[...ol.children],from=items.indexOf(li),H=li.getBoundingClientRect().height,y0=e.clientY;let to=from;
  _dxDrag=true;li.classList.add('drag');ol.classList.add('dragging');try{h.setPointerCapture(e.pointerId)}catch(_){}
  const mv=ev=>{const dy=ev.clientY-y0;li.style.transform=`translateY(${dy}px)`;
    to=Math.max(0,Math.min(items.length-1,from+Math.round(dy/H)));
    items.forEach((x,k)=>{if(x===li)return;const s=from<to&&k>from&&k<=to?-H:from>to&&k<from&&k>=to?H:0;x.style.transform=s?`translateY(${s}px)`:''})};
  const up=()=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);
    _dxDrag=false;
    if(to!==from){const Q=dxQueue(M).q.slice(),[k]=Q.splice(from,1);Q.splice(to,0,k);const o=dxQRaw(M.me,M.key);o.q=Q;dxQSave(M.me,M.key,o)}
    _dxH='';dxMount()};
  h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
});
/* ---------- scoring rules ---------- */
function viewScoring(){
  const item=(k,label,note)=>`<li><span>${label}${note?`<small>${note}</small>`:''}</span><b class="${PTS[k]<0?'neg':''}">${PTS[k]>0?'+':'−'}${Math.abs(PTS[k])}</b></li>`;
  return `<div class="head"><h2>Scoring</h2><p>How stat lines become fantasy points.</p></div>
  <div class="two">
    <section class="card"><h3>Offense</h3><ul class="rules">
      ${item('passYd','Passing yard','1 point per 25 yards')}${item('passTD','Passing touchdown')}${item('int','Interception thrown')}
      ${item('rushYd','Rushing yard','1 point per 10 yards')}${item('rushTD','Rushing touchdown')}
      ${item('rec','Reception','full point per catch')}${item('recYd','Receiving yard','1 point per 10 yards')}${item('recTD','Receiving touchdown')}${item('fumLost','Fumble lost')}
    </ul></section>
    <section class="card"><h3>Defense</h3><ul class="rules">
      ${item('tkl','Tackle')}${item('tfl','Tackle for loss')}${item('sack','Sack')}${item('dInt','Interception')}${item('pbu','Pass breakup')}${item('ff','Forced fumble')}${item('fr','Fumble recovery')}${item('dTD','Defensive touchdown')}
    </ul></section>
    <section class="card"><h3>Kicking and returns</h3><ul class="rules">
      ${item('xpm','Extra point made')}${item('xpMiss','Extra point missed')}${item('fgm','Field goal made')}${item('fgMiss','Field goal missed')}${item('retTD','Kick return touchdown')}
    </ul></section>
    <section class="card"><h3>Lineups and matchups</h3>
      <p><b>Snake draft leagues:</b> by default 1 QB, 2 RB, 2 WR, 1 TE, 1 FLEX (any RB, WR or TE), 1 DL, 1 LB, 1 DB and 1 K, plus 5 bench spots. Bench players do not count toward your lineup total, but you can swap one into a matching starting spot at any time after the draft. The league owner can change how many of each before the draft starts.</p><p><b>Budget leagues:</b> the same roster spots as a snake draft, with a $140.0M cap. Friends can pick the same players.</p>
      <p>In a league, you face one other member each week and the higher lineup total wins.</p>
      <p class="muted">Example: a QB with 250 passing yards, 3 passing TD, 1 INT and 30 rushing yards scores 10 + 12 − 2 + 3 = 23 points.</p></section>
  </div>`;
}

/* ---------- my stats ---------- */
function weekChart(p){
  if(GAME_L==='Game'){   /* v579 (owner): basketball charts each GAME (G1, G2 ...), not weeks */
    const vals=[];p.games.forEach(g=>{if(!g)return;(g.gl&&g.gl.length?g.gl:Array.from({length:g.n||1},(_,k)=>k?null:g)).forEach(y=>{if(y)vals.push(pts(y.stat))})});
    if(!vals.length)return '<p class="muted">No games yet.</p>';
    const H=140,base=108,top=22,bw=22,step=33,x0=16,W=x0*2+Math.max(8,vals.length)*step-(step-bw),max=Math.max(10,...vals),best=Math.max(...vals);
    let out=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fantasy points by game for ${esc(p.name)}"><line class="axis" x1="8" y1="${base}" x2="${W-8}" y2="${base}"/>`;
    vals.forEach((v,i)=>{const x=x0+i*step,cx=x+bw/2,h=Math.max(0,v/max*(base-top));
      out+=`<rect class="bar ${v===best?'best':''}" x="${x}" y="${base-h}" width="${bw}" height="${h}" rx="4"/><text class="vl" x="${cx}" y="${base-h-4}" text-anchor="middle">${Math.round(v)}</text><text class="wl" x="${cx}" y="${base+16}" text-anchor="middle">G${i+1}</text>`});
    return out+'</svg>'}
  const ew=endWk(p),nw=ew?Math.max(ew,p.games.reduce((a,g,i)=>g?i+1:a,0)):Math.max(WEEKS,p.games.length);
  const H=140,base=108,top=22,bw=22,step=33,x0=16,W=x0*2+Math.max(8,nw)*step-(step-bw);
  const vals=Array.from({length:nw},(_,i)=>p.games[i]?pts(p.games[i].stat):null),cw=CURW();
  const max=Math.max(10,...vals.filter(v=>v!=null)),best=Math.max(...vals.filter(v=>v!=null),0);
  let out=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fantasy points by week for ${esc(p.name)}"><line class="axis" x1="8" y1="${base}" x2="${W-8}" y2="${base}"/>`;
  vals.forEach((v,i)=>{
    const x=x0+i*step,cx=x+bw/2;
    if(v==null){out+=`<rect class="nb" x="${x}" y="${base-14}" width="${bw}" height="14" rx="4"/><text class="wl" x="${cx}" y="${base-4}" text-anchor="middle" font-size="8">${i+1>=cw?'TBD':'BYE'}</text>`}
    else{const h=Math.max(0,v/max*(base-top));out+=`<rect class="bar ${v===best?'best':''}" x="${x}" y="${base-h}" width="${bw}" height="${h}" rx="4"/><text class="vl" x="${cx}" y="${base-h-4}" text-anchor="middle">${Math.round(v)}</text>`}
    out+=`<text class="wl" x="${cx}" y="${base+16}" text-anchor="middle">W${i+1}</text>`;
  });
  return out+'</svg>';
}
/* a two-way player claims both of their profiles (offense and defense). Each keeps its own stats and its own rankings. */
function meSides(){
  const pr=myProfile();if(!pr)return[];
  const k=nmKey(mpFind(pr)||pr.name,pr.school),ms=mySec();
  /* v497: a player in another section is matched in that section's players */
  if(ms!==HOME_SEC){const X=secPl(ms);if(X){const L=X.list.filter(p=>p.mp&&nmKey(p.name,p.school)===k);if(L.length)return L}}
  return players().filter(p=>p.mp&&nmKey(p.name,p.school)===k);
}
