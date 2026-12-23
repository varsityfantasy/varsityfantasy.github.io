/* ---------- play setup ---------- */
/* owner Nov 28: line tightened (17 px apart, was 24) so receivers have room; TE, slot and DL moved to match */
/* owner Dec 18: head coach specialties on offense are small speed / accuracy nudges (size = HC_BOOST by rarity); defence ones are in buildRoster, The Wall in rosOl */
function hcApply(S,pl){if(pl.k==='ret')return;let m;
 if(m=hcB('ground'))P.rb.spd*=1+m;
 if(m=hcB('air'))P.rc.forEach(r=>{if(r.key!=='rb')r.spd*=1+m});
 if(m=hcB('sling'))P.qb.q.acc=Math.min(1,P.qb.q.acc*(1+m));
 if(m=hcB('old'))P.rb.q.str=Math.min(1,P.rb.q.str*(1+m));
 if((m=hcB('twomin'))&&G.clock<=CFG.ql/6&&(G.q===2||G.q>=4))P.off.forEach(p=>{if(p.spd)p.spd*=1+m})}
function setupPlay(pl){
 G.tags={};G.slow=0;   /* owner Nov 26: tags you tapped on show for this play only; the next play goes back to the default (85+) */
 const los=G.los,R=CFG.ros,dO=G.oppO,S={pl,t:0,thrown:false,carrier:null,ball:null,done:false,qbRan:false,rush:false,blitz:false,hoT:pl.draw?.55:.3,handed:false,pressure:0,land:null,res:null,end:0,flo:0};
 S.dp=dbPlan(pl);S.blitz=pl.k==='pass'&&Math.random()<S.dp.bz;const fD=G.forceDef;G.forceDef=null;if(fD)S.blitz=fD.blitz;
 const olo=rosOl();
 P={ol:[],dl:[],lb:[],cb:[],s:[],rc:[],all:[]};
 for(let i=0;i<5;i++)P.ol.push(mkP('ol',0,los-7,CY-25.2+i*12.6,olo,'OL'))/* owner Dec 9: 10% closer (was 14); Dec 2: was 17; they drift out a little once the play starts */;
 S.sg=pl.tr==='give'||Math.random()<.5;/* v781: a drawn handoff always comes from the gun, so the mesh spot is where you drew it */P.qb=mkP('qb',0,los-(S.sg?46:15),CY,R.qb.o,R.qb.n);setQ(P.qb,R.qb);P.qb.spd=(44+24*P.qb.q.spd)*SPD;
 /* owner Nov 27: RB right beside the QB in the gun, a step behind him under center */P.rb=mkP('rb',0,S.sg?los-46:los-34,S.sg?CY+16:CY+18,R.rb.o,R.rb.n);P.te=mkP('te',0,los-4,CY+50,R.te.o,R.te.n);
 P.wr0=mkP('wr',0,los-3,14,R.wr[0].o,R.wr[0].n);P.wr1=mkP('wr',0,los-3,FH-14,R.wr[1].o,R.wr[1].n);P.wr2=mkP('wr',0,los-12,38,R.wr[2].o,R.wr[2].n);setQ(P.rb,R.rb);setQ(P.te,R.te);setQ(P.wr0,R.wr[0]);setQ(P.wr1,R.wr[1]);setQ(P.wr2,R.wr[2]);
 if(pl.fm&&typeof PBFM!=='undefined'&&PBFM[pl.fm])RK.forEach(k=>{const f=PBFM[pl.fm][k],r=P[k];if(f&&r){r.x=r.x0=los+f[0];r.y=r.y0=f[1]}});/* v785: drawn formation */
 P.rc=[P.wr0,P.wr1,P.wr2,P.te,P.rb];P.rc.forEach((r,i)=>r.rcol=RCOL[i]);if(pl.k==='run'){const bk=P[pl.bc||'rb'];if(bk)bk.rcol='#f4f1e6'}
 P.rc.forEach((r,i)=>{r.key=RK[i];r.spd=(r.key==='rb'?62+32*r.q.spd:r.key==='te'?58+30*r.q.spd:62+32*r.q.spd)*SPD;r.rt=(pl.r[r.key]||[]).map(q=>({x:r.x0+q[0]*.95,y:clamp(r.y0+q[1]*.95,8,FH-8)}));r.ext=!(pl.k==='run'&&r.key!==(pl.bc||'rb'))&&!(pl.hold&&pl.hold.includes(r.key))&&r.key!=='rb'||(r.key==='rb'&&pl.k==='pass'&&!(pl.hold&&pl.hold.includes('rb')));{const a=r.rt.length>=2?r.rt[r.rt.length-2]:{x:r.x0,y:r.y0},b=r.rt.length?r.rt[r.rt.length-1]:{x:r.x0+1,y:r.y0},n=Math.hypot(b.x-a.x,b.y-a.y)||1;r.dx=(b.x-a.x)/n;r.dy=(b.y-a.y)/n}});
 /* owner Nov 28 (playbook v778): pre-snap MOTION. The man in motion runs his motion path after you snap it (the snap comes when he gets there),
    his route starts where the motion ends. S.bc = who gets the ball on a run (jet sweep: the motion man). */
 S.bc=P[pl.bc]||P.rb;S.mo=null;
 /* block paths (v778): linemen and blockers run them, then block whoever threatens the ball; screen linemen wait first */
 if(pl.bp){OLK.forEach((k,i)=>{const q=pl.bp[k],o=P.ol[i];if(q&&q.length){o.bp=q.map(p=>({x:o.x0+p[0],y:clamp(o.y0+p[1],8,FH-8)}));o.bpi=0;o.bpD=pl.tr==='screen'?.9:0}});
  RK.forEach(k=>{const q=pl.bp[k],r=P[k];if(r&&pl.hold&&pl.hold.includes(k)){r.blkr=1;r.bp=q&&q.length?q.map(p=>({x:r.x0+p[0],y:clamp(r.y0+p[1],8,FH-8)})):null;r.bpi=0;r.bpD=0}})}
 if(pl.mo&&P[pl.mo.k]&&pl.mo.p&&pl.mo.p.length){const r=P[pl.mo.k];/* owner Dec 23: a man in motion never crosses the line of scrimmage */r.mo=pl.mo.p.map(q=>({x:Math.min(r.x0+q[0],los-4),y:clamp(r.y0+q[1],8,FH-8)}));const m=r.mo[r.mo.length-1],e=[m.x-r.x0,pl.mo.p[pl.mo.p.length-1][1]];
  r.rt=(pl.r[r.key]||[]).map(q=>({x:r.x0+e[0]+q[0]*.95,y:clamp(r.y0+e[1]+q[1]*.95,8,FH-8)}));
  let L=0,px=r.x0,py=r.y0;r.mo.forEach(q=>{L+=Math.hypot(q.x-px,q.y-py);px=q.x;py=q.y});
  const v=r.spd*(pl.mo.t==='JET'?1.45:pl.mo.t==='ORBIT'?1.25:1.05);S.mo={r,v,i:0,t:pl.mo.t,T:.25+L/v+(pl.mo.t==='SHIFT'?.4:0)}}
 const dl=[-25,-8,8,25]/* owner Dec 9: 10% closer */,lbY=[-66,0,66];
 const dm=()=>dO+rnd(-6,6);
 dl.forEach(d=>{const p=mkP('dl',1,los+10,CY+d,dm(),'DL');p.spd=(54+26*p.a)*SPD;P.dl.push(p)});
 lbY.forEach(d=>{const p=mkP('lb',1,los+24,CY+d,dm(),'LB');p.spd=(56+26*p.a)*SPD;P.lb.push(p)});
 const cb0=mkP('cb',1,los+11,14,dm(),'CB'),cb1=mkP('cb',1,los+11,FH-14,dm(),'CB'),s0=mkP('s',1,los+40,46,dm(),'S'),s1=mkP('s',1,los+48,FH-46,dm(),'S');
 [cb0,cb1,s0,s1].forEach(p=>p.spd=(58+28*p.a)*SPD*.82);P.cb=[cb0,cb1];P.s=[s0,s1];
 const Z=(d,x,y)=>{d.man=null;d.zone={x:los+x,y:y}};
 const cov=S.cov=fD?fD.cov:dbCov(S.dp,S.blitz);
 const LB=P.lb;
 if(cov==='c2'){Z(cb0,16,14);Z(cb1,16,FH-14);Z(s0,92,FH*.3);Z(s1,92,FH*.7);Z(LB[0],40,FH*.22);Z(LB[1],44,CY);Z(LB[2],40,FH*.78)}
 else if(cov==='c3'){Z(cb0,96,24);Z(cb1,96,FH-24);Z(s0,104,CY);Z(s1,40,FH*.5);Z(LB[0],40,FH*.2);Z(LB[1],46,CY);Z(LB[2],40,FH*.8)}
 else if(cov==='c4'){Z(cb0,86,22);Z(cb1,86,FH-22);Z(s0,86,FH*.38);Z(s1,86,FH*.62);Z(LB[0],40,FH*.25);Z(LB[1],46,CY);Z(LB[2],40,FH*.75)}
 else if(cov==='c2m'){Z(cb0,16,14);Z(cb1,16,FH-14);Z(s0,92,FH*.3);Z(s1,92,FH*.7);LB[0].man=P.te;LB[2].man=P.rb;Z(LB[1],46,CY)}
 else if(cov==='c3m'){Z(cb0,96,24);Z(cb1,96,FH-24);Z(s0,104,CY);s1.man=P.wr2;LB[0].man=P.te;LB[2].man=P.rb;Z(LB[1],46,CY)}
 else if(cov==='blitz1'){cb0.man=P.wr0;cb1.man=P.wr1;s0.man=P.wr2;LB[0].man=P.te;Z(LB[2],40,FH*.8);Z(s1,100,CY);LB[1].blitz=true;LB[1].man=null}
 else if(cov==='blitz3'){Z(cb0,90,24);Z(cb1,90,FH-24);Z(s0,100,CY);Z(s1,40,FH*.5);LB[0].man=P.te;LB[1].blitz=true;LB[1].man=null;LB[2].blitz=true;LB[2].man=null}
 else{cb0.man=P.wr0;cb1.man=P.wr1;s0.man=P.wr2;LB[0].man=P.te;LB[2].man=P.rb;Z(s1,110,CY);Z(LB[1],46,CY)}
 const mans=[cb0,cb1,s0,s1,...LB].filter(d=>d.man);mans.forEach(d=>{d.cush=rnd(6,12)*S.dp.cu});mans.sort(()=>Math.random()-.5);/* one blown assignment: always on ROOKIE, rarer the smarter the defense */if(Math.random()<S.dp.late)mans.slice(0,1).forEach(d=>{d.cush=rnd(18,28);d.spd*=.85;d.late=1});
 P.def=[...P.dl,...P.lb,...P.cb,...P.s];P.off=[P.qb,...P.ol,...P.rc];P.all=[...P.off,...P.def];
 hcApply(S,pl);
 const olA=A(olo);
 P.dl.forEach(d=>{d.fr=Math.max(2.3,(2.7+3.0*olA-.8*d.a)*1.1+rnd(-.9,1.4))});
 /* owner Nov 28: in a drawn play, every extra blocker gives the QB about .4 s more */
 if(pl.cust&&pl.hold&&pl.k==='pass'){const n=pl.hold.filter(k=>!(pl.bp&&pl.bp[k])||k==='rb').length;P.dl.forEach(d=>{d.fr+=.4*n})}
 if(pl.cust&&pl.bp&&pl.tr!=='screen')[0,1,-1,2,3].forEach((j,i)=>{if(j>=0&&P.dl[j]&&pl.bp[OLK[i]])P.dl[j].fr=Math.max(S.snapT+.6,P.dl[j].fr*.55)});
 P.lb.forEach(d=>{d.fr=pl.k==='run'?rnd(.7,1.4):9});P.s.forEach(d=>d.fr=pl.k==='run'?rnd(1.1,1.8):9);P.cb.forEach(d=>d.fr=pl.k==='run'?rnd(1.4,2.2):9);
 P.lb.forEach(b=>{if(b.blitz){b.zone=null;b.fr=1.5+1.6*olA+rnd(0,.5)}})
 /* owner Dec 3: tackle for loss on some runs (about 6-10%): one DL/LB comes through unblocked and meets the back behind the line. A well-timed juke still beats him (see juke) */
 if(pl.k==='run'&&!pl.draw&&!G.prac&&Math.random()<RUNT.tfl[CFG.lvl|0]){const bc=P[pl.bc||'rb'];let b=null,bd=1e9;P.dl.concat(P.lb).forEach(d=>{const dd=Math.abs(d.y-(bc?bc.y:CY))+(d.role==='dl'?0:25);if(dd<bd){bd=dd;b=d}});if(b){b.pen=1;b.fr=0;b.blitz=false;S.penOn=1}}
 dbApply(S,pl,cb0,cb1,s0,s1,LB);
 P.qb.hold=true;if(pl.k==='run'){P.qb.hold=true}
 /* line up on the ball's spot: the core shifts with it; the two wide receivers and corners keep their sideline splits, safeties go half way */
 const oy=(G.spotY==null?CY:G.spotY)-CY;if(oy&&pl.k!=='ret'){const keep=new Set([P.wr0,P.wr1,cb0,cb1]),half=new Set([s0,s1]);
  if(pl.tr==='give'&&S.bc&&keep.has(S.bc))S.bc.rt.forEach(q=>q.y=clamp(q.y+oy,8,FH-8));
  P.all.forEach(p=>{if(keep.has(p))return;const k=half.has(p)?oy/2:oy;p.y=p.y0=clamp(p.y+k,8,FH-8);(p.rt||[]).forEach(q=>q.y=clamp(q.y+k,8,FH-8));(p.mo||[]).forEach(q=>q.y=clamp(q.y+k,8,FH-8));(p.bp||[]).forEach(q=>q.y=clamp(q.y+k,8,FH-8));if(p.zone)p.zone.y=clamp(p.zone.y+k/2,10,FH-10)})}
 G.pl=S;S.snapT=.35;
 P.all.forEach(p=>{p.tx=p.x;p.ty=p.y;p.tt=rnd(.1,.3)});
 camT=los-170;camX=camT}

