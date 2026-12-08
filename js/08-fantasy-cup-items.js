function fcLock(){
  const w=fcCur(),hd=fcHand(ME.uid,w);if(!hd||hd.lk)return;if(!fcOpen(w))return;const left=fcLeft(ME.uid,w),U=fcUnit();
  confirmBox('Lock in your hand?',`Your 5 cards are final for ${fcLabel(w)}, so no more respins this ${U}.${left?` Unused respins do not carry over to your next hand.`:''}`,'Lock in',async()=>{
    const nx={...hd,lk:1,lat:NOW()};fcSet(w,nx);
    if(!await act(()=>upsert('picks/'+ME.uid,{fc:{[w]:nx}}),'Hand locked in'))fcSet(w,hd);render()})
}
async function fcRedraw(i){
  if(_fcBusy||!ME.uid)return;const w=fcCur(),hd=fcHand(ME.uid,w);if(!hd)return;
  if(!fcOpen(w)){say('Respins closed at tip-off');return}
  if(hd.lk){say('Your hand is locked in for the '+(FC_DAILY?'day':'week'));return}
  if(fcLeft(ME.uid,w)<=0){say('You are out of respins '+(FC_DAILY?'today':'this week'));return}
  const old=pByKey(hd.h[i]);if(!old)return;if(fcPts(old,w)||fcStarted(old,w)){say(old.name+'’s game has started, so that card is locked until stats post');return}
  _fcBusy=true;
  try{const seen=new Set([...hd.h,...(hd.d||[])]),nk=fcDraw(fcPool(seen),1)[0];if(!nk){say('No new players to draw right now');return}
    const nh=hd.h.slice();nh[i]=nk;
    const nx={...hd,h:nh,r:(hd.r||0)+1,d:[...(hd.d||[]),hd.h[i]],rd:[...(hd.rd||[]),i]};
    fcSet(w,nx);   /* lock the new card's spot right away, before the save comes back */
    const t0=Date.now();UI.fcAnim={i,w};render();   /* mystery card while the draw happens */
    const ok=await act(()=>upsert('picks/'+ME.uid,{fc:{[w]:nx}}),'New card drawn');
    if(!ok){fcSet(w,hd);UI.fcAnim=null}
    else{await new Promise(r=>setTimeout(r,Math.max(0,1600-(Date.now()-t0))));
      UI.fcAnim={i,w,rev:true};render();setTimeout(()=>{UI.fcAnim=null;render();if(fcLeft(ME.uid,w)<=0)fcAutoLock(w)},1100)}}
  finally{_fcBusy=false;render()}
}
/* v339: tap a 5 Card Draw leaderboard row to see that person's hand for the shown week/day (players, points, redraws used) */
function fcViewSheet(u,w){const hd=fcHand(u,w);if(!hd)return;const c=$('#cfm'),me=u===ME.uid,cw=fcCur();
  const rows=hd.h.map(k=>{const p=pByKey(k);if(!p)return '';const x=fcPts(p,w),dnp=!x&&fcDnp(p,w);
    return `<button type="button" class="fcv-row" data-act="fcPl" data-id="${esc(k)}">${av(p.name,p.school,40)}<span class="who"><b>${esc(p.name)}</b><small class="muted">${p.pos==='DEF'?esc(p.sub||'DEF'):esc(p.pos)} · ${slogo(p.school)}${esc(p.school)}</small></span><span class="pt"><b>${x?f1(pts(x.stat)):dnp?'0.0':'—'}</b><small>${x?'pts':dnp?'did not play':'waiting'}</small></span></button>`}).join('');
  const st=hd.lk?'Locked in':w===cw&&fcOpen(w)?'Still drawing':'Final';
  c.innerHTML=`<div class="gcard tok-sheet fcv" role="dialog" aria-modal="true" aria-labelledby="fcv-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button>
    <div class="fcv-h">${av(nm(u),u,44)}<div><h2 id="fcv-t">${esc(me?'Your hand':nm(u)+'’s hand')}</h2><small class="muted">5 Card Draw · ${esc(fcLabel(w))} · ${st} · ${hd.r||0} ${(hd.r||0)===1?'respin':'respins'} used</small></div></div>
    <div class="fcv-list">${rows}</div>
    <div class="fcv-tot"><span>Hand total</span><b>${f1(fcScore(u,w))}</b></div></div>`;
  c.hidden=false;const x=c.querySelector('.tok-x');if(x)x.focus()}
/* the last redraw is used: the hand locks itself (no confirm box, nothing left to decide) */
async function fcAutoLock(w){const hd=fcHand(ME.uid,w);if(!hd||hd.lk)return;
  const nx={...hd,lk:1,lat:NOW()};fcSet(w,nx);render();
  if(!await act(()=>upsert('picks/'+ME.uid,{fc:{[w]:nx}}),'Out of respins: your hand is locked in')){fcSet(w,hd);render()}}
