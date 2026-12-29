/* safety (App Store 1.2): report, block, photo approval. Server side: tools/sql/safety.sql, tools/sql/safety_alerts.sql */
const SAFE={uid:'',blocked:new Set(),pending:false,queue:null,reports:null,adm:false,got:0,res:null,chkAt:0};
const safeOn=()=>ME.mode==='live'&&!!ME.uid&&!!SB&&!VA;
const isBlocked=u=>SAFE.blocked.has(u);
const blockedPhoto=ph=>SAFE.blocked.size>0&&[...SAFE.blocked].some(u=>S.profiles[u]&&S.profiles[u].photo===ph);
async function safeLoad(){
  if(!safeOn()||SAFE.uid===ME.uid)return;SAFE.uid=ME.uid;SAFE.queue=SAFE.reports=SAFE.res=null;
  const [b,q]=await Promise.all([SB.from('user_blocks').select('blocked').eq('blocker',ME.uid),SB.from('photo_queue').select('uid').eq('uid',ME.uid)]);
  if(b.error||q.error){SAFE.uid='';return}
  SAFE.blocked=new Set((b.data||[]).map(r=>r.blocked));SAFE.pending=(q.data||[]).length>0;if(SAFE.blocked.size||SAFE.pending)render(true);safePhoto()}
/* the admin's answer on your photo: a note in the bell (the phone alert comes from photo_review on the server) */
async function safePhoto(){if(!safeOn())return;const u=ME.uid;SAFE.chkAt=NOW();
  const [r,q]=await Promise.all([SB.from('photo_results').select('ok,chk,at').eq('uid',u),SB.from('photo_queue').select('uid').eq('uid',u)]);
  if(r.error||q.error||u!==ME.uid)return;const x=(r.data||[])[0]||null,w=(q.data||[]).length>0;
  if(w===SAFE.pending&&(x&&x.at)===(SAFE.res&&SAFE.res.at))return;SAFE.res=x;SAFE.pending=w;render(true)}
/* sent a photo and came back to the app: look for the answer (at most once a minute) */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SAFE.pending&&NOW()-SAFE.chkAt>6e4)safePhoto().catch(()=>{})});
function safePhNote(at){const x=SAFE.res,t=x?Date.parse(x.at)||0:0;if(!x||SAFE.pending||!safeOn()||t<=at)return [];
  return [x.ok?{t,k:'up',text:'Your photo is approved. It’s on your profile now'+(x.chk?', and you have the blue check.':'.')}:{t,k:'dn',text:'Your photo wasn’t approved. Try a clear photo of just you.'}]}
const safeColl=c=>(FG_SPORT==='bb'?'bb_':'')+c;
function safeReport(uid,kind,ref,excerpt){
  confirmBox('Report this?','Varsity reviews reports and removes content that breaks the rules.','Report',async()=>{
    const {error}=await SB.from('content_reports').insert({target_uid:uid,kind,ref:ref||null,excerpt:String(excerpt||'').slice(0,500)});
    say(!error?'Reported. Thank you.':error.code==='23505'?'You already reported this. We will review it.':error.code==='22023'?'That is already gone.':'Could not send the report. Try again.')})}
function safeBlock(uid){
  confirmBox('Block '+nm(uid)+'?','You will no longer see their photo, messages, notes or trade offers. You can unblock them from the menu.','Block',async()=>{
    const {error}=await SB.from('user_blocks').upsert({blocker:ME.uid,blocked:uid});
    if(error){say('Could not block. Try again.');return}
    SAFE.blocked.add(uid);say('Blocked');refreshChat();render(true)})}
/* the account behind a player card: its own profile, or the profile that claimed this roster player */
function safeUidOf(p){if(p.uid)return p.uid;players();const h=Object.entries(_pl.pal||{}).find(([,v])=>v[0].key===p.key);return h?h[0]:''}
const safeBtns=(uid,kind,ref)=>`<button type="button" class="ch-x" data-safe="report" data-uid="${esc(uid)}" data-kind="${kind}" data-ref="${esc(ref||'')}">Report</button><button type="button" class="ch-x" data-safe="block" data-uid="${esc(uid)}">Block</button>`;
const safeRep=(uid,kind,ref)=>safeOn()&&uid&&uid!==ME.uid?`<button type="button" class="ch-x" data-safe="report" data-uid="${esc(uid)}" data-kind="${kind}" data-ref="${esc(ref)}">Report</button>`:'';
const safeLeague=g=>safeRep(g.ownerId,'league',safeColl('groups')+'/'+g.id);
/* gifts as you should see them: no note from somebody you blocked */
const safeGift=x=>x.m&&isBlocked(x.from)?Object.assign({},x,{m:''}):x;
const _safeDrawer=drawerHTML;
drawerHTML=function(p){const h=_safeDrawer(p);if(!safeOn())return h;const u=safeUidOf(p);if(!u||u===ME.uid)return h;
  return h.replace(/<\/aside>\s*$/,`<div class="btns">${safeBtns(u,'profile',p.key)}</div></aside>`)};