/* ---------- kick returns: after their score or punt, your returner takes it back (drag to steer, flick to juke, tap to dive) ---------- */
function startReturn(r){
 setupPlay({k:'ret',n:'RETURN',r:{}});const S=G.pl,cx=EZ+r.yl*YD;S.ret=r;S.snapT=.6;S.t=0;G.camOpp=0;
 /* owner Nov 26: your chosen kick returner (an RB, TE or WR in the lineup) takes the kick; whoever it is swaps places with the RB */
 /* owner Dec 18: the KR spot (kicks) or PR spot (punts) takes it back; his rating sets his speed and tackle breaking. A returner already on the field swaps places with the RB */
 {const e=r.k==='kick'?CFG.ros.kr:CFG.ros.pr;if(e&&!e.walk&&e.key){const bk=String(e.key).replace(/^(kr|pr):/,''),t=[P.rb,P.te,P.wr0,P.wr1,P.wr2].find(p=>p&&p.ekey===bk);if(t&&t!==P.rb)['name','o','a','q','ekey','real','skin'].forEach(f=>{const v=P.rb[f];P.rb[f]=t[f];t[f]=v});P.rb.name=e.n;P.rb.o=e.o;P.rb.ekey=bk;P.rb.real=true;setQ(P.rb,{slot:'RB',o:e.o,key:bk,n:e.n})}}
 const rb=P.rb;rb.x=rb.x0=cx;rb.y=rb.y0=CY;rb.f=1;rb.vx=rb.vy=0;rb.ball=true;rb.manual=false;rb.rt=[];rb.ri=0;rb.spd=(64+32*rb.q.spd)*SPD*(1+hcB('st'));S.carrier=rb;S.catchX=undefined;
 const bl=[...P.ol,P.qb,P.te,P.wr0,P.wr1,P.wr2];S.bl=bl;
 bl.forEach((b,i)=>{const front=i<5,k=front?i:i-5;b.x=b.x0=cx+(front?150:96)+rnd(-8,8);b.y=b.y0=clamp(FH*(k+.5)/5+rnd(-10,10),10,FH-10);b.f=1;b.vx=b.vy=0;b.eng=null;b.tg=null;b.dead=0;b.et=0;b.spd=72*SPD});
 const ys=P.def.map((d,i)=>FH*(i+.5)/P.def.length).sort(()=>Math.random()-.5);
 P.def.forEach((d,i)=>{d.x=d.x0=cx+(i<2?150:r.k==='kick'?300:250)+rnd(-26,26);d.y=d.y0=ys[i];d.fr=0;d.man=null;d.zone=null;d.blitz=false;d.imm=0;d.slow=0;d.blk=null;d.f=-1;d.vx=d.vy=0;d.tx=d.x;d.ty=d.y;d.tt=0});
 G.los=cx;G.fd=Math.min(GOAL,cx+10*YD);G.down=1;camT=cx-150;camX=camT;ptr.sx=ptr.x;ptr.sy=ptr.y;ptr.t0=performance.now();fx=[];
 /* owner Nov 25: a full return. Their kicker runs up and kicks it from their 35 (punter: about 40 yards away), the coverage runs down, your blockers set up,
    and the ball hangs in the air until your returner fields it; then it is your run */
 {const kick=r.k==='kick',kx=kick?GOAL-35*YD:Math.min(GOAL-5*YD,cx+rnd(36,48)*YD),ky=CY+rnd(-10,10);
  /* where it comes down: kicks anywhere from 8 yards deep in the end zone to the 12, and anywhere across the field; punts around the given spot */
  const lx=kick?EZ+rnd(-8,12)*YD:clamp(cx+rnd(-5,5)*YD,EZ+3*YD,GOAL-10*YD),ly=clamp(CY+rnd(-62,62),22,FH-22),T=kick?2.9+rnd(-.25,.3):2.5+rnd(-.2,.3);
  r.yl=Math.round((lx-EZ)/YD);
  /* your returner starts deep and drifts under it */
  rb.ball=false;rb.x=rb.x0=kick?EZ+3*YD:lx-4*YD;rb.y=rb.y0=clamp(CY+(ly-CY)*.3,24,FH-24);rb.f=1;
  S.ko={t:0,kx,ky,lx,ly,T,h:kick?115:140,kk:P.def[0]};
  /* their kick team: kicker behind the ball, five a side spread across the field */
  const cov=P.def.slice(1);cov.forEach((d,i)=>{const k=i<5?i:i+1;d.x=kx-5+(k%2?7:-7)+rnd(-2,2);d.y=clamp(FH*(k+.5)/11,8,FH-8);d.lane=d.y;d.f=-1;d.vx=d.vy=0});
  const kk=P.def[0];kk.x=kx+30;kk.y=ky;kk.f=-1;
  /* your return team: front five, a second level, and two up back */
  bl.forEach((b,i)=>{const row=i<5?0:i<8?1:2,k=row===0?i:row===1?i-5:i-8,n=row===0?5:row===1?3:2;
   b.x=row===0?kx-11*YD:row===1?kx-24*YD:Math.max(lx,EZ)+14*YD;b.y=clamp(FH*(k+.5)/n+rnd(-6,6),10,FH-10);b.f=-1;b.vx=b.vy=0;b.eng=null;b.tg=null;b.wall=row});
  camT=kx-330;camX=camT}
 G.phase='play';sfx.whistle()}
