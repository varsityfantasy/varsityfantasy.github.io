const frameOf=u=>{const f=(invOf(u).eq||{}).frame;return f&&invHas(u,f)?f:''};
const ballOf=u=>{const b=(invOf(u).eq||{}).ball;return b&&invHas(u,b)?b:''};
const eqOf=(u,k)=>{if(!u||!S.picks||!S.picks[u])return '';const x=(invOf(u).eq||{})[k];return x&&ITEM[x]&&invHas(u,x)?x:''};   /* v340: an item that no longer exists (removed badges) counts as nothing equipped */
/* a name in someone's name colour (chat, leaderboards, matchups) */
const nmC=(u,txt)=>{const c=eqOf(u,'name'),b=eqOf(u,'badge');return (c?`<span class="nc ${c}" style="${cosStyle(c)}">${txt}</span>`:txt)+(b?bdgHTML(b):'')};

/* ===================== v294: daily shop, gifts, league trophies ===================== */
/* Daily shop: 4 cosmetics a day, the same for everyone (seeded by the day and sport), new at midnight Pacific.
   Prices by rarity. One of each per person; items you own show Owned. Bought items go into inv.it, the cost into inv.sp. */
const SHOP_PRICE={c:80,u:100,r:250,e:600,l:1000,m:2500};
const SHOP_SLOTS=[['e','e','l','l','m'],['r','e'],['u','r'],['c','u']];
function shopToday(day){day=day||TODAY();
  let st=hash('shop|'+FG_SPORT+'|'+day)||1;const rnd=()=>{st=(Math.imul(st,1664525)+1013904223)>>>0;return st/4294967296};
  const pool=ITEMS.filter(x=>!x.ex&&COS_K.includes(x.k)&&itemSp(x)&&SHOP_PRICE[x.r]),out=[];
  for(const rs of SHOP_SLOTS){const r=rs[Math.floor(rnd()*rs.length)],c=pool.filter(x=>x.r===r&&!out.includes(x.id));if(c.length)out.push(c[Math.floor(rnd()*c.length)].id)}
  return out}
function ptLeft(){const n=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Los_Angeles'}));const s=86400-(n.getHours()*3600+n.getMinutes()*60+n.getSeconds());return `${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`}
function shopHTML(){const ids=shopToday(),bal=bank(ME.uid);
  return `<section class="card sh-card"><div class="qh"><h3>Today’s shop</h3><span class="muted">New items in <b class="sh-t">${ptLeft()}</b></span></div>
    <div class="sh-grid">${ids.map(id=>{const x=ITEM[id],R=RAR[x.r],pr=SHOP_PRICE[x.r],own=invHas(ME.uid,id)>0;
      return `<article class="sh-it" style="--rc:${R.c}"><div class="sh-art">${itemArt(id,52)}</div><b>${esc(x.n)}</b><small style="color:${R.c}">${R.n} · ${esc(KIND_N[x.k]||x.k)}</small>
        <button class="btn sm" data-act="shBuy" data-v="${id}" ${own||bal<pr?'disabled':''}>${own?'Owned':pr.toLocaleString()+' tokens'}</button></article>`}).join('')}</div>
    <p class="muted sh-note">Same four items for everyone today. Can’t afford one? Playing any game each day adds ${DLY_PAY} tokens.</p></section>`}
const KIND_N={ball:'ball skin',frame:'profile frame',banner:'banner',name:'name colour',cback:'card back',bubble:'chat bubble',title:'title',badge:'badge',theme:'app theme',coin:'token coin',icon:'app icon',share:'share card',walkup:'draft walk-up',crest:'league crest',lineup:'lineup style',field:'field skin',jersey:'jerseys',bhSleeve:'arm sleeves',bhPlate:'back plate'};
async function shopBuy(id){const x=ITEM[id],pr=x&&SHOP_PRICE[x.r];
  if(!x||!shopToday().includes(id)){say('That item left the shop.');return}
  if(invHas(ME.uid,id)>0){say('You already have it.');return}
  if(bank(ME.uid)<pr){say(`You need ${pr.toLocaleString()} tokens.`);return}
  const v=invOf(ME.uid),it=Object.assign({},v.it,{[id]:(+((v.it||{})[id])||0)+1}),patch={it,sp:(+v.sp||0)+pr};
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
  const ok=await act(()=>upsert('picks/'+ME.uid,{inv:patch}),`${x.n} is yours. Equip it in My Locker.`);if(!ok)S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v});render()}

/* Gifts: picks/<sender>.gft = {id:{to, a: tokens | i: item id, at, m: note}}. Everyone's picks docs are readable, so the
   receiver's balance and items are worked out from the senders' docs: bank() adds tokens in and takes tokens out,
   invHas() adds items in and takes items out (a gifted item you had equipped comes off). No limit on how many tokens you send (up to your balance). */
const GIFT_AMTS=[10,25,50,100,250,500];
var _gIn={at:0,m:{},d:{}};
function gBuild(){if(!_gIn)_gIn={at:0,m:{},d:{}};if(Date.now()-_gIn.at<1500)return;const m={},d={};
  for(const [from,p] of Object.entries(S.picks||{})){const g=p&&p.gft;if(!g)continue;
    for(const [id,x] of Object.entries(g)){if(!x||!x.to||x.to===from)continue;(m[x.to]=m[x.to]||[]).push(Object.assign({id,from},x));
      if(x.i){(d[x.to]=d[x.to]||{})[x.i]=((d[x.to]||{})[x.i]||0)+1;(d[from]=d[from]||{})[x.i]=((d[from]||{})[x.i]||0)-1}}}
  _gIn={at:Date.now(),m,d}}
