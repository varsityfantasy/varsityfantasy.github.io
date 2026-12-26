/* Season Wrapped (every verified football player gets their own card). Tokens: +1,500 once for a first story share; +100 for the friend who claims your gifted link (max 10) and +100 for that friend. A gift code pays ONE claimer: the earliest claim by `at` wins.
   Data: picks/<uid>.wr = {s:when, g:{code:when}, c:{code,by,at}, o:first opened, n:times}. The page itself lives in wrapped/ and talks to this file by postMessage (same origin only). */
const WR_SHARE=1500,WR_GIFT=100,WR_MAX=10,WR_SENT_MAX=20;
const wrRec=u=>(S.picks&&S.picks[u]&&S.picks[u].wr)||{};
let _wrX=null,_wrRev=-1;
function wrIx(){
  if(_wrX&&_wrRev===_rev)return _wrX;
  const by={},ok={},n={},win={},cl=[];
  for(const [u,p] of Object.entries(S.picks||{})){const w=p&&p.wr;if(!w)continue;for(const c of Object.keys(w.g||{}))by[c]=u;if(w.c&&w.c.code)cl.push([u,w.c])}
  cl.sort((a,b)=>((+a[1].at||0)-(+b[1].at||0))||(a[0]<b[0]?-1:a[0]>b[0]?1:0));
  for(const [u,c] of cl){const s=by[c.code];if(!s||s===u||win[c.code]||(n[s]||0)>=WR_MAX)continue;win[c.code]=u;n[s]=(n[s]||0)+1;ok[u]=1}
  _wrRev=_rev;return _wrX={by,ok,n,win};
}
function wrBonus(u){try{const x=wrIx();return(wrRec(u).s?WR_SHARE:0)+(x.ok[u]?WR_GIFT:0)+WR_GIFT*(x.n[u]||0)}catch(_){return 0}}
/* Eligible = live account, football player profile, claimed (plFind: the profile matches a box-score player of his own section) has a 2026 game line and has added a profile photo (owner, Dec 24). A photo still waiting for approval counts, and shows on his own card only.
   Everyone else in the football app still sees the banner and the pack, locked; the pack's button opens profile setup (openGate) to claim.
   A player outside San Diego can only be matched once his section's file is loaded (up to 1 MB), so the banner never loads it: until then the state is 'wait', and opening the pack loads it. */
/* Owner (Dec 21): Ari Borkar's admin account opens Wrapped with no claim needed (his own card if his profile matches a player, else the Zed Hornby sample). Only that account: server admin flag + his name or email. */
function wrAri(){try{if(ME.mode!=='live'||!ME.uid||!ME.admin||FG_SPORT!=='fb')return null;const p=myProfile()||{};
  if(!/ari\s*borkar/i.test(p.name||'')&&!/borkar/i.test(ME.email||''))return null;
  const own=p.role==='player'&&wrSides(p);if(own)return {ok:true,p};const z={role:'player',sport:'fb',sec:HOME_SEC,name:'Zed Hornby',school:"Bishop's"};return wrSides(z)?{ok:true,p:z}:null}catch(_){return null}}
