/* v359 (owner): a player's main sport is where the app opens. Once per visit (tab session): if you open the other sport's page,
   it switches to yours. Tapping the sport switch after that is never undone. */
/* v497 (owner): after login the Players, Stats and Games pages open on the section of the team you picked */
function secLand(){if(ME.mode!=='live'||!ME.uid||!(S.loaded.profiles||S.profiles[ME.uid])||!myProfile()||!myProfile().school)return;secSchools();const m=mySec();try{localStorage.setItem('vs-sec',m)}catch(_){}if(window.__secLand===m)return;window.__secLand=m;
  if(SECTIONS[m]){UI.psec=m;UI.sb=m;UI.sbtm=null;UI.sbw=null;UI.sbl='ALL';UI.school='ALL';UI.grade=0;if(m!==HOME_SEC)secPl(m);setTimeout(render,0)}}
function landGo(){const a=document.querySelector('a.sport-opt:not(.on)');if(!a)return;window.__landGo=1;sportCut(a.getAttribute('href'),(a.getAttribute('title')||'').toUpperCase(),{})}
/* v374 (owner): named accounts that must log in again and redo the profile step, once (marker saved on the profile as redo[id]) */
const REDO=[{id:'is-1',who:/^\s*isaac\s+smedra\s*$/i}];
/* v379 (owner): put specific accounts on their box-score player's profile. Matched by the login email or a profile name
   within 2 letters; the profile is set (and marked done, so no forced redo/setup) once per account (fx[id]). */
const PROFILE_FIX=[{id:'is-p1',em:/smedra/i,nm:'isaac smedra',set:{name:'Isaac Smedra',school:"Bishop's",role:'player',sport:'fb',pos:'DEF',posLabel:'DL'},redo:'is-1'},
  {id:'jp-p1',em:/peacock/i,nm:'justin peacock',sn:'peacock',sch:/san diego/i,set:{name:'Justin Peacock',school:'San Diego',role:'player',sport:'fb',pos:'DEF',posLabel:'DL'}},
  {id:'aa-p1',em:/abdallah/i,nm:'abdulhalam abdallah',sn:'abdallah',sch:/hoover/i,set:{name:'Abdul Abdallah',school:'Hoover',role:'player',sport:'fb'},msg:'You are now linked to your player profile, Abdul Abdallah (Hoover). Refresh the site to see your profile and stats in the Me tab.'}];   /* v716 owner: Abdulhalam Abdallah (Hoover) is the box-score player Abdul Abdallah */   /* v702 owner: put this account on Justin Peacock's player profile */
function profileFix(){if(ME.mode!=='live'||!ME.uid||VA||!S.loaded.profiles||window.__pfx)return;const p=myProfile()||{};
  for(const f of PROFILE_FIX){if((p.fx||{})[f.id]){/* already linked before the message existed: still send it once */if(f.msg&&S.loaded.picks&&!window.__pfm&&!((S.picks[ME.uid]||{}).an||{})['pf-'+f.id]&&nmNorm(p.name||'')===nmNorm(f.set.name)){window.__pfm=1;const pk=S.picks[ME.uid]||{},an=Object.assign({},pk.an,{['pf-'+f.id]:{m:f.msg,t:'Player profile linked',at:NOW()}});S.picks[ME.uid]=Object.assign({},pk,{an});upsert('picks/'+ME.uid,{an}).catch(()=>{})}continue}
    const hit=f.em.test(String(ME.email||''))||(p.name&&nmLev(nmNorm(p.name),f.nm)<=2)||(f.sn&&p.name&&nmNorm(p.name).includes(f.sn)&&f.sch&&f.sch.test(String(p.school||'')));if(!hit)continue;window.__pfx=1;
    const np=Object.assign({},p,f.set,{v:2,ob:OB_V,joinedAt:p.joinedAt||NOW(),fx:Object.assign({},p.fx,{[f.id]:1})});
    if(f.redo)np.redo=Object.assign({},p.redo,{[f.redo]:1});
    setDoc('profiles/'+ME.uid,np).then(()=>{/* v717: optional admin message, shown as the 'Message from Varsity' pop-up */if(f.msg){const pk=S.picks[ME.uid]||{},nt={m:f.msg,t:'Player profile linked',at:NOW()},an=Object.assign({},pk.an,{['pf-'+f.id]:nt});S.picks[ME.uid]=Object.assign({},pk,{an});upsert('picks/'+ME.uid,{an}).catch(()=>{})}
      if(!$('#gate').hidden&&$('#nm-form'))closeGate();say('Logged in as '+f.set.name+', '+f.set.school);render()}).catch(()=>{window.__pfx=0});return}}
function redoCheck(){if(ME.mode!=='live'||!ME.uid||VA||!S.loaded.profiles||window.__redo)return;const p=myProfile();if(!p)return;
  for(const r of REDO){if(!r.who.test(String(p.name||''))||(p.redo||{})[r.id])continue;window.__redo=1;
    upsert('profiles/'+ME.uid,{ob:0,redo:Object.assign({},p.redo,{[r.id]:1})}).then(()=>{try{sessionStorage.setItem('vs-reauth','1')}catch(_){}return SB.auth.signOut({scope:'local'})}).catch(()=>{}).finally(()=>location.reload());return}}
