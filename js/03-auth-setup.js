const secState=id=>SECP[id]?'ready':SBR.err['wk:'+id]?'none':'loading';
const secByKey=k=>{if(typeof k!=='string'||k[0]!=='x')return undefined;for(const id in SECP){const p=SECP[id].map[k];if(p)return p}return undefined};
const secT10=sc=>{const S_=SECP[sc];if(!S_)return new Set();if(!S_.t10)S_.t10=new Set(S_.list.map(x=>({k:x.key,v:agg(x,'season')})).filter(x=>x.v.n>0).sort((a,b)=>b.v.v-a.v.v).slice(0,10).map(x=>x.k));return S_.t10};
function secPOTW(sc){const S_=SECP[sc];if(!S_||S_.tot)return{w:0,list:[]};if(!S_.potw||S_.potw.d!==TODAY()){let w=0,w2=0;const lim=potwLim();S_.list.forEach(p=>p.games.forEach((g,i)=>{if(g&&g.stat&&!g.zero){if(i+1>w2)w2=i+1;if(i+1<=lim&&i+1>w)w=i+1}}));if(!w)w=w2;
  S_.potw={d:TODAY(),w,list:w?S_.list.map(p=>{const g=p.games[w-1];return g&&g.stat?{p,v:pts(g.stat)}:null}).filter(Boolean).sort((a,b)=>b.v-a.v).slice(0,3):[]}}return S_.potw}
/* the section whose players the Players / Stats tabs are showing ('' = San Diego and "All sections") */
const vsec=()=>UI.psec&&UI.psec!=='ALL'&&UI.psec!==HOME_SEC&&SECP[UI.psec]?UI.psec:'';
const vpl=()=>{const sc=vsec();return sc?SECP[sc].list:players()};
/* a section player by name + school (+ position): links rows built from players.json to their full card */
const secFind=(sc,n,sch,pos)=>{const S_=SECP[sc];if(!S_)return null;if(!S_.ns){S_.ns={};S_.list.forEach(p=>{const k=p.name+'|'+p.school;(S_.ns[k]=S_.ns[k]||[]).push(p)})}const L=S_.ns[n+'|'+sch]||[];return L.find(p=>p.pos===pos)||L[0]||null};
const secRank=sc=>{const S_=SECP[sc];if(!S_)return{};if(!S_.rank){S_.rank={};S_.list.map(p=>({p,a:agg(p,'season')})).filter(x=>x.a.n>0).sort((x,y)=>y.a.v-x.a.v).forEach((x,i)=>{S_.rank[x.p.key]=i+1})}return S_.rank};
const sbSecNow=()=>UI.view==='games'?UI.sb:(UI.psec==='ALL'?allSec():UI.psec);
const sampleP=RAW.map((r,i)=>({key:'s'+i,name:r[0],school:r[1],pos:r[2],sub:['CB','S'].includes(r[3])?'DB':(r[3]||r[2]),sample:true,games:[]}));
sampleP.forEach((p,i)=>{
  const r=rng(i*7919+101),t=.75+r()*.6,bye=1+hash(p.school)%9;
  for(let w=1;w<=9;w++)p.games.push(w===bye?null:{stat:gen(p.pos,r,t),ver:'sample'});
  p.games.push(null);
});

/* ---------- data layer ---------- */
function memDb(){
  const store=new Map(),subs=[];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const parent=p=>p.split('/').slice(0,-1).join('/');
  const meta={fromCache:false,hasPendingWrites:false};
  const snap=p=>{const d=store.get(p);return{id:p.split('/').pop(),exists:d!==undefined,data:()=>d===undefined?undefined:clone(d),metadata:meta}};
  const qsnap=(c,fl)=>{const docs=[...store.keys()].filter(k=>parent(k)===c).sort().map(snap).filter(d=>fl.every(f=>f(d.data())));return{docs,size:docs.length,empty:!docs.length,metadata:meta}};
  const fire=()=>subs.slice().forEach(s=>s.run());
  const merge=(a,b)=>{for(const k of Object.keys(b)){const v=b[k];if(v&&typeof v==='object'&&!Array.isArray(v)){a[k]=merge(a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])?a[k]:{},v)}else a[k]=v}return a};
  const listen=run=>{const s={run};subs.push(s);setTimeout(run,0);return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}};
  const rid=()=>Math.random().toString(36).slice(2,10);
  function doc(p){return{id:p.split('/').pop(),path:p,
    get:async()=>snap(p),
    set:async d=>{store.set(p,clone(d));fire()},
    update:async d=>{if(!store.has(p))throw{code:'invalid_argument',message:'missing'};store.set(p,merge(store.get(p),clone(d)));fire()},
    delete:async()=>{store.delete(p);fire()},
    onSnapshot:fn=>listen(()=>fn(snap(p))),
    collection:c=>col(p+'/'+c)}}
  function query(c,fl){return{
    where:(f,op,v)=>query(c,[...fl,d=>op==='=='?d[f]===v:true]),
    get:async()=>qsnap(c,fl),
    onSnapshot:fn=>listen(()=>fn(qsnap(c,fl)))}}
  function col(c){return Object.assign({path:c,doc:id=>doc(c+'/'+(id||rid())),add:async d=>{const r=doc(c+'/'+rid());await r.set(d);return r}},query(c,[]))}
  return{doc,collection:col};
}


/* ---------- Supabase: accounts and the shared database ---------- */
/* the real site needs the server: when the login library cannot load, the app says so instead of starting a
   local-only profile that never saves (the single-file previews set this to false and run in demo mode) */
let _tdC=0,_tdV='',_tdF=null;
const TODAY=()=>{const n=Date.now();if(n-_tdC<1000&&_tdV)return _tdV;try{if(!_tdF)_tdF=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'});_tdV=_tdF.format(n)}catch(_){const d=new Date(n-8*36e5);_tdV=d.toISOString().slice(0,10)}_tdC=n;return _tdV};
/* games close at kickoff/tip-off, San Diego time. Games without a listed time are treated as 7:00 pm starts. */
let _npC=0,_npV='',_npF=null;
const NOWPT=()=>{const n=Date.now();if(n-_npC<1000&&_npV)return _npV;try{const o={};if(!_npF)_npF=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});_npF.formatToParts(n).forEach(x=>o[x.type]=x.value);_npV=o.year+'-'+o.month+'-'+o.day+'T'+o.hour+':'+o.minute}catch(_){_npV=new Date(n-8*36e5).toISOString().slice(0,16)}_npC=n;return _npV};
const KICK='19:00';
const tipped=g=>!!g&&NOWPT()>=g.d+'T'+(g.t||KICK);   /* the game's own tip-off */
/* v582 (owner): basketball Pick ’em and Player props for a day close at 7:00 PM Pacific for ALL of that day's games */
const started=g=>GAME_L==='Game'?(!!g&&NOWPT()>=g.d+'T19:00'):tipped(g);
/* a player's game this week has started (5 Card Draw locks that card) */
const NEEDS_SERVER=true;
const SB_URL='https://urdkamhsdjhzhrjwzyoq.supabase.co',SB_KEY='sb_publishable_Kwc2VdtM1AbcKB7xgsOhlw_KOw02EOb';
/* links people send must open the website: inside the iPhone/Android app the page's own address is capacitor://localhost, which opens nowhere else */
const IN_APP=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())&&location.hostname==='localhost';
/* owner (Dec 23, 2026): the iPhone/Android app has no token betting. Picks there cost nothing and a right one scores PICK_PTS points
   (record: stake 0, fr 1); no parlays, wagers, stakes or league buy-ins. The website keeps all of them. Fixed in the build: never switch this on remotely. */
