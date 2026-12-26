/* ---------- the opponent's drive (simulated) ---------- */
/* the opponent's drive, play by play: returns {n plays, yds, key: highlight rows [{dd,txt,c}]} that end in the given outcome */
const shortN=n=>{n=String(n||'').trim();const p=n.split(/\s+/);return (p.length>1?p[0][0]+'. '+p.slice(1).join(' '):n).toUpperCase().slice(0,16)};
const ordS=d=>['','1ST','2ND','3RD','4TH'][d];
const ylS=p=>p>50?'OPP '+(100-p):p===50?'MIDFIELD':'OWN '+p;
let OPPX=null;
function oppSim(yl,out){
 const OP=OPPX||G.opp,op=OP.s?schoolPool(OP.s):[],pk=(sl,i)=>{const a=op.filter(x=>x.slot===sl).sort((x,y)=>y.o-x.o);return a.length?shortN(a[Math.min(i||0,a.length-1)].n):sl==='QB'?'THE QB':sl==='RB'?'THE RB':'THE WR'};
 const R=CFG.ros;let lastD=null;const AB=oppAb();
 /* the player credited: an X-Factor in the zone gets his kind of play first, Superstars more often than the rest */
 const dn=(l,i,force)=>{const a=(R&&R[l])||[];let e=force||null;if(!e){const st=a.filter(x=>abT(x));if(st.length&&Math.random()<.4)e=st[Math.floor(Math.random()*st.length)];else e=a[i%Math.max(1,a.length)]}lastD=e?{n:e.n,p:l.toUpperCase(),e}:null;return e?shortN(e.n):'THE DEFENSE'};
 const tackler=()=>{const r0=Math.random(),l=r0<.42?'lb':r0<.78?'db':'dl',a=(R&&R[l])||[];const e=a[Math.floor(Math.random()*a.length)];return e?{n:e.n,p:l.toUpperCase()}:null};
 const qb=pk('QB'),rb=pk('RB'),wr=[pk('WR',0),pk('WR',1),pk('TE',0)];
 let pos=yl,down=1,togo=10,n=0,yds=0;const all=[];const goal=()=>100-pos<10?'GOAL':String(togo);
 const forceEnd=out==='td'?14:out==='fg'?11:9,minPlays=out==='td'?5:3;
 while(n<20){n++;const dd=ordS(down)+' & '+goal(),at=ylS(pos);let y,t,c='#fff',big=false;
  /* turnover drives end on a pick or a fumble */
  if(out==='turnover'&&n>=Math.max(2,minPlays-1)&&Math.random()<.5){const pick=AB.zdb?true:AB.zlb?false:Math.random()<.6;const tt=pick?dn('db',n,AB.zdb)+' INTERCEPTS '+qb+'!':dn('lb',n,AB.zlb)+' FORCES A FUMBLE, BALL RECOVERED!';all.push({dd,at,txt:tt,c:'#7dff7d',k:2,cr:lastD?(pick?[[lastD,'dInt']]:[[lastD,'ff'],[lastD,'tkl']]):[]});break}
  const pass=Math.random()<.55,sackP=((down===3&&togo>6?.16:.07)+AB.sack)*(AB.zdl?1.5:1),tflP=.08+AB.tfl,r0=Math.random();
  let cr=[];
  if(r0<sackP&&pass){y=-Math.round(rnd(4,9));t=dn('dl',n,AB.zdl&&Math.random()<.6?AB.zdl:null)+' SACKS '+qb+' FOR A LOSS OF '+(-y);c='#7dff7d';if(lastD)cr=[[lastD,'sack'],[lastD,'tkl'],[lastD,'tfl']]}
  else if(r0<sackP+tflP&&!pass){y=-Math.round(rnd(1,4));t=dn(Math.random()<.5?'lb':'dl',n)+' STUFFS '+rb+', TACKLE FOR LOSS OF '+(-y);c='#7dff7d';if(lastD)cr=[[lastD,'tfl'],[lastD,'tkl']]}
  else{const bias=out==='td'?3:out==='fg'?1.5:-1;y=Math.round(Math.max(-2,rnd(-1,9)+bias+(Math.random()<.12?rnd(10,30):0)));
   if(pass&&Math.random()<.32+AB.pbu&&out!=='td'){y=0;t=qb+' INCOMPLETE, '+dn('db',n)+' BREAKS IT UP';c='#9fd8ff';if(lastD)cr=[[lastD,'pbu']]}
   else t=pass?qb+' TO '+wr[n%3]+' FOR '+(y<0?'A LOSS OF '+(-y):y):rb+(y<=0?' STOPPED FOR '+(y<0?'A LOSS OF '+(-y):'NO GAIN'):' RUNS FOR '+y)}
  /* steer: TD drives convert their 3rd and 4th downs, stalling drives do not */
  const late=n>=minPlays;
  if(down>=3&&y<togo&&(out==='td'||(out==='fg'&&pos<60)||(!late&&out!=='turnover'))){y=togo+Math.round(rnd(0,6));cr=[];t=(pass?qb+' FINDS '+wr[n%3]+' FOR '+y:rb+' BREAKS FREE FOR '+y);c='#ffb84a'}
  if(out!=='td'&&pos+y>=97)y=Math.max(0,96-pos);
  if(out==='td'&&(pos+y>=100||n>=forceEnd)){y=100-pos;all.push({dd,at,txt:(pass?qb+' HITS '+wr[n%3]:rb)+' FOR A '+y+' YARD TOUCHDOWN!',c:'#ff6a6a',k:2});yds+=y;break}
  big=y>=15;if(big&&!/FINDS|BREAKS/.test(t))c='#ffb84a';
  pos+=y;yds+=y;togo-=y;const conv=togo<=0;
  if(!cr.length&&!/INCOMPLETE/.test(t)){const tk=tackler();if(tk)cr=[[tk,'tkl']]}
  all.push({dd,at,txt:t,c,k:(big||y<0||down===3||c==='#7dff7d')?1:0,conv,cr});
  if(conv){down=1;togo=Math.min(10,100-pos)}else down++;
  if(down===4||n>=forceEnd){
   if(out==='fg'){const d=100-pos+17;all.push({dd:ordS(Math.min(4,down))+' & '+goal(),at:ylS(pos),txt:d+' YARD FIELD GOAL IS GOOD',c:'#ffb84a',k:2});break}
   if(out==='td'){down=3;continue}
   if(out==='turnover'){all.push({dd:'4TH & '+goal(),at:ylS(pos),txt:'STOPPED ON 4TH DOWN! TURNOVER ON DOWNS',c:'#7dff7d',k:2});break}
   all.push({dd:'4TH & '+goal(),at:ylS(pos),txt:out==='clock'?'THEY RUN OUT THE CLOCK':'DEFENSE HOLDS, THEY PUNT',c:'#7dff7d',k:2});break}}
 /* key plays: the finish plus the biggest moments, at most 5, in order */
 const last=all[all.length-1],cand=all.slice(0,-1).map((p,i)=>({p,i,v:(p.c==='#7dff7d'?3:0)+(p.dd.startsWith('3RD')?2:0)+(p.c==='#ffb84a'?2.5:0)+(p.k?1:0)})).sort((a,b)=>b.v-a.v||a.i-b.i).slice(0,8).sort((a,b)=>a.i-b.i).map(x=>x.p);
 /* owner Nov 26: more of the drive: short drives show every play, long ones the 8 biggest moments plus the finish */
 if(all.length<=9){return {n:all.length,yds:Math.max(0,yds),key:all,all}}
 if(!cand.length&&all.length>1)cand.push(all[0]);
 return {n:all.length,yds:Math.max(0,yds),key:cand.concat([last]),all}}