function safeBlockedList(){
  if(!SAFE.blocked.size){say('You have not blocked anyone');return}
  const u=[...SAFE.blocked][0];
  confirmBox('Unblock '+nm(u)+'?',SAFE.blocked.size>1?'Open this again to unblock the others.':'You will see their photo, messages, notes and trade offers again.','Unblock',async()=>{
    const {error}=await SB.from('user_blocks').delete().eq('blocker',ME.uid).eq('blocked',u);
    if(error){say('Could not unblock. Try again.');return}
    SAFE.blocked.delete(u);say('Unblocked');refreshChat();render(true)})}
/* admin: photos waiting and open reports */
async function safeAdmLoad(){
  SAFE.queue=SAFE.queue||[];SAFE.reports=SAFE.reports||[];
  const [q,r,l]=await Promise.all([SB.from('photo_queue').select('*').order('created_at'),SB.from('content_reports').select('*').is('resolved_at',null).order('created_at'),
    SB.from('photo_log').select('id,uid,photo,result,reason,decided_at').order('decided_at',{ascending:false}).limit(200)]);
  if(q.error||r.error){say('Could not load reports');return}
  SAFE.queue=q.data||[];SAFE.reports=r.data||[];SAFE.log=l.error?[]:l.data||[];SAFE.got=1;render(true)}
/* an admin who isn't on the dashboard: look every 10 minutes, and show what waits in the bell */
function safeAdmWatch(){if(SAFE.adm||!ME.admin||!safeOn())return;SAFE.adm=true;safeAdmLoad();setInterval(()=>{if(ME.admin&&safeOn()&&!document.hidden)safeAdmLoad()},6e5)}
function safeAdmNote(at){const q=SAFE.queue||[],r=SAFE.reports||[];if(!ME.admin||!(q.length+r.length))return [];
  const t=Math.max(...[...q,...r].map(x=>Date.parse(x.created_at)||0)),p=[r.length&&r.length+(r.length===1?' report':' reports'),q.length&&q.length+(q.length===1?' photo':' photos')].filter(Boolean).join(' and ');
  return t>at?[{t,k:'dn',text:p+' waiting for an admin. Review within 24 hours on the admin dashboard.'}]:[]}
const SAFE_K={chat:['Chat','Delete message'],league:['League','Clear name and notice'],gift:['Gift note','Remove note'],profile:['Profile','Remove photo']};
/* the dashboard's Photos & reports page (it used to sit above the dashboard, which covers the whole screen, so nobody could see it) */
function safeAdmHTML(){
  if(!safeOn()||!ME.admin)return '<div class="adm-card"><p class="adm-mut">Photos and reports show here on the live site.</p></div>';if(SAFE.queue===null)safeAdmLoad();
  const q=SAFE.queue||[],r=SAFE.reports||[],ld=!SAFE.got,who=u=>{const p=S.profiles[u]||{};return `<b>${esc(nm(u))}</b><small>${esc([p.role==='player'?p.posLabel||'Player':p.role==='fan'?'Fan':'',p.school].filter(Boolean).join(', '))}</small>`};
  const chk=u=>{const c=claimOf(S.profiles[u]);return c==='yes'?'<span class="adm-pill g">Gets the blue check</span>':c==='no'?'<span class="adm-pill o">Matches no player, no check</span>':''};
  /* a player in another section: load it, so the page can say whether they get the check */
  q.forEach(x=>{const p=S.profiles[x.uid],sc=p&&prSec(p);if(!p||sc===HOME_SEC||_admSec.has(sc)||(p.sport||'fb')!==FG_SPORT||claimOf(p))return;_admSec.add(sc);wrLoad(p).then(()=>render(true)).catch(()=>{})});
  return `<div class="adm-card adm-rv"><div class="adm-ch"><h3>Photos to approve</h3><button class="adm-btn" data-safe="reload">Refresh</button></div>
  ${q.map(x=>`<div class="adm-rvr">${photoOk(x.photo)?`<img src="${x.photo}" alt="Photo waiting for approval">`:'<i class="adm-rvx">No picture</i>'}<div>${who(x.uid)}<small>Sent ${admAgo(x.created_at)}</small>${x.status==='flagged'?`<span class="adm-pill r">${esc(x.reason||'Flagged')}</span>`:'<span class="adm-pill x">Being checked</span>'}${chk(x.uid)}</div><div class="adm-rvb"><button class="adm-btn ok" data-safe="ok" data-uid="${esc(x.uid)}">Approve</button><button class="adm-btn red" data-safe="no" data-uid="${esc(x.uid)}">Reject</button></div></div>`).join('')||`<p class="adm-mut">${ld?'Loading…':'No photos are waiting.'}</p>`}</div>
  <div class="adm-card adm-rv"><div class="adm-ch"><h3>Reports</h3></div>
  ${r.map(x=>{const K=SAFE_K[x.kind]||SAFE_K.profile;return `<div class="adm-rvr"><div>${who(x.target_uid)}<p>${K[0]}${x.excerpt?': “'+esc(x.excerpt)+'”':''}</p></div><div class="adm-rvb"><button class="adm-btn red" data-safe="remove" data-id="${x.id}">${K[1]}</button>${x.kind==='profile'?`<button class="adm-btn red" data-safe="rename" data-id="${x.id}">Remove name</button>`:''}<button class="adm-btn" data-ad="open" data-id="${esc(x.target_uid)}">Open account</button><button class="adm-btn" data-safe="dismiss" data-id="${x.id}">Dismiss</button></div></div>`}).join('')||`<p class="adm-mut">${ld?'Loading…':'No open reports.'}</p>`}</div>`}
