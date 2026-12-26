/* ---- Ring Chaser online: you against a real person, same draft as against the AI.
   Find an opponent = join the oldest open public match, or open one and wait for someone.
   Create a party = a private match with a 5-letter code a friend types in (Join a party).
   A match is one doc in 'rcm' (bb_rcm in basketball): host, guest, st (wait/live/done/gone), turn t (host on even turns),
   spin {t,s} = the school spun this turn, sl {uid:{slot:playerKey}}, last = the latest pick, stuck {uid:true}.
   Only the player whose turn it is writes; their phone spins the school. Joining goes through rc_claim()
   so two people never get the same match. Server rules: tools/sql/ring_chaser_online.sql ---- */
const RCO_COLL='rcm',RCO_CLOCK=30,RCO_AFK=75,RCO_KEY='vs-rco-'+FG_SPORT;
const RCO_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rcoCode=()=>Array.from({length:5},()=>RCO_ABC[Math.floor(Math.random()*RCO_ABC.length)]).join('');
const rcoOpp=d=>d.host===ME.uid?d.guest:d.host;
const rcoWho=(d,t)=>t%2===0?d.host:d.guest;
/* the same {me,ai} shape the AI game uses, so rcFits/rcUsed/rcSum work unchanged ("ai" = your opponent) */
const rcoView=d=>({me:{sl:Object.assign({},(d.sl||{})[ME.uid])},ai:{sl:Object.assign({},(d.sl||{})[rcoOpp(d)])}});
const rcoOut=(d,u)=>!!(d.stuck||{})[u]||!rcOpen({sl:(d.sl||{})[u]||{}}).length;
const rcoFirst=u=>esc(String(nm(u)).split(/\s+/)[0]||'Opponent');
/* token wagers (v252): d.wg={by,amt,st:'ask'|'ok'|'no'}. A wager can be offered in a party lobby or before the first pick;
   the game waits (no spins or picks) while one is waiting for an answer. Winner +amt, loser -amt, tie 0, leaving = loss.
   Settled in each player's own picks/<uid>.rc.wn (running total, added in bank()), once per match (rc.oid). */