/* your defense's abilities for a simulated drive. Superstars: +2.5% sack chance per DL (max 5%), +2.5% stop for loss per LB, +5% pass broken up per DB.
   X-Factors in the zone: DL 1.5x sacks and cuts their TD odds, LB forces fumbles, DB picks passes (both raise turnover odds and get the credit) */
function oppAb(){const R=CFG.ros||{},o={sack:0,tfl:0,pbu:0,zdl:null,zlb:null,zdb:null},zon=e=>abT(e)==='xf'&&G&&G.zn&&G.zn[e.key]&&G.zn[e.key].on;
 (R.dl||[]).forEach(e=>{if(abT(e)){o.sack+=.025;if(zon(e)&&!o.zdl)o.zdl=e}});(R.lb||[]).forEach(e=>{if(abT(e)){o.tfl+=.025;if(zon(e)&&!o.zlb)o.zlb=e}});(R.db||[]).forEach(e=>{if(abT(e)){o.pbu+=.05;if(zon(e)&&!o.zdb)o.zdb=e}});
 o.sack=Math.min(o.sack,.05);o.tfl=Math.min(o.tfl,.06);o.pbu=Math.min(o.pbu,.12);return o}
/* after the drive: credited plays put X-Factors in the zone; their touchdown knocks every defensive X-Factor out. Adds a line to the drive for each change */
function oppZones(D,out){const R=CFG.ros||{},lines=[],cnt={};
 D.all.forEach(p=>(p.cr||[]).forEach(([d,k])=>{if(!d.e||abT(d.e)!=='xf')return;const sl=d.e.slot,ok=(sl==='DL'&&k==='sack')||(sl==='LB'&&k==='tfl')||(sl==='DB'&&(k==='pbu'||k==='dInt'));if(ok)cnt[d.e.key]=(cnt[d.e.key]||0)+1}));
 ['dl','lb','db'].forEach(l=>(R[l]||[]).forEach(e=>{if(abT(e)!=='xf')return;const a=abOf(e),z=G.zn[e.key]=G.zn[e.key]||{n:0,on:false};
  if(out==='td'){if(z.on)lines.push({dd:'X-FACTOR',at:'',txt:shortN(e.n)+"'S ZONE IS BROKEN ("+a.xf[0]+')',c:'#9fb7a0',k:2});z.on=false;z.n=0;return}
  if(!z.on&&cnt[e.key]){z.n+=cnt[e.key];if(z.n>=a.xf[4]){z.on=true;lines.push({dd:'X-FACTOR',at:'',txt:shortN(e.n)+' IS IN THE ZONE: '+a.xf[0]+' ('+a.xf[1]+')',c:'#ff9a3f',k:2})}}}));
 return lines}
function startOpp(yl,why){
 if(G.vs)return vsHandoff(yl,why);
 /* owner Dec 3: the half (or the game) ended during the punt, kick or touchdown: no free drive for them, straight to halftime / the final */
 if(!G.prac&&!G.ot){if(G.over)return toFinal();if(G.half){G.half=false;return halftime()}}
 if(why==='KICKOFF'&&!G.prac&&!G.ot&&!G.half&&!G.over){if(!G.koGo)return koStart();G.koGo=false}
 const mo=Math.round(CFG.ros.df||64),oo=G.oppO,ds=CFG.ros.dsub||{dl:mo,lb:mo,db:mo};
 const diff=(oo-mo)/100,field=(yl-25)/100;
 const AB=oppAb();let td=clamp(.2+field*.55+diff*.7-(ds.lb-mo)*.004-(AB.zdl?.05:0),.06,.7),fg=clamp(.2+field*.3,.05,.4),to=clamp(.1-diff*.2+((ds.db+ds.dl)/2-mo)*.003+(AB.zlb?.05:0)+(AB.zdb?.06:0),.04,.3);
 {const lead=G.score[0]-G.score[1];if(lead>3&&(G.ot||(G.q>=4&&G.clock<60)))fg=0}/* owner Dec 2: a team that needs a touchdown never settles for a field goal in overtime (or the last minute) */
 const r=Math.random();let out='punt';if(r<td)out='td';else if(r<td+fg)out='fg';else if(r<td+fg+to)out='turnover';
 /* play by play (owner, Nov 24): simulate the drive down by down so the key plays can be shown (big gains, sacks, TFLs, 3rd downs, the finish) */
 const pb=rnd(11,17);let D=oppSim(yl,out);
 /* owner Nov 29: with little time left in the 2nd or 4th quarter they only get the plays that fit (at least one snap), so no full drive on the last second */
 if((G.q===2||G.q===4)&&!G.ot&&D.all.length*pb>G.clock){const k=Math.max(1,Math.floor(G.clock/pb));if(k<D.all.length||out==='td'){const al=D.all.slice(0,k);al.push({dd:'',at:'',txt:'TIME RUNS OUT',c:'#fff',k:2});D={n:k,yds:Math.max(0,D.yds),key:al,all:al};out='clock'}}
 D.all.forEach(p=>(p.cr||[]).forEach(([d,k])=>psAdd(d.n,d.p,k)));{const zl=oppZones(D,out);if(zl.length)D.key=D.key.slice(0,-1).concat(zl,D.key.slice(-1))}let plays=D.n,burnT=Math.round(plays*pb);
 if((G.q===4||G.q===2)&&G.score[1]<G.score[0]&&G.clock<70&&G.to[1]>0&&out!=='td'){const u=Math.min(G.to[1],3);G.to[1]-=u;burnT=Math.max(8,burnT-u*7)}
 if(G.q===4&&burnT>=G.clock&&out!=='td'){out='clock';const L=D.key[D.key.length-1];L.txt='THEY RUN OUT THE CLOCK';L.c='#fff'}
 const nm=G.opp.n;
 G.opp2={yl,why,out,plays,burnT,t:0,lines:D.key,sum:plays+' PLAYS, '+D.yds+' YARDS'};
 G.opp2.res=out==='td'?nm+' TOUCHDOWN!':out==='fg'?nm+' FIELD GOAL':out==='turnover'?'DEFENSE FORCES A TURNOVER':out==='clock'?'TIME RUNS OUT':nm+' PUNTS';
 G.opp2.col=out==='td'?'#ff6a6a':out==='fg'?'#ffb84a':out==='clock'?'#fff':'#7dff7d';
 G.phase='opp';G.camOpp=0}