/* v597 (owner): when the day's hand is closed, say so in big type and when to come back (tomorrow, or the date of the next game day) */
function fcClosedHTML(cw,hasHand,lkd){
  const today=dayOf(cw)===TODAY(),nx=today?fcNextDay():cw;
  const tm=new Date(TODAY()+'T12:00:00Z');tm.setUTCDate(tm.getUTCDate()+1);const tom=tm.toISOString().slice(0,10);
  const when=nx?(dayOf(nx)===tom?'tomorrow ('+fcLabel(nx)+')':fcLabel(nx)):'';
  const at=nx&&fcClose(nx)?new Date(fcClose(nx).replace('T',' ')+':00').toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'7:00 PM';
  return `<div class="fc-closed"><h4>${today?'Today’s hand is closed':'No games today'}</h4>
    <p class="fc-cb">${nx?'Come back <b>'+esc(when)+'</b> before <b>'+esc(at)+'</b> for your hand.':'No more game days on the schedule.'}</p>
    ${hasHand?`<p class="muted fc-cs">${lkd?'Your hand is locked in and ':'Your hand '}counts as it stands.</p>`:''}</div>`}
function fcHTML(){
  const cw=fcCur(),w=UI.fcw&&UI.fcw<=cw?UI.fcw:cw,mine=ME.uid&&ME.mode!=='guest'?fcHand(ME.uid,w):null,can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const left=mine?fcLeft(ME.uid,w):0,bank=mine?fcBank(ME.uid,w):0,lkd=!!(mine&&mine.lk);
  const cards=mine?mine.h.map((k,i)=>{const p=pByKey(k);if(!p)return '';const x=fcPts(p,w),lk=w===cw&&(!!x||fcStarted(p,w));
    const an=UI.fcAnim&&UI.fcAnim.w===w&&UI.fcAnim.i===i?UI.fcAnim:null,dl=UI.fcDeal&&UI.fcDeal.w===w?UI.fcDeal.st[i]:null;
    const mode=dl?{back:'fc-mys fc-back',flip:'fc-flip'}[dl]:an?(an.rev?'fc-flip':'fc-mys'):'',fdel=dl==='flip'?i*.13:0;
    return `<div class="fc-card ${x?'in':''} ${mode}" ${mode?'':`data-act="fcPl" data-id="${esc(k)}" role="button" tabindex="0" aria-label="See ${esc(p.name)}’s profile" style="cursor:pointer"`} ${mode==='fc-flip'?`style="animation-delay:${fdel}s"`:''}>${mode==='fc-flip'?'<div class="fc-cover">?</div>':''}${mode.includes('fc-mys')?'<div class="fc-mq">?</div><i class="fc-sp s1"></i><i class="fc-sp s2"></i><i class="fc-sp s3"></i><i class="fc-sp s4"></i><i class="fc-sp s5"></i><i class="fc-sp s6"></i><span class="fc-dr">Drawing…</span>':''}<div class="fc-top"><span class="fc-pos">${p.pos==='DEF'?esc(p.sub||'DEF'):p.pos}</span>${gtag(p)}</div>${av(p.name,p.school,56)}${T10W(p,`<b class="fc-nm">${esc(p.name)}</b>`)}<small class="fc-sc">${slogo(p.school)}${esc(p.school)}</small>
      <div class="fc-ppg">${(()=>{const a=agg(p,'season');return a.n?`<b>${f1(a.v/a.n)}</b> PPG<small>${a.n} ${a.n===1?'game':'games'}</small>`:'<small>No games yet</small>'})()}</div>
      <div class="fc-pts"><b>${x?f1(pts(x.stat)):fcDnp(p,w)?'0.0':'—'}</b><small>${x?(FC_DAILY?'game pts':'week pts'):fcDnp(p,w)?'did not play':'waiting on game'}</small></div>
      ${w===cw&&can?`<button class="btn sm ${left>0&&!lk&&!lkd&&fcOpen(w)?'':'ghost'}" data-act="fcRedraw" data-i="${i}" ${left>0&&!lk&&!lkd&&fcOpen(w)&&!UI.fcAnim?'':'disabled'}>${lk||!fcOpen(w)?'Locked':'Respin'}</button>`:''}</div>`}).join(''):'';
  const wk=[...new Set([cw,...Object.keys(fcDoc(ME.uid||'')).map(Number)])].filter(n=>n<=cw).sort((a,b)=>b-a).slice(0,FC_DAILY?7:99),wkOf=(()=>{const g=fcGamesOf(w)[0];return g?g.w:CURW()})();
  const byW=false,byS=UI.fcb==='season';
  const all=byW?fcRank(wkOf).map(x=>({u:x.u,t:x.t,s:fcSeason(x.u)})):Object.keys(S.picks).filter(u=>fcHand(u,w)).map(u=>({u,t:fcScore(u,w),s:fcSeason(u)}));
  const rows=all.sort((a,b)=>(byS?b.s-a.s:b.t-a.t)||(b.t-a.t)).map((x,i)=>Object.assign(x,{r:i+1}));
  const top=rows.slice(0,25),me=rows.find(x=>x.u===ME.uid);
  const lrow=x=>`<li class="fc-tap ${x.u===ME.uid?'me':''}" data-act="fcView" data-u="${esc(x.u)}" data-w="${w}" role="button" tabindex="0" aria-label="See ${esc(x.u===ME.uid?'your':nm(x.u)+'’s')} hand"><span class="rk">${x.r}</span>${av(nm(x.u),x.u,34)}<span class="who"><b>${esc(x.u===ME.uid?'You':nm(x.u))}</b><small class="muted">${esc((fcHand(x.u,w)||{h:[]}).h.map(k=>{const p=pByKey(k);return p?p.name.split(' ').slice(-1)[0]:''}).join(', '))}</small></span><span class="pt"><b>${f1(byS?x.s:x.t)}</b><small>${byS?'season':byW?fcWk(wkOf):FC_DAILY?'day':'week'}</small></span><span class="chev" aria-hidden="true">›</span></li>`;
  return `<section class="card fc-hero ${eqOf(ME.uid,'cback')?'cb '+eqOf(ME.uid,'cback')+cbCls(eqOf(ME.uid,'cback')):''}" style="${eqOf(ME.uid,'cback')?cosStyle(eqOf(ME.uid,'cback')):''}"><div class="qh"><h3>5 Card Draw</h3><span class="pill live">${FC_DAILY&&dayOf(cw)!==TODAY()?'Next · ':''}${fcLabel(cw)}</span></div>
    <p class="muted">${FC_DAILY?'5 players from today’s games. A new hand every game day.':'5 random players a week.'} ${FC_REDRAWS} respins.</p>
    ${wk.length>1?`<div class="chips" role="group" aria-label="${FC_DAILY?'Day':'Week'}">${wk.map(n=>`<button class="chip" data-act="fcWeek" data-v="${n}" aria-pressed="${n===w}">${fcLabel(n)}</button>`).join('')}</div>`:''}
    ${mine?`<div class="fc-bar"><div><small>Hand total</small><b>${f1(fcScore(ME.uid,w))}</b></div><div><small>Respins left</small><b>${w===cw?left:'-'}</b>${w===cw&&!lkd&&invLeft(ME.uid,'p_redraw')>0?`<button class="btn sm ghost fc-x" data-act="perkRedraw">+1 respin (${invLeft(ME.uid,'p_redraw')})</button>`:''}</div><div><small>Season</small><b>${f1(fcSeason(ME.uid))}</b></div></div><div class="fc-hand${lkd||w!==cw?' done':''}">${cards}</div>${w===cw&&can?(FC_DAILY&&!fcOpen(w)?fcClosedHTML(cw,true,lkd):!lkd&&!fcOpen(w)?`<p class="hint" style="margin-top:12px"><b>Hand closed at tip-off.</b> This hand counts as it stands.</p>`:lkd?`<p class="hint" style="margin-top:12px"><b>Hand locked in.</b> Good luck this ${fcUnit()}.</p>`:`<div class="btns" style="margin-top:12px;justify-content:center"><button class="btn" data-act="fcLock" ${UI.fcAnim?'disabled':''}>Lock in hand</button></div>`):''}`
      :w!==cw?`<p class="hint">You had no hand that ${fcUnit()}.</p><button class="btn sm" data-act="fcWeek" data-v="${cw}">Back to ${fcLabel(cw)}</button>`
      :can&&!S.loaded.picks?`<div class="fc-deal"><p class="muted">Loading your hand…</p></div>`
      :can&&!fcOpen(cw)?fcClosedHTML(cw,false,false)
      :can?`<div class="fc-deal"><p>Your ${fcLabel(cw)} hand is waiting.</p>${FC_DAILY?`<p class="muted">Deal by ${esc(new Date(fcClose(cw).replace('T',' ')+':00').toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}))}.</p>`:''}<button class="btn" data-act="fcDeal">Deal me in</button></div>`
      :`<p class="hint">${ME.mode==='guest'?'Log in to get a hand.':'You have view-only access.'}</p>`}</section>
    ${(()=>{if(FC_DAILY||!ME.uid)return '';const ps=Object.keys(fcDoc(ME.uid)).map(Number).filter(n=>n<cw).sort((a,b)=>b-a);if(!ps.length)return '';
      const row=n=>{const hd=fcHand(ME.uid,n),wt=(hd.h||[]).filter(k=>{const p=pByKey(k);return p&&!fcPts(p,n)&&!fcDnp(p,n)}).length,done=fcWeekDone(n);
        const st=done?'Final':wt?'Waiting on '+wt+' '+(wt===1?'stat line':'stat lines'):'Waiting on other hands';
        return `<li class="fc-tap ${n===w?'me':''}" data-act="fcWeek" data-v="${n}" role="button" tabindex="0" aria-label="See your ${fcLabel(n)} hand"><span class="rk">${n}</span><span class="who"><b>${fcLabel(n)}</b><small class="muted">${esc((hd.h||[]).map(k=>{const p=pByKey(k);return p?p.name.split(' ').slice(-1)[0]:''}).join(', '))}</small></span><span class="pt"><b>${f1(fcScore(ME.uid,n))}</b><small>${st}</small></span></li>`};
      return `<section class="card"><div class="qh"><h3>Your previous hands</h3></div><p class="muted">Tap a week to see that hand. Prizes for a week pay out once every stat is in; the new week stays playable meanwhile.</p><ol class="fc-board">${ps.map(row).join('')}</ol></section>`})()}
    <section class="card"><div class="qh"><h3>Leaderboard</h3><div class="chips"><button class="chip" data-act="fcBoard" data-v="week" aria-pressed="${!byS&&!byW}">${fcLabel(w)}</button><button class="chip" data-act="fcBoard" data-v="season" aria-pressed="${byS}">Season</button></div></div>
    ${fcWaitNote(FC_DAILY?w:wkOf)}<p class="fg-prize">${FC_DAILY?'Daily':'Weekly'} prizes: <b>1st</b> ${esc(PACKS.player.n)} · <b>2nd–3rd</b> ${esc(PACKS.rookie.n)} · <b>Top ${FC_DAILY?25:50}%</b> +${LB_TOK} tokens${ME.uid&&fcPrizes(ME.uid).length?` <a href="#shop"><b>You have a prize waiting →</b></a>`:''}</p>
    ${top.length?`<ol class="fc-board">${top.map(lrow).join('')}${me&&me.r>25?'<li class="fc-gap">…</li>'+lrow(me):''}</ol>`:'<p class="hint">No hands yet. Be the first to get dealt in.</p>'}</section>`;
}
/* ---------- Pick 'em league: friends pick the winner of EVERY game each week; best accuracy wins ----------
   The league is a friend-group doc (fgroups) with kind:'pk' (same join/leave rules on the server).
   Your picks live in your own picks doc (picks/<uid>.pkl = {gameId: 'h'|'a'}) and count in every Pick 'em league you are in.
   A game you didn't pick counts as a miss once it is final, so you have to pick them all. Ties don't count. */
