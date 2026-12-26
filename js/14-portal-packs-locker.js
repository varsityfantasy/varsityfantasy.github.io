function tpListSheet(id,r){
  const c=cardInfo(id),R=RAR[r],sug=Math.max(5,(SELL[r]||5)*3);
  confirmBox('List '+c.name+' ('+R.n+')',`<span class="tp-f"><label>Starting bid (tokens)<input id="tp-s" type="number" min="1" inputmode="numeric" value="${sug}"></label>
    <label>Buy-now price (optional)<input id="tp-b" type="number" min="1" inputmode="numeric" placeholder="none"></label>
    <label>Lasts<select id="tp-h">${TP_HRS.map(h=>`<option value="${h}" ${h===24?'selected':''}>${h===1?'1 hour':h<24?h+' hours':h/24+(h===24?' day':' days')}</option>`).join('')}</select></label></span>
    <small class="muted">The card leaves your locker until it sells or ends. ${TP_FEE}% fee on the sale.</small>`,'List it',async()=>{
      const s=Math.round(+$('#tp-s').value),bn=$('#tp-b').value?Math.round(+$('#tp-b').value):null,h=+$('#tp-h').value;
      if(!(s>=1)){say('Enter a starting bid.');return}if(bn!=null&&bn<=s){say('Buy now has to be above the starting bid.');return}
      if(await tpCall('tp_list',{p_pre:tpPre(),p_card:id,p_ver:r,p_start:s,p_buy:bn,p_hours:h},'Listed on the Transfer Portal')){TP.tab='mine';render()}})}
function tpBidSheet(l){
  const c=cardInfo(l.card),min=tpMin(l),bal=bank(ME.uid);
  confirmBox('Bid on '+c.name,`<span class="tp-f"><label>Your bid (min ${min})<input id="tp-a" type="number" min="${min}" inputmode="numeric" value="${min}"></label></span><small class="muted">You have ${Math.round(bal)} tokens. Your bid is held until you are outbid or it ends. If you win, the card lands in your locker.</small>`,'Place bid',async()=>{
    const a=Math.round(+$('#tp-a').value);if(!(a>=min)){say('Bid at least '+min+' tokens.');return}
    await tpCall('tp_bid',{p_id:l.id,p_amt:a,p_bal:Math.round(bank(ME.uid))},'Bid placed')})}

/* v437 (owner): card-for-card trades. Server: tools/sql/transfer_trades.sql (owner runs it once). The proposer's card is held while the offer is open. */
const trMini=(id,r,z)=>{const c=cardInfo(id),R=RAR[r]||RAR.c;return `<span class="tr-m" style="--rc:${R.c}">${cardArt(id,r,z||64)}<b>${esc(c.name)}</b><small style="color:${R.c}">${R.n}</small></span>`};
function trPick(u,mine,sel,act){const own=cardsOf(u),other=cardsOf(mine?ME.uid:TRX.to),items=[];
  Object.keys(own).forEach(id=>cardVers(u,id).forEach(r=>{if(!cardVers(mine?TRX.to:ME.uid,id).includes(r))items.push({id,r})}));
  const ord={m:0,x:0,l:1,e:2,r:3,u:4,c:5};items.sort((a,b)=>ord[a.r]-ord[b.r]||cardInfo(a.id).name.localeCompare(cardInfo(b.id).name));
  return items.length?`<div class="tp-sell">${items.map(x=>{const c=cardInfo(x.id),R=RAR[x.r],on=sel&&sel.id===x.id&&sel.r===x.r;return `<button type="button" class="card tp-s${on?' on':''}" style="--rc:${R.c}" aria-pressed="${on}" data-act="${act}" data-id="${esc(x.id)}" data-r="${x.r}">${cardArt(x.id,x.r,c.duo?80:56)}<b>${esc(c.name)}</b><small style="color:${R.c}">${R.n}</small></button>`}).join('')}</div>`:'<p class="empty">No cards to pick from.</p>'}
/* owner (Dec 9): trades only happen on listed cards. Offer trade on a listing opens this: pick one of your cards for it (tools/sql/portal_listing_trades.sql) */
function trOfferHTML(){const l=TRX.lid&&TP.rows.find(x=>x.id===TRX.lid);if(!l)return '';
  return `<section class="card tr-new"><div class="qh"><h3>Trade for ${esc(cardInfo(l.card).name)}</h3><button type="button" class="btn ghost sm" data-act="trClear">Cancel</button></div>
    <div class="tr-pair tr-sum">${TRX.give?trMini(TRX.give.id,TRX.give.r):'<span class="tr-m tr-empty"><b>Your card</b><small class="muted">Pick one below</small></span>'}<span class="tr-sw" aria-hidden="true">⇄</span>${trMini(l.card,l.ver)}</div>
    <h4 class="tr-h">Pick a card to offer</h4>${trPick(ME.uid,true,TRX.give,'trGive')}
    <div class="gbtns"><button class="btn" data-act="trSend" ${TRX.give?'':'disabled'}>Send trade offer</button></div><small class="muted">Your card is held until ${esc(nm(l.seller))} answers. If they decline or the listing ends, it comes back.</small></section>`}
function trHTML(){
  if(!TP.trOk)return '';
  const me=ME.uid,P=TP.tr.filter(x=>x.status==='pending'),inc=P.filter(x=>x.to_uid===me&&!isBlocked(x.from_uid)),out=P.filter(x=>x.from_uid===me),done=TP.tr.filter(x=>x.status!=='pending').slice(0,8);
  const row=(x,kind)=>{const who=kind==='in'?x.from_uid:x.to_uid;
    return `<article class="card tr-row"><div class="tr-top"><b>${kind==='in'?esc(nm(who))+' offers you a trade':'Your offer to '+esc(nm(who))}</b></div><div class="tr-pair">${trMini(x.give_card,x.give_ver)}<span class="tr-sw" aria-hidden="true">⇄</span>${trMini(x.want_card,x.want_ver)}</div><div class="tr-lb"><small class="muted">${kind==='in'?'You get the first card and give the second.':'You give the first card and get the second.'}</small></div><div class="tp-bt">${kind==='in'?`<button class="btn sm" data-act="trAccept" data-id="${x.id}">Accept</button><button class="btn ghost sm" data-act="trDecline" data-id="${x.id}">Decline</button>`:`<button class="btn ghost sm" data-act="trCancel" data-id="${x.id}">Take it back</button>`}</div></article>`};
  const stl={accepted:'Accepted',declined:'Declined',cancelled:'Cancelled',expired:'Ended with no answer, card returned'};
  const hist=x=>`<article class="card tr-row tr-done"><div class="tr-top"><b>${x.from_uid===me?'To '+esc(nm(x.to_uid)):'From '+esc(nm(x.from_uid))}</b><small class="muted"> · ${stl[x.status]||x.status}</small></div><div class="tr-pair">${trMini(x.give_card,x.give_ver,44)}<span class="tr-sw" aria-hidden="true">⇄</span>${trMini(x.want_card,x.want_ver,44)}</div></article>`;
  const prop='';
  return (inc.length?`<h3 class="tr-sec">Offers to you</h3>`+inc.map(x=>row(x,'in')).join(''):'')+prop+(out.length?`<h3 class="tr-sec">Your open offers</h3>`+out.map(x=>row(x,'out')).join(''):'')+(done.length?`<h3 class="tr-sec">Recent</h3>`+done.map(hist).join(''):'')}