function giftsIn(u){gBuild();return _gIn.m[u]||[]}
function giftsOut(u){return Object.entries(((S.picks[u]||{}).gft)||{}).map(([id,x])=>Object.assign({id},x)).filter(x=>x&&x.to)}
function gDelta(u){gBuild();return _gIn.d[u]||{}}
function giftBonus(u){let t=0;for(const x of giftsIn(u))t+=+x.a||0;for(const x of giftsOut(u))t-=+x.a||0;return t}
function giftFriends(){const o=new Set();for(const g of [...myGroups(),...myFGroups(),...myPKL()])Object.keys(g.members||{}).forEach(u=>o.add(u));o.delete(ME.uid);return [...o].filter(u=>S.profiles[u]).sort((a,b)=>nm(a).localeCompare(nm(b)))}
const GF={to:'',kind:'t',a:25,i:'',m:'',q:''};
/* v341: what kind of cosmetic it is, for the gift preview */
const GIFT_K={ball:'ball skin',frame:'frame',banner:'banner',name:'name colour',cback:'card back',bubble:'chat bubble',title:'title',badge:'badge',theme:'app theme',coin:'token coin',icon:'app icon',share:'share card',walkup:'draft walk-up',crest:'league crest',lineup:'lineup cards',field:'field skin',jersey:'jersey'};
function giftSheet(){const c=$('#cfm'),fr=giftFriends(),q=GF.q.trim().toLowerCase();
  const found=q.length>1?Object.keys(S.profiles).filter(u=>u!==ME.uid&&!fr.includes(u)&&(S.profiles[u].name||'').toLowerCase().includes(q)).slice(0,8):[];
  const mine=ITEMS.filter(x=>!x.ex&&COS_K.includes(x.k)&&invHas(ME.uid,x.id)>0).sort((a,b)=>RAR_ORD.indexOf(b.r)-RAR_ORD.indexOf(a.r));
  const left=Math.max(0,Math.floor(bank(ME.uid))),who=u=>`<button type="button" class="chip gf-who" data-act="gfTo" data-v="${esc(u)}" aria-pressed="${GF.to===u}">${av(nm(u),u,22,u)}${esc(nm(u))}</button>`;
  const sent=giftsOut(ME.uid).sort((a,b)=>b.at-a.at).slice(0,4),got=giftsIn(ME.uid).sort((a,b)=>b.at-a.at).slice(0,4);
  const ln=x=>x.a?`${x.a} tokens`:`${ITEM[x.i]?`<span class="gf-mini">${itemArt(x.i,22)}</span>`:''}${esc((ITEM[x.i]||{}).n||'an item')}`;
  c.innerHTML=`<div class="gcard tok-sheet gf-sheet" role="dialog" aria-modal="true" aria-labelledby="gf-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="gf-t">Send a gift</h2>
    <div class="gf-sec"><b>To</b>${fr.length?`<div class="chips gf-ppl">${fr.map(who).join('')}</div>`:'<small class="muted">Your league mates show here.</small>'}
      <label class="fld"><span>Or find someone by name</span><input id="gf-q" type="search" value="${esc(GF.q)}" placeholder="Name" autocomplete="off"></label>${found.length?`<div class="chips gf-ppl">${found.map(who).join('')}</div>`:''}</div>
    <div class="gf-sec"><b>Gift</b><div class="chips"><button type="button" class="chip" data-act="gfKind" data-v="t" aria-pressed="${GF.kind==='t'}">Tokens</button><button type="button" class="chip" data-act="gfKind" data-v="i" aria-pressed="${GF.kind==='i'}">An item</button></div>
      ${GF.kind==='t'?`<div class="chips">${GIFT_AMTS.map(n=>`<button type="button" class="chip" data-act="gfAmt" data-v="${n}" aria-pressed="${GF.a===n}" ${n>left?'disabled':''}>${n}</button>`).join('')}<button type="button" class="chip allin" data-act="gfAmt" data-v="${left}" ${left<1?'disabled':''}>All · ${left}</button></div><label class="fld"><span>Or type any amount</span><input id="gf-a" type="number" inputmode="numeric" min="1" max="${left}" step="1" value="${GF.a||''}" placeholder="Tokens"></label><small class="muted">You have ${left} tokens to give.</small>`
        :mine.length?`${GF.i&&ITEM[GF.i]&&invHas(ME.uid,GF.i)>0?(()=>{const x=ITEM[GF.i],R=RAR[x.r];return `<div class="gf-pv" style="--rc:${R.c}"><span class="gf-pva">${itemArt(x.id,76)}</span><span><b>${esc(x.n)}</b><small style="color:${R.c}">${R.n} ${esc(GIFT_K[x.k]||'item')}</small><small class="muted">This is what ${GF.to?esc(nm(GF.to)):'they'} will get. It leaves your Locker.</small></span></div>`})():'<small class="muted">Tap an item to see it. It leaves your Locker when you send it.</small>'}
        <div class="gf-items" role="group" aria-label="Your items">${mine.map(x=>`<button type="button" class="gf-it" style="--rc:${RAR[x.r].c}" data-act="gfItem" data-v="${x.id}" aria-pressed="${GF.i===x.id}" aria-label="${esc(x.n)}, ${RAR[x.r].n}"><span class="gf-ita">${itemArt(x.id,40)}</span><b>${esc(x.n)}</b><small>${RAR[x.r].n}</small></button>`).join('')}</div>`:'<small class="muted">You don’t have any cosmetics to give yet.</small>'}</div>
    <label class="fld"><span>Note (optional)</span><input id="gf-m" maxlength="60" value="${esc(GF.m)}" placeholder="Good luck this week!"></label>
    <div class="gbtns"><button class="btn ghost" data-c="no">Cancel</button><button class="btn" data-act="gfSend" ${GF.to&&(GF.kind==='t'?GF.a<=left:GF.i)?'':'disabled'}>Send${GF.to?' to '+esc(nm(GF.to)):''}</button></div>
    ${got.length||sent.length?`<div class="rw"><div class="rw-h"><b>Recent gifts</b></div><ul>${got.map(x=>`<li><span class="rw-c">↓</span><span>${esc(nm(x.from))} sent you ${ln(x)}</span></li>`).join('')}${sent.map(x=>`<li><span class="rw-c">↑</span><span>You sent ${esc(nm(x.to))} ${ln(x)}</span></li>`).join('')}</ul></div>`:''}</div>`;
  c.hidden=false;const qi=$('#gf-q');if(qi&&GF._focus){qi.focus();qi.setSelectionRange(qi.value.length,qi.value.length)}GF._focus=false}

