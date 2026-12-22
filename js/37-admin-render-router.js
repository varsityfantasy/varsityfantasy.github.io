document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-annx]');if(!b)return;try{localStorage.setItem('vs-ann-x',b.dataset.annx)}catch(_){}render()});

function dashCSV(){const D=dashData(),h=['name','email','role','school','joined','last_active','visits','seconds','sponsor_videos','sponsor_videos_all_time','opens_all_time','seconds_all_time','time_all_time'];
  const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',lines=[h.join(',')].concat(D.users.map(u=>[u.name,u.email,u.role,u.school,u.created_at,u.lastAct,u.s,u.t,u.a,u.adsAll,u.sAll,u.tAll,fmtExact(u.tAll)].map(q).join(',')));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));a.download='varsity-users-'+useDay()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-adtab]');if(b&&ME.admin){UI.adtab=b.dataset.adtab;render();return}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dash]');if(!t||t.tagName==='SELECT'||!ME.admin)return;const k=t.dataset.dash,v=t.dataset.v;
  if(k==='rng'){DASH.rng=v==='all'?'all':+v;DASH.show=20}else if(k==='sort'){if(DASH.sort===v)DASH.dir*=-1;else{DASH.sort=v;DASH.dir=['name','role','school'].includes(v)?1:-1}}
  else if(k==='more')DASH.show+=20;else if(k==='csv'){dashCSV();return}else if(k==='reload'){admRefresh();return}else return;
  /* v538 (owner): Show more / sort keep your place; render() rebuilds .adm-main, which scrolled it back to the top */
  const m0=document.querySelector('.adm-main'),y0=m0?m0.scrollTop:0,wy=window.scrollY;render();const m1=document.querySelector('.adm-main');if(m1&&k!=='rng')m1.scrollTop=y0;if(k!=='rng')window.scrollTo(0,wy)});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.dash||t.tagName!=='SELECT')return;DASH[t.dataset.dash]=t.value;DASH.show=20;render()});
document.addEventListener('input',e=>{if(e.target.id==='dash-q'){DASH.q=e.target.value;const pos=e.target.selectionStart;render();const f=$('#dash-q');if(f){f.focus();try{f.setSelectionRange(pos,pos)}catch(_){}}}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('tr[data-ad]'))e.target.click()});

/* ---------- admin: the people, the stat desk and the controls. Server-checked: only the admin accounts that entered the PIN can read or change anything here ---------- */
const ADMIN_NAMES=['ZH_VARSITY_ADMIN','AB_VARSITY_ADMIN'];
const AD={rows:null,loading:false,err:'',q:'',sel:null,busy:false};
/* v291: the admin data reloads itself: every time you open the console after a minute away, and every 60 s while it is on screen.
   Old numbers stay on screen while new ones load (no Loading… flash). Profiles are already live (subscribe). */
const ADMR={at:0,busy:false};
async function admRefresh(){if(ADMR.busy||!ME.admin)return;ADMR.busy=true;admSpin();
  try{const jobs=[dashLoad()];if(ME.mode!=='demo')jobs.push(adLoad());
    await Promise.all(jobs)}catch(_){}
  ADMR.at=Date.now();ADMR.busy=false;if(UI.view==='admin'&&ME.admin){const f=document.activeElement;if(!(f&&f.id==='dash-q')){const m0=document.querySelector('.adm-main'),y0=m0?m0.scrollTop:0;render();const m1=document.querySelector('.adm-main');if(m1)m1.scrollTop=y0}}}