const RCO_WG=[5,10,25,50,100];
const rcoWgOn=d=>d&&d.wg&&d.wg.st==='ok'?+d.wg.amt||0:0;
const rcoWgAsk=d=>!!(d&&d.wg&&d.wg.st==='ask');
const rcoFresh=d=>!d.last&&!Object.values(d.sl||{}).some(x=>x&&Object.keys(x).length);
function rcoCan(){
  if(ME.mode==='offline'){libRetry();return false}
  if(ME.mode==='readonly'){say('You have view-only access.');return false}
  if(!ME.uid||ME.mode==='guest'||needJoin('play Ring Chaser online'))return false;
  return true;
}
/* join a match: by party code, or (no code) the oldest open public match. mine = your own waiting public match */
async function rcoClaim(code,mine){
  if(SB){const {data,error}=await SB.rpc('rc_claim',{p_coll:(FG_SPORT==='bb'?'bb_':'')+RCO_COLL,p_code:code||null,p_mine:mine||null});if(error)throw error;return data||null}
  /* demo / preview files: the same rules on the local store */
  const now=NOW(),all=(await DB.collection(RCO_COLL).get()).docs.map(x=>Object.assign({},x.data(),{id:x.id}));
  let mc=null;
  if(mine){const m=all.find(x=>x.id===mine);if(!m)return null;if(m.st!=='wait')return mine;mc=+m.c}
  const ok=all.filter(x=>x.st==='wait'&&x.host!==ME.uid&&(code?x.code===String(code).trim().toUpperCase()&&+x.hb>now-120000:x.pub===true&&+x.hb>now-30000&&(mc==null||+x.c<mc))).sort((a,b)=>a.c-b.c);
  if(!ok.length)return null;
  await DB.doc(RCO_COLL+'/'+ok[0].id).update({guest:ME.uid,st:'live',at:now});
  if(mine)await DB.doc(RCO_COLL+'/'+mine).update({st:'gone'});
  return ok[0].id;
}
function rcoStop(){const o=UI.rco;if(!o)return;if(o.unsub)o.unsub();clearInterval(o.iv);UI.rco=null}
function rcoListen(id){
  rcoStop();UI.rc=null;
  const o=UI.rco={id,d:null,seen:NOW(),spinT:-1,hbAt:NOW(),claimAt:NOW()};
  try{localStorage.setItem(RCO_KEY,JSON.stringify({id,at:NOW()}))}catch(_){}
  o.unsub=DB.doc(RCO_COLL+'/'+id).onSnapshot(s=>{if(UI.rco===o)rcoGot(o,s.exists?s.data():null)},()=>{});
  o.iv=setInterval(()=>rcoTick(o),500);
  render();
}
function rcoForget(){try{localStorage.removeItem(RCO_KEY)}catch(_){}}
/* back in Ring Chaser after a reload or after the app was closed: pick the match back up (for up to an hour) */
function rcoResume(){
  if(UI.rco||UI.rcoTried||!ME.uid||ME.mode==='guest'||ME.mode==='offline')return;UI.rcoTried=true;
  let s=null;try{s=JSON.parse(localStorage.getItem(RCO_KEY)||'null')}catch(_){}
  if(s&&s.id&&NOW()-s.at<36e5)setTimeout(()=>{if(!UI.rco)rcoListen(s.id)},0);
}
function rcoGot(o,d){
  if(!d){rcoStop();rcoForget();say('That match has ended.');render();return}
  if(d.host!==ME.uid&&d.guest!==ME.uid){rcoStop();rcoForget();render();return}
  const p=o.d;o.d=d;
  if(!p||p.t!==d.t||p.st!==d.st){o.seen=NOW();o.afk=false}
  if(NOBET&&rcoWgAsk(d)&&d.wg.by!==ME.uid&&o.wgNo!==d.wg.at){o.wgNo=d.wg.at;rcoWgAnswer(false)}
  if(d.st==='done'||d.st==='gone')rcoSave(o);
  else if(d.st==='live')rcoSpin(o);
  if(d.next&&d.next.id&&d.rm&&d.rm.by===ME.uid&&!o.following){o.following=true;rcoFollow(d.next)}
  if(!o.anim)render(true);
}
/* your turn: your phone spins a school and saves it, so a reload can't re-roll it */
function rcoSpin(o){
  const d=o.d;if(rcoWgAsk(d))return;if(d.st!=='live'||rcoWho(d,d.t)!==ME.uid||(d.spin&&d.spin.t===d.t)||o.spinT===d.t)return;
  o.spinT=d.t;
  const m=rcoView(d),all=rcSchools(),ok=all.filter(sc=>rcFits(m,m.me,sc).length);
  if(!ok.length){rcoMove(o,null);return}
  const school=ok[Math.floor(Math.random()*ok.length)],t=d.t;
  o.anim=true;render();
  let i=0;
  const tick=()=>{if(UI.rco!==o)return;i++;const el=document.querySelector('.rc-school.spin');
    if(i<9&&el){const sc=all[Math.floor(Math.random()*all.length)];el.innerHTML=`${slogo(sc,44)}<div><small>Spinning…</small><b>${esc(sc)}</b></div>`;setTimeout(tick,55+i*10)}
    else{o.anim=false;o.pickAt=NOW();render(true)}};
  setTimeout(tick,40);
  upsert(RCO_COLL+'/'+o.id,{spin:{t,s:school}}).catch(()=>{o.spinT=-1;o.anim=false;say('Lost connection. Trying again…')});
}
/* save a pick (key) or, with no key, "no school has a player for your open spots" */
async function rcoMove(o,key){
  const d=o.d;if(!d||d.st!=='live'||rcoWho(d,d.t)!==ME.uid||o.busy||rcoWgAsk(d))return;
  const me=ME.uid,opp=rcoOpp(d),m=rcoView(d),patch={at:NOW()};
  if(key){
    const p=pByKey(key);if(!p||!d.spin||d.spin.t!==d.t||p.school!==d.spin.s||rcUsed(m).has(p.key))return;
    const s=rcSlotFor(m.me,p);if(!s)return;
    m.me.sl[s.k]=p.key;patch.sl={[me]:{[s.k]:p.key}};patch.last={u:me,key:p.key,school:p.school,slot:s.label,t:d.t};
  }else{patch.stuck={[me]:true};patch.last={u:me,skip:true,t:d.t}}
  const outMe=!key||!rcOpen(m.me).length,outOpp=rcoOut(d,opp);
  if(outMe&&outOpp)patch.st='done';
  else patch.t=d.t+(outOpp?2:1);   /* skip the turn of a player who is already full or stuck */
  o.busy=true;render(true);
  try{await upsert(RCO_COLL+'/'+o.id,patch)}catch(_){o.spinT=-1;say('That pick did not save. Try again.')}
  o.busy=false;render(true);
}
function rcoTick(o){
  if(UI.rco!==o){clearInterval(o.iv);return}
  const d=o.d;if(!d)return;
  if(d.st==='wait'&&d.host===ME.uid){
    if(NOW()-o.hbAt>10000){o.hbAt=NOW();upsert(RCO_COLL+'/'+o.id,{hb:NOW()}).catch(()=>{})}
    /* still searching: join anyone who opened a match before you did (or learn that someone joined yours) */
    if(d.pub&&!o.claiming&&NOW()-o.claimAt>4000){o.claimAt=NOW();o.claiming=true;
      rcoClaim(null,o.id).then(id=>{o.claiming=false;if(id&&id!==o.id&&(UI.rco===o||!UI.rco))rcoListen(id)},()=>{o.claiming=false})}
    const w=document.querySelector('.rco-wait');if(w)w.textContent=fmtWait(NOW()-o.seen);
    return;
  }
  if(d.st!=='live')return;
  const mine=rcoWho(d,d.t)===ME.uid,el=document.querySelector('.rco-clock');
  if(rcoWgAsk(d)){o.seen=NOW();return}
  if(mine&&d.spin&&d.spin.t===d.t&&!o.anim){
    const left=Math.max(0,Math.ceil(RCO_CLOCK-(NOW()-(o.pickAt||o.seen))/1000));
    if(el)el.textContent=left+'s';
    /* out of time: take the best player on the list */
    if(left<=0&&!o.busy){const m=rcoView(d),list=rcFits(m,m.me,d.spin.s);if(list.length)rcoMove(o,list[0].key)}
  }else if(!mine){
    const afk=NOW()-o.seen>RCO_AFK*1000;
    if(afk!==!!o.afk){o.afk=afk;render(true)}
  }
}
const fmtWait=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
async function rcoNew(pub){
  if(!rcoCan()||UI.rcoBusy)return;UI.rcoBusy=true;render();
  try{
    if(pub){const id=await rcoClaim(null,null);if(id){UI.rcoBusy=false;rcoListen(id);return}}
    const ref=await DB.collection(RCO_COLL).add({host:ME.uid,guest:null,st:'wait',pub:!!pub,code:pub?null:rcoCode(),c:NOW(),hb:NOW(),at:NOW(),t:0,sl:{}});
    UI.rcoBusy=false;rcoListen(ref.id);
  }catch(e){UI.rcoBusy=false;say(SB?'Online play isn’t switched on yet. Try again later.':'Could not start. Try again.');render()}
}
async function rcoJoin(){
  const code=String(UI.rcCode||'').trim().toUpperCase();
  if(!rcoCan())return;if(code.length<5){say('Type the 5-character party code.');return}
  UI.rcoBusy=true;render();
  try{const id=await rcoClaim(code,null);UI.rcoBusy=false;if(!id){say('No open party with that code. Check it and try again.');render();return}UI.rcCode='';rcoListen(id)}
  catch(_){UI.rcoBusy=false;say('Could not join. Try again.');render()}
}
async function rcoLeave(){
  const o=UI.rco;if(!o)return;const d=o.d;
  if(d&&d.st==='live'){
    if(!confirm('Leave the match? It counts as a loss.'))return;
    try{await upsert(RCO_COLL+'/'+o.id,{st:'gone',left:ME.uid,at:NOW()})}catch(_){say('Could not leave. Try again.');return}
    await rcoRecord(o.id,'l',0,rcoWgOn(d));
  }else if(d&&d.st==='wait'&&d.host===ME.uid){upsert(RCO_COLL+'/'+o.id,{st:'gone'}).catch(()=>{})}
  rcoStop();rcoForget();render();
}
async function rcoClaimWin(){
  const o=UI.rco;if(!o||!o.d||o.d.st!=='live')return;
  try{await upsert(RCO_COLL+'/'+o.id,{st:'done',win:ME.uid,at:NOW()})}catch(_){say('Could not save. Try again.')}
}
/* the match is over: work out your result and add it to your online record once */
function rcoSave(o){
  if(o.res!==undefined)return;const d=o.d,me=ME.uid,m=rcoView(d);
  o.total=rcSum(m.me);o.oppTotal=rcSum(m.ai);
  if(d.st==='gone')o.res=!d.guest?null:d.left===me?'l':'w';
  else if(d.win)o.res=d.win===me?'w':'l';
  else o.res=o.total>o.oppTotal?'w':o.total<o.oppTotal?'l':'t';
  rcoForget();
  if(o.res&&!(d.st==='gone'&&d.left===me))rcoRecord(o.id,o.res,d.st==='done'&&!d.win&&!rcOpen(m.me).length?o.total:0,rcoWgOn(d),rcoOpp(d));
  if(d.st==='gone'&&!d.guest&&!o.claiming){rcoStop();render()}
}
async function rcoRecord(id,res,total,wg,opp){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline')return;
  const my=rcRec(ME.uid);if(my.oid===id)return;   /* already counted */
  const on=Object.assign({w:0,l:0,t:0},my.on);on[res]=(+on[res]||0)+1;
  const o={on,oid:id,at:NOW()};if(total>(+my.bpg||0))o.bpg=total;
  if(wg&&res!=='t')o.wn=(+my.wn||0)+(res==='w'?wg:-wg);
  if(total)UI.rco&&(UI.rco.newBest=total>(+my.bpg||0));
  const okSave=await act(()=>upsert('picks/'+ME.uid,{rc:o}),(res==='w'?'Win saved':res==='l'?'Loss saved':'Tie saved')+(wg&&!NOBET&&res!=='t'?` · ${res==='w'?'+':'-'}${wg} tokens`:''));
  if(okSave&&res==='w'){const a=cupSchool(ME.uid),b=opp?cupSchool(opp):'';if(!a||a!==b)cupRcWin()}   /* School Cup: not against your own school */
}
async function rcoWgOffer(amt){
  if(NOBET)return;
  const o=UI.rco,d=o&&o.d;if(!d)return;amt=+amt;
  if(!(amt>0)){if(d.wg&&d.wg.by===ME.uid&&d.wg.st==='ask')upsert(RCO_COLL+'/'+o.id,{wg:null}).catch(()=>{});UI.rcoWgPick=false;render(true);return}
  if(!(d.st==='wait'||(d.st==='live'&&rcoFresh(d)))){say('Wagers can only be made before the first pick.');return}
  if(bank(ME.uid)<amt){say(`You need ${amt} tokens for that wager.`);return}
  if(!await stakeOk(amt))return;
  UI.rcoWgPick=false;
  try{await upsert(RCO_COLL+'/'+o.id,{wg:{by:ME.uid,amt,st:'ask',at:NOW()}})}catch(_){say('Could not send the wager. Try again.')}
}
async function rcoWgAnswer(yes){
  const o=UI.rco,d=o&&o.d;if(!d||!rcoWgAsk(d)||d.wg.by===ME.uid)return;
  if(NOBET)yes=false;
  if(yes&&bank(ME.uid)<+d.wg.amt){say(`You need ${d.wg.amt} tokens to accept.`);return}
  if(yes&&!await stakeOk(+d.wg.amt))return;
  try{await upsert(RCO_COLL+'/'+o.id,{wg:Object.assign({},d.wg,{st:yes?'ok':'no'})})}catch(_){say('Could not answer. Try again.')}
}
/* rematch: one player asks (optionally for tokens), the other accepts. The accepter opens a new private match and
   writes its code on the old one (d.next); the asker's phone joins it with that code. */