function oppApply(){const o=G.opp2;let startYl=25,ret=null;
 /* after their score you return the kickoff, after their punt you return the punt; a turnover just gives you the ball */
 if(o.out==='td'){G.score[1]+=7;G.next2=()=>{G.los=EZ+25*YD};ret={k:'kick',yl:Math.round(rnd(0,9))}}
 else if(o.out==='fg'){G.score[1]+=3;G.next2=()=>{G.los=EZ+25*YD};ret={k:'kick',yl:Math.round(rnd(0,9))}}
 else if(o.out==='turnover'){const y=Math.round(rnd(30,55));G.next2=()=>{G.los=EZ+y*YD}}
 else{const y=Math.round(rnd(18,38));G.next2=()=>{G.los=EZ+y*YD};if(o.out==='punt')ret={k:'punt',yl:Math.round(rnd(6,36))}}
 if(G.ot){G.otN++;/* owner Dec 3: a tie stands after 3 overtime periods, but a PLAYOFF game keeps going (sudden death) until someone wins (coin flip only as a 30-period safety net) */if(G.playoff&&G.score[0]===G.score[1]&&G.otN>=30){if(Math.random()<.5)G.score[0]+=3;else G.score[1]+=3}if(G.score[0]!==G.score[1]||(!G.playoff&&G.otN>=3)){G.over=true;return toFinal()}G.los=EZ+25*YD;G.spotY=CY;setFD();return toSelect()}
 burn(o.burnT);G.spotY=CY;G.next2();
 if(G.over)return toFinal();
 if(G.half){G.half=false;G.next2=null;return halftime()}
 if(ret&&ret.k==='kick'&&oppOnside())return oppOnsideKick();
 if(ret)return startReturn(ret);
 setFD();toSelect()}
/* owner Dec 2: THEY onside kick only when it is believable: 4th quarter, you lead by 1-16 after their score, and the less time left the likelier (never the opening kick or when they are ahead) */
function oppOnside(){if(G.prac||G.vs||G.ot||G.q<4)return false;const d=G.score[0]-G.score[1];if(d<=0||d>16)return false;const fr=G.clock/Math.max(1,CFG.ql),p=(fr<=.1?.55:fr<=.25?.38:fr<=.5?.18:fr<=.8?.07:.02)*(d>8?.7:1);return Math.random()<p}
function oppOnsideKick(){const mo=CFG.ros.df||64,rec=Math.random()<clamp(.14+((G.oppO||mo)-mo)/100*.2,.06,.3);G.phase='banner';G.banner='ONSIDE KICK!';G.sub=rec?TEAMS[1].n+' RECOVER IT':'YOU RECOVER AT MIDFIELD';
 G.next=()=>{if(rec)startOpp(52,'ONSIDE KICK');else{G.los=EZ+52*YD;G.spotY=CY;setFD();toSelect()}}}

/* ---------- final ---------- */
function startOT(){G.ot=1;G.otN=0;G.q=5;G.clock=0;G.over=false;G.phase='banner';G.banner='OVERTIME';G.sub='EACH TEAM GETS THE BALL AT THEIR 25';sfx.whistle();G.next=()=>{G.los=EZ+25*YD;setFD();toSelect()}}
function toFinal(){dbSave();if(G.vs&&!G.vs.fin){G.vs.fin=1;vTx({k:'end',sc:G.score.slice(),q:G.q,clock:0})}if(G.score[0]===G.score[1]&&!G.ot&&!G.vs)return startOT();G.phase='final';if(G.ssn&&!G.saved){G.saved=1;ssAfter({o:G.opp.n,me:G.score[0],op:G.score[1],ps:G.ps||{},ch:ssChal(SS.res.length).f(G)?1:0});G.rew=SS.press}G.fin=0;const win=G.score[0]>G.score[1],tie=G.score[0]===G.score[1];G.win=win;G.tie=tie;if(win)sfx.td();else sfx.whistle();
 try{window.VBADS&&VBADS.end()}catch(_){}
 try{parent.postMessage({vb:'result',vs:!!G.vs,win,tie,me:G.score[0],opp:G.score[1],oppN:G.opp.n,st:G.st},'*')}catch(_){}}

/* ---------- input ---------- */
const ptr={down:false,x:0,y:0,sx:0,sy:0,t0:0,id:null,moved:0};
let lay={s:1,rot:false};
function layout(){const vw=innerWidth,vh=innerHeight;lay.rot=vh>vw*1.05;const aw=lay.rot?vh:vw,ah=lay.rot?vw:vh;let s=Math.min(aw/W,ah/H);if(s>2)s=Math.floor(s*2)/2;lay.s=s;cv.style.width=Math.round(W*s)+'px';cv.style.height=Math.round(H*s)+'px';cv.style.transform='translate(-50%,-50%)'+(lay.rot?' rotate(90deg)':'')}
/* owner Dec 23: every screen is landscape. The iPhone app is locked upright, so the menus and the intro are turned sideways like the game is */
const fitStage=(el,w,h)=>{const vw=innerWidth,vh=innerHeight,rot=vh>vw*1.05;el.style.transform=`translate(-50%,-50%) ${rot?'rotate(90deg) ':''}scale(${Math.min((rot?vh:vw)/w,(rot?vw:vh)/h)})`};
function toC(e){const dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2,s=lay.s;const u=lay.rot?dy/s:dx/s,v=lay.rot?-dx/s:dy/s;return{x:W/2+u,y:H/2+v}}
function hitBtn(p){for(let i=btns.length-1;i>=0;i--){const b=btns[i];if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)return b}return null}
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointerdown',e=>{e.preventDefault();try{window.focus()}catch(_){}if(e.pointerType==='touch'&&ptr.down&&e.pointerId!==ptr.id&&G&&G.phase==='play'&&G.pl&&!G.pl.thrown&&!G.pl.carrier&&G.pl.pl.k==='pass'){if(ptr.bullet){ptr.bullet=false;ptr.lob=true}else{ptr.bullet=true;ptr.lob=false}sfx.tap();return}
if(e.button===2||(e.pointerType==='touch'&&ptr.down&&e.pointerId!==ptr.id)){ptr.multi=true;const S0=G&&G.phase==='play'&&G.pl;if(S0&&S0.carrier&&!S0.done&&!S0.jb)deadLeg(S0.carrier);return}const p=toC(e);ptr.down=true;ptr.bullet=false;ptr.lob=false;ptr.pt=e.pointerType;ptr.id=e.pointerId;ptr.x=ptr.sx=p.x;ptr.y=ptr.sy=p.y;ptr.t0=performance.now();ptr.moved=0;ptr.scr=false;ptr.hitb=hitBtn(p);ptr.still=performance.now();ptr.lx=p.x;ptr.ly=p.y;ptr.pdn=true;ptr.tr=[{t:ptr.t0,x:p.x,y:p.y}];try{cv.setPointerCapture&&0}catch(_){}},{passive:false});
addEventListener('pointermove',e=>{if(!ptr.down||e.pointerId!==ptr.id)return;const p=toC(e);ptr.x=p.x;ptr.y=p.y;ptr.moved=Math.max(ptr.moved,Math.hypot(p.x-ptr.sx,p.y-ptr.sy));{const t=performance.now();ptr.tr=(ptr.tr||[]).filter(q=>t-q.t<110);ptr.tr.push({t,x:p.x,y:p.y})}if(G&&G.phase==='presnap'&&G.pl&&G.pl.pl.k==='pass'&&!ptr.hitb&&ptr.moved>10)snap();
 /* owner Dec 2: aiming backwards no longer sends the QB running; he scrambles only when you let go of a backward pull (the ball is thrown backwards) */
 if(Math.hypot(p.x-ptr.lx,p.y-ptr.ly)>2){ptr.still=performance.now();ptr.lx=p.x;ptr.ly=p.y}},{passive:false});