/* ---------- Welcome pack (v348, owner) ----------
   Once you have a profile you get one free pack, once per account: ONE player card, Epic or better (WP_ODDS).
   It is rolled in three steps and shown that way: the TEAM (a slot reel of school logos), the RARITY (a wheel split by the odds),
   then the PLAYER (a carousel of that team's players). Saved as picks/<uid>.inv.wp = when opened, plus the card in inv.cards. */
const WP_ODDS={e:49,l:33,m:17},WP_ACH=0,WPO={e:49,l:33,m:17};/* owner Dec 9: no weekly Immortal cards */   /* v355 (owner): 1% Immortal card (rolled first), Epic 49 / Legendary 33 / Mythical 17 */   /* v349 (owner): Epic or better (was Rare 40 / Epic 30 / Legendary 20 / Mythical 10) */
const wpDone=u=>!!(invOf(u).wp);
const wpCan=()=>false&&ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'&&!!myProfile()&&S.loaded&&S.loaded.picks&&!wpDone(ME.uid);
let _wpAsked=false,_wpBusy=false;
function wpTeams(){const by={};for(const id of cardPools().pl){const p=pByKey(id.slice(3));if(p&&p.school)(by[p.school]=by[p.school]||[]).push(p)}return by}   /* the user's own section (owner, Dec 9) */
/* v352: the player was one of the team's top 10 (replaced in v360 by the best player at each position, below) */
/* v360 (owner): the welcome pack's pool is a team's best player at each position, not its top 10. Football: QB, RB, WR, TE, DL, LB,
   DB, K (8 cards per team; defenders without a DL/LB/DB position are left out). Basketball: PG, SG, SF, PF, C (5). */
const WP_POS=k=>k.pos==='DEF'?(['DL','LB','DB'].includes(k.sub)?k.sub:''):k.pos;
function wpTop(list){const rk=k=>((window.BB_RANK||{})[k])||0,best={};
  list.map(p=>({p,v:agg(p,'season').v})).sort((x,y)=>y.v-x.v||rk(y.p.key)-rk(x.p.key)||x.p.name.localeCompare(y.p.name)).forEach(x=>{const g=WP_POS(x.p);if(g&&!best[g])best[g]=x.p});
  return Object.values(best)}
function wpRoll(){const by=wpTeams(),ts=Object.keys(by).filter(t=>by[t].length);if(!ts.length)return null;
  /* 1%: an Immortal achievement card; its player's school is the team and he is the player (basketball has none until games are played) */
  if(fcRnd(10000)<WP_ACH*100){const aid=rollAch(),a=aid&&achInfo(aid),q=a&&pByKey(a.key);
    if(q&&by[q.school]){const pool=wpTop(by[q.school]);if(!pool.some(x=>x.key===q.key))pool[pool.length-1]=q;return {team:q.school,r:'x',key:q.key,ach:aid,teams:ts,pool}}}
  const team=ts[fcRnd(ts.length)],r=rollRarity(WP_ODDS),pool=wpTop(by[team]),p=pool[fcRnd(pool.length)];return {team,r:pcBand('pc:'+p.key)||r,key:p.key,teams:ts,pool}}
/* the invite: shown once per app session after you have a profile. v553: no Later; the only way on is Open */
function wpMaybe(){if(_wpAsked||!wpCan())return;const c=$('#cfm');if(!c||!c.hidden||document.querySelector('.pko,.wpk'))return;_wpAsked=true;
  c.innerHTML=`<div class="gcard tok-sheet wp-ask" role="dialog" aria-modal="true" aria-labelledby="wp-t"><div class="wp-ask-art" aria-hidden="true"><span>1</span><small>player</small></div><h2 id="wp-t">Welcome to Varsity!</h2>
    <p>Here’s a free <b>player pack</b> to start you off: one card of a random team’s best player at one position, Epic or better.</p>
    <p class="wp-odds">${Object.entries(WPO).map(([r,n])=>`<span style="color:${RAR[r].c}">${RAR[r].n} ${n}%</span>`).join('')}</p>
    <div class="gbtns"><button class="btn wp-go" data-act="wpOpen"><span>Open my free pack</span></button></div><p class="wp-tap muted">Tap to reveal your card</p></div>`;c.hidden=false}
