function openPlayer(key){
  const p=pByKey(key);if(!p)return;
  const d=$("#drawer");UI.tmBack=d&&!d.hidden&&d.dataset.tm&&UI.tmS?UI.tmS:(d&&!d.hidden&&d.dataset.id?UI.tmBack:null);d.dataset.id=key;delete d.dataset.tm;{const h=drawerHTML(p);d.innerHTML=h;d.__html=h}d.hidden=false;
  const c=$('#dclose');if(c)c.focus();
  sheetPush();
}
/* the phone's Back button closes an open sheet (player card, notifications) instead of leaving the app:
   opening a sheet adds a history entry, Back removes it, and a popstate closes the sheet */
let SHEET=false;
function sheetPush(){if(SHEET)return;try{history.pushState({sheet:1},'',location.href);SHEET=true}catch(_){}}
function sheetClose(){if(SHEET){try{history.back();return}catch(_){SHEET=false}}closePlayer(1);closeNotes()}
window.addEventListener('popstate',()=>{if(SHEET){SHEET=false;closePlayer(1);closeNotes()}});
function closePlayer(back){closeCard();const d=$('#drawer');if(!d)return;
  if(back&&UI.tmBack&&d.dataset.id&&!d.hidden){UI.tmS=UI.tmBack;UI.tmBack=null;drawTeam(true);sheetPush();return}   /* v993: Back on a player opened from a team page goes back to the team */
  UI.tmBack=null;d.hidden=true;d.innerHTML='';delete d.dataset.id;delete d.dataset.tm;UI.tmS=null}   /* v897: null-safe (error log: '#drawer' missing on some devices) */
/* live refresh of an open player card: unchanged -> leave it alone; changed -> redraw but keep the scroll position (no focus jump) */
function refreshDrawer(){const d=$('#drawer');if(!d.hidden&&d.dataset.tm&&!d.dataset.id&&UI.tmS){drawTeam(false);return}if(!d.hidden&&d.dataset.id){const p=pByKey(d.dataset.id);if(!p){closePlayer();return}
  const h=drawerHTML(p);if(h===d.__html)return;const sp=d.querySelector('.dp'),y=sp?sp.scrollTop:0;d.innerHTML=h;d.__html=h;const np=d.querySelector('.dp');if(np){np.style.animation='none';np.scrollTop=y}}}

/* ---------- notifications ---------- */
/* notification preferences, saved on this device. Sound is shared with the draft sounds switch. */
const NT_KINDS=[
  ['mystats','Your stats','When your own player profile gets a new or updated stat line.'],
  ['team','Your fantasy players','When a player on one of your fantasy teams gets a stat line.'],
  ['chat','League chat','New messages in your league chats.'],
  ['results','Matchup results','How your fantasy matchup in each group finished.'],
  ['ranks','Group rankings','When you move up or down in a friends group.'],
  ['members','New members','When someone joins a group you are in.'],
  ['verified','Stat line checks','When an admin approves or rejects a stat line you entered.'],
  ['gift','Gifts','When a friend sends you tokens or an item.'],
  ['prize','Prizes','When you placed on a leaderboard and a prize pack is waiting.'],
  ['streak','Streak reminders','In the evening, a reminder if you haven’t played yet today.'],
  ['lock','Picks and hands','Games starting today you haven’t picked, and an undealt 5 Card Draw hand.'],
  ['gstart','Game day','On days your school plays.'],
  ['hand','New hand','Monday morning, when the week’s 5 Card Draw hand opens.'],['recap','Sunday recap','Sunday evening, your week in review.'],
  ['shop','Daily shop','Once a day, what’s new in the shop.'],
  ['sound','Draft sounds','The chime when a pick is in and when you are on the clock.']
];
/* v294 phone notifications: shows each new note as a system notification (lock screen / notification centre) while Varsity is open
   or running in the background. On iPhone it needs Varsity on the Home Screen (iOS 16.4+); the App Store app uses Apple's own push instead (natPush below).
   v720 (Nov 26) turned them off because the old GitHub sender failed every 5 minutes (its secrets were never added) and emailed the owner.
   Dec 2026: back, for league events only (draft clock, trades, waiver results, matchup final, empty lineup spot), sent by the Supabase edge function
   tools/functions/push-send (setup: tools/push/README.md). PUSH_OFF=true switches everything off again and unsubscribes phones once. */
