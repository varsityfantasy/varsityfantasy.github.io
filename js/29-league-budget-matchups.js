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
    const lk=canEdit&&statsIn(p),lockTag='<span class="lg-lock" title="Stats are in for this week, so this player is locked until next week">Locked this week</span>';
    const acts=canEdit?(lk&&!s.bench?`<span class="lg-acts">${lockTag}</span>`:`<span class="lg-acts">${BNS.length?(lk?lockTag:`<button class="btn sm" data-act="lgSub" data-slot="${s.k}">${s.bench?'Sub in':'Sub out'}</button>`):''}<button class="btn sm ghost" data-act="lgPick" data-slot="${s.k}">Swap</button><button class="lg-x" data-act="lgClear" data-slot="${s.k}" aria-label="Remove ${esc(p.name)}">✕</button></span>`):'';
    if(mode==='budget'){const pr=priceOf(p),a2=agg(p,'season'),per=a2.n?a2.v/a2.n/pr:0;
      return `<li class="lg-card bd-c">${tag}
      <button class="lg-who" data-act="player" data-id="${esc(p.key)}">${av(p.name,p.school,40)}<span class="lt">${T10W(p,`<b>${esc(p.name)}</b>`)}<i>${pb(p.pos,p.sub,p.est)}${gtag(p)}<span>${slogo(p.school)}${esc(p.school)}</span></i></span></button>
      <span class="bd-r"><b>${money(pr)}</b><small>${gm?'wk '+w+': '+f1(wp)+' pts':noGm(w)?'no game this week':'no game yet'}</small></span>
      <div class="bd-m"><span>proj <b>${f1(wkProj(p,w))}</b></span><span>season <b>${f1(a2.v)}</b></span>${per?`<span><b>${per.toFixed(2)}</b> per $M</span>`:''}</div>
      ${acts}</li>`}
    return `<li class="lg-card">${tag}
      <button class="lg-who" data-act="player" data-id="${esc(p.key)}">${av(p.name,p.school,42)}<span class="lt">${T10W(p,`<b>${esc(p.name)}</b>`)}<i>${pb(p.pos,p.sub,p.est)}${gtag(p)}<span>${slogo(p.school)}${esc(p.school)}</span></i></span></button>
      <span class="lg-pts"><b>${f1(wp)}</b><small>${mode==='budget'?'<em class="lg-price">'+money(priceOf(p))+'</em> ':''}<em class="lg-pj">proj ${f1(wkProj(p,w))}</em> · wk ${w}${gm?'':noGm(w)?' · no game this week':' · no game yet'} · season ${f1(agg(p,'season').v)}</small></span>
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
  return bar+`<div class="lg-lhead"><span class="muted">${filled} of ${ST.length} starting spots filled</span><span class="lg-total"><small>Week ${w} total</small><b>${f1(total)}</b></span></div><p class="muted lg-wknote">${past?'The lineup you started in week '+w+'. Finished weeks never change.':'Your lineup total is just this week’s game. It starts at 0 and fills in as stats come in, then resets for next week’s matchup. A player whose stats are in is locked until next week.'}</p>${startHTML}`
    +(BNS.length?`<div class="lg-bench-h"><h4>Bench</h4><small class="muted">${bfilled} of ${BNS.length} filled. Bench players do not score${canEdit?'. Tap Sub in to move one into a matching starting spot.':'.'}</small></div><ol class="lg-cards lg-bench${lineupCls(uid)}">${bench}</ol>`:'');
}
/* ---------- trades: swap any number of players for any number, after the draft ----------
   A team that gets more players than it sends has to drop players to make room. Dropped players go back to free agency. */
const tradesOn=g=>lgMode(g)==='draft'&&draftInfo(g).status==='done';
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
  const inc=T.filter(t=>t.status==='pending'&&t.to===ME.uid),out=T.filter(t=>t.status==='pending'&&t.from===ME.uid),done=T.filter(t=>t.status==='accepted').slice(0,4);
  const row=(t,btns)=>`<li><span>${line(t)}</span><span class="tr-b">${btns}</span></li>`;
  const body=[
    ...inc.map(t=>row(t,`<button class="btn sm" data-act="trAccept" data-id="${esc(t.id)}">Accept</button><button class="btn sm ghost" data-act="trDecline" data-id="${esc(t.id)}">Decline</button>`)),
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
  const msgs=Object.entries(g.chat||{}).map(([id,m])=>m&&m.t?Object.assign({id},m):null).filter(Boolean).sort((a,b)=>(a.at||0)-(b.at||0)).slice(-CHAT_SHOW);
  const when=at=>{try{return new Date(at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}catch(_){return ''}};
  const can=ME.mode!=='readonly'&&ME.mode!=='guest';
  const rx=m=>{const c={};for(const [u,e] of Object.entries(m.r||{}))if(e&&CHAT_RX.includes(e)){(c[e]=c[e]||[]).push(u)}
    const chips=CHAT_RX.filter(e=>c[e]).map(e=>`<button class="ch-rc ${c[e].includes(ME.uid)?'on':''}" data-act="chatRx" data-id="${esc(m.id)}" data-e="${e}" title="${esc(c[e].map(u=>u===ME.uid?'You':nm(u)).join(', '))}" ${can?'':'disabled'}>${e} ${c[e].length}</button>`).join('');
    const pick=UI.chatRx===m.id?`<span class="ch-pk">${CHAT_RX.map(e=>`<button data-act="chatRx" data-id="${esc(m.id)}" data-e="${e}" aria-label="React ${e}">${e}</button>`).join('')}</span>`:'';
    return (chips||can)?`<div class="ch-rx">${chips}${can?`<button class="ch-ra" data-act="chatRxPick" data-id="${esc(m.id)}" aria-label="Add a reaction">${UI.chatRx===m.id?'×':'+'}</button>`:''}${pick}</div>`:''};
  const row=m=>m.k==='recap'?`<li class="ch-m ch-sys"><div class="ch-h"><b>📰 ${esc(m.u===ME.uid?'You':nm(m.u))} shared the weekly recap</b><small class="muted">${esc(when(m.at))}</small></div><p>${esc(m.t)}</p>${rx(m)}</li>`
    :`<li class="ch-m ${m.u===ME.uid?'me':''} ${eqOf(m.u,'bubble')?'bu '+eqOf(m.u,'bubble'):''}" style="${eqOf(m.u,'bubble')?cosStyle(eqOf(m.u,'bubble')):''}"><div class="ch-h"><b>${nmC(m.u,esc(m.u===ME.uid?'You':nm(m.u)))}</b>${titleOf(m.u)?`<span class="ti r-${ITEM[eqOf(m.u,'title')].r}">${esc(titleOf(m.u))}</span>`:''}<small class="muted">${esc(when(m.at))}</small>${m.u===ME.uid&&ME.mode!=='readonly'?`<button class="ch-x" data-act="chatDel" data-id="${esc(m.id)}" aria-label="Delete message">Delete</button>`:''}</div><p>${esc(m.t)}</p>${rx(m)}</li>`;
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
  let star=null;for(const u of pids){const ro=lineupAt(g.id,u,w);for(const sl of slotsFor(g.id)){const p=pByKey(ro[sl.k]);if(!p||!p.games[w-1])continue;const v=pts(p.games[w-1].stat);if(!star||v>star.v)star={p,v,u}}}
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
function fzWkGames(s,w){if(!GAMES||!GAMES.games)return null;let any=false;const out=[];for(const x of GAMES.games){if(x.w!==w)continue;any=true;if(x.h===s||x.a===s)out.push(x)}return any?out.sort((a,b)=>a.d<b.d?-1:1):null}
/* this week's points for a starter: the real score once stats are in, 0 with no game this week, else the projection */
/* a starter's projection for week w: 0 when the school has no game that week (the full lineup editor and budget card use this too, so they match the home) */
function wkProj(p,w){const gs=fzWkGames(p.school,w);return gs&&!gs.length?0:(proj(p).pts||0)}
const fzWkPts=(p,w)=>{if(p.games[w-1])return pts(p.games[w-1].stat);return wkProj(p,w)};
function fzGameLine(p,w){
  /* this week's real game: "at Mt. Carmel, Fri" before it, "vs Del Norte, final" after; "2 games, final" for a basketball week */
  const s=p.school,gs=fzWkGames(s,w),done=x=>x.hs!=null&&x.as!=null;
  if(gs&&gs.length){const nx=gs.find(x=>!done(x)),gm=nx||gs[gs.length-1],home=gm.h===s;
    if(!nx&&gs.length>1)return `${gs.length} games, final`;
    const day=nx?new Date(gm.d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}):'';
    return `${home?'vs':'at'} ${esc(home?gm.a:gm.h)}, ${nx?day:'final'}${nx&&gs.length>1?` (${gs.length} games)`:''}`}
  if(p.games[w-1])return 'Played week '+w;
  if(gs&&!gs.length)return 'No game this week';
  const i=proj(p).info;if(!i)return esc(s);if(i.bye)return 'No game this week';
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
      return `<li class="fz-e${canAdd?' on':''}"><span class="fz-ps">${esc(lab)}</span><span class="fz-slot" aria-hidden="true"></span><div class="fz-nm"><b>${esc(what)} is empty</b><small>${canAdd?(fa?`Best free agent: ${esc(fa.name)}, ${f1(wkProj(fa,cw))}`:'Pick anyone who fits this spot'):mode==='draft'&&di.status!=='done'?'Fills during the draft':'Empty'}</small></div>${canAdd?`<button class="fz-add" data-act="lgPick" data-slot="${s.k}" aria-label="Add a player at ${esc(what)}">Add</button>`:''}</li>`}
    const gm=p.games[cw-1],v=f1(fzWkPts(p,cw));
    return `<li><button class="fz-row" data-act="player" data-id="${esc(p.key)}"><span class="fz-ps ${fzPosCls(p)}">${esc(lab)}</span>${fzLogo(p.school)}<span class="fz-nm"><b>${esc(p.name)}</b><small>${fzGameLine(p,cw)}</small></span><span class="fz-pj${gm?' in':''}">${v}<small>${gm?'pts':'proj'}</small></span></button></li>`;
  };
  return `<ol class="fz-lu">${ST.map(row).join('')}</ol>`+(BN.length?`<div class="fz-bn-h"><b>Bench</b><small>Doesn’t count toward your score</small></div><ol class="fz-lu fz-bn">${BN.map(row).join('')}</ol>`:'');
}

/* ---------- League tokens (owner, Dec 2026): commissioner reward, buy-in pot (winner take all), weekly head-to-head wager ----------
   Every balance is worked out from picks docs (each person writes only their own), so a reload or a second tab never pays twice:
   picks/<creator>.lgr = {gid:{uid:t}}  +100 for each member who ever joined a league you created (g.cb = you). Keys are never removed,
                                        so leaving and rejoining pays nothing more. Only leagues made from now on carry g.cb.
   picks/<u>.lgb = {gid:{a,t,o,r,w}}    a = buy-in paid (g.buy), r = 1 refunded (left before the draft), w = pot won as champion (written once)
   picks/<u>.lgd = {gid:t}              the league was deleted before a champion: every buy-in is refunded (counted only from someone who paid in)
   picks/<u>.lgw = {'gid|w':{o,a,k,t,d,r}}  weekly wager with opponent o: k 'p' offered, 'y' accepted their offer, 'n' declined; d = day (PT);
                                        r = result once final (+a won, -a lost, 0 tie). An offer holds its stake until declined or expired. */
const LG_REW=100,LG_BUYS=[0,100,250,500,1000],LG_WAGS=[25,50,100,250,500];
const lgOf=(u,k)=>((S.picks[u]||{})[k])||{};
let _lgV=0,_lgdK='',_lgdS=null;
function lgDead(){const k=_rev+':'+_lgV;if(_lgdK===k&&_lgdS)return _lgdS;const s=new Set();
  for(const d of Object.values(S.picks||{})){const x=d&&d.lgd;if(!x)continue;for(const gid of Object.keys(x))if(d.lgb&&d.lgb[gid])s.add(gid)}
  if(s.size)for(const d of Object.values(S.picks||{}))for(const [gid,e] of Object.entries((d&&d.lgb)||{}))if(e&&+e.w)s.delete(gid);   /* a pot already won is never refunded */
  _lgdK=k;return _lgdS=s}
const lgPot=gid=>{if(lgDead().has(gid))return 0;let t=0;for(const d of Object.values(S.picks||{})){const e=d&&d.lgb&&d.lgb[gid];if(e&&!e.r)t+=+e.a||0}return t};
const lgPaid=(u,gid)=>{const e=lgOf(u,'lgb')[gid];return !!(e&&+e.a&&!e.r)};
/* buy-ins only while the season has 2+ weeks left, so there is a season to win */
const lgBuyOk=()=>CURW()<WEEKS-1;
/* after the draft (snake) or after the first week (budget) a buy-in stays in the pot */
const lgBackTxt=g=>lgMode(g)==='draft'?'before the draft':'before next week';
const lgBuyLock=g=>lgMode(g)==='draft'?['live','done'].includes(draftInfo(g).status):CURW()>startWeek(g);
/* the league's champion: the playoff winner, or (no playoffs) first place once the last week is final */
function lgChamp(g){if(!g||!g.members)return null;const ids=Object.keys(g.members);if(ids.length<2)return null;
  if(lgMode(g)==='draft'&&draftInfo(g).status!=='done')return null;
  const po=poBuild(g);if(po)return po.champion||null;
  if(CURW()<WEEKS)return null;
  const gs=((GAMES&&GAMES.games)||[]).filter(x=>x.w===WEEKS);
  if(!ids.every(u=>lgReady(g,u,WEEKS))&&!(gs.length&&gs.every(gDone)))return null;
  const rec=JSON.parse(JSON.stringify(records(g)));
  for(const [a,b] of pairings(ids.slice().sort(),WEEKS)){if(!a||!b)continue;const sa=lineupWeek(g.id,a,WEEKS),sb=lineupWeek(g.id,b,WEEKS);rec[a].pf+=sa;rec[b].pf+=sb;if(sa>sb)rec[a].w++;else if(sb>sa)rec[b].w++;else{rec[a].t++;rec[b].t++}}
  return ids.sort((a,b)=>(rec[b].w-rec[a].w)||(rec[b].t-rec[a].t)||(rec[b].pf-rec[a].pf)||(a<b?-1:1))[0]}
/* wagers: a week closes on the day of its first game */
const wgKey=(gid,w)=>gid+'|'+w;
function wgFirst(w){let f='';for(const x of (GAMES&&GAMES.games)||[])if(x.w===w&&x.d&&(!f||x.d<f))f=x.d;return f}
function wgLocked(g,a,b,w){if(w<CURW())return true;const f=wgFirst(w);if(f&&TODAY()>=f)return true;
  for(const u of [a,b]){const ro=lineupAt(g.id,u,w);for(const s of slotsFor(g.id)){const p=pByKey(ro[s.k]);if(p&&p.games[w-1])return true}}return false}
/* final: both lineups have every stat line and the week is over (past week, or every game that week is in); two weeks on it counts anyway */
function wgWkDone(w){const gs=((GAMES&&GAMES.games)||[]).filter(x=>x.w===w);return !!gs.length&&gs.every(gDone)}
const wgFinal=(g,a,b,w)=>w<CURW()-1||(w<=CURW()&&(w<CURW()||wgWkDone(w))&&lgReady(g,a,w)&&lgReady(g,b,w));
/* one wager from u's side: st offered|on|won|lost|tie|declined|expired|void, net = what it does to u's balance now */
function wgState(u,key){const e=lgOf(u,'lgw')[key];if(!e||!e.o)return null;
  const i=key.lastIndexOf('|'),gid=key.slice(0,i),w=+key.slice(i+1),o=e.o,oe=lgOf(o,'lgw')[key],a=+e.a||0,f=wgFirst(w),inT=x=>!!x&&(!f||String(x.d||'')<f);
  const R=(st,net,x)=>Object.assign({st,net,a,o,gid,w,k:e.k},x||{});
  const mine=oe&&oe.o===u;
  let on=false;
  if(e.k==='n')return R('declined',0);
  if(e.k==='p'){
    if(mine&&oe.k==='y'&&+oe.a===a&&inT(oe))on=true;
    else if(mine&&oe.k==='n')return R('declined',0);
    else if(mine&&oe.k==='p'&&((+oe.t||0)<(+e.t||0)||((+oe.t||0)===(+e.t||0)&&o<u)))return R('void',0);   /* they offered first: theirs stands */
    else{const g=S.groups[gid];return (!g||!inT(e)||wgLocked(g,u,o,w))?R('expired',0):R('offered',-a)}
  }else if(e.k==='y'){if(mine&&oe.k==='p'&&+oe.a===a&&inT(e))on=true;else return R('void',0)}
  else return null;
  const rec=e.r!=null&&e.r!==''?+e.r:(oe&&oe.r!=null&&oe.r!==''?-oe.r:null);
  if(rec!=null)return R(rec>0?'won':rec<0?'lost':'tie',rec,{done:1});
  const g=S.groups[gid];if(!g)return R('void',0);
  if(wgFinal(g,u,o,w)){const sa=lineupWeek(gid,u,w),sb=lineupWeek(gid,o,w),net=sa>sb?a:sb>sa?-a:0;return R(net>0?'won':net<0?'lost':'tie',net,{fin:1})}
  return R('on',-a)}
/* counted in bank() and earned() */
function lgBank(u){const d=S.picks[u];if(!d||!(d.lgr||d.lgb||d.lgw))return 0;let t=0;
  for(const m of Object.values(d.lgr||{}))t+=LG_REW*Object.keys(m||{}).length;
  if(d.lgb){const dead=lgDead();for(const [gid,e] of Object.entries(d.lgb)){if(!e)continue;if(!e.r&&!dead.has(gid))t-=+e.a||0;t+=+e.w||0}}
  for(const k of Object.keys(d.lgw||{})){const x=wgState(u,k);if(x)t+=x.net}
  return t}
function lgEarn(u){const d=S.picks[u];if(!d||!(d.lgr||d.lgb||d.lgw))return 0;let t=0;
  for(const m of Object.values(d.lgr||{}))t+=LG_REW*Object.keys(m||{}).length;
  for(const e of Object.values(d.lgb||{}))if(e&&+e.w)t+=Math.max(0,(+e.w)-(+e.a||0));
  for(const k of Object.keys(d.lgw||{})){const x=wgState(u,k);if(x&&x.st==='won')t+=x.net}
  return t}
const lgCan=()=>ME.uid&&!['guest','readonly','offline'].includes(ME.mode)&&!VA;
const lgBal=()=>Math.max(0,Math.floor(bank(ME.uid)));
/* write into my own picks doc (deep merge) and keep the local copy in step so balances update at once */
function lgSave(k,id,x){const me=S.picks[ME.uid]||{},old=(me[k]||{})[id];S.picks[ME.uid]=Object.assign({},me,{[k]:Object.assign({},me[k]||{},{[id]:x&&typeof x==='object'?Object.assign({},old&&typeof old==='object'?old:{},x):x})});_lgV++;
  return upsert('picks/'+ME.uid,{[k]:{[id]:x}})}
/* pay a league's buy-in (once: an unrefunded stake is never charged again) */
async function lgPay(g){const buy=+g.buy||0;if(!buy||!lgCan())return true;if(lgPaid(ME.uid,g.id))return true;
  if(lgBal()<buy)return false;
  try{await lgSave('lgb',g.id,{a:buy,t:NOW(),o:g.ownerId||'',r:0})}catch(_){return false}return true}
/* runs on every data change: commissioner rewards, buy-ins still owed, the champion's pot, finished wagers */
let lgPend='';
function lgClaim(){
  if(!lgCan()||!S.loaded||!S.loaded.picks||!S.loaded.groups)return;
  const me=ME.uid,jobs=[],sig=[];
  const lgr=lgOf(me,'lgr');
  for(const g of [...Object.values(S.groups||{}),...Object.values(S.fgroups||{})]){if(!g||g.cb!==me||!g.members||!g.members[me]||!g.id)continue;
    const nw=Object.keys(g.members).filter(u=>u!==me&&!(lgr[g.id]||{})[u]);if(nw.length){sig.push('r'+g.id+nw.join());jobs.push(['lgr',g.id,Object.fromEntries(nw.map(u=>[u,NOW()])),`+${LG_REW*nw.length} tokens · ${nw.length===1?nm(nw[0])+' joined':nw.length+' friends joined'} ${g.name}`])}}
  for(const g of Object.values(S.groups||{})){if(!g||!g.id||!g.members||!g.members[me]||!(+g.buy))continue;
    const e=lgOf(me,'lgb')[g.id];
    if(!lgPaid(me,g.id)&&!(e&&+e.w)&&lgBal()>=+g.buy){sig.push('b'+g.id);jobs.push(['lgb',g.id,{a:+g.buy,t:NOW(),o:g.ownerId||'',r:0},`Buy-in paid · ${(+g.buy).toLocaleString()} tokens · ${g.name}`])}
    let ch=null;try{ch=lgChamp(g)}catch(_){}
    if(ch===me&&!(e&&+e.w)){const pot=lgPot(g.id);if(pot>0){sig.push('w'+g.id);jobs.push(['lgb',g.id,{w:pot,wt:NOW()},`You won ${g.name} · +${pot.toLocaleString()} tokens`])}}}
  for(const k of Object.keys(lgOf(me,'lgw'))){let x=null;try{x=wgState(me,k)}catch(_){}
    if(x&&x.fin){sig.push('g'+k);jobs.push(['lgw',k,{r:x.net},x.net>0?`Wager won vs ${nm(x.o)} · +${x.a} tokens`:x.net<0?`Wager lost vs ${nm(x.o)} · -${x.a} tokens`:`Wager tied vs ${nm(x.o)} · stakes returned`])}}
  const s=sig.join(';');if(!s||s===lgPend)return;lgPend=s;
  (async()=>{const msg=[];for(const [k,id,x,m] of jobs){try{await lgSave(k,id,x);msg.push(m)}catch(_){lgPend=''}}
    if(msg.length){say(msg.length===1?msg[0]:msg.join(' · '));render(true)}})()}
/* the pot strip on the league page */
function lgPotHTML(g){const buy=+g.buy||0;if(!buy)return '';
  const pot=lgPot(g.id),e=lgOf(ME.uid,'lgb')[g.id],won=Object.keys(g.members||{}).find(u=>+(lgOf(u,'lgb')[g.id]||{}).w);
  const sub=won?`${nmC(won,esc(won===ME.uid?'You':nm(won)))} won the pot`:lgPaid(ME.uid,g.id)?(lgBuyLock(g)?'You’re in. The champion takes it all.':`You’re in. Leave ${lgBackTxt(g)} to get it back.`):g.members&&g.members[ME.uid]?`You owe the ${buy.toLocaleString()}-token buy-in`:'';
  return `<section class="lgt-pot"><div><small>Pot</small><b>${(won?+(lgOf(won,'lgb')[g.id]||{}).w:pot).toLocaleString()}</b><span>tokens</span></div><p><b>${buy.toLocaleString()} buy-in · winner take all</b>${sub?`<small>${sub}</small>`:''}</p></section>`}
/* the wager card on the Matchup tab (this week, against this week's opponent) */
function wgCardHTML(g){if(!lgCan()||!g.members[ME.uid])return '';
  const cw=CURW(),pr=lgPairs(g,cw).find(p=>p.includes(ME.uid)),opp=pr?(pr[0]===ME.uid?pr[1]:pr[0]):null;if(!opp)return '';
  const key=wgKey(g.id,cw),me=wgState(ME.uid,key),th=wgState(opp,key),on=nmC(opp,esc(nm(opp)));
  const hd=(pill,cls)=>`<div class="qh"><h3>Week ${cw} wager</h3>${pill?`<span class="pill ${cls||''}">${pill}</span>`:''}</div>`;
  const box=(pill,cls,body)=>`<section class="card lgt-wg">${hd(pill,cls)}${body}</section>`;
  const x=me&&me.st!=='void'?me:null;
  if(x){const a=x.a.toLocaleString();
    if(x.st==='offered')return box('Offered','',`<p>You offered <b>${a} tokens</b>. Waiting for ${on}. Your stake is held until they answer or week ${cw} starts.</p>`);
    if(x.st==='on')return box('Accepted','live',`<p><b>${a} tokens</b> each. The higher score this week takes <b>${(x.a*2).toLocaleString()}</b>. A tie gives both back.</p>`);
    if(x.st==='won')return box('Won','final',`<p>You beat ${on} and won <b>${a} tokens</b>.</p>`);
    if(x.st==='lost')return box('Lost','',`<p>${on} won this week. You lost <b>${a} tokens</b>.</p>`);
    if(x.st==='tie')return box('Tie','',`<p>A tie. Both stakes went back.</p>`);
    if(x.st==='declined')return box('Declined','',`<p>${x.k==='n'?`You declined ${on}’s offer.`:`${on} declined your offer.`} One wager per matchup each week.</p>`);
    if(x.st==='expired')return box('Expired','',`<p>Your offer closed when week ${cw}’s games started. Your stake is back.</p>`);
    return ''}
  if(th&&th.st==='offered'&&th.o===ME.uid){const a=th.a,ok=lgBal()>=a;
    return box('Offer','live',`<p>${on} offered a <b>${a.toLocaleString()}-token</b> wager on this week. Winner takes ${(a*2).toLocaleString()}. A tie gives both back.</p>
      <div class="gbtns"><button class="btn" data-act="wgAcc" data-gid="${esc(g.id)}"${ok?'':' disabled'}>Accept ${a.toLocaleString()}</button><button class="btn ghost" data-act="wgDec" data-gid="${esc(g.id)}">Decline</button></div>${ok?'':`<p class="muted">You have ${lgBal().toLocaleString()} tokens.</p>`}`)}
  if(wgLocked(g,ME.uid,opp,cw))return '';
  const mx=Math.min(lgBal(),Math.max(0,Math.floor(bank(opp)))),amts=LG_WAGS.filter(v=>v<=mx);
  if(!amts.length)return box('','',`<p class="muted">Wagers on your matchup need ${LG_WAGS[0]} tokens from each of you.</p>`);
  const sel=amts.includes(+UI.wgA)?+UI.wgA:amts[0];
  return box('','',`<p>Offer ${on} tokens on this week. If they accept, the higher score takes both stakes. Closes when the week’s games start.</p>
    <div class="chips lgt-amt" role="group" aria-label="Wager amount">${amts.map(v=>`<button class="chip" data-act="wgAmt" data-v="${v}" aria-pressed="${v===sel}">${v.toLocaleString()}</button>`).join('')}</div>
    <button class="btn" data-act="wgOffer" data-gid="${esc(g.id)}">Offer ${sel.toLocaleString()} tokens</button>`)}
async function wgAct(a,gid){const g=S.groups[gid];if(!g||!lgCan()||!g.members[ME.uid])return;
  const cw=CURW(),pr=lgPairs(g,cw).find(p=>p.includes(ME.uid)),opp=pr?(pr[0]===ME.uid?pr[1]:pr[0]):null;if(!opp){say('You have no opponent this week.');return}
  const key=wgKey(gid,cw),me=wgState(ME.uid,key),th=wgState(opp,key);
  if(wgLocked(g,ME.uid,opp,cw)){say('Week '+cw+' has started. Wagers are closed.');render(true);return}
  if(me&&me.st!=='void'){say('One wager per matchup each week.');render(true);return}
  const rec={o:opp,t:NOW(),d:TODAY()};
  if(a==='wgOffer'){if(th&&th.st==='offered'&&th.o===ME.uid){say(nm(opp)+' already offered one. Answer it above.');render(true);return}
    const v=+UI.wgA||LG_WAGS[0],amt=LG_WAGS.includes(v)?v:LG_WAGS[0];
    if(lgBal()<amt){say('You need '+amt+' tokens.');return}if(Math.floor(bank(opp))<amt){say(nm(opp)+' doesn’t have '+amt+' tokens.');return}
    if(!(await stakeOk(amt)))return;
    if(await act(()=>lgSave('lgw',key,Object.assign(rec,{a:amt,k:'p'})),'Wager offered to '+nm(opp)))render(true);return}
  if(!(th&&th.st==='offered'&&th.o===ME.uid)){say('That offer is gone.');render(true);return}
  if(a==='wgDec'){if(await act(()=>lgSave('lgw',key,Object.assign(rec,{a:th.a,k:'n'})),'Wager declined'))render(true);return}
  if(lgBal()<th.a){say('You need '+th.a+' tokens.');return}
  if(!(await stakeOk(th.a)))return;
  if(await act(()=>lgSave('lgw',key,Object.assign(rec,{a:th.a,k:'y'})),'Wager on. '+(th.a*2)+' tokens to the winner.'))render(true)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;
  if(a==='wgAmt'){UI.wgA=+t.dataset.v;render(true)}
  else if(a==='wgOffer'||a==='wgAcc'||a==='wgDec'){if(t.disabled)return;t.disabled=true;wgAct(a,t.dataset.gid).finally(()=>{t.disabled=false})}});