/* ---------- Welcome pack (v382, owner) ----------
   Replaces the old random-team welcome pack (wpCan() is now false). Every account gets it once (inv.sp2 = when opened, inv.spc = walkout
   card:rarity): YOU choose the team, v787: the walkout is any one Rare to Immortal player on that team, all equally likely (none: the team's best), then plays the walkout
   (position, team, his best stat, the card), then 10 more cards (PACKS.welcome odds, player/team cards only). */
function wpCan0(){return ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'&&!!myProfile()&&S.loaded&&S.loaded.picks}
/* v1004 (owner): a new account's Welcome pack unlocks after 5 minutes in the app. profiles.wpT = seconds counted like the usage time
   (app on screen, touched in the last 2 min) but never on sign-in / sign-up / profile setup. Kept in localStorage too, so a refresh or
   close resumes the count. Only accounts made from now on (profiles.wp5 = 1, set at sign-up) wait; every older account keeps the pack at once.
   It is still opened once (inv.sp2). wpUnlock = the moment it unlocks (once per session that crosses 5 minutes). */
const WP_SEC=300,WPT={t:0,n:0,dirty:0};
const wpOld=p=>!p||!p.wp5;
const wpLsK=()=>'vs-wpt-'+ME.uid;
function wpSec(){const p=myProfile();let l=0;try{l=+localStorage.getItem(wpLsK())||0}catch(_){}return Math.min(WP_SEC,Math.max(WPT.t,+((p||{}).wpT)||0,l))}
const wpLeft=()=>{const p=myProfile();return !p||wpOld(p)?0:WP_SEC-wpSec()};
const spCan=()=>wpCan0()&&!invOf(ME.uid).sp2&&!wpLeft();
function wpTick(){if(ME.mode!=='live'||!ME.uid||VA)return;const p=myProfile();if(!p||wpOld(p)||invOf(ME.uid).sp2)return;const t0=wpSec();if(t0>=WP_SEC)return;
  if(mustSetup()||!$('#gate').hidden||document.visibilityState!=='visible'||Date.now()-USE.lastAct>=120000)return;
  const t=WPT.t=Math.min(WP_SEC,t0+2);S.profiles[ME.uid]=Object.assign({},p,{wpT:t});WPT.dirty=1;try{localStorage.setItem(wpLsK(),t)}catch(_){}
  if(t>=WP_SEC){wpSave();wpUnlock()}else if(++WPT.n%10===0)wpSave()}
function wpSave(){if(!WPT.dirty||!ME.uid)return;WPT.dirty=0;upsert('profiles/'+ME.uid,{wpT:wpSec()}).catch(()=>{WPT.dirty=1})}
setInterval(wpTick,2000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')wpSave()});addEventListener('pagehide',wpSave);
/* the unlock moment: waits until no pack, sheet, tour or minigame is on screen, then a card rises from the bottom */
function wpUnlock(){if(!spCan()||document.querySelector('.wpu'))return;try{render(true)}catch(_){}
  const busy=()=>TUT.el||document.querySelector('.pko,.wko,.wpk')||!$('#cfm').hidden||(typeof FG!=='undefined'&&FG)||!$('#gate').hidden;
  if(busy()){setTimeout(wpUnlock,3000);return}
  const o=document.createElement('div');o.className='wpu';o.setAttribute('role','dialog');o.setAttribute('aria-labelledby','wpu-t');
  o.innerHTML=`<div class="wpu-c"><div class="wpu-art" aria-hidden="true">${lkArt('team',11,'cards')}</div><div class="wpu-tx"><small>5 minutes played</small><b id="wpu-t">Welcome pack unlocked</b><span>Pick a team and walk out one of its players. It waits in your Locker.</span></div>
    <div class="wpu-b"><button type="button" class="btn" data-w="open">Open it</button><button type="button" class="btn ghost" data-w="later">Later</button></div></div>`;
  const close=()=>{o.classList.add('out');setTimeout(()=>o.remove(),300)};
  o.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;close();if(b.dataset.w==='open')spSheet();else document.querySelectorAll('.hdr-lkb').forEach(a=>{a.classList.remove('wpu-ping');void a.offsetWidth;a.classList.add('wpu-ping')})});
  document.body.appendChild(o);try{o.querySelector('[data-w=open]').focus({preventScroll:true})}catch(_){}}
let _spAsked=false,_spBusy=false;
function spSheet(){if(!spCan())return;PT.k='sp';PT.t='';const c=$('#cfm');if(!c)return;
  const ts=Object.keys(wpTeams()).sort((a,b)=>a.localeCompare(b));
  c.innerHTML=`<div class="gcard tok-sheet pt-sheet sp-must" role="dialog" aria-modal="true" aria-labelledby="pt-t">
    <h2 id="pt-t">Choose your team</h2><p class="muted">Your Welcome pack (11 cards) has one random player from this team (Rare to Immortal) plus 10 more cards.</p>
    <input id="pt-q" class="pt-q" type="search" placeholder="Search schools" autocomplete="off" aria-label="Search schools">
    <div class="pt-list" role="listbox" aria-label="Teams">${ts.map(t=>`<button type="button" class="pt-t" data-act="ptPick" data-v="${esc(t)}" aria-pressed="false">${slogo(t,26)}<span>${esc(t)}</span></button>`).join('')}</div>
    <div class="gbtns"><button class="btn wp-go" data-act="spGo" disabled><span>${ptLabel()}</span></button></div></div>`;c.hidden=false}