function setupCheck(){if(location.hash!=='#privacy'&&mustSetup()&&($('#gate').hidden||!$('#nm-form')))openName()}
function landCheck(){
  if(window.__land||!ME.uid||ME.mode!=='live'||!(S.loaded.profiles||S.profiles[ME.uid]))return;window.__land=1;
  let first=true;try{first=!sessionStorage.getItem('vs-landed');sessionStorage.setItem('vs-landed','1')}catch(_){first=!/vs-landed/.test(window.name);try{window.name+=' vs-landed'}catch(_){}}
  const pr=myProfile();try{champPop(pr)}catch(_){}if(first&&pr&&pr.role==='player'&&pr.sport&&pr.sport!==FG_SPORT)landGo();
}
/* v784 (owner): a football player from a school that won its division gets the Champions pop-up once per device (key vs-champ-<school>-<year>) */
function champPop(pr){if(!pr||pr.role!=='player'||(pr.sport&&pr.sport!=='fb')||!pr.school)return;const dv=champOf(pr.school);if(!dv)return;
  const k='vs-champ-2026-'+pr.school;try{if(localStorage.getItem(k))return;localStorage.setItem(k,'1')}catch(_){return}
  const g=((window.VARSITY_GAMES||{}).games||[]).filter(x=>x.k==='P'&&x.dv===dv).sort((a,b)=>a.d<b.d?1:-1)[0],w=g&&(g.hs>g.as?g.hs:g.as),l=g&&(g.hs>g.as?g.as:g.hs);
  setTimeout(()=>champShow(pr.school,dv,g?`Won the final ${w}-${l}`:''),1800)}
function champShow(school,dv,line){
  document.querySelectorAll('.cpx').forEach(e=>e.remove());
  const o=document.createElement('div');o.className='cpx';o.setAttribute('role','dialog');o.setAttribute('aria-label',school+' won the '+dv+' championship');
  const cup='M26 20h68c0 40-10 62-34 66-24-4-34-26-34-66z';
  const svg=`<svg viewBox="0 0 120 140" aria-hidden="true"><defs><linearGradient id="cpG" x1="0" x2="1"><stop offset="0" stop-color="#B8791A"/><stop offset=".35" stop-color="#FFE08A"/><stop offset=".6" stop-color="#FFC23D"/><stop offset="1" stop-color="#A86A10"/></linearGradient><linearGradient id="cpB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5a3a08"/><stop offset="1" stop-color="#2b1a03"/></linearGradient><linearGradient id="cpS" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="cpC"><path d="${cup}"/><rect x="22" y="14" width="76" height="10" rx="5"/></clipPath></defs>
   <path d="M26 30c-20 0-22 28 6 38M94 30c20 0 22 28-6 38" fill="none" stroke="url(#cpG)" stroke-width="6" stroke-linecap="round"/>
   <path d="M52 86h16l3 22H49z" fill="url(#cpG)"/><rect x="38" y="106" width="44" height="12" rx="3" fill="url(#cpG)"/><rect x="28" y="116" width="64" height="16" rx="4" fill="url(#cpB)"/><rect x="28" y="116" width="64" height="3" rx="1.5" fill="#FFC23D"/><rect x="44" y="122" width="32" height="6" rx="2" fill="#FFC23D" opacity=".85"/>
   <path d="${cup}" fill="url(#cpG)"/><rect x="22" y="14" width="76" height="10" rx="5" fill="#FFE08A"/><rect x="22" y="14" width="76" height="3" rx="1.5" fill="#fff6c8"/>
   <path d="M34 26c0 28 6 44 20 54-10-14-12-32-12-54z" fill="#fff" opacity=".28"/>
   <g clip-path="url(#cpC)"><rect class="cpx-sh" x="-30" y="0" width="34" height="140" fill="url(#cpS)" transform="skewX(-18)"/></g></svg>`;
  const T='CHAMPIONS'.split('').map((c,i)=>`<i style="animation-delay:${(1.3+i*.07).toFixed(2)}s">${c}</i>`).join('');
  let sp='';for(let i=0;i<16;i++){const a=Math.random()*6.28,r=110+Math.random()*90;sp+=`<b class="cpx-sp" style="left:calc(50% + ${Math.cos(a)*r}px);top:calc(38% + ${Math.sin(a)*r*.8}px);--z:${8+Math.random()*12|0}px;--d:${(1.4+Math.random()*2.2).toFixed(2)}s"></b>`}
  o.innerHTML=`<div class="cpx-rays"></div><div class="cpx-glow"></div>${sp}<div class="cpx-stage"><div class="cpx-fl"><div class="cpx-tr">${svg}</div><div class="cpx-lg">${slogo(school,64)}</div></div><div class="cpx-ring"></div></div><div class="cpx-t" aria-hidden="true">${T}</div><div class="cpx-s">${esc(school)}</div><div class="cpx-d">${esc(dv)} · 2026</div>${line?`<div class="cpx-f">${esc(line)}</div>`:''}<button class="cpx-b" type="button">Let's go</button>`;
  document.body.appendChild(o);try{navigator.vibrate&&navigator.vibrate([40,30,40,30,120])}catch(_){}
  /* confetti cannons from both bottom corners at the moment the trophy lands */
  setTimeout(()=>{if(!o.isConnected)return;const cols=['#FFC23D','#FFE08A','#fff','#2F6BFF','#3DDC84','#FF4F6D'],W=innerWidth,H=innerHeight;
    for(let n=0;n<110;n++){const left=n%2===0,e=document.createElement('i');e.className='cpx-cf';const w=6+Math.random()*7,h=w*(.4+Math.random()*.5);
      e.style.cssText=`left:${left?-6:W+6}px;top:${H+6}px;width:${w}px;height:${h}px;background:${cols[n%cols.length]};border-radius:${Math.random()<.3?'50%':'1px'}`;o.appendChild(e);
      const dx=(left?1:-1)*(W*(.25+Math.random()*.7)),up=H*(.45+Math.random()*.5),rot=(Math.random()*900-450);
      const a=e.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:`translate(${dx*.6}px,${-up}px) rotate(${rot*.5}deg)`,opacity:1,offset:.45},{transform:`translate(${dx}px,${H*.35}px) rotate(${rot}deg)`,opacity:0}],{duration:2400+Math.random()*1800,delay:Math.random()*350,easing:'cubic-bezier(.2,.7,.4,1)',fill:'forwards'});a.onfinish=()=>e.remove()}},1050);
  const close=()=>{o.classList.add('out');setTimeout(()=>o.remove(),420)};o.querySelector('.cpx-b').addEventListener('click',close);o.addEventListener('click',e=>{if(e.target===o)close()});setTimeout(()=>{if(o.isConnected)close()},20000);
}
/* ---------- v488 (owner): first-login tutorial ----------
   Every account sees it once, right after the profile step (profile.tut = TUT_V). Accounts that existed before it was added have no
   tut, so they see it the next time they open the app. Skip counts as seen. Settings > "How Varsity works" replays it. Bump TUT_V to show
   it to everyone again. It runs before the Welcome pack / gift popups (they wait while it is open) and uses its own #tut layer. */