const APP_PUSH=false;   /* App Store app: false hides every phone-alert button in that build (use it when the Apple key isn't on the server yet). The website is not affected */
const PUSH_OFF=IN_APP&&!APP_PUSH;   /* Dec 9 2026: push is live (push-send + push-scan on Supabase, keys in push_cfg) */
/* App Store app: our VarsityNative plugin gets Apple's push token (null on the website and in app builds without the plugin). There 'vs-push' is 'on' once allowed. */
const natPush=()=>{const C=window.Capacitor;return(C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.VarsityNative)||null};
const ntPhoneOK=()=>!PUSH_OFF&&(natPush()?localStorage.getItem('vs-push')==='on':'Notification' in window&&Notification.permission==='granted'&&localStorage.getItem('vs-push')!=='off');
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isHome=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(_){return false}};
const iosNeedsHome=()=>isIOS()&&!isHome()&&!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const IOS_HOME='On iPhone, alerts only work from the Home Screen: tap Share, then Add to Home Screen, then open Varsity from that icon and turn them on here.';
let VAPID_PUB='';   /* Dec 9 2026: the server makes its key pair; the app asks for the public half (push_vapid) */
const b64u=s=>{const b=atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
const pushSrv=()=>{try{return NOW()-(+localStorage.getItem('vs-pushsrv')||0)<36*36e5}catch(_){return false}};
let _natReg=false,_natTry=0;
const natClean=t=>String(t||'').replace(/[^0-9a-f]/gi,'').toLowerCase();
/* a new token replaces the old one, so the phone never has two rows */
async function natKeep(t){const old=localStorage.getItem('vs-pushtok');localStorage.setItem('vs-pushtok',t);
  if(old&&old!==t&&SB&&ME.uid)try{await SB.rpc('push_remove',{p_endpoint:'apns:'+old})}catch(_){}}
/* this phone's Apple token. Once per launch it registers again (no prompt when already allowed), which also notices alerts switched off in iPhone Settings */
async function natTok(N){
  if(!_natReg){_natReg=true;try{const r=await N.requestPush();if(r&&r.granted===false){localStorage.removeItem('vs-push');await pushOff();return ''}}catch(_){}}
  let t='';try{t=natClean(((await N.getPushToken())||{}).token)}catch(_){}
  if(t)await natKeep(t);return t||localStorage.getItem('vs-pushtok')||''}
async function pushSync(force){if(PUSH_OFF){try{if(!localStorage.getItem('vs-pushgone')){localStorage.setItem('vs-pushgone','1');localStorage.setItem('vs-push','off');pushOff()}}catch(_){}return}
  try{
    const N=natPush();
    if(!SB||!ME.uid||ME.mode!=='live'||!ntPhoneOK()||(!N&&(!('serviceWorker' in navigator)||!('PushManager' in window)||location.protocol!=='https:')))return;
    try{pushLeagueSync()}catch(_){}
    if(!force&&NOW()-(+localStorage.getItem('vs-pushsync')||0)<6*36e5)return;
    const about={p_sport:FG_SPORT,p_school:(myProfile()||{}).school||'',p_tz:(Intl.DateTimeFormat().resolvedOptions().timeZone)||'America/Los_Angeles',p_cats:pushCats(),p_quiet:quietOf()};
    if(N){if(!force&&NOW()-_natTry<6e4)return;_natTry=NOW();   /* no token yet or a failed save: try again in a minute, not on every redraw */
      const t=await natTok(N);if(!t||!ntPhoneOK())return;const {data,error}=await SB.rpc('push_save_apns',{p_token:t,...about});if(error)throw error;pushSaved(data);return}
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub){if(!VAPID_PUB){const r=await SB.rpc('push_vapid');VAPID_PUB=(r&&r.data)||''}if(!VAPID_PUB)return;sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID_PUB)})}
    const j=sub.toJSON();
    const {data,error}=await SB.rpc('push_save',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,...about});
    if(error)throw error;
    pushSaved(data);
  }catch(_){}
}
function pushSaved(last){localStorage.setItem('vs-pushsync',String(NOW()));
  if(last&&NOW()-Date.parse(last)<45*6e4)localStorage.setItem('vs-pushsrv',String(NOW()));else localStorage.removeItem('vs-pushsrv')}
async function pushOff(){
  const N=natPush();
  if(N)try{let t=localStorage.getItem('vs-pushtok')||'';if(!t)t=natClean(((await N.getPushToken())||{}).token);if(t&&SB&&ME.uid)await SB.rpc('push_remove',{p_endpoint:'apns:'+t})}catch(_){}
  else try{if('serviceWorker' in navigator&&'PushManager' in window){const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(sub){const ep=sub.endpoint;if(SB&&ME.uid)try{await SB.rpc('push_remove',{p_endpoint:ep})}catch(_){}try{await sub.unsubscribe()}catch(_){}}}}catch(_){}
  try{localStorage.removeItem('vs-pushsrv');localStorage.removeItem('vs-pushsync')}catch(_){}
}
async function ntPhoneAsk(){if(PUSH_OFF)return;const N=natPush();
  if(N){let ok=false;try{ok=!!((await N.requestPush())||{}).granted}catch(_){}
    if(!ok){say('Notifications stay off. To allow them, open iPhone Settings, then Varsity, then Notifications.');return}
    _natReg=true;localStorage.setItem('vs-push','on');ntPhoneOn();return}
  if(!('Notification' in window)){say(iosNeedsHome()?IOS_HOME:'This browser can’t show notifications.');return}
  if(Notification.permission==='denied'){say('Notifications are blocked. Allow them for Varsity in your phone or browser settings.');return}
  if(localStorage.getItem('vs-push')==='off'&&Notification.permission==='granted'){localStorage.removeItem('vs-push')}
  else{const r=await Notification.requestPermission();if(r!=='granted'){say('Notifications stay off.');return}}
  ntPhoneOn()}
function ntPhoneOn(){localStorage.removeItem('vs-pushed');ntPush(true);pushSync(true);say('Phone notifications are on');if(UI.notifView==='settings')openNotes()}
/* Apple hands the token over a moment after the prompt, and again if it ever changes */
{const N=natPush();if(N&&!PUSH_OFF)try{
  N.addListener('pushToken',async e=>{const t=natClean(e&&e.token);if(!t)return;const same=localStorage.getItem('vs-pushtok')===t&&localStorage.getItem('vs-pushsync');await natKeep(t);if(!same)pushSync(true)});
  N.addListener('pushError',e=>console.warn('push registration failed',e))}catch(_){}}
/* phone alerts: one switch per kind (saved with the subscription, so the sender respects them), plus quiet hours.
   Quiet hours hold alerts back; a draft alert that is still held after 10 minutes is dropped. 'results' also picks which in-app notes show while open. */
const PUSH_CATS=[['clock','Draft','When your draft starts and when you’re on the clock.'],['trade','Trades','A trade offer for you, and when yours is accepted.'],['waiver','Waivers','Whether your waiver claim won, after the 3am run.'],
  ['results','Matchup results','Won or lost, when your week is final'+(NOBET?'.':', and how your wager went.')],['lineup','Empty lineup spot','3 hours before kickoff, if a starter spot is empty.'],
  ['league','League news','Someone joined your league before the draft.'],['chat','Chat mentions','Someone wrote @ and your name in league chat.'],
  ...(NOBET?[]:[['wager','Wagers','A wager offer for you, and when yours is accepted or declined.']]),
  ['school','Your school','Game day, final scores, big games, Player of the Week and rank changes.'],
  ['picks','Pick results','Your pick ’em and props picks once the games are final.'],
  ['cards','Cards and gifts','Outbid, card sold, card trade offers and gifts.'],['photo','Profile photo','When your photo is approved or not.'],['daily','Daily reminders','Your free pack, and your streak before it ends.']];