async function spGo(){if(_spBusy||!spCan()||!PT.t)return;_spBusy=true;const team=PT.t;
  try{const pool=wpTeams()[team]||[];if(!pool.length){say('No players on that team yet. Pick another.');return}
    try{closeConfirm()}catch(_){}
    const good=pool.filter(x=>['r','e','l','m','x'].includes(pcBand('pc:'+x.key))),top=good.length?good:[pool.slice().sort((a,b)=>(ovrOf(b.key)||0)-(ovrOf(a.key)||0))[0]],p=top[fcRnd(top.length)],r0=pcBand('pc:'+p.key)||'r',P=PACKS.welcome,v=invOf(ME.uid),cards=Object.assign({},v.cards);let dup=0;
    const add=(cid,rr)=>{const z=cardPut(cards,cid,rr);if(z.dup)dup+=RAR[z.r].dup;return z};
    const wz=add('pc:'+p.key,r0),r=wz.r,wdup=wz.dup,got=[];
    for(let i=0;i<P.c;i++){const rr=rollRarity(P.odds);let cid=rollCard(rr);for(let k=0;!cid&&k<5;k++)cid=rollCard(rr);if(cid){const z=add(cid,rr);got.push({card:cid,r:z.r,dup:z.dup})}}
    const patch={sp2:NOW(),spc:'pc:'+p.key+':'+r,cards,n:(+v.n||0)+1};if(dup)patch.dup=(+v.dup||0)+dup;
    const spare=spareAdd(v,[{card:'pc:'+p.key,dup:wdup},...got]);if(spare)patch.spare=spare;
    S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
    packShow(P,got,{p,r,dup:wdup,k:'Welcome pack',btn:'Open 10 more cards'});   /* owner Dec 12: open at once, save behind it (pkSave) */
    pkSave(patch,()=>{if(invOf(ME.uid).sp2===patch.sp2)S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v})})}finally{_spBusy=false}}
async function wpOpen(){if(_wpBusy||!wpCan())return;_wpBusy=true;try{closeConfirm()}catch(_){}
  try{const R=wpRoll();if(!R){say('No players to pull yet. Try again soon.');return}
    const v=invOf(ME.uid),cards=Object.assign({},v.cards),cid=R.ach||'pc:'+R.key,cur=typeof cards[cid]==='string'?{[cards[cid]]:1}:Object.assign({},cards[cid]),dup=!!cur[R.r];
    const patch={wp:NOW(),wpv:3,wpc:cid+':'+R.r};if(dup){patch.dup=(+v.dup||0)+RAR[R.r].dup;const sp=spareAdd(v,[{card:cid,dup}]);if(sp)patch.spare=sp}else{cur[R.r]=1;cards[cid]=cur;patch.cards=cards}
    S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
    wpShow(R,dup);   /* owner Dec 12: open at once, save behind it (pkSave) */
    pkSave(patch,()=>{if(invOf(ME.uid).wp===patch.wp)S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v})})}finally{_wpBusy=false}}