function koStep(dt){const S=G.pl,K=S.ko,rb=P.rb,kt=.85,kk=K.kk;K.t+=dt;S.t=0;
 if(K.t<kt){moveTo(kk,K.kx+2,K.ky,40/kt,dt);kk.f=-1;kk.ph+=.15}
 else if(!K.kicked){K.kicked=1;sfx.throw();S.ball={x:K.kx,y:K.ky,z:2,fx:K.kx,fy:K.ky,tx:K.lx,ty:K.ly,T:K.T,t:0,h:K.h};S.land={x:K.lx,y:K.ly}}
 const b=S.ball,left=b?Math.max(.05,b.T-b.t):9;
 /* coverage sprints down in their lanes, squeezing toward the ball as it comes down; the kicker trails as a safety */
 P.def.forEach(d=>{if(!K.kicked&&K.t<kt*.45)return;if(d===kk){moveTo(d,Math.max(K.lx+30*YD,d.x-200),d.y+(K.ly-d.y)*.02,d.spd*.7,dt);d.f=-1;return}
  const sq=clamp(1-left/K.T,0,1)*.55,ty=d.lane+(K.ly-d.lane)*sq;moveTo(d,K.lx-20,ty,d.spd*1.3,dt);d.f=-1});
 /* your return team drops back and sets a wall in front of the catch, then turns to face the coverage */
 S.bl.forEach(p=>{if(!K.kicked)return;const fx0=Math.max(K.lx,EZ)+(p.wall===0?22:p.wall===1?14:7)*YD,ty=p.wall===2?K.ly+(p.y>K.ly?14:-14):p.y+(K.ly-p.y)*.25;
  moveTo(p,fx0,ty,p.spd*1.05,dt);p.f=dst(p,{x:fx0,y:ty})<6?1:-1});
 if(b){b.t+=dt;const v=Math.min(1,b.t/b.T);b.x=b.fx+(b.tx-b.fx)*v;b.y=b.fy+(b.ty-b.fy)*v;b.z=2+Math.sin(v*Math.PI)*b.h*(1-v*.15);
  /* the returner reads it and gets under it */
  const need=dst(rb,{x:K.lx,y:K.ly});if(need>2)moveTo(rb,K.lx,K.ly,rb.spd*Math.min(1,need/(rb.spd*left)+.35),dt);else{rb.vx=rb.vy=0}rb.f=1;
  if(v>.86&&!rb.pose){rb.pose='reach';rb.poseT=.5;rb.poseT0=.5}
  if(v>=1){S.ball=null;S.ko=null;rb.x=K.lx;rb.y=K.ly;rb.ball=true;S.t=S.snapT;S.ezCatch=rb.x<EZ;sfx.catch();
   fx.push({t:S.ezCatch?'IN THE END ZONE: SWIPE FORWARD TO KNEEL':'FIELDED!',x:rb.x+(S.ezCatch?60:0),y:rb.y-28,l:S.ezCatch?2.2:.7,c:S.ezCatch?'#ffd23f':'#fff'})}}
 camT=K.t<kt?K.kx-330:Math.max(0,b?Math.min(b.x-230,Math.max(K.lx-140,b.x-330)):rb.x-190);stepAnim(dt)}
/* a blocker picks the defender closest to his path who threatens the ball carrier (or the catch spot) and engages him; strong defenders shed blocks */
function blockStep(b,T,dt,reach,behind){b.dead=Math.max(0,(b.dead||0)-dt);
 if(b.eng){const d=b.eng;b.et+=dt;b.x+=(d.x-9-b.x)*Math.min(1,6*dt);b.y+=(d.y-b.y)*Math.min(1,6*dt);b.vx=b.vy=0;b.ph+=.04;
  if(b.et>.7&&Math.random()<dt*(.9+2*(d.a-.5))*(Math.hypot(d.x-T.x,d.y-T.y)<30?2.2:1)){d.blk=null;b.eng=null;b.tg=null;b.dead=1.1;b.et=0}return}
 if(b.dead>0){moveTo(b,T.x,b.y,b.spd*.5,dt);return}
 if(!b.tg||b.tg.blk||b.tg.imm>0){let best=null,bd=1e9;P.def.forEach(d=>{if(d.blk||(d.tgBy&&d.tgBy!==b&&d.tgBy.tg===d&&!d.tgBy.eng)||(!behind&&d.x<T.x-30)||Math.hypot(d.x-T.x,d.y-T.y)>(reach||140)||(behind&&Math.hypot(d.x-b.x,d.y-b.y)>60&&d.x<T.x-30))return;const q=Math.hypot(d.x-b.x,d.y-b.y)+Math.hypot(d.x-T.x,d.y-T.y)*.6;if(q<bd){bd=q;best=d}});b.tg=best;if(best)best.tgBy=b}
 if(b.tg){moveTo(b,b.tg.x-8,b.tg.y+(T.y-b.tg.y)*.15,b.spd,dt);b.f=b.vx>=0?1:-1;if(Math.hypot(b.tg.x-b.x,b.tg.y-b.y)<13&&!b.tg.blk){b.eng=b.tg;b.tg.blk=b;b.et=0}}
 else{const sl=Math.abs(Math.round((b.y0||b.y)/7)+(b.role==='ol'?3:0))%5;moveTo(b,T.x+10+(sl%3)*13,clamp(T.y+(sl-2)*22,6,FH-6),b.spd*.8,dt)}/* owner Dec 2: each blocker takes his own lane instead of all piling at the catch */}