function pushCats(){let o={};try{o=JSON.parse(localStorage.getItem('vs-pushcat')||'{}')}catch(_){}const p={};PUSH_CATS.forEach(([k])=>p[k]=o[k]!==false);if(NOBET)p.wager=false;return p}
function quietOf(){let q={};try{q=JSON.parse(localStorage.getItem('vs-quiet')||'{}')}catch(_){}return{on:q.on!==false,from:q.from==null?21:+q.from,to:q.to==null?8:+q.to}}
function inQuiet(){const q=quietOf();if(!q.on||q.from===q.to)return false;const h=new Date().getHours();return q.from>q.to?(h>=q.from||h<q.to):(h>=q.from&&h<q.to)}
const hr12=h=>(h%12||12)+(h<12?' AM':' PM');
/* the instant of a Pacific wall-clock time (game dates and times are Pacific) */
function ptAtMs(d,hm){const g=Date.parse(d+'T'+hm+':00Z');let ms=g+8*36e5;
  for(let i=0;i<2;i++){const o={};new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).forEach(x=>o[x.type]=x.value);
    ms+=g-Date.parse(`${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:00Z`)}return ms}
/* tells the sender what only the app can work out (every 10 min while phone alerts are on): the week's empty starter spots in your leagues,
   the last 3am waiver run's results, and last week's final matchups in your leagues (any member's app reports them once for everyone; the server keeps the first) */
async function pushLeagueSync(){
  if(!SB||!ME.uid||ME.mode!=='live'||!ntPhoneOK()||!localStorage.getItem('vs-pushsync'))return;
  if(NOW()-(+localStorage.getItem('vs-pushlg')||0)<10*6e4)return;localStorage.setItem('vs-pushlg',String(NOW()));
  const cw=CURW(),gs=myGroups(),wk=((GAMES&&GAMES.games)||[]).filter(g=>g.w===cw&&!gDone(g)&&g.d).map(g=>ptAtMs(g.d,g.t||'19:00')).filter(t=>t>NOW());
  const kick=wk.length?Math.min(...wk):0;
  if(kick){const rows=gs.filter(g=>lgMode(g)!=='draft'||draftInfo(g).status==='done').map(g=>{const lu=lineupOf(g.id,ME.uid);return{g:g.id,w:cw,at:kick,e:slotsFor(g.id).filter(s=>!lu[s.k]).length}});
    if(rows.length)try{await SB.rpc('push_lineup',{p_sport:FG_SPORT,p_rows:rows})}catch(_){}}
  let wvs={};try{wvs=JSON.parse(localStorage.getItem('vs-pushwv')||'{}')}catch(_){}
  for(const g of gs){if(typeof wvOn!=='function'||!wvOn(g))continue;const R=wvRuns(g),rows=[];
    for(const [c,won] of [...R.won.map(c=>[c,true]),...R.lost.map(c=>[c,false])]){if(NOW()-c.P>36*36e5||wvs[g.id+'|'+c.id])continue;const p=pByKey(c.k);if(p)rows.push({u:c.uid,id:c.id,won,n:p.name})}
    if(!rows.length)continue;
    try{const {error}=await SB.rpc('push_waivers',{p_sport:FG_SPORT,p_gid:g.id,p_rows:rows.slice(0,60)});if(!error)rows.forEach(r=>wvs[g.id+'|'+r.id]=NOW())}catch(_){}}
  try{for(const k of Object.keys(wvs))if(NOW()-wvs[k]>3*864e5)delete wvs[k];localStorage.setItem('vs-pushwv',JSON.stringify(wvs))}catch(_){}
  try{await pushMineSync()}catch(_){}
  const w=cw-1;if(w<1)return;let done={};try{done=JSON.parse(localStorage.getItem('vs-pushres')||'{}')}catch(_){}
  for(const g of gs){const k=g.id+'|'+w;if(done[k]||w<startWeek(g))continue;const rows=[];
    for(const [a,b] of lgPairs(g,w)){if(!a||!b)continue;
      if(w>=PO_W0){const x=poGameOf(poBuild(g),a,w);if(!x||!x.done)continue}
      const pa=lineupWeek(g.id,a,w),pb=lineupWeek(g.id,b,w);if(!pa&&!pb)continue;rows.push({u:a,o:b,a:pa,b:pb},{u:b,o:a,a:pb,b:pa})}
    if(!rows.length)continue;
    try{const {error}=await SB.rpc('push_results',{p_sport:FG_SPORT,p_gid:g.id,p_week:w,p_rows:rows});if(!error)done[k]=1}catch(_){}}
  try{localStorage.setItem('vs-pushres',JSON.stringify(done))}catch(_){}
}
/* we ask only at a moment that makes the alerts obvious: right after you join (or make) a league, or while your league's draft is waiting
   or live. Never on first open, once per device. It only opens the settings: the phone's own prompt comes from the Turn on button there. */
function pushAskMaybe(){if(PUSH_OFF||UI.view==='admin'||(window.VS_CFG&&VS_CFG.kill.push_promo)||!ME.uid||ME.mode!=='live'||!S.loaded.groups||!$('#cfm').hidden||!$('#gate').hidden)return;
  if(natPush()?ntPhoneOK():!iosNeedsHome()&&(!('Notification' in window)||Notification.permission!=='default'))return;
  try{if(localStorage.getItem('vs-pushasked')||localStorage.getItem('vs-push')==='off')return}catch(_){return}
  const gs=myGroups(),justJoined=gs.some(g=>NOW()-(+g.members[ME.uid]||0)<30*6e4),cg=UI.view==='groups'&&typeof curGroup==='function'&&curGroup(),
    draftOpen=!!(cg&&cg.members&&cg.members[ME.uid]&&lgMode(cg)==='draft'&&['pending','live'].includes(draftInfo(cg).status));
  /* owner (Dec 9): alerts start on for everyone. Phones still need one tap to allow them, so we ask everyone after 90 seconds in the app (not only league players), and the button opens the phone's prompt directly */
  /* owner (Dec 9): alerts start on. Right after you sign in (and after the guide, if it's showing) the phone asks once; you choose Don't allow to opt out */
  if(typeof TUT!=='undefined'&&TUT.el)return;void justJoined;void draftOpen;
  try{localStorage.setItem('vs-pushasked',String(NOW()))}catch(_){}
  confirmBox(draftOpen?'Don’t miss your pick':'Turn on alerts?',(draftOpen?'Get a phone alert when the draft starts and when you’re on the clock. ':esc(cfgTxt('alerts_ask_line','Your picks and props results, your school’s games, free packs, trades and your league.'))+' ')+
    (iosNeedsHome()?'On iPhone, add Varsity to your Home Screen first (Share, then Add to Home Screen).':'All alerts start on. You can turn any of them off in Settings.'),iosNeedsHome()?'Show me how':'Turn on alerts',()=>{if(iosNeedsHome()){UI.notifView='settings';openNotes()}else ntPhoneAsk()});
  const y=$('#cfm [data-c=yes]');if(y)y.className='btn ok'}
