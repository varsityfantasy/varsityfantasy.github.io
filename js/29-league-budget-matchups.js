/* ---------- league formats ----------
   draft:  traditional snake draft, every player belongs to one team, open spots refill from free agents after the draft
   budget: salary cap like Premier League fantasy, any number of teams can own the same player */
const CAP=70,CAP_FULL=140; /* $10.0M per spot: 7 spots on the old budget roster, 14 on the new one */
const capOf=g=>g&&g.mode==='budget'&&g.roster?CAP_FULL:CAP;
const lgMode=g=>g&&g.mode==='budget'?'budget':'draft';
let _prc=null,_prcN=-1;
const _prcX={};
function priceOf(p){
  if(p&&p.ext&&SECP[p.sec]){const S_=SECP[p.sec],c=_prcX[p.sec]&&_prcX[p.sec].n===S_.list.length?_prcX[p.sec]:null;let m=c&&c.m;if(!m){m={};const by={};S_.list.forEach(x=>{(by[x.pos]=by[x.pos]||[]).push(x)});
    for(const list of Object.values(by)){const r=list.map(x=>({x,v:agg(x,'season').v})).sort((a,b)=>b.v-a.v),n=r.length;r.forEach((o,i)=>{const pct=n>1?1-i/(n-1):1;m[o.x.key]=o.v>0?Math.round((4+11*Math.pow(pct,6))*2)/2:4})}
    _prcX[p.sec]={n:S_.list.length,m}}return m[p.key]||4}
  const all=players();
  if(!_prc||_prcN!==all.length){
    _prc={};_prcN=all.length;const by={};
    all.forEach(x=>{(by[x.pos]=by[x.pos]||[]).push(x)});
    for(const list of Object.values(by)){
      const r=list.map(x=>({x,v:agg(x,'season').v})).sort((a,b)=>b.v-a.v),n=r.length;
      r.forEach((o,i)=>{const pct=n>1?1-i/(n-1):1;_prc[o.x.key]=o.v>0?Math.round((4+11*Math.pow(pct,6))*2)/2:4});
    }
  }
  return _prc[p.key]||4;
}
const money=v=>'$'+(Math.round(v*10)/10).toFixed(1)+'M';
function spent(g,uid){let t=0;for(const s of slotsOf(g)){const p=pByKey(lineupOf(g.id,uid)[s.k]);if(p)t+=priceOf(p)}return Math.round(t*10)/10}