const TUT_V=1;
const TUT={i:0,el:null,prev:null,replay:false,set:'main'};
const tutSvg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
/* v1004 (owner: "short and easy"): 4 steps, one big picture each and one line of text. The art uses real data and the real header buttons. */
function tutSteps(){
  if(TUT.set==='tp'||TUT.set==='promo')return tpTutSteps(TUT.set);
  const bb=FG_SPORT==='bb',ic=q=>{const e=document.querySelector(q);return e?e.outerHTML:''};
  /* v1041 (owner): full-screen guide on the dark page. The story: draft real players, call props, earn tokens, open packs for a better
     Varsity Bowl team. Every picture uses real players from the data. */
  let top=[];try{top=players().map(p=>({p,a:agg(p,'season')})).filter(x=>x.a.n>0&&!x.p.sample).sort((x,y)=>y.a.v-x.a.v).slice(0,3)}catch(_){}
  const ppg=x=>f1(x.a.v/(x.a.n||1)),nm=x=>esc(x.p.name),sc=x=>esc(x.p.school);
  const coin=coinIc(ME.uid||'',true),T=n=>`<em class="tg-t">${coin}${n}</em>`;
  let wl=0,wp=false;try{wp=!!spCan();wl=wp?0:(wpCan0()&&!invOf(ME.uid).sp2?wpLeft():0)}catch(_){}
  const P=top.length?top:[{p:{name:'Your player',school:'Your school',pos:'RB'},a:{v:24,n:1}}];
  // props lines: a real stat from the player's line, set just under their average
  const ln=x=>{const t=String(tickLine(x.p,x.a,true)).split(' · ')[0]||'',m=t.match(/^([\d.]+)\s*(.*)$/);return m?{v:Math.max(.5,Math.floor(+m[1])-.5),k:m[2]}:{v:99.5,k:'YDS'}};
  const card=(x,r,sz)=>{try{return x.p.key?cardArt('pc:'+x.p.key,r,sz):''}catch(_){return ''}};
  /* v1042 (owner): the draft step is a draft room on the clock with real player cards */
  const draft=`<div class="tg-room"><div class="tg-clk"><span><b>On the clock</b><small>Round 1, pick 3</small></span><em>0:42</em></div>
    <div class="tg-cards">${P.map((x,i)=>`<div class="tg-cw${i?'':' on'}">${card(x,['l','e','r'][i]||'r',150)||`<b>${nm(x)}</b>`}<small>${ppg(x)} pts/gm</small></div>`).join('')}</div></div>`;
  const slip=`<div class="tg-slip">${P.slice(0,2).map((x,i)=>{const l=ln(x);return `<div class="tg-leg"><span><b>${nm(x)}</b><small>${l.v} ${esc(l.k)}</small></span><span class="tg-ou"><i class="${i?'':'on'}">Over</i><i class="${i?'on':''}">Under</i></span></div>`}).join('')}${NOBET?`<div class="tg-pay"><span>Each right pick</span><b>${PICK_PTS} pts</b></div>`:`<div class="tg-pay"><span>2-pick slip</span><b>${T('100')}<i aria-hidden="true">→</i>${T('340')}</b></div>`}</div>`;
  const earn=`<div class="tg-earn">${[...(NOBET?[]:[['Props','Over or under on real players'],['Pick ’em','Call this week’s winners']]),['Field Goal','One kick a day'],['Varsity Bowl','Win games, win tokens']].map(([n,d])=>`<div><span><b>${n}</b><small>${d}</small></span>${T('+')}</div>`).join('')}</div>`;
  const pc=P[0],ov=pc.p.key?ovrOf(pc.p.key):0;
  const packs=`<div class="tg-flow"><div class="tg-pack"><b>V</b><small>Pack</small></div><i aria-hidden="true">→</i><div class="tg-realc">${card(pc,'e',180)||`<div class="tg-card" style="--rc:${RAR.e.c}"><small>Epic</small><b>${ov||88}</b><span>${nm(pc)}</span></div>`}</div><i aria-hidden="true">→</i><div class="tg-bowl"><small>Bowl team</small><b>76<i>+4</i></b></div></div>`;
  const tabsRows=[...document.querySelectorAll('.tabs [data-tab]')].map(a=>{const sv=a.querySelector('svg'),k=a.dataset.tab;
    const d={play:'Props, Pick ’em and games',players:'Every player’s stats',fantasy:'Your leagues and drafts',scores:'Games and box scores',me:'Profile and invites'}[k]||'';
    return `<div class="tg-tab"><span class="tg-ti">${sv?sv.outerHTML:''}</span><b>${esc(a.textContent.trim())}</b><small>${d}</small></div>`}).join('');
  return [
    {art:draft,t:'Draft your town’s best',b:`Start a league with friends and draft real high school players. Their ${FG_SPORT==='bb'?'game':'Friday night'} stats are your points.`},
    {art:slip,t:'Call the over or under',b:`Props: pick real players to beat their lines. ${NOBET?`Every right pick scores ${PICK_PTS} points.`:'Stack picks in one slip for a bigger payout.'}`},
    {art:earn,t:'Tokens everywhere',b:`${NOBET?'Games':'Every game'} in the <b>Play</b> tab ${NOBET?'pay':'pays'} tokens. Tokens have no cash value.`},
    {art:packs,t:'Packs build your team',b:`Spend tokens on packs. Better cards make a stronger Varsity Bowl team and ${NOBET?'add points to your right picks':'boost your props payouts'}.`},
    {art:`<div class="tg-tabs">${tabsRows}</div>`,t:'Five tabs. That’s it.',b:`Shop and Locker are up top, next to your tokens.`},
    {art:`<div class="tg-inv"><b>${coin}+1,000</b><small>for every friend who joins</small></div>`,t:'Bring your friends',b:`Invite them from the <b>Me</b> tab.`+(wl?` Your Welcome pack unlocks after 5 minutes in the app.`:wp?` Your Welcome pack is waiting in the Locker.`:''),cta:'Let’s play'}];
}
/* v550 (owner): Transfer Portal tutorial (first time you open the Portal, profiles.tpt) and a one-time big announcement of the
   listing bonus on the next app open (profiles.tpp). Both reuse the tour overlay (TUT.set 'tp' / 'promo'). */