function ntPush(seedOnly){try{if(seedOnly!==true)pushAskMaybe()}catch(_){}if(!ntPhoneOK()||!ME.uid||natPush())return;if(seedOnly!==true&&(inQuiet()||pushSrv()))return;const p=ntPrefs(),pc=pushCats(),notes=computeNotes().filter(x=>x.c&&p[x.c]!==false&&pc[x.c]===true),key=n=>n.c+'|'+n.text;
  let had=null;try{had=JSON.parse(localStorage.getItem('vs-pushed')||'null')}catch(_){}
  if(!had||seedOnly===true){try{localStorage.setItem('vs-pushed',JSON.stringify(notes.map(key).slice(-300)))}catch(_){}return}
  const fresh=notes.filter(n=>!had.includes(key(n)));if(!fresh.length)return;
  try{localStorage.setItem('vs-pushed',JSON.stringify(had.concat(fresh.map(key)).slice(-300)))}catch(_){}
  const show=n=>{const o={body:n.text,tag:'vs-'+n.c+'-'+hash(n.text),icon:'icons/icon-192-v2.png',badge:'icons/icon-192-v2.png',data:{url:location.href.split('#')[0]}};
    if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(r=>r.showNotification('Varsity',o)).catch(()=>{});else try{new Notification('Varsity',o)}catch(_){}};
  fresh.slice(0,3).forEach(show)}
setInterval(()=>{try{ntPush()}catch(_){}},5*60*1000);
function ntPrefs(){let o={};try{o=JSON.parse(localStorage.getItem('vs-notif')||'{}')}catch(_){}
  const p={};NT_KINDS.forEach(([k])=>{p[k]=k==='sound'?(typeof sndOn==='function'?sndOn():true):o[k]!==false});return p}
function ntSave(p){const o={};NT_KINDS.forEach(([k])=>{if(k!=='sound')o[k]=!!p[k]});try{localStorage.setItem('vs-notif',JSON.stringify(o));localStorage.setItem('vs-snd',p.sound?'on':'off')}catch(_){}}
function ntSettingsHTML(){const p=ntPrefs();
  return `<div class="dh"><h2>Notification settings</h2><button class="btn ghost sm" data-act="ntBack">Back</button></div>
    ${PUSH_OFF?'':`<div class="nt-phone"><div><b>League alerts on your phone</b><small class="muted">${ntPhoneOK()?(pushSrv()||natPush()?'On. Alerts reach your lock screen even when Varsity is closed.':'On. New alerts show on your lock screen while Varsity is open or in the background.'):iosNeedsHome()?esc(IOS_HOME):'Draft clock, trades, waivers, results and empty lineup spots. Off until you turn them on.'}</small></div>${ntPhoneOK()?`<button class="btn ghost sm" data-act="ntPhoneOff">Turn off</button>`:iosNeedsHome()?'':`<button class="btn sm" data-act="ntPhone">Turn on</button>`}</div>`}
    ${ntPhoneOK()?`<div class="nt-pc"><h3>Phone alerts</h3><ul class="nt-set">${PUSH_CATS.map(([k,label,hint])=>`<li><span><b>${esc(label)}</b><small class="muted">${esc(hint)}</small></span><button class="nt-sw" role="switch" aria-checked="${pushCats()[k]}" data-act="ptToggle" data-v="${k}"><i></i><span class="sr">${esc(label)}</span></button></li>`).join('')}
      <li><span><b>Quiet hours</b><small class="muted">No phone alerts from ${hr12(quietOf().from)} to ${hr12(quietOf().to)}.</small></span><button class="nt-sw" role="switch" aria-checked="${quietOf().on}" data-act="ptQuiet"><i></i><span class="sr">Quiet hours</span></button></li></ul>
      ${quietOf().on?`<div class="nt-q"><label class="fld"><span>From</span><select data-act="ptQ" data-w="from">${Array.from({length:24},(_,h)=>`<option value="${h}" ${h===quietOf().from?'selected':''}>${hr12(h)}</option>`).join('')}</select></label><label class="fld"><span>To</span><select data-act="ptQ" data-w="to">${Array.from({length:24},(_,h)=>`<option value="${h}" ${h===quietOf().to?'selected':''}>${hr12(h)}</option>`).join('')}</select></label></div>`:''}</div>`:''}
    <h3 class="nt-h">In the app</h3>
    <ul class="nt-set">${NT_KINDS.map(([k,label,hint])=>`<li><span><b>${esc(label)}</b><small class="muted">${esc(hint)}</small></span><button class="nt-sw" role="switch" aria-checked="${p[k]}" data-act="ntToggle" data-v="${k}"><i></i><span class="sr">${esc(label)}</span></button></li>`).join('')}</ul>
    <p class="muted nt-foot">Changes apply to this device only.</p>`}