setInterval(()=>{if(UI.view!=='portal'||document.hidden)return;const n=Date.now();let end=0;document.querySelectorAll('.tp-left').forEach(e=>{const ms=+e.dataset.e-n;e.textContent=tpLeft(ms);if(ms<=0)end=1});if(end)tpLoad(true);else if(n-TP.t>15000)tpLoad(true)},1000);
const cardTag=(u,id)=>{const p=cardPct(u,id);return p?`<span class="cb-tag" title="You own this card">Card +${p}%</span>`:''};
function rollGear(r){let i=RAR_ORD.indexOf(r);for(;i>=0;i--){const pool=ITEMS.filter(x=>x.r===RAR_ORD[i]&&BH_K.includes(x.k));if(pool.length)return pool[fcRnd(pool.length)].id}return 'bhs_black'}
function rollUse(r){const L=ITEMS.filter(x=>(x.k==='perk'||x.k==='tboost')&&!x.ex&&itemSp(x)&&!(NOBET&&x.id==='t_insure')),i0=Math.max(0,RAR_ORD.indexOf(r));   /* a perk or token boost at rarity r, else the nearest */
  for(let d=0;d<RAR_ORD.length;d++)for(const j of d?[i0-d,i0+d]:[i0]){const c=L.filter(x=>x.r===RAR_ORD[j]);if(c.length)return c[fcRnd(c.length)].id}return L.length?L[0].id:''}
function rollItem(r,cosOnly){const at=q=>ITEMS.filter(x=>x.r===q&&!x.ex&&itemSp(x)&&!BH_K.includes(x.k)&&!(NOBET&&x.id==='t_insure')),isU=x=>x.k==='perk'||x.k==='tboost';
  if(cosOnly){const i0=Math.max(0,RAR_ORD.indexOf(r));for(let d=0;d<RAR_ORD.length;d++)for(const j of d?[i0-d,i0+d]:[i0]){const c=RAR_ORD[j]?at(RAR_ORD[j]).filter(x=>!isU(x)):[];if(c.length)return c[fcRnd(c.length)].id}}   /* cosmetics-only packs never give a perk or boost: none at this rarity, the nearest rarity (lower first) */
  const pool=at(r),use=pool.filter(isU),cos=pool.filter(x=>!isU(x)),P=use.length&&(!cos.length||fcRnd(100)<18)?use:cos;return P[fcRnd(P.length)].id}