function retStep(dt){const S=G.pl;if(S.ko)return koStep(dt);if(S.done){S.end-=dt;stepAnim(dt);return}
 S.t+=dt;const C=S.carrier;
 if(S.t>=S.snapT){carrierMove(C,dt);
  S.bl.forEach(b=>{b.dead=Math.max(0,b.dead-dt);
   if(b.eng){const d=b.eng;b.et+=dt;b.x+=(d.x-9-b.x)*Math.min(1,6*dt);b.y+=(d.y-b.y)*Math.min(1,6*dt);b.vx=b.vy=0;
    if(b.et>.7&&Math.random()<dt*(.9+2*(d.a-.5))){d.blk=null;b.eng=null;b.tg=null;b.dead=1.1;b.et=0}return}
   if(b.dead>0)return;
   if(!b.tg||b.tg.blk){let best=null,bd=1e9;P.def.forEach(d=>{if(d.blk||d.x<C.x-30)return;const q=Math.hypot(d.x-b.x,d.y-b.y)+Math.abs(d.y-C.y)*.3;if(q<bd){bd=q;best=d}});b.tg=best}
   if(b.tg){const l=moveTo(b,b.tg.x-8,b.tg.y,b.spd,dt);b.f=1;if(Math.hypot(b.tg.x-b.x,b.tg.y-b.y)<13&&!b.tg.blk){b.eng=b.tg;b.tg.blk=b;b.et=0}}})}
 stepDef(dt);if(!S.done)tackles(dt);
 camT=C.x-190;stepAnim(dt)}
function retEnd(S,kind,x){if(S.done)return;if(kind==='tackle'){try{tackleFx(S.carrier)}catch(_){}}S.done=true;S.end=1.2;S.res=kind;const r=S.ret,C=S.carrier;P.def.forEach(d=>d.blk=null);
 if(C&&(kind==='fair'||kind==='tb'||(S.ezCatch&&x<EZ&&kind!=='fair'))){C.kneel=true;C.vx=C.vy=0;C.dive=0;C.pose=null;C.air=0}/* owner Dec 2: fair catch / end-zone kneel: one knee down, no dive */
 const t=Math.round(S.t+3);let txt1,col='#fff',sub='';
 if(kind==='td'&&C&&C.tkT==null){C.rin=.9;C.rdir=C.f<0?-1:1;C.vx=C.vy=0}if(kind==='td'){G.score[0]+=6;G.st.td++;sfx.td();txt1=(r.k==='kick'?'KICKOFF':'PUNT')+' RETURN TD!';col='#ffe14a';sub='YOU TOOK IT ALL THE WAY';G.afterTd=true;G.turnover=null}
 else if(kind==='fumble'){const yl=clamp(Math.round((x-EZ)/YD),1,99);txt1='FUMBLE ON THE RETURN!';col='#ff5a5a';G.turnover=x;sfx.bad();G.los=x}
 else if(kind==='tb'||(S.ezCatch&&x<EZ&&kind!=='fair')){G.los=EZ+25*YD;G.turnover=null;G.spotY=CY;txt1='TOUCHBACK';sub='BALL AT YOUR 25';kind='tb';S.res='tb'}
 else{x=Math.max(EZ+YD,x);const yl=clamp(Math.round((x-EZ)/YD),1,99);G.los=x;G.turnover=null;G.spotY=C?hashY(C.y):CY;
  txt1=kind==='fair'?'FAIR CATCH · OWN '+yl:'RETURNED TO THE '+(yl>50?'OPP '+(100-yl):'OWN '+yl);sub=kind==='fair'?'':(yl-r.yl>=0?'+':'')+(yl-r.yl)+' YARDS ON THE RETURN';if(kind!=='fair'){sfx.hit()}
  if(kind==='oob'){txt1='OUT OF BOUNDS · OWN '+yl}}
 G.msg={t:txt1,c:col,s:sub};G.rt=0;G.phase='result';G.gap=0;
 /* owner Nov 26: a return is a change of possession, so the clock stops when it ends: only the seconds that ran live come off */
 burn(0);
 G.next=()=>{if(G.over)return toFinal();
  if(kind==='td')return afterTd();
  if(G.half&&G.turnover==null){G.half=false;return halftime()}
  if(G.turnover!=null){const sp=G.turnover;G.turnover=null;return startOpp(clamp(100-Math.round((sp-EZ)/YD),3,97),'FUMBLE')}
  setFD();toSelect()}}

/* ---------- play logic ---------- */
function ptrDir(){if(!ptr.down)return null;const dx=ptr.x-ptr.sx,dy=ptr.y-ptr.sy,l=Math.hypot(dx,dy);if(l<9)return{x:0,y:0,z:1};return{x:dx/l,y:dy/l,z:0}}
function moveTo(p,tx,ty,spd,dt){const dx=tx-p.x,dy=ty-p.y,l=Math.hypot(dx,dy);if(l<.5){p.vx*=.6;p.vy*=.6;return l}const s=Math.min(spd*dt,l),k=s/l;p.x+=dx*k;p.y+=dy*k;p.vx=dx/l*spd;p.vy=dy/l*spd;p.ph+=s/7;if(Math.abs(dx)>1)p.f=dx>0?1:-1;return l}
function carrierMove(C,dt){
 const S=G.pl,d=ptrDir();if(C.cOwn!==S){C.cOwn=S;C.cs=0}C.cs+=dt;const stm=1-.27*clamp(C.cs/(4.5+4*(C.q?C.q.sta:.5)),0,1)-(C.tired||0);let sp=C.spd*1.52*stm*(C.slow>0?.75:1);if(C===P.qb&&S.qbRan)sp*=Math.min(1,.45+C.cs*1.4);C.slow=Math.max(0,C.slow-dt);C.imm=Math.max(0,C.imm-dt);C.jcd=Math.max(0,(C.jcd||0)-dt);C.mcd=Math.max(0,(C.mcd||0)-dt);if(C.spinT>0)sp*=.9;sp*=mvTimers(C,dt);
 if(C.tapT>0&&!(ptr.down&&ptr.moved<12&&performance.now()-ptr.t0<300)){C.tapT-=dt;if(C.tapT<=0){C.tapT=0;dive(C);if(C.dive>0)return}}
 if(moveStep(C,dt,sp))return;
 if(C.dive>0){C.dive-=dt;C.x+=C.f*95*dt;if(C.dive<=0){S.end=S.end||.01;endPlay('tackle',C.x,'DIVE')}return}
 let hx=1,hy=0;
 if(C.jk>0){C.jk-=dt;C.x+=C.jvx*dt;C.y+=C.jvy*dt;hx=C.jvx;hy=C.jvy}
 else{
  if(d&&!d.z){hx=d.x;hy=d.y;C.auto=false}
  else if(C.rt&&C.ri<C.rt.length&&!C.manual&&!(d&&!d.z)){const w=C.rt[C.ri];if(moveTo(C,w.x,w.y,sp,dt)<4)C.ri++;C.vx=C.vx;return afterMove(C)}
  const l=Math.hypot(hx,hy)||1;let nx=hx/l,ny=hy/l;if(nx<-.2&&!(d&&!d.z))nx=.2;
  C.vx+=(nx*sp-C.vx)*Math.min(1,9*dt);C.vy+=(ny*sp-C.vy)*Math.min(1,9*dt);C.x+=C.vx*dt;C.y+=C.vy*dt;C.ph+=Math.hypot(C.vx,C.vy)*dt/7;if(Math.abs(C.vx)>6)C.f=C.vx>0?1:-1}
 afterMove(C)}
