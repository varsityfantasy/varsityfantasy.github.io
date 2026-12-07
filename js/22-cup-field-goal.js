const cupE=s=>({s,n:0,l:[],ok:false,score:0});
function cupMatches(w,B){return (cupGames()[w]||[]).filter(g=>g.h&&g.a).sort((a,b)=>(a.d+(a.t||KICK))<(b.d+(b.t||KICK))?-1:1).map(g=>{const a=B[g.a]||cupE(g.a),h=B[g.h]||cupE(g.h);return{g,a,h,win:a.score>h.score?'a':h.score>a.score?'h':''}})}
/* what you've earned from finished weeks: tokens (active member of a winning school) and a Pro pack (top scorer at a school that played) */
function cupRewards(u){const out={tok:[],pk:[]},sc=cupSchool(u);if(!sc)return out;
  const f=cupFirst(),done=cupWeeks().map(x=>x.w).filter(w=>w>=f&&cupWeekDone(w)).slice(-CUP_BACK);
  for(const w of done){const B=cupBoard(w),mine=B[sc];if(!mine||!mine.ok)continue;
    const ms=cupMatches(w,B).filter(m=>m.g.a===sc||m.g.h===sc);if(!ms.length)continue;
    const won=ms.some(m=>(m.g.a===sc&&m.win==='a')||(m.g.h===sc&&m.win==='h'));
    if(won&&mine.l.some(x=>x.u===u))out.tok.push(w);
    if(mine.l[0]&&mine.l[0].u===u&&mine.l[0].t>0)out.pk.push(w)}
  return out}
function cupPrizes(u){if(!u)return[];const cl=((invOf(u).fr||{}).cup)||{};try{return cupRewards(u).pk.filter(w=>!cl[w]).map(w=>({w,type:'player'}))}catch(_){return[]}}
/* a Ring Chaser win against the AI or a player from another school */
async function cupRcWin(){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!cupSchool(ME.uid))return;
  const day=TODAY();if(cupWkOfDay(day)==null)return;
  const rc=Object.assign({},cupDoc(ME.uid).rc),n=(+rc[day]||0)+1;rc[day]=n;
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{cup:Object.assign({},cupDoc(ME.uid),{rc})});
  try{await upsert('picks/'+ME.uid,{cup:{rc:{[day]:n}}});say(`+${CUP_RC} School Cup points`)}catch(_){}}
/* v396 (owner): home-screen banner with your school's School Cup rank this week */
/* v269: out of daily tries -> watch an ad for one more (once a day, dd.adt). v459 (owner): the $0.99 try was removed, no real-money options. */
const fgAdUsed=()=>!!((fgDay(ME.uid)||{}).adt);
function fgAdTry(after){if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline')return;const d=fgDay(ME.uid)||{d:TODAY(),tries:0,best:0,t:0};if(d.adt)return;
  const dd=Object.assign({},d,{d:TODAY(),x:(+d.x||0)+1,adt:1}),my=fgRec(ME.uid);S.picks[ME.uid]={...(S.picks[ME.uid]||{}),fg:{...my,dd}};upsert('picks/'+ME.uid,{fg:{dd}}).catch(()=>{});say('+1 try for today’s challenge');if(after)after()}