/* v571 (owner): the admin dashboard counts opened packs. Each open adds to inv.pk (by pack), inv.ph (by where it came from: tokens, free, ad, gift, prize...) and inv.pd (by day). Opens before v571 are only in inv.n. */
function pkTrack(v,type,how){const b=o=>Object.assign({},o),pk=b(v.pk),ph=b(v.ph),pd=b(v.pd),d=TODAY();pk[type]=(+pk[type]||0)+1;ph[how]=(+ph[how]||0)+1;pd[d]=(+pd[d]||0)+1;return {pk,ph,pd}}
async function packOpen(type,how,day,team){
  const P=PACKS[type];if(!P)return;
  if(!ME.uid||ME.mode==='guest'){try{openAuth()}catch(_){}return}
  if(mustSetup()){setupCheck();return}
  if(P.team&&!team){ptSheet(type,how,day);return}
  if(ME.mode==='readonly'||ME.mode==='offline'){say('Can’t open packs right now.');return}
  if(how==='duog'&&!dgCan()){say('You already opened your Duo gift.');return}
  if(how==='free'&&(type==='rookie'?!!(invOf(ME.uid).fr||{}).st:streakPacks(ME.uid).pro<1)){say('No free packs right now.');return}
  if(how==='free30'&&streakPacks(ME.uid).champ<1){say('No free packs right now.');return}
  if(how==='ad'&&((invOf(ME.uid).fr||{}).ad===TODAY())){say('You already got today’s free pack. Come back tomorrow.');return}
  if(how==='dglb'&&!dgPrizes(ME.uid).some(x=>x.g+'|'+x.day===day&&x.type===type)){say('That prize was already opened.');return}
  if(how==='lb'&&!fgPrizes(ME.uid).some(x=>x.day===day&&x.type===type)){say('That prize was already opened.');return}
  if(how==='gift'&&!giftPacks(ME.uid).some(x=>x.id===day&&x.type===type)){say('That pack was already opened.');return}
  if(how==='bk'&&!bkPrizes(ME.uid).some(x=>x.type===type)){say('That prize was already opened.');return}
  if(how==='cup'&&!cupPrizes(ME.uid).some(x=>String(x.w)===String(day))){say('That prize was already opened.');return}
  if(how==='ref'&&!refPacks(ME.uid).some(x=>x.id===day&&x.type===type)){say('That pack was already opened.');return}
  if(how==='fclb'&&!fcPrizes(ME.uid).some(x=>String(x.w)===String(day)&&x.type===type)){say('That prize was already opened.');return}
  if(how==='own'&&!(ownN(ME.uid,day)>0&&String(day).split('|')[0]===type)){say('That pack was already opened.');return}
  if(!pkSportOk(P)){say('Open the '+P.n+' in the football app.');return}
  if(P.coach){const hp=hcPool();if(!hp){say('Loading coaches. Try again in a second.');return}if(!hp.length){say('No head coaches are listed for your section yet. Your pack and tokens are safe.');return}}
  else if(!P.cos&&!P.gear){const pool=packPool(P);if(pool.wait){say('Loading players. Try again in a second.');return}
    if(!pool.pl.length&&!pool.tm.length){say(pkEmptyMsg(P)+' Your pack and tokens are safe.');return}}   /* owner Dec 13: an empty pool never uses up the pack */
  const v=invOf(ME.uid),it=Object.assign({},v.it),got=[];let dup=0;
  const cards=Object.assign({},v.cards);let gotCard=false;
  /* owner Nov 29: chance of a special card is per PACK (at most one), not per card: Rookie 1%, Pro 2.5%, Pick Your Team 5%, Player + Team 10%, Champion 25%. That slot is Epic+ (Immortal 1%). */
  const spSlot=!P.spc&&fcRnd(10000)<(SPC_PACK[type]||0)*100?fcRnd(P.c):-1;
  for(let i=0;i<P.c;i++){let r=rollRarity(P.odds,i===P.c-1?P.g:'');
    if(i===spSlot){r=SPC_R.includes(r)?r:(fcRnd(100)<1?'x':rollRarity({e:73,l:22,m:5}));
      const st=Object.keys(SPEC)[fcRnd(Object.keys(SPEC).length)],pk=P.team?bandPick(players().filter(p=>!p.sample&&!/x$/.test(p.key)&&p.school===team).map(p=>'pc:'+p.key),r):'',cid=P.team?(pk?'sc:'+st+':'+pk.slice(3):''):rollSpec(st,r);
      if(cid){const cur=typeof cards[cid]==='string'?{[cards[cid]]:1}:Object.assign({},cards[cid]),isDup=!!cur[r];if(isDup)dup+=RAR[r].dup;else{cur[r]=1;cards[cid]=cur;gotCard=true}got.push({card:cid,r,dup:isDup});continue}}
    if(P.spc){const cid=rollSpec(P.each?Object.keys(SPEC)[i%Object.keys(SPEC).length]:'',r);if(cid){const cur=typeof cards[cid]==='string'?{[cards[cid]]:1}:Object.assign({},cards[cid]),isDup=!!cur[r];if(isDup)dup+=RAR[r].dup;else{cur[r]=1;cards[cid]=cur;gotCard=true}got.push({card:cid,r,dup:isDup});continue}}
    if(P.coach){const cid=rollCoach(r);if(cid){const z=cardPut(cards,cid,r);if(z.dup)dup+=RAR[z.r].dup;else gotCard=true;got.push({card:cid,r:z.r,dup:z.dup});continue}}
    if(P.duo){const cid=team?rollDuoTeam(team):rollDuo();if(cid){const dr=duoRar(cid),cur=Object.assign({},cards[cid]),isDup=Object.keys(cur).some(k=>cur[k]);if(isDup)dup+=RAR[dr].dup;else{cur[dr]=1;cards[cid]=cur;gotCard=true}got.push({card:cid,r:dr,dup:isDup});continue}}
    if(P.team){const cid=rollTeamCard(team,r);if(cid){const z=cardPut(cards,cid,r);if(z.dup)dup+=RAR[z.r].dup;else gotCard=true;got.push({card:cid,r:z.r,dup:z.dup});continue}}
    if(fcRnd(10000)<(ACH_CHANCE[type]||0)*100){const aid=rollAch();if(aid){const cur=Object.assign({},cards[aid]),isDup=!!cur.x;if(isDup)dup+=RAR.x.dup;else{cur.x=1;cards[aid]=cur;gotCard=true}got.push({card:aid,r:'x',dup:isDup});continue}}
    const useSlot=P.use&&fcRnd(10000)<P.use*100;
    if(!useSlot&&!P.cos&&!P.gear&&(P.cards||fcRnd(100)<CARD_CHANCE)){let cid=rollCard(r,P);if(P.cards)for(let k=0;!cid&&k<5;k++)cid=rollCard(r,P);if(cid){const z=cardPut(cards,cid,r);if(z.dup)dup+=RAR[z.r].dup;else gotCard=true;got.push({card:cid,r:z.r,dup:z.dup});continue}}
    const id=useSlot?rollUse(r):P.gear?rollGear(r):rollItem(r,!!P.cos),ir=(ITEM[id]||{}).r||r;
    const was=Math.max(+it[id]||0,invHas(ME.uid,id)),isDup=isCos(id)&&was>0;if(isDup)dup+=RAR[ir].dup;else it[id]=(+it[id]||0)+1;got.push({id,r:ir,dup:isDup})}
  const patch=Object.assign({it,n:(+v.n||0)+1},pkTrack(v,type,how==='own'?ownHow(day):how));if(gotCard)patch.cards=cards;
  if(dup)patch.dup=(+v.dup||0)+dup;
  const spare=spareAdd(v,got);if(spare)patch.spare=spare;
  if(how==='free'){const fr=Object.assign({},v.fr);if(type==='rookie'&&!fr.st)fr.st=NOW();else fr.d7=(+fr.d7||0)+1;patch.fr=fr}
  if(how==='free30'){patch.fr=Object.assign({},v.fr,{d30:(+(v.fr||{}).d30||0)+1})}
  if(how==='ad'){patch.fr=Object.assign({},v.fr,{ad:TODAY()})}
  if(how==='own')patch.own=ownDec(v,day);
  if(how==='duog'){patch.fr=Object.assign({},v.fr,{duog:NOW()})}
  if(how==='dglb'){patch.fr=Object.assign({},v.fr,{dg:Object.assign({},(v.fr||{}).dg,{[day]:1})})}
  if(how==='lb'){patch.fr=Object.assign({},v.fr,{lb:Object.assign({},(v.fr||{}).lb,{[day]:1})})}
  if(how==='gift'){patch.fr=Object.assign({},v.fr,{gpo:Object.assign({},(v.fr||{}).gpo,{[day]:1})})}
  if(how==='bk'){patch.fr=Object.assign({},v.fr,{bk:1})}
  if(how==='cup'){patch.fr=Object.assign({},v.fr,{cup:Object.assign({},(v.fr||{}).cup,{[day]:1})})}
  if(how==='ref'){patch.fr=Object.assign({},v.fr,{ref:Object.assign({},(v.fr||{}).ref,{[day]:1})})}
  if(how==='fclb'){patch.fr=Object.assign({},v.fr,{fc:Object.assign({},(v.fr||{}).fc,{[day]:1})})}
  const prevPk=S.picks[ME.uid];   /* a failed save puts everything back (tokens, cards, free-pack flags) */
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
  /* owner Dec 12: the reveal used to wait for the save, which can take many seconds when the server is busy, so a tap looked dead.
     It opens at once now; the save runs behind it (pkSave). */
  packShow(P,got);
  pkSave(patch,()=>{if(+((S.picks[ME.uid]||{}).inv||{}).n===(+v.n||0)+1)S.picks[ME.uid]=prevPk});   /* no undo if another pack was opened on top of this one since */
}
/* save an opened pack behind its reveal: one retry, then undo() and say so */
async function pkSave(patch,undo){
  for(let i=0;i<2;i++){try{await upsert('picks/'+ME.uid,{inv:patch});return true}catch(_){if(!i)await new Promise(r=>setTimeout(r,2500))}}
  try{undo()}catch(_){}say('That pack did not save, so it is back in your Locker. Try again.');try{render()}catch(_){}return false}
/* ---------- Pick 1 of 5 pack (v366, owner) ----------
   Buy it in the Shop: you get 5 players and keep 1. One is a Top 10 Immortal card (+400%; it prefers one you don't own yet), the other
   four are Rare or better player cards. The offer is saved the moment you pay, in inv.pkp = {o:['<card id>|<rarity>',...], g:<index of the
   Top 10 card>, t, d}, so closing the app keeps it waiting in the Shop (d=1 once you have picked; then o is empty). A FIFA-style walkout
   (position, team, best stat, then the player) plays for the Top 10 player, then the pick screen. Your pick is final; the other four go back. */