function tpTutSteps(set){
  const coin=tutSvg('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 9.5h4.5a2 2 0 0 1 0 4H10a2 2 0 0 0 0 4h5"/>'),
    portal=tutSvg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4"/>'),
    gavel=tutSvg('<path d="M14 4l6 6M11 7l6 6M8 10l6-6 6 6-6 6zM4 20l7-7"/>'),
    swap=tutSvg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'),
    box=tutSvg('<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>');
  const bonus=`<p><b>${TP_BONUS} free tokens + a ${PACKS[TP_BPACK].n}</b> the first time you put a card on the Portal. One time only.</p>`;
  if(set==='promo')return [{c:'#FFC23D',w:'New · limited',ic:coin,t:'Sell a card. Get tokens.',
    b:`<p style="font-size:1.25rem;line-height:1.3">Put any card on the <b>Transfer Portal</b> (where players sell and trade cards with each other) and get <b style="color:#FFC23D">+${TP_BONUS} tokens</b> and a free <b style="color:#FFC23D">${PACKS[TP_BPACK].n}</b>.</p><p class="muted">One time per account. Tokens have no cash value.</p>`,cta:'Take me to the Portal'}];
  return [
    {c:'#FFC23D',w:'Transfer Portal',ic:portal,t:'Welcome to the Portal',b:`<p>The Transfer Portal is where players buy, sell and trade cards with each other, all with tokens. No real money.</p>`+bonus},
    {c:'#3D7BFF',w:'Auctions',ic:gavel,t:'Bid on cards',b:`<p>The <b>Auctions</b> tab shows every card for sale. Bid tokens or hit <b>Buy now</b>. Your bid is held until you’re outbid or the auction ends, and a bid in the last 2 minutes adds 2 minutes.</p>`},
    {c:'#36D0C4',w:'Sell a card',ic:coin,t:'Auction your cards',b:`<p>Pick a card, set a starting bid, an optional buy-now price and how long it lasts. The card leaves your Locker while it’s listed and comes back if nobody bids. A ${TP_FEE}% fee comes off the sale.</p>`},
    {c:'#E86A2C',w:'Trades',ic:swap,t:'Trade card for card',b:`<p>Pick a player, choose the card you give and the card you want. Your card is held while the offer is open and comes back if they decline or don’t answer in 7 days.</p>`},
    {c:'#FFC23D',w:'Your bonus',ic:box,t:'List one to get paid',b:bonus+`<p class="muted">Track everything in <b>My bids &amp; listings</b>.</p>`,cta:'Got it'}]}
function tpTutMaybe(){if(TUT.el||ME.mode!=='live'||!ME.uid||VA||mustSetup())return;const p=myProfile();if(!p||p.tpt)return;setTimeout(()=>{if(UI.view==='portal')tutOpen(false,'tp')},300)}
function tpPromoMaybe(){if(window.__tpPromo||TUT.el||(+invOf(ME.uid).n||0)<1||document.querySelector('.pko,.wko,.wpk')||ME.mode!=='live'||!ME.uid||VA||!S.loaded.profiles||mustSetup())return;const p=myProfile();if(!p||p.tpp)return;
  const c=$('#cfm');if(c&&!c.hidden)return;window.__tpPromo=1;tutOpen(false,'promo')}