/* ---------- budget team builder ---------- */
const BD_MIN=4;
function budgetFor(g,uid,slot){   /* the most you can spend on one spot and still afford the cheapest player for every other empty spot */
  const ro=lineupOf(g.id,uid),cur=pByKey(ro[slot]);
  const open=slotsOf(g).filter(s=>s.k!==slot&&!pByKey(ro[s.k])).length;
  return Math.round((capOf(g)-spent(g,uid)+(cur?priceOf(cur):0)-BD_MIN*open)*10)/10;
}
function budgetCard(g,uid,canEdit,ro){
  const SL=slotsOf(g),cap=capOf(g),sp=spent(g,uid),left=Math.round((cap-sp)*10)/10;
  const open=SL.filter(s=>!pByKey(ro[s.k])).length,filled=SL.length-open;
  let pj=0;const pw=CURW();SL.forEach(s=>{const p=pByKey(ro[s.k]);if(p&&!s.bench)pj+=wkProj(p,pw)});
  const avg=open?Math.max(0,left/open):0,pct=Math.min(100,sp/cap*100),over=left<0;
  const warn=open&&left<BD_MIN*open?`Not enough left to fill every spot. The cheapest player costs ${money(BD_MIN)}.`:'';
  const locked=SL.some(s=>{const p=pByKey(ro[s.k]);return p&&!s.bench&&statsIn(p)});
  return `<section class="bd-card ${over?'over':''}">
    <div class="bd-top"><div class="bd-big"><small>Left to spend</small><b>${money(left)}</b></div>
      <div class="bd-side"><span><b>${filled} of ${SL.length}</b> spots filled</span>${open?`<span><b>${money(avg)}</b> average per open spot</span>`:'<span>Team complete</span>'}</div></div>
    <div class="bd-bar"><i style="width:${pct}%"></i></div>
    <div class="bd-stats"><div><small>Spent</small><b>${money(sp)}</b></div><div><small>Budget</small><b>${money(cap)}</b></div><div><small>Projected week</small><b>${f1(pj)}</b></div></div>
    ${warn?`<p class="bd-warn">${warn}</p>`:''}
    ${canEdit?`<div class="bd-btns">${open&&filled?`<button class="btn sm" data-act="budFill">Fill empty spots</button>`:''}<button class="btn sm ${open&&filled?'ghost':''}" data-act="budBest">${filled?'Rebuild best team':'Build my best team'}</button>${filled?`<button class="btn sm ghost" data-act="budClear">Clear all</button>`:''}</div>${locked?'<p class="muted bd-note">Players whose stats are in this week stay put.</p>':''}`:''}
  </section>`;
}
/* the best team the budget allows: start everyone at the cheapest price, then keep making the upgrade that adds the most projected points per dollar */
function autoBuild(g,uid,rebuild){
  const SL=slotsOf(g),ro=lineupOf(g.id,uid),cap=capOf(g),asg={},used=new Set();
  SL.forEach(s=>{const p=pByKey(ro[s.k]);if(p&&(!rebuild||(!s.bench&&statsIn(p)))){asg[s.k]=p;used.add(p.key)}});
  const fixed=new Set(Object.keys(asg)),todo=SL.filter(s=>!fixed.has(s.k));
  const val=p=>proj(p).pts+agg(p,'season').v*.002,pool=lgPool(g),cand={};
  todo.forEach(s=>{cand[s.k]=pool.filter(p=>slotOk(s,p)&&!(s.bench&&false)).map(p=>({p,c:priceOf(p),v:s.bench?0:val(p)}))});
  let money=cap-Object.values(asg).reduce((a,p)=>a+priceOf(p),0);
  for(const s of todo){
    const c=cand[s.k].filter(x=>!used.has(x.p.key)).sort((a,b)=>a.c-b.c||b.v-a.v);
    if(!c.length)continue;
    const pick=c.filter(x=>x.c===c[0].c).sort((a,b)=>b.v-a.v)[0];
    asg[s.k]=pick.p;used.add(pick.p.key);money-=pick.c;
  }
  if(money<-1e-9)return null;
  for(let it=0;it<300;it++){
    let best=null;
    for(const s of todo){
      if(s.bench||!asg[s.k])continue;
      const cur=asg[s.k],cc=priceOf(cur),cv=val(cur);
      for(const x of cand[s.k]){
        if(used.has(x.p.key))continue;
        const dc=x.c-cc,dv=x.v-cv;
        if(dv<=1e-4||dc>money+1e-9)continue;
        const r=dc<=0?1e9+dv:dv/dc;
        if(!best||r>best.r)best={s,x,dc,r};
      }
    }
    if(!best)break;
    used.delete(asg[best.s.k].key);asg[best.s.k]=best.x.p;used.add(best.x.p.key);money-=best.dc;
  }
  const patch={};todo.forEach(s=>{patch[s.k]=asg[s.k]?asg[s.k].key:null});
  return {patch,left:Math.round(money*10)/10};
}
function draftInfo(g){
  const d=g.draft||{};
  if(lgMode(g)!=='draft')return{status:'off'};
  if(!d.status){return{status:g.createdAt&&!g.mode?'done':'pending',picks:[],order:[]}}   /* leagues made before formats existed skip the draft */
  const order=d.order||[],picks=Object.keys(d.picks||{}).map(Number).sort((a,b)=>a-b).map(i=>d.picks[i]);
  const n=order.length,total=n*draftRounds(g),i=picks.length;
  if(d.status!=='live'||i>=total)return{status:i>=total&&n?'done':d.status,order,picks,total};
  const r=Math.floor(i/n),j=i%n,uid=r%2===0?order[j]:order[n-1-j];
  return{status:'live',order,picks,total,i,round:r+1,inRound:j+1,uid};
}
function ownerOf(g,key,except){for(const m of Object.keys(g.members)){if(m===except)continue;if(Object.values(lineupOf(g.id,m)).includes(key))return m}return null}
function lineupHTML(g,uid){
  const cw=CURW(),w=UI.scope==='season'?cw:UI.scope,past=w<cw;   /* the lineup page shows one week at a time: this week, or a finished one */
  const ro=past?lineupAt(g.id,uid,w):lineupOf(g.id,uid),mine=uid===ME.uid&&ME.mode!=='readonly';
  const mode=lgMode(g),di=draftInfo(g),myTurn=di.status==='live'&&di.uid===ME.uid;
  const canEdit=mine&&!past&&(mode==='budget'||di.status==='done'),canAdd=canEdit||(mine&&!past&&myTurn);
  let total=0;
  const SL=slotsOf(g),ST=SL.filter(s=>!s.bench),BNS=SL.filter(s=>s.bench);
  const card=s=>{
    const p=pByKey(ro[s.k]),gm=p&&p.games[w-1],wp=gm?pts(gm.stat):0;if(!s.bench)total+=wp;
    const noGm=w=>{const gs=p&&fzWkGames(p.school,w);return !!(gs&&!gs.length)};   /* only this week's game, and bench players never count */
    const tag=`<span class="lg-slot">${s.label}</span>`;
    const what=s.bench?'a bench player':s.k==='FLEX'?'a RB, WR or TE':s.k==='DEF'?'a defender':s.k==='K'?'a kicker':s.k==='DL'?'a defensive lineman':s.k==='LB'?'a linebacker':s.k==='DB'?'a defensive back':'a '+s.label;
    if(!p)return `<li class="lg-card empty">${tag}${canAdd?`<button class="lg-add" data-act="lgPick" data-slot="${s.k}"><span>+</span> ${myTurn?'Draft':'Add'} ${what}${mode==='budget'?`<em class="bd-up">up to ${money(Math.max(0,budgetFor(g,uid,s.k)))}</em>`:''}</button>`:`<span class="muted">${mine&&mode==='draft'&&di.status!=='done'?(di.status==='live'?'Fill this spot on your draft turn':'Fills during the draft'):'Empty'}</span>`}</li>`;
    const lk=canEdit&&statsIn(p),lockTag='<span class="lg-lock" title="His game has started, so he is locked until next week">'+LOCK_IC+'Locked</span>';
    const acts=canEdit?(lk&&!s.bench?`<span class="lg-acts">${lockTag}</span>`:`<span class="lg-acts">${BNS.length?(lk?lockTag:`<button class="btn sm" data-act="lgSub" data-slot="${s.k}">${s.bench?'Sub in':'Sub out'}</button>`):''}<button class="btn sm ghost" data-act="lgPick" data-slot="${s.k}">Swap</button><button class="lg-x" data-act="lgClear" data-slot="${s.k}" aria-label="Remove ${esc(p.name)}">✕</button></span>`):'';
    if(mode==='budget'){const pr=priceOf(p),a2=agg(p,'season'),per=a2.n?a2.v/a2.n/pr:0;
      return `<li class="lg-card bd-c">${tag}
      <button class="lg-who" data-act="player" data-id="${esc(p.key)}">${av(p.name,p.school,40)}<span class="lt">${T10W(p,`<b>${esc(p.name)}</b>`)}<i>${pb(p.pos,p.sub,p.est)}${gtag(p)}<span>${slogo(p.school)}${esc(p.school)}</span></i></span></button>
      <span class="bd-r"><b>${money(pr)}</b><small>${gm?'wk '+w+': '+f1(wp)+' pts':noGm(w)?'<em class="lg-bye">BYE</em> wk '+w:'no game yet'}</small></span>
      <div class="bd-m">${!gm&&noGm(w)?'':`<span>proj <b>${f1(wkProj(p,w))}</b></span>`}<span>season <b>${f1(a2.v)}</b></span>${per?`<span><b>${per.toFixed(2)}</b> per $M</span>`:''}</div>
      ${acts}</li>`}
    return `<li class="lg-card">${tag}
      <button class="lg-who" data-act="player" data-id="${esc(p.key)}">${av(p.name,p.school,42)}<span class="lt">${T10W(p,`<b>${esc(p.name)}</b>`)}<i>${pb(p.pos,p.sub,p.est)}${gtag(p)}<span>${slogo(p.school)}${esc(p.school)}</span></i></span></button>
      <span class="lg-pts"><b>${f1(wp)}</b><small>${mode==='budget'?'<em class="lg-price">'+money(priceOf(p))+'</em> ':''}${!gm&&noGm(w)?`<em class="lg-bye">BYE</em> · wk ${w}`:`<em class="lg-pj">proj ${f1(wkProj(p,w))}</em> · wk ${w}${(()=>{const n=wkGmN(p,w);return n>0?` · <em class="lg-gn">${n} ${n===1?'game':'games'}</em>`:''})()}${gm?'':' · no game yet'}`} · season ${f1(agg(p,'season').v)}</small></span>
      ${canEdit?(lk&&!s.bench?`<span class="lg-acts">${lockTag}</span>`:`<span class="lg-acts">${BNS.length?(lk?lockTag:`<button class="btn sm" data-act="lgSub" data-slot="${s.k}">${s.bench?'Sub in':'Sub out'}</button>`):''}<button class="btn sm ghost" data-act="lgPick" data-slot="${s.k}">Swap</button><button class="lg-x" data-act="lgClear" data-slot="${s.k}" aria-label="Remove ${esc(p.name)}">✕</button></span>`):''}
    </li>`;
  };
  const cards=ST.map(card).join(''),bench=BNS.map(card).join('');
  const filled=ST.filter(s=>pByKey(ro[s.k])).length,bfilled=BNS.filter(s=>pByKey(ro[s.k])).length;
  const sp=mode==='budget'?spent(g,uid):0;
  const bar=mode==='budget'?budgetCard(g,uid,canEdit&&!past,lineupOf(g.id,uid)):'';
  const offS=s=>s.elig.some(e=>['QB','RB','WR','TE'].includes(e)),defS=s=>s.elig.includes('DEF');
  const grp=(t,list)=>list.length?`<div class="bd-gh"><h4>${t}</h4><small>${list.filter(s=>pByKey(ro[s.k])).length} of ${list.length}</small></div><ol class="lg-cards bud${lineupCls(uid)}">${list.map(card).join('')}</ol>`:'';
  const startHTML=mode==='budget'?grp('Offense',ST.filter(offS))+grp('Defense',ST.filter(defS))+grp('Kicker',ST.filter(s=>!offS(s)&&!defS(s))):`<ol class="lg-cards${lineupCls(uid)}">${cards}</ol>`;
  return bar+`<div class="lg-lhead"><span class="muted">${filled} of ${ST.length} starting spots filled</span><span class="lg-total"><small>Week ${w} total</small><b>${f1(total)}</b></span></div><p class="muted lg-wknote">${past?'The lineup you started in week '+w+'. Finished weeks never change.':'Your lineup total is just this week’s game. It starts at 0 and fills in as stats come in, then resets for next week’s matchup. A player locks when his game kicks off and stays locked until next week.'}</p>${startHTML}`
    +(BNS.length?`<div class="lg-bench-h"><h4>Bench</h4><small class="muted">${bfilled} of ${BNS.length} filled. Bench players do not score${canEdit?'. Tap Sub in to move one into a matching starting spot.':'.'}</small></div><ol class="lg-cards lg-bench${lineupCls(uid)}">${bench}</ol>`:'')+(canEdit?wvHTML(g):'');
}
/* ---------- trades: swap any number of players for any number, after the draft ----------
   A team that gets more players than it sends has to drop players to make room. Dropped players go back to free agency. */