const posOf=q=>q.pos==='DEF'?(q.sub||'DEF'):q.pos;
const pkpOf=u=>{const p=invOf(u).pkp;return p&&!p.d&&Array.isArray(p.o)&&p.o.length?p:null};
/* v416 (owner): the header Locker button has a red badge = packs waiting to be opened + bets that have a result you have not looked at.
   "Looked at" = you opened Pick ’em (its picks) or Player props (props + parlays) after they were settled. Kept per device in localStorage vs-betseen-<uid>. */
function lkPacksWaiting(u){let n=0;if(!u)return 0;
  for(const f of [()=>freePacks(u),()=>giftPacks(u).length,()=>fgPrizes(u).length,()=>dgPrizes(u).length,()=>fcPrizes(u).length,()=>bkPrizes(u).length,()=>cupPrizes(u).length,()=>refPacks(u).length,()=>pkpOf(u)?1:0,()=>u===ME.uid&&dgCan()?1:0,()=>ownPacks(u).reduce((t,x)=>t+x.n,0)])try{n+=+f()||0}catch(_){}
  return n}
function lkBetKeys(u){const gm=gameMap(),o={pk:[],pp:[]};
  try{Object.entries(frOnly(betsOf(u))).forEach(([id,b])=>{if(betResult(b,gm[id])!=='open')o.pk.push('p|'+id)})}catch(_){}
  try{Object.entries(frOnly(propsOf(u))).forEach(([id,b])=>{if(propResult(b,gm)!=='open')o.pp.push('o|'+id)})}catch(_){}
  try{Object.entries(frOnly(parlOf(u))).forEach(([id,b])=>{if(parlResult(b,gm)!=='open')o.pp.push('l|'+id)})}catch(_){}
  return o}
const lkSeenKey=()=>'vs-betseen-'+(ME.uid||'');
function lkSeen(){try{return new Set(JSON.parse(localStorage.getItem(lkSeenKey())||'[]'))}catch(_){return new Set()}}
function lkUnseen(u){const k=lkBetKeys(u),s=lkSeen();return{pk:k.pk.filter(x=>!s.has(x)),pp:k.pp.filter(x=>!s.has(x))}}
function lkMarkSeen(which){if(!ME.uid)return;const s=lkSeen();let ch=false;lkBetKeys(ME.uid)[which].forEach(x=>{if(!s.has(x)){s.add(x);ch=true}});
  if(ch){try{localStorage.setItem(lkSeenKey(),JSON.stringify([...s]))}catch(_){}}}