async function rcoRematch(amt){
  const o=UI.rco,d=o&&o.d;if(!d||d.st==='live'||!d.guest)return;amt=NOBET?0:+amt||0;
  if(amt&&bank(ME.uid)<amt){say(`You need ${amt} tokens for that wager.`);return}
  if(amt&&!await stakeOk(amt))return;
  try{await upsert(RCO_COLL+'/'+o.id,{rm:{by:ME.uid,amt,at:NOW()}})}catch(_){say('Could not ask for a rematch. Try again.')}
}
async function rcoRematchCancel(){const o=UI.rco;if(!o)return;upsert(RCO_COLL+'/'+o.id,{rm:null}).catch(()=>{})}
async function rcoRematchAnswer(yes){
  const o=UI.rco,d=o&&o.d;if(!d||!d.rm||d.rm.by===ME.uid||d.next)return;
  if(!yes){upsert(RCO_COLL+'/'+o.id,{rm:Object.assign({},d.rm,{no:true})}).catch(()=>{});return}
  const amt=NOBET?0:+d.rm.amt||0;if(amt&&bank(ME.uid)<amt){say(`You need ${amt} tokens to accept.`);return}
  if(amt&&!await stakeOk(amt))return;
  try{
    const code=rcoCode(),doc={host:ME.uid,guest:null,st:'wait',pub:false,code,rem:rcoOpp(d),c:NOW(),hb:NOW(),at:NOW(),t:0,sl:{}};
    if(amt)doc.wg={by:d.rm.by,amt,st:'ok',at:NOW()};
    const ref=await DB.collection(RCO_COLL).add(doc);
    await upsert(RCO_COLL+'/'+o.id,{next:{id:ref.id,code}});
    rcoListen(ref.id);
  }catch(_){say('Could not start the rematch. Try again.')}
}
async function rcoFollow(n){
  for(let i=0;i<6;i++){
    try{const id=await rcoClaim(n.code,null);if(id){rcoListen(id);return}}catch(_){}
    await new Promise(r=>setTimeout(r,1200));
  }
  say('Could not join the rematch.');if(UI.rco)UI.rco.following=false;
}
function rcoWgBar(d,on){
  if(NOBET)return '';   /* the phone app has no wagers; an offer from a website player is turned down by rcoGot */
  const o=UI.rco,amt=d.wg?+d.wg.amt:0;
  if(rcoWgOn(d))return `<p class="rco-wg on"><b>${amt} tokens</b> on the line. Winner takes them.</p>`;
  if(rcoWgAsk(d))return d.wg.by===ME.uid
    ?`<div class="rco-wg ask"><p>You offered a <b>${amt}-token</b> wager. Waiting for ${esc(on)} to answer…</p><div class="btns"><button class="btn sm ghost" data-act="rcoWg" data-v="0">Cancel wager</button></div></div>`
    :`<div class="rco-wg ask them"><p>${esc(on)} wants to play for <b>${amt} tokens</b>. Winner takes them.</p><div class="btns"><button class="btn sm" data-act="rcoWgYes" ${bank(ME.uid)<amt?'disabled':''}>Accept</button><button class="btn sm ghost" data-act="rcoWgNo">Play for fun</button></div>${bank(ME.uid)<amt?'<small class="muted">You don’t have enough tokens.</small>':''}</div>`;
  const canOffer=d.st==='wait'||(d.st==='live'&&rcoFresh(d));
  if(!canOffer||!ME.uid)return d.wg&&d.wg.st==='no'?`<p class="rco-wg muted">Playing for fun, no tokens.</p>`:'';
  const bal=bank(ME.uid);
  return `<div class="rco-wg pick">${d.wg&&d.wg.st==='no'?'<small class="muted">Your last wager was turned down.</small>':''}${UI.rcoWgPick?`<p>Bet tokens on this game:</p><div class="chips">${RCO_WG.map(v=>`<button class="chip" data-act="rcoWg" data-v="${v}" ${bal<v?'disabled':''}>${v}</button>`).join('')}${bal>=1?`<button class="chip allin" data-act="rcoWg" data-v="${Math.floor(bal)}">All in · ${Math.floor(bal)}</button>`:''}<button class="chip" data-act="rcoWgPick">Cancel</button></div><small class="muted">Your opponent has to accept. Winner takes the tokens.</small>`:`<button class="btn sm ghost" data-act="rcoWgPick">Wager tokens</button>`}</div>`;
}
function rcoRmBar(d,on){
  const rm=d.rm&&NOBET?Object.assign({},d.rm,{amt:0}):d.rm,bal=bank(ME.uid);
  if(!d.guest||d.st==='wait')return '';
  if(d.next)return `<p class="hint" style="text-align:center">Starting the rematch…</p>`;
  if(rm&&!rm.no&&rm.by===ME.uid)return `<div class="rco-wg ask"><p>Rematch${rm.amt?` for <b>${rm.amt} tokens</b>`:''} sent. Waiting for ${esc(on)}…</p><div class="btns"><button class="btn sm ghost" data-act="rcoRmCancel">Cancel</button></div></div>`;
  if(rm&&!rm.no)return `<div class="rco-wg ask them"><p>${esc(on)} wants a rematch${rm.amt?` for <b>${rm.amt} tokens</b>`:''}!</p><div class="btns"><button class="btn sm" data-act="rcoRmYes" ${rm.amt&&bal<rm.amt?'disabled':''}>Accept</button><button class="btn sm ghost" data-act="rcoRmNo">No thanks</button></div>${rm.amt&&bal<rm.amt?'<small class="muted">You don’t have enough tokens.</small>':''}</div>`;
  const last=NOBET?0:rcoWgOn(d);
  return `<div class="rco-rm">${rm&&rm.no&&rm.by===ME.uid?`<small class="muted">${esc(on)} said no to the rematch.</small>`:''}<div class="btns" style="justify-content:center"><button class="btn" data-act="rcoRm" data-v="0">Rematch</button>${last?`<button class="btn ghost" data-act="rcoRm" data-v="${last}" ${bal<last?'disabled':''}>Run it back for ${last}</button>`:''}</div>
    ${NOBET?'':UI.rcoRmPick?`<div class="chips" style="justify-content:center">${RCO_WG.map(v=>`<button class="chip" data-act="rcoRm" data-v="${v}" ${bal<v?'disabled':''}>${v}</button>`).join('')}${bal>=1?`<button class="chip allin" data-act="rcoRm" data-v="${Math.floor(bal)}">All in · ${Math.floor(bal)}</button>`:''}<button class="chip" data-act="rcoRmPick">Cancel</button></div>`:`<button class="btn sm ghost" data-act="rcoRmPick">Rematch with a wager</button>`}</div>`;
}
function rcoShare(){
  const o=UI.rco;if(!o||!o.d||!o.d.code)return;const code=o.d.code;
  const w=!NOBET&&o.d.wg&&o.d.wg.amt?` for ${o.d.wg.amt} tokens`:'';const txt=`Play me in Ring Chaser on Varsity${w}! Open Minigames → Ring Chaser → Join a party and type the code ${code}. ${SITE_URL}`;
  if(navigator.share)navigator.share({text:txt}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>say('Invite copied'),()=>say('Your code is '+code));
  else say('Your code is '+code);
}
function rcoHTML(){
  const o=UI.rco,d=o.d;
  if(!d)return `<section class="card rc-card"><h3>Connecting…</h3><div class="fc-deal"><button class="btn ghost" data-act="rcoLeave">Cancel</button></div></section>`;
  if(d.st==='wait'&&d.rem)return `<section class="card rc-card rco-lobby"><h3>Rematch with ${esc(nm(d.rem))}</h3>${rcoWgOn(d)&&!NOBET?`<p class="rco-wg on"><b>${rcoWgOn(d)} tokens</b> on the line.</p>`:''}<p class="muted" style="text-align:center"><span class="rco-dot"></span> Waiting for ${esc(nm(d.rem))} to join… <b class="rco-wait">0:00</b></p><div class="btns" style="justify-content:center;margin-top:8px"><button class="btn ghost" data-act="rcoLeave">Cancel</button></div></section>`;
  if(d.st==='wait')return d.pub
    ?`<section class="card rc-card rco-lobby"><div class="rco-radar" aria-hidden="true"><i></i><i></i><i></i><em></em><span></span></div><h3>Looking for an opponent<span class="rco-dots" aria-hidden="true"></span></h3>
      <p class="muted" style="text-align:center">You’ll be matched with the next person who taps Find an opponent. Keep this screen open. <b class="rco-wait">0:00</b></p>
      <div class="btns" style="justify-content:center;margin-top:8px"><button class="btn ghost" data-act="rcoLeave">Cancel</button><button class="btn ghost" data-act="rcoAi">Play the AI instead</button></div></section>`
    :`<section class="card rc-card rco-lobby"><h3>Your party</h3>
      <p class="muted" style="text-align:center">Send this code to a friend. They open Ring Chaser, tap Join a party and type it in.</p>
      <div class="rco-code" aria-label="Party code ${esc(d.code)}">${esc(d.code).split('').map(c=>`<span>${c}</span>`).join('')}</div>
      <p class="muted" style="text-align:center"><span class="rco-dot"></span> Waiting for your friend to join… <b class="rco-wait">0:00</b></p>${rcoWgBar(d,'your friend')}
      <div class="btns" style="justify-content:center;margin-top:8px"><button class="btn" data-act="rcoShare">Send invite</button><button class="btn ghost" data-act="rcoLeave">Cancel</button></div></section>`;
  const m=rcoView(d),opp=rcoOpp(d),on=nm(opp),over=d.st!=='live',myTurn=!over&&rcoWho(d,d.t)===ME.uid;
  const a=over&&o.total!=null?o.total:rcSum(m.me),b=over&&o.oppTotal!=null?o.oppTotal:rcSum(m.ai);
  const score=`<div class="rc-vs"><div class="${over&&o.res==='w'?'win':''}"><small>You · pts/game</small><b>${f1(a)}</b></div><span>vs</span><div class="${over&&o.res==='l'?'win':''}"><small>${esc(on)} · pts/game</small><b>${f1(b)}</b></div></div>`;
  const teams=`<div class="rc-two"><section class="card"><div class="qh"><h3>Your lineup</h3><span class="muted">${f1(rcSum(m.me))} pts/game</span></div>${rcSlots(m.me)}${over?'':'<button class="btn sm ghost rc-quit" data-act="rcoLeave">Leave</button>'}</section>
    <section class="card"><div class="qh"><h3>${esc(on)}’s lineup</h3><span class="muted">${f1(rcSum(m.ai))} pts/game</span></div>${rcSlots(m.ai)}</section></div>`;
  if(over){
    const why=d.st==='gone'?(d.left===ME.uid?'You left the match.':esc(on)+' left the match, so the win is yours.'):d.win?(d.win===ME.uid?esc(on)+' stopped playing, so the win is yours.':'You ran out of time, so '+esc(on)+' takes the win.'):o.res==='w'?'Your lineup averages more fantasy points per game.':o.res==='l'?esc(on)+'’s lineup averages more fantasy points per game. Run it back?':'Same total, down to the decimal.';
    return `<section class="card rc-card"><div class="qh"><h3>${o.res==='w'?'You win! ':o.res==='l'?esc(on)+' wins':'It’s a tie'}</h3></div>${score}
    <p class="muted" style="text-align:center">${why}${o.newBest?' New best lineup!':''}${!NOBET&&rcoWgOn(d)&&o.res&&o.res!=='t'?` <b class="${o.res==='w'?'rco-won':'rco-lost'}">${o.res==='w'?'+':'-'}${rcoWgOn(d)} tokens</b>`:''}</p>
    ${rcoRmBar(d,on)}<div class="btns" style="justify-content:center;margin-top:8px"><button class="btn ghost" data-act="rcoFind">Find another opponent</button>${d.code?'<button class="btn ghost" data-act="rcoParty">New party</button>':''}<button class="btn ghost" data-act="rcoDone">Done</button></div></section>`+teams;
  }
  const open=rcOpen(m.me),need=[...new Set(open.map(s=>s.label))].join(', ');
  const L=d.last,lp=L&&L.u===opp&&L.key&&pByKey(L.key);
  const oppNote=lp?`<div class="rc-ai rco-opp"><span class="rc-tag">${rcoFirst(opp)}</span>${av(lp.name,lp.school,30)}<span class="rc-who"><small>${esc(on)} spun ${esc(L.school)} and took</small><b>${esc(lp.name)} <span class="muted">· ${L.slot} · ${f1(rcAvg(lp))}</span></b><small class="rc-st">${esc(rcLine(lp))}</small></span></div>`
    :L&&L.u===opp&&L.skip?`<div class="rc-ai rco-opp"><span class="rc-tag">${rcoFirst(opp)}</span><span class="rc-who"><small>No school had a player for ${esc(on)}’s open spots, so their lineup is done.</small></span></div>`:'';
  let body='';
  if(myTurn){
    const spun=d.spin&&d.spin.t===d.t&&!o.anim;
    if(!spun)body=`<div class="rc-school spin">${slogo(d.spin&&d.spin.t===d.t?d.spin.s:'',44)}<div><small>Spinning…</small><b>Your turn</b></div></div>`;
    else{const list=rcFits(m,m.me,d.spin.s);
      body=`<div class="rc-school">${slogo(d.spin.s,44)}<div><small>Your school</small><b>${esc(d.spin.s)}</b></div><span class="rco-clock" title="Time left to pick">${RCO_CLOCK}s</span></div>
      <p class="muted rc-need">Your turn. Pick one player for: <b>${esc(need)}</b>. Best per game first. If time runs out you get the top player.</p>
      <div class="rc-list">${list.map((p,i)=>{const s=rcSlotFor(m.me,p);return `<button class="rc-p" data-act="rcoPick" data-id="${esc(p.key)}" ${o.busy?'disabled':''}><span class="rc-rk">${i+1}</span>${av(p.name,p.school,36)}<span class="rc-who"><b>${esc(p.name)}</b><small>${pb(p.pos,p.sub,p.est)} ${agg(p,'season').n} games</small><small class="rc-st">${esc(rcLine(p))}</small></span><span class="rc-pts"><b>${f1(rcAvg(p))}</b><small>pts/g · ${s?s.label:''}</small></span></button>`}).join('')}</div>`}
  }else{
    const sp=d.spin&&d.spin.t===d.t?d.spin.s:null;
    body=`<div class="rc-school rco-them">${sp?slogo(sp,44):''}<div><small>${esc(on)}’s turn</small><b>${sp?esc(sp):'Spinning…'}</b></div><span class="rco-dot"></span></div>
      <p class="muted rc-need">${sp?esc(on)+' is picking a player from '+esc(sp)+'.':'Waiting for '+esc(on)+' to spin.'}${open.length?' You still need: <b>'+esc(need)+'</b>.':' Your lineup is full.'}</p>
      ${o.afk?`<div class="rco-afk"><p>${esc(on)} hasn’t moved in a while.</p><div class="btns" style="justify-content:center"><button class="btn sm" data-act="rcoClaimWin">Take the win</button><button class="btn sm ghost" data-act="rcoWaitMore">Keep waiting</button></div></div>`:''}`;
  }
  if(rcoWgAsk(d))body=`<p class="muted rc-need">${NOBET?'Getting the game ready…':'The game starts once the wager is answered.'}</p>`;
  return `<section class="card rc-card"><div class="qh"><h3>Ring Chaser <span class="rco-live">Online</span></h3><span class="muted">${RC_SLOTS.length-open.length} of ${RC_SLOTS.length} filled</span></div>${score}${rcoWgBar(d,on)}${oppNote}${body}</section>`+teams;
}

