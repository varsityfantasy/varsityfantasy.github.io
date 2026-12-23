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
/* owner (Dec 2026): the buy-in is set only when the league is created, never edited after. A fee only counts if it is one of LG_BUYS
   and the creator paid that same amount (so a value added or changed later on the league doc never charges anyone). */
const lgBuy=g=>{const v=+(g&&g.buy)||0;if(!v||!LG_BUYS.includes(v))return 0;const c=g.cb||g.ownerId;if(c===ME.uid)return v;const e=lgOf(c,'lgb')[g.id];return e&&+e.a===v?v:0};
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
async function lgPay(g){const buy=LG_BUYS.includes(+g.buy)?+g.buy||0:0;if(!buy||!lgCan())return true;if(NOBET)return lgPaid(ME.uid,g.id);if(lgPaid(ME.uid,g.id))return true;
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
    const fee=NOBET?0:lgBuy(g);if(fee&&!lgPaid(me,g.id)&&!(e&&+e.w)&&lgBal()>=fee){sig.push('b'+g.id);jobs.push(['lgb',g.id,{a:fee,t:NOW(),o:g.ownerId||'',r:0},`Buy-in paid · ${fee.toLocaleString()} tokens · ${g.name}`])}
    let ch=null;try{ch=lgChamp(g)}catch(_){}
    if(ch===me&&!(e&&+e.w)){const pot=lgPot(g.id);if(pot>0){sig.push('w'+g.id);jobs.push(['lgb',g.id,{w:pot,wt:NOW()},NOBET?`You won ${g.name}`:`You won ${g.name} · +${pot.toLocaleString()} tokens`])}}}
  for(const k of Object.keys(lgOf(me,'lgw'))){let x=null;try{x=wgState(me,k)}catch(_){}
    if(x&&x.fin){sig.push('g'+k);jobs.push(['lgw',k,{r:x.net},NOBET?'':x.net>0?`Wager won vs ${nm(x.o)} · +${x.a} tokens`:x.net<0?`Wager lost vs ${nm(x.o)} · -${x.a} tokens`:`Wager tied vs ${nm(x.o)} · stakes returned`])}}
  const s=sig.join(';');if(!s||s===lgPend)return;lgPend=s;
  (async()=>{const msg=[];for(const [k,id,x,m] of jobs){try{await lgSave(k,id,x);if(m)msg.push(m)}catch(_){lgPend=''}}
    if(msg.length){say(msg.length===1?msg[0]:msg.join(' · '));render(true)}})()}
/* the pot strip on the league page */
function lgPotHTML(g){const buy=+g.buy||0;if(!buy||NOBET)return '';
  const pot=lgPot(g.id),e=lgOf(ME.uid,'lgb')[g.id],won=Object.keys(g.members||{}).find(u=>+(lgOf(u,'lgb')[g.id]||{}).w);
  const sub=won?`${nmC(won,esc(won===ME.uid?'You':nm(won)))} won the pot`:lgPaid(ME.uid,g.id)?(lgBuyLock(g)?'You’re in. The champion takes it all.':`You’re in. Leave ${lgBackTxt(g)} to get it back.`):g.members&&g.members[ME.uid]?`You owe the ${buy.toLocaleString()}-token buy-in`:'';
  return `<section class="lgt-pot"><div><small>Pot</small><b>${(won?+(lgOf(won,'lgb')[g.id]||{}).w:pot).toLocaleString()}</b><span>tokens</span></div><p><b>${buy.toLocaleString()} buy-in · winner take all</b>${sub?`<small>${sub}</small>`:''}</p></section>`}
/* the wager card on the Matchup tab (this week, against this week's opponent) */
function wgCardHTML(g){if(NOBET||!lgCan()||!g.members[ME.uid])return '';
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
async function wgAct(a,gid){const g=S.groups[gid];if(NOBET||!g||!lgCan()||!g.members[ME.uid])return;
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