const tdlOf=g=>!g?0:g.tdl==null?(typeof LG_PO!=='undefined'&&LG_PO?PO_W0-2:0):(+g.tdl||0);   /* default: 2 weeks before the playoffs; 0 = no deadline */
const tdlPast=g=>{const d=tdlOf(g);return !!(d&&CURW()>d)};   /* owner (Dec 9): commissioner trade deadline, no trades after that week */
const tradesOn=g=>lgMode(g)==='draft'&&draftInfo(g).status==='done'&&!tdlPast(g);
const lgNoteHTML=g=>g&&g.note&&g.note.t&&!isBlocked(g.ownerId)?`<section class="card lg-note"><b>From the commissioner</b>${safeLeague(g)}<p>${esc(g.note.t)}</p></section>`:'';
const trArr=v=>Array.isArray(v)?v:(v?[v]:[]);
/* where a team's players would sit after a trade: matches each incoming player to a spot that is open, being vacated or being dropped.
   returns the spot changes, or null if somebody has nowhere to go */
function planSide(g,uid,out,inc,drops){
  const SL=slotsOf(g),ro=lineupOf0(g.id,uid),mine=new Set(Object.values(ro).filter(Boolean));
  const outS=new Set(out),dropS=new Set(drops);
  if(out.some(k=>!mine.has(k))||drops.some(k=>!mine.has(k)||outS.has(k)))return null;
  const free=SL.filter(s=>!ro[s.k]||outS.has(ro[s.k])||dropS.has(ro[s.k]));
  /* spots being vacated by the traded players come first, then open ones, drops last, so drops are only used when needed */
  const rank=s=>outS.has(ro[s.k])?0:!ro[s.k]?1:2;free.sort((a,b)=>rank(a)-rank(b));
  const pl=inc.map(pByKey);if(pl.some(p=>!p))return null;
  const owner={};   /* spot key -> index of incoming player */
  const tryP=(i,seen)=>{for(const s of free){if(seen.has(s.k)||!slotOk(s,pl[i]))continue;seen.add(s.k);if(owner[s.k]===undefined||tryP(owner[s.k],seen)){owner[s.k]=i;return true}}return false};
  for(let i=0;i<pl.length;i++)if(!tryP(i,new Set()))return null;
  const ch=[];
  for(const s of SL){
    const old=ro[s.k]||'';let nw=old;
    if(owner[s.k]!==undefined)nw=inc[owner[s.k]];else if(outS.has(old)||dropS.has(old))nw='';
    if(nw!==old)ch.push({s:s.k,o:old,n:nw});
  }
  return ch;
}
/* how many players a team has to drop to take these in, going by open spots only (fit can still ask for more) */
function dropsNeeded(g,uid,out,inc){
  const ro=lineupOf(g.id,uid),SL=slotsOf(g),outS=new Set(out);
  const free=SL.filter(s=>!ro[s.k]||outS.has(ro[s.k])).length;
  return Math.max(0,inc.length-free);
}
const trLocked=ks=>ks.map(pByKey).find(p=>p&&statsIn(p));
/* why a pending trade cannot go through right now, or '' if it can. dropsTo: who the accepting team drops */
function tradeProblem(g,t,dropsTo){
  if(tdlPast(g))return 'The trade deadline has passed';
  if(!tradesOn(g))return 'Trades open once the draft is done';
  const give=trArr(t.give),want=trArr(t.want),fd=trArr(t.fdrop);
  if(!give.length||!want.length)return 'A trade needs players on both sides';
  const lk=trLocked([...give,...want,...fd,...(dropsTo||[])]);if(lk)return LOCK_MSG(lk);
  if(!planSide(g,t.from,give,want,fd))return nm(t.from)+'’s team can no longer make this trade work';
  if(dropsTo&&!planSide(g,t.to,want,give,dropsTo))return nm(t.to)+'’s team can no longer make this trade work';
  return '';
}
const trNames=ks=>trArr(ks).map(k=>{const p=pByKey(k);return p?`${T10W(p,`<b>${esc(p.name)}</b>`)} <small class="muted">${p.pos==='DEF'?esc(p.sub||'DEF'):p.pos}</small>`:'a player'}).join(', ');
function tradesHTML(g){
  if(!tradesOn(g)||ME.mode==='guest')return '';
  const T=Object.values(g.trades||{}).filter(Boolean).sort((a,b)=>(b.at||0)-(a.at||0));
  const who=(u,y,o)=>u===ME.uid?y:o;
  const line=t=>`${esc(who(t.from,'You',nm(t.from)))} ${t.from===ME.uid?'send':'sends'} ${trNames(t.give)} for ${esc(who(t.to,'your',nm(t.to)+'’s'))} ${trNames(t.want)}${trArr(t.fdrop).length?` <small class="muted">(${esc(who(t.from,'You',nm(t.from)))} ${t.from===ME.uid?'drop':'drops'}: ${trNames(t.fdrop).replace(/<[^>]+>/g,'')})</small>`:''}${trArr(t.td).length?` <small class="muted">(${esc(who(t.to,'You',nm(t.to)))} ${t.to===ME.uid?'drop':'drops'}: ${trNames(t.td).replace(/<[^>]+>/g,'')})</small>`:''}`;
  const inc=T.filter(t=>t.status==='pending'&&t.to===ME.uid&&!isBlocked(t.from)),out=T.filter(t=>t.status==='pending'&&t.from===ME.uid),done=T.filter(t=>t.status==='accepted').slice(0,4);
  const row=(t,btns)=>`<li><span>${t.ctr?'<small class="tr-ctr">Counter offer</small> ':''}${line(t)}</span><span class="tr-b">${btns}</span></li>`;
  const body=[
    ...inc.map(t=>row(t,`<button class="btn sm" data-act="trAccept" data-id="${esc(t.id)}">Accept</button><button class="btn sm ghost" data-act="trCounter" data-id="${esc(t.id)}">Counter</button><button class="btn sm ghost" data-act="trDecline" data-id="${esc(t.id)}">Decline</button>`)),
    ...out.map(t=>row(t,`<span class="muted">Waiting for ${esc(nm(t.to))}</span><button class="btn sm ghost" data-act="trCancel" data-id="${esc(t.id)}">Cancel</button>`))
  ].join('');
  return `<section class="card tr-card"><div class="qh"><h3>Trades</h3><button class="btn sm" data-act="trNew" ${Object.keys(g.members).length<2?'disabled':''}>Propose a trade</button></div>
    <p class="muted">Trade players with a teammate. They have to accept.</p>
    ${body?`<ul class="tr-list">${body}</ul>`:'<p class="hint">No trades waiting.</p>'}
    ${done.length?`<div class="tr-done"><small class="muted">Recent trades</small><ul class="tr-list">${done.map(t=>`<li><span>${line(t)}</span></li>`).join('')}</ul></div>`:''}</section>`;
}
/* ---------- league chat: messages live on the league itself (groups/<id>.chat), so every member sees them ---------- */
const CHAT_MAX=300,CHAT_SHOW=50,CHAT_RX=['👍','😂','🔥','💀','👀','🏆'];