const up=e=>{if(!ptr.down)return;if(e.button===2||e.pointerId!==ptr.id)return;if(ptr.multi){ptr.multi=false;ptr.down=false;return}if(!G&&(SCR==='lineup'||SCR==='lcmp')){lineUp(e);return}const p=toC(e);ptr.x=p.x;ptr.y=p.y;ptr.aim=aimInfo();ptr.down=false;const dt=performance.now()-ptr.t0,dx=p.x-ptr.sx,dy=p.y-ptr.sy,l=Math.hypot(dx,dy);
 const b=ptr.hitb,b2=hitBtn(p);ptr.hitb=null;if(b&&b2&&b.x===b2.x&&b.y===b2.y&&b.w===b2.w&&b.h===b2.h&&l<14){sfx.tap();b2.fn();return}
 if(ptr.scr){ptr.scr=false;return}/* the drag that started a scramble is not a juke or dive */
 const q=(ptr.tr||[]).find(q=>performance.now()-q.t<110);gesture(p,dx,dy,l,dt,q&&{x:p.x-q.x,y:p.y-q.y})};
addEventListener('pointerup',up);addEventListener('pointercancel',up);
/* owner Nov 29 (v845): a lost pointerup (finger lifted off the page, a system swipe, tab switch) left ptr.down stuck, so every later touch counted as a second finger: no throw, no move. When no finger is left on the screen, free it. */
const ptrFree=()=>{if(ptr.down||ptr.multi){ptr.down=false;ptr.multi=false;ptr.aim=null}};
for(const ev of['touchend','touchcancel'])addEventListener(ev,e=>{if(e.touches&&e.touches.length===0)setTimeout(()=>{ptrFree()},80)},{passive:true});
addEventListener('blur',ptrFree);document.addEventListener('visibilitychange',()=>{if(document.hidden)ptrFree()});
addEventListener('pointerdown',()=>{if(G&&!paused&&G.phase==='play'&&G.pl&&G.pl.jb&&!G.pl.jb.res)jbTap()});
function gesture(p,dx,dy,l,dt,fl){
 if(paused){paused=false;return}
 const ph=G&&G.phase;
 if(ph==='presnap'){const R=P&&P.rb;
  /* owner Nov 29 (v816): a called run play with motion: double tap anywhere, the motion starts and the play runs by itself */
  {const cp=G.curPlay;if(cp&&cp.k==='run'&&cp.mo&&l<14){const now=performance.now();if(G.tapT&&now-G.tapT<380){G.tapT=0;snap();return}G.tapT=now;return}}
  /* owner Nov 26: tap a player (not the RB, his tap is the handoff) to show or hide his name tag */
  if(P&&l<14){const hit=[P.qb,(CFG.ros||{}).twoBack?null:P.te,P.wr0,P.wr1,P.wr2].filter(Boolean).map(q=>({q,d:Math.hypot(p.x+camX-q.x,p.y-FT-q.y+5)})).filter(o=>o.d<14).sort((a,b)=>a.d-b.d)[0];if(hit&&!(R&&Math.hypot(p.x+camX-R.x,p.y-FT-R.y)<hit.d)){const q=hit.q;G.tags=G.tags||{};const cur=G.tags[q.name]!=null?G.tags[q.name]:true;G.tags[q.name]=!cur;return}}
  const R2=(CFG.ros||{}).twoBack&&P&&P.te&&P.te.x<=G.los-4?P.te:null,d1=R?Math.hypot(p.x+camX-R.x,p.y-FT-R.y):1e9,d2=R2?Math.hypot(p.x+camX-R2.x,p.y-FT-R2.y):1e9;
  if(R&&l<14&&Math.min(d1,d2)<22){const cp=G.curPlay;if(cp&&cp.fm==='EMPTY'||R.x>G.los-4)return;if(cp&&cp.k==='run'){snap();return}const run=(d2<d1?(G.runPick2||pickRun(cp&&cp.fm,'te')):(G.runPick||pickRun(cp&&cp.fm)));setupPlay(run);G.curPlay=run;snap()}return}
 if(ph==='play'){const S=G.pl;
  if(S.done)return;
  if(S.jb&&!S.jb.res)return;
  if(S.carrier){const C=S.carrier;if(l>20&&dt<320){flick(C,dx,dy)}else if(dt>=320&&fl&&Math.hypot(fl.x,fl.y)>24){flick(C,fl.x,fl.y)}else if(l<12&&dt<300){/* owner Nov 27: double tap = signature move (a single tap still dives, a beat later) */if(C.tapT>0){C.tapT=0;special(C)}else C.tapT=.28}else if(l<12&&dt>=320&&dt<2000){/* owner Nov 27: press and hold, release = TRUCK for anyone (TEs double tap) */truckAny(C)}return}
  if(!S.thrown&&S.pl.k==='pass'){const a=ptr.aim;ptr.aim=null;if(a){if(a.x<P.qb.x-3)scramble();else throwAt(a.x,a.y,a.lob,a.bul)}}
  return}
 if(ph==='result'&&RP.on){rpEnd();advance();return}
 if(ph==='result'&&G.rt>.5&&!rpPending()){advance();return}
 if(ph==='banner'||ph==='final'&&G.fin>.8){}
}
/* pull back like a slingshot: the ball goes the other way, and the harder you pull the farther it goes */
const MAXTHROW=420,PULLK=3.1;
function aimInfo(){const Q=P&&P.qb;if(!Q||!ptr.down)return null;const vx=ptr.sx-ptr.x,vy=ptr.sy-ptr.y,l=Math.hypot(vx,vy);if(l<8)return null;const dist=Math.min(MAXTHROW,l*PULLK);return{x:Q.x+vx/l*dist,y:Q.y+vy/l*dist,lob:!!ptr.lob,bul:!!ptr.bullet,l,dist,ux:vx/l,uy:vy/l}}
function advance(){const n=G.next;G.next=null;G.msg=null;if(n)n()}
function snap(){if(G.phase!=='presnap')return;G.phase='play';G.cheerP=0;if(G.pl&&!G.prac)dbSnap(G.pl.pl.k);if(G.pl){const S=G.pl;S.snapT=.04;if(S.mo){S.snapT=S.mo.T;P.def.forEach(d=>{d.fr+=S.mo.T});fx.push({t:'MOTION',x:S.mo.r.x,y:S.mo.r.y-22,l:.6,c:'#c9b8ff'})}}G.hintN++;sfx.whistle();ptr.hitb=null}
function onKey(e){if(e.repeat){if(e.preventDefault)e.preventDefault();return}/* one press, one move (owner Dec 18) */if((e.key==='b'||e.key==='B')&&ptr.down){if(ptr.bullet){ptr.bullet=false;ptr.lob=true}else{ptr.bullet=true;ptr.lob=false}}if((e.key==='l'||e.key==='L')&&ptr.down){ptr.lob=!ptr.lob;ptr.bullet=false}if(G&&G.phase==='play'&&G.pl&&G.pl.jb&&!G.pl.jb.res&&!paused&&(e.key===' '||e.key==='Enter')){e.preventDefault();jbTap();return}if(G&&G.phase==='meter'&&(e.key===' '||e.key==='Enter')){e.preventDefault();fgTap();return}if(G&&G.phase==='kmeter'&&(e.key===' '||e.key==='Enter')){e.preventDefault();koTap();return}if(G&&G.phase==='presnap'&&(e.key===' '||e.key==='Enter'))snap();
 /* computer: up / down arrows (or W / S) juke sideways, left arrow (or A) hops back, right arrow (or D) or space dives forward. Phone: swipe up/down to juke, swipe forward (or tap) to dive */
 if(G&&G.phase==='play'&&G.pl&&G.pl.carrier&&!G.pl.done&&!paused){const k=e.key,C=G.pl.carrier;
  if(k==='ArrowUp'||k==='w'||k==='W'){e.preventDefault();juke(C,0,-10)}
  else if(k==='ArrowDown'||k==='s'||k==='S'){e.preventDefault();juke(C,0,10)}
  else if(k==='ArrowLeft'||k==='a'||k==='A'){e.preventDefault();cutback(C)}
  else if(k==='f'||k==='F'){e.preventDefault();stiffArm(C,0)}else if(k==='q'||k==='Q'){e.preventDefault();deadLeg(C)}else if(k==='p'||k==='P'){e.preventDefault();pitch(C,0)}
  else if(k==='ArrowRight'||k==='d'||k==='D'){e.preventDefault();dive(C)}
  else if(k===' '){e.preventDefault();dive(C)}
  else if(k==='e'||k==='E'||k==='Shift'){e.preventDefault();special(C)}else if(k==='t'||k==='T'){e.preventDefault();truckAny(C)}}}