const fgMoreBtns=()=>fgAdUsed()?'':`<button type="button" class="btn fgm-ad" data-act="fgAdTry">▶ Watch an ad for 1 more try</button>`;
const fgTriesLeft=()=>{const d=fgDay(ME.uid)||{};return Math.max(0,FG_TRIES+(+d.x||0)-(+d.tries||0))};
function fgHTML(){
  const my=ME.uid?fgRec(ME.uid):{},can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly',bb=FG_SPORT==='bb',M=UI.fgm==='free'?'free':'daily';
  const name=bb?'Hoops':'Field Goal',goalW=bb?'hoop':'goal';
  const seg=`<div class="chips fg-seg" role="group" aria-label="${name} mode">${[['daily','Daily challenge'],['free','Unlimited']].map(([v,l])=>`<button class="chip" data-act="fgm" data-v="${v}" aria-pressed="${M===v}">${l}</button>`).join('')}</div>`;
  const how=`<p class="muted">Tap to lift the ball, let go to drop. Fly through the ${bb?'hoops':'uprights'} for points. Hit anything else and the run ends.</p>`;
  let body,board;
  if(M==='daily'){
    const d=ME.uid?fgDay(ME.uid):null,left=can?fgTriesLeft():FG_TRIES;
    const rows=Object.keys(S.picks).map(u=>({u,d:fgDay(u)})).filter(x=>x.d&&(+x.d.best||0)>0).sort((a,b)=>b.d.best-a.d.best||(a.d.t||0)-(b.d.t||0)).map(x=>({u:x.u,v:x.d.best+' pts · '+fgTime(x.d.t)}));
    const sk=ME.uid?fgStreak(ME.uid):0,gold=sk>=FG_GOLD;
    body=`<p class="fg-note">Same course for everyone · ${FG_TRIES} tries, best counts · <b>+${FG_DAY_PAY} tokens</b> a day.</p>
      <p class="fg-prize">Daily prizes: <b>1st</b> ${esc(PACKS.player.n)} · <b>2nd–3rd</b> ${esc(PACKS.rookie.n)} · <b>Top 50%</b> +${LB_TOK} tokens${can&&fgPrizes(ME.uid).length?` <a href="#shop"><b>You have a prize waiting →</b></a>`:''}</p>
      <div class="fc-bar" style="grid-template-columns:repeat(3,1fr)"><div><small>Your best today</small><b>${d&&d.best?d.best:'–'}</b></div><div><small>Tries left</small><b>${left} of ${FG_TRIES}</b></div><div><small>Streak</small><b>${sk} ${sk===1?'day':'days'}</b></div></div>
      <div class="fg-gold ${gold?'on':''}"><span class="fg-gb" aria-hidden="true"></span><span>${gold?`<b>Golden ball active.</b> Keep your daily streak to keep it.`:`<b>Golden ball:</b> ${Math.min(sk,FG_GOLD)} of ${FG_GOLD} days`}</span>${gold?'':`<i style="--p:${Math.min(1,sk/FG_GOLD)}"></i>`}</div>
      <div class="fc-deal">${can&&!left?fgMoreBtns()+'<button class="btn ghost" data-act="fgPlay" data-v="free">Play Unlimited</button>':'<button class="btn" data-act="fgPlay" data-v="daily">Play today’s challenge</button>'}${can&&!left&&invLeft(ME.uid,'p_try')>0?`<button class="btn ghost" data-act="perkTry">Use an extra try (${invLeft(ME.uid,'p_try')})</button>`:''}</div>`;
    board=mgBoard('Today’s leaderboard',rows,'No one has played today’s course yet. Be the first.');
  }else{
    const rows=Object.keys(S.picks).map(u=>({u,b:+fgRec(u).best||0,t:+fgRec(u).t||0})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b||b.t-a.t).map(x=>({u:x.u,v:x.b+' pts · '+fgTime(x.t)}));
    body=`<p class="fg-note">Play as many runs as you like. Your best run goes on the leaderboard.</p>
      ${my.best?`<div class="fc-bar" style="grid-template-columns:repeat(2,1fr)"><div><small>Your best</small><b>${my.best}</b></div><div><small>Runs</small><b>${my.runs||1}</b></div></div>`:''}
      <div class="fc-deal"><button class="btn" data-act="fgPlay" data-v="free">Play</button></div>`;
    board=mgBoard('All-time best runs',rows,'No one is on the board yet. Play a run to be first.');
  }
  return `<section class="card fg-card"><h3>${name}</h3>${seg}${body}${can?'':'<p class="hint">Log in to save your scores and get on the leaderboards.</p>'}</section>`+board;
}
const fgTime=s=>{s=Math.max(0,s||0);const m=Math.floor(s/60),r=s-m*60;return m+':'+(r<10?'0':'')+r.toFixed(1)};
/* Field Goal / Hoops zones: a new look as the run goes on, like Geometry Dash levels. Colours fade between zones (fgMix).
   at = seconds into the run where the zone starts (v265: was points); fx: lights (stadium glows), snow, stars, glow (neon lines), sun */
const FG_ZONES={
 fb:[{n:'Day Game',at:0,f1:'#2b7535',f2:'#2f7d3a',ln:'#ffffff',side:'#1d4f26',sky:'#000000',skyA:0,acc:'#9be37a',lights:0,snow:0,stars:0,glow:0,sun:0},
     {n:'Golden Hour',at:15,f1:'#5d7a2a',f2:'#678530',ln:'#fff2d6',side:'#3f4f1a',sky:'#ff7a3d',skyA:.55,acc:'#ffb15a',lights:0,snow:0,stars:0,glow:0,sun:1},
     {n:'Friday Night Lights',at:35,f1:'#163f22',f2:'#1a4a28',ln:'#e9f3ff',side:'#0d2614',sky:'#030914',skyA:.75,acc:'#7fd0ff',lights:1,snow:0,stars:.3,glow:0,sun:0},
     {n:'Snow Bowl',at:60,f1:'#a9c2b0',f2:'#b9d0c0',ln:'#2d4a8f',side:'#7f9a88',sky:'#d9e6f2',skyA:.35,acc:'#d6ecff',lights:.4,snow:1,stars:0,glow:0,sun:0},
     {n:'Neon Turf',at:90,f1:'#07060f',f2:'#0d0b1c',ln:'#26f0ff',side:'#05040b',sky:'#ff2bd6',skyA:.18,acc:'#ff4fe0',lights:0,snow:0,stars:.2,glow:1,sun:0},
     {n:'Space Bowl',at:130,f1:'#0b0920',f2:'#120f2c',ln:'#b9a8ff',side:'#06051a',sky:'#000000',skyA:.5,acc:'#c9b8ff',lights:0,snow:0,stars:1,glow:.5,sun:0}],
 bb:[{n:'Home Gym',at:0,b1:'#0b1a33',b2:'#14284a',floor:'#c98a4b',fl:'#00000030',ln:'#ffffff',sky:'#000000',skyA:0,acc:'#ffb36b',lights:0,snow:0,stars:0,glow:0,sun:0},
     {n:'Sunset Blacktop',at:15,b1:'#3b1d5c',b2:'#ff8a4c',floor:'#3a3a40',fl:'#ffffff26',ln:'#ffd27a',sky:'#ff5e7a',skyA:.25,acc:'#ffb15a',lights:0,snow:0,stars:0,glow:0,sun:1},
     {n:'Arena Lights',at:35,b1:'#02040a',b2:'#0c1430',floor:'#b8763c',fl:'#00000038',ln:'#ffffff',sky:'#000000',skyA:.3,acc:'#7fd0ff',lights:1,snow:0,stars:.25,glow:0,sun:0},
     {n:'Ice Court',at:60,b1:'#8fb6d9',b2:'#dbe9f6',floor:'#e9f4fb',fl:'#7aa0c030',ln:'#2d6fd6',sky:'#ffffff',skyA:.15,acc:'#d6ecff',lights:.3,snow:1,stars:0,glow:0,sun:0},
     {n:'Neon Streetball',at:90,b1:'#07060f',b2:'#1a0b2e',floor:'#111018',fl:'#ff2bd640',ln:'#26f0ff',sky:'#ff2bd6',skyA:.15,acc:'#ff4fe0',lights:0,snow:0,stars:.2,glow:1,sun:0},
     {n:'Zero Gravity',at:130,b1:'#000000',b2:'#170f35',floor:'#1b1640',fl:'#b9a8ff30',ln:'#b9a8ff',sky:'#000000',skyA:0,acc:'#c9b8ff',lights:0,snow:0,stars:1,glow:.5,sun:0}]};