const NOBET=IN_APP;
const WEB_HOME=IN_APP?'https://varsityfantasy.com/':location.origin+'/';
const SITE_URL=IN_APP?WEB_HOME+(/basketball/.test(location.pathname)?'basketball.html':''):location.origin+location.pathname;
let SB=null;
/* Same doc/collection interface the app already uses, backed by one Postgres table of JSON documents.
   Live updates come from Supabase Realtime, with a refresh every 20 seconds as a backstop.
   Launch (Dec 29, 100,000 people): Supabase hands back at most 1,000 rows per request, so collections are read in pages (the old single read
   dropped everyone past the first 1,000). The big shared collections (DELTA) are read whole once, then only rows changed since (updated_at, set
   by the server), all of them in one request per refresh; a whole re-read every ~30 minutes drops deleted rows. Realtime only carries the
   collections that need it at once (LIVE: leagues, mock drafts, 1v1 matches, settings), so one person's save no longer makes every open app
   download every profile again. */
function supaDb(sb){
  const split=p=>{const a=p.split('/');return{c:a.slice(0,-1).join('/'),id:a[a.length-1]}};
  const fail=e=>Object.assign(new Error(e.message||'error'),{code:(e.code==='42501'||/row-level security|permission/i.test(e.message||''))?'invalid_argument':e.code});
  const meta={fromCache:false,hasPendingWrites:false};
  const mk=(id,d)=>({id,exists:d!=null,data:()=>d==null?undefined:JSON.parse(JSON.stringify(d)),metadata:meta});
  const ls=new Map();let ch=null;
  const PAGE=1000,DELTA=/^(bb_)?(profiles|picks|games|verified|queue|lineups|mocks|rcm)$/,FULL_MS=30*60000,
    LIVE=['groups','fgroups','mocks','rcm','config'].flatMap(c=>[c,'bb_'+c]),dc=new Map(),tms=s=>Date.parse(s)||0;
  /* every row of collection c (with filters fl, changed since `since`), 1,000 at a time in id order */
  async function rows(cs,fl,since){const out=[],many=cs.length>1;let last=null;for(;;){let q=sb.from('docs').select('coll,id,data,updated_at');q=many?q.in('coll',cs):q.eq('coll',cs[0]);
    for(const [f,v] of fl)q=q.eq('data->>'+f,String(v));if(since)q=q.gte('updated_at',since);
    /* one collection: next page after the last id; several (ids repeat across them): by position */
    q=many?q.order('id').order('coll').range(out.length,out.length+PAGE-1):(last!==null?q.gt('id',last):q).order('id').limit(PAGE);
    const {data,error}=await q;if(error)throw fail(error);out.push(...data);if(data.length<PAGE)return out;last=data[data.length-1].id}}
  /* merge changed rows into the copies; returns the collections that really changed */
  const merge=rs=>{const hit=new Set();for(const x of rs){const e=dc.get(x.coll);if(!e)continue;const o=e.m.get(x.id);
    if(!o||tms(x.updated_at)>tms(o.updated_at)||(tms(x.updated_at)===tms(o.updated_at)&&JSON.stringify(o.data)!==JSON.stringify(x.data))){e.m.set(x.id,x);hit.add(x.coll)}
    if(tms(x.updated_at)>e.ts)e.ts=tms(x.updated_at)}return hit};
  const since=ts=>ts?new Date(ts-120000).toISOString():null;   /* 2 minutes back: covers saves that were still finishing */
  async function dget(c){let e=dc.get(c);const now=Date.now();
    if(!e||now>=e.next){const r=await rows([c],[],null),m=new Map();let ts=0;for(const x of r){m.set(x.id,x);if(tms(x.updated_at)>ts)ts=tms(x.updated_at)}
      e={m,ts,at:now,next:now+FULL_MS*(0.8+Math.random()*0.4)};dc.set(c,e)}
    else if(now-e.at>1500){e.at=now;merge(await rows([c],[],since(e.ts)))}
    return [...e.m.values()]}
  /* one request for the changes in every big collection this app has open */
  let syncing=false;
  async function syncAll(){if(syncing)return;const cs=[...dc.keys()].filter(c=>ls.has(c));if(!cs.length)return;syncing=true;
    try{const now=Date.now(),due=cs.filter(c=>now>=dc.get(c).next),inc=cs.filter(c=>now<dc.get(c).next);
      due.forEach(c=>{dc.get(c).at=0;ping(c)});   /* whole re-read due: the watchers' next read does it */
      /* changed since the newest save seen in any of them (the server's clock), so a quiet or empty collection doesn't pull old rows again */
      if(!inc.length)return;const ts=Math.max(0,...[...dc.values()].map(e=>e.ts||0)),r=await rows(inc,[],since(ts));inc.forEach(c=>{dc.get(c).at=now});merge(r).forEach(c=>ping(c))}
    catch(_){}finally{syncing=false}}
  const ping=c=>{const s=c!=null?ls.get(c):null;if(s)s.forEach(f=>f());else if(c==null)ls.forEach((s,k)=>{if(!DELTA.test(k))s.forEach(f=>f())})};
  const tick=()=>{ping(null);syncAll()};
  const ensure=()=>{if(ch)return;ch=sb.channel('docs-live').on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'coll=in.('+LIVE.join(',')+')'},pl=>{
    const o=pl.old||{},c=(pl.new&&pl.new.coll)||o.coll||null;if(pl.eventType==='DELETE'&&c&&dc.has(c))dc.get(c).m.delete(o.id);ping(c)}).subscribe()};
  setInterval(()=>{if(!document.hidden)tick()},20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  const watch=(c,fn)=>{ensure();let t=null;const deb=()=>{clearTimeout(t);t=setTimeout(fn,150)};if(!ls.has(c))ls.set(c,new Set());ls.get(c).add(deb);fn();return()=>ls.get(c).delete(deb)};
  const after=c=>setTimeout(()=>{const e=dc.get(c);if(e)e.at=0;ping(c)},60);   /* show your own write at once, without waiting for Realtime */
  /* owner Dec 12 (pack came back, daily tries spent with nothing on screen): a collection read that was in flight while one of your own writes to that
     collection was running can carry the old copy and would overwrite the change you just made (the 20 s backstop re-reads whole collections).
     Such reads are dropped; the write pings a fresh read when it ends (after), so the newest copy still arrives. */
  const wv=new Map(),wver=c=>{const w=wv.get(c);return w?w.v:0},
    wrt=async(c,fn)=>{const w=wv.get(c)||{n:0,v:0};wv.set(c,w);w.n++;w.v++;try{return await fn()}finally{w.n--;w.v++;after(c)}},
    fresh=(c,v0)=>{const w=wv.get(c);return !w||(!w.n&&w.v===v0)};
  function doc(p){const {c,id}=split(p);return{id,path:p,
    get:async()=>{const {data,error}=await sb.from('docs').select('data').eq('coll',c).eq('id',id).maybeSingle();if(error)throw fail(error);return mk(id,data?data.data:null)},
    set:d=>wrt(c,async()=>{const {error}=await sb.from('docs').upsert({coll:c,id,data:d,updated_at:new Date().toISOString()});if(error)throw fail(error)}),
    update:d=>wrt(c,async()=>{const {error}=await sb.rpc('merge_doc',{p_coll:c,p_id:id,p_patch:d});if(error)throw fail(error)}),
    delete:()=>wrt(c,async()=>{const {error}=await sb.from('docs').delete().eq('coll',c).eq('id',id);if(error)throw fail(error);const e=dc.get(c);if(e)e.m.delete(id)}),
    onSnapshot:(fn,onErr)=>watch(c,()=>{const v0=wver(c);doc(p).get().then(r=>{if(fresh(c,v0))fn(r)},e=>onErr&&onErr(e))}),
    collection:x=>col(p+'/'+x)}}
  function query(c,fl){return{
    where:(f,op,v)=>query(c,[...fl,[f,v]]),
    get:async()=>{const data=(!fl.length&&DELTA.test(c))?await dget(c):await rows([c],fl,null);const docs=data.map(r=>mk(r.id,r.data));return{docs,size:docs.length,empty:!docs.length,metadata:meta}},
    onSnapshot:(fn,onErr)=>watch(c,()=>{const v0=wver(c);query(c,fl).get().then(r=>{if(fresh(c,v0))fn(r)},e=>onErr&&onErr(e))})}}
  const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
  function col(c){return Object.assign({path:c,doc:id=>doc(c+'/'+(id||uid())),add:async d=>{const r=doc(c+'/'+uid());await r.set(d);return r}},query(c,[]))}
  return{doc,collection:col};
}
/* log in / create account screen */
const AUTH={mode:(()=>{try{return sessionStorage.getItem('vs-reauth')?'in':'up'}catch(_){return 'up'}})(),busy:false,msg:'',err:'',step:1,pin:'',age:false};
function authHTML(){
  /* owner Dec 8: the reset-email link signed people straight in; it now lands here to choose a new password */
  if(AUTH.mode==='newpw')return `<div class="gcard au" role="dialog" aria-modal="true" aria-labelledby="au-t">
    <div class="au-brand"><img src="logo.png" alt=""><span>VARSITY</span></div>
    <h2 id="au-t">Set a new password</h2>
    <p class="muted">Choose a new password for your account. You'll use it the next time you log in.</p>
    <form id="au-newpw" class="au-form">
      <label class="fld"><span>New password</span><input id="au-np1" type="password" autocomplete="new-password" minlength="6" required><small class="muted au-hint">At least 6 characters</small></label>
      <label class="fld"><span>Type it again</span><input id="au-np2" type="password" autocomplete="new-password" minlength="6" required></label>
      ${AUTH.err?`<p class="au-err" role="alert">${esc(AUTH.err)}</p>`:''}
      <button class="btn" type="submit" ${AUTH.busy?'disabled':''}>${AUTH.busy?'One moment…':'Save new password'}</button>
    </form>
  </div>`;
  if(AUTH.mode==='admin'){const live=ME.mode==='live'&&ME.uid,two=AUTH.step===2;
    return `<div class="gcard au" role="dialog" aria-modal="true" aria-labelledby="au-t">
    <div class="au-brand"><img src="logo.png" alt=""><span>VARSITY</span></div>
    <h2 id="au-t">Admin log in</h2>
    ${two?`<p class="muted">PIN accepted. Which admin are you signing in as?</p>
    <div class="au-form">${ADMIN_NAMES.map(n=>`<button class="btn" type="button" data-adpick="${n}" ${AUTH.busy?'disabled':''}>${n}</button>`).join('')}
      ${AUTH.err?`<p class="au-err" role="alert">${esc(AUTH.err)}</p>`:''}</div>
    <div class="au-links"><button class="link" data-au="in">Back</button></div>`
    :`<p class="muted">For Varsity admins. Enter the admin PIN, then choose which admin you are.</p>
    <form id="au-admin" class="au-form">
      ${live?`<p class="muted">Logged in as ${esc(ME.email||'')}.</p>`:''}
      <label class="fld"><span>Admin PIN</span><input id="aa-pin" type="text" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="## - ## - ####" required></label>
      ${AUTH.err?`<p class="au-err" role="alert">${esc(AUTH.err)}</p>`:''}${AUTH.msg?`<p class="au-ok" role="status">${esc(AUTH.msg)}</p>`:''}
      <button class="btn" type="submit" ${AUTH.busy?'disabled':''}>${AUTH.busy?'One moment…':'Continue'}</button>
    </form>
    <div class="au-links"><button class="link" data-au="in">Back</button></div>`}
  </div>`}
  const up=AUTH.mode==='up',rs=AUTH.mode==='reset';
  return `<div class="gcard au" role="dialog" aria-modal="true" aria-labelledby="au-t">
    <div class="au-brand"><img src="logo.png" alt=""><span>VARSITY</span></div>
    <h2 id="au-t">${rs?'Reset your password':up?'Create your account':'Log in'}</h2>
    <p class="muted">${rs?'Enter your email and we’ll send you a link to set a new password.':up?'Free to play. Make an account to get started.':(()=>{try{return sessionStorage.getItem('vs-reauth')}catch(_){return null}})()?'Varsity got an update. Log in again with your email and password to keep playing.':'Log in to keep playing. Varsity is free.'}</p>
    ${!rs&&(()=>{try{return localStorage.getItem('vs-ref')}catch(_){return null}})()?`<p class="au-ref">A friend invited you. Create your account and you both get ${refPayTxt((()=>{try{return localStorage.getItem('vs-ref-sp')}catch(_){return ''}})()||FG_SPORT)}.</p>`:''}
    ${rs?'':`<div class="au-tabs" role="tablist"><button role="tab" aria-selected="${!up}" data-au="in">Log in</button><button role="tab" aria-selected="${up}" data-au="up">Create account</button></div>`}
    <form id="au-form" class="au-form">
      <label class="fld"><span>Email</span><input id="au-email" type="email" autocomplete="email" required></label>
      ${rs?'':`<label class="fld"><span>Password</span><input id="au-pass" type="password" autocomplete="${up?'new-password':'current-password'}" required>${up?'<small class="muted au-hint">At least 6 characters</small>':''}</label>`}
      ${up?`<label class="gck au-age"><input type="checkbox" id="au-age" ${AUTH.age?'checked':''} required><span>I am 13 or older and agree to the <a href="#privacy" data-priv>terms and privacy policy</a>.</span></label>`:''}
      ${AUTH.err?`<p class="au-err" role="alert">${esc(AUTH.err)}</p>`:''}${AUTH.msg?`<p class="au-ok" role="status">${esc(AUTH.msg)}</p>`:''}
      <button class="btn" type="submit" ${AUTH.busy?'disabled':''}>${AUTH.busy?'One moment…':rs?'Send reset link':up?'Create account':'Log in'}</button>
    </form>
    <div class="au-links">${rs?'<button class="link" data-au="in">Back to log in</button>':'<button class="link" data-au="reset">Forgot password?</button>'+(up?'':'<button class="link" data-au="admin">Admin log in</button>')}<a class="link" href="#privacy" data-priv>Privacy &amp; terms</a></div>
  </div>`;
}
/* v322 (owner): no "couldn't open login" popups. If the login library never loaded, quietly try to load it again and reload once it is there. */
function libRetry(){if(SB||!NEEDS_SERVER||window.__lr||ME.mode!=='offline')return;let n=0;try{n=+sessionStorage.getItem('vs-lr')||0}catch(_){}if(n>=3)return;window.__lr=true;
  (async()=>{for(const u of ['vendor/supabase.min.js?r='+Date.now(),'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'].filter(u=>location.hostname!=='localhost'||!/^https:/.test(u))){
    await new Promise(r=>{const el=document.createElement('script');el.src=u;el.onload=el.onerror=()=>r();document.head.appendChild(el);setTimeout(r,8000)});
    const ok=!!(window.supabase&&window.supabase.createClient);if(ok){try{sessionStorage.setItem('vs-lr',String(n+1))}catch(_){}location.reload();return}}
    window.__lr=false})()}