addEventListener('keydown',onKey);
addEventListener('message',ev=>{const d=ev.data;if(d&&d.vb==='key'&&typeof d.k==='string')onKey({key:d.k,preventDefault(){}})});

/* ---------- screens ---------- */
function btn(x,y,w,h,label,fn,o){o=o||{};btns.push({x,y,w,h,fn});const c=o.c||'#f2c230';rect(x-1,y-1,w+2,h+2,'#000');rect(x,y,w,h,c);rect(x,y,w,2,sh(c,.45));rect(x,y+2,w,Math.max(1,h>18?Math.floor(h/3):0),sh(c,.12));rect(x,y+h-3,w,3,sh(c,-.32));rect(x-1,y-1,1,1,'rgba(0,0,0,0)');if(h>=14){rect(x-1,y-1,2,2,'#000');rect(x+w-1,y-1,2,2,'#000');rect(x-1,y+h-1,2,2,'#000');rect(x+w-1,y+h-1,2,2,'#000')}txt(label,x+w/2,y+h/2-3.5,o.tc||'#14110a',o.sc||1,'c',true)}
function panel(x,y,w,h,c){rect(x-2,y-2,w+4,h+4,'#000');rect(x-1,y-1,w+2,h+2,'#4b5d4d');rect(x,y,w,h,c||'rgba(6,12,20,.9)');rect(x,y,w,1,'rgba(255,255,255,.18)');rect(x-2,y-2,2,2,'rgba(0,0,0,0)');}
function draw(){
 btns=[];
 if(!G&&PBT){PBT=null;if(PD)SCR='pdraw'}
 if(!G){SCR==='kit'?drawKit():SCR==='intro'?drawIntro():SCR==='qm'?drawQm():SCR==='sbox'&&SBOX?drawSBox():SCR==='offs'&&SS&&SS.wd&&SS.wd.nx?drawOff():SCR==='season'&&SS?(SS.press?drawPress():drawSeason()):SCR==='fac'?drawFac():SCR==='team'?drawTeam():SCR==='lineup'?drawLineup():SCR==='lcmp'?drawLcmp():SCR==='drill'?drawDrill():SCR==='pick'?drawPick():SCR==='home'?drawHome():SCR==='settings'?drawSettings():SCR==='pbook'?drawPBook():SCR==='pdraw'?drawPDraw():SCR==='v1'?drawV1():SCR==='v1host'?drawV1Host():SCR==='v1room'?homeShow():SCR==='v1join'?drawV1Join():drawTitle();return}
 const ph=G.phase;
 if(RP.on)rpApply();
 camX+=(clamp(camT,0,FL-W)-camX)*.14;camX=clamp(camX,0,FL-W);
 const shk=G.shk>0?Math.min(3,Math.round(G.shk*12)):0;if(shk){g.save();g.translate(Math.round(rnd(-shk,shk)),Math.round(rnd(-shk,shk)))}
 drawField();
 if(ph!=='title')drawWorld();
 if(shk)g.restore();
 drawHUD();if(ph==='play')drawJB();
 if(ph==='fourth')drawFourth();
 else if(ph==='select')drawSelect();
 else if(ph==='presnap')drawPresnap();
 else if(ph==='play')drawPlayUI();
 else if(ph==='result'){if(RP.on)rpDraw();else drawResult()}
 else if(ph==='xp')drawXP();
 else if(ph==='opp')drawOpp();
 else if(ph==='kick')drawKick();
 else if(ph==='meter')drawMeter();
 else if(ph==='kmenu'||ph==='kmeter')drawKO();
 else if(ph==='banner')drawBanner();
 else if(ph==='final')drawFinal();
 else if(ph==='wait')drawWait();
 drawZones();
 if(G.vs&&G.vs.gone)drawGone();
 if(paused)ABI?drawAbi():SETOPEN?drawSettings():drawPause()}