function openNotes(){
  const d=$('#notif');
  if(UI.notifView==='settings'){d.innerHTML=`<aside class="dp narrow" role="dialog" aria-modal="true" aria-label="Notification settings">${ntSettingsHTML()}</aside>`;d.hidden=false;const b=d.querySelector('[data-act="ntBack"]');if(b)b.focus();sheetPush();return}
  const p=ntPrefs(),n=computeNotes().filter(x=>!x.c||p[x.c]!==false);
  d.innerHTML=`<aside class="dp narrow" role="dialog" aria-modal="true" aria-label="Notifications">
    <div class="dh"><h2>Notifications</h2><div class="btns" style="margin:0"><button class="btn ghost sm" data-act="ntSettings">Settings</button><button class="btn ghost sm" data-act="closeNotes" id="nclose">Close</button></div></div>
    ${n.length?`<ul class="nt">${n.map(x=>`<li><span class="ic ${x.k}">${x.k==='up'||x.k==='ok'?'▲':x.k==='dn'||x.k==='rejected'?'▼':'+'}</span><span>${esc(x.text)}</span></li>`).join('')}</ul><button class="btn" data-act="markRead">Mark all as read</button>`:'<p class="empty">Nothing new since you last looked.</p>'}
    ${ntPhoneOK()||PUSH_OFF?'':iosNeedsHome()?`<p class="muted nt-on">${esc(IOS_HOME)}</p>`:`<button class="btn ghost sm nt-on" data-act="ntPhone">Get league alerts on your phone</button>`}
  </aside>`;
  d.hidden=false;const c=$('#nclose');if(c)c.focus();
  sheetPush();
}
function closeNotes(){UI.notifView=null;const d=$('#notif');if(!d)return;d.hidden=true;d.innerHTML=''}
function writeSeen(){
  if(!ME.uid||ME.mode==='readonly')return Promise.resolve();
  return setDoc('data/users/'+ME.uid+'/seen',{at:NOW(),ranks:fgRanks(),members:memberSets(),week:CURW(),st:statSnap()});
}
let seenInit=false,stPend='';
/* a player who joins one of your teams (or your own profile) starts being watched from now, without notifying old stats */
function stWatchNew(){
  if(!ME.uid||ME.mode==='readonly'||!S.seen||!S.seen.st)return;
  const miss={};for(const k of new Set([...meKeys(),...Object.keys(teamKeys())]))if(!S.seen.st[k]){const p=pByKey(k);if(p)miss[k]=statSig(p)}
  const sig=Object.keys(miss).sort().join(',');if(!sig||sig===stPend)return;stPend=sig;
  upsert('data/users/'+ME.uid+'/seen',{st:miss}).catch(()=>{stPend=''});
}
function maybeInitSeen(){
  if(seenInit||!ME.uid||ME.mode==='readonly')return;
  if(!(S.loaded.seen&&S.loaded.profiles&&S.loaded.verified&&S.loaded.groups&&S.loaded.fgroups&&S.loaded.games&&S.loaded.lineups&&S.loaded.settings))return;
  if(S.seen&&!S.seen.st&&myProfile()){seenInit=true;upsert('data/users/'+ME.uid+'/seen',{st:statSnap()}).catch(()=>{seenInit=false});return}   /* older accounts: start watching stats from now */
  if(S.seen!==null||!myProfile())return;
  seenInit=true;writeSeen().catch(()=>{seenInit=false});
}

/* ---------- share card ---------- */
/* v277: show the finished card as a real picture first. Phones: press and hold it to Save to Photos, or tap Save / Share (a fresh tap, so the
   share sheet gets the image with its preview). Computers: Download saves the PNG. */
function cardPreview(blob,fn,title){
  document.querySelector('.shp')&&document.querySelector('.shp').remove();
  const url=URL.createObjectURL(blob),phone=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent),o=document.createElement('div');o.className='shp';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',title||'Card');
  let file=null;try{file=new File([blob],fn,{type:'image/png',lastModified:Date.now()})}catch(_){}
  const canShare=!!(file&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}));
  o.innerHTML=`<div class="shp-in"><img src="${url}" alt="${esc(title||'Card')}"><p class="shp-tip">${phone?'Press and hold the picture to save it to Photos':'Your card is ready'}</p>
    <div class="shp-btns">${canShare?'<button class="btn shp-sh" type="button">Save / Share</button>':''}<button class="btn ${canShare?'ghost':''} shp-dl" type="button">Download</button><button class="btn ghost shp-x" type="button">Close</button></div></div>`;
  document.body.appendChild(o);
  const close=()=>{o.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  o.querySelector('.shp-x').onclick=close;o.addEventListener('click',e=>{if(e.target===o)close()});
  const sh=o.querySelector('.shp-sh');if(sh)sh.onclick=async()=>{let ok=false;try{await navigator.share({files:[file],title:title||'Varsity'});ok=true}catch(_){}if(ok){if(fn==='varsity-rank.png')dtMark(['ig']);else shPay()}};
  o.querySelector('.shp-dl').onclick=async()=>{if(DL){try{await DL.save({filename:fn,data:blob});say('Saved to your device')}catch(_){}}else{const l=document.createElement('a');l.href=url;l.download=fn;document.body.appendChild(l);l.click();l.remove();say('Saved')}};
}
/* Me tab: the rank card preview is the real share PNG, cached so re-renders do not redraw it */
const RKP={k:'',u:'',p:''};
function rkPvFill(key,info,me){if(RKP.p===key)return;RKP.p=key;Promise.resolve(cardBlob(info,me)).then(b=>{if(RKP.p!==key||!b)return;if(RKP.u)URL.revokeObjectURL(RKP.u);RKP.k=key;RKP.u=URL.createObjectURL(b);RKP.p='';const el=document.querySelector('.rk-pv');if(el){el.textContent='';const im=new Image();im.src=RKP.u;im.alt='Your rank card, as it looks when you share it';el.appendChild(im)}}).catch(()=>{RKP.p='';const el=document.querySelector('.rk-pv .rk-pv-ld');if(el)el.textContent='Tap to make your rank card'})}
function cardBlob(info,me){
  {const sk=ME.uid&&eqOf(ME.uid,'share');if(sk&&SHARE[sk.slice(3)])return shareDraw(sk.slice(3),me,info)}
  return new Promise(res=>{
    const W=1080,H=1080,c=document.createElement('canvas');c.width=W;c.height=H;
    const x=c.getContext('2d'),g=x.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'#1C4E8C');g.addColorStop(1,'#2878B3');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<W;i+=54)x.fillRect(i,0,3,H);
    const F=(w,s,f)=>`${w} ${s}px ${f}`,disp='"Barlow Condensed","Arial Narrow",Arial,sans-serif',body='Manrope,system-ui,Arial,sans-serif';
    x.fillStyle='#fff';x.textBaseline='alphabetic';
    x.font=F(800,64,disp);x.fillText('VARSITY',72,120);
    x.font=F(500,30,body);x.fillStyle='rgba(255,255,255,.85)';x.fillText('High school fantasy football',72,168);
    x.fillStyle='#fff';x.font=F(800,76,body);x.fillText(me.name.slice(0,26),72,330);
    x.font=F(500,38,body);x.fillStyle='rgba(255,255,255,.9)';x.fillText(`${me.school} · ${me.pos}`,72,384);
    {const o=ovrOf(me.key);if(o){const X=838,Y=60,bw=170;x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.roundRect?x.roundRect(X,Y,bw,bw,24):x.rect(X,Y,bw,bw);x.fill();x.strokeStyle='#FFC21A';x.lineWidth=4;x.stroke();
      x.textAlign='center';x.fillStyle='#FFC21A';x.font=F(800,104,disp);x.fillText(String(o),X+bw/2,Y+108);x.fillStyle='#fff';x.font=F(700,28,body);x.fillText('OVR',X+bw/2,Y+148);x.textAlign='left';x.fillStyle='#fff'}}
    const sr=info.section.pos.rank,byO=UI.rank==='ovr';x.fillStyle='#FFC21A';x.font=F(800,sr?380:230,disp);x.fillText(sr?'#'+sr:byO?'NO OVR':'NO GAME',66,720);
    {const t=sr?`of ${fmtK(info.section.pos.of)} ${posNm(me)}s in the section${rkBy()?' '+rkBy():''}`:byO?'Not rated yet':GAME_L==='Game'?'Not yet this season':'Last week';let f=48;x.fillStyle='#fff';x.font=F(600,f,body);while(f>30&&x.measureText(t).width>936)x.font=F(600,f-=2,body);x.fillText(t,72,790)}
    const cols=[[f1(info.a.v),UI.scope==='season'?'Season points':'Week points'],[f1(info.a.v/info.a.n),'Per game'],[info.school.pos.rank?'#'+fmtK(info.school.pos.rank)+' of '+fmtK(info.school.pos.of):'–',posNm(me)+'s at '+me.school.slice(0,16)]];
    cols.forEach((cc,i)=>{const cx=72+i*320;x.fillStyle='#fff';x.font=F(800,64,disp);x.fillText(cc[0],cx,930);x.fillStyle='rgba(255,255,255,.8)';x.font=F(500,28,body);x.fillText(cc[1],cx,972)});
    x.fillStyle='rgba(255,255,255,.7)';x.font=F(500,24,body);x.fillText('Approved stats only',72,1030);
    c.toBlob(b=>res(b),'image/png');
  });
}