const myPKL=()=>Object.values(S.fgroups).filter(g=>g&&g.kind==='pk'&&g.members&&g.members[ME.uid]).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
const pklOf=u=>((S.picks[u]||{}).pkl)||{};
const pklWeekOf=at=>{if(!at)return 1;const d=new Date(at),w=Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-W1)/864e5/7)+1;return Math.max(1,w)};
function pklRec(u,games){let c=0,n=0,m=0;const P=pklOf(u);for(const g of games){if(!gDone(g)||g.hs===g.as)continue;n++;const p=P[gid(g)];if(!p){m++;continue}if((p==='h')===(g.hs>g.as))c++}return{c,n,m,pct:n?c/n:0}}
/* playoff seed of a team (from the brackets), for playoff games */
let _poSeed=null;const poSeed=n=>{if(!_poSeed){_poSeed={};PO_DEFS.forEach(d=>d.rounds.forEach(r=>r.games.forEach(([p,q])=>[p,q].forEach(z=>{if(z&&z.n&&!z.from&&z.s)_poSeed[z.n]=z.s}))))}return _poSeed[n]||null};
function pklHTML(inL){
  const can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const forms=`<div class="two"><form class="card lg-form" id="pkl-create"><h3>Start a Pick ’em league</h3><p class="muted">Name it, then send the code to your friends.</p>
      ${secSel('pkl-sec',secOfProfile(myProfile()))}
      <div class="lg-row"><input id="pkl-name" maxlength="32" placeholder="League name, like Lunch Table Picks" autocomplete="off" aria-label="League name"><button class="btn" type="submit">Create</button></div></form>
    <form class="card lg-form" id="pkl-join"><h3>Join a Pick ’em league</h3><p class="muted">Enter the code a friend sent you.</p>
      <div class="lg-row"><input id="pkl-code" maxlength="12" placeholder="Invite code" autocomplete="off" aria-label="Invite code"><button class="btn" type="submit">Join</button></div></form></div>`;
  const how=`<p class="muted">Pick every game, one week at a time. Best percentage wins.</p>`;
  const L=myPKL(),g=L.find(x=>x.id===UI.pkli)||L[0];
  if(!g)return `<section class="card"><h3>Pick ’em league</h3>${how}</section>${can?forms:'<p class="hint">Log in to start or join a Pick ’em league.</p>'}`;
  /* v278: week by week. The league starts with the first week that still had games to play when it was made; the open week is the first one
     with a game not yet final. Finished weeks show your result; the open week is where you pick. */
  const all=(GAMES&&GAMES.games)||[],cw=CURW(),cday=g.createdAt?new Date(g.createdAt).toISOString().slice(0,10):'0000';
  const wks=[...new Set(all.map(x=>x.w))].sort((a,b)=>a-b),sw0=pklWeekOf(g.createdAt);
  const sw=wks.find(x=>x>=Math.min(sw0,cw)&&all.some(y=>y.w===x&&y.d>=cday))||wks.find(x=>x>=sw0)||cw;
  const openW=wks.find(x=>x>=sw&&all.some(y=>y.w===x&&!gDone(y)))||wks[wks.length-1]||cw;UI.pklOpenW=openW;
  const w=Math.min(openW,Math.max(sw,+UI.pklw||openW));
  const wk=all.filter(x=>x.w===w).sort((a,b)=>(a.d+(a.t||KICK))<(b.d+(b.t||KICK))?-1:1);
  const span=all.filter(x=>x.w>=sw&&x.w<=openW&&x.d>=cday);
  const mine=pklOf(ME.uid),stage=UI.pkls||{};
  const pickOf=x=>stage[gid(x)]||mine[gid(x)];
  const open=wk.filter(x=>!started(x)&&!gDone(x)),picked=wk.filter(x=>pickOf(x)).length,openLeft=open.filter(x=>!pickOf(x)).length,dirty=Object.keys(stage).length;
  /* v994 (owner: "not up to theme"): a scoreboard. The loud thing is your rank; standings, the week switcher and the games stay quiet. */
  const rows=Object.keys(g.members).map(u=>({u,s:pklRec(u,span),wkr:pklRec(u,wk)})).sort((a,b)=>b.s.pct-a.s.pct||b.s.c-a.s.c);
  const sfx=n=>ordinal(n).slice(String(n).length);
  const pc=x=>x.n?Math.round(x.pct*1000)/10+'%':'–',nP=rows.length,myI=rows.findIndex(r=>r.u===ME.uid),my=rows[myI];
  let last='';const lw=wks.filter(x=>x>=sw&&x<openW).pop();
  if(lw&&my){const lg=all.filter(x=>x.w===lw&&x.d>=cday),rs=rows.map(r=>({u:r.u,r:pklRec(r.u,lg)})).sort((a,b)=>b.r.pct-a.r.pct||b.r.c-a.r.c),me=rs.find(x=>x.u===ME.uid);
    if(me&&me.r.n)last=`<p class="pkl-last"><b>Week ${lw}</b> ${me.r.c}-${me.r.n-me.r.c}, ${rs.indexOf(me)+1}${sfx(rs.indexOf(me)+1)} of ${rs.length}${me.r.m?` <span class="muted">· ${me.r.m} missed</span>`:''}</p>`}
  const sel=L.length>1?`<div class="chips" role="group" aria-label="Your Pick ’em leagues">${L.map(x=>`<button class="chip" data-act="pklSel" data-v="${esc(x.id)}" aria-pressed="${x.id===g.id}">${esc(x.name)}</button>`).join('')}<button class="chip" data-act="pklNew">+ New</button></div>`:'';
  const head=`<section class="card pkl-hero"><div class="pkl-top"><h3>${esc(g.name)}</h3><span class="muted">${nP} ${nP===1?'player':'players'} · since week ${sw}</span></div>
    ${my?`<div class="pkl-sb"><div class="pkl-rk"><small>Your rank</small><b>${myI+1}<i>${sfx(myI+1)}</i></b><span>of ${nP}</span></div><div><small>Accuracy</small><b>${pc(my.s)}</b><span>${my.s.c} of ${my.s.n} right</span></div><div><small>Week ${w}</small><b>${my.wkr.n?my.wkr.c+'-'+(my.wkr.n-my.wkr.c):'–'}</b><span>${my.wkr.n?'so far':'no finals yet'}</span></div></div>`:''}
    ${last}<p class="muted pkl-how">Pick every game, one week at a time. Best percentage wins.</p>
    <div class="pkl-inv"><span>Code <code id="pkl-code-${esc(g.id)}">${esc(g.code)}</code></span><button class="btn sm ghost" data-act="copy" data-code="${esc(g.code)}">Copy</button><button class="btn sm ghost" data-act="pklInv" data-gid="${esc(g.id)}">Text invite</button></div></section>`;
  const stand=`<section class="card"><div class="qh"><h3>Standings</h3><span class="muted">Accuracy</span></div><ol class="pkl-st">
    ${rows.map((r,i)=>`<li class="${r.u===ME.uid?'me':''}${i===0&&r.s.n?' top':''}"><span class="rk">${i+1}</span>${av(nm(r.u),r.u,30)}<span class="pkl-n"><b>${esc(nm(r.u))}${r.u===ME.uid?' (you)':''}</b><small>${r.s.c} of ${r.s.n} right${r.s.m?` · ${r.s.m} missed`:''}</small></span><b class="pkl-pc">${pc(r.s)}</b></li>`).join('')}</ol></section>`;
  const span0=wks.filter(x=>x>=sw&&x<=openW),wi=span0.indexOf(w),prev=span0[wi-1],next=span0[wi+1];
  const nav=`<div class="pkl-wk"><button class="pkl-arr" data-act="pklWk" data-w="${prev}" ${prev==null?'disabled':''} aria-label="Previous week">‹</button><h3>Week ${w}${w===openW?' picks':''}</h3><button class="pkl-arr" data-act="pklWk" data-w="${next}" ${next==null?'disabled':''} aria-label="Next week">›</button></div>`;
  const card=x=>{const id=gid(x),p=pickOf(x),lock=started(x)||gDone(x),done=gDone(x),win=done?(x.hs>x.as?'h':x.hs<x.as?'a':''):'';
    const ph=oddsFor(x).ph,row=(sd,team)=>{const on=p===sd,res=done?(win===sd?'won':'lost'):'',mark=on?(done&&win?(win===sd?'ok':'no'):'on'):'';
      return `<button class="pkl-t ${mark} ${res}" data-act="pklPick" data-g="${esc(id)}" data-s="${sd}" ${lock||!can?'disabled':''} aria-pressed="${on}">${slogo(team,26)||'<span class="pkl-nol"></span>'}<b>${x.k==='P'&&poSeed(team)?`<small class="gm-seed">${poSeed(team)}</small>`:''}${esc(team)}</b>${done?`<span class="pkl-sc">${sd==='h'?x.hs:x.as}</span>`:`<span class="pkl-pct">${Math.round((sd==='h'?ph:1-ph)*100)}%</span>`}</button>`};
    const tag=done?`<span class="pkl-tag ${!p?'miss':win===p?'ok':win?'no':''}">${!p?'Missed':win===p?'Right':win?'Wrong':'Tie'}</span>`:!p&&!lock?'<span class="pkl-tag need">Pick</span>':lock?'<span class="pkl-tag">Locked</span>':'';
    return `<article class="pkl-g"><div class="pkl-gh"><span>${esc(fmtDate(x.d))}</span>${tag}</div>${row('a',x.a)}${row('h',x.h)}</article>`};
  const bar=w===openW&&can&&wk.length?`<div class="pkl-save"><div><b>${picked} of ${wk.length} picked</b><small class="muted">${openLeft?openLeft+' open '+(openLeft===1?'game needs a pick':'games need a pick'):dirty?'Lock them in before kickoff':'All open games are picked'}</small></div>
    <div class="btns">${openLeft?'<button class="btn sm ghost" data-act="pklFav">Pick favorites</button>':''}${dirty?`<button class="btn sm" data-act="pklSave">Lock in ${dirty} ${dirty===1?'pick':'picks'}</button>`:picked?'<span class="pkl-ok">Saved</span>':''}</div></div>`:'';
  return (L.length>1&&!inL?sel:'')+head+`<section class="card pkl-week">${nav}${bar}${wk.length?`<div class="pkl-games">${wk.map(card).join('')}</div>`:'<p class="empty">No games this week.</p>'}</section>`+stand
    +(UI.pklNew||L.length<2?`<details class="card pkl-more" ${UI.pklNew?'open':''}><summary><b>Start or join another Pick ’em league</b></summary>${forms}</details>`:'');
}
/* ---------- The Locker: packs, items, boosts (v240) ----------
   Everything lives in your own picks doc: picks/<uid>.inv = {
     it:{itemId:count}    items you own (cosmetics count 1; consumables stack)
     use:{perkId:count}   consumables used (revive, freeze; extra tries/redraws are also recorded where they apply)
     eq:{ball,frame,...}  what you have equipped
     sp: tokens spent on packs, dup: tokens paid back for duplicate cosmetics
     fr:{st:when, d7:n}   free packs opened (the starter pack, and one for every 7 days of daily challenge)
     n: packs opened }
   Token boosts sit on the pick itself (bets/props[id].bx = 'b' +25% winnings, 'i' insured: stake back if wrong), so a boost is used
   exactly when a pick carries it. Pack odds are shown before you open or buy (Apple requires this for random items). */