/* v546: the dashboard refreshes itself every 30 s while it is on screen, so 'On now' stays current */
setInterval(()=>{try{if(UI.view==='admin'&&ME.admin&&ME.mode==='live'&&!document.hidden&&!ADMR.busy&&Date.now()-ADMR.at>29000&&['overview','users','schools'].includes(UI.admp||'overview')&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')&&!document.querySelector('.adm-sheet'))admRefresh()}catch(_){}},10000);
function admSpin(){document.querySelectorAll('[data-dash=reload]').forEach(b=>b.classList.add('spin'))}
setInterval(()=>{if(UI.view==='admin'&&ME.admin&&document.visibilityState==='visible'&&(UI.adtab||'dash')==='dash')admRefresh()},60000);
async function admRemove(id){const r=(AD.rows||[]).find(x=>x.uid===id),p=S.profiles[id]||{},who=p.name||(r&&r.email)||'this profile';
  if(r&&r.is_admin){say('Admin accounts can’t be removed here.');return}if(id===ME.uid){say('That’s your own account. Use Settings → Delete my account.');return}
  if(!confirm('Remove '+who+'?\n\nThis deletes their profile, stats, lineups, picks, tokens and login, and takes them out of their leagues. It cannot be undone.'))return;
  let ok=false;if(ME.mode==='demo')ok=true;
  else{try{const {error}=await SB.rpc('admin_remove_user',{p_uid:id});if(error)throw error;ok=true}catch(e){
    if(!r){try{await DB.doc('profiles/'+id).delete();ok=true}catch(_){}}
    if(!ok){say('Could not remove '+who+'. '+((e&&e.message)||'Try again.'));return}}}
  delete S.profiles[id];if(AD.rows)AD.rows=AD.rows.filter(x=>x.uid!==id);if(DASH.use)delete DASH.use[id];if(AD.sel===id)AD.sel=null;
  say(who+' removed');render();setTimeout(admRefresh,1500)}
async function adLoad(){
  if(!ME.admin||AD.loading||ME.mode==='demo')return;AD.loading=true;AD.err='';
  try{const {data,error}=await SB.rpc('admin_users');if(error)throw error;AD.rows=data||[]}
  catch(e){AD.err='Could not load accounts. Your admin unlock may have timed out. Lock admin and unlock again.';AD.rows=AD.rows||[]}
  AD.loading=false;if((UI.view==='admin'&&!ADMR.busy)||UI.view==='controls')render();
}
const adWhen=t=>t?new Date(t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'never';
/* emails of the people who said yes (profile.em) and confirmed their address; fb = football players only. Nobody else is ever in this list */
const admMails=fb=>[...new Set((AD.rows||[]).filter(r=>{const p=S.profiles[r.uid];return r.email&&r.confirmed&&p&&p.em&&(!fb||p.role==='player'&&(p.sport||'fb')==='fb')}).map(r=>r.email))];
function viewAdmin(){
  if(ME.mode==='demo'&&ME.admin&&AD.rows===null)AD.rows=[];
  if(!ME.uid||(ME.mode!=='live'&&ME.mode!=='demo'))return `<div class="head"><h2>Admin systems</h2><p>Log in, then use Settings → Admin log in.</p></div>`;
  if(!ME.admin)return `<div class="head"><h2>Admin systems</h2><p>Enter your admin account and PIN to unlock the admin tools.</p></div>
    <section class="card"><form id="ad-unlock" class="au-form"><label class="fld"><span>Admin PIN</span><input id="ad-pin" type="text" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="## - ## - ####" required></label><p class="au-err" id="ad-err" role="alert" hidden></p><button class="btn" type="submit">Continue</button></form></section>`;
  if(AD.rows===null)adLoad();
  const adTabs=`<button class="btn sm" data-adtab="dash">← Back to dashboard</button>`;
  if((UI.adtab||'dash')==='dash')return admHTML();
  const rows=(AD.rows||[]).map(r=>({...r,p:S.profiles[r.uid]||r.demo||null}));
  const q=AD.q.trim().toLowerCase();
  const list=rows.filter(r=>!q||[r.email,r.p&&r.p.name,r.p&&r.p.school,r.p&&r.p.role].join(' ').toLowerCase().includes(q));
  const sel=AD.sel&&rows.find(r=>r.uid===AD.sel);
  const leagues=u=>[...Object.values(S.groups),...Object.values(S.fgroups)].filter(g=>g&&g.members&&g.members[u]);
  const detail=sel?(()=>{const p=sel.p||{},lg=leagues(sel.uid),g=S.games[sel.uid],lines=g&&g.weeks?Object.keys(g.weeks).length:0;
    return `<section class="card"><div class="qh"><h3>${esc(p.name||'No profile yet')}${sel.is_admin?' <span class="ad-tag">Admin</span>':''}</h3><button class="btn sm ghost" data-ad="close">Close</button></div>
    <div class="ad-grid"><div><small>Email</small>${esc(sel.email||'none')}</div><div><small>Role</small>${esc(p.role||'none')}</div><div><small>School</small>${esc(p.school||'none')}</div><div><small>Position</small>${esc(p.pos||'none')}</div>
    <div><small>Joined</small>${adWhen(sel.created_at)}</div><div><small>Last log in</small>${adWhen(sel.last_sign_in_at)}</div><div><small>Email confirmed</small>${sel.confirmed?'Yes':'No'}</div><div><small>Leagues</small>${lg.length?esc(lg.map(x=>x.name||'League').join(', ')):'none'}</div><div><small>Stat weeks entered</small>${lines}</div>${(()=>{const u=(DASH.use||{})[sel.uid];if(!u)return '<div><small>App opens</small>'+(sel.last_sign_in_at?'1+ (not counted before Nov 16)':'0')+'</div><div><small>Total time on app</small>not recorded before Nov 16</div>';let t=0,n=0;for(const d in u.days)t+=+u.days[d]||0;for(const d in u.ses)n+=+u.ses[d]||0;return `<div><small>App opens</small>${n.toLocaleString()}</div><div><small>Total time on app</small>${fmtExact(t)}</div><div><small>Days used</small>${Object.keys(u.days).filter(d=>u.days[d]||u.ses[d]).length}</div>`})()}</div>${admWhere(sel.uid)}
    ${sel.uid!==(VA?VA.real:ME.uid)?`<div class="btns"><button class="btn sm" data-ad="viewas" data-id="${esc(sel.uid)}">View the app as ${esc(p.name||'this person')}</button></div><p class="muted">Opens the whole app exactly as they see it. It is view only, so nothing is changed on their account.</p>`:''}
    ${sel.p&&!sel.is_admin?`<div class="btns"><label class="fld" style="max-width:220px"><span>School</span><input id="ad-school" value="${esc(p.school||'')}"></label><button class="btn sm" data-ad="saveSchool" data-id="${esc(sel.uid)}">Save school</button></div>`:''}
    ${sel.is_admin||sel.uid===ME.uid?'':`<div class="btns"><button class="btn sm ghost" data-ad="remove" data-id="${esc(sel.uid)}">Remove this member</button></div><p class="muted">Removing deletes their profile, stats, lineups and login. It cannot be undone.</p>`}</section>`})():'';
  return `<div class="head"><h2>Admin systems</h2><p>Everyone with an account, the controls for the site, and view-as for any account. Only the two admin accounts can see this.</p></div>
  <div class="btns">${adTabs}<a class="btn sm" href="#desk">Stat desk and approvals</a><a class="btn sm" href="#controls">Admin controls</a><button class="btn sm ghost" data-ad="lock">Lock admin</button><button class="btn sm ghost" data-ad="reload">Refresh</button></div>
  ${detail}
  ${VA?'':`<section class="card"><div class="qh"><h3>Test the games</h3><span class="muted">Your account only</span></div><p class="muted">Wipe your own game progress so you can play it again from the start. Nobody else's hands, picks or tokens are touched.</p>
    <div class="btns"><button class="btn sm" data-ad="rstFc">Replay 5 Card Draw</button><button class="btn sm" data-ad="rstBets">Replay Pick ’em</button><button class="btn sm" data-ad="rstAts">Replay Player props</button><button class="btn sm ghost" data-ad="rstAll">Reset all three</button></div></section>`}
  <section class="card"><div class="qh"><h3>Accounts (${rows.length})</h3><label class="fld" style="max-width:260px"><input id="ad-q" type="search" placeholder="Search name, email, school" value="${esc(AD.q)}"></label></div>
    <div class="btns"><button class="btn sm" data-ad="mails">Copy emails: everyone who said yes (${admMails().length})</button><button class="btn sm" data-ad="mailsFb">Copy emails: football players who said yes (${admMails(1).length})</button></div>
    ${AD.err?`<p class="au-err">${esc(AD.err)}</p>`:''}${AD.rows===null?'<p class="muted">Loading…</p>':''}
    ${list.map(r=>`<button class="ad-row" data-ad="open" data-id="${esc(r.uid)}"><span><b>${esc((r.p&&r.p.name)||r.email||'Account')}${r.is_admin?' <span class="ad-tag">Admin</span>':''}</b><small>${esc(r.email||'')} · ${esc((r.p&&r.p.role)||'no profile')}${r.p&&r.p.school?' · '+esc(r.p.school):''}</small></span><span class="ad-meta">${r.confirmed?'':'Unconfirmed · '}${adWhen(r.created_at)}</span></button>`).join('')||'<p class="muted">No matches.</p>'}</section>`;
}
document.addEventListener('submit',async e=>{
  if(e.target.id!=='ad-unlock')return;e.preventDefault();
  const er=$('#ad-err'),btn=e.target.querySelector('button');btn.disabled=true;
  try{const pin=$('#ad-pin').value;const {data,error}=await SB.rpc('admin_verify_pin',{p_pin:pin});if(error)throw error;
    if(data==='ok'){AUTH.pin=pin;AUTH.step=2;AUTH.mode='admin';openAuth();btn.disabled=false;return}
    er.textContent=data==='locked'?'Too many wrong tries. Wait 15 minutes and try again.':data==='denied'?'This account is not an admin.':'Wrong PIN.';er.hidden=false}
  catch(_){er.textContent='Could not check the PIN. Try again.';er.hidden=false}
  btn.disabled=false;
});
document.addEventListener('input',e=>{if(e.target.id==='sim-q'){UI.simQ=e.target.value;const q=e.target.value.trim().toLowerCase();document.querySelectorAll('.sim-sc').forEach(b=>{b.hidden=!!q&&!b.dataset.n.includes(q)})}});
document.addEventListener('input',e=>{const t=e.target;if(t.classList&&t.classList.contains('sl-amt')){const room=+t.dataset.room||0;let v=Math.floor(+t.value);if(!(v>=1))v=0;UI.sl.stake=v;const w=document.getElementById('sl-win');if(w)w.textContent=tk(slipCalc(slipLegs()).win(Math.min(v,room)));const box=t.closest('.sl-bar');if(box){box.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.v===v)));const go=box.querySelector('[data-act="slGo"]');if(go)go.disabled=!(v>=1&&v<=room)}return}
  if(!t.classList||!t.classList.contains('bt-amt')||t.id==='sim-q')return;
  const room=+t.dataset.room||0;let v=Math.floor(+t.value);if(!(v>=1))v=0;const st=Math.min(v,room),B=({at:UI.at,pp:UI.pp})[t.dataset.k]||UI.pk,id=t.dataset.g;
  B[id]=Object.assign({},B[id],{stake:v||undefined});
  const w=t.closest('article').querySelector('.bt-go b');if(w)w.textContent=tk(st*(+t.dataset.o));
  t.closest('.bt-stk').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.v===v)))});