function chatLogHTML(g){
  const msgs=Object.entries(g.chat||{}).map(([id,m])=>m&&m.t&&!isBlocked(m.u)?Object.assign({id},m):null).filter(Boolean).sort((a,b)=>(a.at||0)-(b.at||0)).slice(-CHAT_SHOW);
  const when=at=>{try{return new Date(at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}catch(_){return ''}};
  const can=ME.mode!=='readonly'&&ME.mode!=='guest';
  const rx=m=>{const c={};for(const [u,e] of Object.entries(m.r||{}))if(e&&CHAT_RX.includes(e)){(c[e]=c[e]||[]).push(u)}
    const chips=CHAT_RX.filter(e=>c[e]).map(e=>`<button class="ch-rc ${c[e].includes(ME.uid)?'on':''}" data-act="chatRx" data-id="${esc(m.id)}" data-e="${e}" title="${esc(c[e].map(u=>u===ME.uid?'You':nm(u)).join(', '))}" ${can?'':'disabled'}>${e} ${c[e].length}</button>`).join('');
    const pick=UI.chatRx===m.id?`<span class="ch-pk">${CHAT_RX.map(e=>`<button data-act="chatRx" data-id="${esc(m.id)}" data-e="${e}" aria-label="React ${e}">${e}</button>`).join('')}</span>`:'';
    return (chips||can)?`<div class="ch-rx">${chips}${can?`<button class="ch-ra" data-act="chatRxPick" data-id="${esc(m.id)}" aria-label="Add a reaction">${UI.chatRx===m.id?'×':'+'}</button>`:''}${pick}</div>`:''};
  const row=m=>m.k==='tx'?`<li class="ch-m ch-sys ch-tx"><div class="ch-h"><b>League move</b><small class="muted">${esc(when(m.at))}</small></div><p>${esc(m.t)}</p></li>`   /* lgLog (js/30) */
    :m.k==='recap'?`<li class="ch-m ch-sys"><div class="ch-h"><b>📰 ${esc(m.u===ME.uid?'You':nm(m.u))} shared the weekly recap</b><small class="muted">${esc(when(m.at))}</small></div><p>${esc(m.t)}</p>${rx(m)}</li>`
    :`<li class="ch-m ${m.u===ME.uid?'me':''} ${eqOf(m.u,'bubble')?'bu '+eqOf(m.u,'bubble'):''}" style="${eqOf(m.u,'bubble')?cosStyle(eqOf(m.u,'bubble')):''}"><div class="ch-h"><b>${nmC(m.u,esc(m.u===ME.uid?'You':nm(m.u)))}</b>${titleOf(m.u)?`<span class="ti r-${ITEM[eqOf(m.u,'title')].r}">${esc(titleOf(m.u))}</span>`:''}<small class="muted">${esc(when(m.at))}</small>${m.u===ME.uid&&ME.mode!=='readonly'?`<button class="ch-x" data-act="chatDel" data-id="${esc(m.id)}" aria-label="Delete message">Delete</button>`:''}${m.u!==ME.uid&&safeOn()?safeBtns(m.u,'chat',m.id):''}</div><p>${esc(m.t)}</p>${rx(m)}</li>`;
  return msgs.map(row).join('')||'<li class="hint">No messages yet. Say hi to your league.</li>';
}
/* new messages show up even while you are typing in the chat box: only the message list is redrawn, never the box */
function refreshChat(){
  const g=curGroup(),el=document.getElementById('chat-log');if(!g||!el)return;
  const atEnd=el.scrollHeight-el.scrollTop-el.clientHeight<40;
  el.innerHTML=chatLogHTML(g);if(atEnd)el.scrollTop=el.scrollHeight;
}
/* sent with a button and the Enter key, not a form, because some embedded views block form submission */
async function sendChat(){
  const g=curGroup(),el=document.getElementById('chat-in');if(!g||!el)return;
  const txt=el.value.trim().slice(0,CHAT_MAX);if(!txt)return;
  if(!g.members[ME.uid]){say('Join the league to chat');return}
  const mid='m'+NOW()+Math.random().toString(36).slice(2,5);
  UI.chatDraft='';el.value='';
  await act(()=>upsert('groups/'+g.id,{chat:{[mid]:{u:ME.uid,t:txt,at:NOW()}}}));
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.target&&e.target.id==='chat-in'){e.preventDefault();sendChat()}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='rcCode'){const v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);if(v!==e.target.value)e.target.value=v;UI.rcCode=v}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='rcCode'){e.preventDefault();rcoJoin()}});
/* The Weekly: an automatic recap of the last finished week in a league (top score, biggest win, closest game, best player) */
function recapData(g){
  const ids=Object.keys(g.members).sort(),cw=CURW(),sw=startWeek(g),w=cw-1;
  if(ids.length<2||w<sw)return null;
  const sc={};ids.forEach(u=>sc[u]=lineupWeek(g.id,u,w));
  if(!ids.some(u=>sc[u]>0))return null;
  const prs=lgPairs(g,w),part=new Set(prs.flat().filter(Boolean));if(part.size<2)return null;
  const games=prs.filter(([a,b])=>a&&b).map(([a,b])=>({a,b,sa:sc[a],sb:sc[b],m:Math.abs(sc[a]-sc[b])}));
  const pids=ids.filter(u=>part.has(u)),top=pids.reduce((x,u)=>sc[u]>sc[x]?u:x,pids[0]);
  const big=games.slice().sort((x,y)=>y.m-x.m)[0],close=games.filter(x=>x.sa||x.sb).sort((x,y)=>x.m-y.m)[0];
  let star=null;for(const u of pids){const ro=lineupAt(g.id,u,w);for(const sl of slotsFor(g.id)){const p=pByKey(ro[sl.k]);if(!p||!p.games[w-1])continue;const v=lgPts(g.id,p.games[w-1].stat);if(!star||v>star.v)star={p,v,u}}}
  const win=x=>x.sa>=x.sb?[x.a,x.b,x.sa,x.sb]:[x.b,x.a,x.sb,x.sa];
  return{w,top,ts:sc[top],big:big&&win(big),close:close&&close!==big?win(close):null,star};
}
function recapText(g,r){
  const n=u=>nm(u);const L=[`Week ${r.w} recap for ${g.name}.`,`Top score: ${n(r.top)} with ${f1(r.ts)}.`];
  if(r.big)L.push(`Biggest win: ${n(r.big[0])} beat ${n(r.big[1])}, ${f1(r.big[2])} to ${f1(r.big[3])}.`);
  if(r.close)L.push(`Closest game: ${n(r.close[0])} edged ${n(r.close[1])}, ${f1(r.close[2])} to ${f1(r.close[3])}.`);
  if(r.star)L.push(`Player of the week: ${r.star.p.name} (${r.star.p.school}) put up ${f1(r.star.v)} for ${n(r.star.u)}.`);
  return L.join(' ');
}
function weeklyHTML(g){
  if(ME.mode==='guest'||!g.members[ME.uid])return '';
  const r=recapData(g);if(!r)return '';
  const it=(lbl,main,sub)=>`<div class="wk-it"><small>${lbl}</small><b>${main}</b>${sub?`<span class="muted">${sub}</span>`:''}</div>`;
  const shared=Object.values(g.chat||{}).some(m=>m&&m.k==='recap'&&m.w===r.w);
  return `<section class="card wk-card"><div class="qh"><h3>The Weekly <span class="muted">· Week ${r.w}</span></h3>${ME.mode==='readonly'||shared?'':`<button class="btn sm ghost" data-act="recapShare" data-w="${r.w}">Share to chat</button>`}</div>
    <div class="wk-grid">${it('Top score',esc(nm(r.top)),f1(r.ts)+' pts')}
    ${r.big?it('Biggest win',esc(nm(r.big[0])),`beat ${esc(nm(r.big[1]))} ${f1(r.big[2])}–${f1(r.big[3])}`):''}
    ${r.close?it('Closest game',esc(nm(r.close[0])),`edged ${esc(nm(r.close[1]))} ${f1(r.close[2])}–${f1(r.close[3])}`):''}
    ${r.star?it('Player of the week',esc(r.star.p.name),`${f1(r.star.v)} pts for ${esc(nm(r.star.u))}`):''}</div></section>`;
}
function chatHTML(g){
  if(ME.mode==='guest'||!g.members[ME.uid])return '';
  return `<section class="card ch-card"><div class="qh"><h3>League chat</h3><span class="muted">${Object.keys(g.members).length} ${Object.keys(g.members).length===1?'member':'members'}</span></div>
    <ul class="ch-log" id="chat-log" aria-live="polite">${chatLogHTML(g)}</ul>
    ${ME.mode==='readonly'?'':`<div class="ch-form" id="chat-form"><input id="chat-in" maxlength="${CHAT_MAX}" placeholder="Message your league" aria-label="Message your league" autocomplete="off" enterkeyhint="send" value="${esc(UI.chatDraft||'')}"><button class="btn" type="button" data-act="chatSend">Send</button></div>`}
    ${Object.keys(g.chat||{}).length>CHAT_SHOW?`<p class="muted">Showing the latest ${CHAT_SHOW} messages.</p>`:''}</section>`;
}
function matchupsHTML(g){
  const ids=Object.keys(g.members).sort(),cw=CURW();
  if(ids.length<2)return '';
  const sw=startWeek(g),w=Math.min(Math.max(sw,UI.mw||cw),cw);
  const prs=lgPairs(g,w);
  const side=(u,r)=>`<span class="side ${r?'r':''}">${crestOr(u,34)}<b>${nmC(u,esc(nm(u)))}${u===ME.uid?' (you)':''}</b></span>`;
  const rows=prs.map(([a,b])=>{
    if(!a||!b){const x=a||b;return `<div class="mu">${side(x)}<span class="sc">${f1(lineupWeek(g.id,x,w))}</span><span></span><span class="bye">Bye week</span></div>`}
    const px=w>=PO_W0?poGameOf(poBuild(g),a,w):null,sa=lineupWeek(g.id,a,w),sb=lineupWeek(g.id,b,w),done=px?!!px.done:w<cw;
    return `<div class="mu"><span class="${done&&sa>sb?'win':''}">${side(a)}</span><span class="sc">${f1(sa)} – ${f1(sb)}</span><span class="${done&&sb>sa?'win':''}">${side(b,true)}</span></div>`;
  }).join('');
  return `<section class="card"><div class="qh"><h3>All matchups</h3><span class="pill ${w<cw?'final':'live'}">${w<cw?'Final':'In progress'}</span></div>
    <div class="wks" role="group" aria-label="Week">${Array.from({length:cw-sw+1},(_,i)=>sw+i).map(x=>`<button class="chip" data-act="mweek" data-w="${x}" aria-pressed="${x===w}">Wk ${x}</button>`).join('')}</div>
    <div>${rows||'<p class="muted">No matchups this week.</p>'}</div><p class="muted">${w>=PO_W0&&poBuild(g)?'These are playoff games. Open the Playoffs card for the full bracket.':'Each week you face one other member. The higher lineup total wins.'}</p></section>`;
}
/* Fantasy tab (5B step 2): a league switcher pill and compact actions on top, then the league home.
   Mock drafts open from the "Mock draft" chip; School Cup was removed (owner Nov 29; old prizes open in the Locker). */
