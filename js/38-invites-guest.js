/* v311: logged-out visitors only see the login screen (and the privacy policy) */
function guestGate(){if(!window.AUTH_READY&&NEEDS_SERVER)return;if(ME.mode==='live'){try{setupCheck()}catch(_){}return}if(ME.mode!=='guest')return;if(location.hash==='#privacy')closeGate();else if($('#gate').hidden)openAuth()}
window.addEventListener('hashchange',route);
/* phones: swipe a player card (or notifications) down to close it. Works when the sheet is scrolled to the top. */
(()=>{let y0=0,x0=0,dy=0,t0=0,dp=null,drag=false;
  document.addEventListener('touchstart',e=>{const d=e.target.closest('.dr .dp');if(!d||d.closest('#drawer')||innerWidth>=760||e.touches.length>1)return;
    if(d.scrollTop>0&&!e.target.closest('.dh'))return;dp=d;y0=e.touches[0].clientY;x0=e.touches[0].clientX;dy=0;t0=Date.now();drag=false},{passive:true});
  document.addEventListener('touchmove',e=>{if(!dp)return;const y=e.touches[0].clientY-y0,x=e.touches[0].clientX-x0;
    if(!drag){if(Math.abs(y)<8)return;if(y<0||Math.abs(x)>Math.abs(y)||(dp.scrollTop>0&&!e.target.closest('.dh'))){dp=null;return}drag=true;dp.style.transition='none'}
    dy=Math.max(0,y);dp.style.transform=`translateY(${dy}px)`;if(e.cancelable)e.preventDefault()},{passive:false});
  const end=()=>{if(!dp)return;const d=dp;dp=null;if(!drag)return;const fast=dy>60&&dy/(Date.now()-t0)>.6;
    d.style.transition='transform .2s ease';
    if(dy>120||fast){d.style.transform='translateY(100%)';setTimeout(()=>{d.style.transform='';d.style.transition='';sheetClose()},190)}
    else{d.style.transform='';setTimeout(()=>{d.style.transition=''},210)}};
  document.addEventListener('touchend',end);document.addEventListener('touchcancel',end);})();
/* slim bar on phones: shown once the big banner has scrolled out of view */
(()=>{const mm=document.getElementById('mastMini'),mast=document.querySelector('.mast');if(!mm||!mast)return;let on=false,q=false;
  const upd=()=>{q=false;const v=scrollY>mast.offsetHeight-10;if(v!==on){on=v;mm.classList.toggle('on',v);mm.setAttribute('aria-hidden',v?'false':'true');mm.querySelectorAll('button').forEach(b=>b.tabIndex=v?0:-1)}};
  addEventListener('scroll',()=>{if(!q){q=true;requestAnimationFrame(upd)}},{passive:true});addEventListener('resize',upd);})();
/* tab navigation handled in script so it works even where hash links are blocked */
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;
  const v=a.getAttribute('href').slice(1);if(!viewOK(v))return;
  e.preventDefault();
  if(UI.view==='admin'&&ME.admin&&v!=='admin'&&v!=='desk'&&v!=='controls'&&!a.hasAttribute('data-admexit'))return;   /* admin: only Exit leaves */
  ADM_LEAVE=false;
  /* each tab is its own history entry, so the phone's Back button goes to the previous tab.
     From an open sheet, the new tab takes the sheet's entry, so Back still lands on the tab before. */
  try{if(SHEET||location.hash==='#'+v)history.replaceState(null,'','#'+v);else history.pushState(null,'','#'+v)}catch(_){}
  if(a.closest('nav.tabs')){UI.t2a=0;UI.stMap=0;if(v==='minigames')UI.mtab='home'}
  SHEET=false;UI.view=v;closePlayer();closeNotes();render();window.scrollTo(0,0);guestGate();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.t2a&&document.querySelector('#main .t2-sheet')){UI.t2a=0;UI.stMap=0;render()}});


/* ---------- events ---------- */
/* league invite as a text message: opens Messages with the invite written; on a computer the message is copied instead */
function invText(g){const bb=typeof FG_SPORT!=='undefined'&&FG_SPORT==='bb',st=draftInfo(g).status;
  const when=st==='pending'?' Get in before the draft starts.':st==='live'?' The draft is live right now!':'';
  const buy=+g.buy&&!NOBET?` Buy-in: ${(+g.buy).toLocaleString()} tokens, winner takes the pot.`:'';
  return `Join my ${bb?'basketball':'football'} league "${g.name}" on Varsity ${bb?'🏀':'🏈'}${when}${buy}\n\nTap to join: ${SITE_URL}${refQ()}#join=${g.code}${refTail()}`}