/* goalposts (owner, Nov 25): on the end line at the back of each end zone. 3/4 view: height goes up the screen and a little toward the
   back of the end zone, so you see the padded base, the gooseneck, the crossbar across the width and the two uprights */
const GPX=FL-36,GPW=16;
function goalpost(gx,dir){const x=Math.round(gx-camX);if(x<-50||x>W+50)return;dir=dir||1;const gy=FT+CY,hx=.32*dir,hy=-1,bar=14,up=38,yc='#ffd84a',yd='#c9a21e';
 const L=(a,b,c,d,col,w)=>{g.lineCap='round';g.strokeStyle='#000';g.lineWidth=w+2;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();g.lineCap='butt'};
 /* shadow on the turf */
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=3;g.beginPath();g.moveTo(x+dir*4,gy);g.lineTo(x+dir*(4+bar*.8),gy+3);g.moveTo(x+dir*(4+bar*.8),gy+3-GPW);g.lineTo(x+dir*(4+bar*.8),gy+3+GPW);g.moveTo(x+dir*(4+bar*.8),gy+3-GPW);g.lineTo(x+dir*(4+bar*.8+up*.8),gy+3-GPW+4);g.moveTo(x+dir*(4+bar*.8),gy+3+GPW);g.lineTo(x+dir*(4+bar*.8+up*.8),gy+3+GPW+4);g.stroke();
 /* base pad, gooseneck to the crossbar, crossbar, uprights */
 const px=x+dir*6,bx=x+hx*bar,by=gy+hy*bar;
 rect(px-3,gy-6,6,8,'#000');rect(px-2,gy-5,4,6,'#2b3550');
 L(px,gy-4,px+hx*(bar*.6),gy-4+hy*(bar*.6),yc,4);L(px+hx*(bar*.6),gy-4+hy*(bar*.6),bx,by,yc,4);
 L(bx,by-GPW,bx,by+GPW,yc,4);rect(Math.round(bx)-1,Math.round(by-GPW),1,GPW*2,'#fff3b0');
 [-GPW,GPW].forEach(o=>{L(bx,by+o,bx+hx*up,by+o+hy*up,yc,3);rect(Math.round(bx+hx*up)-1,Math.round(by+o+hy*up)-2,3,3,'#ff5a3c')})}