/* {ok, p} or {ok:false, why}: 'wait' (section not loaded yet), 'maybe' (San Diego: not in stats.js, the section file is checked when he opens the pack), 'load' (it could not be loaded), 'claim', 'stats' (claimed, no game line this season), 'fan' */
/* his own photo: the one waiting for approval (newest), else the approved one */
let _wrPh={u:'',d:''};
const wrPhoto=()=>{const d=_wrPh.u===ME.uid&&_wrPh.d||(myProfile()||{}).photo;return photoOk(d)?d:''};
async function wrPend(){const u=ME.uid;if(ME.mode!=='live'||!u||!SB)return;try{const r=await SB.from('photo_queue').select('photo').eq('uid',u);if(!r.error)_wrPh={u,d:r.data[0]&&r.data[0].photo||''}}catch(_){}}
/* the photo rule sits on top of the claim rules. The admin preview (wrAri) is exempt */
function wrElig(){const e=wrWho();if(!e.ok||wrAri())return e;const d=wrPhoto();return d?{ok:true,p:Object.assign({},e.p,{photo:d})}:{ok:false,why:'photo',p:e.p}}
function wrPhotoAsk(){phClose();const o=document.createElement('div');o.id='phk';o.className='tut';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','phk-t');
  o.innerHTML='<div class="gcard phk"><h2 id="phk-t">Add your photo</h2><p class="muted">Wrapped opens once your profile has a photo of you.</p><div class="btns"><button type="button" class="btn" data-ph="pick">Choose a photo</button><button type="button" class="btn ghost" data-ph="no">Not now</button></div></div>';
  window._wrAfterPh=1;document.body.style.overflow='hidden';document.body.appendChild(o)}
function wrWho(){
  try{const a=wrAri();if(a)return a;const p=myProfile();if(ME.mode!=='live'||!ME.uid||FG_SPORT!=='fb')return {ok:false,why:'claim'};if(!p)return {ok:false,why:'claim'};if(p.role!=='player')return {ok:false,why:p.role==='fan'?'fan':'claim'};if((p.sport||'fb')!=='fb')return {ok:false,why:'claim'};
    const sc=prSec(p);if(sc!==HOME_SEC&&!SECP[sc])return {ok:false,why:SBR.err['wk:'+sc]||SBR.err.idx||(SBR.idx&&SBR.idx.sections&&_wrIdx&&!SECTIONS[sc])?'load':'wait',p};
    if(sc!==HOME_SEC&&SECP[sc].tot)return {ok:false,why:'load',p};
    if(wrSides(p))return {ok:true,p};if(sc===HOME_SEC&&!_wrSD)return {ok:false,why:'maybe',p};return {ok:false,why:plFind(p)||sc===HOME_SEC&&wrSDFind(p)?'stats':'claim',p}}catch(_){return {ok:false,why:'claim'}}
}
/* load what is needed to answer for one profile: the national section list, then his section's players. Resolves when wrSides() can answer, or when loading failed */
let _wrIdx=false;
async function wrLoad(p,again){const sc=prSec(p);if(!p)return;if(sc===HOME_SEC){if(!wrSides(p))await wrSD();return}if(SECP[sc])return;
  if(again){delete SBR.err['wk:'+sc];delete SBR.err.idx}
  if(!SECTIONS[sc]){sbIdx();await wrTil(()=>SECTIONS[sc]||SBR.err.idx,15000);if(!SECTIONS[sc]){_wrIdx=true;return}}
  secPl(sc);await wrTil(()=>SECP[sc]||SBR.err['wk:'+sc],30000)}
const wrOn=()=>wrElig().ok;
const wrLockOn=()=>{try{return ME.mode==='live'&&!!ME.uid&&FG_SPORT==='fb'}catch(_){return false}};
/* Owner (Dec 21): one big Wrapped banner at the top of every screen in the football app (replaces the small Me-tab card). */
function wrBanner(){if(!cfgOn('wrapped'))return '';
  const e=wrElig(),ok=e.ok||(e.why==='wait'||e.why==='load')&&!!wrPhoto();if(!ok&&!wrLockOn())return '';
  return `<button type="button" class="wrt${ok?'':' wrt-lk'}" data-act="wrOpen" aria-label="${ok?'Open your 2026 Wrapped':'Your 2026 Wrapped: claim your player profile to open it'}">`+
    `<span class="wrt-beam" aria-hidden="true"></span><span class="wrt-pk" aria-hidden="true"><i></i><b>W</b><i></i></span>`+
    `<span class="wrt-t"><span class="wrt-k">2026 season</span><b class="wrt-h">Wrapped</b>`+
    `<small>${esc(ok?cfgTxt('wrapped_line','Your season is in the pack. Tear it open.'):cfgTxt('wrapped_locked_line',e.why==='photo'||e.why==='wait'||e.why==='load'?'Add your profile photo to open your season pack.':'Your season pack is here. Claim your player profile to open it.'))}</small></span>`+
    `<span class="wrt-go">${ok?'Open':'See it'}</span></button>`;
}
function wrTop(){try{let el=document.getElementById('wrTop');const h=wrBanner();
  if(!el){if(!h)return;const b=document.getElementById('banner');if(!b)return;el=document.createElement('div');el.id='wrTop';b.parentNode.insertBefore(el,b)}
  if(el.innerHTML!==h)el.innerHTML=h}catch(_){}}