const RAR={c:{n:'Common',c:'#9FB0CC',dup:10},u:{n:'Uncommon',c:'#3DDC84',dup:15},r:{n:'Rare',c:'#4C8DFF',dup:25},e:{n:'Epic',c:'#B48CFF',dup:60},l:{n:'Legendary',c:'#FFC23D',dup:150},m:{n:'Mythical',c:'#FF4F6D',dup:400},x:{n:'Immortal',c:'#7CF3FF',dup:600}};
const RAR_ORD=['c','u','r','e','l','m'];
const ITEMS=[
  /* ball skins for Field Goal / Hoops */
  {id:'b_chrome',k:'ball',r:'r',n:'Chrome ball',d:'Mirror finish.'},{id:'b_neon',k:'ball',r:'r',n:'Neon ball',d:'Glowing seams.'},
  {id:'b_lava',k:'ball',r:'e',n:'Lava ball',d:'Molten cracks.'},{id:'b_ice',k:'ball',r:'c',n:'Ice ball',d:'Frosted glass.'},
  {id:'b_camo',k:'ball',r:'u',n:'Camo ball',d:'Earth tones.'},{id:'b_throw',k:'ball',r:'c',n:'Throwback ball',d:'Old-school white.'},
  {id:'b_rainbow',k:'ball',r:'m',n:'Rainbow ball',d:'Colors shift as it spins.'},
  /* profile frames: a ring around your avatar everywhere */
  {id:'f_neon',k:'frame',r:'r',n:'Neon frame',d:'Glow ring.'},{id:'f_letter',k:'frame',r:'u',n:'Varsity letter frame',d:'Two-tone ring.'},
  {id:'f_fire',k:'frame',r:'e',n:'On fire frame',d:'Orange flame ring.'},{id:'f_check',k:'frame',r:'c',n:'Checkered frame',d:'Race flag ring.'},
  {id:'f_plat',k:'frame',r:'e',n:'Platinum frame',d:'Shiny silver ring.'},{id:'f_gold',k:'frame',r:'m',n:'Gold frame',d:'Solid gold ring.'},
  /* profile banners: behind your name on your profile and on every leaderboard */
  {id:'bn_field',k:'banner',r:'c',n:'Gridiron banner',d:'Turf and yard lines.'},{id:'bn_hard',k:'banner',r:'u',n:'Hardwood banner',d:'Gym floor.'},
  {id:'bn_pin',k:'banner',r:'u',n:'Pinstripe banner',d:'Classic stripes.'},{id:'bn_camo',k:'banner',r:'c',n:'Camo banner',d:'Earth tones.'},
  {id:'bn_sunset',k:'banner',r:'r',n:'Sunset banner',d:'Golden hour.'},{id:'bn_lights',k:'banner',r:'r',n:'Stadium lights banner',d:'Friday night glow.'},
  {id:'bn_ice',k:'banner',r:'r',n:'Ice banner',d:'Frosted blue.'},{id:'bn_flame',k:'banner',r:'e',n:'Flames banner',d:'Hot streak.'},
  {id:'bn_galaxy',k:'banner',r:'e',n:'Galaxy banner',d:'Stars and nebula.'},{id:'bn_neon',k:'banner',r:'e',n:'Neon banner',d:'Glowing lines.'},
  {id:'bn_gold',k:'banner',r:'m',n:'Gold rush banner',d:'Brushed gold.'},{id:'bn_champ',k:'banner',r:'m',n:'Champions banner',d:'Confetti and trophies.'},
  /* name colours: your name in chat, leaderboards and matchups */
  {id:'nc_sky',k:'name',r:'c',n:'Sky name',d:'Light blue name.'},{id:'nc_lime',k:'name',r:'c',n:'Lime name',d:'Bright green name.'},
  {id:'nc_orange',k:'name',r:'c',n:'Orange name',d:'Bright orange name.'},{id:'nc_pink',k:'name',r:'r',n:'Pink name',d:'Hot pink name.'},
  {id:'nc_ice',k:'name',r:'e',n:'Ice name',d:'Frosted blue fade.'},{id:'nc_fire',k:'name',r:'l',n:'Fire name',d:'Red to gold fade.'},
  {id:'nc_neon',k:'name',r:'m',n:'Neon name',d:'Glowing name.'},{id:'nc_gold',k:'name',r:'m',n:'Gold name',d:'Shimmering gold.'},
  {id:'nc_rainbow',k:'name',r:'l',n:'Rainbow name',d:'Every colour, moving.'},
  /* 5 Card Draw card backs */
  {id:'cb_navy',k:'cback',r:'c',n:'Navy card back',d:'Deep navy with silver.'},{id:'cb_red',k:'cback',r:'u',n:'Crimson card back',d:'Red with white.'},
  {id:'cb_green',k:'cback',r:'u',n:'Forest card back',d:'Green with gold.'},{id:'cb_steel',k:'cback',r:'r',n:'Steel card back',d:'Brushed metal.'},
  {id:'cb_teal',k:'cback',r:'r',n:'Teal card back',d:'Ocean teal.'},{id:'cb_sunset',k:'cback',r:'e',n:'Sunset card back',d:'Orange to purple.'},
  {id:'cb_carbon',k:'cback',r:'e',n:'Carbon card back',d:'Carbon fibre weave.'},{id:'cb_gold',k:'cback',r:'l',n:'Gold foil card back',d:'Shining gold foil.'},
  {id:'cb_holo',k:'cback',r:'l',n:'Holo card back',d:'Rainbow hologram.'},
  /* league chat bubbles */
  {id:'bu_mint',k:'bubble',r:'c',n:'Mint bubble',d:'Soft green.'},{id:'bu_sky',k:'bubble',r:'c',n:'Sky bubble',d:'Soft blue.'},
  {id:'bu_slate',k:'bubble',r:'u',n:'Slate bubble',d:'Dark grey.'},{id:'bu_sunset',k:'bubble',r:'e',n:'Sunset bubble',d:'Orange fade.'},
  {id:'bu_grape',k:'bubble',r:'e',n:'Grape bubble',d:'Purple fade.'},{id:'bu_neon',k:'bubble',r:'m',n:'Neon bubble',d:'Glowing outline.'},
  {id:'bu_fire',k:'bubble',r:'l',n:'Fire bubble',d:'Red to orange.'},{id:'bu_gold',k:'bubble',r:'m',n:'Gold bubble',d:'Gold with shine.'},{id:'bu_rainbow',k:'bubble',r:'l',n:'Rainbow bubble',d:'Every colour, moving.'},
  /* minigame perks (used up when used) */
  {id:'p_revive',k:'perk',r:'c',n:'Extra revive',d:'A second revive in one Field Goal / Hoops run.'},
  {id:'p_try',k:'perk',r:'r',n:'Extra daily try',d:'One more daily challenge try today.'},
  {id:'p_redraw',k:'perk',r:'u',n:'Extra respin',d:'One more 5 Card Draw respin this week.'},
  {id:'p_freeze',k:'perk',r:'r',n:'Streak freeze',d:'Miss one day without losing your daily streak.'},
  /* token boosts (put one on a pick before the game starts) */
  {id:'t_boost',k:'tboost',r:'r',n:'+25% boost',d:'A winning pick pays 25% more.'},
  {id:'t_insure',k:'tboost',r:'e',n:'Insurance',d:'A losing pick gives your tokens back.'}];