/* the dashboard's Photo log page: every photo decision (automatic or admin) with the photo, newest first */
function safePhotoLogHTML(){
  if(!safeOn()||!ME.admin)return '<div class="adm-card"><p class="adm-mut">The photo log shows here on the live site.</p></div>';if(SAFE.queue===null)safeAdmLoad();
  const L=SAFE.log||[],ld=!SAFE.got,who=u=>{const p=S.profiles[u]||{};return `<b>${esc(nm(u))}</b><small>${esc([p.role==='player'?p.posLabel||'Player':p.role==='fan'?'Fan':'',p.school].filter(Boolean).join(', '))}</small>`};
  return `<div class="adm-card adm-rv"><div class="adm-ch"><h3>All photos (${L.length})</h3><button class="adm-btn" data-safe="reload">Refresh</button></div>
  <p class="adm-mut">${['approved','flagged','admin approved','admin rejected'].map(k=>`${L.filter(x=>x.result===k).length} ${k==='approved'?'approved automatically':k==='flagged'?'flagged for you':k}`).join(' · ')}</p>
  ${L.map(x=>{const ok=/approved$/.test(x.result),live=ok&&(S.profiles[x.uid]||{}).photo===x.photo;return `<div class="adm-rvr">${photoOk(x.photo)?`<img src="${x.photo}" alt="Profile photo">`:'<i class="adm-rvx">No picture</i>'}<div>${who(x.uid)}<small>${esc(x.result==='approved'?'Approved automatically':x.result==='flagged'?'Flagged':x.result==='admin approved'?'Approved by an admin':'Rejected by an admin')} ${admAgo(x.decided_at)}</small><span class="adm-pill ${ok?'g':'r'}">${esc(ok?'Live':x.reason||'Not live')}</span></div>${live?`<div class="adm-rvb"><button class="adm-btn red" data-safe="unphoto" data-uid="${esc(x.uid)}">Remove photo</button></div>`:''}</div>`}).join('')||`<p class="adm-mut">${ld?'Loading…':'No photo decisions yet.'}</p>`}</div>
`}
async function safeAdmAct(a,d){
  let res={};
  if(a==='ok'||a==='no')res=await SB.rpc('photo_review',{p_uid:d.uid,p_ok:a==='ok',p_chk:claimOf(S.profiles[d.uid])==='yes'});
  else if(a==='unphoto'){res=await SB.rpc('mod_remove_photo',{p_uid:d.uid});if(!res.error&&S.profiles[d.uid])delete S.profiles[d.uid].photo}
  else{const x=(SAFE.reports||[]).find(r=>String(r.id)===d.id);if(!x)return;
    const [c,g,m]=String(x.ref||'').split('/');
    if(a==='rename')res=await SB.rpc('mod_clear',{p_what:'name',p_coll:'profiles',p_id:x.target_uid});
    else if(a==='remove')res=await(x.kind==='chat'?SB.rpc('mod_delete_chat',{p_coll:c,p_group:g,p_msg:m}):x.kind==='profile'?SB.rpc('mod_remove_photo',{p_uid:x.target_uid}):SB.rpc('mod_clear',{p_what:x.kind,p_coll:c,p_id:g,p_key:m||null}));
    if(!res.error)res=await SB.from('content_reports').update({resolved_at:new Date().toISOString()}).eq('id',x.id)}
  if(res.error){say('That did not work. Try again.');return}
  if(a==='ok'||a==='no')SAFE.queue=(SAFE.queue||[]).filter(x=>x.uid!==d.uid);
  say(a==='ok'?'Photo approved. They get a message.':a==='no'?'Photo rejected. They get a message.':a==='unphoto'?'Photo removed.':'Done');render(true);safeAdmLoad()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-safe]');if(!b)return;e.preventDefault();e.stopPropagation();
  const d=b.dataset,a=d.safe;
  if(a==='report'){const g=curGroup(),m=d.kind==='chat'&&g&&g.chat&&g.chat[d.ref];
    safeReport(d.uid,d.kind,d.kind==='chat'&&g?[safeColl('groups'),g.id,d.ref].join('/'):d.ref,m?m.t:'')}
  else if(a==='block')safeBlock(d.uid);
  else if(a==='reload')safeAdmLoad();
  else safeAdmAct(a,d)},true);
const _safeChrome=chrome;
chrome=function(v){safeLoad();safeAdmWatch();return _safeChrome(v)};