/* /?w=me (the Wrapped email): opens the signed-in player's OWN Wrapped. One link for everyone: it holds no account or token, so a forwarded email opens the reader's own. Kept through login, then used once. */
(()=>{try{const q=new URLSearchParams(location.search);if(q.get('w')!=='me')return;localStorage.setItem('vs-wr-me','1');q.delete('w');const r=q.toString();history.replaceState(null,'',location.pathname+(r?'?'+r:'')+location.hash)}catch(_){}})();
(()=>{try{const w=new URLSearchParams(location.search).get('w');if(w&&/^[0-9a-f]{8}-[0-9a-z]{3}$/.test(w))localStorage.setItem('vs-wr',w)}catch(_){}})();
let _wrF=null,_wrLk=false,_wrCd='';
/* links always point at the website: inside the iPhone app location.origin is the app's own address, which nobody else can open */
const wrSite=()=>WEB_HOME;
function wrSend(m){try{_wrF&&_wrF.contentWindow.postMessage(Object.assign({wr:'state'},m),location.origin)}catch(_){}}
function wrPlayer(m){try{_wrF&&_wrF.contentWindow.postMessage(Object.assign({wr:'player',p:null},m),location.origin)}catch(_){}}
function wrClose(){const o=document.getElementById('wr-o');if(o)o.remove();document.documentElement.classList.remove('wr-on');_wrF=null;try{render()}catch(_){}}
function wrOpen(code){
  if(!code&&!wrOn()&&!wrLockOn())return;
  wrClose();_wrCd=code||'';const o=document.createElement('div');o.id='wr-o';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Season Wrapped');
  const q='?app=1&b='+bank(ME.uid)+'&sh='+(wrRec(ME.uid).s?1:0)+(code?'&mode=recv&w='+encodeURIComponent(code):'');
  o.innerHTML=`<iframe title="Season Wrapped" src="wrapped/index.html${q}" allow="autoplay; web-share; clipboard-write; accelerometer; gyroscope"></iframe><button type="button" class="wr-x" aria-label="Close">&times;</button>`;
  document.body.appendChild(o);document.documentElement.classList.add('wr-on');_wrF=o.querySelector('iframe');o.querySelector('.wr-x').onclick=wrClose;
}
/* the page is ready: answer with the player. First what is known at once, then (a moment later, while he opens the pack) his whole story */
async function wrReady(again){
  const F=_wrF,still=()=>_wrF===F;
  if(_wrCd){const by=wrIx().by[_wrCd],p=by&&S.profiles&&S.profiles[by];if(p)await wrLoad(p,again);if(!still())return;   /* a gift shows the SENDER's card */
    const d=p&&wrData(p);wrPlayer({p:d||null,gift:1});if(!d)return;let f=null;try{f=await wrFull(p)}catch(_){}if(f&&still())wrPlayer({p:f,gift:1});return}
  await wrPend();if(!still())return;
  let e=wrElig();if(!e.ok&&e.p&&(e.why==='wait'||e.why==='maybe'||(again&&e.why==='load'))){await wrLoad(e.p,again);if(!still())return;e=wrElig();if(!e.ok&&(e.why==='wait'||e.why==='maybe'))e.why='load'}
  if(!e.ok){_wrLk=true;const p=myProfile();wrPlayer({lock:true,why:e.why,p:p&&p.name&&p.school?{name:p.name,school:p.school,num:'',pos:p.pos||'',posGroup:p.pos||'ATH',cards:[],story:{},logo:wrLogoUrl(prSec(p),p.school)}:null});return}
  _wrLk=false;const b=wrData(e.p);if(!b){wrPlayer({lock:true,why:'stats'});return}
  wrPlayer({p:b});let f=null,bad=0;try{f=await wrFull(e.p)}catch(x){bad=x==='load';try{if(!bad)logErr('Wrapped: '+(x&&x.message||x),'23c-wrapped-data.js',0)}catch(_){}}if(still())wrPlayer(bad?{lock:true,why:'load',p:Object.assign({},b,{story:{},cards:[],full:1})}:{p:f||Object.assign({},b,{full:1})})}