function afterMove(C){const S=G.pl;if(C.x>=GOAL){endPlay('td',GOAL);return}if(C.y<2||C.y>FH-2){C.y=clamp(C.y,2,FH-2);endPlay('oob',C.x,'OUT OF BOUNDS')}}
/* juke (owner, Nov 25: still too easy): a real skill. 0.7 s cooldown, no invincibility. It only beats a defender who is committed to the tackle:
   coming straight at you (cosine > .7) at speed, 11-20 px away, best at 15. Chance = timing (falls off fast) x 45% base x speed edge,
   max 70%. A juke with nobody to beat, or a miss, slows you for 0.3 s, so spamming gets you caught. */
function juke(C,dx,dy,back){if(G&&G.pl&&G.pl.ko)return;if(C.dive>0||C.hurT>0||C.trkT>0)return;if(!back&&Math.abs(dy)<4)return;if(!back&&crowd(C)>=2)return jumpCut(C,dy);C.tired=Math.min(.2,(C.tired||0)+.025);dx=back?-1:.45;dy=back?0:dy>0?.92:-.92;C.jk=.14;C.jvx=dx*72;C.jvy=dy*72;C.jcd=0;C.manual=true;
 let fooled=0,tried=0;for(const d of P.def){if(d.blk||d.imm>0)continue;const dd=dst(d,C);if(dd<11||dd>(d.pen?45:20))continue;const sp=Math.hypot(d.vx,d.vy);if(sp<25)continue;
  const cl=((C.x-d.x)*d.vx+(C.y-d.y)*d.vy)/(dd*sp);if(cl<.7)continue;tried++;
  const tq=d.pen?Math.max(0,1-Math.pow(Math.abs(dd-28)/18,2)):Math.max(0,1-Math.pow(Math.abs(dd-15)/5,2)),p0=clamp(tq*(.45+((C.q?C.q.spd:C.a)-d.a)*.45),0,.7),p=d.pen&&tq>.4?Math.max(p0,.95):p0;
  if(Math.random()<p){d.imm=.6;d.slow=.7;d.vx*=.2;d.vy*=.2;fooled++}}
 if(fooled)fx.push({t:fooled>1?'DOUBLE JUKE!':'JUKED HIM!',x:C.x,y:C.y-24,l:.6,c:'#9fd8ff'});else C.slow=Math.max(C.slow,.3);
 sfx.tap()}
function dive(C){if(G&&G.pl&&G.pl.ko)return;if(G&&G.pl&&G.pl.pl.k==='ret'&&C.ball&&C.x<EZ&&!G.pl.done){C.vx=C.vy=0;C.kneel=true;fx.push({t:'TAKE A KNEE',x:C.x,y:C.y-24,l:1,c:'#fff'});retEnd(G.pl,'tb',C.x);return}if(C.dive>0||C.jk>0||C.hurT>0||C.trkT>0)return;C.dive=.26;C.manual=true;fx.push({t:'DIVE',x:C.x,y:C.y-24,l:.6,c:'#fff'})}


/* ================= owner Nov 27: signature moves (double tap) ================= */
/* owner Nov 27: elusiveness counts toward every skill move (spin, hurdle): 55% JUKE + 45% ELUSIVE */
const elOf=C=>{const q=C.q;if(!q||q.spd==null)return C.a;const on=clamp(((C.o||60)-AMIN)/(AMAX-AMIN),0,1);return clamp(.55*q.spd+.25*(q.sta!=null?q.sta:q.spd)+.2*on,0,1)};
const jkOf=C=>.55*(C.q&&C.q.jk!=null?C.q.jk:(C.q?C.q.spd:C.a))+.45*elOf(C),trOf=C=>C.q&&C.q.tr!=null?C.q.tr:(C.q?C.q.str:C.a);
/* owner Nov 27: any ball carrier can truck. How well it works is his TRUCK rating against the defender; a failed truck by a weak player is likely a fumble */
function truckAny(C){const S=G.pl;if(!S||S.done||S.ko||!C||!C.ball)return;if(busy(C))return;truck(C);/* shoulder drop: exactly one defender close and weaker than your TRUCK rating */{const near=P.def.filter(d=>!d.blk&&d.imm<=0&&!d.trip&&!d.flyT&&dst(d,C)<34);C.trkLite=near.length===1&&near[0].a<trOf(C)+.05}}
function special(C){const S=G.pl;if(!S||S.done||S.ko||!C||!C.ball)return;if(busy(C))return;
 if(C.role==='te')return truck(C);
 /* somebody squared up right in front of him: go over him. Otherwise spin */
 const f=C.f||1;let ah=null,bd=30;for(const d of P.def){if(d.blk||d.imm>0||d.trip>0||d.flyT>0)continue;const dx=(d.x-C.x)*f,dd=dst(d,C);if(dx>4&&dd<bd&&Math.abs(d.y-C.y)<dx*.8+4){bd=dd;ah=d}}
 if(ah)hurdle(C,ah);else spin(C)}
function spin(C){const jk=jkOf(C);C.spinT=C.spin0=.44;C.mcd=1;C.manual=true;C.tired=Math.min(.2,(C.tired||0)+.03);sfx.tap();
 let beat=0,tried=0;for(const d of P.def){if(d.blk||d.imm>0||d.trip>0||d.flyT>0)continue;const dd=dst(d,C);if(dd>24)continue;tried++;
  if(Math.random()<clamp(.5+(jk-d.a)*.6,.15,.85)){d.imm=.85;d.slow=.9;d.vx*=.1;d.vy*=.1;d.pose='reach';d.poseT=d.poseT0=.5;beat++}}
 if(beat){C.imm=.4;fx.push({t:beat>1?'DOUBLE SPIN!':'SPIN MOVE!',x:C.x,y:C.y-28,l:.9,c:'#9fd8ff'})}else C.slow=Math.max(C.slow||0,tried?.45:.25);
 dust(C.x,C.y,9,'#d8c9a0');grass(C.x,C.y,6)}
function hurdle(C,d){const jk=jkOf(C);C.hurT=C.hur0=.52;C.mcd=1.1;C.manual=true;C.imm=.6;C.tired=Math.min(.2,(C.tired||0)+.03);sfx.tap();dust(C.x,C.y,6,'#d8c9a0');
 if(Math.random()<clamp(.5+(jk-d.a)*.6,.18,.88)){C.hurFail=0;d.lungeT=d.lunge0=.2;d.imm=1.25;d.slow=1.2;d.vx*=.2;d.vy*=.2;d.f=-(C.f||1);fx.push({t:'HURDLE!',x:C.x,y:C.y-34,l:.9,c:'#ffe14a'})}
 else{C.hurFail=1;d.pose='up';d.poseT=d.poseT0=.45}}
function truck(C){C.trkLite=false;C.trkT=C.trk0=.46;C.mcd=1.1;C.manual=true;C.trkHit=0;C.trkR=trOf(C);C.tired=Math.min(.2,(C.tired||0)+.03);sfx.tap();grass(C.x,C.y,5);
 let bd=40,t=null;for(const d of P.def){if(d.blk||d.imm>0||d.trip>0||d.flyT>0)continue;const dx=(d.x-C.x)*(C.f||1),dd=dst(d,C);if(dx>-2&&dd<bd){bd=dd;t=d}}C.trkD=t}
