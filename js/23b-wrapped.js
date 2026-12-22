/* Season Wrapped (every verified football player gets their own card). Tokens: +1,500 once for a first story share; +100 for the friend who claims your gifted link (max 10) and +100 for that friend. A gift code pays ONE claimer: the earliest claim by `at` wins.
   Data: picks/<uid>.wr = {s:when, g:{code:when}, c:{code,by,at}}. The page itself lives in wrapped/ and talks to this file by postMessage (same origin only). */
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
/* Eligible = live account, football player profile, claimed (claimOf: the profile matches a box-score player) and has Wrapped data (owner, Dec 21: claimed is enough, no photo needed).
   Everyone else in the football app still sees the banner and the pack, locked; the pack's button opens profile setup (openGate) to claim. */
/* Owner (Dec 21): Ari Borkar's admin account opens Wrapped with no claim needed (his own card if his profile matches a player, else the Zed Hornby sample). Only that account: server admin flag + his name or email. */
function wrAri(){try{if(ME.mode!=='live'||!ME.uid||!ME.admin||FG_SPORT!=='fb')return null;const p=myProfile()||{};
  if(!/ari\s*borkar/i.test(p.name||'')&&!/borkar/i.test(ME.email||''))return null;
  const own=p.role==='player'&&wrData(p);if(own)return {ok:true,p};const z={role:'player',sport:'fb',name:'Zed Hornby',school:"Bishop's"};return wrData(z)?{ok:true,p:z}:null}catch(_){return null}}
function wrElig(){
  try{const a=wrAri();if(a)return a;const p=myProfile();if(ME.mode!=='live'||!ME.uid||!p||p.role!=='player'||FG_SPORT!=='fb'||(p.sport||'fb')!=='fb'||claimOf(p)!=='yes')return {ok:false};
    return typeof wrData==='function'&&wrData(p)?{ok:true,p}:{ok:false}}catch(_){return {ok:false}}
}
const wrOn=()=>wrElig().ok;
const wrLockOn=()=>{try{return ME.mode==='live'&&!!ME.uid&&FG_SPORT==='fb'}catch(_){return false}};
function wrPrev(){try{const p=myProfile();return p&&p.role==='player'&&typeof wrData==='function'?wrData(p)||null:null}catch(_){return null}}
/* Owner (Dec 21): one big Wrapped banner at the top of every screen in the football app (replaces the small Me-tab card). */
function wrBanner(){if(!cfgOn('wrapped'))return '';
  const e=wrElig(),ok=e.ok;if(!ok&&!wrLockOn())return '';
  return `<button type="button" class="wrt${ok?'':' wrt-lk'}" data-act="wrOpen" aria-label="${ok?'Open your 2026 Wrapped':'Your 2026 Wrapped: claim your player profile to open it'}">`+
    `<span class="wrt-beam" aria-hidden="true"></span><span class="wrt-pk" aria-hidden="true"><i></i><b>W</b><i></i></span>`+
    `<span class="wrt-t"><span class="wrt-k">2026 season</span><b class="wrt-h">Wrapped</b>`+
    `<small>${esc(ok?cfgTxt('wrapped_line','Your season is in the pack. Tear it open.'):cfgTxt('wrapped_locked_line','Your season pack is here. Claim your player profile to open it.'))}</small></span>`+
    `<span class="wrt-go">${ok?'Open':'See it'}</span></button>`;
}
function wrTop(){try{let el=document.getElementById('wrTop');const h=wrBanner();
  if(!el){if(!h)return;const b=document.getElementById('banner');if(!b)return;el=document.createElement('div');el.id='wrTop';b.parentNode.insertBefore(el,b)}
  if(el.innerHTML!==h)el.innerHTML=h}catch(_){}}