/* ---------- consent and join ---------- */
const ROLES={
  player:{t:'A player',s:'My own stats are ranked in the league.',c:'I agree that Varsity may show my name, school, position and game stats to everyone in the app, and use them to calculate fantasy points. If I am under 18, my parent or guardian has agreed too.'},
  fan:{t:'A fan joining to compete with friends',s:'I only want to build lineups.',c:'I understand that players appear here only with their own or a parent’s or guardian’s agreement, and I will use their names and stats only inside this app.'}
};
const OTHER='__other';
const G={role:'',name:'',school:'',other:'',pos:'',agree:false,withdrawn:false};
const shareHTML=`<div class="gshare"><div><b>Shown to everyone in the app</b>Name, school, position, game stats and fantasy points.</div><div><b>Never shown</b>Photo, birthday, phone number, email or home address.</div></div>`;
function gateHTML(){
  return `<div class="gcard" role="dialog" aria-modal="true" aria-labelledby="g-t">
    <div><h2 id="g-t">Before you join</h2></div>
    ${G.withdrawn?'<p class="note">Consent withdrawn. Your stats were removed from the rankings.</p>':''}
    <p>Varsity ranks San Diego high school players by fantasy points from their game stats. Player stats come from box scores posted for San Diego Section teams, so a few schools have none yet. Players can also join to add their own games.</p>
    <fieldset class="gopts"><legend class="lbl">I am</legend>
      ${Object.entries(ROLES).map(([k,r])=>`<label class="gopt"><input type="radio" name="g-role" value="${k}"><span><b>${r.t}</b><small>${r.s}</small></span></label>`).join('')}
    </fieldset>
    <div class="gform" id="g-form" hidden>
      <label class="fld"><span>Your full name</span><input id="g-name" maxlength="60" autocomplete="name"></label>
      <label class="fld"><span>Your school</span><select id="g-school"><option value="">Choose your school</option>${SD_SCHOOLS.map(x=>`<option>${esc(x)}</option>`).join('')}<option value="${OTHER}">My school isn’t listed</option></select></label>
      <label class="fld" id="g-owrap" hidden><span>School name</span><input id="g-other" maxlength="60" autocomplete="off"></label>
      <label class="fld" id="g-pwrap" hidden><span>Position</span><select id="g-pos">${posOptions(G.pos)}</select></label>
      ${shareHTML}
      <label class="gck"><input type="checkbox" id="g-agree"><span id="g-text"></span></label>
      <p class="muted">You can withdraw any time from Consent settings. Your stats then come out of the rankings.</p>
    </div>
    <button class="btn" id="g-go" data-g="go" disabled>Agree and join</button>
    <button class="btn ghost" data-g="browse">Just look around</button>
    <p class="muted g-browse">Browse the boards, players and stats without joining. You can join any time from Account info.</p>
  </div>`;
}
function manageHTML(){
  const p=myProfile(),r=ROLES[p.role]||ROLES.fan;
  return `<div class="gcard" role="dialog" aria-modal="true" aria-labelledby="g-t">
    <h2 id="g-t">Consent settings</h2>
    <p>${esc(p.name)} agreed on ${esc(new Date(p.consentAt||NOW()).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}))} as ${esc(r.t.toLowerCase())} at ${esc(p.school)}.</p>
    ${shareHTML}
    <div class="gbtns"><button class="btn" data-g="keep">Keep my consent</button><button class="btn ghost" data-g="withdraw">Withdraw consent</button></div>
  </div>`;
}
const gateSchool=()=>G.school===OTHER?G.other.trim():G.school;
function updateGate(){
  const r=ROLES[G.role];
  $('#g-form').hidden=!r;
  if(r){$('#g-text').textContent=r.c;$('#g-owrap').hidden=G.school!==OTHER;$('#g-pwrap').hidden=G.role!=='player'}
  $('#g-go').disabled=!(r&&G.name.trim().length>1&&gateSchool().length>1&&G.agree&&(G.role!=='player'||!!G.pos));
}
function openGate(){
  if(ME.mode==='guest'){openAuth();return}
  if(ME.mode!=='demo'){openName();return}
  const g=$('#gate');
  if(myProfile())g.innerHTML=manageHTML();
  else{Object.assign(G,{role:'',name:'',school:'',other:'',pos:'',agree:false});g.innerHTML=gateHTML();updateGate()}
  g.hidden=false;document.body.style.overflow='hidden';
  const f=g.querySelector('input,button');if(f)f.focus();
}
function closeGate(){$('#gate').hidden=true;document.body.style.overflow=''}
function onGateInput(e){
  const t=e.target;
  if(t.name==='g-role')G.role=t.value;
  else if(t.id==='g-name')G.name=t.value;
  else if(t.id==='g-school')G.school=t.value;
  else if(t.id==='g-other')G.other=t.value;
  else if(t.id==='g-pos')G.pos=t.value;
  else if(t.id==='g-agree')G.agree=t.checked;
  else return;
  updateGate();
}
async function gateGo(){
  const profile={role:G.role,name:G.name.trim(),school:gateSchool(),consentAt:NOW(),v:1};
  if(G.role==='player'){profile.posLabel=G.pos;if(POS_MAP[G.pos])profile.pos=POS_MAP[G.pos]}
  const ok=await act(()=>setDoc('profiles/'+ME.uid,profile));
  if(!ok)return;
  if(ME.mode==='demo'){try{localStorage.setItem('gsd-demo-profile',JSON.stringify(profile))}catch(_){}}
  G.withdrawn=false;closeGate();say('Welcome to Varsity');
}
async function gateWithdraw(){
  const ok=await act(async()=>{await delDoc('games/'+ME.uid);await delDoc('profiles/'+ME.uid)});
  if(!ok)return;
  if(ME.mode==='demo'){try{localStorage.removeItem('gsd-demo-profile')}catch(_){}}
  G.withdrawn=true;seenInit=false;openGate();
}