/* open the Messages app with the text written (phones, iPads and Macs); only Windows/Linux copy it instead */
function smsOpen(m,cp){if(/iPhone|iPad|iPod|Android|Macintosh|Mac OS X/i.test(navigator.userAgent)){location.href='sms:?&body='+encodeURIComponent(m);return}copyText(m,cp||'Invite message copied. Paste it into a text.')}
function smsInvite(g){smsOpen(invText(g))}
async function copyText(text,okMsg,sel){
  const fb=()=>{if(sel){const el=$(sel);if(el){const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)}}say('Select the text to copy it.')};
  try{await navigator.clipboard.writeText(text);say(okMsg)}catch(_){fb()}
}
let DL=null;
document.addEventListener('click',async e=>{
  if(e.target.id==='drawer'){sheetClose();return}
  if(e.target.id==='notif'){sheetClose();return}
  const t=e.target.closest('[data-act]');if(!t)return;
  const a=t.dataset.act,id=t.dataset.id;
  if(e.target.id==='cardview'){sheetClose();return}
  if(a==='cardView'){openCard(id);return}
  if(a==='resTgl'){UI.resOpen=!UI.resOpen;return}
  if(a==='cardMerge'){mergeAsk(id);return}
  if(a==='cvClose'){sheetClose();return}
  if(a==='cvVer'){openCard($('#cardview').dataset.card,t.dataset.r);return}
  if(a==='tpTab'){TP.tab=t.dataset.v;render();return}
  if(a==='tpList'){tpListSheet(id,t.dataset.r);return}
  if(a==='tpBid'){const l=TP.rows.find(x=>x.id===id);if(l)tpBidSheet(l);return}
  if(a==='tpBuy'){const l=TP.rows.find(x=>x.id===id);if(l)confirmBox('Buy now?',`Pay <b>${l.buy_now} tokens</b> for the ${RAR[l.ver].n} ${esc(cardInfo(l.card).name)} card. You can’t undo this.`,'Buy',()=>tpCall('tp_buy',{p_id:l.id,p_bal:Math.round(bank(ME.uid))},'It’s yours. Check your locker.'));return}
  if(a==='tpCancel'){tpCall('tp_cancel',{p_id:id},'Card back in your locker');return}
  if(a==='tpTrade'){const l=TP.rows.find(x=>x.id===id);if(!l)return;TRX.lid=id;TRX.to=l.seller;TRX.want={id:l.card,r:l.ver};TRX.give=null;TP.tab='browse';render();scrollTo({top:0,behavior:'smooth'});return}
  if(a==='trClear'){TRX.to='';TRX.lid='';TRX.give=TRX.want=null;render();return}
  if(a==='trGive'){TRX.give={id,r:t.dataset.r};render();return}
  if(a==='trWant'){TRX.want={id,r:t.dataset.r};render();return}
  if(a==='trSend'){if(!(TRX.to&&TRX.give&&TRX.want))return;const g=TRX.give,w=TRX.want,to=TRX.to;confirmBox('Send this trade?',`Offer your ${RAR[g.r].n} <b>${esc(cardInfo(g.id).name)}</b> to ${esc(nm(to))} for their ${RAR[w.r].n} <b>${esc(cardInfo(w.id).name)}</b>. Your card is held until they answer.`,'Send offer',async()=>{const lid=TRX.lid;if(await (lid?tpCall('tp_trade_offer_listing',{p_listing:lid,p_give:g.id,p_gv:g.r},'Trade offer sent'):tpCall('tp_trade_offer',{p_pre:tpPre(),p_to:to,p_give:g.id,p_gv:g.r,p_want:w.id,p_wv:w.r},'Trade offer sent'))){TRX.to='';TRX.lid='';TRX.give=TRX.want=null;render()}});return}
  if(a==='trAccept'){const x=TP.tr.find(y=>y.id===id);if(x)confirmBox('Accept this trade?',`You give your ${RAR[x.want_ver].n} <b>${esc(cardInfo(x.want_card).name)}</b> and get ${esc(nm(x.from_uid))}’s ${RAR[x.give_ver].n} <b>${esc(cardInfo(x.give_card).name)}</b>. You can’t undo this.`,'Accept',()=>tpCall('tp_trade_accept',{p_id:id},'Trade done'));return}
  if(a==='trDecline'){tpCall('tp_trade_decline',{p_id:id},'Offer declined');return}
  if(a==='trCancel'){tpCall('tp_trade_cancel',{p_id:id},'Card back in your locker');return}
  if(a==='cvProfile'){closeCard();openPlayer(id);return}
  if(a==='player')openPlayer(id);
  else if(a==='close')sheetClose();
  else if(a==='reload')location.reload();
  else if(a==='toTop')window.scrollTo({top:0,behavior:'smooth'});
  else if(a==='closeNotes')sheetClose();
  else if(a==='bell'){UI.notifView=null;openNotes()}
  else if(a==='ntSettings'){UI.notifView='settings';openNotes()}
  else if(a==='tutOpen')tutOpen(true);
  else if(a==='ntBack'){UI.notifView=null;openNotes()}
  else if(a==='ptToggle'){const k=t.dataset.v,o=pushCats();o[k]=!o[k];try{localStorage.setItem('vs-pushcat',JSON.stringify(o))}catch(_){}pushSync(true);openNotes()}
  else if(a==='ptQuiet'){const q=quietOf();q.on=!q.on;try{localStorage.setItem('vs-quiet',JSON.stringify(q))}catch(_){}pushSync(true);openNotes()}
  else if(a==='ntToggle'){const k=t.dataset.v,p=ntPrefs();p[k]=!p[k];ntSave(p);openNotes()}
  else if(a==='markRead'){await act(writeSeen);sheetClose()}
  else if(a==='consent')openGate();
  else if(a==='adWatch'){if(!$('#cfm').hidden)closeConfirm();adPlay()}
  else if(a==='refShare')refShare();
  else if(a==='refCopy')copyText(refLink(),'Invite link copied','#ref-link');
  else if(a==='tokOpen'){const c=$('#cfm');const l=adLeft(ME.uid);
    c.innerHTML=`<div class="gcard tok-sheet" role="dialog" aria-modal="true" aria-labelledby="tk-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="tk-t">Get tokens</h2>
      <div class="tok-bal"><small>You have</small><b>${Math.round(bank(ME.uid))}</b><small>tokens</small></div>
      ${refCard()}
      ${adsOn()?`<button type="button" class="tok-opt tok-ad" data-act="adWatch" ${l?'':'disabled'}><span class="tok-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span><span><b>${esc(cfgTxt('sponsor_video_label','Watch a sponsor video'))}</b><small>${l?l+' left today':'Back tomorrow'}</small></span><em>+${ADS.reward}</em></button>`:''}
      ${dtHTML()}
      <div class="tok-opt" style="cursor:default"><span class="tok-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.6-5.3 3.6-8.4.4 1.9 1.6 3 2.6 3.4.3-2.6 1.6-5 3.6-6.9.2 3.4 3.2 5.4 3.2 9.6 0 4.2-2.6 8.4-6.5 8.4z"/></svg></span><span><b>Daily streak: ${fgStreak(ME.uid)} ${fgStreak(ME.uid)===1?'day':'days'}</b><small>Any game counts · ${strFreeLeft(ME.uid)} free ${strFreeLeft(ME.uid)===1?'freeze':'freezes'} left this month</small></span></div>
      <button type="button" class="tok-opt" data-act="goShop"><span class="tok-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8"/></svg></span><span><b>Go to the Shop</b><small>${freePacks(ME.uid)?freePacks(ME.uid)+' free '+(freePacks(ME.uid)===1?'pack':'packs')+' waiting · ':''}Ball skins, frames, perks, boosts</small></span></button>
      ${(()=>{const r=tokRows(),i=r.findIndex(x=>x.u===ME.uid);return r.length?`<div class="rw"><div class="rw-h"><b>Token leaderboard</b><small class="muted">${i>=0?'You are #'+(i+1)+' of '+r.length:''}</small></div><ul>${r.slice(0,5).map((x,k)=>`<li class="${x.u===ME.uid?'me':''}"><span class="rw-c">${k+1}</span><span>${esc(x.u===ME.uid?'You':nm(x.u))}</span><span class="tk-v"><b>${x.t.toLocaleString()}</b><small>${x.b.toLocaleString()} now</small></span></li>`).join('')}</ul></div>`:''})()}
      <p class="muted">Tokens are free, are shared by every game in Play, and have no cash value.</p></div>`;
    c.hidden=false;const b=c.querySelector('.tok-opt');if(b)b.focus()}
  else if(a==='ftoggle'){UI.fOpen=!UI.fOpen;const fp=document.querySelector('.fpanel');if(fp)fp.hidden=!UI.fOpen;t.setAttribute('aria-expanded',String(!!UI.fOpen))}
  else if(a==='pos'){const Q='.t2-pos,.tools .chips[aria-label="Position"]',bar=document.querySelector(Q),sx=bar?bar.scrollLeft:0;UI.pos=t.dataset.v;UI.more=false;render();const nb=document.querySelector(Q);if(nb)nb.scrollLeft=sx}
  else if(a==='avshare'){try{const ti=UI.avt|0,blob=await avCardBlob(t.dataset.sc||HOME_SEC,t.dataset.nat==='1',ti);if(!blob)throw new Error('no image');cardPreview(blob,'varsity-'+['first','second','third'][ti]+'-team.png',AV_T[ti]+' Team')}catch(err){say('Could not make the card. Try again.')}}
  else if(a==='avt'){UI.avt=+t.dataset.v||0;render()}
  else if(a==='more'){UI.more=(+UI.more||8)+10;$('#lb-list').innerHTML=listHTML()}
  else if(a==='less'){UI.more=false;$('#lb-list').innerHTML=listHTML()}
  else if(a==='toGroups')location.hash='#groups';
  else if(a==='rank'){UI.rank=t.dataset.v;render()}
  else if(a==='lgMenu'){UI.lgMenu=!UI.lgMenu;render(true)}
  else if(a==='lgTab'){UI.lgTab=t.dataset.v;UI.lgMenu=false;render();window.scrollTo(0,0)}
  else if(a==='lgStep')lgStep(+t.dataset.v);
  else if(a==='lgBack'){const f=document.getElementById('create-form');if(f&&f.dataset.step==='2')lgStep(1);else{UI.lgp=null;UI.joinCode='';UI.cl=null;render();window.scrollTo(0,0)}}
  else if(a==='lgNewDone'){UI.lgNew=null;render();window.scrollTo(0,0)}
  else if(a==='lgFull'){UI.luFull=!UI.luFull;render(true)}
  else if(a==='group'){UI.lgMenu=false;UI.gi=id;UI.member=null;UI.lgk='';render()}
  else if(a==='member'){UI.member=t.dataset.m;UI.lgTab='lineup';render();window.scrollTo(0,0)}
  else if(a==='mweek'){UI.mw=+t.dataset.w;render()}
  else if(a==='gday'){UI.gday=t.dataset.v;render()}
  else if(a==='gbr'){UI.gbr=!UI.gbr;render()}
  else if(a==='gweek'){UI.gw=t.dataset.w==='P'?'P':+t.dataset.w;render()}
  else if(a==='gpo'){UI.gpo=t.dataset.v;render()}
  else if(a==='bkDiv'){UI.bkdiv=t.dataset.v;render()}
  else if(a==='bkPick'){UI.bkS=Object.assign({},UI.bkS,{[t.dataset.id]:t.dataset.n});render(true)}
  else if(a==='bkFav'){bkFav();render(true)}
  else if(a==='bkSave'){const T=bkTrees(ME.uid,UI.bkS),ok={};T.forEach(d=>d.rounds.forEach(r=>r.games.forEach(g=>{if(!g.locked&&!g.win&&g.pick)ok[g.id]=g.pick})));
    const sv=bkOf(ME.uid),patch=Object.fromEntries(Object.entries(ok).filter(([id,n])=>sv[id]!==n));
    if(!Object.keys(patch).length){UI.bkS={};render();return}
    if(await act(()=>upsert('picks/'+ME.uid,{bk:patch}),Object.keys(patch).length+(Object.keys(patch).length===1?' pick':' picks')+' saved')){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{bk:Object.assign({},sv,patch)});UI.bkS={};render()}}
  else if(a==='gdiv'){UI.gdiv=t.dataset.v;render()}
  else if(a==='sb'){if(UI.t2keep)UI.t2keep=0;else{UI.t2a=0;UI.stMap=0}delete SBR.err['pl:'+t.dataset.v];delete SBR.err['wk:'+t.dataset.v];UI.psec=t.dataset.v===HOME_SEC?(UI.psec==='ALL'?'ALL':HOME_SEC):t.dataset.v;UI.school='ALL';UI.more=false;UI.sb=t.dataset.v;UI.sbtm=null;UI.sbw=null;UI.sbl='ALL';UI.sbt='sched';delete SBR.err[UI.sb];delete SBR.err.idx;render()}
  else if(a==='psec'){if(UI.t2keep)UI.t2keep=0;else{UI.t2a=0;UI.stMap=0}UI.psec=t.dataset.v;delete SBR.err['wk:'+UI.psec];{const nb=UI.psec==='ALL'?allSec():UI.psec;if(SECTIONS[nb]&&UI.sb!==nb){UI.sb=nb;UI.sbtm=null;UI.sbw=null;UI.sbl='ALL'}}UI.cmp=[null,null];UI.school='ALL';UI.more=false;SBR.pn=10;UI.sbq='';UI.sbpos='ALL';UI.sbsch='ALL';delete SBR.err['pl:'+UI.psec];render()}
  else if(a==='sbt'){UI.sbt=t.dataset.v;UI.sbl='ALL';render()}
  else if(a==='sbbr'){UI.sbbr=t.dataset.v;render()}
  else if(a==='sbAllPl'){UI.psec=t.dataset.v;UI.stab='players';UI.scope='season';UI.pos='ALL';UI.q='';UI.school='ALL';UI.more=false;location.hash='#league';scrollTo(0,0)}
  else if(a==='sbpmore'){SBR.pn=Math.max(10,SBR.pn)+10;const l=$('#sb-list');if(l)l.innerHTML=sbPlBody(UI.psec);else render()}
  else if(a==='sbpless'){SBR.pn=10;render()}
  else if(a==='sbplayer'){openSbPlayer(+t.dataset.i)}
  else if(a==='sbdv'){UI.sbdv=t.dataset.v;render()}
  else if(a==='sbsort'){UI.sbsort=t.dataset.v;UI.sbtn=60;render()}
  else if(a==='sbtmore'){UI.sbtn+=60;const l=$('#sb-tlist');if(l)l.innerHTML=sbTeamsBody(sbData(UI.sb));else render()}
  else if(a==='sbxPos'){UI.sbx.pos=t.dataset.v;UI.sbx.k='';render()}
  else if(a==='sbxK'){UI.sbx.k=t.dataset.v;render()}
  else if(a==='sbxPer'){UI.sbx.per=t.dataset.v==='1';render()}
  else if(a==='sbpos'){UI.sbpos=t.dataset.v;SBR.pn=10;render()}
  else if(a==='sbw'){UI.sbw=t.dataset.v;render()}
  else if(a==='sbteam'&&t.dataset.id&&(UI.sbSecOf=(()=>{const id=t.dataset.id;if(SBR.data[UI.sb]&&SBR.data[UI.sb].teams[id])return UI.sb;return stSecs(curSt('ALL')).find(x=>SBR.data[x]&&SBR.data[x].teams[id])||Object.keys(SBR.data).find(x=>x[0]!=='*'&&SBR.data[x]&&SBR.data[x].teams&&SBR.data[x].teams[id])||''})())){UI.ttab='ov';openTeam({k:'sec',sec:UI.sbSecOf,id:t.dataset.id})}
  else if(a==='sbteam'){UI.sbtm=t.dataset.id||null;if(UI.view==='league'&&UI.psec==='ALL'&&UI.sbtm){const h=stSecs(curSt('ALL')).find(x=>SBR.data[x]&&SBR.data[x].teams[UI.sbtm]);if(h)UI.sb=h}UI.ttab='ov';render();scrollTo(0,0)}
  else if(a==='secteam'&&t.dataset.sec){UI.ttab='ov';openTeam({k:'sec',sec:t.dataset.sec,id:t.dataset.id||'',name:t.dataset.n||''})}
  else if(a==='secteam'){/* v503: a section team opened from a player sheet */if(typeof SHEET!=='undefined'&&SHEET){SHEET=false}try{closePlayer();closeNotes()}catch(_){}UI.sb=t.dataset.sec;UI.sbtm=t.dataset.id;UI.ttab='ov';UI.sbw=null;UI.sbl='ALL';if(location.hash==='#games')render();else location.hash='#games';scrollTo(0,0)}
  else if(a==='gtab'){UI.gtab=t.dataset.v;render()}
  else if(a==='cmpPick'){const sd=+t.dataset.s,pl=vpl().filter(x=>x.mp&&x.key!==t.dataset.id);
    UI.cmp[sd]=t.dataset.id;UI.cmpNew=sd;UI.cmpPh='land';
    UI.cmpReel=Array.from({length:9},()=>pl[Math.floor(Math.random()*pl.length)]).filter(Boolean).map(x=>x.key);
    render();const c=document.getElementById('compare');if(c)c.scrollIntoView({block:'center'});
    setTimeout(()=>{if(UI.cmpNew===sd){UI.cmpNew=null;UI.cmpPh=null}},1500)}
  else if(a==='cmpClear'){UI.cmp[+t.dataset.s]=null;render()}
  else if(a==='cmpReset'){UI.cmp=[null,null];render()}
  else if(a==='pwT'){try{localStorage.setItem('v_pwShut',pwShut()?'0':'1')}catch(_){}render()}
  else if(a==='stTab'){UI.stab=['stats','overall'].includes(t.dataset.v)?t.dataset.v:'players';render()}
  else if(a==='sxPos'){UI.sx.pos=t.dataset.v;UI.sx.k='';render()}
  else if(a==='sxK'){UI.sx.k=t.dataset.v;render()}
  else if(a==='sxPG'){UI.sx.pg=t.dataset.v;render()}
  else if(a==='sxPer'){UI.sx.per=t.dataset.v==='1';render()}
  else if(a==='sxTr'){UI.sx.tr=t.dataset.v;render()}
  else if(a==='info'){const h=t.closest('.head'),pop=h&&h.querySelector('.ib-pop');if(pop){pop.hidden=!pop.hidden;t.setAttribute('aria-expanded',String(!pop.hidden))}}
  else if(a==='lgSet'){UI.lgSet=!UI.lgSet;render()}
  else if(a==='mtab'){const w=UI.mtab;UI.mtab=t.dataset.v==='predict'?(propCands().length?'props':'picks'):t.dataset.v;render();if(w==='home'||UI.mtab==='home')scrollTo(0,0)}
  else if(a==='t2Area'){UI.t2a=t.dataset.v;UI.stMap=0;window.__smSt='';render()}
  else if(a==='t2AreaX'){UI.t2a=0;UI.stMap=0;render()}
  else if(a==='t2srch'){if(UI.srch||UI.q.trim()||UI.sbq.trim()){UI.srch=0;UI.q='';UI.sbq='';UI.more=false;render()}else{UI.srch=1;render();const q=document.getElementById('q')||document.getElementById('sbq');if(q)q.focus()}}
  else if(a==='t2cmp'){const k=t.dataset.id,i=UI.cmp.indexOf(k);if(i>=0){UI.cmp[i]=null;render();return}
    const sd=UI.cmp[0]?1:0;UI.cmp[sd]=k;UI.cmpNew=sd;UI.cmpPh='land';UI.cmpReel=[];render();setTimeout(()=>{if(UI.cmpNew===sd){UI.cmpNew=null;UI.cmpPh=null}},1500)}
  else if(a==='t2cmpGo'){const c=document.getElementById('compare');if(c)c.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
  else if(a==='ltab'){UI.ltab=t.dataset.v;UI.lgMenu=false;render();window.scrollTo(0,0)}
  else if(a==='cupGo'){UI.ltab='leagues';location.hash='#groups'}
  else if(a==='fgPlay'){if(t.dataset.v==='free'&&UI.fgm!=='free'){UI.fgm='free';render()}fgOpen(t.dataset.v)}
  else if(a==='fgm'){UI.fgm=t.dataset.v;UI.mgMore=false;UI.mgN=0;render()}
  else if(a==='fgb'){UI.fgb=t.dataset.v;UI.mgMore=false;UI.mgN=0;render()}
  else if(a==='rcStart'){rcoStop();rcStart()}
  else if(a==='dgm'){const [g,m]=t.dataset.v.split('|');(UI.dgm=UI.dgm||{})[g]=m;UI.mgN=0;render()}
  else if(a==='dgPlay'){const g=t.dataset.v;dgBegin(g).then(ok=>{if(!ok)return;(UI.dgm=UI.dgm||{})[g]='daily';if(g==='sim')simStart(true);else{rcoStop();rcStart(true)}})}
  else if(a==='dgAd'){const g=t.dataset.v;adPlay(()=>dgAdTry(g),1)}
  else if(a==='hbOpen')hbOpen(t.dataset.m);
  else if(a==='vbOpen')vbOpen();
  else if(a==='rcoFind'){if(UI.rco){rcoStop();rcoForget()}rcoNew(true)}
  else if(a==='rcoParty'){if(UI.rco){rcoStop();rcoForget()}rcoNew(false)}
  else if(a==='rcoJoin')rcoJoin();
  else if(a==='rcoPick'){if(UI.rco)rcoMove(UI.rco,t.dataset.id)}
  else if(a==='rcoLeave')rcoLeave();
  else if(a==='rcoAi'){rcoLeave();rcStart()}
  else if(a==='rcoShare')rcoShare();
  else if(a==='rcoClaimWin')rcoClaimWin();
  else if(a==='rcoWaitMore'){if(UI.rco){UI.rco.seen=NOW();UI.rco.afk=false;render()}}
  else if(a==='rcoDone'){rcoStop();rcoForget();render()}
  else if(a==='rcoWgPick'){UI.rcoWgPick=!UI.rcoWgPick;render(true)}
  else if(a==='rcoWg')rcoWgOffer(t.dataset.v);
  else if(a==='rcoWgYes')rcoWgAnswer(true);
  else if(a==='rcoWgNo')rcoWgAnswer(false);
  else if(a==='rcoRm'){UI.rcoRmPick=false;rcoRematch(t.dataset.v)}
  else if(a==='rcoRmPick'){UI.rcoRmPick=!UI.rcoRmPick;render(true)}
  else if(a==='rcoRmCancel')rcoRematchCancel();
  else if(a==='rcoRmYes')rcoRematchAnswer(true);
  else if(a==='rcoRmNo')rcoRematchAnswer(false);
  else if(a==='rcPick')rcPick(t.dataset.id);
  else if(a==='rcQuit'){UI.rc=null;render()}
  else if(a==='team'&&t.dataset.t){UI.ttab='ov';openTeam({k:'sd',name:t.dataset.t})}
  else if(a==='team'){UI.ttab='ov';if(typeof SHEET!=='undefined'&&SHEET){SHEET=false}try{closePlayer();closeNotes()}catch(_){}location.hash='#team/'+encodeURIComponent(t.dataset.t)}
  else if(a==='ttab'){UI.ttab=t.dataset.v;if(UI.tmS&&$('#drawer')&&!$('#drawer').hidden&&$('#drawer').dataset.tm){const sp=$('#drawer .dp'),y=sp?sp.scrollTop:0;drawTeam(false);const np=$('#drawer .dp');if(np)np.scrollTop=Math.min(y,np.querySelector('.t2-bar')?np.querySelector('.t2-bar').offsetTop-8:y)}else render()}
  else if(a==='tback'){if(history.length>1)history.back();else location.hash='#games'}
  else if(a==='gmore'){UI.gmore=(UI.gmore||5)+5;render()}
  else if(a==='gsec'){UI.gsec=t.dataset.v;render()}
  else if(a==='mgRes'){UI.mgRes=!UI.mgRes;render()}
  else if(a==='mgMore'){UI.mgN=t.dataset.reset?0:(+UI.mgN||0)+1;render()}
  else if(a==='pkMoreW'){UI.pkWeeks=(UI.pkWeeks||1)+1;render()}
  else if(a==='bfClear'){UI.bf={dv:'',w:'',sc:'',d:''};UI.ppN=24;render()}
  else if(a==='ppFull'){UI.ppFull=t.dataset.k||'';UI.ppFullId=t.dataset.id||'';UI.ppAn=1;document.documentElement.classList.toggle('ppf-on',!!UI.ppFull);render(true)}
  else if(a==='ppStat'){const e=document.querySelector('.ppf-t'),x=e?e.scrollLeft:0,y=(document.querySelector('.ppf-c')||{}).scrollTop;UI.ppFullId=t.dataset.id;UI.ppAn=1;render(true);const n=document.querySelector('.ppf-t'),c=document.querySelector('.ppf-c');if(n){n.scrollLeft=x;const o=n.querySelector('[aria-pressed=true]');if(o)o.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})}if(c&&y)c.scrollTop=y}
  else if(a==='ppG'){UI.ppG=t.dataset.v;const sl=[...document.querySelectorAll('.pp-games')].map(e=>e.scrollLeft);render();document.querySelectorAll('.pp-games').forEach((e,i)=>{if(sl[i])e.scrollLeft=sl[i]});   /* owner Dec 13: tapping a game keeps each row where you scrolled it */
   const h=document.querySelector('.pp-gh');if(h&&h.getBoundingClientRect().top>innerHeight*.6)h.scrollIntoView({behavior:'smooth',block:'start'})}
  else if(a==='plLine'){const d=t.dataset.d,u=UI.pl[d]=UI.pl[d]||{};u['l'+t.dataset.i]={id:t.dataset.id,s:''};render(true)}
  else if(a==='plSide'){const d=t.dataset.d,u=UI.pl[d]=UI.pl[d]||{},k='l'+t.dataset.i;u[k]=(u[k]&&u[k].id===t.dataset.id&&u[k].s===t.dataset.s)?{id:t.dataset.id,s:''}:{id:t.dataset.id,s:t.dataset.s};render(true)}
  else if(a==='plStake'){const d=t.dataset.d;UI.pl[d]=Object.assign({},UI.pl[d],{stake:+t.dataset.v});render(true)}
  else if(a==='plGo'){if(NOBET||needJoin('make a parlay'))return;await parlGo(t.dataset.d)}
  else if(a==='slLeg'){const id=t.dataset.id,L=UI.sl.legs,pm=propMap(),x=pm[id],fy=(document.querySelector('.ppf-c')||{}).scrollTop;const fx=(document.querySelector('.ppf-t')||{}).scrollLeft;
    if(L[id]===t.dataset.s)delete L[id];
    else{if(!x)return;if(!L[id]&&Object.keys(L).length>=SL_MAX){say(NOBET?'You can lock in up to '+SL_MAX+' picks at a time.':'A parlay can have up to '+SL_MAX+' picks.');return}
      Object.keys(L).forEach(o=>{if(o!==id&&pm[o]&&pm[o].k===x.k)delete L[o]});L[id]=t.dataset.s;(UI.sl.ln=UI.sl.ln||{})[id]=x.line}
    render(true);const fc=document.querySelector('.ppf-c');if(fc&&fy)fc.scrollTop=fy;const ft=document.querySelector('.ppf-t');if(ft&&fx)ft.scrollLeft=fx}
  else if(a==='tcGo'){tcGo(t.dataset.id)}
  else if(a==='tcOpen'){UI.tcOpen=!UI.tcOpen;render(true)}
  else if(a==='apMore'){UI.apOpen=!UI.apOpen;render(true)}
  else if(a==='tcMore'){const n=UI.tcN||3,t=topCardsList().length;UI.tcN=n>=t?3:Math.min(t,n+5);render(true)}
  else if(a==='slStake'){UI.sl.stake=+t.dataset.v;render(true)}
  else if(a==='slClear'){UI.sl.legs={};UI.slOpen=false;render(true)}
  else if(a==='slOpen'){UI.slOpen=!UI.slOpen;render(true)}
  else if(a==='slGo'){if(needJoin(NOBET?'make a pick':'make a parlay'))return;await slipGo()}
  else if(a==='mkSet'){const f=t.dataset.f;UI.mk.set[f]=f==='level'?t.dataset.v:+t.dataset.v;render()}
  else if(a==='mkSolo'||a==='mkAgain'){const S0=a==='mkAgain'?UI.mk.loc:UI.mk.set,n=S0.size,teams=[mkMe(),...Array.from({length:n-1},(_,i)=>'ai'+(i+1))];
    for(let i=teams.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[teams[i],teams[j]]=[teams[j],teams[i]]}
    UI.mk.auto=false;UI.mk.loc={id:'local-'+NOW(),local:true,name:'Mock draft vs AI',ownerId:mkMe(),status:'live',size:n,rounds:S0.v===ROSTER_V||S0===UI.mk.set?S0.rounds:(mkBench(S0)?MK_ALL:MK_ST),v:ROSTER_V,level:S0.level,clock:S0.clock,sec:S0.sec||secOfProfile(myProfile()),order:teams,picks:{},startedAt:NOW()};UI.mk.id='local';UI.mk.tab='best';UI.mk.pos='ALL';render()}
  else if(a==='mkLobby'){if(needJoin('open a mock draft'))return;const q=UI.mk.set;
    try{const ref=await DB.collection('mocks').add({name:nm(ME.uid)+'’s mock draft',ownerId:ME.uid,createdAt:NOW(),status:'lobby',size:q.size,rounds:q.rounds,v:ROSTER_V,level:q.level,clock:q.clock,sec:q.sec||secOfProfile(myProfile()),members:{[ME.uid]:NOW()},picks:{}});UI.mk.id=ref.id;UI.mk.tab='best';render()}
    catch(e){say(e&&e.code==='invalid_argument'?'Drafting with other people is not switched on yet. Draft against AI for now.':'Could not open a lobby. Try again.')}}
  else if(a==='mkJoin'){if(needJoin('join a mock draft'))return;const id=t.dataset.id,d=S.mocks[id];if(!d||Object.keys(d.members||{}).length>=d.size){say('That lobby is full.');return}
    try{await upsert('mocks/'+id,{members:{[ME.uid]:NOW()}});UI.mk.id=id;render()}catch(_){say('Could not join. Try again.')}}
  else if(a==='mkOpen'){UI.mk.id=t.dataset.id;UI.mk.tab='best';render()}
  else if(a==='mkStart'){const m=mkGet();if(!m)return;const hum=Object.keys(m.members||{}),teams=[...hum,...Array.from({length:Math.max(0,m.size-hum.length)},(_,i)=>'ai'+(i+1))];
    for(let i=teams.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[teams[i],teams[j]]=[teams[j],teams[i]]}
    try{await upsert('mocks/'+m.id,{status:'live',order:teams,startedAt:NOW(),picks:{}});render()}catch(_){say('Could not start. Try again.')}}
  else if(a==='mkCancel'){const m=mkGet();if(!m)return;try{await upsert('mocks/'+m.id,{status:'cancelled'});UI.mk.id=null;render()}catch(_){say('Could not cancel. Try again.')}}
  else if(a==='mkBack'){UI.mk.id=null;render()}
  else if(a==='mkTab'){UI.mk.tab=t.dataset.v;render()}
  else if(a==='mkPos'){UI.mk.pos=t.dataset.v;render()}
  else if(a==='mkPick'){const m=mkGet();if(!m)return;const di=mkInfo(m);if(di.status!=='live'||di.t!==mkMe()){say('It is not your pick.');return}
    const p=pByKey(t.dataset.key);if(!p||mkTaken(m).has(p.key)||!mkRoster(m,mkMe()).open.some(s=>slotOk(s,p))){say('That player is not available for your roster.');return}
    await mkWrite(m,di.i,{t:mkMe(),key:p.key,at:NOW()})}
  else if(a==='pkSide'){const id=t.dataset.g;if(UI.pk[id]&&UI.pk[id].s===t.dataset.s)delete UI.pk[id];else UI.pk[id]=Object.assign({},UI.pk[id],{s:t.dataset.s});render()}   /* tap the picked team again to unselect */
  else if(a==='pkStake'){const id=t.dataset.g;UI.pk[id]=Object.assign({},UI.pk[id],{stake:+t.dataset.v});render()}
  else if(a==='pkClear'){UI.pk={};render()}
  else if(a==='pkAll'){const today=TODAY(),gm=gameMap(),cur=betsOf(ME.uid),nb={...cur};let n=0,need=0,sum=0,old0=0;
    Object.entries(UI.pk).forEach(([id,u])=>{const g=gm[id],old=cur[id];if(!g||!u||!u.s||started(g)||gDone(g))return;
      if(NOBET){if(old)return;const fcb=cardPct(ME.uid,'tc:'+(u.s==='h'?g.h:g.a));n++;nb[id]={s:u.s,stake:0,fr:1,odds:1,w:g.w,at:NOW(),...(fcb?{cb:fcb}:{})};return}
      const stake=Math.floor(u.stake||(old&&old.stake)||5);if(stake<1)return;need+=stake-(old?+old.stake:0);n++;sum+=stake;old0+=old?+old.stake:0;const cb=cardPct(ME.uid,'tc:'+(u.s==='h'?g.h:g.a));nb[id]={s:u.s,stake,odds:oddsFor(g)[u.s],w:g.w,at:NOW(),...(old&&old.bx?{bx:old.bx}:{}),...(cb?{cb}:{})}});
    if(!n){say('Pick a team first.');return}
    if(need>bank(ME.uid)){say('Not enough tokens for all of those. Lower some wagers.');return}
    if(!await stakeOk(sum,bank(ME.uid)+old0))return;
    if(await act(()=>setDoc('picks/'+ME.uid,{bets:nb,...fcKeep()}),n+(n===1?' pick':' picks')+' locked in')){UI.pk={};render()}}
    else if(a==='copy')copyText(t.dataset.code,'Invite code copied','#code');
    else if(a==='smsInv'){const g=S.groups[t.dataset.gid];if(g)smsInvite(g)}
  else if(a==='meSide'){UI.meSide=t.dataset.v;render()}
  else if(a==='meEdit'){UI.meEdit=!UI.meEdit;render()}
  else if(a==='meRw'){UI.meRw=!UI.meRw;render()}
  else if(a==='wrOpen')wrOpen()
  else if(a==='lkBets'){const b=lkUnseen(ME.uid);UI.mtab=b.pp.length?'props':'picks';UI.mgRes=false;location.hash='#minigames';render();
    /* v700 (owner: "See results isn't working"): Your results is at the bottom of Pick 'em / Player props, so the button looked like it did nothing. Scroll to it and flash it. */
    let n=0;const go=()=>{const e=document.querySelector('.bt-res');if(e&&location.hash==='#minigames'){e.scrollIntoView({behavior:'smooth',block:'start'});e.classList.remove('bt-flash');void e.offsetWidth;e.classList.add('bt-flash')}else if(++n<15)setTimeout(go,80)};setTimeout(go,120)}
  else if(a==='goShop'){const c=$('#cfm');if(c&&!c.hidden&&typeof closeConfirm==='function')closeConfirm();location.hash='#shop'}
  else if(a==='lkTab'){UI.lk=t.dataset.v;render()}
  else if(a==='pkAd'){if(((invOf(ME.uid).fr||{}).ad)===TODAY()){say('Come back tomorrow for another free pack.');return}adPlay(()=>pkGet('rookie','ad'),1)}
  else if(a==='bndGo')bndGo(t.dataset.v);
  else if(a==='bndOpen'){UI.bndO=UI.bndO===t.dataset.v?'':t.dataset.v;render()}
  else if(a==='bndMore'){UI.bndN=(UI.bndN||12)+12;render()}
  else if(a==='lkC'){UI.lkC=t.dataset.v;UI.lkN=30;render()}
  else if(a==='lkFClr'){UI.lkQ='';UI.lkSc='';UI.lkPs='';UI.lkR='';UI.lkSt='';UI.lkFo=0;UI.lkN=30;render()}
  else if(a==='lkFo'){UI.lkFo=UI.lkFo?0:1;render()}
  else if(a==='lkK'){UI.lkK=t.dataset.v;UI.lkN=30;render()}
  else if(a==='lkOwn'){UI.lkOwn=!UI.lkOwn;UI.lkN=30;render()}
  else if(a==='lkMoreA'){UI.lkA=(UI.lkA||12)+12;render()}
  else if(a==='lkMore'){UI.lkN=(UI.lkN||30)+30;render()}
  else if(a==='lkPk')lkOpenType(t.dataset.v);
  else if(a==='pkSc'){if(PK_SC.includes(t.dataset.v)){try{localStorage.setItem('v_pkscope',t.dataset.v)}catch(_){}if(t.dataset.v!=='sec')packPools(t.dataset.v);render()}}
  else if(a==='pkBuy'){const k=t.dataset.v,P=PACKS[k];if(!P)return;
    confirmBox('Buy a '+P.n+'?',`Spend ${P.tok.toLocaleString()} tokens. ${P.pick?(P.all?`${P.c} players, all Top 10 Immortal cards (+${ACH.t10.pct}% on his props). You keep 1, your pick is final.`:`${P.c} players: one is a Top 10 Immortal card and the other 4 are ${RAR.r.n} or better. You keep 1.`):`${P.c} random ${P.pos||P.sr?'player cards ('+P.only.toLowerCase()+')':P.cards?'player and team cards':P.cos?'cosmetics':'items'}${P.g?` (the last one is ${RAR[P.g].n} or better)`:''}.`} You can open it right away or keep it in your Locker.`,'Buy it',()=>pkGet(k,'tok'))}
  else if(a==='lkEq'){const k=t.dataset.k,v=t.dataset.v;if(v&&!invHas(ME.uid,v))return;if(t.closest('.pko')){t.closest('.pko').querySelectorAll(`.pko-eq[data-k="${k}"]`).forEach(x=>{x.textContent='Equip';x.disabled=false});t.textContent='Equipped ✓';t.disabled=true}const inv=invOf(ME.uid),eq=Object.assign({},inv.eq,{[k]:v}),prevPk=S.picks[ME.uid];
    S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},inv,{eq})});if(!t.closest('.pko'))render();upsert('picks/'+ME.uid,{inv:{eq}}).catch(()=>{S.picks[ME.uid]=prevPk;say('That did not save.');try{render()}catch(_){}})}
  else if(a==='bxSet'){const kind=t.dataset.kind,id=t.dataset.id,f=t.dataset.f,coll=kind==='pp'?'props':'bets',cur=kind==='pp'?propsOf(ME.uid):betsOf(ME.uid),b=cur[id];if(!b)return;
    const gm=gameMap();if(kind==='pk'&&gm[id]&&started(gm[id])){say('That game has started.');return}if(kind==='pp'&&propMap()[id]&&started(propMap()[id].game)){say('That game has started.');return}
    const nx=b.bx===f?null:f;if(nx==='i'&&(NOBET||b.fr))return;if(nx&&invLeft(ME.uid,nx==='b'?'t_boost':'t_insure')<1){say('You don’t have one of those. Open packs in the Locker.');return}
    const d=S.picks[ME.uid]=Object.assign({},S.picks[ME.uid]);d[coll]=Object.assign({},d[coll],{[id]:Object.assign({},b,{bx:nx||undefined})});render();
    await act(()=>upsert('picks/'+ME.uid,{[coll]:{[id]:{bx:nx}}}),nx?(nx==='b'?'+25% boost on':'Insurance on'):'Boost removed')}
  else if(a==='fgAdTry'){if(fgAdUsed())return;adPlay(()=>{fgAdTry();render()},1)}
  else if(a==='perkTry'){const d=fgDay(ME.uid)||{d:TODAY(),tries:0,best:0,t:0},dd=Object.assign({},d,{d:TODAY(),x:(+d.x||0)+1}),my=fgRec(ME.uid);
    S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{fg:Object.assign({},my,{dd})});upsert('picks/'+ME.uid,{fg:{dd}}).catch(()=>{});await invUse('p_try');say('Extra try added');render()}
  else if(a==='perkRedraw'){const w=fcCur(),inv=invOf(ME.uid),fcx=Object.assign({},inv.fcx,{[w]:fcX(ME.uid,w)+1});await invUse('p_redraw',{fcx});say('+1 respin '+(FC_DAILY?'today':'this week'));render()}
  else if(a==='pklSel'){UI.lgMenu=false;UI.pkli=t.dataset.v;UI.pkls={};UI.pklw=null;UI.lgk='pk';render()}
  else if(a==='pklNew'){UI.pklNew=!UI.pklNew;render()}
  else if(a==='pklWk'){UI.pklw=+t.dataset.w;render()}
  else if(a==='pklInv'){const g=S.fgroups[t.dataset.gid];if(g){const bb=FG_SPORT==='bb',m=`Join my ${bb?'basketball':'football'} Pick ’em league "${g.name}" on Varsity. Pick every game each week and see who’s most accurate.\n\nOpen ${SITE_URL}${refQ()}#groups, tap Join with code, and enter ${g.code}${refTail()}`;
      smsOpen(m)}}
  else if(a==='pklPick'){const id=t.dataset.g,sd=t.dataset.s,cur=(UI.pkls||{})[id]||pklOf(ME.uid)[id];UI.pkls=Object.assign({},UI.pkls);if(cur===sd&&!pklOf(ME.uid)[id])delete UI.pkls[id];else if(pklOf(ME.uid)[id]===sd)delete UI.pkls[id];else UI.pkls[id]=sd;render(true)}
  else if(a==='cupWin'){UI.cupWin=!UI.cupWin;render(true)}
  else if(a==='cupGo'){const v=t.dataset.v;UI.cupWin=false;if(v==='pick'){render();setTimeout(()=>{const e=document.getElementById('cup-pk');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})},60)}else{UI.mtab=v;if(v==='fg')UI.fgm='daily';location.hash='#minigames';render()}}
  else if(a==='cupInv'){const sc=cupSchool(ME.uid),bb=FG_SPORT==='bb',m=`Help ${sc} win the Varsity School Cup! Free ${bb?'basketball':'football'} fantasy for San Diego high schools: ${IN_APP?SITE_URL:location.href.split('#')[0]}`;smsOpen(m,'Message copied. Paste it into a text or group chat.')}
  else if(a==='cupWk'){UI.cupw=+t.dataset.w;UI.cupS={};render()}
  else if(a==='cupV'){UI.cupv=t.dataset.v;render()}
  else if(a==='cupAll'){UI.cupAll=!UI.cupAll;render()}
  else if(a==='cupPick'){const id=t.dataset.g,sd=t.dataset.s;UI.cupS=Object.assign({},UI.cupS);if(UI.cupS[id]===sd)delete UI.cupS[id];else UI.cupS[id]=sd;render(true)}
  else if(a==='cupSave'){const gm=gameMap(),st=Object.entries(UI.cupS||{}).filter(([id])=>gm[id]&&!started(gm[id])&&!gDone(gm[id]));if(!st.length){UI.cupS={};render();return}
    const patch=Object.fromEntries(st);
    if(await act(()=>upsert('picks/'+ME.uid,{cup:{pk:patch}}),st.length+(st.length===1?' pick':' picks')+' locked in')){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{cup:Object.assign({},cupDoc(ME.uid),{pk:Object.assign({},cupDoc(ME.uid).pk,patch)})});UI.cupS={};render()}}
  else if(a==='pklFav'){const cw=UI.pklOpenW||CURW(),mine=pklOf(ME.uid);UI.pkls=Object.assign({},UI.pkls);
    ((GAMES&&GAMES.games)||[]).filter(x=>x.w===cw&&!started(x)&&!gDone(x)&&!mine[gid(x)]&&!UI.pkls[gid(x)]).forEach(x=>{UI.pkls[gid(x)]=oddsFor(x).ph>=.5?'h':'a'});render()}
  else if(a==='pklSave'){const gm=gameMap(),st=Object.entries(UI.pkls||{}).filter(([id])=>gm[id]&&!started(gm[id])&&!gDone(gm[id]));if(!st.length){UI.pkls={};render();return}
    const patch=Object.fromEntries(st);
    if(await act(()=>upsert('picks/'+ME.uid,{pkl:patch}),st.length+(st.length===1?' pick':' picks')+' locked in')){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{pkl:Object.assign({},pklOf(ME.uid),patch)});UI.pkls={};render()}}
  else if(a==='pshare'){
    const p=pByKey(t.dataset.id);if(!p)return;const fn='varsity-'+String(p.name).toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png';
    try{const blob=await playerCardBlob(p);if(!blob)throw new Error('no image');cardPreview(blob,fn,p.name)}catch(err){say('Could not make the card. Try again.')}
  }
  else if(a==='share'){
    const me=meP(),info=me&&myRanks(me);if(!info)return;
    try{
      const blob=await cardBlob(info,me);if(!blob)throw new Error('no image');cardPreview(blob,'varsity-rank.png','Your rank card');
    }catch(err){say('Could not make the card. Try again.')}
  }
  else if(a==='approve'||a==='reject'){
    const it=pendingItems().find(x=>x.id===id);if(!it)return;
    const st=a==='approve'?'approved':'rejected';
    act(()=>upsert('verified/'+it.uid,{weeks:{[it.week]:{status:st,stat:it.stat,at:NOW(),by:ME.uid}}}),st==='approved'?'Approved: '+(pByKey(it.uid)||{}).name:'Rejected');
  }
  else if(a==='approveAll'){
    const items=pendingItems(),by={};
    items.forEach(it=>{(by[it.uid]=by[it.uid]||{})[it.week]={status:'approved',stat:it.stat,at:NOW(),by:ME.uid}});
    act(async()=>{for(const uid of Object.keys(by))await upsert('verified/'+uid,{weeks:by[uid]})},'Approved '+items.length+' stat lines');
  }
  else if(a==='add'){
    if(needJoin('build a lineup'))return;
    const p=pByKey(id),g=curGroup();if(!p||!g)return;
    const ro=lineupOf(g.id,ME.uid),live=draftInfo(g).status==='live';
    /* a starting spot is off limits if the player coming in, or the one going out, already has stats this week */
    const okSlot=s=>live||s.bench||(!statsIn(p)&&!statsIn(pByKey(ro[s.k])));
    const elig=slotsOf(g).filter(s=>slotOk(s,p)&&okSlot(s)),target=elig.find(s=>!pByKey(ro[s.k]))||elig[0];
    if(!target){if(slotsOf(g).some(s=>slotOk(s,p)))say(statsIn(p)?p.name+' already has stats this week, so they cannot join your starting lineup until next week':'Your starters at that position are locked until next week');return}
    const old=pByKey(ro[target.k]);
    await saveLineup(g,{[target.k]:p.key},p.name+' added at '+target.label+(old?', replacing '+old.name:''));
  }
  else if(a==='drop'){
    const g=curGroup();if(!g)return;const ro=lineupOf(g.id,ME.uid),patch={};
    Object.keys(ro).forEach(k=>{if(ro[k]===id)patch[k]=null});
    const dp=pByKey(id);if(dp&&statsIn(dp)&&slotsOf(g).some(s=>!s.bench&&k_in(patch,s.k))){say(LOCK_MSG(dp));return}
    await saveLineup(g,patch,'Removed from your lineup');
  }
  else if(a==='csvTemplate'){
    if(!DL){say('Saving files is not available here.');return}
    try{await DL.save({filename:'varsity-box-score-template.csv',data:CSV_TEMPLATE})}catch(err){if(!(err&&err.code==='declined'))say('Could not save the template.')}
  }
  else if(a==='csvClear'){UI.csv=null;render()}
  else if(a==='csvImport'){
    const ok=UI.csv.rows.filter(r=>r.ok);if(!ok.length)return;
    const name=UI.csv.name;
    if(ME.admin&&UI.approve){
      const by={};ok.forEach(r=>{(by[r.pid]=by[r.pid]||{})[r.week]={status:'approved',stat:r.stat,at:NOW(),by:ME.uid}});
      if(await act(async()=>{for(const uid of Object.keys(by))await upsert('verified/'+uid,{weeks:by[uid]})},'Approved '+ok.length+' stat lines')){UI.csv=null;render()}
    }else{
      const items={},base=NOW();ok.forEach((r,i)=>{items[base.toString(36)+i]={pid:r.pid,week:r.week,stat:r.stat,source:'Box score · '+name,at:base}});
      if(await act(()=>upsert('queue/'+ME.uid,{items}),ok.length+' lines sent for approval')){UI.csv=null;render()}
    }
  }
});