const wpEase=p=>1-Math.pow(1-Math.max(0,Math.min(1,p)),4);
function wpShow(R,dup){
  const o=document.createElement('div');o.className='wpk r-'+R.r;o.style.setProperty('--rc',RAR[R.r].c);o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Welcome pack');
  const p=pByKey(R.key),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* team reel: random teams, the rolled one near the end */
  const others=R.teams.filter(t=>t!==R.team),reel=[];for(let i=0;i<36;i++)reel.push(others[fcRnd(others.length)]||R.team);const TI=33;reel[TI]=R.team;
  const tile=t=>`<div class="wpk-tt">${logoFor(t)?slogo(t,64):`<span class="wpk-ini">${esc(t.split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</span>`}<b>${esc(t)}</b></div>`;
  /* rarity power meter (v347, replaces the wheel; v349: Epic, Legendary, Mythical): tiers bottom to top. The charge climbs one tier at a
     time, lighting each one; above your rarity it teases the next tier (flicker) and drops back, unless you hit Mythical. */
  const ODS=WPO,LAD=Object.keys(ODS),ti=LAD.indexOf(R.r);
  /* player carousel: the team's players, repeated, the rolled one at index PI */
  const pool=R.pool.filter(q=>q.key!==R.key),car=[];for(let i=0;i<22;i++)car.push(pool.length?pool[fcRnd(pool.length)]:p);const PI=19;car[PI]=p;
  const pc=q=>`<div class="wpk-pc">${av(q.name,q.school,58)}<b>${esc(q.name)}</b><small>${q.pos==='DEF'?esc(q.sub||'DEF'):esc(q.pos)}</small></div>`;
  const ai=R.ach?achInfo(R.ach):null,pct=ai?ai.pct:cardRoll('pc:'+R.key,R.r),RI=R.r==='x'?6:RAR_ORD.indexOf(R.r);
  o.innerHTML=`<div class="wpk-bg" aria-hidden="true"><i class="wpk-rays"></i></div>
    <div class="wpk-top"><h2>${R.pick?'Your starter player':'Your free player'}</h2><ol class="wpk-steps"><li data-s="1"><b>Team</b><small>…</small></li><li data-s="2"><b>Rarity</b><small>…</small></li><li data-s="3"><b>Player</b><small>…</small></li></ol></div>
    <div class="wpk-st wpk-s1"><div class="wpk-win"><div class="wpk-reel">${reel.map(tile).join('')}</div><i class="wpk-mark"></i></div><p class="wpk-cap">Rolling your team…</p></div>
    <div class="wpk-st wpk-s2"><div class="wpk-lad"><div class="wpk-meter"><i></i></div>${LAD.slice().reverse().map(r=>`<div class="wpk-tier" data-r="${r}" style="--tc:${RAR[r].c}"><i></i><b>${RAR[r].n}</b><small>${ODS[r]}%</small></div>`).join('')}</div><p class="wpk-cap">Rolling your rarity…</p><div class="wpk-stamp">${RAR[R.r].n}!</div></div>
    <div class="wpk-st wpk-s3"><div class="wpk-track">${car.map(pc).join('')}</div><i class="wpk-pin" aria-hidden="true"></i><p class="wpk-cap">Rolling your player…</p></div>
    <div class="wpk-st wpk-s4"><div class="wpk-card"><div class="wpk-ctop"><span>${RAR[R.r].n}</span><span>${ai?'Achievement card':'Player card'}</span></div>${av(p.name,p.school,110)}<h3>${esc(p.name)}</h3><p>${p.pos==='DEF'?esc(p.sub||'DEF'):esc(p.pos)} · ${slogo(p.school,20)} ${esc(p.school)}</p><em>${dup?`Duplicate · +${RAR[R.r].dup} tokens`:ai?`${esc(ai.line)} · +${pct}% on his props`:`+${pct}% on his props`}</em><i class="wpk-shine"></i></div><i class="wpk-pts"></i>
      <div class="wpk-btns"><button class="btn" data-w="done">Nice!</button><button class="btn ghost" data-w="see">See his card</button></div></div>
    <button class="wpk-skip" type="button" data-w="skip">Skip</button><i class="wpk-flash" aria-hidden="true"></i>`;
  document.body.appendChild(o);document.documentElement.style.overflow='hidden';
  const $o=q=>o.querySelector(q),st=[...o.querySelectorAll('.wpk-st')],steps=[...o.querySelectorAll('.wpk-steps li')];
  const reelEl=$o('.wpk-reel'),TH=132,winH=3*TH,track=$o('.wpk-track'),PW=150,PG=14;
  const tiers=LAD.map(r=>$o(`.wpk-tier[data-r="${r}"]`)),meter=$o('.wpk-meter i');
  const T={t1:.7,l1:4.4,t2:5.0};
  /* meter keyframes [time, level]: climb a tier in .42 s, rest .22 s on it; then tease the next one (unless Mythical) */
  const KF=[[T.t2+.25,0]];{let t=T.t2+.25;for(let k=0;k<=ti;k++){t+=.42;KF.push([t,k+1]);t+=.22;KF.push([t,k+1])}
    if(ti<LAD.length-1){t+=.38;KF.push([t,ti+1.62]);t+=.32;KF.push([t,ti+1.62]);t+=.3;KF.push([t,ti+1])}else{t+=.3;KF.push([t,LAD.length])}
    T.l2=t;}
  T.t3=T.l2+.7;T.l3=T.t3+2.4;T.rev=T.l3+.2;T.end=T.rev+.9;
  const lvl=t=>{if(t<=KF[0][0])return 0;for(let i=1;i<KF.length;i++){const[a,la]=KF[i-1],[b,lb]=KF[i];if(t<=b){const k=(t-a)/(b-a);return la+(lb-la)*(k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2)}}return KF[KF.length-1][1]};
  let t0=performance.now(),raf=0,last=-1,fired={};
  const fire=(k,f)=>{if(!fired[k]){fired[k]=1;f()}};
  const buzz=pat=>{try{navigator.vibrate&&navigator.vibrate(pat)}catch(_){}};
  const sparks=()=>{if(calm)return;const n=[0,0,18,26,36,50,64][RI]||20,box=$o('.wpk-pts');let h='';
    for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.3,d=120+Math.random()*170;h+=`<i style="--dx:${Math.round(Math.cos(a)*d)}px;--dy:${Math.round(Math.sin(a)*d)}px;--t:${(.7+Math.random()*.6).toFixed(2)}s"></i>`}box.innerHTML=h};
  const show=i=>st.forEach((e,k)=>e.classList.toggle('on',k===i));
  const pop=i=>{const e=st[i],f=$o('.wpk-flash');e.classList.remove('punch');f.classList.remove('go');void e.offsetWidth;e.classList.add('punch');f.classList.add('go')};
  const step=()=>{const t=(performance.now()-t0)/1000;if(t===last){raf=requestAnimationFrame(step);return}last=t;
    if(t<T.t2){show(0);const k=wpEase((t-T.t1)/(T.l1-T.t1));const y=k*(TI*TH)-(winH/2-TH/2);reelEl.style.transform=`translateY(${-y}px)`;
      reelEl.classList.toggle('blur',t>T.t1&&k<.85);$o('.wpk-win').style.setProperty('--wa',(t*720%360)+'deg');
      if(t>=T.l1)fire('l1',()=>{reelEl.children[TI].classList.add('hit');steps[0].classList.add('done');steps[0].querySelector('small').textContent=R.team;pop(0);buzz(25)})}
    else if(t<T.t3){show(1);fire('s2',()=>steps[1].classList.add('now'));const L=lvl(t);meter.style.height=(L/LAD.length*100)+'%';
      tiers.forEach((e,k)=>{const on=L>=k+.98;if(on&&!e.classList.contains('lit')){e.classList.add('lit');buzz(12)}e.classList.toggle('tease',!on&&L>k+.15&&t<T.l2);e.classList.toggle('top',on&&L<k+1.9)});
      if(t>=T.l2)fire('l2',()=>{o.classList.add('tint');$o('.wpk-stamp').classList.add('go');tiers[ti].classList.add('win');pop(1);steps[1].classList.remove('now');steps[1].classList.add('done');steps[1].querySelector('small').textContent=RAR[R.r].n;buzz([30,30,60])})}
    else if(t<T.rev){show(2);fire('s3',()=>steps[2].classList.add('now'));const k=wpEase((t-T.t3)/(T.l3-T.t3)),w=PW+PG;track.style.transform=`translateX(${-(k*(PI*w))+(innerWidth/2-PW/2)}px)`;
      track.classList.toggle('blur',k<.8&&t>T.t3);
      if(t>=T.l3)fire('l3',()=>{track.children[PI].classList.add('hit');pop(2);steps[2].classList.remove('now');steps[2].classList.add('done');steps[2].querySelector('small').textContent=p.name;buzz(25)})}
    else{show(3);fire('rev',()=>{o.classList.add('rev',RI>=4?'rays':'x');pop(3);sparks();buzz(RI>=5?[40,40,160]:RI===4?[30,30,100]:[30,20,60]);$o('.wpk-skip').hidden=true})
      if(t>=T.end)fire('end',()=>o.classList.add('rdy'))}
    raf=requestAnimationFrame(step)};
  if(R.pick){t0=performance.now()-(T.t2-.15)*1000;fired.l1=1;reelEl.children[TI].classList.add('hit');steps[0].classList.add('done');steps[0].querySelector('small').textContent=R.team}
  if(calm)t0=performance.now()-T.end*1000;
  raf=requestAnimationFrame(step);
  const close=()=>{cancelAnimationFrame(raf);o.remove();document.documentElement.style.overflow='';render()};
  o.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;const w=b.dataset.w;
    if(w==='skip'){t0=performance.now()-T.rev*1000;['l1','s2','l2','s3','l3'].forEach(k=>{});
      reelEl.children[TI].classList.add('hit');steps.forEach((s,i)=>{s.classList.remove('now');s.classList.add('done');s.querySelector('small').textContent=[R.team,RAR[R.r].n,p.name][i]});o.classList.add('tint');fired.l1=fired.s2=fired.l2=fired.s3=fired.l3=1}
    else if(w==='done')close();
    else if(w==='see'){close();openPlayer(R.key)}});
}