function wrPut(patch){const w=wrRec(ME.uid);const nw=Object.assign({},w,patch);if(patch.g)nw.g=Object.assign({},w.g,patch.g);
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{wr:nw});_rev++;return upsert('picks/'+ME.uid,{wr:patch}).catch(e=>{S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{wr:w});_rev++;throw e})}   /* not saved: take it back, so no tokens or link that only this phone knows about */
const wrMe=()=>(wrAri()&&wrElig().p||myProfile()||{}).name||'';
function wrText(url){const n=wrMe();return `${n?n+'\'s':'My'} 2026 Wrapped card on Varsity, the free fantasy game for high school sports: ${url}`}
const wrFile=(b,n)=>{try{return b?new File([b],n||'varsity-wrapped.png',{type:'image/png'}):null}catch(_){return null}};
/* true = shared, false = the person closed the share menu, null = this device cannot share */
async function wrShareOut(o,file){if(!navigator.share)return null;const f=file&&navigator.canShare&&navigator.canShare({files:[file]})?Object.assign({},o,{files:[file]}):o;
  try{await navigator.share(f);return true}catch(e){if(e&&(e.name==='AbortError'))return false;if(f!==o&&e&&e.name!=='NotAllowedError'){try{await navigator.share(o);return true}catch(_){}}return e&&e.name==='NotAllowedError'?null:false}}