/* v357: route() can ask for the login screen before boot() has made the client. Wait for boot instead of calling
   libRetry (which reloaded logged-out visitors' page up to 3 times, and forever where sessionStorage is blocked) */
/* v403 (owner): no login screen until boot() has checked the saved login (AUTH_READY). Before, it opened while that check was still running and stayed up after it found the session, so people logged in 2-4 times */
function openAuth(){if(!SB||!window.AUTH_READY){if(ME.mode==='offline')libRetry();else if(!window.__oaT)window.__oaT=setTimeout(()=>{window.__oaT=0;if(ME.mode==='guest'||ME.mode==='offline'||AUTH.mode==='admin')openAuth()},150);return}   /* v1004: Admin log in tapped while the saved account is still being checked used to do nothing */const g=$('#gate');g.innerHTML=authHTML();g.hidden=false;document.body.style.overflow='hidden';const f=g.querySelector('#au-email');if(f&&matchMedia('(pointer:fine)').matches)f.focus()}
/* v412 (owner): the school and position pick lists (.dd) are drawn on <body>, outside #gate, so this guard swallowed every tap on them and nobody could pick a school; .dd is now allowed. */
/* v393 (owner): nobody uses the app (tabs, packs, buttons) before login AND the profile step are done: any click outside the login / profile screen reopens it */
document.addEventListener('click',e=>{try{const t=e.target;if(!t||!t.closest||t.closest('#gate')||t.closest('.dd')||t.closest('[data-priv]')||t.closest('[data-admexit]'))return;
  if(ME.mode==='guest'&&window.AUTH_READY&&location.hash!=='#privacy'){e.preventDefault();e.stopPropagation();openAuth();return}
  if(mustSetup()&&location.hash!=='#privacy'){e.preventDefault();e.stopPropagation();setupCheck()}}catch(_){}},true);
