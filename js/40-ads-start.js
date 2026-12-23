
/* ---------- rewarded sponsor spot: watch a sponsor for a few seconds, then collect tokens ---------- */
/* One place that pays out: used by both the sponsor card and the native rewarded video. */
async function adGrant(){
  if(!adLeft(ME.uid))return false;
  const a=adOf(ME.uid),day=adDay(),nx={d:day,n:(a.d===day?+a.n||0:0)+1,t:(+a.t||0)+ADS.reward};
  const ok=await act(()=>upsert('picks/'+ME.uid,{ad:nx}),'+'+ADS.reward+' tokens');
  if(ok){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{ad:nx});useAd();try{dtMark(['ad'])}catch(_){}}
  return !!ok}
/* Native app only (Capacitor + AdMob): real rewarded video. iOS uses the real Varsity Fantasy rewarded unit; Android still has the Google test id (no Android unit yet).
   Teen-safe: ads are non-personalized, tagged under-age-of-consent and capped at Teen content. Returns true if it handled the tap. */
const ADMOB={android:'ca-app-pub-3940256099942544/5224354917',ios:'ca-app-pub-5098298733842025/3124255039',test:false};
let _amInit=null;
async function adNative(rv,claim){
  const C=window.Capacitor,am=C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.AdMob;if(!am)return false;
  try{
    if(!_amInit)_amInit=am.initialize({initializeForTesting:ADMOB.test,tagForUnderAgeOfConsent:true,tagForChildDirectedTreatment:false,maxAdContentRating:'Teen'});
    await _amInit;
    let rewarded=false;const h=await am.addListener('onRewardedVideoAdReward',()=>{rewarded=true});
    try{await am.prepareRewardVideoAd({adId:C.getPlatform()==='ios'?ADMOB.ios:ADMOB.android,isTesting:ADMOB.test,npa:true});   /* npa: non-personalized, so the app never needs Apple's tracking question */
        await am.showRewardVideoAd()}finally{try{h.remove()}catch(_){}}
    if(rewarded){if(rv)rv();else if(await adGrant())render()}
    else say(rv?(claim?'Watch the full video to claim your reward.':'Watch the full video to keep playing.'):'Watch the full video to earn tokens.');
    return true}
  catch(e){return false}   /* no fill or plugin error: fall back to the sponsor card */
}
/* App Review 2.5.18: people can report a bad ad, from the sponsor card and from Settings (which covers Google's full-screen videos) */
const AD_MAIL='varsityfantasysupport@gmail.com';
function adReport(name){
  const body=`What was wrong with the ad?\n\n\nAd: ${name||'(what it was for)'}\nWhen: ${new Date().toLocaleString()}\nApp: ${APP_BUILD}`;
  say('Opening an email to '+AD_MAIL);
  location.href='mailto:'+AD_MAIL+'?subject='+encodeURIComponent('Report an ad')+'&body='+encodeURIComponent(body)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act="adReport"]');if(t)adReport(t.dataset.ad||'')});