const wrCopy=async t=>{try{await navigator.clipboard.writeText(t);return true}catch(_){try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.appendChild(a);a.select();const y=document.execCommand('copy');a.remove();return y}catch(_){return false}}};
function wrDown(b,n){const l=document.createElement('a'),u=URL.createObjectURL(b);l.href=u;l.download=n;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
window.addEventListener('message',async e=>{
  if(e.origin!==location.origin||!_wrF||e.source!==_wrF.contentWindow)return;const d=e.data;if(!d||typeof d!=='object'||!d.wr)return;
  try{
    if(d.wr==='close'){wrClose();return}
    if(d.wr==='ready'){await wrReady(!!d.retry);return}
    if(d.wr==='unlock'){const ph=wrElig().why==='photo';wrClose();try{ph?wrPhotoAsk():openGate()}catch(_){}return}
    if(ME.mode!=='live'){if(d.wr==='claim')wrSend({claim:'login'});else say('Sign in to use this.');return}
    if(d.wr==='opened'){   /* his own pack was torn open (not a gift, not view-as): the admin page counts these */
      if(!_wrCd&&!VA&&S.loaded.picks&&wrOn()){const w=wrRec(ME.uid);wrPut({o:w.o||NOW(),n:(+w.n||0)+1}).catch(()=>{})}return}
    if((d.wr==='share'||d.wr==='gift'||d.wr==='save')&&!wrOn()){say('Claim your profile and add your photo to unlock Wrapped.');return}
    if(d.wr==='save'){if(!(d.blob instanceof Blob)){say('That picture did not work. Try again.');return}cardPreview(d.blob,d.name||'varsity-wrapped.png','Varsity Wrapped card');return}
    if(d.wr==='share'){const url=wrSite(),file=wrFile(d.blob instanceof Blob?d.blob:null),ok=await wrShareOut({title:(wrMe()||'My')+' 2026 Wrapped',text:wrText(url)},file);
      if(ok===false)return;
      if(ok===null){const c=await wrCopy(wrText(url));if(d.blob instanceof Blob)wrDown(d.blob,'varsity-wrapped.png');say(d.blob?(c?'Picture saved and link copied. Post it from your phone for the tokens.':'Picture saved. Post it from your phone for the tokens.'):c?'Link copied':'Sharing is not available here.');return}
      if(!wrRec(ME.uid).s){try{await wrPut({s:NOW()});say(`+${WR_SHARE.toLocaleString()} tokens for sharing`)}catch(_){say('Shared, but your tokens did not save. Share again to get them.');return}}
      wrSend({shared:1,bal:bank(ME.uid)});return}
    if(d.wr==='gift'){
      const w=wrRec(ME.uid),had=/[?&]w=([0-9a-f]{8}-[0-9a-z]{3})$/.exec(String(d.link||'')),again=!!(had&&(w.g||{})[had[1]]);
      if(!again&&Object.keys(w.g||{}).length>=WR_SENT_MAX){say('That is a lot of gifts. Wait for your friends to open them.');return}
      const code=again?had[1]:refCode(ME.uid)+'-'+Math.random().toString(36).slice(2,5).padEnd(3,'x'),url=wrSite()+'?w='+code;
      const put=again?Promise.resolve():wrPut({g:{[code]:NOW()}});put.catch(()=>{});   /* the share menu must open straight from the tap, so the save runs beside it */
      const ok=await wrShareOut({title:'A gift from '+(wrMe()||'a friend'),text:`I sent you my Varsity Wrapped card. Open it and we each get ${WR_GIFT.toLocaleString()} tokens: ${url}`});
      try{await put}catch(_){say('That link did not save. Tap send again for a new one.');return}
      if(ok===null){const c=await wrCopy(url);say(c?'Link copied. Paste it in a message.':'Your link is ready to copy.')}
      wrSend({link:url,sent:ok===false?0:1});return}
    if(d.wr==='claim'){
      const code=String(d.code||'').toLowerCase(),x=wrIx(),by=x.by[code];
      if(!by){wrSend({claim:'bad'});return}
      if(by===ME.uid){wrSend({claim:'own'});return}
      if(wrRec(ME.uid).c){wrSend({claim:'used'});return}
      if(x.win[code]&&x.win[code]!==ME.uid){wrSend({claim:'taken'});return}
      if((x.n[by]||0)>=WR_MAX){wrSend({claim:'full'});return}
      await wrPut({c:{code,by,at:NOW()}});try{localStorage.removeItem('vs-wr')}catch(_){}
      wrSend({claim:'ok',bal:bank(ME.uid)});return}
  }catch(_){say('Something went wrong. Try again.')}
});
/* a friend opened a gift link: show it once they are signed in and set up */
let _wrDone=false;
function wrLinkRun(){
  if(_wrDone||ME.mode!=='live'||!ME.uid||!S.loaded.picks||!S.loaded.profiles)return;let c='',me='';try{c=localStorage.getItem('vs-wr')||'';me=localStorage.getItem('vs-wr-me')||''}catch(_){}if(!c&&!me)return;
  if(typeof mustSetup==='function'&&mustSetup())return;_wrDone=true;
  if(me){try{localStorage.removeItem('vs-wr-me')}catch(_){}if(cfgOn('wrapped')){wrOpen();return}if(!c)return}
  try{localStorage.removeItem('vs-wr')}catch(_){}
  if(wrRec(ME.uid).c||wrIx().by[c]===ME.uid||!wrIx().by[c])return;wrOpen(c);
}