document.addEventListener('click',e=>{
  if(e.target.closest&&e.target.closest('[data-priv]')){setTimeout(()=>{if(ME.mode==='guest'&&location.hash==='#privacy')closeGate()},0);return}
  const b=e.target.closest&&e.target.closest('[data-au]');if(!b)return;e.preventDefault();
  const v=b.dataset.au;
  if(v==='browse'){if(ME.mode==='guest'){AUTH.mode='in';openAuth();return}try{localStorage.setItem('gf-browse','1')}catch(_){}closeGate();render();return}
  AUTH.mode=v;AUTH.err='';AUTH.msg='';if(v==='admin'){AUTH.step=1;AUTH.pin='';admWarm()}openAuth();
});
/* v508 (owner): admin login needs only the PIN. Logged out: the admin-pin-login function checks the PIN (same 5 wrong tries per 15 minutes), then a shared admin account is logged in. Already logged in: the old PIN check on your own account. */
/* v-fast: wake the admin-pin-login function (cold start) while the PIN is typed; OPTIONS only, so no PIN try is counted */
function admWarm(){if(window.__admW||!SB_URL)return;window.__admW=1;try{fetch(SB_URL+'/functions/v1/admin-pin-login',{method:'OPTIONS'}).catch(()=>{})}catch(_){}}
/* v1004: every admin log-in call has a time limit (a cold or stuck server ended in a button that never answered) */
const admTO=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms||20000))]);
async function admFn(body){const r=await admTO(fetch(SB_URL+'/functions/v1/admin-pin-login',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify(body)}));return await r.json()}
const admReady=async()=>{for(let i=0;i<80&&!window.AUTH_READY;i++)await new Promise(r=>setTimeout(r,250))};
const admMsg=r=>r==='locked'?'Too many wrong tries. Wait 15 minutes and try again.':r==='denied'?'That account is not an admin.':r==='wrong'?'Wrong PIN.':'Could not log in. Try again.';
document.addEventListener('submit',async e=>{
  if(e.target.id!=='au-admin')return;e.preventDefault();e.stopImmediatePropagation();
  if(AUTH.busy)return;const pin=$('#aa-pin').value;
  AUTH.busy=true;AUTH.err='';AUTH.msg='';
  /* v1004: the button shows "One moment…" at once (it used to look dead until the server answered, so people tapped again) */
  {const bt=e.target.querySelector('button[type=submit]');if(bt){bt.disabled=true;bt.textContent='One moment…'}}
  try{
    await admReady();   /* v1004: the saved account shown at open (v-quick) is not a checked login yet: wait for the check before picking the path */
    const wasIn=ME.mode==='live'&&ME.uid;
    if(wasIn){const {data,error}=await admTO(SB.rpc('admin_verify_pin',{p_pin:pin}));if(error)throw error;
      if(data==='ok'){AUTH.pin=pin;AUTH.step=2;AUTH.wasIn=true}else AUTH.err=admMsg(data)}
    else{const j=await admFn({pin});if(j&&j.r==='ok'){AUTH.pin=pin;AUTH.step=2;AUTH.wasIn=false}else AUTH.err=admMsg(j&&j.r)}
  }catch(err){AUTH.err='Could not log in. Try again.'}
  AUTH.busy=false;openAuth();
},true);
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-adpick]');if(!b||AUTH.busy)return;
  AUTH.busy=true;AUTH.err='';b.textContent='One moment…';document.querySelectorAll('[data-adpick]').forEach(x=>x.disabled=true);await admReady();
  try{
    if(!(ME.mode==='live'&&ME.uid)){const j=await admFn({pin:AUTH.pin,username:b.dataset.adpick});
      if(!j||j.r!=='ok'||!j.token_hash){AUTH.err=admMsg(j&&j.r);AUTH.step=1;AUTH.busy=false;openAuth();return}
      window.__admIn=1;   /* v1004: the new login's SIGNED_IN reload (boot) waits: it used to reload the page before admin_unlock below was sent */
      const {error:ve}=await admTO(SB.auth.verifyOtp({token_hash:j.token_hash,type:'magiclink'}));if(ve)throw ve}
    const {data,error}=await admTO(SB.rpc('admin_unlock',{p_username:b.dataset.adpick,p_pin:AUTH.pin}));if(error)throw error;
    if(data==='ok'){AUTH.pin='';location.hash='#admin';location.reload();return}
    AUTH.err='That did not work. Start again.';AUTH.step=1}
  catch(_){AUTH.err='Could not log in. Try again.';AUTH.step=1}
  if(window.__admIn){window.__admIn=0;if(ME.mode==='guest'){location.reload();return}}   /* signed in but not unlocked: show the new login as before */
  AUTH.busy=false;openAuth();
});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='au-age')AUTH.age=e.target.checked});
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;
  if(!t.dataset.secsel)return;if(t.value!=='ALL'&&SECTIONS[t.value])UI.pst=secSt(t.value);const b=document.createElement('button');b.hidden=true;b.dataset.act=t.dataset.secsel;b.dataset.v=t.value;document.body.appendChild(b);b.click();b.remove()});