document.addEventListener('change',e=>{const t=e.target;if(t.classList&&t.classList.contains('sl-amt')){const room=+t.dataset.room||0;let v=Math.floor(+t.value);if(!(v>=1))v=1;if(v>room)v=Math.max(1,room);UI.sl.stake=v;t.value=v;const w=document.getElementById('sl-win');if(w)w.textContent=tk(slipCalc(slipLegs()).win(v));const box=t.closest('.sl-bar');if(box){box.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(+c.dataset.v===v)));const go=box.querySelector('[data-act="slGo"]');if(go)go.disabled=false}else render(true);return}
  if(!t.classList||!t.classList.contains('bt-amt')||t.id==='sim-q')return;   /* the 10-0 school search shares the bt-amt look: its blur used to run this wager handler, which redrew the list under your finger so the tap on a school was lost */
  const room=+t.dataset.room||0,B=({at:UI.at,pp:UI.pp})[t.dataset.k]||UI.pk,id=t.dataset.g;let v=Math.floor(+t.value);if(!(v>=1))v=1;if(v>room)v=Math.max(1,room);
  B[id]=Object.assign({},B[id],{stake:v});render()});
document.addEventListener('input',e=>{if(e.target.id==='ad-q'){AD.q=e.target.value;const pos=e.target.selectionStart;render();const f=$('#ad-q');if(f){f.focus();try{f.setSelectionRange(pos,pos)}catch(_){}}}});
document.addEventListener('click',async e=>{
  const t=e.target.closest&&e.target.closest('[data-ad]');if(!t||!ME.admin)return;
  const a=t.dataset.ad,id=t.dataset.id;
  if(a==='rm'){e.stopPropagation();admRemove(id);return}
  if(a==='remdone'){e.stopPropagation();remDone(t.dataset.coll,id);return}
  if(a==='open'){AD.sel=id;UI.adtab='accounts';render();window.scrollTo(0,0)}
  else if(a==='viewas'){const r=(AD.rows||[]).find(x=>x.uid===id),p=S.profiles[id];try{sessionStorage.setItem('varsity-viewas',JSON.stringify({uid:id,name:(p&&p.name)||(r&&r.email)||'this member'}))}catch(_){say('Could not start view-as.');return}location.hash='#league';location.reload()}
  else if(a==='close'){AD.sel=null;render()}
  else if(a==='mails'||a==='mailsFb'){const l=admMails(a==='mailsFb');if(!l.length){say('Nobody has said yes to emails yet.');return}copyText(l.join(', '),l.length+(l.length===1?' email':' emails')+' copied. Paste them in Bcc.')}
  else if(a==='reload'){AD.rows=null;render()}
  else if(a==='rstFc'||a==='rstBets'||a==='rstAts'||a==='rstAll'){
    if(VA||!ME.uid)return;const all=a==='rstAll',what=all?'all three games':a==='rstFc'?'5 Card Draw':a==='rstBets'?'Pick ’em':'Player props';
    if(!confirm('Reset your own '+what+'? Your hand, picks and tokens for it are cleared so you can replay. Other people are not affected.'))return;
    const nx={bets:(all||a==='rstBets')?{}:betsOf(ME.uid),fc:(all||a==='rstFc')?{}:fcDoc(ME.uid),ats:(all||a==='rstAts')?{}:atsOf(ME.uid),props:(all||a==='rstAts')?{}:propsOf(ME.uid),...(adOf(ME.uid).d?{ad:adOf(ME.uid)}:{}),...(Object.keys(rwOf(ME.uid)).length?{rw:rwOf(ME.uid)}:{}),...(Object.keys(lbtOf(ME.uid)).length?{lbt:lbtOf(ME.uid)}:{}),...(dlyOf(ME.uid).n?{dly:dlyOf(ME.uid)}:{}),...Object.fromEntries(['gft','gsn','bnd','bnd2','cup','bk','dt'].filter(k=>(S.picks[ME.uid]||{})[k]).map(k=>[k,S.picks[ME.uid][k]])),...((S.picks[ME.uid]||{}).inv?{inv:(S.picks[ME.uid]||{}).inv}:{})};
    if(await act(()=>setDoc('picks/'+ME.uid,nx),what+' reset. Play it again from the Play tab.')){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],nx);UI.pk={};UI.at={};UI.fcDeal=null;UI.fcAnim=null;render()}}
  else if(a==='lock'){try{await SB.rpc('admin_lock')}catch(_){}ME.admin=false;AD.rows=null;AD.sel=null;render()}
  else if(a==='saveSchool'){const v=$('#ad-school').value.trim();await act(()=>upsert('profiles/'+id,{school:v}),'School saved')}
  else if(a==='remove'){admRemove(id)}
});