function tutNeed(){if(ME.mode!=='live'||!ME.uid||VA||!S.loaded.profiles||mustSetup())return false;const p=myProfile();return !!p&&(+p.tut||0)<TUT_V}
function tutMaybe(){if(window.__tutSeen||TUT.el||!tutNeed())return;window.__tutSeen=1;tutOpen(false)}
function tutOpen(replay,set){
  if(TUT.el)return;TUT.i=0;TUT.replay=!!replay;TUT.set=set||'main';TUT.prev=document.activeElement;
  const o=document.createElement('div');o.id='tut';o.className='tut';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','tut-t');
  TUT.el=o;window.__tutOpen=1;document.body.style.overflow='hidden';document.body.appendChild(o);
  o.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tut]');if(!b)return;const a=b.dataset.tut;
    if(a==='next')tutGo(1);else if(a==='back')tutGo(-1);else if(a==='skip')tutClose()});
  document.addEventListener('keydown',tutKey,true);tutDraw();
}
function tutGo(d){const n=tutSteps().length,j=TUT.i+d;if(j>=n){TUT.go=1;tutClose();return}if(j<0)return;TUT.i=j;tutDraw()}
function tutDraw(){const o=TUT.el;if(!o)return;document.body.style.overflow='hidden';const L=tutSteps(),n=L.length,x=L[TUT.i],last=TUT.i===n-1;
  if(x.art){o.innerHTML=`<div class="tut-v3" role="document"><div class="tg-top"><div class="tg-bars" role="img" aria-label="Step ${TUT.i+1} of ${n}">${L.map((_,i)=>`<i class="${i<=TUT.i?'on':''}"></i>`).join('')}</div>${last?'':'<button type="button" class="tg-skip" data-tut="skip">Skip</button>'}</div>
    <div class="tg-art" aria-hidden="true">${x.art}</div><div class="tg-txt"><h2 id="tut-t">${x.t}</h2><p aria-live="polite">${x.b}</p></div>
    <div class="tg-btns">${TUT.i?'<button type="button" class="btn ghost tg-back" data-tut="back">Back</button>':''}<button type="button" class="btn tg-next" data-tut="next">${last?(x.cta||'Done'):'Next'}</button></div></div>`;
    const nb=o.querySelector('[data-tut=next]');if(nb)nb.focus({preventScroll:true});return}
  o.innerHTML=`<div class="gcard tut-card${TUT.set==='promo'?' tut-big':''}">${TUT.set==='promo'?'<button type="button" class="tut-skip" data-tut="skip">Not now</button>':last?'':'<button type="button" class="tut-skip" data-tut="skip">Skip</button>'}
    <div class="tut-art" aria-hidden="true" style="--tc:${x.c}">${x.ic}</div>
    ${x.w?`<span class="tut-where">${x.w}</span>`:''}
    <h2 id="tut-t">${x.t}</h2>
    <div class="tut-b" aria-live="polite">${x.b}</div>
    <div class="tut-dots" role="img" aria-label="Step ${TUT.i+1} of ${n}">${L.map((_,i)=>`<i class="${i===TUT.i?'on':i<TUT.i?'done':''}"></i>`).join('')}</div>
    <div class="gbtns tut-btns"><button type="button" class="btn ghost" data-tut="back"${TUT.i?'':' hidden'}>Back</button><button type="button" class="btn" data-tut="next">${last?(x.cta||'Done'):'Next'}</button></div></div>`;
  const nb=o.querySelector('[data-tut=next]');if(nb)nb.focus({preventScroll:true})}
function tutKey(e){if(!TUT.el)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();tutClose();return}
  if(e.key==='ArrowRight'){e.preventDefault();tutGo(1);return}
  if(e.key==='ArrowLeft'){e.preventDefault();tutGo(-1);return}
  if(e.key==='Tab'){const f=[...TUT.el.querySelectorAll('button:not([hidden])')];if(!f.length)return;const a=document.activeElement,i=f.indexOf(a);
    if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i===f.length-1||i<0)){e.preventDefault();f[0].focus()}}}
function tutClose(){const o=TUT.el;if(!o)return;
  document.removeEventListener('keydown',tutKey,true);o.remove();TUT.el=null;window.__tutOpen=0;document.body.style.overflow=$('#gate').hidden?'':'hidden';
  try{TUT.prev&&TUT.prev.isConnected&&TUT.prev.focus&&TUT.prev.focus({preventScroll:true})}catch(_){}
  const set=TUT.set;TUT.set='main';
  if(!TUT.replay&&ME.mode==='live'&&ME.uid&&!VA){const p=myProfile(),k=set==='tp'?{tpt:1}:set==='promo'?{tpp:1}:{tut:TUT_V};
    if(p){S.profiles[ME.uid]=Object.assign({},p,k);upsert('profiles/'+ME.uid,k).catch(()=>{})}}
  if(set==='promo'&&TUT.go){TUT.go=0;location.hash='#portal'}
  try{touch()}catch(_){}}