function truckHit(C,d){const bx=(C.x+d.x)/2,by=(C.y+d.y)/2;burst(bx,by,13);
 if(C.trkLite){/* shoulder drop: lighter than a truck, much safer. Never a fumble; a miss is a tackle 55% of the time */
  if(Math.random()<clamp(.6+(C.trkR-d.a)*.6,.3,.9)){d.imm=1.1;d.slow=1.2;d.vx*=.1;d.vy*=.1;d.x+=(C.f||1)*7;d.pose='up';d.poseT=d.poseT0=.35;C.imm=.35;G.shk=.15;sfx.hit();fx.push({t:'SHOULDER DROP!',x:C.x,y:C.y-34,l:1,c:'#ffb84a'})}
  else{C.trkT=0;C.slow=.5;C.exp=.8;G.shk=.1;sfx.hit();fx.push({t:'BOUNCED OFF',x:C.x,y:C.y-30,l:.8,c:'#ff5a5a'});if(Math.random()<.55){C.down=1;endPlay('tackle',C.x,null)}}
  return}
 if(Math.random()<clamp(.5+(C.trkR-d.a)*.7,.15,.9)){d.flyT=d.fly0=.62;d.fvx=(C.f||1)*135;d.fvy=clamp((d.y-C.y)*3,-60,60);d.imm=1.9;d.slow=1.9;d.blk=null;C.imm=.35;G.shk=.32;sfx.hit();
  fx.push({t:'TRUCKED HIM!',x:C.x,y:C.y-34,l:1.1,c:'#ff9a3a'})}
 else{C.trkT=0;C.slow=.6;G.shk=.14;sfx.hit();fx.push({t:'STONEWALLED',x:C.x,y:C.y-30,l:.8,c:'#ff5a5a'});{const fp=clamp(.42-.7*C.trkR,.03,.35);if(Math.random()<fp){C.down=1;fx.push({t:'FUMBLE!',x:C.x,y:C.y-44,l:1,c:'#ff5a5a'});endPlay('fumble',C.x,null)}else if(Math.random()<.5){C.down=1;endPlay('tackle',C.x,null)}}}}

/* ================= owner Nov 27: situational moves. Each one only works in the right situation and punishes a wrong read.
   Every move shares one cooldown (C.mcd). Success comes from the carrier's derived rating (SA stiff arm, CB cutback, DL dead leg, JC jump cut,
   PT pitch, all built from his speed / strength / hands / stamina / OVR in setQ) against the defender's rating. ================= */
const qv=(C,k)=>{const v=C.q&&C.q[k]!=null?C.q[k]:(C.q&&C.q.spd!=null?C.q.spd:C.a);return k==='cb'||k==='dl'||k==='jc'?.5*v+.5*elOf(C):v};/* the elusive moves also use the card's ELUSIVE rating */
const busy=C=>C.dive>0||C.hurT>0||C.spinT>0||C.trkT>0||C.stfT>0||C.dlT>0||C.cutT>0||(C.mcd||0)>0;
const alive=d=>!d.blk&&d.imm<=0&&!(d.trip>0)&&!(d.flyT>0)&&!(d.lungeT>0);
const crowd=C=>P.def.filter(d=>alive(d)&&dst(d,C)<40).length;
const secOf=C=>C.q&&C.q.str!=null?C.q.str*.6+(C.q.sta||0)*.4:C.a;
/* defender running straight at the carrier: returns {dd,sp,cl} */
function thr(d,C){const dd=dst(d,C),sp=Math.hypot(d.vx,d.vy);if(dd<1||sp<1)return{dd,sp,cl:0};return{dd,sp,cl:((C.x-d.x)*d.vx+(C.y-d.y)*d.vy)/(dd*sp)}}
/* a wrong read: slowed, easier to tackle, and a chance to lose the ball (low for secure carriers) */
function blunder(C,txt,fb){C.slow=Math.max(C.slow||0,.7);C.exp=1;C.mcd=Math.max(C.mcd||0,1.1);fx.push({t:txt,x:C.x,y:C.y-30,l:.9,c:'#ff5a5a'});
 if(Math.random()<clamp((fb==null?.3:fb)*.45-.12*secOf(C),.01,.12)){C.down=1;fx.push({t:'FUMBLE!',x:C.x,y:C.y-44,l:1,c:'#ff5a5a'});endPlay('fumble',C.x,null);return true}return false}
function canMove(C){const S=G&&G.pl;return !!(S&&!S.done&&!S.ko&&C&&C.ball&&!busy(C))}
function mvTimers(C,dt){let m=1;C.exp=Math.max(0,(C.exp||0)-dt);if(C.bst>0){C.bst-=dt;m*=C.bstK||1.12}
 if(C.stfT>0){C.stfT-=dt;if(C.stfT<=0&&C.pose==='reach'){C.pose=null;C.poseT=0}}
 if(C.cutT>0)C.cutT-=dt;
 if(C.dlT>0){const was=C.dlT;C.dlT-=dt;if(was>C.dl0-.2){m*=.12;if(C.dlT<=C.dl0-.2)deadBurst(C)}else m*=1.25}
 return m}
/* STIFF ARM: a defender BESIDE you on that side, close, you running past. Beside + you are moving = shoved off, you keep your speed.
   Nobody beside = you whiff (slowed). A defender squared up in FRONT = he gets the ball (strip risk). */
function stiffArm(C,side){if(!canMove(C))return;const f=C.f||1;C.mcd=1;C.manual=true;C.stfT=.4;C.pose='reach';C.poseT=0;C.tired=Math.min(.2,(C.tired||0)+.025);sfx.tap();
 let t=null,bd=99,front=null;for(const d of P.def){if(!alive(d))continue;const dx=(d.x-C.x)*f,dy=d.y-C.y,dd=dst(d,C);
  if(dd<22&&dx>-10&&dx<9&&Math.abs(dy)>=4&&(!side||Math.sign(dy)===side)&&dd<bd){bd=dd;t=d}
  if(dd<24&&dx>4&&Math.abs(dy)<dx*.7+3&&thr(d,C).cl>.6)front=d}
 if(t&&!front){const s=Math.sign(t.y-C.y)||1;
  if(Math.random()<clamp(.45+(qv(C,'sa')-t.a)*.75+Math.min(.12,Math.hypot(C.vx,C.vy)/700),.15,.9)){t.flyT=t.fly0=.4;t.fvx=f*34;t.fvy=s*105;t.imm=1.3;t.slow=1.3;t.blk=null;C.imm=.35;C.bst=.5;C.bstK=1.1;G.shk=.12;sfx.hit();burst((C.x+t.x)/2,(C.y+t.y)/2,8);fx.push({t:'STIFF ARM!',x:C.x,y:C.y-34,l:1,c:'#ffe14a'})}
  else{blunder(C,'HE HELD ON',.12)}}
 else if(front){if(Math.random()<clamp(.28-.25*secOf(C),.04,.22)){C.down=1;fx.push({t:'STRIPPED!',x:C.x,y:C.y-34,l:1,c:'#ff5a5a'});endPlay('fumble',C.x,null)}else blunder(C,'HE\'S IN FRONT',.15)}
 else blunder(C,'WHIFFED',.1)}
/* CUTBACK: plant and cut against the way the defense is flowing. Works when defenders are over-pursuing (running laterally the same way);
   if they are not, you cut into the open side of the pile and lose ground. */
function cutback(C){if(!canMove(C))return;C.mcd=1;C.manual=true;C.tired=Math.min(.2,(C.tired||0)+.03);sfx.tap();
 let fl=0,n=0;for(const d of P.def){if(!alive(d)||dst(d,C)>85)continue;if(Math.abs(d.vy)>22){fl+=Math.sign(d.vy)*Math.min(1,Math.abs(d.vy)/70);n++}}
 let s;if(Math.abs(fl)>.25)s=-Math.sign(fl);else{let ny=0;for(const d of P.def){if(alive(d)&&dst(d,C)<60)ny+=Math.sign(d.y-C.y)}s=ny>0?-1:ny<0?1:(C.y<FH/2?1:-1)}
 C.cutT=.3;C.jk=.2;C.jvx=-12;C.jvy=s*88;C.jcd=.4;
 const over=P.def.filter(d=>alive(d)&&dst(d,C)<85&&Math.abs(d.vy)>22&&Math.sign(d.vy)===-s&&d.x>C.x-12);
 let beat=0;for(const d of over){if(Math.random()<clamp(.42+(qv(C,'cb')-d.a)*.65+(over.length>1?.06:0),.15,.88)){d.imm=.6;d.slow=1.1;d.vx*=.25;d.vy*=.05;beat++}}
 if(beat){C.imm=.35;C.bst=.6;C.bstK=1.12;fx.push({t:beat>1?'DOUBLE CUTBACK!':'CUTBACK!',x:C.x,y:C.y-30,l:.9,c:'#9fd8ff'});dust(C.x,C.y,8,'#d8c9a0');grass(C.x,C.y,5)}
 else blunder(C,over.length?'THEY STAYED HOME':'NO LANE',.12)}