function drawWorld(){
 goalpost(GPX,1);goalpost(FL-GPX,-1);
 /* LOS and first down lines */
 const sv=spV(),lx=(sv?sv.los:G.los)-camX,fx2=(sv?sv.fd:G.fd)-camX;
 if((sv?sv.fd:G.fd)<GOAL){rect(fx2-1,FT,2,FH,'#ffe600')}   /* owner Nov 26: inside the 10 it is goal to go: no line into the end zone */
 rect(lx-1,FT,2,FH,'#2f6bff');
 /* owner Nov 26: when a line has scrolled off the screen (a kick return runs away from the spot) it stays on the edge as a tag until the play is over */
 const edgeTag=(x,c,lab,by)=>{const left=x<0,w=tw3(lab)+4,bx=left?1:W-w-2;rect(bx-1,by-1,w+2,8,'#000');rect(bx,by,w,6,c);txt3(lab,bx+2,by+1,'#000')};
 if(lx<-2||lx>W+2)edgeTag(lx,'#2f6bff','LOS',FT+26);
 if((sv?sv.fd:G.fd)<GOAL&&(fx2<-2||fx2>W+2))edgeTag(fx2,'#ffe600','1ST',FT+36);
 if(sv)return drawSpec(sv);
 if(!P)return;
 if((G.phase==='presnap'||G.phase==='play')&&G.pl&&!G.pl.thrown&&!G.pl.carrier&&!G.pl.done)P.rc.forEach(r=>{if(r.real&&G.phase==='presnap')return;const x=Math.round(r.x-camX)+.5,y=Math.round(FT+r.y+2)+.5;g.lineWidth=2;g.strokeStyle='rgba(0,0,0,.5)';g.beginPath();g.ellipse(x,y+1,8,3.5,0,0,7);g.stroke();g.strokeStyle=r.rcol||'#fff';g.beginPath();g.ellipse(x,y,8,3.5,0,0,7);g.stroke()});
 const list=[...P.all];list.sort((a,b)=>a.y-b.y);
 const S=G.pl,C=S&&S.carrier;

 /* owner Nov 26: Retro Bowl style star on the ground under each of YOUR lineup players on the field (not walk-ons), before the snap: a crisp pixel star, dark outline, gold fill, light top */
 if(P&&(G.phase==='select'||G.phase==='presnap'||((G.phase==='play'||G.phase==='result')&&S&&S.pl&&S.pl.k!=='ret'))){/* owner Dec 3: the stars stay under the players the whole play */[P.qb,P.rb,P.te,P.wr0,P.wr1,P.wr2].forEach(p=>{if(!p||!p.real)return;const sx=Math.round(p.x-camX)-8,sy=Math.round(p.y+FT)-4;
  [[-1,0],[1,0],[0,-1],[0,1]].forEach(([a,b])=>pxi(GSTAR,sx+a,sy+b,1,'#3a2400'));pxi(GSTAR,sx,sy,1,'#ffc400');pxi(GSTAR_HI,sx,sy,1,'#fff09a')});
  /* owner Dec 2: stars under the defensive stars too (real lineup players or rated 85+), red so you can tell them from yours */
  if(P.def)P.def.forEach(p=>{if(!p||!(p.real||p.o>=85))return;const sx=Math.round(p.x-camX)-8,sy=Math.round(p.y+FT)-4;[[-1,0],[1,0],[0,-1],[0,1]].forEach(([a,b])=>pxi(GSTAR,sx+a,sy+b,1,'#3a0a06'));pxi(GSTAR,sx,sy,1,'#ff5a46');pxi(GSTAR_HI,sx,sy,1,'#ffc0b4')})}
 /* owner Nov 27: read cue. A faint ring under defenders the moves can beat: orange = running straight at you (juke / dead leg), blue = beside you (stiff arm) */
 if(G.phase==='play'&&S&&C&&C.ball&&!S.done&&!S.ko&&P&&P.def)P.def.forEach(d=>{if(!alive(d))return;const t=thr(d,C),dx=(d.x-C.x)*(C.f||1);let col=null;if(t.dd<36&&t.sp>40&&t.cl>.75)col='255,150,40';else if(t.dd<22&&dx>-10&&dx<9&&Math.abs(d.y-C.y)>=4)col='120,200,255';if(!col)return;const x=Math.round(d.x-camX)+.5,y=Math.round(FT+d.y+2)+.5;g.lineWidth=1.5;g.strokeStyle='rgba('+col+',.55)';g.beginPath();g.ellipse(x,y,8,3.5,0,0,7);g.stroke()});
 dbDrawUnder(S);
 list.forEach(p=>{const _t=dbTell(p);if(_t){p.x+=_t.x;p.y+=_t.y}drawPlayer(p,{ring:G.phase==='play'&&S&&!S.done&&((C&&p===C)||(!C&&!S.thrown&&p===P.qb))});if(_t){p.x-=_t.x;p.y-=_t.y}});drawPT();dbDrawSign();
 /* labels */
 if(P&&P.def&&((G.phase==='play'&&S&&S.pl&&S.pl.k!=='ret'&&!S.done&&S.t<S.snapT+.25)))nameTags();
 /* the ball */
 if(S&&S.ball&&!S.ball.done){const b=S.ball,x=Math.round(b.x-camX),y=Math.round(FT+b.y);rect(x-4,y-1,8,3,'rgba(0,0,0,.35)');let bx=x,yy=y-Math.round(b.z);{const Q=P&&P.qb;if(Q&&b.t<.14){const k=b.t/.14,qx=Math.round(Q.x-camX)+(k<.5?-3:5),qy=Math.round(FT+Q.y)-(k<.5?27:20);bx=Math.round(qx+(x-qx)*k);yy=Math.round(qy+(yy-qy)*k)}}fball(bx,yy,Math.atan2(b.ty-b.fy,b.tx-b.fx)*.6)}
 else if(S&&S.ball&&S.ball.drop){const b=S.ball,x=Math.round(b.x-camX),y=Math.round(FT+b.y);fball(x,y-1,.3)}
 else if(S&&S.tos){const o=S.tos,x=Math.round(o.x-camX),y=Math.round(FT+o.y);rect(x-3,y-1,6,2,'rgba(0,0,0,.35)');fball(x,y-Math.round(o.z),o.t*14)}
 else if(S&&!S.carrier&&!S.thrown&&P){const Q=P.qb,sn=S.t>=S.snapT||S.sg,x=Math.round((sn?Q.x:G.los-3)-camX),y=Math.round(FT+(sn?Q.y:CY));if(sn&&!(Q.thrT>0))fball(x+(Q.f<0?-6:6),y-14,Q.f<0?.8:-.8,1);else if(!sn)fball(x,y-3,0)}/* owner Dec 2: the QB holds it at his chest, not at his feet */
 else if(!S&&G.phase!=='play'){}
 if(!S&&P===null){const x=Math.round(G.los-camX);fball(x,FT+CY-2,0)}
 /* slingshot aim: a dotted arc to where the ball will land, with the catch star there */
 if(ptr.bullet&&ptr.down&&G.phase==='play'&&S&&!S.thrown)txt('BULLET PASS - TAP AGAIN = LOB',W/2,24,'#ffb84a',1,'c',true);
 else if(ptr.lob&&ptr.down&&G.phase==='play'&&S&&!S.thrown)txt('LOB PASS - TAP AGAIN = BULLET',W/2,24,'#8fd3ff',1,'c',true);
 else if(ptr.pt==='touch'&&ptr.down&&ptr.moved>10&&G.phase==='play'&&S&&!S.thrown&&!S.carrier&&S.pl.k==='pass')txt('TAP 2ND FINGER = BULLET',W/2,24,'#ffe9b0',1,'c',true);
 if(G.phase==='play'&&S&&!S.thrown&&!S.carrier&&!S.done&&S.pl.k==='pass'){const a=aimInfo();if(a&&a.x>=P.qb.x-3){const Q=P.qb,qx=Q.x-camX,qy=FT+Q.y-12,tx=a.x-camX,ty=FT+clamp(a.y,2,FH-2),hh=a.lob?40:a.bul?2:14;
   g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(Math.round(ptr.sx)+.5,Math.round(ptr.sy)+.5);g.lineTo(Math.round(ptr.x)+.5,Math.round(ptr.y)+.5);g.stroke();rect(ptr.sx-2,ptr.sy-2,4,4,'#fff');
   {const m=Math.max(8,Math.round(a.dist/12));for(let k=1;k<m;k++){const u=k/m;rect(Math.round(qx+(tx-qx)*u),Math.round(qy+12+(ty-qy-12)*u),2,1,'rgba(0,0,0,.45)')}}
   const n=Math.max(6,Math.round(a.dist/19));for(let k=1;k<n;k++){const u=k/n,dx=qx+(tx-qx)*u,dy=qy+(ty-qy)*u-Math.sin(u*Math.PI)*hh;g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.arc(Math.round(dx)+.5,Math.round(dy)+.5,2.4,0,7);g.fill();g.stroke()}
  }}

 /* floating text */
 fx.forEach(f=>{const a=Math.min(1,f.l*3);txt(f.t,f.x-camX,FT+f.y-(0.7-f.l)*18,f.c,1,'c')})}