/* v244: generated colourways. Every team palette comes in many banner patterns, frames, name colours, card backs and chat bubbles,
   plus titles and badges. Items with ex:1 are never in packs: they unlock from collection milestones and team sets (see cosEarned). */
const PALS=[
  ['scarlet','Scarlet & Gray','#C8102E','#A7A8AA','#3a0a12'],['navygold','Navy & Gold','#14244A','#E3B23C','#070d1c'],['royal','Royal & White','#1D3FA8','#F2F4F8','#081436'],
  ['maroon','Maroon & Gold','#6B1A2B','#D8A630','#24070e'],['forest','Forest & Gold','#0F5A34','#E0B04A','#03180d'],['blackorange','Black & Orange','#151515','#F26B1D','#000000'],
  ['purple','Purple & Gold','#4B1F87','#F2C14E','#160830'],['teal','Teal & Black','#0E8C8C','#101418','#021c1c'],['kelly','Kelly & White','#178A3C','#F4F4F2','#05250f'],
  ['cardinal','Cardinal & White','#9D2235','#F7F2EA','#2c060c'],['columbia','Columbia & Navy','#7BAFD4','#13294B','#081428'],['burgundy','Burgundy & Silver','#7A1F3D','#C0C5CE','#250812'],
  ['crimson','Crimson & Cream','#9E1B32','#F1E6C8','#2a0510'],['orangenavy','Orange & Navy','#F47A20','#0C2340','#05101e'],['greenyellow','Green & Yellow','#1E5631','#FFD100','#07180d'],
  ['blacksilver','Black & Silver','#1A1A1D','#C9CFD6','#050506'],['redblack','Red & Black','#D2202F','#111111','#1c0306'],['powder','Powder & Gold','#9CC8E8','#D9A93A','#14263a'],
  ['pinkblack','Pink & Black','#FF4F9A','#141414','#250514'],['mintnavy','Mint & Navy','#5FE0B7','#13294B','#06161c'],['lavender','Lavender & Silver','#B49CFF','#D7DCE3','#1c1236'],
  ['copper','Copper & Black','#C46A2E','#141210','#1e0d04'],['sky','Sky & Sand','#5FB4FF','#E9D6A8','#0b2238'],['volt','Volt & Black','#C8F526','#111111','#141a02']];