/* v390 (owner): codes put their own dashes in as you type. Admin PIN: ## - ## - #### (digits only). Invite codes (league, Pick 'em league): ABC-1234 (letters and digits, upper case). */
document.addEventListener('input',e=>{const t=e.target,id=t&&t.id;if(!id)return;let v;
  if(id==='aa-pin'||id==='ad-pin'){const d=t.value.replace(/\D/g,'').slice(0,8);v=d.slice(0,2)+(d.length>2?' - '+d.slice(2,4):'')+(d.length>4?' - '+d.slice(4):'')}
  else if(id==='join-code'||id==='pkl-code'){const a=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);v=a.slice(0,3)+(a.length>3?'-'+a.slice(3):'')}
  else return;
  if(t.value!==v){t.value=v;try{t.setSelectionRange(v.length,v.length)}catch(_){}}});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='au-newpw')return;e.preventDefault();e.stopImmediatePropagation();
  const a=$('#au-np1').value,b=$('#au-np2').value;
  if(a.length<6){AUTH.err='Use at least 6 characters.';openAuth();return}
  if(a!==b){AUTH.err='The two passwords don’t match.';openAuth();return}
  AUTH.busy=true;AUTH.err='';openAuth();
  const {error}=await SB.auth.updateUser({password:a});AUTH.busy=false;
  if(error){AUTH.err=/different from the old/i.test(error.message||'')?'Pick a password you haven’t used before.':'Couldn’t save it: '+(error.message||'try again');openAuth();return}
  try{sessionStorage.removeItem('vs-recover')}catch(_){}
  AUTH.mode='in';closeGate();say('Password changed. You’re logged in.')
},true);
document.addEventListener('submit',async e=>{
  if(e.target.id!=='au-form')return;e.preventDefault();e.stopImmediatePropagation();
  const email=$('#au-email').value.trim(),pw=$('#au-pass')?$('#au-pass').value:'';
  if(AUTH.mode==='up'){const ag=$('#au-age');AUTH.age=!!(ag&&ag.checked);if(!AUTH.age){AUTH.err='Varsity is for people 13 and older. Tick the box to confirm.';openAuth();$('#au-email').value=email;return}
    if(pw.length<6){AUTH.err='Use at least 6 characters for your password.';openAuth();$('#au-email').value=email;return}}
  AUTH.busy=true;AUTH.err='';AUTH.msg='';openAuth();$('#au-email').value=email;
  try{
    if(AUTH.mode==='reset'){const {error}=await SB.auth.resetPasswordForEmail(email,{redirectTo:SITE_URL});if(error)throw error;AUTH.msg='Check your email for the reset link.'}
    else if(AUTH.mode==='up'){const {data,error}=await SB.auth.signUp({email,password:pw,options:{emailRedirectTo:SITE_URL}});if(error)throw error;
      if(data.session){location.reload();return}
      /* no email step: sign straight in with the password they just chose */
      const r=await SB.auth.signInWithPassword({email,password:pw});
      if(!r.error){location.reload();return}
      AUTH.msg='Your account is made. Email confirmation is still switched on in Supabase, so open the link we emailed you, then log in here.';AUTH.mode='in'}
    else{const {error}=await SB.auth.signInWithPassword({email,password:pw});if(error)throw error;location.reload();return}
  }catch(err){const m=(err&&err.message)||'';AUTH.err=/invalid login/i.test(m)?'That email and password don’t match.':/not confirmed/i.test(m)?'Confirm your email first. Check your inbox for the link.':/already registered/i.test(m)?'That email already has an account. Log in instead.':/password/i.test(m)&&/6/.test(m)?'Use at least 6 characters for your password.':m||'Something went wrong. Try again.'}
  AUTH.busy=false;openAuth();if($('#au-email'))$('#au-email').value=email;
},true);

/* ---------- no sign-up: a name is all it takes ----------
   The first time someone starts or joins a league, they pick the name friends will see.
   Behind the scenes this makes an anonymous Supabase account that stays on this device. */
const NM={busy:false,err:'',role:'',sport:'',photo:null};
/* v370 (owner): signing in is required, and so is the profile step right after it: a logged-in account with no profile,
   no Player/Fan role or no school can't close it, and it reopens whenever the app draws (touch/route). */
