
/* ---------- draft night: sounds, the pick announcement, the clock and autopick ---------- */
(()=>{
  /* sounds are made here with the Web Audio API, an original chime, not a recording */
  let AC=null;
  const ctx=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(_){}return AC};
  ['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>ctx(),{once:true,passive:true}));
  window.sndOn=()=>{try{return localStorage.getItem('vs-snd')!=='off'}catch(_){return true}};
  const tone=(f,t0,dur,type,vol,glide)=>{const a=ctx();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,a.currentTime+t0);if(glide)o.frequency.exponentialRampToValueAtTime(glide,a.currentTime+t0+dur);
    g.gain.setValueAtTime(0,a.currentTime+t0);g.gain.linearRampToValueAtTime(vol,a.currentTime+t0+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t0+dur);o.connect(g);g.connect(a.destination);o.start(a.currentTime+t0);o.stop(a.currentTime+t0+dur+.05)};
  const bell=(f,t0,v=.22)=>{tone(f,t0,1.6,'sine',v);tone(f*2.76,t0,.9,'sine',v*.35);tone(f*5.4,t0,.4,'sine',v*.15)};
  /* "the pick is in": two deep bells and a rising brass swell */
  window.sndPick=()=>{if(!sndOn())return;bell(392,0,.25);bell(523.25,.32,.25);[261.63,329.63,392,523.25].forEach((f,k)=>{tone(f,.62,1.3,'sawtooth',.045);tone(f*1.005,.62,1.3,'square',.02)});tone(130.8,.62,1.4,'triangle',.12)};
  /* "you're on the clock": a quick four-note fanfare */
  window.sndClock=()=>{if(!sndOn())return;[[392,0],[523.25,.14],[659.25,.28],[783.99,.44]].forEach(([f,t0],k)=>{tone(f,t0,k===3?1.1:.22,'sawtooth',.06);tone(f,t0,k===3?1.1:.22,'triangle',.08)});bell(1046.5,.44,.15)};
  window.sndTick=()=>{if(!sndOn())return;tone(1200,0,.06,'square',.03)};

  const ann=(cls,html,ms)=>{const old=document.getElementById('dr-ann');if(old)old.remove();const d=document.createElement('div');d.id='dr-ann';d.className=cls;d.innerHTML=`<div class="an">${html}</div>`;
    if(/\bmini\b/.test(cls))d.style.bottom=(window.dxIsOpen&&dxIsOpen()?dxBottom():90)+'px';
    document.body.appendChild(d);const x=()=>d.remove();d.addEventListener('click',x);setTimeout(x,ms)};
  const confetti=()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const C=['#FFC23D','#2F6BFF','#fff','#4ADE9A','#9FC4FF'];
    for(let i=0;i<70;i++){const c=document.createElement('i');c.className='dr-confetti';c.style.left=Math.random()*100+'vw';c.style.background=C[i%C.length];document.body.appendChild(c);
      c.animate([{transform:'translateY(0) rotate(0)'},{transform:`translate(${(Math.random()*2-1)*120}px,${innerHeight+40}px) rotate(${Math.random()*900}deg)`}],{duration:1800+Math.random()*1500,delay:Math.random()*400,easing:'cubic-bezier(.3,.6,.6,1)'}).onfinish=()=>c.remove()}};

  const seen={};let busy=false;
  function tick(){
    const g=typeof curGroup==='function'&&curGroup();if(!g||lgMode(g)!=='draft')return;
    const fresh=S.groups[g.id]?Object.assign({id:g.id},S.groups[g.id]):g,di=draftInfo(fresh);
    const key=g.id,prev=seen[key];
    const cur={n:(di.picks||[]).length,status:di.status,uid:di.uid};
    if(prev){
      /* a new pick: a chime and a small note (step 2: no more full-screen "the pick is in", it hid your clock for 3 seconds).
         Inside the draft room the note is the strip over the list (dxNotice); outside it, a toast. */
      if(cur.n>prev.n&&di.picks){const x=di.picks[cur.n-1],pl=pByKey(x.key);
        if(pl){sndPick();if(!(window.dxIsOpen&&dxIsOpen()))say(`Pick ${cur.n}: ${x.uid===ME.uid?'You':nm(x.uid)} took ${pl.name}${x.auto?' (autopick)':''}`)}}
      /* your turn: the draft room opens (if you had left it) and its gold "You're up" panel is the alert */
      if(cur.status==='live'&&cur.uid===ME.uid&&(prev.uid!==ME.uid||prev.status!=='live')){
        if(UI.dxHide[g.id]){delete UI.dxHide[g.id];render()}
        sndClock();const wu=walkupOf(ME.uid);
        if(wu)ann('clock mini '+wu,walkupFx(wu)+`<div class="an-k">Round ${di.round} · Pick ${di.i+1}</div><div class="an-t">You’re on the clock</div>`,2400);
        if(navigator.vibrate)try{navigator.vibrate([120,80,120])}catch(_){}
        document.title='⏰ Your pick! · Varsity';setTimeout(()=>{document.title='Varsity'},8000)}
      /* someone else's walk-up: a small banner that never blocks the screen */
      else if(cur.status==='live'&&cur.uid&&cur.uid!==ME.uid&&(prev.uid!==cur.uid||prev.status!=='live')&&walkupOf(cur.uid)){const wu=walkupOf(cur.uid);
        ann('clock mini '+wu,walkupFx(wu)+`<div class="an-k">Round ${di.round} · Pick ${di.i+1}</div><div class="an-t">${esc(nm(cur.uid))}</div>`,2400)}
      /* the draft is over */
      if(cur.status==='done'&&prev.status==='live'){setTimeout(()=>{confetti();ann('',`<div class="an-k">Draft complete</div><div class="an-t">That’s a wrap</div><div class="an-sub">Check your draft grade in the recap.</div>`,3000)},600)}
    }
    seen[key]=cur;
    if(di.status!=='live'||dPaused(fresh))return;
    /* the clock */
    const left=clockLeft(fresh,di);   /* the draft room shows the clock (dxMount); this keeps the last-10-seconds tick */
    if(di.uid===ME.uid&&left!==null&&left<=10&&left>0)sndTick();
    /* autopick: when the clock runs out, or right away if you turned autopick on.
       Your own app picks for you; if you're away, the league creator's app picks for you a few seconds later. */
    const auto=fresh.draft.auto&&fresh.draft.auto[di.uid];
    const late=left!==null&&left<=0,veryLate=left!==null&&(NOW()-pickStart(fresh,di))/1000>(fresh.draft.clock+6);
    const mine=di.uid===ME.uid&&(auto||late),forOther=di.uid!==ME.uid&&fresh.ownerId===ME.uid&&(veryLate||(auto&&(NOW()-pickStart(fresh,di))>4000));
    if((mine||forOther)&&!busy){
      /* your own pick: your queue first (Draft from queue), then the best player for an open spot */
      let c=null;if(di.uid===ME.uid&&typeof dxQueueFirst==='function'){const op=openSlots(fresh,ME.uid),qp=dxQueueFirst('lg:'+g.id,ME.uid,draftedSet(fresh),p=>op.some(s=>slotOk(s,p)));if(qp)c={p:qp,s:op.find(s=>slotOk(s,qp))}}
      c=c||autoChoice(fresh,di.uid);if(!c)return;busy=true;
      act(()=>upsert('groups/'+g.id,{draft:{picks:{[di.i]:{uid:di.uid,key:c.p.key,slot:c.s.k,at:NOW(),auto:true}}}})).finally(()=>{setTimeout(()=>{busy=false},1500)})}
  }
  setInterval(tick,1000);
  window.__draftLocal=()=>setTimeout(tick,50);

  document.addEventListener('click',async e=>{
    const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;
    if(a==='dSound'){try{localStorage.setItem('vs-snd',sndOn()?'off':'on')}catch(_){}if(sndOn())sndClock();render()}
  });

})();