const fgZoneAt=sc=>{const zl=FG_ZONES[FG_SPORT==='bb'?'bb':'fb'];let i=0;zl.forEach((z,k)=>{if(sc>=z.at)i=k});return i};
const fgHex=h=>{h=h.replace('#','');if(h.length===6)h+='ff';return [0,2,4,6].map(i=>parseInt(h.slice(i,i+2),16))};
const fgLerpC=(a,b,k)=>{const x=fgHex(a),y=fgHex(b),m=x.map((v,i)=>Math.round(v+(y[i]-v)*k));return `rgba(${m[0]},${m[1]},${m[2]},${(m[3]/255).toFixed(3)})`};
function fgMix(a,b,k){if(k>=1||a===b)k=Math.min(1,k);const o={};for(const key in b){const va=a[key],vb=b[key];o[key]=typeof vb==='number'?va+(vb-va)*k:typeof vb==='string'&&vb[0]==='#'?fgLerpC(va,vb,k):vb}return o}
/* falling snow and twinkling stars sit at fixed spots that drift with the field, so they cost nothing to keep */
const FG_DOTS=Array.from({length:90},(_,i)=>({x:(i*97.31)%1,y:(i*57.17)%1,r:.6+((i*13)%10)/7,p:(i*0.61)%6.28}));
function fgFx(c,g,P,W,H,ground,s,t){
  if(P.skyA>0.01){const gr=c.createLinearGradient(0,0,0,ground*.75);gr.addColorStop(0,P.sky);gr.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalAlpha=P.skyA;c.fillStyle=gr;c.fillRect(0,0,W,ground*.75);c.restore()}
  if(P.sun>0.01){const r=90*s,cx=W*.78,cy=ground*.18;const gr=c.createRadialGradient(cx,cy,0,cx,cy,r*2.4);gr.addColorStop(0,`rgba(255,226,150,${.85*P.sun})`);gr.addColorStop(.25,`rgba(255,170,90,${.45*P.sun})`);gr.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=gr;c.fillRect(0,0,W,ground)}
  if(P.stars>0.01){c.save();for(const d of FG_DOTS){const x=((d.x*W*1.4-g.dist*.08)%(W*1.4)+W*1.4)%(W*1.4)-W*.2,y=d.y*ground*.8;c.globalAlpha=P.stars*(.35+.65*Math.abs(Math.sin(t*1.7+d.p)));c.fillStyle='#fff';c.fillRect(x,y,d.r*s,d.r*s)}c.restore()}
  if(P.lights>0.01){for(let k=0;k<3;k++){const cx=W*(.15+k*.35)-((g.dist*.15)%(W*.35)),cy=-10*s;
      const gr=c.createRadialGradient(cx,cy,0,cx,cy,ground*.85);gr.addColorStop(0,`rgba(235,245,255,${.55*P.lights})`);gr.addColorStop(.35,`rgba(180,215,255,${.16*P.lights})`);gr.addColorStop(1,'rgba(150,200,255,0)');c.fillStyle=gr;c.fillRect(0,0,W,ground)}}
  if(P.snow>0.01){c.save();c.fillStyle='#fff';for(const d of FG_DOTS){const x=((d.x*W*1.2+Math.sin(t+d.p)*12*s-g.dist*.25)%(W*1.2)+W*1.2)%(W*1.2)-W*.1,y=((d.y*H+t*(30+d.r*25)*s)%H);c.globalAlpha=P.snow*(.55+d.r/6);c.beginPath();c.arc(x,y,d.r*1.6*s,0,7);c.fill()}c.restore()}
}
let FG=null;const FG_IMG={};
const FG_PEB=Array.from({length:70},(_,i)=>{const a=i*2.399,d=Math.sqrt((i+.5)/70);return [Math.cos(a)*d*.95,Math.sin(a)*d*.95]});
/* ball skins from the Locker: three gradient colours, seam colour, glow (the golden ball wins while a streak is alive) */
function fgPal(g){if(g.gold)return{c:['#fff6c8','#f2be2c','#9c6f00'],seam:'#5c3d00',glow:'rgba(255,210,63,.9)',peb:'rgba(110,70,0,.25)',lace:'#fff'};
  const h=(performance.now()/12)%360;
  return ({b_chrome:{c:['#ffffff','#c9d3e0','#5e6a7c'],seam:'#2a3240',peb:'rgba(40,50,70,.18)',lace:'#2a3240'},
    b_neon:{c:['#2a1a50','#120a26','#07060f'],seam:'#26f0ff',glow:'rgba(255,79,224,.85)',peb:'rgba(38,240,255,.12)',lace:'#26f0ff'},
    b_lava:{c:['#ffb36b','#e5481b','#5a1200'],seam:'#ffe08a',glow:'rgba(255,90,30,.7)',peb:'rgba(60,10,0,.3)',lace:'#ffe08a'},
    b_ice:{c:['#f4fbff','#9dd2f2','#3d7fb0'],seam:'#ffffff',peb:'rgba(255,255,255,.25)',lace:'#ffffff'},
    b_camo:{c:['#7a7f45','#4b5320','#262b12'],seam:'#f3ebd2',peb:'rgba(20,25,10,.35)',lace:'#f3ebd2'},
    b_throw:{c:['#ffffff','#e9eef5','#aeb9c9'],seam:'#c8102e',peb:'rgba(120,130,150,.18)',lace:'#c8102e'},
    b_rainbow:{c:[`hsl(${h} 95% 75%)`,`hsl(${(h+60)%360} 90% 55%)`,`hsl(${(h+140)%360} 80% 35%)`],seam:'rgba(255,255,255,.9)',glow:`hsla(${h},95%,60%,.7)`,peb:'rgba(255,255,255,.15)',lace:'#fff'}})[g.skin]||null}