/* v371 (owner): everyone already in the app redoes the whole process once: devices logged in before REAUTH_AT are logged out
   (boot), and every profile without ob:2 goes through Player/Fan → name, school, position again (nothing pre-picked). */
const REAUTH_AT=Date.parse('2026-11-09T22:20:00Z'),OB_V=2;
const obDone=p=>(+((p||{}).ob)||0)>=OB_V;
const mustSetup=()=>{if(ME.mode!=='live'||!ME.uid||!(S.loaded.profiles||S.meChk===ME.uid))return false;   /* v-fast: own profile row (meFirst) is enough; no wait for every profile */
  if(/@admin\.varsity\.invalid$/.test(ME.email||''))return false;const p=myProfile();return !p||!p.role||!p.school||!obDone(p)};
/* v359 (owner): players pick their main sport, and the positions follow it (both lists live here, so either app can make either kind) */
const NM_SP={fb:{t:'Football',pos:[['QB','Quarterback'],['RB','Running back'],['WR','Wide receiver'],['TE','Tight end'],['DL','Defensive line'],['LB','Linebacker'],['DB','Defensive back'],['K','Kicker']],map:{QB:'QB',RB:'RB',WR:'WR',TE:'TE',DL:'DEF',LB:'DEF',DB:'DEF',K:'K'}},
  bb:{t:'Basketball',pos:[['PG','Point guard'],['SG','Shooting guard'],['SF','Small forward'],['PF','Power forward'],['C','Center']],map:{PG:'PG',SG:'SG',SF:'SF',PF:'PF',C:'C'}}};
const nmPosOpts=(sp,sel)=>{const L=NM_SP[sp].pos;if(!L.some(x=>x[0]===sel))sel='';return (sel?'':'<option value="" selected disabled>Choose your position</option>')+L.map(([k,n])=>`<option value="${k}" ${k===sel?'selected':''}>${n} (${k})</option>`).join('')};
/* v358 (owner): after the email step everyone picks Player or Fan first. Fans give their name and the school they
   root for; players give their name, school and position. */
/* v-onboarding (owner): the Let's play / Save button only exists once role, sport, name, school and position (players) or name and school (fans) are filled in; nmSync() adds or removes it live while typing, without redrawing the form */
const nmBtn=()=>`<button class="btn" type="submit" id="nm-go" ${NM.busy?'disabled':''}>${NM.busy?'One moment…':mustSetup()?'Let’s play':'Save'}</button>`;
function nmReady(R,SP,pr,sch,pos,dom){
  if(!R||(R==='player'&&!SP))return false;
  const f=$('#nm-form'),live=dom&&f&&$('#nm-name');
  const name=live?$('#nm-name').value:(NM.name!=null?NM.name:pr.name||''),school=live?($('#nm-school')||{}).value:(NM.school!=null?NM.school:sch);
  if((name||'').trim().length<2||!school)return false;
  if(R==='player'){let po=live&&$('#nm-pos')?$('#nm-pos').value:(NM.pos!=null?NM.pos:(pr.posLabel||pos||''));if(!NM_SP[SP]||!NM_SP[SP].pos.some(x=>x[0]===po))return false}
  return true}
function nmSync(){const b=$('#nm-btns');if(!b||!$('#nm-form'))return;if(NM.busy)return;
  const pr=myProfile()||{},R=NM.role||(myProfile()&&pr.role&&obDone(pr)?(pr.role==='player'?'player':'fan'):''),SP=R==='player'?(NM.sport||(pr.role==='player'&&obDone(pr)?pr.sport||FG_SPORT:'')):'';
  const ok=nmReady(R,SP,pr,pr.school||'',pr.pos||'',true),has=!!$('#nm-go');
  if(ok&&!has)b.insertAdjacentHTML('afterbegin',nmBtn());else if(!ok&&has)$('#nm-go').remove()}