/* ---------- render ---------- */
const VIEWS=['team','league','groups','games','minigames','simulate','me','account','scoring','admin','desk','controls','privacy','locker','shop','portal'];
const FIT_C={};   /* perf: fitted size per title, width and tab, so redraws skip the forced layout (measured again after fonts load) */
function fitTtl(){const e=document.getElementById('mastTtl');if(!e)return;const ok=!!(document.fonts&&document.fonts.status==='loaded'),k=e.textContent+'|'+innerWidth+'|'+document.body.dataset.view;
  if(ok&&k in FIT_C){if(e.style.fontSize!==FIT_C[k])e.style.fontSize=FIT_C[k];return}
  if(!e.offsetWidth)return;e.style.fontSize='';let f=parseFloat(getComputedStyle(e).fontSize),n=0;while(e.scrollWidth>e.clientWidth+1&&f>18&&n++<12){f-=1;e.style.fontSize=f+'px'}if(ok)FIT_C[k]=e.style.fontSize}
addEventListener('resize',()=>{try{fitTtl()}catch(_){}},{passive:true});
const TAB_ALIAS={fantasy:'groups',leagues:'groups',players:'league',stats:'league',play:'minigames',scores:'games'};
/* header title on phones: the tab you are on (5B) */
const TAB_TTL={groups:'Fantasy',league:'Players',minigames:'Play',simulate:'Play',games:'Scores',team:'Scores',me:'Me',account:'Me',locker:'Locker',shop:'Shop',portal:'Me',privacy:'Privacy'};
const viewOK=v=>VIEWS.includes(v)&&(v!=='team'||!!UI.team)&&(v!=='admin'||ME.admin)&&(v!=='desk'||canDesk())&&(v!=='controls'||ME.admin);
function bannerHTML(){
  const b=[];
  {const a=S.settings&&S.settings.ann;let x='';try{x=localStorage.getItem('vs-ann-x')||''}catch(_){}
   if(a&&a.id&&a.text&&(!a.until||+new Date(a.until)>Date.now())&&x!==a.id&&UI.view!=='admin')b.push(`<p class="note ann-note ${a.kind==='warn'?'warn':''}"><span class="pill">${a.kind==='warn'?'Heads up':'News'}</span><span>${esc(a.text)}</span><button class="btn sm ghost" data-annx="${esc(a.id)}" aria-label="Close announcement">✕</button></p>`)}
  /* no sign-up banners */
  if(ME.mode==='readonly'&&!VA)b.push(`<p class="note"><span class="pill pending">View only</span><span>You can look around. Ask the app’s owner for contributor access to join, enter stats or make leagues.</span></p>`);
  if(S.timeout&&!S.loaded.profiles)b.push(`<p class="note"><span class="pill pending">Slow</span><span>The league data is taking a while to load. What you see may be out of date.</span></p>`);
  const sample=!MP&&!S.settings.hideSample;
  if(sample)b.push(`<p class="note"><span class="pill pending">Sample</span><span>Sample players are made-up placeholders so the boards are never empty. Real players appear as they join.</span></p>`);
  return b.join('');
}
/* header ticker: the season's top stat lines, scrolling through the middle of the field */
let _tickRev=-1;
function tickLine(p,a,pg){const x=a.s||{},n=v=>pg?(Math.round((v||0)/(a.n||1)*10)/10).toLocaleString():Math.round(v||0).toLocaleString(),pos=p.pos;
  if(pos==='QB')return `${n(x.passYd)} pass yds · ${n((x.passTD||0)+(x.rushTD||0))} TD`;
  if(pos==='RB')return `${n(x.rushYd)} rush yds · ${n((x.rushTD||0)+(x.recTD||0))} TD`;
  if(pos==='WR'||pos==='TE')return `${n(x.rec)} rec · ${n(x.recYd)} yds · ${n(x.recTD)} TD`;
  if(pos==='K')return `${n(x.fgm)} FG · ${n(x.xpm)} XP`;
  return `${n(x.tkl)} tkl · ${n(x.sack)} sacks${x.dInt?' · '+n(x.dInt)+' INT':''}`}