/* DEAD LEG: freeze for a beat, then burst. The read happens at the burst: a defender in full sprint (speed > 40) heading right at you,
   5-26 px away, overruns you. A slow or stationary defender does not bite, and you stand still getting hit. */
function deadLeg(C){if(!canMove(C))return;C.mcd=1;C.manual=true;C.dlT=C.dl0=.5;C.tired=Math.min(.2,(C.tired||0)+.03);sfx.tap();fx.push({t:'...',x:C.x,y:C.y-28,l:.3,c:'#fff'})}
function deadBurst(C){if(G.pl.done)return;let bit=0,tried=0,near=null;
 for(const d of P.def){if(!alive(d))continue;const t=thr(d,C);if(t.dd<5||t.dd>26||t.sp<40||t.cl<.75)continue;tried++;if(!near||t.dd<near.dd)near=t;
  if(Math.random()<clamp(.35+(qv(C,'dl')-d.a)*.6+(t.sp-40)/220,.15,.88)){d.imm=.8;d.slow=1.1;d.vx*=.55;d.vy*=.55;d.f=-d.f;bit++}}
 if(bit){C.imm=.4;C.bst=.55;C.bstK=1.28;fx.push({t:bit>1?'DOUBLE DEAD LEG!':'DEAD LEG!',x:C.x,y:C.y-30,l:.9,c:'#c9a0ff'});dust(C.x,C.y,10,'#d8c9a0')}
 else if(tried){C.exp=1;if(near&&near.dd<16&&Math.random()<.6){C.down=1;fx.push({t:'HE READ IT',x:C.x,y:C.y-30,l:.9,c:'#ff5a5a'});endPlay('tackle',C.x,null);sfx.hit()}else blunder(C,'HE READ IT',.15)}
 else blunder(C,'NOBODY BIT',.1)}
/* JUMP CUT: a swipe up/down in a crowd (2+ defenders within 40 px) becomes a quick sidestep that keeps your speed. It works on slow or
   still defenders too. If a defender is already in that lane you run into him. */
function jumpCut(C,dy){const s=dy>0?1:-1;C.manual=true;C.tired=Math.min(.2,(C.tired||0)+.015);C.jk=.12;C.jvx=34;C.jvy=s*88;C.jcd=0;sfx.tap();
 const blk=P.def.find(d=>alive(d)&&Math.abs(d.x-C.x)<14&&Math.sign(d.y-C.y)===s&&Math.abs(d.y-C.y)<17);
 if(blk&&Math.random()<clamp(.7-.5*qv(C,'jc'),.25,.65)){blunder(C,'BLOCKED LANE',.15);return}
 let beat=0;P.def.filter(d=>alive(d)&&dst(d,C)<26).sort((a,b)=>dst(a,C)-dst(b,C)).slice(0,2).forEach(d=>{if(Math.random()<clamp(.42+(qv(C,'jc')-d.a)*.6,.15,.85)){d.imm=.5;d.slow=.7;d.vx*=.3;d.vy*=.3;beat++}});
 if(beat){C.bst=.4;C.bstK=1.1;fx.push({t:beat>1?'DOUBLE JUMP CUT!':'JUMP CUT!',x:C.x,y:C.y-28,l:.7,c:'#9fd8ff'})}else C.slow=Math.max(C.slow||0,.4)}
/* LATERAL PITCH: flip it to a teammate behind or beside you (nearest on the side you flicked; P picks the nearest). The catch depends on your PT
   (hands / stamina) and how much heat is on you and on him. Nobody there, or a bad one = the ball is on the ground. Not on returns. */
function pitch(C,side){if(!canMove(C))return;const S=G.pl;if(S.pl&&S.pl.k==='ret')return;const f=C.f||1;C.mcd=1.1;sfx.tap();
 let t=null,bd=99;for(const o of [P.qb,P.rb,P.te,P.wr0,P.wr1,P.wr2]){if(!o||o===C||!o.q)continue;const dx=(o.x-C.x)*f,dy=o.y-C.y,dd=dst(o,C);if(dd<4||dd>58||dx>10)continue;if(side&&Math.abs(dy)>3&&Math.sign(dy)!==side)continue;if(dd<bd){bd=dd;t=o}}
 if(!t){C.down=1;fx.push({t:'NO ONE THERE!',x:C.x,y:C.y-34,l:1,c:'#ff5a5a'});fx.push({t:'FUMBLE!',x:C.x,y:C.y-46,l:1,c:'#ff5a5a'});endPlay('fumble',C.x,null);sfx.bad();return}
 const heat=P.def.filter(d=>alive(d)&&dst(d,C)<12).length+P.def.filter(d=>alive(d)&&dst(d,t)<12).length;
 const ok=Math.random()<clamp(.7+.2*qv(C,'pt')+.12*qv(t,'pt')-.11*heat,.35,.97);
 if(!ok){C.down=1;fx.push({t:'BAD PITCH!',x:C.x,y:C.y-34,l:1,c:'#ff5a5a'});endPlay('fumble',C.x,null);sfx.bad();return}
 C.ball=false;C.vx*=.5;C.vy*=.5;S.carrier=t;t.ball=true;t.manual=false;t.rt=[];t.ri=0;t.spd=(t.key==='rb'?64+32*t.q.spd:60+32*t.q.spd)*SPD;t.f=1;t.imm=.35;t.mcd=.5;t.cs=0;t.vx=t.vy=0;ptr.sx=ptr.x;ptr.sy=ptr.y;ptr.t0=performance.now();
 fx.push({t:'PITCH!',x:C.x,y:C.y-30,l:.8,c:'#9fd8ff'})}
/* owner Dec 23 (moves kept turning into dives): only a tap dives. flick: forward-diagonal = stiff arm, straight forward = nothing, up/down = juke (jump cut in a crowd), straight back = cutback, back-diagonal = pitch */
function flick(C,dx,dy){const ay=Math.abs(dy),s=dy>0?1:-1;
 if(dx>0){const r=ay/dx;if(r<.3)return;if(r<1.6)stiffArm(C,s);else juke(C,dx,dy)}
 else{const r=ay/Math.max(.01,-dx);if(r<.6)cutback(C);else if(r<1.8)pitch(C,s);else juke(C,dx,dy)}}
/* moves that take over the carrier's motion; returns true when it moved him */
function moveStep(C,dt,sp){const S=G.pl;
 if(C.spinT>0){C.spinT=Math.max(0,C.spinT-dt);const u=1-C.spinT/C.spin0;C.air=C.spinT>0?Math.sin(u*Math.PI)*2.5:0;
  if(Math.random()<.7){const an=u*12.57+rnd(-.3,.3);PT.push({x:C.x+Math.cos(an)*9,y:C.y+Math.sin(an)*3,z:1,vx:-Math.sin(an)*40+C.vx*.3,vy:Math.cos(an)*14,vz:rnd(10,30),l:.4,l0:.4,c:Math.random()<.5?'#e6dcc0':'#5fae4c',s:1,gr:1})}
  return false}
 if(C.hurT>0){C.hurT-=dt;const u=1-C.hurT/C.hur0;C.air=Math.max(0,Math.sin(clamp((u-.12)/.76,0,1)*Math.PI))*15;C.x+=(C.f||1)*sp*1.05*dt;C.vx=(C.f||1)*sp;C.vy*=.9;C.y+=C.vy*dt;C.ph+=.04;
  if(C.hurT<=0){C.hurT=0;C.air=0;dust(C.x,C.y,12,'#d8c9a0');grass(C.x,C.y,6);if(C.hurFail){C.hurFail=0;C.down=1;fx.push({t:'TRIPPED UP',x:C.x,y:C.y-28,l:.9,c:'#ff5a5a'});endPlay('tackle',C.x,null);sfx.hit();return true}}
  afterMove(C);return true}
 if(C.trkT>0){C.trkT=Math.max(0,C.trkT-dt);const v=sp*1.18;C.x+=(C.f||1)*v*dt;C.vx=(C.f||1)*v;C.vy*=.85;C.y+=C.vy*dt;C.ph+=v*dt/6;if(Math.random()<.45)grass(C.x-(C.f||1)*4,C.y,1);
  if(!C.trkHit){let d=C.trkD;if(!d||d.imm>0||d.flyT>0){d=null;for(const o of P.def){if(o.blk||o.imm>0||o.trip>0||o.flyT>0)continue;if(dst(o,C)<14&&(o.x-C.x)*(C.f||1)>-2){d=o;break}}}
   if(d&&dst(d,C)<14){C.trkHit=1;truckHit(C,d);if(S.done)return true}}
  afterMove(C);return true}
 return false}