/* Gift pop-up: gifts you haven't seen yet open on top of everything when you open the app. Seen time saved in picks/<uid>.gsn. */
var _gPop=false,_gRev=false;
/* Starter pick (v343, other contributor) was removed in v346 at the owner's request: no free Legendary card on joining.
   One-time cleanup: Ari Borkar's Starter pick Legendary (Reid Dielman) is switched off on his next app open (owner, Nov 8).
   Saves merge, so the version is set to 0 (cardsOf/cardVers treat 0 as not owned) and inv.fr.spx marks it done. */
function spRevoke(){const u=ME.uid;if(!u||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks||!S.loaded.profiles)return;
  const v=invOf(u),fr=v.fr||{},sp=fr.sp;if(!sp||!sp.k||fr.spx)return;
  if(!/^\s*ari\s+borkar\s*$/i.test(String((myProfile()||{}).name||'')))return;
  const id='pc:'+sp.k,cards=Object.assign({},v.cards),cur=typeof cards[id]==='string'?{[cards[id]]:1}:Object.assign({},cards[id]);cur.l=0;cards[id]=cur;
  const patch={cards,fr:Object.assign({},fr,{spx:1})};S.picks[u]=Object.assign({},S.picks[u],{inv:Object.assign({},v,patch)});
  upsert('picks/'+u,{inv:patch}).catch(()=>{S.picks[u]=Object.assign({},S.picks[u],{inv:v})})}
/* v347 (owner): one-time card removals by account. Each entry switches off the Legendary version of a named player's card on that
   account's next app open (done once, marked in inv.fr.rv[id]). */
const ML=/^\s*max\s+london\s*$/i,AB=/^\s*ari\s+borkar\s*$/i,ZH=/^\s*zed\s+hornby\s*$/i,ABZH=/^\s*(ari\s+borkar|zed\s+hornby)\s*$/i;
/* entries: remove {name,school,r ('*' = every version)} · remove every card of some rarities {rar:['x','l']} (x Immortal, l Legendary) · restore {card}: versions set to 0 go back to 1 · wp: a new welcome pack */
const CARD_FIX=[{id:'zh-ig',who:ZH,name:'Isaiah Garcia',school:'Bishop\'s',r:'l'},
  {id:'ab-dg',who:AB,name:'Daine Gonzalez',school:'Classical Academy',r:'*'},
  {id:'zh-rd-back',who:ZH,card:'pc:mp955',restore:1},   /* v350: owner gave Rory Dunn back (the v349 removal is gone) */
  {id:'ai-x',who:ABZH,name:'Adrian Ismaili',school:'Poway',r:'*'},   /* v350: every version, from Ari or Zed */
  {id:'zh-fc-bb-1',who:ZH,fcNew:'bb'},   /* v610 (owner, Nov 18): a fresh 5 Card Draw hand for Zed Hornby in basketball, dealt on his next open there (only while today's hand is open) */
  {id:'wp-2',who:ABZH,wp:1},
  {id:'zh-ch',who:ZH,name:'Carson Hasting',school:'Granite Hills',r:'*'},   /* v352 */
  {id:'wp-3',who:ZH,wp:1},
  {id:'ml-wp-1',who:ML,wp:1},
  {id:'is-lx',who:/^\s*isaac\s+smedra\s*$/i,rar:['x','l']},
  {id:'no-sc-1',who:/^/,sp:1},   /* v453 (owner, Nov 11): every special card (sc:) removed from every account's locker, once per account on its next open */   /* v409 (owner): every Immortal and Legendary card removed from Isaac Smedra */
  {id:'ab-tok-1',who:AB,tok:-2794},   /* v555 (owner, Nov 16): take 2,794 tokens from Ari Borkar */
  {id:'zh-rk-1',who:ZH,gp:'rookie',m:'A Rookie pack to test with'},
  {id:'km-champ-1210a',who:/^\s*kamran\s+minokadeh\s*$/i,gp:'champs',m:'A Champion pack from Varsity'},{id:'km-champ-1210b',who:/^\s*kamran\s+minokadeh\s*$/i,gp:'champs',m:'A Champion pack from Varsity'},   /* owner Dec 10 */
  {id:'zh-champ-1209',who:ZH,gp:'champs',m:'A Champion pack from Varsity'},   /* owner Dec 9 */   /* v554 (owner asked for one to test) */
  {id:'ab-duo-1',who:AB,gp:'duo'},{id:'ab-spot-1',who:AB,gp:'spot'},{id:'ab-spot-2',who:AB,gp:'spot'},{id:'se-all-1',who:ABZH,gp:'alls',m:'Here’s all of the new special edition cards'},{id:'se-all-2',who:AB,gp:'alls',m:'Here’s another Special Edition pack'},{id:'se-all-3',who:AB,gp:'alls',m:'Here’s a new Special Edition pack'},{id:'zh-spot-1',who:ZH,gp:'spot',m:'Here’s a Spotlight pack with the new special player cards'}];   /* v408 (owner): Ari Borkar gets a free Duo pack (a gift pack in the Shop) */   /* v366 (owner): Max London gets another welcome pack */   /* v353: Zed gets another welcome pack */   /* v350: Ari and Zed get a new welcome pack */