function updateTicker(){
  const el=document.getElementById('mast-tick');if(!el||_tickRev===_rev)return;_tickRev=_rev;
  let list=[];try{list=players().map(p=>({p,a:agg(p,'season')})).filter(x=>x.a.n>0&&!x.p.sample).sort((a,b)=>b.a.v-a.a.v).slice(0,16)}catch(_){}
  if(!list.length){el.innerHTML='';return}
  const item=x=>`<span class="mt-i">${T10W(x.p,`<b>${esc(x.p.name)}</b>`)}<small>${esc(x.p.school)} · ${esc(x.p.pos)}</small><em>${f1(x.a.v)} pts</em><small>${esc(tickLine(x.p,x.a))}</small></span>`;
  const h=list.map(item).join('');
  el.innerHTML=`<div class="mt-track" style="--tk:${Math.max(40,list.length*6)}s">${h}${h}</div>`;
}
function updateVA(){
  let b=document.getElementById('va-bar');
  if(!VA){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='va-bar';document.body.appendChild(b)}
  b.innerHTML='<span><b>Viewing as '+esc(VA.name)+'</b> · view only</span><button type="button" id="va-exit">Exit</button>';
}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#va-exit')){try{sessionStorage.removeItem('varsity-viewas')}catch(_){}location.hash='#admin';location.reload()}});
function chrome(v){
  try{wrTop()}catch(_){}   /* Wrapped top banner: every redraw, including the quick ones that skip #main */
  document.body.dataset.view=v;
  updateTicker();updateVA();

  {const cur=v==='team'?'games':v==='simulate'?'minigames':v==='locker'||v==='shop'||v==='account'||v==='portal'?'me':v;document.querySelectorAll('.tabs a').forEach(a=>{a.removeAttribute('aria-current');if(a.getAttribute('href')==='#'+cur)a.setAttribute('aria-current','page')})}
  {const t=TAB_TTL[v]||'Varsity';document.querySelectorAll('#mastTtl,.mm-brand b').forEach(e=>{if(e.textContent!==t)e.textContent=t});fitTtl()}
  
  const n=computeNotes().length,bc=$('#bcount');if(bc){bc.textContent=n;bc.hidden=!n}try{ntPush()}catch(_){}
  const wk=$('#wk');if(wk)wk.textContent=WKL(CALW());
  const wk2=$('#wk2');if(wk2)wk2.textContent=WKL(CALW());
  /* tokens + Shop in the header on every tab (v258) */
  try{const on=!!(ME.uid&&ME.mode!=='guest'),h=on?coinIc(ME.uid)+'<b>'+(S.picks&&S.picks[ME.uid]?Math.round(bank(ME.uid)).toLocaleString():'<i class="tk-wait" aria-label="Loading tokens">···</i>')+'</b>':'';   /* owner Dec 8: no placeholder balance before the account loads */
    document.querySelectorAll('.hdr-tk').forEach(e=>{e.hidden=!on});document.querySelectorAll('.hdr-tokn').forEach(e=>{if(e.innerHTML!==h)e.innerHTML=h});
    document.querySelectorAll('.hdr-shop').forEach(a=>a.classList.toggle('on',v==='shop'));   /* owner Dec 8: packs open in the Locker, so only the Locker button gets the gold dot */
    const lc=lkCount();document.querySelectorAll('.hdr-lkb').forEach(a=>{a.classList.toggle('on',v==='locker');const d=a.querySelector('.hdr-dot');if(d)d.hidden=!lc;a.setAttribute('aria-label','My Locker'+(lc?', '+lc+' waiting':''))});document.querySelectorAll('.tabs .tab-dot').forEach(d=>{d.hidden=!lc});{const me=document.querySelector('.tabs a[data-tab="me"]');if(me)me.setAttribute('aria-label','Me'+(lc?', '+lc+' new in your Locker':''))}}catch(_){}
  const bn=$('#banner');if(bn)bn.innerHTML=bannerHTML();
  infoIcons();
}
/* While the opening animation plays, the app waits to draw itself: building the whole player list at the same moment makes the animation stutter.
   The intro calls releaseHold() as it ends, and a timer releases it anyway if the intro never does. */