/* v463 (owner): Hoops Battle (tools/battle/hoops-battle.html) in basketball's Minigames. Find an opponent opens it full screen in an iframe (?find=1 joins the public lobby and pairs two searchers); Play the AI opens its menu */
function hbHTML(){const can=!!ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline',bal=can?bank(ME.uid):0,my=hbRec(ME.uid||'');
  /* v555 (owner): no wager chips here any more. You are matched first, then one of you offers a wager and the other accepts, raises or declines (inside the game, hoops-battle v50). */
  /* v1011 (owner): a court, your record and two buttons instead of paragraphs of rules */
  const rec=can&&(my.g||my.w||my.l)?`<div class="hb-rec"><b>${my.gw||my.w||0}<i>-</i>${Math.max(0,(my.g||0)-(my.gw||0))||my.l||0}</b><small>Online record${my.wn&&!NOBET?` · ${my.wn>0?'+':''}${my.wn} tokens`:''}</small></div>`:'';
  return `<section class="hb-hero">
  <div class="hb-hd"><h3>Hoops Battle</h3>${rec}</div>
  <p class="hb-tx">1-on-1 against a real player. ${NOBET?(can?'':'Log in to save your record.'):can?`Wager tokens once you are matched, or play for free. You have ${Math.round(bal).toLocaleString()}.`:'Log in to wager tokens.'}</p>
<svg class="hb-ct" viewBox="30 60 300 141" aria-hidden="true"><path d="M0 199h360M120 199V92h120v107M180 92m-44 0a44 44 0 0 0 88 0M38 199c0-118 284-118 284 0"/><path d="M164 152h32M180 152v-10"/><circle cx="180" cy="134" r="9"/></svg>
  <div class="hb-bt"><button class="btn" data-act="hbOpen" data-m="find">Find an opponent</button><button class="btn ghost" data-act="hbOpen" data-m="ai">Play the computer</button></div></section>`}