function lkCount(){if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly')return 0;const b=lkUnseen(ME.uid);return (spCan()?1:0)+lkPacksWaiting(ME.uid)+b.pk.length+b.pp.length}
/* what is new, at the top of the Locker */
function lkNote(){const u=ME.uid,b=lkUnseen(u),nb=b.pk.length+b.pp.length;
  const row=(t,sub,btn)=>`<section class="card lk-free lk-nt"><div><b>${t}</b><small class="muted">${sub}</small></div>${btn}</section>`;
  const wl=wpCan0()&&!invOf(u).sp2?wpLeft():0,wm=Math.ceil(wl/60);
  return (wl?row('Your Welcome pack',`Unlocks after ${wm} more ${wm===1?'minute':'minutes'} in the app.`,''):'')
    +(nb?row(`${nb} ${NOBET?(nb===1?'pick has':'picks have'):nb===1?'bet has':'bets have'} a result`,'Settled since you last looked.','<button class="btn" data-act="lkBets">See results</button>'):'')}
/* owner Dec 8: packs are got in the Shop and opened in the Locker. A bought pack (tokens) or the daily ad pack waits in inv.own = {'<type>|<how>': count};
   tokens are spent when you buy it, and opening it counts in the dashboard under the same how (tok / ad) as before. */
const ownN=(u,k)=>+((invOf(u).own||{})[k])||0;
const ownHow=k=>String(k).split('|')[1]||'tok';
const ownDec=(v,k)=>Object.assign({},v.own,{[k]:Math.max(0,(+(v.own||{})[k]||0)-1)});   /* count goes to 0 (saves merge, a deleted key would come back) */
const pkEmptyMsg=P=>P.sr?'No seniors in your section yet.':P.pos?'No '+(P.n.replace(/ pack$/,''))+' players in your '+(pkScope()==='nat'?'pool':pkScope()==='st'?'state':'section')+' yet.':'No players in your section yet.';
function ownPacks(u){const o=invOf(u).own||{};return Object.keys(o).map(k=>({key:k,type:k.split('|')[0],n:+o[k]||0})).filter(x=>x.n>0&&pkSportOk(PACKS[x.type]))}   /* football-only packs wait in the football app */
let _pkGetBusy=false;
async function pkGet(type,how){const P=PACKS[type];if(!P||_pkGetBusy)return;
  if(!ME.uid||ME.mode==='guest'){try{openAuth()}catch(_){}return}
  if(mustSetup()){setupCheck();return}
  if(ME.mode==='readonly'||ME.mode==='offline'){say('Can’t get packs right now.');return}
  if(how==='tok'&&bank(ME.uid)<P.tok){say(`You need ${P.tok.toLocaleString()} tokens for the ${P.n}.`);return}
  if(how==='ad'&&((invOf(ME.uid).fr||{}).ad===TODAY())){say('You already got today’s free pack. Come back tomorrow.');return}
  if(!pkSportOk(P))return;
  if(P.pos||P.sr){const pool=packPool(P);if(pool.wait){say('Loading players. Try again in a second.');return}if(!pool.pl.length){say(pkEmptyMsg(P)+' No tokens were spent.');return}}   /* owner Dec 13: check the pool before charging */
  _pkGetBusy=true;
  try{const v=invOf(ME.uid),k=type+'|'+how,patch={own:Object.assign({},v.own,{[k]:(+(v.own||{})[k]||0)+1})};
    if(how==='tok')patch.sp=(+v.sp||0)+P.tok;
    if(how==='ad')patch.fr=Object.assign({},v.fr,{ad:TODAY()});
    const prevPk=S.picks[ME.uid];S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
    try{await upsert('picks/'+ME.uid,{inv:patch})}catch(_){S.picks[ME.uid]=prevPk;say('That did not save. Try again.');try{render()}catch(_){}return}
    try{render()}catch(_){}
    if(how==='ad'){adPackReady(type,k);return}   /* v1014 (owner): a pack from a video opens right away; prizes and bought packs wait in the Locker */
    adPackReady(type,k,how==='tok')   /* owner Dec 18: a bought pack asks Open now / Later (Later leaves it in the Locker) */
  }finally{_pkGetBusy=false}}
/* v1014: right after the video, a sheet with the pack's art and Open now (Later leaves it in the Locker) */
function adPackReady(type,key,bought){const P=PACKS[type];if(!P)return;document.querySelectorAll('.adr').forEach(e=>e.remove());
  const c=P.pick?'1/'+P.c:P.c,lab=P.pick?'pick one':(P.cards||P.spc||P.duo||P.team?'card':'item')+(c===1?'':'s');
  const el=document.createElement('div');el.className='adr';el.setAttribute('role','dialog');el.setAttribute('aria-label',bought?'Pack bought':'Free pack ready');
  el.innerHTML=`<div class="adr-s"><span class="adr-art">${lkArt(type,c,lab)}</span><h3>${esc(P.n)} ready</h3><p>${bought?'It’s yours.':'Thanks for watching.'} Open it now or find it in your Locker later.</p><button type="button" class="btn adr-go">Open now</button><button type="button" class="adr-no">Later</button></div>`;
  const close=()=>el.remove();el.addEventListener('click',e=>{if(e.target===el)close()});el.querySelector('.adr-no').addEventListener('click',close);
  el.querySelector('.adr-go').addEventListener('click',()=>{close();try{P.pick?pkpBuy(0,type,key):packOpen(type,'own',key)}catch(e){console.error(e);location.hash='#locker'}});
  document.body.appendChild(el);try{el.querySelector('.adr-go').focus()}catch(_){}}
/* every pack waiting to be opened, in open order: [{type, lab (where it came from), go()}] */
function lkPackSrc(u){const L=[],ord=['','1st','2nd','3rd'],add=(type,lab,go)=>{if(PACKS[type]||type==='welcome')L.push({type,lab,go})};if(!u)return L;
  try{if(spCan())add('welcome','Free · you pick the team',spSheet)}catch(_){}
  try{if(wpCan())add('welcome','Free',wpOpen)}catch(_){}
  try{if(dgCan())add('duogift','Gift · you pick the school',()=>ptSheet('duogift','duog'))}catch(_){}
  try{if(pkpOf(u))add('godpick','Ready · pick your player',pkpShow)}catch(_){}
  try{giftPacks(u).forEach(g=>add(g.type,'Gift',()=>PACKS[g.type].pick?pkpBuy(g.id,g.type):packOpen(g.type,'gift',g.id)))}catch(_){}
  try{dgPrizes(u).forEach(x=>add(x.type,ord[x.place]+' place prize',()=>packOpen(x.type,'dglb',x.g+'|'+x.day)))}catch(_){}
  try{fgPrizes(u).forEach(x=>add(x.type,ord[x.place]+' place prize',()=>packOpen(x.type,'lb',x.day)))}catch(_){}
  try{fcPrizes(u).forEach(x=>add(x.type,ord[x.place]+' place · 5 Card Draw',()=>packOpen(x.type,'fclb',String(x.w))))}catch(_){}
  try{bkPrizes(u).forEach(x=>add(x.type,ord[x.place]+' place · Bracket',()=>packOpen(x.type,'bk','bk')))}catch(_){}
  try{cupPrizes(u).forEach(x=>add(x.type,'Top scorer · School Cup',()=>packOpen(x.type,'cup',String(x.w))))}catch(_){}
  try{refPacks(u).forEach(x=>add(x.type,'Invite reward',()=>packOpen(x.type,'ref',x.id)))}catch(_){}
  try{const fr=invOf(u).fr||{},k=streakPacks(u);if(!fr.st)add('rookie','Free',()=>packOpen('rookie','free'));
    for(let i=0;i<k.pro;i++)add('player','7-day streak',()=>packOpen('player','free'));for(let i=0;i<k.champ;i++)add('champs','30-day streak',()=>packOpen('champs','free30'))}catch(_){}
  try{ownPacks(u).forEach(x=>{for(let i=0;i<x.n;i++)add(x.type,ownHow(x.key)==='ad'?'Free · from a video':'Bought',()=>PACKS[x.type].pick?pkpBuy(0,x.type,x.key):packOpen(x.type,'own',x.key))})}catch(_){}
  return L}
function lkOpenType(type){if(Date.now()-(lkOpenType.at||0)<1500)return;lkOpenType.at=Date.now();/* a double tap on a tile with 2+ packs opened two stacked reveals */try{const x=lkPackSrc(ME.uid).find(p=>p.type===type);if(x)x.go();else render()}catch(e){console.error(e)}}
/* the Locker's pack shelf: each pack you can open, shown as its pack art with its name and a count */
/* owner Dec 10: where the players in your packs come from: your section, your state, or national (packPools) */
const pkScopeHTML=()=>{const sc=pkScope();return `<div class="pksc" role="radiogroup" aria-label="Pull players from">${PK_SC.map(k=>`<button type="button" class="pksc-b${sc===k?' on':''}" role="radio" aria-checked="${sc===k}" data-act="pkSc" data-v="${k}">${esc(pkScopeName(k))}</button>`).join('')}</div><p class="pksc-n">${sc==='sec'?'Player cards come from your section.':sc==='st'?'Player cards can be any player in your state.':'Player cards can be any player in any state on Varsity.'} Same odds either way.</p>`};
function lkShelf(){const u=ME.uid,L=lkPackSrc(u),g=[];L.forEach(x=>{const o=g.find(y=>y.type===x.type);if(o)o.n++;else g.push({type:x.type,lab:x.lab,n:1})});
  let pend='';try{pend=fcPending(u).map(x=>`<p class="lk-shelf-w muted">5 Card Draw prizes for ${fcLabel(x.w)} land here once ${x.open?x.open+' more '+(x.open===1?'game finishes':'games finish'):x.wait+' more '+(x.wait===1?'stat line arrives':'stat lines arrive')}.</p>`).join('')}catch(_){}
  if(!g.length)return `<section class="lk-shelf-s"><p class="lk-shelf-e">No packs to open. <a href="#shop">Get packs in the Shop</a></p>${pend}</section>`;
  const tile=x=>{const P=x.type==='welcome'?{n:'Welcome pack',c:11,cards:1}:PACKS[x.type],c=P.pick?'1/'+P.c:P.c,lab=P.pick?'pick one':(P.cards||P.spc||P.duo||P.team?'card':'item')+(c===1?'':'s');
    return `<button type="button" class="lk-pk lk-${x.type}" data-act="lkPk" data-v="${x.type}" aria-label="Open ${esc(P.n)}${x.n>1?', '+x.n+' waiting':''}"><span class="lk-pk-art">${lkArt(x.type==='duogift'?'duo':x.type,c,lab)}${x.n>1?`<em class="lk-pk-n">×${x.n}</em>`:''}</span><b>${esc(P.n)}</b><small>${x.n>1?x.n+' to open':esc(x.lab)}</small></button>`};
  return `<section class="lk-shelf-s"><div class="qh"><h3>Packs to open</h3><span class="muted">Tap a pack</span></div>${pkScopeHTML()}<div class="lk-shelf">${g.map(tile).join('')}</div>${pend}</section>`}
function pkpRoll(u,all){
  if(all){const D0=achData(),own0=cardsOf(u),ids0=D0.pool.t10.filter(id=>pByKey(achParse(id).key)),fr=ids0.filter(id=>!(own0[id]||{}).x),pool=fr.concat(ids0.filter(id=>(own0[id]||{}).x)),o=[];
    while(o.length<5&&pool.length)o.push(pool.shift()+'|x');if(o.length<5)return null;for(let i=o.length-1;i>0;i--){const j=fcRnd(i+1);[o[i],o[j]]=[o[j],o[i]]}return {o,g:0}}
  const D=achData(),own=cardsOf(u),ids=D.pool.t10.filter(id=>pByKey(achParse(id).key));if(!ids.length)return null;
  const fresh=ids.filter(id=>!(own[id]||{}).x),src=fresh.length?fresh:ids,god=src[fcRnd(src.length)],gk=achParse(god).key;
  const pl=cardPools().pl.filter(id=>id.slice(3)!==gk),pick=[];
  while(pick.length<4&&pl.length){const id=bandPick(pl,rollRarity(PACKS.pick.odds));pl.splice(pl.indexOf(id),1);pick.push(id)}
  if(pick.length<4)return null;
  const o=pick.map(id=>id+'|'+(pcBand(id)||'c')),g=fcRnd(5);o.splice(g,0,god+'|x');return {o,g}}
/* his best stat for the walkout: the stat that earned him the most fantasy points this season (a season total); before any real stats
   (basketball preseason) it shows his rank in the Top 10 instead */
function pkStat(key,rank){const p=pByKey(key),a=p?agg(p,'season'):null;
  if(a&&a.n>0){const k=Object.keys(PTS).filter(z=>PTS[z]>0&&(a.s[z]||0)>0).sort((x,y)=>a.s[y]*PTS[y]-a.s[x]*PTS[x])[0];
    if(k)return {n:Math.round(a.s[k]),l:LABEL[k]||k,sub:`${a.v} fantasy points this season`}}
  return {n:0,big:'#'+rank,l:'Top 10 right now',sub:'Ranked by fantasy points'}}
let _pkBusy=false;
async function pkpBuy(gid,key,own){
  key=key||'pick';const P=PACKS[key];
  if(_pkBusy)return;
  if(!ME.uid||ME.mode==='guest'){try{openAuth()}catch(_){}return}
  if(mustSetup()){setupCheck();return}
  if(ME.mode==='readonly'||ME.mode==='offline'){say('Can’t open packs right now.');return}
  if(pkpOf(ME.uid)){pkpShow();return}
  if(gid&&!giftPacks(ME.uid).some(x=>x.id===gid&&x.type===key)){say('That pack was already opened.');return}
  if(own&&!(ownN(ME.uid,own)>0)){say('That pack was already opened.');return}
  if(!gid&&!own)return;
  _pkBusy=true;
  try{const R=pkpRoll(ME.uid,P.all);if(!R){say('The Top 10 is not set yet. Try again soon.');return}
    const v=invOf(ME.uid),patch=Object.assign({n:(+v.n||0)+1,pkp:{o:R.o,g:R.g,t:NOW(),d:0}},pkTrack(v,key,gid?'gift':own?ownHow(own):'tok'));if(gid)patch.fr=Object.assign({},v.fr,{gpo:Object.assign({},(v.fr||{}).gpo,{[gid]:1})});else patch.own=ownDec(v,own);
    S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
    try{await upsert('picks/'+ME.uid,{inv:patch})}catch(_){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v});say('That did not save. Try again.');return}
    pkWalkout(R,pkpShow)}finally{_pkBusy=false}}