/* /?w=me (the Wrapped email): opens the signed-in player's OWN Wrapped. One link for everyone: it holds no account or token, so a forwarded email opens the reader's own. Kept through login, then used once. */
(()=>{try{const q=new URLSearchParams(location.search);if(q.get('w')!=='me')return;localStorage.setItem('vs-wr-me','1');q.delete('w');const r=q.toString();history.replaceState(null,'',location.pathname+(r?'?'+r:'')+location.hash)}catch(_){}})();
(()=>{try{const w=new URLSearchParams(location.search).get('w');if(w&&/^[0-9a-f]{8}-[0-9a-z]{3}$/.test(w))localStorage.setItem('vs-wr',w)}catch(_){}})();
let _wrF=null,_wrLk=false;
function wrSend(m){try{_wrF&&_wrF.contentWindow.postMessage(Object.assign({wr:'state'},m),location.origin)}catch(_){}}
function wrClose(){const o=document.getElementById('wr-o');if(o)o.remove();_wrF=null;try{render()}catch(_){}}
function wrOpen(code){
  const lock=!code&&!wrElig().ok;if(lock&&!wrLockOn())return;
  wrClose();_wrLk=lock;const o=document.createElement('div');o.id='wr-o';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Season Wrapped');
  const q='?app=1&b='+bank(ME.uid)+'&sh='+(wrRec(ME.uid).s?1:0)+(code?'&mode=recv&w='+encodeURIComponent(code):'')+(lock?'&lock=1':'');
  o.innerHTML=`<iframe title="Season Wrapped" src="wrapped/index.html${q}" allow="autoplay"></iframe><button type="button" class="wr-x" aria-label="Close">&times;</button>`;
  document.body.appendChild(o);_wrF=o.querySelector('iframe');o.querySelector('.wr-x').onclick=wrClose;
}
function wrPut(patch){const w=wrRec(ME.uid);const nw=Object.assign({},w,patch);if(patch.g)nw.g=Object.assign({},w.g,patch.g);
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{wr:nw});_rev++;return upsert('picks/'+ME.uid,{wr:patch})}
function wrText(url){return `${(myProfile()||{}).name||'My'}${(myProfile()||{}).name?'\'s':''} 2026 Wrapped card on Varsity, the free fantasy game for high school sports: ${url}`}
function wrShareOut(title,text,url){return navigator.share?navigator.share({title,text,url}):Promise.reject(0)}
window.addEventListener('message',async e=>{
  if(e.origin!==location.origin||!_wrF||e.source!==_wrF.contentWindow)return;const d=e.data;if(!d||typeof d!=='object'||!d.wr)return;
  try{
    if(d.wr==='close'){wrClose();return}
    if(d.wr==='ready'){const e=wrElig();_wrF.contentWindow.postMessage(e.ok?{wr:'player',p:wrData(e.p)}:_wrLk?{wr:'player',p:wrPrev(),lock:true}:{wr:'player',p:null},location.origin);return}
    if(d.wr==='unlock'){wrClose();try{openGate()}catch(_){}return}
    if(ME.mode!=='live'){if(d.wr==='claim')wrSend({claim:'login'});else say('Sign in to use this.');return}
    if((d.wr==='share'||d.wr==='gift')&&!wrElig().ok){say('Claim your player profile to unlock Wrapped.');return}
    if(d.wr==='share'){
      if(!navigator.share){say('Sharing is not available on this device.');return}
      try{await wrShareOut(((myProfile()||{}).name||'My')+' 2026 Wrapped',wrText(location.origin+'/'),location.origin+'/')}catch(_){return}
      if(!wrRec(ME.uid).s){await wrPut({s:NOW()});say(`+${WR_SHARE.toLocaleString()} tokens for sharing`)}
      wrSend({shared:1,bal:bank(ME.uid)});return}
    if(d.wr==='gift'){
      const w=wrRec(ME.uid);if(Object.keys(w.g||{}).length>=WR_SENT_MAX){say('That is a lot of gifts. Wait for your friends to open them.');return}
      const code=refCode(ME.uid)+'-'+Math.random().toString(36).slice(2,5).padEnd(3,'x'),url=location.origin+'/?w='+code;
      await wrPut({g:{[code]:NOW()}});wrSend({link:url});
      const t=`I sent you my Varsity Wrapped card. Open it and we each get ${WR_GIFT.toLocaleString()} tokens: ${url}`;
      try{await wrShareOut('A gift from '+((myProfile()||{}).name||'a friend'),t,url)}catch(_){try{await navigator.clipboard.writeText(url);say('Link copied')}catch(_){}}
      return}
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