async function adPlay(rv,claim){   /* rv: a function to run when the video is finished instead of paying tokens (Field Goal / Hoops revive) */
  if(typeof rv!=='function')rv=null;const KP=claim?'Claim reward':'Keep playing';
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||document.getElementById('adov'))return;
  if(!adsOn()){say('Sponsor videos are off right now.');return}
  if(!rv&&!adLeft(ME.uid)){say('You have used today’s sponsor spots. Back tomorrow.');return}
  useAdStart();
  if(await adNative(rv,claim))return;
  const sp=ADS.sponsors[Math.floor(Math.random()*ADS.sponsors.length)]||ADS.sponsors[0];
  const o=document.createElement('div');o.id='adov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Sponsor');
  const vid=sp.video||'';
  o.innerHTML=`<div class="adc"><span class="adt">Sponsored</span>
    ${vid?`<div class="adv"><video src="${esc(vid)}" playsinline webkit-playsinline preload="auto" disablepictureinpicture controlslist="nodownload noremoteplayback"></video><button type="button" class="adtap">▶ Tap to play</button><button type="button" class="adsnd" aria-label="Sound">🔊</button></div>`:`<div class="adm">${sp.img?`<img src="${esc(sp.img)}" alt="">`:`<img class="adg" src="logo.png" alt="">`}<h3>${esc(sp.name)}</h3><p>${esc(sp.line||'')}</p>${sp.url?`<a class="adl" href="${esc(sp.url)}" target="_blank" rel="noopener sponsored">Learn more</a>`:''}</div>`}
    <div class="adbar"><i></i></div>
    <button type="button" class="adgo" disabled>Collect in <span id="adn">${ADS.secs}</span>s</button>
    <button type="button" class="adx">No thanks</button>
    <button type="button" class="adx adrep" data-act="adReport" data-ad="${esc(sp.name)}">Report this ad</button></div>`;
  document.body.appendChild(o);document.documentElement.style.overflow='hidden';
  let left=ADS.secs,last=Date.now(),done=false;const bar=o.querySelector('.adbar i'),go=o.querySelector('.adgo'),n=o.querySelector('#adn');
  const close=()=>{if(iv)clearInterval(iv);try{o.querySelector('video').pause()}catch(_){}o.remove();document.documentElement.style.overflow=''};
  const V=o.querySelector('video');
  if(V){   /* real video: the clock is the video itself; it only counts while it is playing and the page is visible */
    const box=o.querySelector('.adv'),snd=o.querySelector('.adsnd');let nat=false;
    go.textContent=rv?(claim?'Watch to the end to claim your reward':'Watch to the end to keep playing'):'Watch to the end to collect';
    const start=()=>{const r=V.play();if(r&&r.catch)r.catch(()=>{V.muted=true;snd.textContent='🔇';const r2=V.play();if(r2&&r2.catch)r2.catch(()=>box.classList.add('paused'))})};
    V.addEventListener('playing',()=>box.classList.remove('paused'));
    V.addEventListener('pause',()=>{if(!V.ended&&!document.hidden)box.classList.add('paused')});
    V.addEventListener('timeupdate',()=>{if(V.duration)bar.style.width=Math.min(100,100*V.currentTime/V.duration)+'%'});
    V.addEventListener('seeking',()=>{if(!done&&V.currentTime>mx+1)V.currentTime=mx;});   /* no skipping ahead */
    let mx=0;V.addEventListener('timeupdate',()=>{if(V.currentTime>mx&&V.currentTime<mx+1.5)mx=V.currentTime});
    V.addEventListener('ended',()=>{done=true;bar.style.width='100%';go.disabled=false;go.textContent=rv?KP:'Collect +'+ADS.reward+' tokens'});
    V.addEventListener('error',()=>{V.remove();box.innerHTML='<p style="margin:0;padding:40px 12px;color:#C9D6F2">Could not load the video. Try again in a moment.</p>'});
    box.querySelector('.adtap').onclick=start;
    snd.onclick=()=>{V.muted=!V.muted;snd.textContent=V.muted?'🔇':'🔊'};
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&!done){V.pause();box.classList.add('paused')}});
    start();
  }
  const iv=V?0:setInterval(()=>{const now=Date.now();if(!document.hidden)left-=(now-last)/1000;last=now;       /* the clock only runs while the page is visible */
    if(left<=0&&!done){done=true;left=0;go.disabled=false;go.textContent=rv?KP:'Collect +'+ADS.reward+' tokens'}else if(!done)n.textContent=Math.ceil(left);
    bar.style.width=Math.min(100,100*(1-left/ADS.secs))+'%'},200);
  o.querySelector('.adx:not(.adrep)').onclick=close;
  go.onclick=async()=>{if(!done||go.dataset.b)return;go.dataset.b='1';
    if(rv){close();rv();return}
    if(!adLeft(ME.uid)){close();return}
    const ok=await adGrant();close();if(ok)render()};
  go.focus&&0;
}