let HOLD=(()=>{try{return !matchMedia('(prefers-reduced-motion: reduce)').matches&&!!document.getElementById('intro')&&!!document.createElement('i').animate}catch(_){return false}})();
window.releaseHold=()=>{if(!HOLD)return;HOLD=false;try{render()}catch(_){}};
setTimeout(()=>window.releaseHold(),9000);
/* background refreshes (live data, the 20 s backstop) call render(true): when the page would come out exactly the same, the
   DOM is left alone, so a scroll in progress is not interrupted and nothing rebuilds under your finger */
let LAST_HTML='',LAST_V='';
function render(bg){
  if(HOLD)return;
  try{cosApplyRoot()}catch(_){}
  T10S=null;POTW_C=null;
  if(location.hash==='#simulate'){UI.mtab='sim';history.replaceState(null,'','#minigames')}
  const V={portal:viewPortal,shop:viewShop,locker:viewLocker,team:viewTeam,league:viewLeague,groups:viewGroups,games:viewGames,minigames:viewMini,simulate:viewSim,me:viewMeAll,account:viewAccount,desk:viewDesk,controls:viewControls,scoring:viewScoring,privacy:viewPrivacy,admin:viewAdmin};
  let v=UI.view;
  const html=V[v]();
  if(bg===true&&html===LAST_HTML&&v===LAST_V){chrome(v);try{dxMount()}catch(_){}return}
  LAST_HTML=html;LAST_V=v;
  /* redraws keep your place (10-0 respins used to jump the page up ~60 px: the description line showed for a moment, then folded away) */
  const y0=scrollY,cr0=document.querySelector('#main .lk-catrow'),crx=cr0?cr0.scrollLeft:-1;
  $('#main').innerHTML=html;
  document.body.classList.toggle('t2-lock',!!document.querySelector('#main .t2-sheet'));document.body.classList.toggle('t2-cb',!!document.querySelector('#main .t2-cbar'));
  {const cb=document.querySelector('#main .t2-cbar'),cc=document.getElementById('compare');if(cb&&cc&&window.IntersectionObserver){if(window.__t2io)__t2io.disconnect();window.__t2io=new IntersectionObserver(es=>es.forEach(x=>cb.classList.toggle('off',x.isIntersecting)),{rootMargin:'0px 0px -120px 0px'});__t2io.observe(cc)}}
  infoIcons();   /* fold the page description behind its "i" now, not after the browser has laid the page out with it showing */
  if(scrollY!==y0)window.scrollTo(0,y0);
  const cl=document.getElementById('chat-log');if(cl)cl.scrollTop=cl.scrollHeight;
  /* week chip rows open scrolled to the selected week (the current week by default), not to Week 1 */
  /* the Locker's category row keeps its sideways position when you pick a category (it used to snap back to the first chip), and the chosen chip is kept in view */
  {const c=document.querySelector('#main .lk-catrow');if(c){if(crx>=0)c.scrollLeft=crx;const p=c.querySelector('[aria-pressed="true"]');if(p){const L=p.offsetLeft-c.offsetLeft;if(L<c.scrollLeft||L+p.offsetWidth>c.scrollLeft+c.clientWidth)c.scrollLeft=Math.max(0,L-(c.clientWidth-p.offsetWidth)/2)}}}
  document.querySelectorAll('#main .br').forEach(b=>{const c=b.querySelector('.br-col.cur');if(c&&b.scrollWidth>b.clientWidth)b.scrollLeft=c.offsetLeft-b.firstElementChild.offsetLeft});
  try{fadeCue()}catch(_){}
  document.querySelectorAll('#main .gm-wks,#main .wks,#main .gm-tabs').forEach(c=>{const b=c.querySelector('[aria-pressed="true"]');if(b&&c.scrollWidth>c.clientWidth)c.scrollLeft=Math.max(0,b.offsetLeft-c.offsetLeft-(c.clientWidth-b.offsetWidth)/2)});
  if(v==='minigames'&&ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'){try{if(UI.mtab==='picks')lkMarkSeen('pk');else if(UI.mtab==='props'||UI.mtab==='spread')lkMarkSeen('pp')}catch(_){}}
  chrome(v);
  try{bhMount()}catch(_){}
  try{dxMount()}catch(e){console.error(e)}
}
const typing=()=>{const a=document.activeElement;return a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)&&($('#main').contains(a))};
let rq=false,dirty=false,gateChecked=false;
const browsing=()=>{try{return localStorage.getItem('gf-browse')==='1'}catch(_){return false}};
/* viewers can look at everything; joining is needed to play */
function needJoin(what){if(myProfile())return false;openGate();return true}
function touch(){
  _rev++;
  if(ME.early){if(!rq){rq=true;requestAnimationFrame(()=>{rq=false;render(true)})}return}   /* v-quick: account shown from the saved copy: redraw only, no claims or writes yet */
  maybeInitSeen();stWatchNew();rwClaim();try{refClaim()}catch(_){}try{wrLinkRun()}catch(_){}try{pushSync()}catch(_){}try{lbTokClaim()}catch(_){}try{lgClaim()}catch(_){}try{banCheck()}catch(_){}try{pcSync()}catch(_){}try{if(ME.admin&&AD.rows===null&&!AD.loading)adLoad();if(ME.admin&&DASH.use===null&&!DASH.loading)dashLoad()}catch(_){}try{secLand()}catch(_){}try{profileFix()}catch(_){}if(window.__pfx===1&&!(myProfile()||{}).fx)return;try{redoCheck()}catch(_){}if(window.__redo)return;try{landCheck()}catch(_){}try{phMaybe()}catch(_){}try{setupCheck()}catch(_){}if(!window.__landGo&&!mustSetup()){try{tutMaybe()}catch(_){}if(!window.__tutOpen){try{giftPopup()}catch(_){}try{anPopup()}catch(_){}try{annPopup()}catch(_){}try{tpPromoMaybe()}catch(_){}try{spRevoke()}catch(_){}try{cardFix()}catch(_){}try{wpMaybe()}catch(_){}}}if(!window.__tutOpen){try{pushAskMaybe()}catch(_){}}try{bndClaim()}catch(_){}
  if(ME.mode==='guest'){if(AUTH.mode==='admin'&&!AUTH.step)AUTH.mode='in';guestGate()}
  if(!gateChecked&&S.loaded.profiles){gateChecked=true;if((ME.mode==='demo'&&!browsing()||ME.mode==='live')&&!myProfile())openGate()}
  if(rq)return;rq=true;
  /* a refresh that lands mid-swipe waits until the finger is up and the page has stopped scrolling */
  const go=()=>{if(FINGER||Date.now()-LASTSCROLL<350){setTimeout(go,250);return}
    rq=false;let v=UI.view;chrome(v);if(document.querySelector('.hbx,.vbx')){dirty=true;return}   /* v468: no page rebuild behind a running Hoops Battle: the game iframe shares this thread, so a rebuild froze the match for a moment (flushed in hbOpen's done) */
    if(typing()){if(document.activeElement.id==='chat-in')refreshChat();dirty=true;return}render(true);if($('#drawer')&&!$('#drawer').hidden)refreshDrawer()};
  requestAnimationFrame(go);
}
let FINGER=false,LASTSCROLL=0;
addEventListener('touchstart',()=>{FINGER=true},{passive:true,capture:true});
['touchend','touchcancel'].forEach(t=>addEventListener(t,()=>{FINGER=false},{passive:true,capture:true}));
addEventListener('scroll',()=>{LASTSCROLL=Date.now()},{passive:true,capture:true});
let pdown=false,pup=0;['pointerdown'].forEach(t=>document.addEventListener(t,()=>{pdown=true},true));['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{pdown=false;pup=Date.now()},true));
/* a redraw that was held back while typing waits until a tap or click in progress has finished (and 450 ms after the finger lifts, because the click arrives just after), so the tap is not lost: tapping a school after searching in 10-0 used to rebuild the list under your finger */
document.addEventListener('focusout',()=>{if(dirty){const go=()=>{if(pdown||Date.now()-pup<450){setTimeout(go,80);return}if(!typing()){dirty=false;render()}};setTimeout(go,60)}});
/* the unlocked admin console is left only through its Exit button: Back, swipe-back and other links put you back on #admin */
let ADM_LEAVE=false;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-admexit]'))ADM_LEAVE=true},true);
function route(){
  let v=location.hash.slice(1);if(v==='hub')v='me';
  /* 5B tab names: #fantasy, #players, #play, #scores open the same views as the old #groups, #league, #minigames, #games (old links keep working) */
  {const al=TAB_ALIAS[v];if(al){v=al;try{history.replaceState(null,'','#'+al)}catch(_){}}}
  if(UI.view==='admin'&&ME.admin&&v!=='admin'&&v!=='desk'&&v!=='controls'&&!ADM_LEAVE){try{history.pushState(null,'','#admin')}catch(_){location.hash='admin'}return}
  ADM_LEAVE=false;
  if(v==='props'){UI.mtab='props';v='minigames';try{history.replaceState(null,'','#minigames')}catch(_){}}   /* 'Switch to Basketball' on paused football props lands on basketball player props */
  if(v.startsWith('join=')){UI.joinCode=decodeURIComponent(v.slice(5)).toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,12);v='groups';try{history.replaceState(null,'','#groups')}catch(_){};if(UI.joinCode){try{localStorage.setItem('vs-invite',JSON.stringify({c:UI.joinCode,at:Date.now()}))}catch(_){}if(typeof runInvite==='function')runInvite()}}
  if(v.startsWith('team/')){try{UI.team=decodeURIComponent(v.slice(5))}catch(_){UI.team=''}v='team'}
  UI.view=viewOK(v)?v:'groups';
  SHEET=false;closePlayer();closeNotes();{const sp=document.querySelector('.shp');if(sp)sp.remove()}   /* a share-card preview never follows you to another tab */
  render();window.scrollTo(0,0);guestGate();
}