const BN_PATS=[
  ['fade','Fade','c',(a,b,d)=>`linear-gradient(135deg,${a},${d})`],
  ['split','Two-tone','c',(a,b,d)=>`linear-gradient(115deg,${a} 0 55%,${b} 55% 100%)`],
  ['pin','Pinstripe','u',(a,b,d)=>`repeating-linear-gradient(90deg,${a} 0 11px,${b} 11px 12px)`],
  ['stripe','Stripes','u',(a,b,d)=>`repeating-linear-gradient(135deg,${a} 0 14px,${b} 14px 22px)`],
  ['chev','Chevron','r',(a,b,d)=>`linear-gradient(135deg,${b} 25%,transparent 25%) -14px 0/28px 28px,linear-gradient(225deg,${b} 25%,transparent 25%) -14px 0/28px 28px,linear-gradient(315deg,${b} 25%,transparent 25%) 0 0/28px 28px,linear-gradient(45deg,${b} 25%,${a} 25%) 0 0/28px 28px`],
  ['dots','Halftone','r',(a,b,d)=>`radial-gradient(${b} 2px,transparent 2.5px) 0 0/12px 12px,linear-gradient(135deg,${a},${d})`],
  ['check','Checker','e',(a,b,d)=>`repeating-conic-gradient(${a} 0 25%,${b} 0 50%) 0 0/24px 24px`],
  ['field','Home field','e',(a,b,d)=>`repeating-linear-gradient(90deg,transparent 0 22px,${b} 22px 24px),linear-gradient(180deg,${a},${d})`],
  ['carbon','Carbon stripe','l',(a,b,d)=>`linear-gradient(90deg,transparent 0 46%,${a} 46% 54%,transparent 54%),repeating-linear-gradient(45deg,#1d2025 0 4px,#2b2f36 4px 8px)`],
  ['glow','Spotlight','l',(a,b,d)=>`radial-gradient(ellipse at 50% -20%,${b} 0,transparent 55%),radial-gradient(ellipse at 10% 120%,${a} 0,transparent 50%),linear-gradient(180deg,${d},${a})`]];