const FZI=(()=>{const w=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;return {
  caret:w('<path d="M7 10l5 5 5-5"/>'),back:w('<path d="M15 5l-7 7 7 7"/>'),chev:w('<path d="M9 5l7 7-7 7"/>'),
  plus:w('<path d="M12 5v14M5 12h14"/>'),key:w('<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3M14 9l2 2"/>'),
  mock:w('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 10h7M8.5 14h7M8.5 18h4"/>'),
  team:w('<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 19c.4-3.6 2.8-5.5 5.5-5.5s5.1 1.9 5.5 5.5M14.5 14.2c.8-.5 1.7-.7 2.5-.7 2.3 0 4 1.5 4.5 4.5"/>'),
  check:w('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}})();
function viewGroups(){
  if(UI.ltab==='pkl'){UI.ltab='leagues';UI.lgk='pk'}
  if(UI.ltab==='mock')return `<div class="head"><h2>Mock Draft</h2><p>Practice drafting. It never touches your leagues or tokens.</p></div>
    <div class="fz-bar fz-top"><button class="fz-chip fz-bk" data-act="ltab" data-v="leagues">${FZI.back}My leagues</button><span class="fz-now">Mock draft</span></div>`+mockHTML();
  return viewGroups0();
}
/* a team's slot chip, logo and this week's line for the compact lineup on the league home */
document.addEventListener('click',e=>{if(UI.lgMenu&&e.target&&e.target.closest&&!e.target.closest('.fz-sww')){UI.lgMenu=false;render(true)}});
const fzPosCls=p=>p?(p.pos==='DEF'?'DEF':p.pos):'';
const fzLogo=s=>{const u=logoFor(s);return u?`<img class="fz-lg" src="${u}" alt="" width="28" height="28" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fz-lg fz-ini'}))">`:'<span class="fz-lg fz-ini" aria-hidden="true"></span>'};
/* a school's games in week w (basketball can have two or three): [] when that week's schedule is listed without one, null when unknown */
let _fzG=null,_fzGN=-1;
function fzWkGames(s,w){if(!GAMES||!GAMES.games)return null;if(_fzGN!==GAMES.games.length){_fzG={};_fzGN=GAMES.games.length}const ck=s+'|'+w;if(ck in _fzG)return _fzG[ck];return _fzG[ck]=fzWkGames0(s,w)}
function fzWkGames0(s,w){let any=false;const out=[];for(const x of GAMES.games){if(x.w!==w)continue;any=true;if(x.h===s||x.a===s)out.push(x)}return any?out.sort((a,b)=>a.d<b.d?-1:1):null}
/* this week's points for a starter: the real score once stats are in, 0 with no game this week, else the projection */
/* a starter's projection for week w: 0 when the school has no game that week (the full lineup editor and budget card use this too, so they match the home) */
/* owner (Dec 9): how many games the player's school plays in week w (null: schedule unknown) */
const wkGmN=(p,w)=>{const gs=p&&fzWkGames(p.school,w);return gs?gs.length:null};
/* owner (Dec 9): the projection covers the whole week. Basketball (WK_MULTI) turns the usual weekly number into a per-game rate
   (divided by the school's average games in the weeks he played) and multiplies by this week's games. Football is one game a week. */
const WK_MULTI=false;
const wkAvgN=p=>{let s=0,n=0;(p.games||[]).forEach((g,i)=>{if(!g)return;const gs=fzWkGames(p.school,i+1),c=gs?gs.length:0;if(c>0){s+=c;n++}});return n?s/n:1};
function wkProj(p,w){const gs=fzWkGames(p.school,w);if(gs&&!gs.length)return 0;const b=proj(p).pts||0;if(!WK_MULTI||!gs)return b;return Math.round(b/wkAvgN(p)*gs.length*10)/10}
const fzWkPts=(p,w)=>{if(p.games[w-1])return pts(p.games[w-1].stat);return wkProj(p,w)};
function fzGameLine(p,w){
  /* this week's real game: "at Mt. Carmel, Fri" before it, "vs Del Norte, final" after; "2 games, final" for a basketball week */
  const s=p.school,gs=fzWkGames(s,w),done=x=>x.hs!=null&&x.as!=null;
  if(gs&&gs.length){const nx=gs.find(x=>!done(x)),gm=nx||gs[gs.length-1],home=gm.h===s;
    if(!nx&&gs.length>1)return `${gs.length} games, final`;
    const day=nx?new Date(gm.d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}):'';
    return `${home?'vs':'at'} ${esc(home?gm.a:gm.h)}, ${nx?day:'final'}${nx&&gs.length>1?` (${gs.length} games)`:''}`}
  if(p.games[w-1])return 'Played week '+w;
  if(gs&&!gs.length)return 'BYE · no game this week';
  const i=proj(p).info;if(!i)return esc(s);if(i.bye)return 'BYE · no game this week';
  const day=String(i.date||'').split(',')[0];
  return `${i.home?'vs':'at'} ${esc(i.opp)}${day?', '+esc(day):''}`;
}
/* the best player you could put in an empty spot right now: undrafted in a snake league, affordable in a budget one */
function fzBestFA(g,uid,s){
  const mode=lgMode(g),ro=lineupOf(g.id,uid),mine=new Set(Object.values(ro).filter(Boolean));
  const taken=mode==='budget'?mine:draftedSet(g),cap=mode==='budget'?budgetFor(g,uid,s.k):Infinity;
  let best=null,bv=-1;
  for(const p of lgPool(g)){if(taken.has(p.key)||!slotOk(s,p))continue;if(mode==='budget'&&priceOf(p)>cap)continue;
    const v=wkProj(p,CURW());if(v>bv){bv=v;best=p}}
  return best;
}
function fzLineupHTML(g,uid){
  const cw=CURW(),ro=lineupOf(g.id,uid),mine=uid===ME.uid&&ME.mode!=='readonly',mode=lgMode(g),di=draftInfo(g);
  const canAdd=mine&&(mode==='budget'||di.status==='done');   /* during the draft, picks happen in the draft room */
  /* v997 (owner): the bench shows under the starters as part of the team; it never counts toward the matchup score */
  const SL=slotsOf(g),ST=SL.filter(s=>!s.bench),BN=SL.filter(s=>s.bench);
  let bnHint=0;   /* the free-agent hint shows on the first empty bench spot only */
  const row=s=>{
    const p=pByKey(ro[s.k]),lab=s.bench?'BN':s.k==='FLEX'?'FLX':s.label;
    if(!p){const fa=canAdd&&!(s.bench&&bnHint++)?fzBestFA(g,uid,s):null,what=s.bench?'Bench spot':s.k==='FLEX'?'Flex':s.label;
      return `<li class="fz-e${canAdd?' on':''}"><span class="fz-ps">${esc(lab)}</span><span class="fz-slot" aria-hidden="true"></span><div class="fz-nm"><b>${esc(what)} is empty</b><small>${canAdd?(fa?`Best free agent: ${esc(fa.name)}, ${f1(wkProj(fa,cw))}${wvUntil(g,fa)?' · on waivers':''}`:'Pick anyone who fits this spot'):mode==='draft'&&di.status!=='done'?'Fills during the draft':'Empty'}</small></div>${canAdd?`<button class="fz-add" data-act="lgPick" data-slot="${s.k}" aria-label="Add a player at ${esc(what)}">Add</button>`:''}</li>`}
    const gm=p.games[cw-1],v=f1(fzWkPts(p,cw));
    return `<li><button class="fz-row" data-act="player" data-id="${esc(p.key)}"><span class="fz-ps ${fzPosCls(p)}">${esc(lab)}</span>${fzLogo(p.school)}<span class="fz-nm"><b>${esc(p.name)}${statsIn(p)?'<i class="fz-lk" title="Locked: his game has started">'+LOCK_IC+'</i>':''}</b><small>${fzGameLine(p,cw)}</small></span><span class="fz-pj${gm?' in':''}">${v}<small>${gm?'pts':'proj'}</small></span></button></li>`;
  };
  return `<ol class="fz-lu">${ST.map(row).join('')}</ol>`+(BN.length?`<div class="fz-bn-h"><b>Bench</b><small>Doesn’t count toward your score</small></div><ol class="fz-lu fz-bn">${BN.map(row).join('')}</ol>`:'')+(mine?wvHTML(g):'');
}

/* ---------- waivers (v1000): the panel under your lineup, the claim sheet, cancel. The rules and processing are in js/05 (wvRuns) ---------- */
const wvPn=k=>{const p=pByKey(k);return p?esc(p.name):'a player'};
const _wvSaved=new Set();
function wvHTML(g){
  if(!wvOn(g)||!g.members[ME.uid])return '';
  const R=wvRuns(g),now=NOW(),owned=draftedSet(g),SL=slotsOf(g),can=ME.mode!=='readonly';
  /* claims you won that your lineup has not saved yet: save once now, so the result is written down (and logged) */
  const wx=wvDoc(ME.uid,'wx',g.id),fresh=R.won.filter(c=>c.uid===ME.uid&&wx[c.id]==null).map(c=>c.id).join();
  if(fresh&&can&&ME.mode!=='offline'&&!(typeof VA!=='undefined'&&VA)&&!_wvSaved.has(g.id+fresh)){_wvSaved.add(g.id+fresh);setTimeout(()=>saveLineup(g,{},null),0)}
  const myP=R.pend.filter(c=>c.uid===ME.uid).sort((a,b)=>a.p-b.p||a.at-b.at),pc=new Set(myP.map(c=>c.k));
  /* who is on waivers: players whose school kicked off in the last day or so, and players dropped lately */
  const hot=new Set(),drp=new Set(),K=koIdx();
  for(const sc in K){const a=K[sc];for(let i=a.length-1;i>=0;i--)if(a[i].ms<=now){if(wvNext(a[i].ms+DAYMS)>now)hot.add(sc);break}}
  Object.keys(g.members).forEach(u=>Object.keys(wvDoc(u,'wd',g.id)).forEach(k=>drp.add(k)));R.won.forEach(c=>{if(c.d)drp.add(c.d)});
  const list=lgPool(g).filter(p=>(hot.has(p.school)||drp.has(p.key))&&!owned.has(p.key)&&SL.some(s=>slotOk(s,p)))
    .map(p=>({p,t:wvUntil(g,p,owned),v:wkProj(p,CURW())})).filter(x=>x.t).sort((a,b)=>b.v-a.v||(a.p.key<b.p.key?-1:1)).slice(0,5);
  const res=[...R.won.filter(c=>c.uid===ME.uid).map(c=>({c,w:1})),...R.lost.filter(c=>c.uid===ME.uid).map(c=>({c,w:0}))].filter(x=>now-x.c.P<2*DAYMS).sort((a,b)=>b.c.P-a.c.P).slice(0,3);
  return `<section class="wv" aria-label="Waivers"><div class="wv-h"><h3>Waivers</h3><small>Claims run daily at 3am</small></div>
    <div class="wv-pr"><small>Priority</small><ol>${R.prio.map((u,i)=>`<li${u===ME.uid?' class="me"':''}><b>${i+1}</b>${esc(u===ME.uid?'You':nm(u))}</li>`).join('')}</ol></div>
    ${myP.length?`<h4 class="wv-s">Your claims</h4><ul class="wv-l">${myP.map(c=>`<li><span class="wv-n"><b>${wvPn(c.k)}</b><small>${c.d?'Drop '+wvPn(c.d)+' · ':''}runs ${wvWhen(c.p)}</small></span>${can?`<button class="btn sm ghost" data-wv="cancel" data-cid="${esc(c.id)}">Cancel</button>`:''}</li>`).join('')}</ul>`:''}
    ${res.length?`<ul class="wv-l wv-res">${res.map(x=>`<li><span class="wv-n"><b>${x.w?'Won':'Missed'} ${wvPn(x.c.k)}</b><small>${x.w?(x.c.d?'Dropped '+wvPn(x.c.d):'Added to your team'):x.c.to?'Went to '+esc(nm(x.c.to))+' (higher priority)':'The drop was no longer possible'}</small></span></li>`).join('')}</ul>`:''}
    <h4 class="wv-s">On waivers</h4>
    ${list.length?`<ul class="wv-l">${list.map(x=>`<li>${fzLogo(x.p.school)}<button class="wv-n" data-act="player" data-id="${esc(x.p.key)}"><b>${esc(x.p.name)}</b><small>${esc(x.p.pos)} · <span class="wv-tag">Waivers · clears ${wvWhen(x.t)}</span></small></button>${can?(pc.has(x.p.key)?'<span class="wv-on">Claimed</span>':`<button class="fz-add" data-wv="claim" data-id="${esc(x.p.key)}" aria-label="Claim ${esc(x.p.name)}">Claim</button>`):''}</li>`).join('')}</ul>`
      :'<p class="muted wv-none">Nobody right now. A player is on waivers for a day after he is dropped or his game kicks off. Everyone else is an instant add.</p>'}
  </section>`;
}
/* the claim sheet: pick who to drop (or none, when a spot is open) */
function wvClaimOpen(g,k,d){
  const p=pByKey(k);if(!p||!g)return;const until=wvUntil(g,p);
  if(!until){say(p.name+' is not on waivers any more');render(true);return}
  const SL=slotsOf(g),ro=lineupOf(g.id,ME.uid),open=SL.some(s=>!ro[s.k]&&(s.bench||slotOk(s,p)));
  const mine=SL.map(s=>({s,q:pByKey(ro[s.k])})).filter(x=>x.q),lk=x=>!x.s.bench&&statsIn(x.q),R=wvRuns(g);
  let sel=d&&mine.some(x=>x.q.key===d&&!lk(x))?d:open?'':null;
  const row=(v,t,sub,off)=>`<li><label class="wv-o${off?' off':''}"><input type="radio" name="wvd" value="${esc(v)}" ${sel===v?'checked':''} ${off?'disabled':''}><span><b>${t}</b><small>${sub}</small></span></label></li>`;
  document.querySelectorAll('.wv-bg').forEach(x=>x.remove());
  const el=document.createElement('div');el.className='pk-bg wv-bg';
  el.innerHTML=`<div class="pk" role="dialog" aria-modal="true" aria-label="Claim ${esc(p.name)}"><div class="pk-h"><h3>Claim ${esc(p.name)}</h3><button class="lg-x" data-wvx="close" aria-label="Close">✕</button></div>
    <p class="pk-sum"><span class="wv-tag">Waivers · clears ${wvWhen(until)}</span> Claims run then in waiver priority order (you are #${R.prio.indexOf(ME.uid)+1}); the team that gets him moves to the back.</p>
    <ul class="wv-dl">${open?row('','No drop','He takes an open spot',false):''}${mine.map(x=>row(x.q.key,'Drop '+esc(x.q.name),esc(x.s.bench?'Bench':x.s.label)+(lk(x)?' · locked, his game has started':''),lk(x))).join('')}</ul>
    <div class="wv-ft"><button class="btn" data-wvx="ok">Place claim</button></div></div>`;
  el.addEventListener('click',async e=>{
    if(e.target===el||e.target.closest('[data-wvx=close]')){el.remove();return}
    if(!e.target.closest('[data-wvx=ok]'))return;
    const r=el.querySelector('input[name=wvd]:checked');if(!r){say('Pick a player to drop');return}
    const dk=r.value,ds=!!(dk&&mine.some(x=>x.q.key===dk&&!x.s.bench)),t=NOW(),cl={};
    Object.entries(wvDoc(ME.uid,'wc',g.id)).forEach(([id,c])=>{if(c&&c.k===k&&+c.p>t)cl[id]=null});   /* a new claim for the same player replaces the old one */
    cl[t.toString(36)+Math.random().toString(36).slice(2,6)]={k,d:dk,ds,at:t,p:until,w:CURW()};
    el.remove();
    if(await act(()=>upsert('lineups/'+ME.uid,{wc:{[g.id]:cl}}),'Claim placed. It runs '+wvWhen(until)))render(true);
  });
  document.body.appendChild(el);
}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-wv]');if(!b)return;
  const g=curGroup();if(!g)return;e.stopPropagation();
  if(b.dataset.wv==='claim'){if(typeof needJoin==='function'&&needJoin('claim a player'))return;wvClaimOpen(g,b.dataset.id,'');return}
  if(b.dataset.wv==='cancel'){const id=b.dataset.cid,c=wvDoc(ME.uid,'wc',g.id)[id];if(!c)return;
    if(NOW()>=+c.p){say('That claim already ran');render(true);return}
    if(await act(()=>upsert('lineups/'+ME.uid,{wc:{[g.id]:{[id]:null}}}),'Claim canceled'))render(true)}
});