const fgSeed=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};   /* mulberry32 */
function fgTeam(rnd){
  const list=(typeof SD_SCHOOLS!=='undefined'&&SD_SCHOOLS.length?SD_SCHOOLS:['Varsity']),n=list[Math.floor((rnd||Math.random)()*list.length)];
  const h=hash(n)%360,u=logoFor(n);
  if(u&&!FG_IMG[n]){const im=new Image();im.src=u;FG_IMG[n]=im}
  return {n,img:FG_IMG[n]||null,c:`hsl(${h} 62% 30%)`,c2:`hsl(${(h+40)%360} 80% 70%)`,ab:n.split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase()};
}
function fgOpen(mode){
  if(FG)return;
  mode=mode==='daily'?'daily':'free';
  if(mode==='daily'&&ME.uid&&ME.mode!=='guest'&&!fgTriesLeft()){say('You’ve used today’s tries. A new course tomorrow.');return}
  const el=document.createElement('div');el.className='fgx';el.setAttribute('role','dialog');el.setAttribute('aria-label',FG_SPORT==='bb'?'Hoops':'Field Goal');
  el.innerHTML='<canvas></canvas><button class="fgx-x" aria-label="Close game">✕</button>';
  document.body.appendChild(el);document.body.classList.add('fg-on');
  const cv=el.querySelector('canvas'),cx=cv.getContext('2d');
  const g=FG={el,cv,cx,st:'ready',raf:0,last:0,mode};
  const size=()=>{const r=devicePixelRatio||1,oh=g.H;g.W=innerWidth;g.H=innerHeight;if(oh&&oh!==g.H&&g.posts)fgRescale(g,oh);cv.width=g.W*r;cv.height=g.H*r;cv.style.width=g.W+'px';cv.style.height=g.H+'px';cx.setTransform(r,0,0,r,0,0)};
  size();g.onR=size;addEventListener('resize',size);
  fgReset();
  const flap=e=>{if(e){if(e.target.closest&&e.target.closest('.fgx-x,.fgx-rv'))return;e.preventDefault()}
    if(g.paused&&g.st==='play'){g.paused=false;if(g.invP){g.inv=performance.now()+g.invP;g.invP=0}g.t0=performance.now()-g.t*1000;g.last=performance.now();g.vy=-g.s*7.2;return}
    if(g.st==='ready'){g.st='play';g.t0=performance.now();if(g.mode==='daily'){fgTry();g.gold=fgGold(ME.uid)}}
    if(g.st==='play'){g.vy=-g.s*7.2}
    else if(g.st==='over'&&!g.offer&&performance.now()-g.tEnd>600){if(g.mode==='daily'&&ME.uid&&ME.mode!=='guest'&&!fgTriesLeft()){g.mode='free';UI.fgm='free';}fgReset()}};
  g.flap=flap;
  el.addEventListener('pointerdown',flap);
  el.addEventListener('touchstart',e=>{if(!e.target.closest('.fgx-x,.fgx-rv'))e.preventDefault()},{passive:false});
  g.key=e=>{if(e.key===' '||e.key==='ArrowUp'){e.preventDefault();flap()}else if(e.key==='Escape')fgClose()};
  addEventListener('keydown',g.key);
  el.querySelector('.fgx-x').addEventListener('click',()=>fgClose());
  g.vis=()=>{if(document.hidden&&g.st==='play'){g.paused=true}};document.addEventListener('visibilitychange',g.vis);
  try{history.pushState({fg:1},'',location.href);g.hist=true}catch(_){}
  g.last=performance.now();const loop=t=>{if(FG!==g)return;fgStep(Math.max(0,Math.min(3,(t-g.last)/16.67)));g.last=Math.max(t,g.last);fgDraw();g.raf=requestAnimationFrame(loop)};g.raf=requestAnimationFrame(loop);
}
/* the screen changed height mid-run (phone toolbar showing/hiding, rotating): move everything with it so nobody dies for it */
function fgRescale(g,oh){
  const k=g.H/oh,s=g.s,ground=g.H-Math.round(56*s),top=60*s,bot=ground-30*s;
  g.y*=k;g.y=Math.max(15*s,Math.min(ground-15*s,g.y));
  for(const p of g.posts){const lo=top+p.gap/2,hi=bot-p.gap/2,a=p.amp||0;if(p.c0!=null){p.c0=Math.max(lo+a,Math.min(hi-a,p.c0*k));p.c=p.c0}else p.c=Math.max(lo,Math.min(hi,p.c*k))}
  for(const it of g.items){it.y0=Math.max(top+20*s,Math.min(bot-20*s,it.y0*k));it.y=it.y0}
  if(g.st==='play'&&!g.paused&&Math.abs(g.H-oh)>60){g.paused=true;g.invP=1800}
}
function fgReset(){
  const g=FG;g.s=Math.max(.8,Math.min(1.35,g.H/700));   /* scale everything to the screen height */
  g.st='ready';g.y=g.H*.45;g.vy=0;g.x=Math.min(g.W*.28,140);g.score=0;g.goals=0;g.posts=[];g.dist=0;g.t=0;g.rot=0;g.paused=false;g.next=g.W*.12;g.sp=0;g.n=0;g.yl=0;g.zone=null;
  g.gold=fgGold(ME.uid);g.skin=ballOf(ME.uid);g.rnd=g.mode==='daily'?fgSeed(hash('fg|'+FG_SPORT+'|'+TODAY())):Math.random;g.revived=false;g.offer=false;g.saved=false;g.inv=0;fgOffer(false);
  g.pw={sh:0,x2:0,mg:0,sl:0};g.items=[];g.combo=0;g.best=0;g.fire=[];g.fireAcc=0;g.wind=null;g.pops=[];g.lastMv=0;g.lastPw=0;   /* v262 extras */
}
function fgClose(fromPop){
  const g=FG;if(!g)return;if(g.st==='over'&&!g.saved)fgSave(g);FG=null;cancelAnimationFrame(g.raf);removeEventListener('resize',g.onR);removeEventListener('keydown',g.key);document.removeEventListener('visibilitychange',g.vis);
  g.el.remove();document.body.classList.remove('fg-on');
  if(g.hist&&!fromPop){try{history.back()}catch(_){}}
  render();
}
window.addEventListener('popstate',()=>{if(FG)fgClose(true)});
/* v262: more to the game, all held back until you've gone a while (by goal number, so the daily course is the same for everyone):
   moving goals from goal 10, power-ups from goal 7 (shield, 2x points, magnet, slow-mo), defenders drifting in the gaps from goal 18,
   wind gusts from goal 25 (warned first), and a combo for passing dead centre (PERFECT / SWISH: +1 and a x2-x4 multiplier). */