document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#nm-form'))nmSync()});
document.addEventListener('change',e=>{if(e.target&&e.target.closest&&e.target.closest('#nm-form'))nmSync()});
function nameHTML(){
  const pr=myProfile()||{},sch=pr.school||'',pos=pr.pos||'',R=NM.role||(myProfile()&&pr.role&&obDone(pr)?(pr.role==='player'?'player':'fan'):'');
  const SP=R==='player'?(NM.sport||(pr.role==='player'&&obDone(pr)?pr.sport||FG_SPORT:'')):'';
  const rb=(v,t,d,ic)=>`<button type="button" class="nm-rb${R===v?' on':''}" data-nm-role="${v}" aria-pressed="${R===v}"><span class="nm-ri" aria-hidden="true">${ic}</span><span><b>${t}</b><small>${d}</small></span></button>`;
  return `<div class="gcard nm" role="dialog" aria-modal="true" aria-labelledby="nm-t">
    <div class="au-brand"><img src="logo.png" alt=""><span>VARSITY</span></div>
    <h2 id="nm-t">${mustSetup()?'Are you a player or a fan?':'Your profile'}</h2>
    <p class="muted">${mustSetup()?'Last step. Pick one, then add your name and school.':'Change your name, school or position.'}</p>
    <form id="nm-form" class="au-form">
      ${(()=>{const ph=NM.photo!=null?NM.photo:pr.photo,has=photoOk(ph),cl=R==='player'&&obDone(pr)&&pr.role==='player'&&(pr.sport||'fb')===FG_SPORT?(plFind(pr)?'<span class="nm-cl ok">✓ Claimed: you are linked to your stats'+(photoOk(ph)?' · blue check on':' · add a photo for the blue check')+'</span>':plFind(pr)===undefined?'':'<span class="nm-cl">Not linked to stats yet: check your name and school spelling</span>'):'';
        return `<div class="nm-ph"><span class="nm-pa">${has?`<img src="${ph}" alt="Your photo">`:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8c0-4 3.6-6 8-6s8 2 8 6z"/></svg>'}</span><div><button type="button" class="btn sm" data-nm-ph="pick">${has?'Change photo':'Add a photo'}</button>${has?'<button type="button" class="btn sm ghost" data-nm-ph="del">Remove</button>':''}<small class="muted">Shows on your player card and in player search.</small>${cl}</div><input type="file" id="nm-file" accept="image/*" hidden></div>`})()}
      <div class="nm-roles" role="group" aria-label="Player or fan">${rb('player','Player','I play high school sports','<svg viewBox="0 0 24 24"><path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/></svg>')}${rb('fan','Fan','I root for a school','<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>')}</div>
      ${R==='player'?`<div class="nm-sp"><span class="nm-spl">Main sport</span><div class="nm-sps" role="group" aria-label="Main sport">${Object.entries(NM_SP).map(([k,x])=>`<button type="button" class="nm-spb${SP===k?' on':''}" data-nm-sport="${k}" aria-pressed="${SP===k}">${x.t}</button>`).join('')}</div><small class="muted">The app opens on this sport.</small></div>`:''}
      ${R&&(R==='fan'||SP)?`<label class="fld"><span>Your full name</span><input id="nm-name" maxlength="40" autocomplete="name" value="${esc(NM.name!=null?NM.name:pr.name||'')}" placeholder="First and last name" required></label>
      <div class="nm-play${R==='fan'?' fan':''}">
        <label class="fld"><span>${R==='fan'?'School you’re a fan of':'Your school'}</span><select id="nm-school"><option value="">Pick a school</option>${nmSchoolOpts(NM.school!=null?NM.school:sch,NM.sec!=null?NM.sec:(pr.sec||''))}</select></label>
        ${R==='player'?`<label class="fld"><span>Position</span><select id="nm-pos">${nmPosOpts(SP,NM.pos!=null?NM.pos:(pr.posLabel||pos||''))}</select></label>`:''}
      </div>`:''}
      ${NM.err?`<p class="au-err" role="alert">${esc(NM.err)}</p>`:''}
      <div class="btns" id="nm-btns">${nmReady(R,SP,pr,sch,pos)?nmBtn():''}${mustSetup()?'':'<button class="btn ghost" type="button" data-nm="close">Close</button>'}</div>
    </form>
  </div>`;
}
/* keep what was typed when the form is drawn again */
function nmKeep(){const v=id=>{const e=$('#'+id);return e?e.value:null};const n=v('nm-name'),sc=v('nm-school'),po=v('nm-pos');if(n!=null)NM.name=n;if(sc!=null&&(sc||NM.school!=null||!(myProfile()||{}).school)){NM.school=sc;const o=$('#nm-school'),op=o&&o.selectedOptions&&o.selectedOptions[0];NM.sec=op&&op.dataset.sec||HOME_SEC}if(po!=null)NM.pos=po}
function openName(){const g=$('#gate');g.innerHTML=nameHTML();g.hidden=false;document.body.style.overflow='hidden';const f=$('#nm-name');if(f&&!f.value&&matchMedia('(pointer:fine)').matches)f.focus()}
document.addEventListener('click',e=>{if(!e.target.closest)return;
  if(e.target.closest('[data-nm=close]')){if(mustSetup())return;NM.err='';NM.role=NM.sport='';NM.name=NM.school=NM.pos=NM.sec=NM.photo=null;closeGate();return}
  const r=e.target.closest('[data-nm-role]');if(r){nmKeep();NM.role=r.dataset.nmRole;NM.err='';openName();return}
  const sp=e.target.closest('[data-nm-sport]');if(sp){nmKeep();if(NM.sport!==sp.dataset.nmSport)NM.pos=null;NM.sport=sp.dataset.nmSport;NM.err='';openName()}});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='nm-form')return;e.preventDefault();e.stopImmediatePropagation();
  nmKeep();const role=NM.role||(obDone(myProfile())?((myProfile()||{}).role==='player'?'player':(myProfile()||{}).role?'fan':''):'');
  const pr0=myProfile()||{},sport=role==='player'?(NM.sport||(pr0.role==='player'&&obDone(pr0)?pr0.sport||FG_SPORT:'')):'';
  const name=(NM.name||'').trim(),school=NM.school||'',pos=role==='player'?(NM.pos||''):'';
  const fail=m=>{NM.err=m;openName()};
  if(!role)return fail('Pick Player or Fan.');
  if(role==='player'&&!sport)return fail('Pick your main sport.');
  if(name.length<2)return fail('Type at least 2 letters for your name.');
  if(!school)return fail(role==='fan'?'Pick the school you’re a fan of.':'Pick your school.');
  if(role==='player'&&!pos)return fail('Pick your position.');
  NM.busy=true;NM.err='';openName();
  try{
    if(!ME.uid){NM.busy=false;openAuth();return}
    const fresh=!myProfile();
    const prev=myProfile()||{};
    const profile=Object.assign({},prev,{name,school,role,v:2,ob:OB_V,joinedAt:prev.joinedAt||NOW(),joined:prev.joined||FG_SPORT});
    if(NM.photo!=null){if(photoOk(NM.photo))profile.photo=NM.photo;else delete profile.photo}
    if(fresh)profile.wp5=1;   /* v1004: brand-new account: its Welcome pack unlocks after 5 minutes in the app (wpTick, js/16) */
    /* v497: the section of the team you picked; San Diego stores nothing */
    {const sc=NM.sec!=null?NM.sec:(prev.school===school?prev.sec||HOME_SEC:HOME_SEC);if(sc&&sc!==HOME_SEC&&SECTIONS[sc])profile.sec=sc;else delete profile.sec}
    if(role==='player'){profile.sport=sport;profile.posLabel=pos;profile.pos=NM_SP[sport].map[pos]||null;if(!profile.pos)delete profile.pos}else{delete profile.pos;delete profile.posLabel;delete profile.sport}
    /* v378: a near-miss name is saved as the box-score player's real name */
    let fixedName='';if(role==='player'&&sport===FG_SPORT){const mn=plFind(profile);if(mn&&mn!==profile.name){profile.name=mn;fixedName=mn}}
    await setDoc('profiles/'+ME.uid,profile);
    S.profiles[ME.uid]=Object.assign({},profile,{id:ME.uid});_vrRev=-1;   /* v-fast: use the saved profile now; before, the form stayed up until the whole profiles list re-downloaded */
    NM.busy=false;NM.role=NM.sport='';NM.name=NM.school=NM.pos=NM.sec=NM.photo=null;
    closeGate();say(fixedName?'Found you: '+fixedName+', '+profile.school:fresh?'Welcome to Varsity, '+name.split(' ')[0]:'Saved');
    if(role==='player'&&sport!==FG_SPORT)landGo();
  }catch(err){
    NM.busy=false;
    NM.err='That didn’t save. Check your connection and try again.';
    openName();
  }
},true);