const HB={live:null};
async function hbRecord(mid,w,win){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline')return;
  const my=hbRec(ME.uid);if(my.oid===mid)return;
  w=+w||0;
  /* v618 (owner): every finished online match is counted (free ones too): g = matches, gw = won, ml = the last 40 (id, time, wager) so the dashboard can count each match once and leave the owner's out. w / l / wn stay wagers only. */
  const ml=(Array.isArray(my.ml)?my.ml:[]).concat([{i:mid,t:NOW(),w}]).slice(-40);
  const o={w:(+my.w||0)+(w>0&&win?1:0),l:(+my.l||0)+(w>0&&!win?1:0),wn:(+my.wn||0)+(w>0?(win?w:-w):0),g:(+my.g||0)+1,gw:(+my.gw||0)+(win?1:0),ml,oid:mid,at:NOW()};
  await act(()=>upsert('picks/'+ME.uid,{hb:o}),w>0?(win?`Hoops Battle win · +${w} tokens`:`Hoops Battle loss · -${w} tokens`):'');render(true)}
/* The iPhone app stays upright (Info.plist is portrait only), so Hoops Battle, made for a sideways phone, gets its frame turned a quarter there: you turn the phone, the
   game fills the screen, and inside the frame everything (menus, touches, media queries) sees a normal landscape screen (Varsity Bowl turns itself, fitStage). The website is left alone: there the phone itself turns. */