/* a defender knocked off his feet: flies back, turns over, lands flat, stays down */
/* owner Dec 2: a real tackle. A defender launches at the carrier, wraps him up and the carrier is driven backwards (or forwards) to the turf, not a lone fall */
function tackleFx(C){if(!C||!P||!P.def||C.tkT!=null)return;
 const cand=P.def.filter(d=>d.side!==C.side&&d!==C&&d.tkC==null&&!(d.flyT>0)&&Math.hypot(d.x-C.x,d.y-C.y)<48).sort((a,b)=>dst(a,C)-dst(b,C));
 const d=cand[0];C.down=1;if(!d)return;
 const f=C.f||1,ahead=(d.x-C.x)*f>0;C.tkT=0;C.tkU=0;C.tkAng=(ahead?-1:1)*f*Math.PI*.5;C.vx=C.vy=0;
 const go=(t,delay)=>{const sg=C.x>=t.x?1:-1;t.tkC=C;t.tkA=-delay;t.tkS={x:t.x,y:t.y};t.tkX=C.x-sg*3;t.tkY=C.y+(t.y>C.y?2:-2);t.tkF=sg;t.f=sg;t.vx=t.vy=0};
 go(d,0);const e=cand.find(o=>o!==d&&dst(o,C)<24);if(e)go(e,.1)}
function runInStep(dt){const S=G.pl,C=S&&S.carrier;if(!C||!(C.rin>0)||C.tkT!=null)return;C.rin-=dt;const k=C.rin>.3?1:Math.max(.25,C.rin/.3),sp=Math.max(46,(C.spd||60)*.95)*k;
 C.f=C.rdir;C.x=C.rdir>0?Math.min(FL-16,C.x+sp*dt):Math.max(16,C.x-sp*dt);C.vx=sp*C.rdir;C.vy=0;C.ph+=dt*7;camT=C.x-190;if(C.rin<=0){C.rin=0;C.vx=0}}
function tkStep(p,dt){
 if(p.tkC){p.tkA+=dt;const u=clamp(p.tkA/.22,0,1);
  if(p.tkA<0){p.vx=p.vy=0;return true}
  p.f=p.tkF;p.x=p.tkS.x+(p.tkX-p.tkS.x)*u;p.y=p.tkS.y+(p.tkY-p.tkS.y)*u;p.rot=p.tkF*Math.PI*.5*u;p.air=Math.sin(u*Math.PI)*3;p.pose='reach';p.vx=p.vy=0;
  if(p.tkA>=.22){p.tkC=null;p.rot=0;p.air=0;p.pose=null;p.poseT=0;p.trip=1.3;dust(p.x,p.y,10,'#d8c9a0');grass(p.x,p.y,5);if(G)G.shk=Math.max(G.shk||0,.1)}
  return true}
 if(p.tkT!=null&&p.tkU<1){p.tkT+=dt;const u=clamp((p.tkT-.1)/.5,0,1),e=u*u*(3-2*u);p.rot=p.tkAng*e;p.air=Math.sin(e*Math.PI)*2;p.pose=null;p.vx=p.vy=0;
  if(u>=1){p.tkU=1;p.rot=0;p.air=0;dust(p.x,p.y,12,'#d8c9a0');grass(p.x,p.y,6)}else p.tkU=u;return true}
 return false}
function flyStep(p,dt){if(p.trip>0){p.trip-=dt;p.vx=p.vy=0}
 if(p.lungeT>0){p.lungeT-=dt;const u=clamp(1-p.lungeT/p.lunge0,0,1),f=p.f||-1;p.x+=f*75*dt;p.rot=u*Math.PI*.5*f;p.air=Math.sin(u*Math.PI)*3;p.vx=p.vy=0;p.pose='reach';
  if(p.lungeT<=0){p.lungeT=0;p.rot=0;p.air=0;p.pose=null;p.poseT=0;p.trip=1.1;dust(p.x,p.y,10,'#d8c9a0');grass(p.x,p.y,4)}return true}
 if(!(p.flyT>0))return false;p.flyT-=dt;const u=clamp(1-p.flyT/p.fly0,0,1);p.x+=p.fvx*dt*(1-u*.5);p.y=clamp(p.y+p.fvy*dt,3,FH-3);p.air=Math.sin(u*Math.PI)*14;p.rot=u*Math.PI*.5*(p.fvx>0?1:-1);p.vx=p.vy=0;p.pose='up';
 if(p.flyT<=0){p.flyT=0;p.air=0;p.rot=0;p.pose=null;p.poseT=0;p.trip=1.4;p.f=p.fvx>0?-1:1;dust(p.x,p.y,16,'#d8c9a0');grass(p.x,p.y,8);G.shk=Math.max(G.shk||0,.16)}return true}
/* particles: dust, grass and the hit flash (field coordinates, z = height) */
let PT=[];
function dust(x,y,n,c){for(let i=0;i<n;i++)PT.push({x:x+rnd(-4,4),y:y+rnd(-2,2),z:rnd(0,2),vx:rnd(-34,34),vy:rnd(-12,12),vz:rnd(8,34),l:rnd(.3,.6),l0:.6,c:Math.random()<.5?c:'#efe6cf',s:Math.random()<.4?2:1,gr:1})}
function grass(x,y,n){for(let i=0;i<n;i++)PT.push({x:x+rnd(-3,3),y:y+rnd(-2,2),z:1,vx:rnd(-40,10),vy:rnd(-10,10),vz:rnd(30,70),l:rnd(.35,.6),l0:.6,c:Math.random()<.5?'#3f8f3a':'#6fbf55',s:1,gr:1})}
function burst(x,y,z){for(let i=0;i<18;i++){const a=i/18*6.283,v=rnd(60,120);PT.push({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.35,vz:Math.sin(a)*v*.8,l:.32,l0:.32,c:i%3?'#fff':'#ffd23f',s:2,gr:0})}PT.push({ring:1,x,y,z,l:.3,l0:.3},{star:1,x,y,z,l:.16,l0:.16})}
function stepPT(dt){if(!PT.length)return;for(const q of PT){q.l-=dt;if(q.ring||q.star)continue;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=1-2*dt;q.z+=q.vz*dt;q.vz-=(q.gr?240:60)*dt;if(q.z<0){q.z=0;q.vz*=-.3;q.vx*=.5}}PT=PT.filter(q=>q.l>0)}
function drawPT(){for(const q of PT){const sx=Math.round(q.x-camX),sy=Math.round(FT+q.y-q.z),a=clamp(q.l/q.l0,0,1);
  if(q.ring){const r=(1-a)*20+4;g.strokeStyle='rgba(255,236,170,'+a.toFixed(2)+')';g.lineWidth=2;g.beginPath();g.ellipse(sx+.5,sy+.5,r,r*.6,0,0,7);g.stroke();continue}
  if(q.star){const r=6+(1-a)*6;g.fillStyle='rgba(255,255,255,'+a.toFixed(2)+')';g.beginPath();for(let i=0;i<8;i++){const an=i/8*6.283,rr=i%2?r*.35:r;g.lineTo(sx+Math.cos(an)*rr,sy+Math.sin(an)*rr)}g.closePath();g.fill();continue}
  g.globalAlpha=a;g.fillStyle=q.c;g.fillRect(sx,sy,q.s,q.s);g.globalAlpha=1}}