/* v1028 (owner): profile photo: cropped square, 112 px JPEG, saved with the profile */
/* v1033 (owner): pick a photo, then drag it to move and use the slider (or the wheel) to zoom; the square inside the circle is what is saved (160 px JPEG). Rejects 'cancel' when closed. */
function photoCrop(f){return new Promise((ok,no)=>{if(!/^image\//.test(f.type))return no('bad');
  const u=URL.createObjectURL(f),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);no('bad')};
  im.onload=()=>{const S=240,o=document.createElement('div');o.id='phc';o.className='tut';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Move and zoom your photo');
    o.innerHTML=`<div class="gcard phk"><h2>Move and zoom</h2><p class="muted">Drag to move. Pinch or slide to zoom.</p><div class="phc-box"><canvas width="${S*2}" height="${S*2}" aria-label="Your photo"></canvas></div><input type="range" class="phc-z" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><div class="btns"><button type="button" class="btn" data-phc="ok">Use photo</button><button type="button" class="btn ghost" data-phc="no">Cancel</button></div></div>`;
    document.body.appendChild(o);document.body.style.overflow='hidden';
    const cv=o.querySelector('canvas'),cx=cv.getContext('2d'),z=o.querySelector('.phc-z');
    /* big phone photos are shrunk once first: redrawing 12+ MP on every finger move made dragging lag */
    const k=Math.min(1,1280/Math.max(im.width,im.height)),pic=document.createElement('canvas');pic.width=Math.max(1,Math.round(im.width*k));pic.height=Math.max(1,Math.round(im.height*k));pic.getContext('2d').drawImage(im,0,0,pic.width,pic.height);
    const base=Math.max(S/pic.width,S/pic.height),pts=new Map();let ox=0,oy=0;
    const draw=()=>{const sc=base*z.value,mx=Math.max(0,(pic.width*sc-S)/2),my=Math.max(0,(pic.height*sc-S)/2);ox=Math.max(-mx,Math.min(mx,ox));oy=Math.max(-my,Math.min(my,oy));
      cx.clearRect(0,0,S*2,S*2);cx.drawImage(pic,S-pic.width*sc+ox*2,S-pic.height*sc+oy*2,pic.width*sc*2,pic.height*sc*2)};
    draw();
    /* one finger drags, two fingers pinch to zoom */
    const gap=()=>{const [a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
    cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const g=pts.size===2?gap():0,dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(g)z.value=Math.max(1,Math.min(4,z.value*gap()/g));ox+=dx/pts.size;oy+=dy/pts.size;draw()});
    const up=e=>pts.delete(e.pointerId);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('wheel',e=>{e.preventDefault();z.value=Math.max(1,Math.min(4,+z.value-e.deltaY*.003));draw()},{passive:false});
    z.addEventListener('input',draw);
    const end=()=>{o.remove();URL.revokeObjectURL(u);if($('#gate').hidden&&!$('#phk'))document.body.style.overflow=''};
    o.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-phc]');if(!b)return;
      if(b.dataset.phc==='no'){end();no('cancel');return}
      const c=document.createElement('canvas');c.width=c.height=160;c.getContext('2d').drawImage(cv,0,0,160,160);const r=c.toDataURL('image/jpeg',.84);end();ok(r)})};
  im.src=u})}
function nmPhoto(f){nmKeep();photoCrop(f).then(d=>{NM.photo=d;NM.err=''},e=>{if(e!=='cancel')NM.err='That image could not be read. Try a JPG or PNG.'}).then(openName)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-nm-ph]');if(!b)return;
  if(b.dataset.nmPh==='del'){nmKeep();NM.photo='';openName();return}const f=$('#nm-file');if(f)f.click()});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='nm-file'&&t.files&&t.files[0])nmPhoto(t.files[0])});


/* profile photo viewer: tap a big photo avatar (.avz) to see it large; tap outside, the X or Esc to close */
function phView(src){const o=document.createElement('div');o.className='phv';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Profile photo');
  o.innerHTML=`<img src="${src}" alt="Profile photo"><button type="button" class="phv-x" aria-label="Close">&times;</button>`;
  const off=()=>{o.remove();document.removeEventListener('keydown',kd,true)},kd=e=>{if(e.key==='Escape')off()};
  o.addEventListener('click',e=>{if(e.target!==o.firstChild)off()});document.addEventListener('keydown',kd,true);document.body.appendChild(o);o.querySelector('.phv-x').focus()}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.avz'),i=a&&a.querySelector('.avp');if(!i||!photoOk(i.getAttribute('src')))return;e.stopPropagation();e.preventDefault();phView(i.getAttribute('src'))},true);

/* v1031 (owner: "super easy"): one-tap photo. A popup (once per device) and a card on the Me tab open the photo picker at once and save the photo with no form. */
const phNeed=()=>{const p=myProfile();return ME.mode==='live'&&!!ME.uid&&!VA&&!!p&&p.role==='player'&&(p.sport||'fb')===FG_SPORT&&obDone(p)&&!photoOk(p.photo)&&!SAFE.pending};
const phCard=()=>phNeed()?`<button type="button" class="ph-card" data-ph="pick"><span class="vchk">${VCK_SVG}</span><span><b>Get your blue check</b><small>Tap to add your photo</small></span></button>`:'';
function phMaybe(){if(window.__phk||!S.loaded.profiles||!phNeed()||mustSetup()||tutNeed()||TUT.el||document.querySelector('.pko,.wko,.wpk,#phk')||!$('#gate').hidden)return;
  const c=$('#cfm');if(c&&!c.hidden)return;const k='vs-ph:'+ME.uid;try{if(localStorage.getItem(k))return;localStorage.setItem(k,'1')}catch(_){return}window.__phk=1;
  const o=document.createElement('div');o.id='phk';o.className='tut';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','phk-t');
  o.innerHTML=`<div class="gcard phk"><span class="vchk">${VCK_SVG}</span><h2 id="phk-t">Get your blue check</h2><p class="muted">Add your photo. That’s it.</p><div class="btns"><button type="button" class="btn" data-ph="pick">Choose a photo</button><button type="button" class="btn ghost" data-ph="no">Not now</button></div></div>`;
  document.body.style.overflow='hidden';document.body.appendChild(o)}
function phClose(){const o=$('#phk');if(o)o.remove();if($('#gate').hidden)document.body.style.overflow=''}
async function phSave(f){let d;try{d=await photoCrop(f)}catch(e){if(e!=='cancel')say('That image could not be read. Try a JPG or PNG.');return}
  say('Saving your photo…');
  try{await upsert('profiles/'+ME.uid,{photo:d})}catch(_){say('Could not save the photo. Try again.');return}
  if(ME.admin){S.profiles[ME.uid]=Object.assign({},myProfile(),{photo:d});_vrRev=-1}else SAFE.pending=true;phClose();
  say(ME.admin?'Photo saved.':plFind(myProfile())!==null?'Photo sent. It shows once it is approved.':'Photo sent for review. Fix your name and school in Edit profile to get the blue check.');render(true);
  if(window._wrAfterPh){window._wrAfterPh=0;wrOpen()}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ph]');if(!b)return;
  if(b.dataset.ph==='no'){window._wrAfterPh=0;phClose();return}
  let i=$('#ph-file');if(!i){i=document.createElement('input');i.type='file';i.id='ph-file';i.accept='image/*';i.hidden=true;i.addEventListener('change',()=>{const f=i.files&&i.files[0];i.value='';if(f)phSave(f)});document.body.appendChild(i)}i.click()});
