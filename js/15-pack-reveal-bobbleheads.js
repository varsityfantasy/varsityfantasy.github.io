/* the opening (v256): the sealed pack shakes and rips open, the cards deal out face down. Tap one to flip it, or Flip all.
   A flip lifts the card, spins it and lands it with a pop and a spray of sparks in its rarity colour.
   Epic or better: the whole background glows in that colour (and keeps the best colour seen so far); Legendary+ adds turning light rays. */
/* ---------- v416 (owner): sound for walkouts and packs ----------
   All synthesized (no audio files): crowd = filtered noise, thump = falling sine, riser = rising noise + saw, hit = bass + noise + chord.
   Off switch: the speaker button in the walkout (saved in localStorage 'v_snd'). Nothing plays under prefers-reduced-motion. */
const SFX={c:null,
  on(){try{return localStorage.getItem('v_snd')!=='0'}catch(_){return true}},
  set(v){try{localStorage.setItem('v_snd',v?'1':'0')}catch(_){}if(!v&&this.c)try{this.c.close();this.c=null}catch(_){}},
  ac(){if(!this.on())return null;try{this.c=this.c||new (window.AudioContext||window.webkitAudioContext)();if(this.c.state==='suspended')this.c.resume();return this.c}catch(_){return null}},
  tone(f,d,o){const a=this.ac();if(!a)return;o=o||{};try{const t=a.currentTime+(o.at||0),os=a.createOscillator(),g=a.createGain();os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.2,t+(o.a||.01));g.gain.exponentialRampToValueAtTime(.0001,t+d);os.connect(g).connect(a.destination);os.start(t);os.stop(t+d+.05)}catch(_){}},
  noise(d,o){const a=this.ac();if(!a)return;o=o||{};try{const t=a.currentTime+(o.at||0),n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),ch=b.getChannelData(0);for(let i=0;i<n;i++)ch[i]=Math.random()*2-1;
    const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type=o.ft||'bandpass';f.Q.value=o.q||.7;f.frequency.setValueAtTime(o.f||900,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.15,t+(o.a||d*.4));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(a.destination);s.start(t);s.stop(t+d+.05)}catch(_){}},
  thump(k){this.tone(120+(k||0)*18,.3,{to:42,v:.5});this.noise(.08,{f:2500,v:.05,a:.005})},
  rip(){this.noise(.22,{f:1200,to:4500,q:.8,v:.22,a:.01});this.tone(60,.5,{to:28,v:.45,at:.3});this.noise(.6,{f:3000,to:9000,q:.6,v:.14,a:.02,at:.32});[523.3,659.3,784,1046.5].forEach((f,i)=>this.tone(f,1.2,{type:'triangle',v:.07,at:.34+i*.05,a:.02}))},
  door(){this.tone(70,.5,{to:30,v:.5});this.noise(.5,{f:300,to:120,v:.12,a:.02})},
  crowd(d,v){this.noise(d,{f:850,q:.5,v:v||.07,a:d*.6})},
  riser(d){this.noise(d,{f:400,to:6000,q:1.2,v:.12,a:d*.9});this.tone(110,d,{type:'sawtooth',to:880,v:.05,a:d*.9})},
  hit(big){this.tone(90,.9,{to:32,v:.7});this.noise(.5,{f:1800,v:.2,a:.005});
    [261.6,329.6,392,523.3].concat(big?[659.3,784,1046.5]:[]).forEach((f,i)=>this.tone(f,big?2.4:1.5,{type:'triangle',v:.09,at:i*.06,a:.02}));
    this.crowd(big?4:2.2,big?.16:.1);if(big)[0.5,0.9,1.3].forEach(t=>this.noise(.35,{f:3000,to:900,v:.09,at:t,a:.01}))},
  scene(k,n){const t=(f,d,o)=>this.tone(f,d,o),z=(d,o)=>this.noise(d,o);
    if(n===0){({shimmer:()=>[1318,1568,2093].forEach((f,i)=>t(f,.5,{v:.05,at:i*.12})),ticket:()=>{z(.12,{f:4000,v:.12,a:.005});z(.12,{f:4000,v:.12,at:.18,a:.005})},fire:()=>z(1.1,{f:500,to:2200,v:.12,a:.5}),whistle:()=>t(2600,.35,{type:'triangle',v:.1,to:2300}),
      chime:()=>t(1568,1.2,{v:.07}),horn:()=>t(110,.9,{type:'sawtooth',v:.12,to:100}),press:()=>[0,.12,.24].forEach(a=>z(.1,{f:1800,v:.14,at:a,a:.005})),clash:()=>z(.5,{f:900,to:200,v:.18,a:.01}),chip:()=>[523,659,784,1047].forEach((f,i)=>t(f,.1,{type:'square',v:.05,at:i*.09}))}[k]||(()=>0))()}
    else{({shimmer:()=>[2093,2637,3136].forEach((f,i)=>t(f,1.4,{v:.05,at:i*.08})),ticket:()=>[0,.15,.3].forEach(a=>z(.15,{f:3500,v:.14,at:a,a:.005})),fire:()=>{z(1.6,{f:300,to:3000,v:.16,a:.3});t(80,1.2,{type:'sawtooth',v:.1,to:50})},whistle:()=>{t(2600,.25,{type:'triangle',v:.1});t(2600,.5,{type:'triangle',v:.1,at:.3})},
      chime:()=>[1568,2093,2637].forEach((f,i)=>t(f,1.8,{v:.06,at:i*.15})),horn:()=>{t(110,1.4,{type:'sawtooth',v:.14});t(165,1.4,{type:'sawtooth',v:.1})},press:()=>{z(.6,{f:2500,v:.16,a:.01});t(200,.4,{type:'square',v:.05})},clash:()=>{z(.7,{f:2800,to:500,v:.2,a:.005});t(60,.8,{to:30,v:.5})},chip:()=>[784,988,1319,1568,2093].forEach((f,i)=>t(f,.14,{type:'square',v:.06,at:i*.07}))}[k]||(()=>0))()}},
  tear(){this.noise(.4,{f:3500,to:1200,q:2,v:.18,a:.01})},
  coin(){this.tone(988,.08,{type:'square',v:.06});this.tone(1319,.25,{type:'square',v:.06,at:.08})}};