async function signOut(){try{await pushOff()}catch(_){}try{await SB.auth.signOut({scope:'local'})}catch(_){}/* v-stay: log out this device only; the default (global) ended the login on every other device, and on the shared admin accounts for both admins */try{localStorage.removeItem('gf-browse');localStorage.removeItem('vs-me');sessionStorage.removeItem('varsity-viewas')}catch(_){}location.reload()}
let DB=null;
let VA=null; /* admin view-as: {uid,name,real} */
const ME={uid:null,admin:false,adminAcct:false,mode:'guest'}; /* mode: live | guest | readonly | demo */
const S={mocks:{},picks:{},profiles:{},games:{},verified:{},queue:{},groups:{},fgroups:{},lineups:{},schedule:{},settings:{},seen:undefined,loaded:{},err:{}};
const UI={view:'groups',more:false,scope:'season',rank:'total',pos:'ALL',school:'ALL',grade:0,q:'',gi:null,fi:null,member:null,mw:null,tw:null,
  entry:{pid:'',week:1,vals:{}},meEntry:{week:1,vals:{}},csv:null,approve:false};
let _rev=0;
const CURW=()=>Math.min(WEEKS,Math.max(1,parseInt(S.settings&&S.settings.week,10)||WEEKS));
/* v562 (owner): the week shown in the header is the real calendar week (Mon-Sun, `wkOf(TODAY())`), not stuck at WEEKS=12: Nov 16-22 is week 14 = Playoffs 3. Capped at the last week that has games (football); basketball keeps CURW. */
const CALW=()=>{if(FG_SPORT==='bb')return CURW();try{const gs=(GAMES&&GAMES.games)||[];const mx=gs.reduce((m,g)=>Math.max(m,+g.w||0),0)||WEEKS;return Math.max(CURW(),Math.min(mx,wkOf(TODAY())))}catch(_){return CURW()}};
const myProfile=()=>S.profiles[ME.uid];
const canDesk=()=>ME.admin||(myProfile()&&myProfile().role==='coach');
const nm=u=>{const p=S.profiles[u];return p&&p.name?p.name:'Former member'};

const wq={};
const wr=(path,fn)=>{wq[path]=(wq[path]||Promise.resolve()).catch(()=>{}).then(fn);return wq[path]};
/* v311: saving any of these keys in your picks doc counts as playing a game today (daily bonus + account streak, see playMark) */
const PLAY_K=['fc','sim','cup','fg','rc','bk','pkl','bets','props','ats'];
const playHook=(path,data,r)=>{if(ME.uid&&path==='picks/'+ME.uid&&data&&typeof data==='object'&&PLAY_K.some(k=>k in data))setTimeout(()=>{try{playMark()}catch(_){}try{dtMark(PLAY_K.filter(k=>k in data))}catch(_){}},0);return r};
/* v522: while an admin is viewing as someone, nothing may be written to that person's docs */
const vaBlock=path=>{if(VA&&ME.uid&&String(path).endsWith('/'+ME.uid)){try{say('View only. Nothing was changed.')}catch(_){}return true}return false};
function upsert(path,data){
  if(vaBlock(path))return Promise.reject({code:'view-only'});
  const ref=DB.doc(path);
  return wr(path,async()=>{try{await ref.update(data)}catch(e){if(e&&e.code==='invalid_argument')await ref.set(data);else throw e}}).then(r=>playHook(path,data,r));
}
const setDoc=(path,data)=>vaBlock(path)?Promise.reject({code:'view-only'}):wr(path,()=>DB.doc(path).set(data)).then(r=>playHook(path,data,r));
const delDoc=path=>vaBlock(path)?Promise.reject({code:'view-only'}):wr(path,()=>DB.doc(path).delete());

/* ---------- derived data ---------- */
/* Only admin-approved lines count. Player-entered lines wait in the approval queue. */
function effGames(uid){
  const v=(S.verified[uid]||{}).weeks||{};
  return Array.from({length:WEEKS},(_,i)=>{const ve=v[String(i+1)];return ve&&ve.status==='approved'?{stat:S0(ve.stat),ver:'verified'}:null});
}
/* Basketball: schools that never post stats (none last season, none yet this season) stay out of the minigames until at least
   3 of their players have a real stat line. Football has no such list (window.BB_NOSTAT is only set in basketball.html). */
let _nsR=-1,_nsL=null,_nsS=null;
function mgOk(p){
  if(_nsS===null)_nsS=new Set(window.BB_NOSTAT||[]);
  if(!_nsS.size||!p.school||!_nsS.has(p.school))return true;
  if(_nsR!==_rev){_nsR=_rev;_nsL={};players().forEach(x=>{if(x.mp&&x.games.some(Boolean))_nsL[x.school]=(_nsL[x.school]||0)+1})}
  return (_nsL[p.school]||0)>=3;
}
let _pl=null;
const nmNorm=x=>String(x||'').trim().toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ');
const nmKey=(n,s)=>nmNorm(n)+'|'+nmNorm(SCH_PL[s]||s);
/* v378 (owner): a player profile whose name is off by a letter or two still finds its box-score player ("Zeed Hornby" → Zed Hornby).
   Same school required; edit distance ≤1 (≤2 for names of 10+ letters); if two names tie, the one at the profile's position wins, else no match. */
function nmLev(a,b){if(a===b)return 0;const m=a.length,n=b.length;let v=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){let pv=v[0];v[0]=i;for(let j=1;j<=n;j++){const t=v[j];v[j]=Math.min(v[j]+1,v[j-1]+1,pv+(a[i-1]===b[j-1]?0:1));pv=t}}return v[n]}
let _mpS=null;
function mpFind(pr){
  if(!pr||pr.role!=='player'||!pr.school||!pr.name||(pr.sec&&pr.sec!==HOME_SEC))return null;   /* a profile in another section is never matched to a San Diego player with the same school name */
  if(!_mpS){_mpS={};mpP.forEach(p=>{(_mpS[nmNorm(p.school)]=_mpS[nmNorm(p.school)]||[]).push(p)})}
  const pool=_mpS[nmNorm(SCH_PL[pr.school]||pr.school)]||_mpS[nmNorm(pr.school)];if(!pool)return null;return mpMatch(pr,pool)}