const FG_PW={sh:{c:'#3DDC84',t:'S',n:'Shield',d:20},x2:{c:'#FFC23D',t:'2x',n:'Double points',d:10},mg:{c:'#FF4F6D',t:'M',n:'Magnet',d:7},sl:{c:'#7AB8FF',t:'SL',n:'Slow-mo',d:6}};
/* v327: power-up icons drawn as pictures (shield, magnet, clock); double points keeps its "2x" */
function fgPwIcon(c,k,col,x,y,u,txtPx){
  c.save();c.translate(x,y);c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
  if(k==='sh'){c.beginPath();c.moveTo(0,-u*1.05);c.bezierCurveTo(u*.35,-u*.8,u*.7,-u*.78,u*.92,-u*.7);c.bezierCurveTo(u*.95,u*.25,u*.55,u*.8,0,u*1.1);c.bezierCurveTo(-u*.55,u*.8,-u*.95,u*.25,-u*.92,-u*.7);c.bezierCurveTo(-u*.7,-u*.78,-u*.35,-u*.8,0,-u*1.05);c.closePath();c.fill();
    c.globalAlpha=.45;c.fillStyle='#fff';c.beginPath();c.moveTo(0,-u*.7);c.lineTo(0,u*.72);c.lineTo(-u*.55,u*.2);c.lineTo(-u*.58,-u*.45);c.closePath();c.fill()}
  else if(k==='mg'){c.lineWidth=u*.42;c.lineCap='butt';c.beginPath();c.moveTo(-u*.6,u*.75);c.lineTo(-u*.6,-u*.1);c.arc(0,-u*.1,u*.6,Math.PI,0);c.lineTo(u*.6,u*.75);c.stroke();
    c.fillStyle='#fff';c.fillRect(-u*.81,u*.38,u*.42,u*.4);c.fillRect(u*.39,u*.38,u*.42,u*.4)}
  else if(k==='sl'){c.lineWidth=u*.2;c.beginPath();c.arc(0,0,u*.88,0,7);c.stroke();c.lineWidth=u*.18;c.beginPath();c.moveTo(0,-u*.55);c.lineTo(0,0);c.lineTo(u*.4,u*.28);c.stroke();c.beginPath();c.arc(0,0,u*.1,0,7);c.fill()}
  else{c.textAlign='center';c.textBaseline='middle';c.font=`900 ${Math.round(txtPx)}px system-ui,sans-serif`;c.fillText('2x',0,1)}
  c.restore()}
const fgMult=c=>c>=6?3:c>=3?2:1;   /* 3 perfects in a row = x2, 6 = x3 (max) */
/* v324: a perfect streak sets the ball on fire. Level = perfects in a row: 1 a few sparks, 3 a real flame trail, 6 a blaze, 10+ an inferno.
   Embers and a glow join in from level 3; it dies down on its own the moment the streak breaks. */