/* v387 (owner): every Epic or better player card in a pack gets a walkout (position, team, his best stat, then the player) before the cards
   are shown, lowest rarity first. Team cards have no position, so they just flip. */
function packShow1(P,got,first){
  const OR=['e','l','m','x'],wk=[];
  for(const [gi,g] of (got||[]).entries()){if(!g.card||!OR.includes(g.r))continue;let key='',pct=0;
    if(g.card.startsWith('pc:'))key=g.card.slice(3);else if(g.card.startsWith('ac:')){const a=achInfo(g.card);key=a&&a.key;pct=a&&a.pct}
    /* v408 (owner): Duo cards and team cards get the walkout too, so every Epic or better card is a walkout */
    if(g.card.startsWith('dc:')){const c=duoInfo(g.card);wk.push({gi,r:g.r,dup:g.dup,k:P.n,c:{name:c.full,school:c.school,pos:[c.a,c.b].map(q=>q.key?posOf(q):'').filter(Boolean).join(' + ')||'DUO',k1:'Duo',kind:'duo',on:'on parlays',art:duoArt(g.card,g.r,170),duo:[c.a,c.b]},pct:cardRoll(g.card,g.r)});continue}
    if(g.card.startsWith('sc:')){const c=cardInfo(g.card),S=SPEC[c.spc];wk.push({gi,r:g.r,dup:g.dup,k:P.n,c:{name:c.name,school:c.school,pos:S.n.toUpperCase(),k1:S.n,kind:'special',st:c.spc,on:S.w.toLowerCase(),art:cardArt(g.card,g.r,170)},pct:S.pc[g.r]});continue}
    if(g.card.startsWith('tc:')){const c=cardInfo(g.card);wk.push({gi,r:g.r,dup:g.dup,k:P.n,c:{name:c.name,school:c.school||c.name,pos:'TEAM',k1:'Card',kind:'team',on:'on Pick ’em picks',art:cardArt(g.card,g.r,124)},pct:cardRoll(g.card,g.r)});continue}
    const p=key&&pByKey(key);if(p)wk.push({gi,p,r:g.r,dup:g.dup,pct,k:P.n,card:g.card})}
  /* v422 (owner): every Legendary or better card plays its walkout automatically, one after another, lowest first, even when there are several in the pack.
     With none of those, the best Epic card gets one walkout that can be skipped. */
  wk.sort((a,b)=>OR.indexOf(a.r)-OR.indexOf(b.r));
  /* v426 (owner): special cards always get an automatic walkout, whatever the rarity */
  let list=wk.filter(x=>OR.indexOf(x.r)>=OR.indexOf('l')||(x.c&&x.c.kind==='special'));
  if(!list.length&&wk.length)list=[wk[wk.length-1]];
  /* v507 (owner): the pack is torn open FIRST, then the walkouts play, then the card grid. `first` = an extra walkout that goes before the others (the Welcome pack's chosen card). */
  if(first)list.unshift(first);
  packShow0(P,got,list)}