/* a profile's section: the one picked at sign-up; my own older profile saved without one is looked up by school, unless San Diego's stats have me */
const prSec=pr=>pr&&pr.sec?pr.sec:pr&&pr===myProfile()&&!mpFind(pr)?mySec():HOME_SEC;
/* the same match for a player outside San Diego, against that section's players (school names repeat across states). undefined = that section is not loaded yet */
function secPlFind(pr,sc){if(!pr||pr.role!=='player'||!pr.school||!pr.name)return null;const b=SECP[sc];if(!b)return undefined;
  if(!b.bySch){b.bySch={};b.list.forEach(p=>{if(p.mp)(b.bySch[nmNorm(p.school)]=b.bySch[nmNorm(p.school)]||[]).push(p)})}
  const pool=b.bySch[nmNorm(pr.school)];return pool?mpMatch(pr,pool):null}
const plFind=pr=>{const sc=prSec(pr);return sc===HOME_SEC?mpFind(pr):secPlFind(pr,sc)};
/* v596: the matching itself, on any pool of {name,pos} (the admin page also checks the other sport's names from claimidx.js) */
function mpMatch(pr,pool){const n=nmNorm(pr.name);
  const ex=pool.find(p=>nmNorm(p.name)===n);if(ex)return ex.name;
  const maxD=n.replace(/[^a-z]/g,'').length>=10?2:1;let bd=99,best=[];
  for(const nm of new Set(pool.map(p=>p.name))){const d=nmLev(nmNorm(nm),n);if(d<bd){bd=d;best=[nm]}else if(d===bd)best.push(nm)}
  if(bd>maxD){/* v716 (owner, Nov 25): same last name and one first name starts with the other ('Abdulhalam' / 'Abdul', 'Chris' / 'Christopher'), only when exactly one player fits */
    const tk=x=>x.split(/\s+/).filter(Boolean),a=tk(n);if(a.length<2)return null;const af=a[0],al=a[a.length-1];
    const pf=[...new Set(pool.map(p=>p.name))].filter(nm=>{const b=tk(nmNorm(nm));if(b.length<2)return false;const bf=b[0],bl=b[b.length-1];return (bl===al||nmLev(bl,al)<=(al.length>=7?1:0))&&Math.min(af.length,bf.length)>=3&&(af.startsWith(bf)||bf.startsWith(af))});
    return pf.length===1?pf[0]:null}
  if(best.length>1){const bp=best.filter(nm=>pool.some(p=>p.name===nm&&p.pos===pr.pos));if(bp.length!==1)return null;best=bp}
  return best[0];
}
/* v596 (owner): Claimed = a player profile that matches a player in our data (stats or a roster spot). claimidx.js holds both sports' names; admins load it on demand. */
let _ciS=null,_ciLoad=false;
function claimIdx(){if(window.CLAIMIDX)return window.CLAIMIDX;if(!_ciLoad){_ciLoad=true;const e=document.createElement('script');e.src='claimidx.js';e.onload=()=>{try{render(true)}catch(_){}};document.head.appendChild(e)}return null}
function claimOf(pr){if(!pr||pr.role!=='player')return '';const sp=pr.sport||'fb';
  if(prSec(pr)!==HOME_SEC){if(sp!==FG_SPORT)return '';const m=plFind(pr);return m===undefined?'':m?'yes':'no'}   /* claimidx.js only lists San Diego */
  const ci=claimIdx();
  if(ci&&ci[sp]){_ciS=_ciS||{};const m=_ciS[sp]||(_ciS[sp]=(()=>{const o={};for(const [sc,l] of Object.entries(ci[sp]))o[nmNorm(sc)]=l.map(x=>({name:x[0],pos:x[1]}));return o})());
    const pool=m[nmNorm(pr.school||'')];return pool&&pr.name&&mpMatch(pr,pool)?'yes':'no'}
  return sp===FG_SPORT?(mpFind(pr)?'yes':'no'):''}
/* v1028 (owner): blue check beside the name of a CLAIMED player (their profile matches a box-score player, plFind) who added a profile photo, and that photo replaces the initials.
   Matched by name + school (profiles save the box-score spelling, v378), same sport only. Photos are small JPEG data URLs on the profile: only that exact shape is ever drawn. */
/* v1282 (owner): every section, each profile matched against its own section's players once that section is loaded (they are, wherever its players show).
   sec = the player's section when the caller knows it. Without it: San Diego, else the section the school name belongs to, so a namesake in another state never gets the check. */
let _vrS=null,_vrRev=-1,_vrN=0;
function verOf(name,school,sec){if(!name||!school)return null;const n=Object.keys(SECP).length;
  if(!_vrS||_vrRev!==_rev||_vrN!==n){_vrS={};_vrRev=_rev;_vrN=n;
    for(const p of Object.values(S.profiles||{}))if(p&&p.role==='player'&&photoOk(p.photo)&&p.name&&p.school&&(p.sport||'fb')===FG_SPORT){const m=plFind(p);if(m)for(const k of new Set([nmKey(p.name,p.school),nmKey(m,p.school)]))(_vrS[k]=_vrS[k]||{})[prSec(p)]=p}}
  const o=_vrS[nmKey(name,school)];if(!o)return null;if(sec)return o[sec]||null;
  return o[HOME_SEC]||(!SD_SCHOOLS.includes(school)&&o[SCH_SEC[school]])||null}