function gameSide(el,fr){if(!IN_APP)return;const s=fr.style;el.style.paddingBottom='env(safe-area-inset-bottom,0px)';
  const fit=()=>{if(!el.isConnected){removeEventListener('resize',fit);return}
    const w=el.clientWidth,h=el.clientHeight,x=el.querySelector('.fgx-x'),top=x?x.offsetTop+x.offsetHeight+6:0,bot=parseFloat(getComputedStyle(el).paddingBottom)||0,H=h-top-bot;if(H<=w)return;
    s.right=s.bottom='auto';s.left=w/2+'px';s.top=top+H/2+'px';s.width=H+'px';s.height=w+'px';s.transform='translate(-50%,-50%) rotate(90deg)'};
  addEventListener('resize',fit);fit()}
async function hbOpen(m){
  if(document.querySelector('.hbx'))return;
  const bal=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'?Math.max(0,Math.floor(bank(ME.uid))):0;
  const el=document.createElement('div');el.className='fgx hbx';el.setAttribute('role','dialog');el.setAttribute('aria-label','Hoops Battle');
  el.innerHTML=`<iframe title="Hoops Battle" allow="autoplay" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#0b1626" src="tools/battle/hoops-battle.html?embed=1${m==='find'?'&find=1&bal='+(NOBET?'0&nw=1':bal):''}&b=${encodeURIComponent(APP_BUILD)}"></iframe><button class="fgx-x" aria-label="Close game" style="left:12px;right:auto;top:calc(8px + env(safe-area-inset-top,0px));width:36px;height:36px;font-size:16px">✕</button>`;
  document.body.appendChild(el);document.body.classList.add('fg-on');HB.live=null;
  const fr=el.querySelector('iframe');gameSide(el,fr);
  const done=()=>{removeEventListener('message',on);removeEventListener('keydown',fwd);removeEventListener('keyup',fwd);el.remove();document.body.classList.remove('fg-on');if(dirty&&!typing()){dirty=false;try{render(true)}catch(_){}}},
  close=()=>{const lv=HB.live;HB.live=null;if(lv&&lv.w){try{fr.contentWindow.postMessage({hb:'bye'},'*')}catch(_){}hbRecord(lv.mid,lv.w,false);setTimeout(done,250)}else done()},
  on=e=>{const d=e.data;if(!d||!d.hb||e.source!==fr.contentWindow)return;
    if(d.hb==='close')close();
    else if(d.hb==='live')HB.live={mid:d.mid,w:+d.w||0};
    else if(d.hb==='result'){HB.live=null;hbRecord(d.mid,+d.w||0,!!d.win)}
    else if(d.hb==='nobal'){UI.hbW=0;say('Not enough tokens for that wager. Playing for fun.')}};
  const fwd=e=>{if(!document.querySelector('.hbx')||e.target.closest&&e.target.closest('input,textarea'))return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','w','a','d','p','Escape'].includes(e.key)){if(e.key!=='Escape')e.preventDefault();try{fr.contentWindow.postMessage({hb:'key',k:e.key,down:e.type==='keydown'},'*')}catch(_){}}};
  addEventListener('keydown',fwd);addEventListener('keyup',fwd);fr.addEventListener('load',()=>{try{fr.contentWindow.focus()}catch(_){}});setTimeout(()=>{try{fr.contentWindow.focus()}catch(_){}},400);
  addEventListener('message',on);el.querySelector('.fgx-x').addEventListener('click',close)}
/* v617 (owner): Varsity Bowl (tools/gridiron/varsity-bowl.html), a bird's-eye pixel football game in the style of Retro Bowl, in football's Minigames.
   Your cards set the starters (best OVR per spot, plus a bonus for the card's rarity); the game window is an iframe and gets the roster by postMessage. */
const vbRec=()=>{try{return JSON.parse(localStorage.getItem('vs-vb')||'{}')||{}}catch(_){return {}}};
/* owner Dec 18: ratings for the Bowl's new spots. DRAFT: until tools/ovr/special_ovr.py's output ships these come from the player's own OVR.
   olOvr = team O-line overall (60-92, one shared number per team), krOvr / prOvr = returner overalls (60-95). Swap the bodies for the real data. */
const VB_RAR_O={c:62,u:68,r:75,e:82,l:90,m:96};
const retOk=p=>p.pos==='RB'||p.pos==='WR'||(p.pos==='DEF'&&['CB','S','DB'].includes(p.sub));
const olOvr=k=>Math.max(60,Math.min(92,ovrOf(k)||70)),krOvr=k=>Math.max(60,Math.min(95,ovrOf(k)||70)),prOvr=k=>Math.max(60,Math.min(95,ovrOf(k)||70));
/* the Bowl players a card stands for: a player, special or Immortal card = its player, a Duo card = both (owner Dec 24: every card with a player on it counts for the Bowl) */
const vbKeysOf=id=>{const m=/^(?:pc|sc:[a-z]+):(.+)$/.exec(id),a=id.startsWith('ac:')&&achParse(id);return (m?[m[1]]:a?[a.key]:id.startsWith('dc:')?duoKeys(id):[]).map(k=>'pc:'+k)};
function vbRoster(){
  /* v665: the game gets every card you own as {slot, name, OVR (+ rarity bump), games, season stats}; it picks the starters and turns OVR into attributes itself (varsity-bowl.html: Team screen) */
  const u=ME.uid,own=u&&ME.mode!=='guest'?cardsOf(u):{},by={};
  players().forEach(p=>{if(p&&p.key&&!p.ext)by['pc:'+p.key]=p});
  const pool=[];
  /* owner (Dec 9): cards of players from any section play on My Team, not just San Diego */
  /* each player once; cid = the best card you own of him (special or Immortal before a plain one of the same rarity): that is the card the Bowl shows */
  const RK=['c','u','r','e','l','m','x'],best={};for(const id of Object.keys(own)){const vs=typeof own[id]==='string'?[own[id]]:own[id]&&Object.keys(own[id]).filter(r=>own[id][r]);if(!vs||!vs.length)continue;
    const v=Math.max(...vs.map(r=>RK.indexOf(r)))*3+(/^(sc|ac):/.test(id)?2:id.startsWith('pc:')?1:0);for(const k of vbKeysOf(id))if(!best[k]||v>best[k].v)best[k]={v,cid:id}}
  for(const id of Object.keys(best)){const p=by[id]||(id.startsWith('pc:')?pByKey(id.slice(3)):null);if(!p||!['QB','RB','WR','TE','K','DEF'].includes(p.pos))continue;
    const base=ovrOf(p.key)||58,o=Math.min(99,base),sl=p.pos==='DEF'?(['CB','S','DB'].includes(p.sub)?'DB':p.sub==='DL'?'DL':'LB'):p.pos;
    let g=0,st={};try{const a=agg(p,'season');g=a.n||0;for(const k in a.s)if(a.s[k])st[k]=Math.round(a.s[k]*10)/10}catch(_){}
    pool.push({slot:sl,n:p.name||'Player',o,g,s:st,sc:p.school||'',key:id,cid:best[id].cid});
    /* owner Dec 18: returner spots. Every RB, WR and defensive back can return: one KR card and one PR card each (key kr:/pr: + his card) */
    if(retOk(p)){pool.push({slot:'KR',n:p.name||'Player',o:krOvr(p.key),g:0,s:{},sc:p.school||'',key:'kr:'+id});pool.push({slot:'PR',n:p.name||'Player',o:prOvr(p.key),g:0,s:{},sc:p.school||'',key:'pr:'+id})}}
  /* head coaches you own (data loads per section; a coach whose file has not loaded yet joins on the next open) */
  for(const id of Object.keys(own)){if(!own[id]||!id.startsWith('hc:'))continue;const c=hcInfo(id);if(!c.sp)continue;pool.push({slot:'HC',n:c.name,o:VB_RAR_O[c.r]||62,g:0,s:{},sc:c.school,key:id,sp:c.sp,r:c.r})}
  return {real:pool.length>0,pool}}