function packShow(P,got,first){return packShow1(P,got,first)}
function packShow0(P,got,wk){
  const o=document.createElement('div');o.className='pko';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label',P.n+' opened');
  const ORD=['c','u','r','e','l','m','x'],calm=matchMedia('(prefers-reduced-motion: reduce)').matches,key=Object.keys(PACKS).find(k=>PACKS[k]===P)||'rookie';
  /* v507: first pack ever on this device gets a how-to (a finger that swipes the tear line) until it is ripped */
  let tut=false;try{tut=!localStorage.getItem('v_pktut')}catch(_){}
  const pn2=!(wk&&wk.length)&&pctNew()&&got.some(g=>g.card&&!g.card.startsWith('sc:')&&!g.dup);if(pn2)pctMark();
  const bestR=got.reduce((b,g)=>ORD.indexOf(g.r)>ORD.indexOf(b)?g.r:b,'c');
  /* v908 (owner Dec 3): a new player card that beats a starter in your Varsity Bowl lineup (best OVR per spot) gets green up arrows when it is flipped */
  const VB_NEED={QB:1,RB:1,WR:3,TE:1,K:1,DL:4,LB:3,DB:4};
  /* v908/v910: arrows are worked out over your WHOLE pool (old cards + the fresh ones): a fresh card gets them only if it lands in the top NEED at its spot (ties go to the card you already had) */
  const upg=new Set();try{const pool=vbRoster().pool,fresh=new Set(got.filter(g=>g.card&&!g.dup).map(g=>g.card));
    for(const g of got){if(!g.card||g.dup||!g.card.startsWith('pc:'))continue;const me=pool.find(x=>x.key===g.card);if(!me||!VB_NEED[me.slot])continue;
      const top=pool.filter(x=>x.slot===me.slot).sort((x,y)=>y.o-x.o||(fresh.has(x.key)?1:0)-(fresh.has(y.key)?1:0)).slice(0,VB_NEED[me.slot]);
      if(top.some(x=>x.key===g.card))upg.add(g.card)}}catch(_){}
  const face=g=>{const R=RAR[g.r];if(g.card){const c=cardInfo(g.card);
      return `${cardArt(g.card,g.r,c.ach?66:c.duo?84:58)}${c.duo?'':`<b>${esc(c.name)}</b>`}<small style="color:${R.c}">${c.ach?esc(c.line):(c.duo?R.n+' duo':c.spc?R.n+' '+SPEC[c.spc].n:R.n+' '+(c.team?'team':'player')+' card')}</small><em>${g.dup?`Duplicate · +${R.dup} tokens${c.spc||c.duo||c.ach?'':' · copy kept'}`:c.spc?`${spcLine(c.spc,g.r)} · ${SPEC[c.spc].w}`:`+${c.ach?c.pct:c.duo?cardRoll(g.card,g.r):cardRoll(g.card,g.r)}% on ${c.duo?'parlays':c.team?'Pick ’em picks':'his props'}`}</em>`}
    const x=ITEM[g.id];
    return `${itemArt(g.id,54)}<b>${esc(x.n)}</b><small style="color:${R.c}">${R.n}</small>${g.dup?`<em>Duplicate · +${R.dup} tokens</em>`:''}${isCos(g.id)?`<button class="btn sm pko-eq" type="button" data-act="lkEq" data-k="${x.k}" data-v="${g.id}">Equip</button>`:''}`};
  /* Dec 13: the sealed pack is the same wrapper art as the Shop and Locker (lkArt); the lid is a second copy clipped to its strip */
  const pkN=key==='welcome'?P.c+1:P.c,pkArt=lkArt(key==='duogift'?'duo':key,pkN,P.cards?(pkN===1?'card':'cards'):(pkN===1?'item':'items'));
  o.innerHTML=`<div class="pko-bg" aria-hidden="true"><i class="pko-rays"></i></div>
    <div class="pko-pack lk-${key}${tut?' tut':''}" role="button" tabindex="0" aria-label="Open the ${esc(P.n)}"><div class="pko-wrap"><div class="pko-pk pkart">${pkArt}<i class="pko-tear"></i></div><i class="pko-leak"></i><div class="pko-lid pko-pk pkart" aria-hidden="true">${pkArt}</div><i class="pko-flash"></i><i class="pko-pts"></i>${tut&&!calm?'<i class="pko-hand"><b></b></i>':''}</div>
      ${tut?`<div class="pko-tut"><b>${key==='welcome'?'Your Welcome pack':'Your first pack'}</b><small>${calm?'Tap the pack to open it.':'Tap the pack, or put your finger on the dotted line and swipe across to rip the top off.'}</small></div>`:''}<p class="pko-hint">${calm?'Tap to open':tut?'Tap, or swipe → along the dotted line':'Tap or swipe across the top to rip it open'}</p></div>
    <div class="pko-in" hidden><h2>${esc(P.n)}</h2><p class="pko-hint">Tap a card to flip it</p>${pn2?`<p class="pko-hint pko-pn">${PCT_NOTE}</p>`:''}<div class="pko-cards">${got.map((g,i)=>`<div class="pko-c r-${g.r}${upg.has(g.card)?' up':''}" style="--rc:${RAR[g.r].c};--i:${i}" tabindex="0" role="button" aria-label="Flip card ${i+1}">
      <div class="pko-in3"><div class="pko-f pko-back"><span>V</span><i class="pko-aura"></i></div><div class="pko-f pko-front">${face(g)}<i class="pko-shine"></i></div></div><i class="pko-burst"></i><i class="pko-pts"></i>${upg.has(g.card)?`<span class="pko-up"><i></i><i></i><i></i></span><button class="btn sm pko-eqb" type="button" data-k="${esc(g.card)}">Equip</button>`:''}</div>`).join('')}</div>
    <div class="pko-btns"><button class="btn pko-all" type="button">Flip all</button><button class="btn ghost pko-ok" type="button">Done</button></div></div>`;
  document.body.appendChild(o);document.documentElement.style.overflow='hidden';
  const pack=o.querySelector('.pko-pack'),inn=o.querySelector('.pko-in');
  let ripped=false;
  /* v507: after the tear, the walkouts (if any) play, then the cards are dealt */
  const after=()=>{const list=wk||[];const show=()=>{inn.hidden=false;if(!calm)o.classList.add('open')};
    const play=i=>{if(i>=list.length){show();return}
      /* a walkout that fails must never freeze the pack: drop it and go on to the next one / the card grid. Cards already seen in a walkout are dealt face up. */
      try{pkWalkout(null,()=>{const x=list[i];if(x&&x.gi!=null&&cards[x.gi]&&!cards[x.gi].classList.contains('fl')){cards[x.gi].classList.add('fl','land');glow(got[x.gi].r);setTimeout(sync,50)}play(i+1)},Object.assign({btn:i===list.length-1?'See all cards':'Next'},list[i]))}
      catch(e){console.error(e);document.querySelectorAll('.wko').forEach(z=>z.remove());document.documentElement.style.overflow='hidden';play(i+1)}};play(0)};
  const rip=()=>{if(ripped)return;ripped=true;clearTimeout(auto);try{localStorage.setItem('v_pktut','1')}catch(_){}
    if(calm){pack.remove();after();return}
    pack.classList.add('rip');pack.style.setProperty('--rc',RAR[bestR].c);try{navigator.vibrate&&navigator.vibrate([20,30,60])}catch(_){}
    SFX.rip&&SFX.rip();
    setTimeout(()=>{const w=pack.querySelector('.pko-wrap');sparks(w,bestR);pack.classList.add('burst');if(ORD.indexOf(bestR)>=3)setTimeout(()=>sparks(w,bestR),160)},380);
    setTimeout(()=>{pack.remove();after()},1150)};
  /* v416 (owner): you tear the pack yourself: drag across it and the tear line follows your finger; past 60% it rips. A plain tap just nudges it. */
  const auto=0,tl=pack.querySelector('.pko-tear');let sx=null,pw=1,moved=false;
  if(calm)pack.addEventListener('click',rip);
  else{pack.style.touchAction='none';
    pack.addEventListener('pointerdown',e=>{sx=e.clientX;pw=(pack.querySelector('.pko-wrap')||pack).getBoundingClientRect().width||1;moved=false;try{pack.setPointerCapture(e.pointerId)}catch(_){}});
    pack.addEventListener('pointermove',e=>{if(sx==null||ripped)return;const f=Math.min(1,Math.abs(e.clientX-sx)/pw);if(f>.05&&!moved){moved=true;SFX.tear();pack.classList.add('held')}
      tl.style.setProperty('--tp',f);pack.style.setProperty('--tp',f);if(f>.2)try{navigator.vibrate&&navigator.vibrate(8)}catch(_){}
      if(f>=.6){sx=null;try{navigator.vibrate&&navigator.vibrate([30,20,60])}catch(_){}rip()}});
    const up=ok=>{if(sx==null||ripped)return;sx=null;pack.classList.remove('held');tl.style.setProperty('--tp',0);pack.style.setProperty('--tp',0);if(ok===true&&!moved)rip()};
    pack.addEventListener('pointerup',()=>up(true));pack.addEventListener('pointercancel',()=>up(false))}
  pack.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();rip()}});
  /* v909/v910: Equip puts the card into your saved Varsity Bowl lineup (max 18) only if it beats your weakest starter at that spot; with no saved lineup the game picks the best itself, so it only confirms. It says 'Equipped' only when the card really is in the lineup afterwards. */
  o.querySelectorAll('.pko-eqb').forEach(bt=>bt.addEventListener('click',e=>{e.stopPropagation();const k=bt.dataset.k;
    const fin=(t,ok)=>{bt.textContent=t;bt.disabled=true;if(ok)try{SFX.tick&&SFX.tick()}catch(_){}};
    try{const pool=vbRoster().pool,me=pool.find(x=>x.key===k);if(!me||!VB_NEED[me.slot]){fin('Try in Varsity Bowl');return}
      let lu={};try{lu=JSON.parse(localStorage.getItem('vs-vb-lineup')||'{}')||{}}catch(_){}
      const NE=VB_NEED[me.slot],byK=x=>pool.find(r=>r.key===x);
      if(!Array.isArray(lu.cards)){const top=pool.filter(x=>x.slot===me.slot).sort((x,y)=>y.o-x.o).slice(0,NE);
        if(top.some(x=>x.key===k))fin('Equipped ✓',1);else fin('Not an upgrade');return}
      const arr=lu.cards.filter(x=>byK(x));
      if(arr.includes(k)){fin('Equipped ✓',1);return}
      const same=arr.map(byK).filter(r=>r.slot===me.slot).sort((x,y)=>x.o-y.o);
      if(same.length>=NE){if(me.o>same[0].o)arr[arr.indexOf(same[0].key)]=k;else{fin('Not an upgrade');return}}
      else if(arr.length<18)arr.push(k);
      else{const st=new Set();Object.keys(VB_NEED).forEach(sl=>arr.map(byK).filter(r=>r.slot===sl).sort((x,y)=>y.o-x.o).slice(0,VB_NEED[sl]).forEach(r=>st.add(r.key)));
        const low=arr.map(byK).filter(r=>!st.has(r.key)).sort((x,y)=>x.o-y.o)[0]||arr.map(byK).sort((x,y)=>x.o-y.o)[0];arr[arr.indexOf(low.key)]=k}
      lu.cards=arr.slice(0,18);localStorage.setItem('vs-vb-lineup',JSON.stringify(lu));fin('Equipped ✓',1)}catch(_){bt.textContent='Try in Varsity Bowl'}}));
  const cards=[...o.querySelectorAll('.pko-c')],allB=o.querySelector('.pko-all'),okB=o.querySelector('.pko-ok');
  const left=()=>cards.filter(c=>!c.classList.contains('fl')).length;
  const sync=()=>{if(!left()){allB.hidden=true;okB.classList.remove('ghost');okB.textContent='Nice';o.querySelector('.pko-in .pko-hint').textContent='All cards revealed'}};
  let best=-1;
  const glow=r=>{const n=ORD.indexOf(r);if(n<3)return;
    if(n>=best){best=n;o.style.setProperty('--gc',RAR[r].c);o.classList.toggle('rays',n>=4)}
    o.classList.add('glow');o.classList.remove('pulse');void o.offsetWidth;o.classList.add('pulse')};
  const sparks=(c,r)=>{if(calm)return;const n=[8,10,14,22,30,40,56][ORD.indexOf(r)],box=c.querySelector('.pko-pts');let h='';
    for(let i=0;i<n;i++){const a=Math.PI*2*i/n+Math.random()*.4,d=60+Math.random()*(ORD.indexOf(r)>=3?120:60),z=3+Math.random()*5;
      h+=`<i style="--dx:${Math.round(Math.cos(a)*d)}px;--dy:${Math.round(Math.sin(a)*d)}px;--z:${z.toFixed(1)}px;--t:${(.6+Math.random()*.5).toFixed(2)}s"></i>`}
    box.innerHTML=h;setTimeout(()=>{box.innerHTML=''},1300)};
  /* Epic and better: a full-screen reveal, one card at a time (queued) */
  let SQ=Promise.resolve();
  const spot=(c,r)=>new Promise(done=>{const i=cards.indexOf(c),g=got[i],R=RAR[r],sp=document.createElement('div'),ss=Math.max(1.1,Math.min(1.9,(innerHeight-300)/168,(innerWidth-40)/118));
    sp.className='pks r-'+r;sp.style.cssText='--rc:'+R.c+';--ss:'+ss.toFixed(2);
    const fr=c.querySelector('.pko-front').innerHTML.replace(/<button[^>]*pko-eq[\s\S]*?<\/button>/,'').replace(/<i class="pko-shine"><\/i>/,'');
    const nm=g.card?cardInfo(g.card).name:(ITEM[g.id]||{}).n||'';
    sp.innerHTML=`<i class="pks-rays"></i><i class="pks-ring"></i><i class="pks-ring b"></i><div class="pks-title">${esc(R.n)}!</div><div class="pks-stage"><div class="pks-in3"><div class="pko-f pko-back"><span>V</span></div><div class="pko-f pko-front" style="--rc:${R.c}">${fr}</div></div><i class="pko-pts"></i></div><p class="pks-hint">Tap to continue</p>`;
    document.body.appendChild(sp);   /* on the page, not inside the scrolling pack screen: a fixed child of a scrolled box moves with it */
    const T=r==='x'?2300:r==='m'?1900:r==='l'?1450:1050;let ready=false,fin=false;
    setTimeout(()=>sp.classList.add('go'),650);
    setTimeout(()=>{sp.classList.add('rev');sparks(sp.querySelector('.pks-stage'),r);if(r!=='e')setTimeout(()=>sparks(sp.querySelector('.pks-stage'),r),180);
      try{navigator.vibrate&&navigator.vibrate(r==='x'?[40,40,80,40,200]:r==='m'?[40,40,160]:r==='l'?[30,30,100]:[30,20,60])}catch(_){}},650+T);
    setTimeout(()=>{ready=true;sp.classList.add('rdy')},650+T+900);
    const end=()=>{if(!ready||fin)return;fin=true;sp.classList.add('out');
      setTimeout(()=>{sp.remove();c.classList.remove('pre');c.classList.add('now','fl','land');glow(r);setTimeout(sync,50);done()},280)};
    sp.addEventListener('click',e=>{e.stopPropagation();end()});
    try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}});
  /* v429 (owner): Flip all flips every card straight over, and special cards (which already had their own walkout) flip on tap without a second full-screen reveal */
  const flip=(c,direct)=>{if(c.classList.contains('fl')||c.classList.contains('pre'))return;const r=got[cards.indexOf(c)].r,n=ORD.indexOf(r),sp=String(got[cards.indexOf(c)].card||'').startsWith('sc:');
    if(n>=3&&!calm&&!direct&&!sp){c.classList.add('pre');SQ=SQ.then(()=>spot(c,r));return}
    c.classList.add('fl');
    setTimeout(()=>{sparks(c,r);glow(r);c.classList.add('land')},calm?0:360);
    setTimeout(sync,calm?0:600);
    try{navigator.vibrate&&navigator.vibrate(n>=3?[30,30,70]:15)}catch(_){}};
  cards.forEach(c=>{c.addEventListener('click',e=>{if(e.target.closest('button'))return;flip(c)});c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip(c)}})});
  allB.onclick=()=>{cards.filter(c=>!c.classList.contains('fl')&&!c.classList.contains('pre')).sort((a,b)=>ORD.indexOf(got[cards.indexOf(a)].r)-ORD.indexOf(got[cards.indexOf(b)].r)).forEach((c,i)=>setTimeout(()=>flip(c,true),i*300))};
  const close=()=>{clearTimeout(auto);document.querySelectorAll('.pks').forEach(x=>x.remove());o.remove();document.documentElement.style.overflow='';render();setTimeout(()=>{try{tpPromoMaybe()}catch(_){}},700)};
  okB.onclick=close;o.addEventListener('click',e=>{if((e.target===o||e.target.classList.contains('pko-bg'))&&ripped&&!left())close()});
}
/* small picture of an item, for packs and the Locker */
/* v400: patterns for bobblehead gear. One painter draws both the Locker tile pictures and the textures on the 3D figure (bh.js calls window.bhPat). */
function bhPat(g,w,h,b,kind){const c=b.c||'#8d96a5',c2=b.c2||'#ffffff',d=b.d||'solid',pl=kind==='plate';let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  g.fillStyle=c;g.fillRect(0,0,w,h);
  if(d==='stripe'){g.fillStyle=c2;if(pl){g.fillRect(w*.34,0,w*.1,h);g.fillRect(w*.56,0,w*.1,h)}else{g.fillRect(0,h*.12,w,h*.1);g.fillRect(0,h*.28,w,h*.05);g.fillRect(0,h*.78,w,h*.1)}}
  else if(d==='split'){g.fillStyle=c2;g.beginPath();if(pl){g.moveTo(w,0);g.lineTo(w,h);g.lineTo(0,h);g.closePath()}else g.rect(0,0,w,h*.5);g.fill()}
  else if(d==='camo'){for(let i=0;i<70;i++){g.fillStyle=i%3?c2:i%2?'rgba(255,255,255,.18)':'rgba(0,0,0,.25)';g.beginPath();const x=R()*w,y=R()*h,r=w*(.05+R()*.1);for(let k=0;k<8;k++){const a=k/8*6.283,rr=r*(.6+R()*.7);g.lineTo(x+Math.cos(a)*rr*1.5,y+Math.sin(a)*rr*.8)}g.fill()}}
  else if(d==='digi'){const q=w/16;for(let y=0;y<h;y+=q)for(let x=0;x<w;x+=q){const v=R();if(v<.3){g.fillStyle=c2;g.fillRect(x,y,q,q)}else if(v<.45){g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x,y,q,q)}}}
  else if(d==='checker'){const q=w/(pl?8:6);g.fillStyle=c2;for(let y=0,j=0;y<h;y+=q,j++)for(let x=0,i=0;x<w;x+=q,i++)if((i+j)%2)g.fillRect(x,y,q,q)}
  else if(d==='bolt'){g.fillStyle=c2;for(const cx of pl?[.5]:[.25,.75]){g.save();g.translate(cx*w,h*.5);g.scale(w*(pl?.3:.2),h*.42);g.beginPath();g.moveTo(.25,-1);g.lineTo(-.6,.12);g.lineTo(-.05,.12);g.lineTo(-.3,1);g.lineTo(.6,-.2);g.lineTo(.05,-.2);g.closePath();g.fill();g.restore()}}
  else if(d==='star'){g.fillStyle=c2;const st=(x,y,r)=>{g.beginPath();for(let i=0;i<10;i++){const a=-1.571+i*.6283,rr=i%2?r*.42:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.fill()};if(pl)st(w*.5,h*.52,h*.36);else for(let i=0;i<9;i++)st((i%3+.5)/3*w+(i%2?w*.08:0),(Math.floor(i/3)+.5)/3*h,w*.09)}
  else if(d==='flame'){const gr=g.createLinearGradient(0,h,0,h*.2);gr.addColorStop(0,'#fff3a0');gr.addColorStop(.35,c2);gr.addColorStop(1,c2);g.fillStyle=gr;g.beginPath();g.moveTo(0,h);const n=pl?7:6;for(let i=0;i<n;i++){const x0=i/n*w,x1=(i+1)/n*w,t=h*(.25+R()*.35);g.quadraticCurveTo(x0+(x1-x0)*.1,h*.7,(x0+x1)/2,t);g.quadraticCurveTo(x1-(x1-x0)*.1,h*.7,x1,h*.86)}g.lineTo(w,h);g.fill()}
  else if(d==='drip'){g.fillStyle=c2;g.fillRect(0,0,w,h*.16);const n=pl?9:7;for(let i=0;i<n;i++){const x=(i+.5)/n*w,l=h*(.25+R()*.5),r=w/n*.3;g.fillRect(x-r,0,r*2,l);g.beginPath();g.arc(x,l,r,0,6.3);g.fill()}}
  else if(d==='ice'){g.strokeStyle=c2;g.lineWidth=Math.max(1,w/90);for(let i=0;i<26;i++){g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<4;k++){x+=(R()-.5)*w*.3;y+=(R()-.5)*h*.3;g.lineTo(x,y)}g.stroke()}}
  else if(d==='galaxy'){for(const col of [c2,'#4c8dff','#ff4fc8'])for(let i=0;i<4;i++){const x=R()*w,y=R()*h,r=w*(.2+R()*.3),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=.55;g.fillStyle=q;g.fillRect(0,0,w,h)}g.globalAlpha=1;g.fillStyle='#fff';for(let i=0;i<90;i++)g.fillRect(R()*w,R()*h,R()<.15?3:1.5,R()<.15?3:1.5)}
  else if(d==='gold'||d==='holo'){const gr=g.createLinearGradient(0,0,w,h),cs=d==='gold'?['#a8740d','#ffe9a0','#e0a21c','#fff3b0','#b8860b']:['#7cf3ff','#b7c4ff','#ff9de6','#fff3b0','#7cf3ff'];cs.forEach((x,i)=>gr.addColorStop(i/4,x));g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<30;i++){const x=R()*w,y=R()*h;g.fillRect(x-4,y,9,1.5);g.fillRect(x,y-4,1.5,9)}}
  if(b.txt&&pl){const ws=String(b.txt).split(' '),ls=ws.length>1?[ws[0],ws.slice(1).join(' ')]:[b.txt];let fs=h*(ls.length>1?.34:.5);g.font=`900 ${fs}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;for(const l of ls)while(g.measureText(l).width>w*.84&&fs>8){fs-=2;g.font=`900 ${fs}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`}
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c2;ls.forEach((l,i)=>g.fillText(l,w/2,h*(ls.length>1?.34+i*.36:.54)))}}
const BH_ART={};
function bhArt(x,s){const pl=x.k==='bhPlate',key=x.id||('d'+x.k);let u=BH_ART[key];if(!u){try{const c=document.createElement('canvas');c.width=pl?128:96;c.height=pl?88:128;bhPat(c.getContext('2d'),c.width,c.height,x.bh||{},pl?'plate':'sleeve');u=BH_ART[key]=c.toDataURL()}catch(_){u=''}}
  const w=Math.round(pl?s*1.15:s*.6),h=Math.round(pl?s*.8:s);return `<span class="ia ia-bh" style="width:${Math.round(s*1.2)}px;height:${s}px"><img src="${u}" alt="" style="width:${w}px;height:${h}px;border-radius:${pl?Math.round(s*.2):Math.round(s*.3)}px"></span>`}
/* the bobblehead itself: one canvas kept alive across redraws and moved into the Avatar tab each time it is drawn */
let BH_V=null,BH_ST=0;
function bhCfg(){const p=myProfile()||{},sl=ITEM[eqOf(ME.uid,'bhSleeve')],pl=ITEM[eqOf(ME.uid,'bhPlate')],n=p.num!=null&&p.num!==''?p.num:p.number!=null&&p.number!==''?p.number:'';
  return {name:String(p.name||'Varsity').slice(0,22),num:String(n).slice(0,2),sleeve:sl?sl.bh:null,plate:pl?pl.bh:null}}
function bhMount(){const host=document.getElementById('bh-host');if(!host)return;
  const fail=()=>{BH_ST=0;const h=document.getElementById('bh-host');if(h)h.innerHTML='<div class="bh-load">Your bobblehead could not load on this device.</div>'};
  const show=()=>{const h=document.getElementById('bh-host');if(!h||!BH_V)return;if(BH_V.canvas.parentNode!==h){h.innerHTML='';h.appendChild(BH_V.canvas)}try{BH_V.set(bhCfg());BH_V.start()}catch(e){console.error(e);fail()}};
  if(BH_V){show();return}if(BH_ST)return;BH_ST=1;
  const js=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  (window.BH?Promise.resolve():js('bh.js')).then(()=>{if(!BH.glOK())throw new Error('webgl');return BH.load('vendor/three-bh.min.js')}).then(()=>(document.fonts&&document.fonts.load?document.fonts.load('900 20px "Barlow Condensed"').catch(()=>{}):0))
    .then(()=>new Promise(ok=>setTimeout(ok,40))).then(()=>{const c=document.createElement('canvas');c.setAttribute('aria-label','Your bobblehead. Drag to spin, tap to bobble.');const h=document.getElementById('bh-host');if(h)h.innerHTML='';(h||document.body).appendChild(c);if(!h)c.style.cssText='position:fixed;left:-999px;width:320px;height:380px';BH_V=BH.view(c);if(!h){c.remove();c.style.cssText=''}show()}).catch(e=>{console.error(e);fail()})}
function itemArt(id,s=48){const x=ITEM[id];if(!x)return'';
  if(x.bh)return bhArt(x,s);
  if(x.k==='ball')return `<span class="ia ia-ball ${id}" style="width:${s}px;height:${s}px"></span>`;
  if(x.k==='frame')return `<span class="ia ia-frame ${id}" style="width:${s}px;height:${s}px;${cosStyle(id)}"><i></i></span>`;
  if(x.k==='banner')return `<span class="ia ia-bn bn ${id}" style="width:${Math.round(s*1.6)}px;height:${s}px;${cosStyle(id)}"></span>`;
  if(x.k==='name')return `<span class="ia ia-nc" style="width:${Math.round(s*1.6)}px;height:${s}px;font-size:${Math.round(s*.42)}px"><span class="nc ${id}" style="${cosStyle(id)}">Aa</span></span>`;
  if(x.k==='cback')return `<span class="ia ia-cb cb ${id}${cbCls(id)}" style="width:${Math.round(s*.74)}px;height:${s}px;${cosStyle(id)}"><b>V</b></span>`;
  if(x.k==='bubble')return `<span class="ia ia-bu" style="width:${Math.round(s*1.5)}px;height:${s}px"><span class="bu ${id}" style="${cosStyle(id)}">hey!</span></span>`;
  if(x.k==='title')return `<span class="ia ia-ti" style="width:${Math.round(s*1.9)}px;height:${s}px"><span class="ti r-${x.r}">${esc(x.n)}</span></span>`;
  if(x.k==='badge')return `<span class="ia ia-bd" style="width:${s}px;height:${s}px">${bdgHTML(id,Math.round(s*.62))}</span>`;
  if(x.k==='theme'){const T=THEMES[id];return `<span class="ia ia-th" style="width:${Math.round(s*1.2)}px;height:${s}px;background:${T[2]}"><i style="background:${T[3]}"></i><i style="background:${T[3]};opacity:.5"></i></span>`}
  if(x.k==='coin')return `<span class="ia" style="width:${s}px;height:${s}px"><i class="coin-i big ${id}" style="font-size:${Math.round(s*.42)}px">V</i></span>`;
  if(x.k==='icon')return `<span class="ia ai-tile ${id}" style="width:${s}px;height:${s}px"><img src="logo.png" alt=""></span>`;
  if(x.k==='share'){const k=id.slice(3);return `<span class="ia ia-sh" style="width:${Math.round(s*.66)}px;height:${s}px;${shCss(SHARE[k][2])}"><b>Aa</b></span>`}
  if(x.k==='walkup')return `<span class="ia ia-wu ${id}" style="width:${Math.round(s*1.5)}px;height:${s}px"><b>ON THE CLOCK</b></span>`;
  if(x.k==='crest')return `<span class="ia" style="width:${s}px;height:${s}px"><span class="crest" style="--c1:${x.cr[0]};--c2:${x.cr[1]};clip-path:${CREST_SHAPES[x.cr[2]]};width:${Math.round(s*.8)}px;height:${Math.round(s*.9)}px;font-size:${Math.round(s*.28)}px"><span>VS</span></span></span>`;
  if(x.k==='lineup')return `<span class="ia ia-lu lu ${id}" style="width:${Math.round(s*1.5)}px;height:${s}px"><span class="lg-card"><b>QB</b></span><span class="lg-card"><b>RB</b></span></span>`;
  if(x.k==='field'){const c={fd_snow:'linear-gradient(180deg,#e9f1f5,#c9d8e0)',fd_night:'radial-gradient(circle at 15% 0,rgba(255,255,220,.7),transparent 45%),radial-gradient(circle at 85% 0,rgba(255,255,220,.7),transparent 45%),linear-gradient(180deg,#0a2a1a,#1f6b2b)',fd_neon:'repeating-linear-gradient(0deg,transparent 0 9px,#26F0FF 9px 10px),#0b0820',fd_black:'linear-gradient(180deg,#2b2f36,#1b1e23)',fd_ice:'linear-gradient(160deg,#e8f7ff,#8fd3ff)',fd_space:'radial-gradient(1px 1px at 30% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 60%,#fff,transparent),radial-gradient(ellipse at 30% 60%,rgba(180,90,255,.6),transparent 55%),#090821'}[id];return `<span class="ia ia-bn" style="width:${Math.round(s*1.2)}px;height:${s}px;background:${c}"></span>`}
  if(x.k==='jersey')return `<span class="ia ia-jy" style="width:${s}px;height:${s}px"><svg viewBox="0 0 24 24" width="${Math.round(s*.8)}" height="${Math.round(s*.8)}"><path d="M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-3 2-4 2s-3 0-4-2z" fill="${x.jy[0]}" stroke="${x.jy[1]}" stroke-width="1.6" stroke-linejoin="round"/></svg></span>`;
  const ic={p_revive:'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l3 3M15 15l3 3M6 18l3-3M15 9l3-3',p_try:'M12 5v14M5 12h14',p_redraw:'M4 4v6h6M20 20v-6h-6M5 15a7 7 0 0 0 12 3M19 9A7 7 0 0 0 7 6',p_freeze:'M12 2v20M4 6l16 12M20 6L4 18',t_boost:'M13 2L4 14h7l-1 8 9-12h-7z',t_insure:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'}[id]||'M12 12h.01';
  return `<span class="ia ia-perk ${x.k}" style="width:${s}px;height:${s}px"><svg viewBox="0 0 24 24" width="${Math.round(s*.55)}" height="${Math.round(s*.55)}" aria-hidden="true"><path d="${ic}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`}