/* ---------- usage tracking: how long people spend on the app ----------
   Each logged-in person's own private doc data/users/<uid>/usage (only they and the admins can read it):
   {first, last, dev, days:{'YYYY-MM-DD':seconds}, ses:{day:opens}, ads:{day:sponsor videos}}.
   Time only counts while the app is on screen and the person has touched it in the last 2 minutes. */
const USE={doc:null,loading:false,tick:0,lastAct:Date.now(),dirty:false};
const useDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const useOn=()=>ME.uid&&ME.mode==='live'&&!VA&&!ME.admin;   /* v541: was !ME.adminAcct, which is true for every account (anyone may try the admin PIN), so NOBODY was tracked: 4 usage docs for 169 users on Nov 16. Unlocked admins are skipped here and admin rows are left out of the dashboard anyway. */
async function useLoad(){if(USE.doc||USE.loading||!useOn())return;USE.loading=true;
  try{const s=await DB.doc('data/users/'+ME.uid+'/usage').get();const d=(s.exists&&s.data())||{};
    USE.doc={...d,first:d.first||NOW(),last:NOW(),dev:matchMedia('(max-width:759px)').matches?'phone':'desktop',days:d.days||{},ses:d.ses||{},ads:d.ads||{},tv:d.tv||{},tc:d.tc||{}};
    const k=useDay();USE.doc.ses[k]=(+USE.doc.ses[k]||0)+1;USE.dirty=true;useLoadTime();useSave()}catch(_){}USE.loading=false}
function useSave(){if(!USE.doc||!USE.dirty||!useOn())return;USE.dirty=false;USE.doc.last=NOW();DB.doc('data/users/'+ME.uid+'/usage').set(USE.doc).catch(()=>{USE.dirty=true})}
/* v1000 (owner dashboard): also counted in the usage doc: inv {day: invites shared}, vb {day: Varsity Bowl games finished},
   lt [last 20 app opens: {t, ms = page loaded or first data in (the later), pg, dt, dev}] */
function useBump(f){if(!USE.doc)return;const k=useDay(),o=USE.doc[f]||(USE.doc[f]={});o[k]=(+o[k]||0)+1;USE.dirty=true}
const useDev=()=>{const u=navigator.userAgent,app=(/iPhone|iPad/.test(u)&&!/Safari\//.test(u))||matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  return (/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Macintosh/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Other')+(app?' app':'')};
function useLoadTime(){if(!USE.doc||USE.ltDone)return;const n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0],pg=n?Math.round(n.loadEventEnd||n.domContentLoadedEventEnd||0):0,dt=Math.round(window.__dataAt||0);
  if(!pg&&!dt)return;USE.ltDone=1;USE.doc.lt=(USE.doc.lt||[]).concat([{t:NOW(),ms:Math.max(pg,dt),pg,dt,dev:useDev()}]).slice(-20);USE.dirty=true}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act]');if(t&&/^(smsInv|pklInv|refShare|refCopy)$/.test(t.dataset.act))useBump('inv')},true);
function useAd(){if(!USE.doc)return;const k=useDay();USE.doc.ads[k]=(+USE.doc.ads[k]||0)+1;USE.dirty=true;useSave()}
['pointerdown','keydown','scroll','touchstart'].forEach(ev=>addEventListener(ev,()=>{USE.lastAct=Date.now()},{passive:true,capture:true}));
/* which part of the app is on screen: the tab, plus the sub-tab for Stats, Leagues and Minigames */
const useTab=()=>{try{if(typeof FG!=='undefined'&&FG)return 'mg:fgplay';const d=$('#drawer');if(d&&!d.hidden)return 'player';const v=UI.view;
  if(v==='minigames')return 'mg:'+(UI.mtab||'picks');if(v==='groups')return UI.ltab==='mock'?'mock':UI.ltab==='cup'?'cup':UI.lgk==='pk'?'pkl':'leagues';if(v==='league')return 'stats:'+(UI.stab||'players');return v}catch(_){return 'other'}};