const fgLvl=g=>Math.min(14,g.combo||0);
function fgFireStep(g,k,speed){
  const s=g.s,L=fgLvl(g),F=g.fire;
  for(const p of F){p.a+=k;p.x-=speed*k*.85;p.y+=p.vy*k;p.vy-=.012*s*k;p.x+=p.vx*k}
  for(let i=F.length-1;i>=0;i--)if(F[i].a>F[i].life)F.splice(i,1);
  if(L<1)return;
  g.fireAcc+=Math.min(1.1+L*1.1,16)*k;
  while(g.fireAcc>=1&&F.length<260){g.fireAcc-=1;
    const sz=(3.5+Math.min(L,10)*1.15)*s*(.65+Math.random()*.7);
    F.push({x:g.x-(2+Math.random()*7)*s,y:g.y+(Math.random()-.5)*8*s,vx:-(.4+Math.random()*1.2)*s,vy:-(.5+Math.random()*(.9+L*.12))*s,r:sz,a:0,life:16+Math.random()*(12+L*2.2),em:0})}
  if(L>=3){const n=Math.min(L-2,6)*.35*k;if(Math.random()<n)F.push({x:g.x-Math.random()*10*s,y:g.y-6*s,vx:-(.3+Math.random()*1.4)*s,vy:-(1.4+Math.random()*2.4)*s,r:(1.2+Math.random()*1.3)*s,a:0,life:22+Math.random()*22,em:1})}
}
function fgFireDraw(c,g){
  const s=g.s,L=fgLvl(g),F=g.fire;if(!F||(!F.length&&L<1))return;
  c.save();c.globalCompositeOperation='lighter';
  if(L>=1&&g.st==='play'){const R=(24+L*3.4)*s,a=Math.min(.7,.2+L*.05),fl=1+Math.sin(performance.now()/70)*.06,gr=c.createRadialGradient(g.x,g.y,0,g.x,g.y,R*fl);
    gr.addColorStop(0,`rgba(255,200,80,${a})`);gr.addColorStop(.5,`rgba(255,110,20,${a*.55})`);gr.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=gr;c.beginPath();c.arc(g.x,g.y,R*fl,0,7);c.fill()}
  for(const p of F){const t=p.a/p.life,r=p.r*(p.em?1-t:1-t*.75);if(r<=.2)continue;
    let col;if(p.em)col=`rgba(255,${210-t*90|0},90,${1-t})`;else if(t<.25)col=`rgba(255,${235-t*200|0},${120-t*400|0},${.5-t*.3})`;else if(t<.6)col=`rgba(255,${160-(t-.25)*260|0},25,${.62-t*.4})`;else col=`rgba(${230-(t-.6)*300|0},50,20,${Math.max(0,.55-t*.5)})`;
    c.fillStyle=col;c.beginPath();c.arc(p.x,p.y,r,0,7);c.fill()}
  c.restore();
}
const fgPop=(g,x,y,txt,col)=>{g.pops.push({x,y,txt,col,t0:performance.now()});if(g.pops.length>8)g.pops.shift()};
function fgHit(g){   /* a shield takes the hit instead of you */
  if(g.t<g.pw.sh){g.pw.sh=0;g.inv=performance.now()+1100;g.combo=0;g.vy=Math.min(g.vy,0);fgPop(g,g.x,g.y-30*g.s,'SHIELD!','#3DDC84');try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}return false}
  return true}