/* ---------- sport switch: a football spins into a basketball, or back ---------- */
function sportCut(href,label,opt){
 opt=opt||{};
 if(document.getElementById('cut'))return;
 const go=()=>{try{sessionStorage.setItem('vsCut','1')}catch(_){}location.href=href+location.hash};
 if(opt.freeze==null&&matchMedia('(prefers-reduced-motion: reduce)').matches){go();return}
 /* a dark circle wipes out from the switch you tapped, with a gold edge, and the new sport's icon spins in. About half a second, never white. */
 const toB=/basketball/i.test(href),END=520;
 const cv=document.createElement('canvas');cv.id='cut';cv.setAttribute('aria-hidden','true');
 cv.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:9998;touch-action:none;cursor:pointer';
 const dpr=Math.min(2,window.devicePixelRatio||1),W=cv.width=Math.round(innerWidth*dpr),H=cv.height=Math.round(innerHeight*dpr),g=cv.getContext('2d');document.body.appendChild(cv);
 const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),eo=u=>1-Math.pow(1-cl(u,0,1),3),back=u=>{u=cl(u,0,1);const c=1.9;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)};
 const fr=opt.from,ox=fr?(fr.left+fr.width/2)*dpr:W/2,oy=fr?(fr.top+fr.height/2)*dpr:H*.1,RMAX=Math.hypot(Math.max(ox,W-ox),Math.max(oy,H-oy))+10,R=Math.min(W,H)*.17;
 const FB=[new Path2D('M4.2 19.8C2.6 14 6 6.2 14.6 4.4c2.5-.5 4.4-.3 5.2-.2.2.8.4 2.7-.2 5.2C17.8 18 10 21.4 4.2 19.8z'),new Path2D('M9.2 14.8l5.6-5.6M11.4 10.4l2.2 2.2M9.4 12.4l2.2 2.2M13.2 8.6l2.2 2.2')];
 const BB=[new Path2D('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z'),new Path2D('M3 12h18M12 3v18M5.6 5.6c3.3 3.2 3.3 9.6 0 12.8M18.4 5.6c-3.3 3.2-3.3 9.6 0 12.8')];
 const icon=(ps,r,a)=>{const k=r*3/24;g.save();g.globalAlpha=a;g.scale(k,k);g.translate(-12,-12);g.strokeStyle='#FFC23D';g.lineWidth=1.8;g.lineCap='round';g.lineJoin='round';g.shadowColor='rgba(255,194,61,.6)';g.shadowBlur=8;for(const q of ps)g.stroke(q);g.restore()};
 const draw=t=>{
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  const u=cl(t/END,0,1),w=eo(u/.6),r=RMAX*w;
  g.fillStyle='#050b1e';g.beginPath();g.arc(ox,oy,r,0,Math.PI*2);g.fill();
  if(w<1){g.strokeStyle='rgba(255,194,61,'+(1-w)+')';g.lineWidth=7*dpr;g.beginPath();g.arc(ox,oy,r,0,Math.PI*2);g.stroke()}
  const v=cl((u-.22)/.6,0,1);
  if(v>0){g.save();g.translate(W/2,H/2);g.rotate((1-eo(v))*-Math.PI/2);const sc=back(v);g.scale(sc,sc);icon(toB?BB:FB,R,cl(v*2,0,1));g.restore()}
 };
 if(opt.freeze!=null){draw(opt.freeze);return}
 let t0=null,done=false;const fin=()=>{if(!done){done=true;go()}};
 cv.addEventListener('pointerdown',fin);
 const loop=ts=>{if(done)return;if(t0==null)t0=ts;const tr=ts-t0;draw(tr);if(tr>=END){fin();return}requestAnimationFrame(loop)};
 requestAnimationFrame(loop);setTimeout(fin,END+800);
}

/* bottom tab bar: hide on scroll down, show on scroll up or near the top/bottom of the page */
(()=>{let last=scrollY,tk=false,hid=false;const set=h=>{if(h!==hid){hid=h;document.documentElement.classList.toggle('navhide',h)}};
  const f=()=>{tk=false;const y=scrollY,d=y-last;if(Math.abs(d)<6)return;const atEnd=innerHeight+y>=document.documentElement.scrollHeight-4;
    set(d>0&&y>90&&!atEnd);last=y};
  addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(f)}},{passive:true});
  addEventListener('hashchange',()=>{set(false);last=scrollY})})();
route();
boot();