/* owner Nov 27: who is in the zone (bottom right) and the IN THE ZONE / ZONE BROKEN banner, drawn over everything else */
function drawZones(){
 const sbOn=G.sbOn;G.sbOn=false;
 /* X-Factors in the zone right now */
 if(G.zn&&!['final','opp','banner','wait'].includes(G.phase)){const on=[];const R=CFG.ros||{};[R.qb,R.rb,R.te,R.k,...(R.wr||[]),...(R.dl||[]),...(R.lb||[]),...(R.db||[])].forEach(e=>{if(e&&abT(e)==='xf'&&G.zn[e.key]&&G.zn[e.key].on)on.push(e)});const tap=G.phase!=='play',off=sbOn?13:0;
  on.slice(0,3).forEach((e,i)=>{const t=lastNm(e.n)+' '+ABIL[abSlot(e.slot)].xf[0]+(tap?' ?':''),w=tw(t,1)+16,x=W-w-4,y=H-13-off-i*12;rect(x,y,w,11,'rgba(0,0,0,.7)');abBadge(x+1,y+1,'xf',true);txt(t,x+13,y+2,'#ffb02f',1,'l',true);
   if(tap)btns.push({x:x-2,y:y-2,w:w+4,h:14,fn:()=>abOpen([e],0,true)})})}
 if(G.zb&&G.zb.l>0){const Z=G.zb,a=Math.min(1,Z.l*2),w=Math.max(tw(Z.t,1),tw(Z.s,1))+24;g.globalAlpha=a;rect(W/2-w/2,40,w,30,'#000');rect(W/2-w/2+1,41,w-2,28,Z.c==='#ff7a2f'?'#3a1400':'#1a2230');rect(W/2-w/2+1,41,w-2,1,Z.c);
  txt(Z.t,W/2,46,Z.c,1,'c',true);txt(Z.s,W/2,58,'#fff',1,'c',true);g.globalAlpha=1;
  if(G.phase!=='play'&&Z.k){const e=abList().find(x=>x.key===Z.k);if(e)btns.push({x:W/2-w/2,y:40,w,h:30,fn:()=>abOpen([e],0,true)})}}}
function drawHUD(){
 rect(0,0,W,14,'#000');
 const sc=G.score;
 lgo(TEAMS[0].lg,21,1,12);lgo(TEAMS[1].lg,85,1,12);txt(TEAMS[0].n.slice(0,3)+' '+sc[0],36,4,'#fff',1);txt(TEAMS[1].n.slice(0,3)+' '+sc[1],100,4,'#fff',1);
 rect(36,12,tw(TEAMS[0].n.slice(0,3)+' '+sc[0],1),1,'#fff');
 const q=G.q===5?'OVERTIME':['','1ST','2ND','3RD','4TH'][G.q]+' QTR',m=Math.floor(G.clock/60),s=Math.floor(G.clock%60);
 txt(G.prac?'PRACTICE':G.q===5?q:q+' '+m+':'+('0'+s).slice(-2),W/2-20,4,'#fff',1,'c');
 if(G.phase==='presnap'&&G.pcl>0&&!G.prac&&!G.vs){const pc=Math.ceil(G.pcl);txt('PLAY CLOCK '+pc,W/2-20,14,pc<=5?'#ff5a5a':'#ffd23f',1,'c')}
 if(!G.prac){rect(34,14,32,6,'#000');rect(98,14,32,6,'#000')}
 if(!G.prac)for(let i=0;i<3;i++){rect(36+i*8,15,6,3,i<G.to[0]?'#ffd23f':'#3a3f4a');rect(100+i*8,15,6,3,i<G.to[1]?'#ffd23f':'#3a3f4a')}
 btn(W/2+44,2,12,10,'',()=>{paused=true},{c:'#000'});rect(W/2+47,3,2,8,'#fff');rect(W/2+51,3,2,8,'#fff');
 const dn=G.fd>=GOAL?(ordn(G.down)+' & GOAL'):(ordn(G.down)+' & '+Math.max(1,Math.round((G.fd-G.los)/YD)));
 if(G.phase!=='opp'&&G.phase!=='final')txt(dn,W-8,4,'#fff',1,'r');
 const C=(G.phase==='play'&&G.pl&&G.pl.carrier)||null,who=C||(P&&P.qb&&(G.phase==='play'||G.phase==='presnap')?P.qb:null);
 if(who&&(G.phase==='play'||G.phase==='presnap')){const lab=who.name+' ['+(who.role==='qb'?'QB':who.role==='rb'?'RB':who.role==='te'?'TE':'WR')+'] '+who.o;txt(lab,36,H-12,'#fff',1);if(who.ab){const bx=36+tw(lab,1)+4;abBadge(bx,H-13,who.ab.t,zoneOn(who));if(G.phase==='presnap'){const e=abList().find(x=>x.key===zk(who));if(e)btns.push({x:bx-3,y:H-16,w:15,h:15,fn:()=>abOpen([e],0,true)})}}}
}

/* ---------- home: pick how to play (owner, Nov 24: nicer home, QUICK renamed QUICK PLAY) ---------- */
const PXH={school:['.....#.....','.....##....','.....#.....','....###....','...#####...','.#########.','###########','#.#.#.#.#.#','#.#.#.#.#.#','#.#.#.#.#.#','###########'],
 vs:['#...#..####','#...#.#....','.#.#...###.','.#.#......#','..#...####.'],
 cards:['....#######','....#.....#','#######...#','#.....#...#','#..#..#...#','#.###.#...#','#..#..#...#','#.....#####','#.....#....','#######....']};
/* home tile: chunky 3D block, stripes, big pixel icon, two-line label */
function homeTile(x,y,w,h,c,fn,icon,label,sub,tag){btns.push({x,y,w,h,fn});
 const down=ptr.down&&ptr.hitb&&ptr.hitb.x===x&&ptr.hitb.y===y,d=down?2:0,ink=sh(c,-.72);
 rect(x-1,y-1,w+2,h+2,'#000');rect(x,y+h-4,w,4,sh(c,-.45));rect(x,y+d,w,h-4,c);
 for(let k=-h;k<w;k+=12)for(let r=2;r<h-31;r++){const xx=x+k+r;if(xx>x+1&&xx<x+w-2){rect(xx,y+d+r,3,1,'rgba(255,255,255,.09)')}}
 rect(x,y+d+h-30,w,26,sh(c,-.12));rect(x,y+d+h-31,w,1,'rgba(0,0,0,.25)');
 rect(x,y+d,w,2,sh(c,.5));rect(x,y+d+2,2,h-8,sh(c,.25));rect(x+w-2,y+d+2,2,h-8,sh(c,-.15));
 rect(x-1,y-1,2,2,'#000');rect(x+w-1,y-1,2,2,'#000');rect(x-1,y+h-1,2,2,'#000');rect(x+w-1,y+h-1,2,2,'#000');
 const S=3,iw=icon[0].length*S,ih=icon.length*S,ix=Math.round(x+w/2-iw/2),iy=Math.round(y+d+(h-30-ih-10)/2)+1;pxi(icon,ix+2,iy+2,S,'rgba(0,0,0,.28)');pxi(icon,ix,iy,S,ink);
 txt(label,x+w/2,y+d+h-27,ink,2,'c',true);
 if(tag){const tw2=tw(tag,1)+8;rect(x+w-tw2-4,y+d+5,tw2+2,11,'#000');rect(x+w-tw2-3,y+d+6,tw2,9,ink);txt(tag,x+w-tw2/2-3,y+d+7,c,1,'c',true)}
 if(sub)txt(sub,x+w/2,y+d+h-42,sh(c,-.5),1,'c',true)}