async function pkpTake(i){
  if(_pkBusy)return null;_pkBusy=true;
  try{const v=invOf(ME.uid),pk=v.pkp;if(!pk||pk.d||!pk.o||!pk.o[i]){say('That pack was already used.');return null}
    const [cid,r]=pk.o[i].split('|'),cards=Object.assign({},v.cards),cur=typeof cards[cid]==='string'?{[cards[cid]]:1}:Object.assign({},cards[cid]),dup=!!cur[r];
    const patch={pkp:{o:[],g:-1,t:pk.t,d:1,c:pk.o[i]}};
    if(dup){patch.dup=(+v.dup||0)+RAR[r].dup;const sp=spareAdd(v,[{card:cid,dup}]);if(sp)patch.spare=sp}else{cur[r]=1;cards[cid]=cur;patch.cards=cards}
    S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
    try{await upsert('picks/'+ME.uid,{inv:patch})}catch(_){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v});say('That did not save. Try again.');return null}
    return {dup,tok:RAR[r].dup}}finally{_pkBusy=false}}
function pkpShopCard(k,P,bal){
  return `<article class="card lk-pack lk-${k}"><div class="lk-art">${lkArt(k,'1/'+P.c,'pick one')}</div><h3>${esc(P.n)}</h3><small class="lk-ct">${P.c} players, keep 1</small>
    <details class="lk-odds"><summary>Odds</summary><p class="muted">${P.all?`${P.c} players, you keep 1 · all ${P.c} are Top 10 Immortal cards (+${ACH.t10.pct}% on his props)`:`${P.c} players, you keep 1 · one is a Top 10 Immortal card (+${ACH.t10.pct}% on his props), the other 4 are ${RAR.r.n} or better player cards`}</p>${P.all?'':`<ul><li><span style="color:${RAR.x.c}">${RAR.x.n} Top 10 card (always 1 of the 5)</span><b>100%</b></li>${Object.entries(P.odds).map(([r,p])=>`<li><span style="color:${RAR[r].c}">${RAR[r].n} (each of the other 4)</span><b>${p}%</b></li>`).join('')}</ul><small class="muted">The Top 10 card is one you don’t own yet when there is one. Your pick is final; the other four go back. A duplicate turns into tokens.</small>`}</details>
    ${pkBuyBtn(k,P,bal)}</article>`}
/* owner (Dec 8): a pack the player can't afford shows a quiet grey "Need N more" button (N = price - balance), not a dimmed gold one */
function pkBuyBtn(k,P,bal){const need=Math.ceil(P.tok-bal);
  return need>0?`<small class="lk-pr">${P.tok.toLocaleString()} tokens</small><button class="btn lk-need" data-act="pkBuy" data-v="${k}" disabled aria-label="${esc(P.n)} costs ${P.tok.toLocaleString()} tokens. You need ${need.toLocaleString()} more.">Need ${need.toLocaleString()} more</button>`
    :`<button class="btn" data-act="pkBuy" data-v="${k}">${P.tok.toLocaleString()} tokens</button>`}
/* owner Dec 24: a normal card's walkout is lit in the player's own school colours (special cards keep their scene). --t1 = the school colour, deep enough for white text;
   --t2 = its second colour, or a light tint of the first when the two are too close to tell apart. */