function cardFix(){const u=ME.uid;if(!u||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks||!S.loaded.profiles)return;
  const nmU=String((myProfile()||{}).name||''),old=invOf(u),rv=Object.assign({},(old.fr||{}).rv),gp=Object.assign({},(old.fr||{}).gp),cards=Object.assign({},old.cards),own=cardsOf(u),patch={};let n=0,ng=0;
  const put=(id,f)=>{const cur=typeof cards[id]==='string'?{[cards[id]]:1}:Object.assign({},cards[id]);f(cur);cards[id]=cur;patch.cards=cards};
  /* v355 (owner, "refresh all packs"): every welcome pack opened before the v355 rules (Epic+, top 10 player, 1% Immortal; wpv 3) is refreshed once */
  if(+old.wp>0&&(+old.wpv||1)<3&&!rv['wp-v3']){rv['wp-v3']=1;patch.wp=0;n++}
  let fcn=null;
  for(const f of CARD_FIX){if(rv[f.id]||!f.who.test(nmU))continue;
    if(f.fcNew){if(f.fcNew!==FG_SPORT)continue;try{const w=fcCur(),hd=fcHand(u,w),hand=fcOpen(w)&&hd&&!hd.lk?fcDraw(fcPool(new Set(hd.h||[])),FC_SIZE):[];if(hand.length<FC_SIZE)continue;fcn={w,nx:{h:hand,r:0,d:[],rd:[],at:NOW()}}}catch(_){continue}}
    rv[f.id]=1;n++;
    if(f.fcNew)continue;
    if(f.wp){patch.wp=0;continue}
    if(f.tok){let d=f.tok;if(d<0){let have=0;try{have=Math.max(0,Math.floor(bank(u)))}catch(_){}d=-Math.min(-d,have)}   /* never below zero */
      patch.dup=(+(patch.dup!==undefined?patch.dup:old.dup)||0)+d;continue}   /* v555: a one-time token change (negative takes tokens away), through inv.dup like the admin page does */
    if(f.gp){gp[f.id]={t:f.gp,m:f.m||'A free '+PACKS[f.gp].n+' for you'};ng++;continue}
    if(f.sp){for(const [id,have] of Object.entries(own)){if(!id.startsWith('sc:'))continue;const rs=Object.keys(have).filter(r=>have[r]);if(rs.length)put(id,c=>rs.forEach(r=>c[r]=0))}continue}
    if(f.rar){for(const [id,have] of Object.entries(own)){const rs=f.rar.filter(r=>have[r]);if(rs.length)put(id,c=>rs.forEach(r=>c[r]=0))}continue}
    if(f.restore){const raw=old.cards&&old.cards[f.card];if(raw&&typeof raw==='object'){const zs=Object.keys(raw).filter(r=>raw[r]===0);if(zs.length)put(f.card,c=>zs.forEach(r=>c[r]=1))}continue}
    for(const p of players().filter(p=>p.name===f.name&&p.school===f.school)){const id='pc:'+p.key,have=own[id]||{};
      const rs=f.r==='*'?Object.keys(have).filter(r=>have[r]):have[f.r]?[f.r]:[];if(rs.length)put(id,c=>rs.forEach(r=>c[r]=0))}}
  if(!n)return;patch.fr=Object.assign({},old.fr,{rv},ng?{gp}:{});
  S.picks[u]=Object.assign({},S.picks[u],{inv:Object.assign({},old,patch)});
  upsert('picks/'+u,{inv:patch}).catch(()=>{S.picks[u]=Object.assign({},S.picks[u],{inv:old})});
  if(fcn){fcSet(fcn.w,fcn.nx);upsert('picks/'+u,{fc:{[fcn.w]:fcn.nx}}).catch(()=>{});try{render()}catch(_){}}}
