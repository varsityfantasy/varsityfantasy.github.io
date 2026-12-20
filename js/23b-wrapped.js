/* Season Wrapped (Zed Hornby sample card). Tokens: +1,000 once for a first story share; +1,500 for each friend who claims your gifted link (max 10) and +1,500 for the friend who claims.
   Data: picks/<uid>.wr = {s:when, g:{code:when}, c:{code,by,at}}. The page itself lives in wrapped/ and talks to this file by postMessage (same origin only). */
const WR_SHARE=1000,WR_GIFT=1500,WR_MAX=10,WR_SENT_MAX=20;
const wrRec=u=>(S.picks&&S.picks[u]&&S.picks[u].wr)||{};
let _wrX=null,_wrRev=-1;
function wrIx(){
  if(_wrX&&_wrRev===_rev)return _wrX;
  const by={},ok={},n={},cl=[];
  for(const [u,p] of Object.entries(S.picks||{})){const w=p&&p.wr;if(!w)continue;for(const c of Object.keys(w.g||{}))by[c]=u;if(w.c&&w.c.code)cl.push([u,w.c])}
  cl.sort((a,b)=>(+a[1].at||0)-(+b[1].at||0));
  for(const [u,c] of cl){const s=by[c.code];if(!s||s===u||(n[s]||0)>=WR_MAX)continue;n[s]=(n[s]||0)+1;ok[u]=1}
  _wrRev=_rev;return _wrX={by,ok,n};
}
function wrBonus(u){try{const x=wrIx();return(wrRec(u).s?WR_SHARE:0)+(x.ok[u]?WR_GIFT:0)+WR_GIFT*(x.n[u]||0)}catch(_){return 0}}
const wrOn=()=>{try{const p=myProfile();return !!(ME.uid&&p&&ZH.test(p.name||'')&&claimOf(p)==='yes')}catch(_){return false}};
(()=>{try{const w=new URLSearchParams(location.search).get('w');if(w&&/^[0-9a-f]{8}-[0-9a-z]{3}$/.test(w))localStorage.setItem('vs-wr',w)}catch(_){}})();
let _wrF=null;
function wrSend(m){try{_wrF&&_wrF.contentWindow.postMessage(Object.assign({wr:'state'},m),location.origin)}catch(_){}}
function wrClose(){const o=document.getElementById('wr-o');if(o)o.remove();_wrF=null;try{render()}catch(_){}}
function wrOpen(code){
  wrClose();const o=document.createElement('div');o.id='wr-o';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Season Wrapped');
  const q='?app=1&b='+bank(ME.uid)+'&sh='+(wrRec(ME.uid).s?1:0)+(code?'&mode=recv&w='+encodeURIComponent(code):'');
  o.innerHTML=`<iframe title="Season Wrapped" src="wrapped/index.html${q}" allow="autoplay"></iframe><button type="button" class="wr-x" aria-label="Close">&times;</button>`;
  document.body.appendChild(o);_wrF=o.querySelector('iframe');o.querySelector('.wr-x').onclick=wrClose;
}
function wrPut(patch){const w=wrRec(ME.uid);const nw=Object.assign({},w,patch);if(patch.g)nw.g=Object.assign({},w.g,patch.g);
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{wr:nw});_rev++;return upsert('picks/'+ME.uid,{wr:patch})}
function wrText(url){return `Zed Hornby's 2026 Wrapped card on Varsity, the free fantasy game for high school sports: ${url}`}
function wrShareOut(title,text,url){return navigator.share?navigator.share({title,text,url}):Promise.reject(0)}
window.addEventListener('message',async e=>{
  if(e.origin!==location.origin||!_wrF||e.source!==_wrF.contentWindow)return;const d=e.data;if(!d||typeof d!=='object'||!d.wr)return;
  try{
    if(d.wr==='close'){wrClose();return}
    if(ME.mode!=='live'){if(d.wr==='claim')wrSend({claim:'login'});else say('Sign in to use this.');return}
    if(d.wr==='share'){
      if(!navigator.share){say('Sharing is not available on this device.');return}
      try{await wrShareOut('Zed Hornby 2026 Wrapped',wrText(location.origin+'/'),location.origin+'/')}catch(_){return}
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
      if((x.n[by]||0)>=WR_MAX){wrSend({claim:'full'});return}
      await wrPut({c:{code,by,at:NOW()}});try{localStorage.removeItem('vs-wr')}catch(_){}
      wrSend({claim:'ok',bal:bank(ME.uid)});return}
  }catch(_){say('Something went wrong. Try again.')}
});
/* a friend opened a gift link: show it once they are signed in and set up */
let _wrDone=false;
function wrLinkRun(){
  if(_wrDone||ME.mode!=='live'||!ME.uid||!S.loaded.picks||!S.loaded.profiles)return;let c='';try{c=localStorage.getItem('vs-wr')||''}catch(_){}if(!c)return;
  if(typeof mustSetup==='function'&&mustSetup())return;_wrDone=true;
  try{localStorage.removeItem('vs-wr')}catch(_){}
  if(wrRec(ME.uid).c||wrIx().by[c]===ME.uid||!wrIx().by[c])return;wrOpen(c);
}