setInterval(()=>{if(!useOn())return;if(!USE.doc){if(++USE.tick%8===0)useLoad();return}
  const k=useDay(),t=useTab();if(t==='admin'||t==='desk'||t==='controls')return;
  if(t!==USE.tab){USE.tab=t;const c=USE.doc.tc[k]||(USE.doc.tc[k]={});c[t]=(+c[t]||0)+1;USE.dirty=true}
  if(document.visibilityState==='visible'&&Date.now()-USE.lastAct<120000){USE.doc.days[k]=(+USE.doc.days[k]||0)+2;const v=USE.doc.tv[k]||(USE.doc.tv[k]={});v[t]=(+v[t]||0)+2;USE.dirty=true}
  if(++USE.tick%30===0)useSave()},2000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')useSave()});

/* ---------- admin dashboard: users, time on the app, sponsor videos, games ---------- */
const DASH={rng:30,sport:'all',role:'all',q:'',sort:'time',dir:-1,show:20,use:null,loading:false,err:''};
/* v291: read every row, 1000 at a time (the server caps one request at 1000 rows, so big lists were cut short) */
async function admAll(id,pre){let all=[],i=0;for(;;){const {data,error}=await SB.from('docs').select('coll,data').eq('id',id).like('coll',pre+'%').range(i,i+999);if(error)throw error;all=all.concat(data||[]);if(!data||data.length<1000)break;i+=1000}return all}
async function dashLoad(){
  if(DASH.loading)return;DASH.loading=true;DASH.err='';
  try{
    if(ME.mode==='demo'){DASH.use={};DASH.ex={err:{},leagues:[]}}
    else{const out={},PRE=['data/users/','bb_data/users/'],got=await Promise.all(PRE.map(p=>admAll('usage',p)));for(let pi=0;pi<PRE.length;pi++){const pre=PRE[pi],data=got[pi];
        for(const r of data||[]){const uid=r.coll.slice(pre.length),sp=pre.startsWith('bb')?'bb':'fb',o=out[uid]||(out[uid]={days:{},ses:{},ads:{},sp:{},first:null,last:null,dev:null});o.sp[sp]=1;
          for(const f of ['days','ses','ads'])for(const [k,v] of Object.entries(r.data[f]||{})){o[f][k]=(o[f][k]||0)+(+v||0);(o.spd||(o.spd={}))[sp+k]=1}
          for(const f of ['as'])for(const [k,v] of Object.entries(r.data[f]||{})){(o[f]||(o[f]={}))[k]=(o[f][k]||0)+(+v||0)}
          for(const f of ['hr','ann'])for(const [k,v] of Object.entries(r.data[f]||{})){(o[f]||(o[f]={}))[k]=(o[f][k]||0)+(+v||0)}
          for(const f of ['tv','tc'])for(const [d,m] of Object.entries(r.data[f]||{})){const t=(o[f]||(o[f]={}))[d]||(o[f][d]={});for(const [tab,v] of Object.entries(m||{})){const key=(sp==='bb'?'bb|':'fb|')+tab;t[key]=(t[key]||0)+(+v||0)}}
          if(!o.first||r.data.first<o.first)o.first=r.data.first;if(!o.last||r.data.last>o.last)o.last=r.data.last;o.dev=r.data.dev||o.dev}}
      DASH.use=out;
      /* v539 (owner asked why everyone shows 0 visits): the server hides other people's usage rows without an error when it does not see an admin session, so say so instead of showing zeros */
      if(!Object.keys(out).length){let adm=null;try{adm=!!(await SB.rpc('is_admin')).data}catch(_){}
        DASH.err=adm===false?'Usage is hidden: the server no longer sees your admin unlock. Tap Lock admin, unlock again, then Refresh.':'The server sent back 0 usage rows (admin check: '+(adm===null?'failed':'ok')+'). Visits and time will show 0 until this is fixed.'}}
    DASH.ex=DASH.ex||{err:{},leagues:null,rem:[]};dashLoadExtra().then(()=>{if(UI.view==='admin'&&!ADMR.busy)render()}).catch(()=>{});
  }catch(e){DASH.err='Could not load usage. Your admin unlock may have timed out. Lock admin and unlock again.';DASH.use=DASH.use||{}}
  DASH.loading=false;if(UI.view==='admin'&&!ADMR.busy)render();
}

/* Dec 9 2026 (owner): reminders only this phone knows about, scheduled on the server (push_mine) so they arrive with the app closed.
   Free pack: 4pm Pacific on a day you haven't taken it yet. Streak (2+ days): 6pm on the day it would end, unless you already played. */
async function pushMineSync(){
  const t=TODAY(),tm=addDay(t,1),fr=invOf(ME.uid).fr||{},st=strOf(ME.uid),rows=[];
  const at=(d,hm)=>ptAtMs(d,hm),end=d=>ptAtMs(addDay(d,1),'00:00');
  const pd=fr.ad===t||NOW()>at(t,'16:00')?tm:t;
  rows.push({k:'pack',c:'daily',ti:'Free pack ready',bo:'Your free pack is waiting. Open it in the Shop.',at:at(pd,'16:00'),ex:end(pd)});
  const n=+st.n||0;
  if(n>=2&&(st.last===t||st.last===addDay(t,-1))){const sd=st.last===t?tm:t;
    if(NOW()<at(sd,'18:00')||sd===tm)rows.push({k:'streak',c:'daily',ti:'Keep your streak',bo:`Play today to keep your ${n+(st.last===t?1:0)}-day streak.`,at:at(sd,'18:00'),ex:end(sd)})}
  else rows.push({k:'streak',c:'daily'});
  const sig=JSON.stringify(rows.map(r=>[r.k,r.at]));if(localStorage.getItem('vs-pushme')===sig)return;
  const {error}=await SB.rpc('push_mine',{p_sport:FG_SPORT,p_rows:rows});if(!error)localStorage.setItem('vs-pushme',sig)}