const FR_STY=[['q','Quarters','u',(a,b)=>`conic-gradient(${a} 0 25%,${b} 0 50%,${a} 0 75%,${b} 0)`],['spin','Swirl','r',(a,b)=>`conic-gradient(${a},${b},${a})`],['rim','Trim','e',(a,b)=>`conic-gradient(${b} 0 8%,${a} 0 42%,${b} 0 58%,${a} 0 92%,${b} 0)`]];
const TITLES=[['GOAT','m'],['Dynasty','m'],['Legend','m'],['Untouchable','m']];
const BADGE_IC={
  star:['Star','M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],bolt:['Bolt','M13 2L4 14h7l-1 8 9-12h-7z'],crown:['Crown','M3 18h18l-2-10-5 4-2-6-2 6-5-4z'],
  flame:['Flame','M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 0-9z'],shield:['Shield','M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],trophy:['Trophy','M7 4h10v4a5 5 0 0 1-10 0zM5 5H3v2a4 4 0 0 0 4 4M19 5h2v2a4 4 0 0 1-4 4M10 14h4v3h3v3H7v-3h3z'],
  football:['Football','M5 19C3 13 7 5 19 5c2 6-2 14-14 14zM9 15l6-6M10 11l1 1M12 9l1 1M11 13l1 1'],hoop:['Hoop','M4 6h16v3H4zM6 9l2 10M18 9l-2 10M8 13h8M7 16h10'],target:['Target','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2'],
  medal:['Medal','M8 2l4 6 4-6M12 22a6 6 0 1 0 0-12a6 6 0 1 0 0 12'],diamond:['Diamond','M6 3h12l4 6-10 12L2 9z'],wing:['Wings','M2 8c4 0 7 2 10 6 3-4 6-6 10-6-2 6-6 9-10 9S4 14 2 8z'],
  whistle:['Whistle','M3 10h11a5 5 0 1 1-5 5H3zM14 10l6-4'],clock:['Clock','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 3'],mountain:['Peak','M2 20l7-12 4 6 3-4 6 10z'],
  anchor:['Anchor','M12 5a2 2 0 1 0 0-4a2 2 0 1 0 0 4M12 5v16M5 13a7 7 0 0 0 14 0M8 9h8'],skull:['Skull','M12 2a8 8 0 0 0-8 8c0 3 2 5 3 6v4h10v-4c1-1 3-3 3-6a8 8 0 0 0-8-8zM9 11h.01M15 11h.01'],
  paw:['Paw','M12 13c-3 0-5 3-5 5s2 3 5 3 5-1 5-3-2-5-5-5zM6 10a2 2 0 1 0 0-4a2 2 0 1 0 0 4M18 10a2 2 0 1 0 0-4a2 2 0 1 0 0 4M9 6a2 2 0 1 0 0-4a2 2 0 1 0 0 4M15 6a2 2 0 1 0 0-4a2 2 0 1 0 0 4'],
  rocket:['Rocket','M12 2c4 3 5 8 4 12h-8C7 10 8 5 12 2zM8 14l-3 4h4M16 14l3 4h-4M10 18l2 4 2-4']};