function wkoTeam(sc){const c=schCol(sc);if(!c||!/^#[0-9a-f]{3,6}$/i.test(c[0]))return null;let a=c[0],b=/^#[0-9a-f]{3,6}$/i.test(c[1]||'')?c[1]:'#ffffff';
  for(let i=0;i<8&&edLum(a)>.17;i++)a=edMix(a,'#000',.18);for(let i=0;i<9&&(edLum(b)<.3||edCr(a,b)<3.2);i++)b=edMix(b,'#fff',.22);return [a,b]}
/* the walkout: dark tunnel, then position, team, best stat and the player. Tap to move on, Skip to jump to the player. */
/* v425 (owner): every special card style has its own walkout scene (colour, background, moving layer, intro words, title, sound). */
const WKS={prizm:{c:'#7CF3FF',k0:'Refracting',t:'PRISM PULL!',snd:'shimmer'},ticket:{c:'#FFD24A',k0:'Admit one',t:'GAME TIME!',snd:'ticket'},streak:{c:'#FF8A1F',k0:'He is heating up',t:'ON FIRE!',snd:'fire'},
  playbook:{c:'#4C8DFF',k0:'Drawing it up',t:'TOUCHDOWN CALL!',snd:'whistle'},signature:{c:'#FFC23D',k0:'Signed and sealed',t:'SIGNED!',snd:'chime'},fnl:{c:'#FFE27A',k0:'Under the lights',t:'FRIDAY NIGHT!',snd:'horn'},
  headline:{c:'#F4F1E8',k0:'Breaking news',t:'EXTRA! EXTRA!',snd:'press'},rivalry:{c:'#FF2E88',k0:'Rivals collide',t:'RIVALRY WEEK!',snd:'clash'},arcade:{c:'#C06BFF',k0:'Insert coin',t:'NEW HIGH SCORE!',snd:'chip'},
  captain:{c:'#2EE6C5',k0:'Wearing the C',t:'TEAM CAPTAIN!',snd:'whistle'},hometurf:{c:'#9BE15D',k0:'Defend the field',t:'HOME TURF!',snd:'horn'}};
function pkWalkout(R,done,X){
  if(X&&!X.c&&!X.p){try{done&&done()}catch(_){}return}   /* v897: an entry with no player or card would crash on X.p.key (error log); skip its walkout */
  /* X = {p,r,dup}: a Welcome pack walkout for a player card of rarity r (R is null); otherwise R is a Pick 1 of 5 offer */
  const pn=pctNew(),C=X&&X.c,id=X?'':R.o[R.g].split('|')[0],ai=X?{key:C?'':X.p.key,rank:0,pct:X.pct||(X.c?0:cardRoll('pc:'+X.p.key,X.r))}:achInfo(id),p=C?{name:C.name,school:C.school}:X?X.p:pByKey(ai.key);if(!p){done();return}
  let st=C?{n:0,big:'+'+ai.pct+'%',l:C.on,sub:'Card boost'}:pkStat(ai.key,ai.rank);if(!C&&X&&st.big==='#0')st={n:0,big:'+'+ai.pct+'%',l:'on his props',sub:'Card boost'};
  const pos=C?C.pos:posOf(p),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,ini=String(p.school).split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const o=document.createElement('div');const rr=X?X.r:'x',big=['l','m','x'].includes(rr),lock=['m','x'].includes(rr)&&!calm,mult={e:1,l:1.3,m:1.6,x:1.8}[rr]||1;
  const SC=C&&C.st?WKS[C.st]:null;o.className='wko wr-'+rr+(big?' wk-big':'')+(SC?' wks wks-'+C.st:'');o.style.setProperty('--rc',SC?SC.c:(RAR[rr]||RAR.e).c);const TM=SC?null:wkoTeam(p.school),chp=champOf(p.school);if(TM){o.classList.add('wko-tm');o.style.setProperty('--t1',TM[0]);o.style.setProperty('--t2',TM[1])}o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Walkout');o.dataset.s='0';
  o.innerHTML=`<div class="wko-bg" aria-hidden="true"></div><i class="wko-beams" aria-hidden="true"></i><i class="wko-crowd" aria-hidden="true"></i><i class="wko-lamps" aria-hidden="true"></i><i class="wko-bolt" aria-hidden="true"></i><i class="wko-fl" aria-hidden="true"></i>${SC?'<i class="wko-sc" aria-hidden="true"></i><i class="wko-sc2" aria-hidden="true"></i>':''}
    <i class="wko-door l" aria-hidden="true"></i><i class="wko-door r" aria-hidden="true"></i>
    <div class="wko-st wko-s0"><i class="wko-ring"></i><b class="wko-k">${SC?esc(SC.k0):X?esc(X.k||'Walkout'):'Immortal pull'}</b></div>
    <div class="wko-st wko-s1"><b class="wko-k">${C?esc(C.k1):'Position'}</b>${C&&C.duo?`<div class="wko-split">${C.duo.map((q,i)=>`<div class="wko-h ${i?'r':'l'}">${av(q.name,q.school,84)}<b>${esc(q.key?posOf(q):'')}</b><span>${esc(lastN(q.name))}</span></div>`).join('')}<i class="wko-slash"></i></div>`:`<div class="wko-pos${C?' sm':''}">${esc(pos)}</div>`}</div>
    <div class="wko-st wko-s2"><b class="wko-k">Team</b><div class="wko-logo"><span class="wko-ini">${esc(ini)}</span>${cutTag(p.school,'',1)}</div><div class="wko-sch">${esc(p.school)}</div>${chp?`<small class="wko-ch">${esc(chp)} champions</small>`:''}</div>
    <div class="wko-st wko-s3"><b class="wko-k">${C?'Boost':st.big?'Rank':'Season best stat'}</b><div class="wko-num">${st.big?esc(st.big):'0'}</div><div class="wko-lb">${esc(st.l)}</div><small class="wko-sub">${esc(st.sub)}</small></div>
    <div class="wko-st wko-s4"><i class="wko-rays"></i><div class="wko-ttl">${SC?esc(SC.t):X?esc(RAR[X.r].n.toUpperCase())+'!':'IMMORTAL!'}</div>
      ${X&&X.card?`<div class="wko-card wko-real">${cardArt(X.card,X.r,300)}<i class="wko-shine"></i></div>`:`<div class="wko-card"><div class="wko-ct"><span>${X?esc(RAR[X.r].n)+' '+(C?C.kind:'player')+' card':'TOP 10 · #'+ai.rank}</span><span>+${ai.pct}%</span></div>${C?C.art:av(p.name,p.school,124)}<h3>${esc(p.name)}</h3><p>${esc(pos)} · ${slogo(p.school,18)} ${esc(p.school)}</p><em>${esc(st.big?st.l:st.n.toLocaleString()+' '+st.l)}</em><i class="wko-shine"></i></div>`}${pn?`<p class="wko-pn">${PCT_NOTE}</p>`:''}<i class="wko-pts"></i>
      <button class="btn wko-go" type="button">${X?esc(X.btn||'Next'):'Pick your player'}</button></div>
    ${lock?'':'<button class="wko-skip" type="button">Skip</button>'}<button class="wko-snd" type="button" aria-pressed="${SFX.on()}" aria-label="Sound">${SFX.on()?'Sound on':'Sound off'}</button>`;
  if(pn)pctMark();document.body.appendChild(o);document.documentElement.style.overflow='hidden';
  const T=[1100,1500,1700,2400].map(x=>Math.round(x*mult));let s=0,tm,raf,fin=false;
  const fl=o.querySelector('.wko-fl'),vib=x=>{try{navigator.vibrate&&navigator.vibrate(x)}catch(_){}};
  const sparks=()=>{if(calm)return;const box=o.querySelector('.wko-pts');let h='';for(let i=0;i<64;i++){const a=Math.PI*2*i/64+Math.random()*.3,d=110+Math.random()*210,z=3+Math.random()*6;
    h+=`<i style="--dx:${Math.round(Math.cos(a)*d)}px;--dy:${Math.round(Math.sin(a)*d)}px;--z:${z.toFixed(1)}px;--t:${(.8+Math.random()*.8).toFixed(2)}s"></i>`}box.innerHTML=h;setTimeout(()=>{box.innerHTML=''},2000)};
  const count=()=>{const el=o.querySelector('.wko-num');if(st.big||calm){if(!st.big)el.textContent=st.n.toLocaleString();return}
    const t0=performance.now(),D=1300,step=t=>{const x=Math.min(1,(t-t0)/D);el.textContent=Math.round(st.n*(1-Math.pow(1-x,3))).toLocaleString();if(x<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)};
  const go=n=>{if(fin)return;clearTimeout(tm);cancelAnimationFrame(raf);s=n;o.dataset.s=n;
    if(n>0&&!calm){fl.classList.remove('on');void fl.offsetWidth;fl.classList.add('on')}
    vib(n===4?(big?[60,40,160,40,300,60,400]:[40,40,120,40,220]):n>0?[35,30,35]:[20]);
    if(!calm){if(SC&&(n===0||n===4))SFX.scene(SC.snd,n);if(n===0){SFX.door();SFX.crowd(T[0]/1000+1.2,.05)}else if(n<4){SFX.thump(n);SFX.crowd(T[n]/1000,.04+n*.015)}if(n===3)SFX.riser(T[3]/1000);if(n===4)SFX.hit(big)}
    if(n===3)count();
    if(n===4){fin=true;sparks();if(big&&!calm){setTimeout(sparks,700);setTimeout(sparks,1500);if(lock)setTimeout(sparks,2300)}return}
    tm=setTimeout(()=>go(n+1),T[n])};
  const close=()=>{clearTimeout(tm);cancelAnimationFrame(raf);o.remove();document.documentElement.style.overflow='';done()};
  o.addEventListener('click',e=>{const sb=e.target.closest('.wko-snd');if(sb){const v=!SFX.on();SFX.set(v);sb.setAttribute('aria-pressed',v);sb.textContent=v?'Sound on':'Sound off';return}
    if(e.target.closest('.wko-go')){close();return}if(e.target.closest('.wko-skip')){go(4);return}if(!fin&&!lock)go(s+1)});
  if(calm){go(4)}else go(0)}
function pkpShow(){
  if(document.querySelector('.pkp'))return;
  const pk=pkpOf(ME.uid);if(!pk)return;
  const own=cardsOf(ME.uid),M=pk.o.map((z,i)=>{const [id,r]=z.split('|');return {i,id,r,c:cardInfo(id),R:RAR[r],dup:!!(own[id]||{})[r]}});
  const tile=m=>{const x=m.r==='x',c=m.c,q=c.key?pByKey(c.key):null,sub=x&&q?`${posOf(q)} · ${q.school}`:c.sub;
    return `<button type="button" class="pkp-c${x?' x':''}" style="--rc:${m.R.c};--i:${m.i}" data-i="${m.i}" aria-pressed="false">${x?'<i class="pkp-tag">TOP 10 · IMMORTAL</i>':''}${cardArt(m.id,m.r,x?150:176)}
      <b>${esc(c.name)}</b><small>${esc(sub)}</small><span class="pkp-r" style="color:${m.R.c}">${x?esc(c.line):m.R.n+' player card'}</span>
      <em>${m.dup?`You own this · +${m.R.dup} tokens`:`+${x?c.pct:cardRoll(m.id,m.r)}% on his props`}</em><i class="pkp-pts"></i></button>`};
  const o=document.createElement('div');o.className='pkp';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Pick 1 of 5');
  o.innerHTML=`<div class="pkp-in"><h2>Pick 1 of 5</h2><p class="pkp-s">Tap the player you want to keep. Your pick is final and the other four go back in the box.</p><div class="pkp-g">${M.map(tile).join('')}</div></div>
    <div class="pkp-bar"><button class="btn ghost pkp-later" type="button">Later</button><button class="btn pkp-take" type="button" disabled>Pick a player</button></div>`;
  document.body.appendChild(o);document.documentElement.style.overflow='hidden';
  const tiles=[...o.querySelectorAll('.pkp-c')],take=o.querySelector('.pkp-take'),later=o.querySelector('.pkp-later'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sel=-1,done=false;
  const close=()=>{o.remove();document.documentElement.style.overflow='';render()};
  tiles.forEach(t=>t.addEventListener('click',()=>{if(done)return;sel=+t.dataset.i;tiles.forEach(x=>{const on=x===t;x.classList.toggle('sel',on);x.setAttribute('aria-pressed',on)});
    take.disabled=false;take.textContent='Take '+M[sel].c.name.split(' ')[0];try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}}));
  later.onclick=close;
  take.onclick=async()=>{if(sel<0||done)return;take.disabled=true;const res=await pkpTake(sel);if(!res){take.disabled=false;return}
    done=true;o.classList.add('done');const w=tiles[sel];w.classList.add('won');tiles.forEach(x=>{if(x!==w)x.disabled=true});
    if(!calm){const m=M[sel],box=w.querySelector('.pkp-pts');let h='';for(let i=0;i<36;i++){const a=Math.PI*2*i/36+Math.random()*.4,d=60+Math.random()*120,z=3+Math.random()*5;h+=`<i style="--dx:${Math.round(Math.cos(a)*d)}px;--dy:${Math.round(Math.sin(a)*d)}px;--z:${z.toFixed(1)}px;--t:${(.7+Math.random()*.6).toFixed(2)}s"></i>`}box.innerHTML=h;setTimeout(()=>{box.innerHTML=''},1500)}
    o.querySelector('.pkp-s').textContent=res.dup?`Duplicate · +${res.tok} tokens`:'Added to your cards. Your props get the boost.';o.querySelector('.pkp-in h2').textContent='Nice pick!';
    later.hidden=true;take.disabled=false;take.textContent='Done';take.onclick=close}}