const VCK_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,1.2 21.4,6.6 21.4,17.4 12,22.8 2.6,17.4 2.6,6.6" fill="#1D9BF0" stroke="#1D9BF0" stroke-width="1" stroke-linejoin="round"/><path d="M7.2 12.4l3.1 3.1 6.5-6.7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const VCK=(name,school,sec)=>verOf(name,school,sec)?'<em class="vchk" role="img" aria-label="Verified player" title="Verified: claimed player with a photo">'+VCK_SVG+'</em>':'';
/* a photo avatar gets a ring in the school's colour (the darker one is skipped on the dark app background) */
function phRing(school){const c=typeof schCol==='function'&&schCol(school);if(!c||!/^#[0-9a-f]{6}$/i.test(c[0]))return '';const lum=h=>{const n=parseInt(h.slice(1),16);return ((n>>16)*299+((n>>8&255)*587)+((n&255)*114))/255000};
  const x=lum(c[0])>.16||!c[1]||!/^#[0-9a-f]{6}$/i.test(c[1])?c[0]:c[1];return '--rc:'+x+';'}
const photoOk=u=>typeof u==='string'&&u.length<40000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u);
function players(){
  if(_pl&&_pl.rev===_rev)return _pl.list;
  /* v376 (owner): a player profile that matches a box-score player (same name and school) IS that player: no second, empty entry.
     Profiles with no box-score match still get their own entry, labelled with the position they picked (DL/LB/DB, not DEF). */
  const pal={};/* v983: a profile that now matches a roster player keeps its saved cards (pc:<uid>): they show that roster player (cardAlias) */
  const real=Object.entries(S.profiles).filter(([id,p])=>{if(!(p&&p.role==='player'&&FIELDS[p.pos]))return false;const m=mpFind(p);if(m)pal[id]=[m,p];return !m}).map(([uid,p])=>({key:uid,uid,name:p.name||'Player',school:p.school||'',pos:p.pos,sub:p.pos==='DEF'&&['DL','LB','DB'].includes(p.posLabel)?p.posLabel:p.pos,sample:false,gr:classOf(p.name,p.school),games:effGames(uid)}));
  const list=[...real,...mpP,...(MP||(S.settings&&S.settings.hideSample)?[]:sampleP)];
  _pl={rev:_rev,list,map:Object.fromEntries(list.map(p=>[p.key,p])),pal};
  return list;
}
/* players who left a roster (graduated) keep their saved cards: MAXPREPS.gone = {key:[name,school,pos]} (written by make_basketball.py), shown as a normal card, never the blank 'Player' one */
const _goneP={};function goneByKey(k){const g=window.MAXPREPS&&MAXPREPS.gone&&MAXPREPS.gone[k];if(!g)return;return _goneP[k]||(_goneP[k]={key:k,name:g[0],school:g[1],pos:g[2]||'G',sub:g[2]||'G',sample:false,gr:4,games:[],alum:1})}
/* v983 (owner Dec 7: "fix the unidentified cards"): keys that left the data but are still on saved cards. MAXPREPS.alias = {old key: key now}
   (basketball ids before v852 were positions, e.g. mp4032 = Bryce McMillan when it was opened; written by make_basketball.py), and player
   profiles that now match a roster player (players() leaves them out, so pc:<uid> cards showed as 'Player'). Only used when nothing else matches. */
function cardAlias(k){const a=window.MAXPREPS&&MAXPREPS.alias&&MAXPREPS.alias[k];if(a&&a!==k)return _pl.map[a]||goneByKey(a);
  const q=_pl.pal&&_pl.pal[k];if(!q||!_mpS)return;const [m,p]=q,pool=_mpS[nmNorm(SCH_PL[p.school]||p.school)]||_mpS[nmNorm(p.school)]||[],x=pool.find(x=>x.name===m&&x.pos===p.pos)||pool.find(x=>x.name===m);return x&&(_pl.map[x.key]||x)}
const pByKey=k=>{players();return k?(_pl.map[k]||secByKey(k)||(typeof cidxByKey==='function'&&cidxByKey(k))||goneByKey(k)||cardAlias(k)):undefined};
const scoped=(p,scope)=>scope==='season'?p.games.filter(Boolean):[p.games[scope-1]].filter(Boolean);
function agg(p,scope){
  /* memoised per player for the current data revision (the Stats tab calls this thousands of times per render) */
  const c=p._ag;if(c&&(c.r===_rev||p.ext)&&c.sc===scope&&c.g===p.games)return c.v;   /* v978: other sections' players never change after loading, so their memo outlives _rev (a whole-US pool is 230k players) */
  const g=scoped(p,scope);
  const s=sum(g.map(x=>x.stat));
  const v={n:g.reduce((a,x)=>a+(x.n||1),0),s,v:Math.round(g.reduce((a,x)=>a+pts(x.stat),0)*10)/10,unv:g.some(x=>x.ver==='self'),ver:g.length>0&&g.every(x=>x.ver==='verified')};
  try{p._ag={r:_rev,sc:scope,g:p.games,v}}catch(_){}
  return v;
}