function fgStep(k){
  const g=FG;if(g.paused){if(g.st==='play'){g.last=performance.now()}return}
  const s=g.s,ground=g.H-Math.round(56*s);
  if(g.st==='ready'){g.y=g.H*.45+Math.sin(performance.now()/300)*8;g.rot=0;return}
  if(g.st!=='play'){if(g.y<ground-12*s){g.vy+=0.5*s*k;g.y+=g.vy*k}return}
  g.t=(performance.now()-g.t0)/1000;
  if(g.t<g.pw.sl)k*=.55;   /* slow-mo: everything moves at a bit over half speed (forward, rising and falling) */
  const speed=s*(2.8+Math.min(2.2,g.t/40));   /* speeds up slowly the longer you last */
  if(g.wind&&g.t>=g.wind.a){if(g.t<g.wind.b)g.vy+=g.wind.d*.1*s*k;else g.wind=null}
  g.vy=Math.min(g.vy+0.42*s*k,11*s);g.y+=g.vy*k;
  if(g.t<g.pw.mg){const q=g.posts.find(p=>!p.done&&p.x>g.x-10*s&&p.x-g.x<170*s);if(q){g.y+=(q.c-g.y)*Math.min(1,.07*k);g.vy*=Math.pow(.9,k)}}g.rot=Math.max(-.5,Math.min(1.2,g.vy/(10*s)));
  g.dist+=speed*k;g.yl=(g.yl+speed*k)%(80*s);
  fgFireStep(g,k,speed);
  for(const p of g.posts){p.x-=speed*k;if(p.amp)p.c=p.c0+p.amp*Math.sin(g.t*p.w+p.ph)}
  g.posts=g.posts.filter(p=>p.x>-80*s);
  for(const it of g.items){it.x-=speed*k;it.y=it.amp?it.y0+it.amp*Math.sin(g.t*it.w+it.ph):it.y0}
  g.items=g.items.filter(it=>it.x>-60*s&&!it.got);
  g.next-=speed*k;
  if(g.next<=0){
    g.n++;const small=g.n>2&&(g.n%4===0||g.rnd()<.18);
    const gap=(small?132:FG_SPORT==='bb'?170:188)*s*(g.t>60?.94:1),top=60*s,bot=ground-30*s;let c=top+gap/2+g.rnd()*Math.max(10,bot-top-gap);
    /* always possible: the ball only has the frames between two goals to change height (minus the goals' own width), so the next
       opening is kept within what it can climb (steady tapping) or drop (falling) in that time, with room to spare */
    const prev=g.posts.length?(g.posts[g.posts.length-1].c0??g.posts[g.posts.length-1].c):g.H*.45,F=Math.max(8,((g.sp||g.W*.12)-110*s)/speed);
    const climb=3*s*F,drop=.6*Math.min(.21*s*F*F,11*s*F);
    c=Math.max(top+gap/2,Math.min(bot-gap/2,Math.max(prev-climb,Math.min(prev+drop,c))));
    const tm=fgTeam(g.rnd),n=g.n,rr=g.mode==='daily'?fgSeed(hash('fgx|'+FG_SPORT+'|'+TODAY()+'|'+n)):Math.random,pst={x:g.W+30*s,c,gap,small,pts:small?3:1,done:false,tm};
    /* moving goal: it slides up and down, but never more than ~a fifth of its opening, so aiming at its middle always gets through */
    if(!small&&n>=4&&n-g.lastMv>=1&&rr()<(n<10?.3:n<25?.5:n<45?.65:.75)){const a=gap*(.14+rr()*.08);pst.c0=Math.max(top+gap/2+a,Math.min(bot-gap/2-a,c));pst.c=pst.c0;pst.amp=a;pst.w=1.1+rr()*1.1;pst.ph=rr()*6.28;g.lastMv=n}
    g.posts.push(pst);
    const mx=g.W+30*s-(g.sp||g.W*.12)/2,my=(prev+(pst.c0??c))/2;
    const pwOn=['sh','x2','mg','sl'].some(kk=>g.t<g.pw[kk])||g.items.some(it=>it.k!=='hz'&&!it.got);
    if(n>=7&&!pwOn&&n-(g.lastPw||0)>=6&&rr()<(n<30?.08:.1)){const z=rr(),kk=z<.3?'sh':z<.6?'x2':z<.8?'mg':'sl',off=(55+rr()*30)*s*(rr()<.5?-1:1);
      const py=Math.max(top+20*s,Math.min(bot-20*s,my+off));g.items.push({k:kk,x:mx,y0:py,y:py});g.lastPw=n}   /* off the straight line between the two goals, so you have to go and get it */
    if(n>=25&&!g.wind&&rr()<.09){const a=g.t+1.4;g.wind={at:g.t,a,b:a+2.6,d:rr()<.5?-1:1}}
    g.next=g.sp=(230+g.rnd()*60)*s;
  }
  const r=14*s,inv=performance.now()<g.inv;
  if(inv){g.y=Math.max(r+1,Math.min(ground-r-1,g.y))}
  if(g.y-r<0||g.y+r>ground){if(fgHit(g)){return fgOver()}g.y=Math.max(r+1,Math.min(ground-r-1,g.y))}
  for(const it of g.items){if(it.got)continue;const d2=(g.x-it.x)**2+(g.y-it.y)**2;
    if(it.k==='hz'){if(!inv&&d2<(r+15*s)**2*.8&&performance.now()>=g.inv){if(fgHit(g))return fgOver()}}
    else if(d2<(r+18*s)**2){it.got=1;const P=FG_PW[it.k];g.pw[it.k]=g.t+P.d;fgPop(g,it.x,it.y-26*s,P.n.toUpperCase()+'!',P.c);try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}}}
  for(const p of g.posts){
    const t=p.c-p.gap/2,b=p.c+p.gap/2,bw=(p.small?54:64)*s,cw=(p.small?60:78)*s,tip=10*s;
    /* hit areas follow what is drawn: the banner is a rectangle with a pointed bottom (its empty corners don't count),
       then the goal's crossbar and base post, or in Hoops only the bottom of the rim and its pole (the rim curves up away
       from the pole, so the space beside it is open) */
    const hits=[[p.x-bw/2,-9999,bw,t-tip+9999]];
    for(let i=0;i<5;i++){const hw=bw/2*(1-i/5);hits.push([p.x-hw,t-tip+i*tip/5,hw*2,tip/5])}
    if(FG_SPORT==='bb'){const {ry}=fgRim(p,s),rb=p.c+ry;hits.push([p.x-9*s,rb-7*s,18*s,9*s],[p.x-5*s,rb,10*s,9999])}
    else hits.push([p.x-cw/2,b,cw,7*s],[p.x-5*s,b,10*s,9999]);
    if(!inv)for(const[hx,hy,hw,hh]of hits){const nx=Math.max(hx,Math.min(g.x,hx+hw)),ny=Math.max(hy,Math.min(g.y,hy+hh));if((g.x-nx)**2+(g.y-ny)**2<r*r*.8&&performance.now()>=g.inv){if(fgHit(g))return fgOver();break}}
    if(!p.done&&p.x<g.x){p.done=true;if(FG_SPORT!=='bb'&&g.y<b-fgUp(p,s)){p.miss=1;p.flash=1;g.combo=0}
      else{const perf=Math.abs(g.y-p.c)<p.gap*(FG_SPORT==='bb'?.095:.1);g.combo=perf?g.combo+1:0;g.best=Math.max(g.best,g.combo);if(perf&&(g.combo===3||g.combo===6||g.combo===10))fgPop(g,g.x+40*s,g.y-34*s,g.combo===3?'HEATING UP!':g.combo===6?'ON FIRE!':'INFERNO!',g.combo===3?'#FFC23D':g.combo===6?'#FF8A2B':'#FF4A2B');const m=fgMult(g.combo)*(g.t<g.pw.x2?2:1),pts=(p.pts+(perf?1:0))*m;
        g.score+=pts;g.goals++;p.flash=1;p.got=pts;p.perf=perf;p.mult=m;if(perf)try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}}}
  }
}
function fgOver(){
  const g=FG;g.st='over';g.fire=[];g.tEnd=performance.now();g.vy=-3*g.s;
  try{navigator.vibrate&&navigator.vibrate(60)}catch(_){}
  const my=ME.uid?fgRec(ME.uid):{},d=ME.uid?fgDay(ME.uid):null;
  g.newBest=g.mode==='daily'?g.score>(+(d||{}).best||0):g.score>(+my.best||0);
  /* one revive a run: watch a short ad and keep going from where you were */
  if((!g.revived||invLeft(ME.uid,'p_revive')>0)&&ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'){g.offer=true;fgOffer(true);return}
  fgSave(g);
}
function fgOut(){const g=FG;if(!g)return;let o=g.el.querySelector('.fgx-more');
  const want=g.st==='over'&&!g.offer&&g.mode==='daily'&&ME.uid&&ME.mode!=='guest'&&!fgTriesLeft()&&performance.now()-g.tEnd>300;
  if(!want){if(o)o.remove();return}if(o)return;
  o=document.createElement('div');o.className='fgx-rv fgx-more';
  o.innerHTML=(fgAdUsed()?'':'<button type="button" class="rvw">▶ Watch an ad for 1 more try</button>')+'<button type="button" class="rve">Play Unlimited</button>';
  g.el.appendChild(o);o.style.top=(g.H*.3+160*g.s)+'px';
  const w=o.querySelector('.rvw');if(w)w.onclick=()=>adPlay(()=>fgAdTry(()=>{o.remove();fgReset()}));
  o.querySelector('.rve').onclick=()=>{o.remove();g.mode='free';UI.fgm='free';fgReset()}}
function fgOffer(on){
  const g=FG;if(!g)return;let o=g.el.querySelector('.fgx-rv');
  if(!on){if(o)o.remove();return}
  if(o)o.remove();
  {const nx=invLeft(ME.uid,'p_revive');o=document.createElement('div');o.className='fgx-rv';
    o.innerHTML=(g.revived?'':'<button type="button" class="rvw">▶ Watch an ad to keep going</button>')+(nx?`<button type="button" class="rvx">Use an extra revive (${nx})</button>`:'')+'<button type="button" class="rve">End run</button>';g.el.appendChild(o);
    const w=o.querySelector('.rvw');if(w)w.onclick=()=>adPlay(()=>fgRevive());
    const x=o.querySelector('.rvx');if(x)x.onclick=()=>{invUse('p_revive');fgRevive()};
    o.querySelector('.rve').onclick=()=>{g.offer=false;fgOffer(false);fgSave(g);g.tEnd=performance.now()}}
  o.style.top=(g.H*.3+160*g.s)+'px';
}
function fgRevive(){
  const g=FG;if(!g||g.st!=='over'||!g.offer)return;
  const s=g.s;g.offer=false;g.revived=true;fgOffer(false);
  g.posts=g.posts.filter(p=>p.x>g.x+150*s||p.x<g.x-90*s);   /* clear what you hit */
  g.items=g.items.filter(it=>it.k!=='hz'||it.x>g.x+150*s||it.x<g.x-90*s);g.wind=null;g.combo=0;
  const nx=g.posts.find(p=>p.x>g.x);g.y=nx?nx.c:g.H*.45;g.vy=0;g.rot=0;
  g.st='play';g.paused=true;g.invP=1800;   /* tap to go, and a moment where you can't be hit */
}
async function fgSave(g){
  if(g.saved)return;g.saved=true;
  if(!(ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'))return;
  const my=fgRec(ME.uid),t=Math.round(g.t*10)/10;let patch;
  if(g.mode==='daily'){const d=fgDay(ME.uid)||{d:TODAY(),tries:1},b=+d.best||0,dd={...d,d:TODAY(),tries:+d.tries||1,best:Math.max(b,g.score),t:g.score>b?t:(+d.t||0)};patch={dd,dh:{[TODAY()]:{b:dd.best,t:dd.t}}};if(g.score>(+my.best||0)){patch.best=g.score;patch.t=t;patch.lt=Math.max(+my.lt||0,t);setTimeout(()=>say('New all-time best: added to the Unlimited leaderboard'),600)}}   /* v404 (owner): a daily run that beats your all-time best also counts on the Unlimited leaderboard (not runs/total) */
  else patch={best:Math.max(+my.best||0,g.score),t:g.score>(+my.best||0)?t:(+my.t||0),lt:Math.max(+my.lt||0,t),runs:(+my.runs||0)+1,tot:(+my.tot||0)+g.score,at:NOW()};
  S.picks[ME.uid]={...(S.picks[ME.uid]||{}),fg:{...my,...patch}};
  try{await upsert('picks/'+ME.uid,{fg:patch})}catch(_){}
}
/* a daily try counts as soon as the run starts, so quitting a bad run doesn't give it back */
function fgTry(){
  if(!(ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'))return;
  const my=fgRec(ME.uid),d=fgDay(ME.uid)||{d:TODAY(),tries:0,best:0,t:0},dd={...d,d:TODAY(),tries:(+d.tries||0)+1},patch={dd};
  if(!(+d.tries)){   /* first try today: +5 tokens and the streak grows (or starts again) */
    patch.days=(+my.days||0)+1;
    setTimeout(()=>say(`+${FG_DAY_PAY} tokens for today’s challenge`),400);
  }
  S.picks[ME.uid]={...(S.picks[ME.uid]||{}),fg:{...my,...patch}};
  upsert('picks/'+ME.uid,{fg:patch}).catch(()=>{});
}
