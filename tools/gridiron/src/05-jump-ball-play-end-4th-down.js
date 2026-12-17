/* ================= owner Nov 27: jump ball ================= */
/* a deep ball (0.9 s+ in the air) with a defender near where it comes down goes to slow motion. A marker sweeps a bar; tap with it in the green.
   The green is wider for a better JUMP BALL rating. Green: good chance he catches it. Anything else (or no tap): 25% interception, 75% broken up */
function jbCheck(S){const b=S.ball;if(!b||b.done||b.drop||S.jb||S.jbNo||G.vs)return;const left=b.T-b.t;if(b.T<.9||left>.62||left<.3)return;S.jbNo=1;
 let r=null,rd=30;P.rc.forEach(o=>{if(o.down||o.dcT>0)return;const pp=predict(o,left),d=Math.min(Math.hypot(o.x-b.tx,o.y-b.ty),Math.hypot(pp.x-b.tx,pp.y-b.ty));if(d<rd){rd=d;r=o}});if(!r)return;
 let d=null,dd=40;P.def.forEach(o=>{if(o.imm>0||o.blk||o.trip>0||o.flyT>0)return;const q=Math.hypot(o.x-b.tx,o.y-b.ty);if(q<dd){dd=q;d=o}});if(!d)return;
 const jb=r.q&&r.q.jb!=null?r.q.jb:.5,w=.04+.08*jb,ym=(.24+.14*jb-w)/2,c=rnd(.25+w/2+ym,.75-w/2-ym);
 S.jb={r,d,pos:0,dir:1,g0:c-w/2,g1:c+w/2,y0:c-w/2-ym,y1:c+w/2+ym,res:null,sp:1.4,jb:Math.round(AMIN+jb*(AMAX-AMIN))};G.slow=.2;sfx.whistle()}
function jbStep(rdt){const J=G&&G.phase==='play'&&G.pl&&G.pl.jb;if(!J)return;if(!J.res){J.pos+=J.dir*J.sp*rdt;if(J.pos>=1){J.pos=1;J.dir=-1}if(J.pos<=0){J.pos=0;J.dir=1}}else J.rt=(J.rt||0)+rdt}
function jbTap(){const J=G.pl.jb;if(!J||J.res)return;J.res=J.pos>=J.g0&&J.pos<=J.g1?'hit':J.pos>=J.y0&&J.pos<=J.y1?'near':'miss';J.rt=0;G.slow=.4;if(J.res==='hit')sfx.catch();else sfx.tap()}
function drawJB(){const S=G.pl,J=S&&S.jb;if(!J||!S.ball)return;if(S.ball.done&&(J.rt||0)>.7)return;
 const live=!S.ball.done;
 if(live){g.save();const gr=g.createRadialGradient(W/2,H/2,H*.22,W/2,H/2,H*.95);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(4,10,26,.78)');g.fillStyle=gr;g.fillRect(0,0,W,H);g.restore();
  const b=S.ball,tx=Math.round(b.tx-camX),ty=Math.round(FT+b.ty),pu=Math.sin(tNow*10);
  g.strokeStyle='rgba(255,225,74,'+(.55+.35*pu).toFixed(2)+')';g.lineWidth=1.5;g.beginPath();g.ellipse(tx+.5,ty+.5,13+2*pu,5+pu*.8,0,0,7);g.stroke();
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.ellipse(tx+.5,ty+.5,7,2.6,0,0,7);g.stroke();
  txt('SLOW-MO',W-8,26,'rgba(255,255,255,'+(.6+.3*pu).toFixed(2)+')',1,'r',true)}
 const bw=190,bh=10,bx=Math.round(W/2-bw/2),by=(FT+S.ball.ty>H/2)?34:H-42;/* owner Nov 27: ball lands low on the screen = bar at the top, high = bar at the bottom, so it never covers the play */
 panel(bx-8,by-20,bw+16,bh+30,'rgba(8,13,24,.92)');
 const t=!J.res?'JUMP BALL!  TAP IN THE GREEN':J.res==='hit'?'PERFECT TIMING!':J.res==='near'?'CLOSE!':'MISTIMED';
 txt(t,W/2,by-15,!J.res?'#ffe14a':J.res==='hit'?'#7dff7d':J.res==='near'?'#ffd23a':'#ff6b6b',1,'c');
 txt(String(J.r.name).toUpperCase().slice(0,16)+'  JUMP BALL '+J.jb,W/2,by+bh+3,'#9fb7a0',1,'c',true);
 rect(bx-1,by-1,bw+2,bh+2,'#000');rect(bx,by,bw,bh,'#5a1d24');rect(bx,by,bw,2,'#7a2a33');
 const gx=Math.round(bx+J.g0*bw),gw=Math.max(3,Math.round((J.g1-J.g0)*bw)),pul=!J.res?.75+.25*Math.sin(tNow*14):1;
 {const yx=Math.round(bx+J.y0*bw),yw=Math.round((J.y1-J.y0)*bw);rect(yx,by,yw,bh,'#e8b923');rect(yx,by,yw,2,'#ffe98a');rect(yx,by+bh-2,yw,2,'#a67c0c')}
 rect(gx,by,gw,bh,'rgba(61,220,90,'+pul.toFixed(2)+')');rect(gx,by,gw,2,'#b6ffc4');rect(gx,by+bh-2,gw,2,'#1f8a3a');
 for(let i=1;i<10;i++)rect(bx+Math.round(bw*i/10),by+bh-3,1,3,'rgba(0,0,0,.35)');
 const mx=Math.round(bx+J.pos*bw);rect(mx-2,by-5,5,bh+10,'#000');rect(mx-1,by-4,3,bh+8,J.res==='hit'?'#7dff7d':J.res==='near'?'#ffd23a':J.res==='miss'?'#ff6b6b':'#fff')}
/* throw it backwards and the QB tucks it and runs */
function scramble(keep){const S=G.pl,Q=P.qb;if(!S||S.thrown||S.done||S.carrier||S.t<S.snapT)return;S.carrier=Q;Q.ball=true;Q.manual=false;Q.rt=[];Q.ri=0;Q.spd=(60+32*Q.q.spd)*SPD*.8;Q.f=1;S.qbRan=true;dbScr();if(!keep){ptr.sx=ptr.x;ptr.sy=ptr.y}ptr.t0=performance.now();/* owner Nov 26: he takes off right away, even mid-drop from under center (no backpedal first) */Q.vx=Q.spd*.45;Q.vy=0;Q.cs=.2;Q.imm=Math.max(Q.imm||0,.35);fx.push({t:'SCRAMBLE!',x:Q.x,y:Q.y-26,l:.7,c:'#fff'});P.def.forEach(d=>d.fr=Math.min(d.fr,S.t+.12))/* owner Dec 4: scrambles nerfed (slower, less room, faster reaction). owner Dec 2: a scramble no longer gets him tackled the instant he takes off: a beat of room, and defenders react a moment later */}
/* the throw: you aim. The ball flies to the spot you tap (or drag to and release); whoever is there when it lands can catch it */
/* owner Dec 1: while holding the pull-back, each extra-finger tap (computer: B / L) swaps BULLET (flat preview + flat throw) and LOB (high arc), preview shows the arc.
   owner Nov 29: BULLET PASS: hold the pull-back and tap anywhere on the screen with a second finger (v850: any spot; it used to be the left half only) (computer: press B while pulling): a low, fast, flat throw, a little less accurate */
function throwAt(wx,wy,lob,bul){
 const S=G.pl,Q=P.qb;if(!S||S.thrown||S.done||S.carrier||S.tos||S.t<S.snapT+.15||(S.paE&&S.t<S.paE))return;
 S.thrown=true;G.st.att++;psAdd(P.qb.name,'QB','att');
 const zq=zoneOn(Q),bs=(138+92*Q.q.arm)*(lob?.8:1)*(bul?1.75:1)*(zq?1.12:1),near=P.dl.some(d=>d.fr<S.t&&dst(d,Q)<40),poise=near&&hasSS(Q,'QB');if(poise)ssPop(Q,'POCKET POISE');
 const er=(1.5+(1-Q.q.acc)*11+(near&&!poise?4:0)+(lob?2:0)+(bul?2.5:0))*(zq?.25:1),an=rnd(0,6.283),rr=Math.sqrt(Math.random())*er;
 const tx=clamp(wx+Math.cos(an)*rr,2,FL-2),ty=clamp(wy+Math.sin(an)*rr*.8,2,FH-2);
 const d=Math.hypot(tx-Q.x,ty-Q.y),T=Math.max(.3,d/bs);
 Q.thrT=.36;Q.f=1;S.ball={x:Q.x,y:Q.y,z:8,fx:Q.x,fy:Q.y,tx,ty,T,t:0,lob:!!lob,h:lob?26+d*.16:bul?3+d*.012:8+d*.08};S.land={x:tx,y:ty};
 /* owner Nov 25: how good was the throw? miss = distance from where the nearest receiver would be when it lands; under = how far it lands BEHIND him on his route (underthrown) */
 {let bm=1e9,bu=0,br=null;P.rc.forEach(r=>{if(r.blkr)return;const pp=predict(r,T),ox=tx-pp.x,oy=ty-pp.y,m=Math.hypot(ox,oy);if(m<bm){bm=m;br=r;const vx=pp.x-r.x,vy=pp.y-r.y,vl=Math.hypot(vx,vy);bu=vl>4?Math.max(0,-(ox*vx+oy*vy)/vl):0;S.over=vl>4?Math.max(0,(ox*vx+oy*vy)/vl):0}});S.miss=bm;S.under=bu;S.air=(tx-G.los)/YD;S.tgK=br&&br.key;dbThrow(S.air,br)}
 Q.throwA=.3;Q.f=tx>=Q.x?1:-1;sfx.throw()}
function throwTo(r,lob){const Q=P.qb;let T=.6,pp={x:r.x,y:r.y};for(let i=0;i<3;i++){const d=Math.hypot(pp.x-Q.x,pp.y-Q.y);T=Math.max(.3,d/((138+92*Q.q.arm)*(lob?.8:1)*(zoneOn(Q)?1.12:1)));pp=predict(r,T)}throwAt(pp.x,pp.y,lob)}
function predict(r,T){let x=r.x,y=r.y,left=r.spd*T,i=r.ri;while(left>0&&i<r.rt.length){const w=r.rt[i],d=Math.hypot(w.x-x,w.y-y);if(d<=left){x=w.x;y=w.y;left-=d;i++}else{x+=(w.x-x)/d*left;y+=(w.y-y)/d*left;left=0}}if(left>0&&r.ext){const lim=r.dx<-.25?46:r.dx<.45?64:1e9,go=Math.min(left,Math.max(0,lim-(r.eu||0)));x=Math.min(FL-8,x+r.dx*go);y=clamp(y+r.dy*go,5,FH-5)}return{x,y}}
function resolveCatch(){
 const S=G.pl,b=S.ball;b.done=true;
 let r=null,dT=18.9;/* owner Dec 2: catch radius +5% (was 18) */P.rc.forEach(o=>{if(o.blkr)return;const d=Math.hypot(o.x-b.tx,o.y-b.ty);if(d<dT){dT=d;r=o}});
 const mi=Math.max(0,(S.miss||0)-((r0=>r0&&r0.jmpT>0)(S.tgt)?10:0)),un=Math.min(30,S.under||0),sd=Math.sqrt(Math.max(0,mi*mi-un*un)),onT=mi<9,dR=24+Math.min(12,un*.45);
 const cands=P.def.filter(d=>d.imm<=0&&Math.hypot(d.x-b.tx,d.y-b.ty)<dR);cands.forEach(c=>{c.sc=25+c.a*28+rnd(0,26)-Math.max(0,Math.hypot(c.x-b.tx,c.y-b.ty)-8)*1.3+un*.45-sd*.35});
 let who=null,kind='inc';
 if(S.jb&&S.jb.r){const J=S.jb,jr=J.r;if(!J.res)J.res='miss';J.rt=J.rt||0;G.slow=0;r=jr;dT=0;jr.x=b.tx-3;jr.y=b.ty;
  /* owner Nov 27: odds by zone, all weighted by his JUMP BALL (t 0..1, average .5): green 85% catch / 15 pbu; yellow 15 catch / 35 int / 50 pbu; red (or no tap) 50 int / 50 pbu */
  {const t=clamp(jr.q&&jr.q.jb!=null?jr.q.jb:.5,0,1),z=J.res,zw=zoneOn(jr)&&jr.ab.sl==='WR',pc=zw?(z==='miss'?.5:.92):z==='hit'?(t<.5?.65+.40*t:.80+.10*t):z==='near'?.05+.20*t:0,pi=J.d?(z==='near'?.22-.16*t:z==='miss'?.40-.22*t:0):0,u=Math.random();
   if(u<pc){who=jr;kind='catch';if(J.d)J.d.imm=.6;fx.push({t:'MOSSED HIM!',x:jr.x,y:jr.y-40,l:1.1,c:'#ffe14a'})}else if(u<pc+pi){who=J.d;kind='int'}else kind='pbu'}}
 else if(r){/* SUPERSTAR: DEEP THREAT (WR, ball 20+ yards past the line), SAFETY VALVE (TE, 3rd/4th down). X-FACTOR: SKY HIGH (WR in the zone) */
  const deep=hasSS(r,'WR')&&(b.tx-G.los)/YD>=20,valve=hasSS(r,'TE')&&G.down>=3,sky=zoneOn(r)&&r.ab.sl==='WR',ab=(deep?12:0)+(valve?10:0)+(sky?28:0);
  /* owner Dec 3 FIX: judge the throw by where the receiver actually got to the ball (dT), not only by the straight-line prediction (mi). A ball that lands behind him but that he comes back and gets (dT small) was being dropped 22% of the time with nobody near him. Only the no-defender case is changed; contested balls still pay for the miss */
  const onT2=onT||dT<5,mq=Math.min(mi,dT+9);
  const rs=(onT?67:50)+r.q.cat*28+rnd(0,22)-dT*.5-Math.max(0,mi-9)*.55+ab;
  if(cands.length){const best=cands.reduce((a,c)=>(!a||c.sc>a.sc)?c:a,null),ds=best.sc;
   if(ds>rs+6){who=best;kind='int'}else if(ds>rs-8){kind='pbu'}else{who=r;kind='catch'}}
  else{const pc=(onT2&&dT<9?clamp(.93+.06*r.q.cat,0,.99):clamp(.8+.15*r.q.cat-dT*.03-Math.max(0,mq-9)*.024,.1,.95))+(ab?.1:0);if(Math.random()<pc){who=r;kind='catch'}else kind='drop'}
  if(kind==='catch'&&ab){if(sky)fx.push({t:'X-FACTOR: SKY HIGH',x:r.x,y:r.y-40,l:1,c:'#ff9a3f'});else ssPop(r,deep?'DEEP THREAT':'SAFETY VALVE')}}
 else if(cands.length){const best=cands.reduce((a,c)=>(!a||dst(c,{x:b.tx,y:b.ty})<dst(a,{x:b.tx,y:b.ty}))?c:a,null);if(Math.random()<.4+best.a*.2-Math.max(0,dst(best,{x:b.tx,y:b.ty})-8)*.02){who=best;kind='int'}}
 /* zones: completions build the QB's streak; an incompletion or pick ends it. A drop / PBU / pick on a WR knocks him out; a drop knocks out a TE */
 if(kind==='catch')zoneAdd(P.qb);else{zoneOut(P.qb,kind==='int'?'INTERCEPTION':'INCOMPLETE');const tg=r||(S.jb&&S.jb.r);if(tg&&tg.ab&&(tg.ab.sl==='WR'||(tg.ab.sl==='TE'&&kind==='drop')))zoneOut(tg,kind==='int'?'PICKED OFF':kind==='drop'?'DROPPED IT':'BROKEN UP')}
 if(r&&kind!=='catch'&&dT>10&&kind!=='int'){r.dcT=.5;r.dcF={x:r.x,y:r.y};r.dcB={x:b.tx,y:b.ty};r.f=b.tx>=r.x?1:-1}
 if(kind==='catch'){ptr.sx=ptr.x;ptr.sy=ptr.y;ptr.t0=performance.now();S.carrier=who;who.ball=true;who.manual=false;who.rt=[];who.ri=0;who.spd=(who.key==='rb'?64+32*who.q.spd:60+32*who.q.spd)*SPD*1.0;who.f=1;G.st.cmp++;psAdd(P.qb.name,'QB','cmp');psAdd(who.name,posL(who),'rec');S.catchX=who.x;P.def.forEach(d=>d.fr=Math.min(d.fr,S.t));sfx.catch();
  if(G.pl.pl.sc){P.def.forEach(d=>{if(d.role==='dl'||d.role==='lb')d.fr=S.t})}
  /* diving catch (owner, Nov 25): a ball just out of reach is caught at full stretch; he lands with it and the play is over there */
  if(dT>10){who.dcT=.5;who.dcF={x:who.x,y:who.y};who.dcB={x:b.tx,y:b.ty};who.f=b.tx>=who.x?1:-1;S.dcatch=who;fx.push({t:'DIVING CATCH!',x:who.x,y:who.y-26,l:.9,c:'#ffe14a'});return}
  /* owner Nov 25: catch animations: one-handed (stretching for an off throw, or a sure-handed catcher showing off), high-point leap on deep/lofted balls, else hands out */
  /* owner Nov 25: hands out for a normal catch; a jump catch is started before the ball arrives (stepPlay) so he catches it at the top */
  if(!(who.jmpT>0)){who.pose='reach';who.poseT=.26;who.poseT0=.26}
  fx.push({t:'CAUGHT',x:who.x,y:who.y-24,l:.6,c:'#7dff7d'});
  /* a defender already on him gets him down right away */
  const cl=P.def.filter(d=>d.imm<=0&&dst(d,who)<13);if(cl.length&&Math.random()<.88){who.down=1;endPlay('tackle',who.x,null);sfx.hit()}}
 else if(kind==='int'){who.ball=true;G.st.it++;psAdd(P.qb.name,'QB','int');sfx.bad();S.pick={p:who,t:0};who.imm=0;who.slow=0;fx.push({t:'INTERCEPTED!',x:who.x,y:who.y-28,l:1.2,c:'#ff5a5a'});P.def.forEach(d=>{d.blk=null});P.off.forEach(o=>{o.eng=null;o.tg=null;o.down=0;o.dcT=0;o.pose=null})}
 else{S.ball.drop=true;endPlay('inc',G.los,kind==='pbu'?'BROKEN UP':'INCOMPLETE')}}

/* a receiver runs his route at one steady speed, then keeps going the way he was headed until the ball is thrown */
function runRoute(r,dt){
 let left=r.spd*dt,moved=false;
 while(left>0&&r.ri<r.rt.length){const w=r.rt[r.ri],dx=w.x-r.x,dy=w.y-r.y,l=Math.hypot(dx,dy);moved=true;
  if(l<=left){r.x=w.x;r.y=w.y;left-=l;r.ri++}
  else{r.x+=dx/l*left;r.y+=dy/l*left;r.dx=dx/l;r.dy=dy/l;left=0}}
 if(left>0&&r.ext){const lim=r.dx<-.25?46:r.dx<.45?64:1e9,used=r.eu||0,go=Math.min(left,Math.max(0,lim-used));if(go>0){r.eu=used+go;r.x=Math.min(FL-8,r.x+r.dx*go);r.y=clamp(r.y+r.dy*go,5,FH-5);moved=true}else{/* settle in the zone */r.sw=(r.sw||0)+dt;const w=Math.sin(r.sw*1.6)*6*dt;r.y=clamp(r.y+w,5,FH-5);r.vx=0;r.vy=w/dt;r.ph+=.02;return}}
 if(moved){r.vx=r.dx*r.spd;r.vy=r.dy*r.spd;r.ph+=r.spd*dt/7;if(Math.abs(r.dx)>.2)r.f=r.dx>0?1:-1}else{r.vx=0;r.vy=0}}
function stepPlay(dt){
 const S=G.pl;if(!S||S.done&&!S.ball)return;
 if(S.pl.k==='ret')return retStep(dt);
 if(S.done){S.end-=dt;stepAnim(dt);return}
 if(S.pick)return pickStep(dt);
 S.t+=dt;const t=S.t,Q=P.qb,sn=t>=S.snapT,pass=S.pl.k==='pass'||S.pl.draw;
 const C=S.carrier;
 if(S.mo&&!sn)moStep(S,dt);
 /* offense: routes */
 if(sn){P.rc.forEach(r=>{if(r===C||r.dcT>0||r.down)return;
   if(S.jb&&r===S.jb.r&&S.ball&&!S.ball.done){moveTo(r,S.ball.tx-4,S.ball.ty,r.spd,dt);return}
   if(S.pl.k==='run'&&r===S.bc&&!S.handed){if(S.pl.draw||S.penOn){r.vx=r.vy=0;return}/* owner Dec 3: on a draw the back stays put (fake pass block) until he gets the ball; he used to start his route 1.1 s early and the whole defense was behind him */const w=r.rt[Math.min(r.ri,r.rt.length-1)];if(w){moveTo(r,w.x,w.y,r.spd,dt);if(dst(r,w)<4&&r.ri<r.rt.length-1)r.ri++}return}
   const bl=S.ball&&!S.ball.done&&!S.ball.drop;
   if(bl&&S.tgt===undefined){/* owner Nov 25: the receiver who can get there soonest reads the ball (a bad throw included), at his normal speed */const left=Math.max(.05,S.ball.T-S.ball.t);let bd=1e9,bt=null;P.rc.forEach(o=>{if(o.key==='rb'&&o.blk)return;const d=Math.hypot(o.x-S.land.x,o.y-S.land.y),need=d/Math.max(1,o.spd)-left;if(d<90&&need<bd){bd=need;bt=o}});S.tgt=bt}
   if(bl&&S.tgt===r){moveTo(r,S.land.x,S.land.y,r.spd,dt);r.ph+=.05;return}
   /* owner Nov 24: once the ball is thrown (or caught) everyone else turns into a blocker for the catch / the carrier */
   if(S.thrown&&(bl||(C&&C!==P.qb))){blockStep(r,C&&C!==P.qb?C:{x:S.land.x,y:S.land.y},dt);r.ph+=.05;return}
   /* owner Nov 26: when the QB scrambles everyone turns to block for him */
   if(C===P.qb&&S.qbRan&&S.pl.tr==='option'&&r.key==='rb'){/* the pitch man trails the QB */const sd=Math.sign((C.rt[C.rt.length-1]||C).y-C.y0)||1;moveTo(r,C.x-10,clamp(C.y+30*sd,6,FH-6),r.spd*1.1,dt);r.ph+=.1;return}
   if(C===P.qb&&S.qbRan){blockStep(r,C,dt,160,true);r.ph+=.05;return}
   if(r.blkr&&!S.thrown){bkStep(r,S,dt);r.ph+=.05;return}
   runRoute(r,dt)});rcSep()}
/* owner Dec 2: receivers never stack on top of each other: any two skill players closer than 15 px are eased apart */
function rcSep(){const L=P.rc;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.eng||b.eng||a.down||b.down)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=15)continue;if(d<.5){dx=i%2?1:-1;dy=.6;d=1}const k=(15-d)*.18/d;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k;a.y=clamp(a.y,4,FH-4);b.y=clamp(b.y,4,FH-4)}}
 /* handoff */
 if(S.pl.k==='run'&&!S.handed&&t>=S.snapT+S.hoT&&!S.thrown&&!PBTOSS[S.pl.tr]){S.handed=true;ptr.sx=ptr.x;ptr.sy=ptr.y;const rb=S.bc;if(S.pl.tr==='reverse')S.lock=rb;S.carrier=rb;rb.ball=true;rb.manual=false;rb.spd=(64+32*rb.q.spd)*SPD*1.0;G.pl.runF=true;P.def.forEach(d=>{d.fr=Math.min(d.fr,t+(d.role==='dl'?rnd(.15,.45):rnd(.05,.35)))});fx.push({t:'HANDOFF',x:rb.x,y:rb.y-24,l:.5,c:'#fff'})}
 trickStep(S,t,dt);
 /* QB: he only drops back (Retro Bowl style); you cannot move him */
 if(!S.carrier&&!S.thrown&&sn){const dropX=G.los-60;if(!S.sg&&t<S.snapT+1.4&&Q.x>dropX){Q.x-=44*dt;Q.vx=-44;Q.ph+=.12}else{Q.vx*=.8;Q.vy*=.8}}
 if(Q.throwA>0)Q.throwA-=dt;
 /* dives: lunge to the ball in 0.2 s, then lie there */
 P.rc.forEach(o=>{if(!(o.dcT>0))return;const u0=clamp(1-(o.dcT-.1)/.4,0,1),u=1-(1-u0)*(1-u0);if(o.dcF){o.x=o.dcF.x+(o.dcB.x-o.dcF.x)*u;o.y=o.dcF.y+(o.dcB.y-o.dcF.y)*u}o.vx=o.vy=0;o.dcT-=dt;if(o.dcT<=0){o.dcT=0;o.down=1;if(S.dcatch===o&&!S.done){S.dcatch=null;endPlay('tackle',o.x,'DIVING CATCH')}}});
 /* the carrier */
 if(S.carrier&&!S.done&&!(S.carrier.dcT>0)){if(S.lock===S.carrier)lockMove(S.carrier,dt);else carrierMove(S.carrier,dt)}
 /* OL: hold the line, shuffle a little */
 const OLP=[0,1,-1,2,3];
 /* owner Nov 25: once someone other than the QB has the ball past the line (a catch, or a run that broke through), the linemen let go and go find someone to block */
 const olFree=C&&((C!==P.qb&&(S.catchX!==undefined||C.x>G.los+2*YD))||(C===P.qb&&S.qbRan));
 if(olFree&&!S.olRel){S.olRel=1;P.dl.forEach(d=>{if(d.fr>t)d.fr=t+.25})}
 P.ol.forEach((o,i)=>{if(o.bp&&sn&&!olFree){if(!o.spd||o.spd<40*SPD)o.spd=(54+16*(o.q&&o.q.spd||.4))*SPD;bkStep(o,S,dt);o.ph+=.05;return}if(olFree){if(!o.spd||o.spd<40*SPD)o.spd=(54+16*(o.q&&o.q.spd||.4))*SPD;blockStep(o,C,dt,170,true);o.ph+=.05;return}const d=P.dl[OLP[i]];if(S.pl.k==='pass'&&sn&&d){const px=o.x,py=o.y;if(d.fr>t&&!S.carrier){o.x+=(d.x-9-o.x)*Math.min(1,7*dt);o.y+=(d.y-o.y)*Math.min(1,5*dt)}else{o.x+=(o.x0-3-o.x)*0;}o.vx=(o.x-px)/dt;o.vy=(o.y-py)/dt;o.f=1;return}
  o.vx=0;o.vy=0;const adv=S.pl.k==='run'&&sn?Math.min(14,(t-S.snapT)*14):Math.min(2,(t-S.snapT)*3);o.x=o.x0+(sn?adv:0);if(sn)o.y=o.y0+(i-2)*Math.min(3,Math.max(0,t-S.snapT)*4)})
 stepDef(dt);
 /* the ball in the air */
 if(S.ball&&!S.ball.done&&!S.ball.drop&&S.tgt&&!S.tgt.jmpT&&!S.jb){const b=S.ball,r=S.tgt,left=b.T-b.t,dd=dst(r,{x:b.tx,y:b.ty});
  /* owner Nov 25: jump ONLY when needed: the throw is a little over his head (5-16 px past him) and he is still short of the spot */
  const dp=(b.tx-G.los)/YD;/* owner Dec 2: only intermediate throws (8-24 yds) get a jump; go routes are run under, short ones caught on the move */if((S.over||0)>=5&&(S.over||0)<=16&&left<=.27&&left>0&&dd>4&&dd<18&&dp>=8&&dp<=24){r.jmpT=.54;r.jmp0=.54;r.jreach=1}}
 jbCheck(S);if(S.jb&&S.ball&&!S.ball.done){const J=S.jb,left=S.ball.T-S.ball.t;if(left<=.3&&!J.jumped){J.jumped=1;[J.r,J.d].forEach(q=>{if(q&&!(q.jmpT>0)){q.jmpT=q.jmp0=.56}})}}
 if(S.ball&&!S.ball.done&&!S.ball.drop){const b=S.ball;b.t+=dt;const u=Math.min(1,b.t/b.T);b.x=b.fx+(b.tx-b.fx)*u;b.y=b.fy+(b.ty-b.fy)*u;b.z=8+Math.sin(u*Math.PI)*b.h;if(u>=1)resolveCatch()}
 /* sacks and tackles */
 if(!S.done){
  if(!S.carrier&&!S.thrown&&!S.tos){for(const d of P.def){if(d.fr>t||d.imm>0)continue;if(dst(d,Q)<9){if(Math.random()<.78){S.carrier=null;G.st.sk++;endPlay(Math.random()<.035?'fumble':'sack',Q.x,'SACKED!');sfx.hit();Q.down=1;d.vx=0;break}else{d.imm=.5}}}}
  else if(S.carrier&&!S.done&&!(S.carrier.dcT>0)){tackles(dt)}}
 /* camera */
 if(S.carrier)camT=S.carrier.x-190;else if(S.ball&&!S.ball.done)camT=Math.max(G.los-170,Math.min(S.land.x-230,S.ball.x-200));else if(!S.thrown)camT=G.los-170;
 stepAnim(dt)}

/* owner Nov 28: fumbles about half as common; after a handoff the defense (unblocked DL too) reacts within half a second, no free run */
function tackles(dt){const S=G.pl,C=S.carrier;if(C.imm>0)return;
 let near=P.def.filter(d=>dst(d,C)<((S.pl.k==='run'||S.qbRan)?9.5:11)&&d.imm<=0&&!d.blk&&d.fr<=S.t);if(!near.length)return;
 for(const d of near){d.tk-=dt;if(d.tk>0)continue;d.tk=.5;
  const gl=hasSS(C,'RB')&&C.x>=GOAL-20*YD,wb=zoneOn(C)&&C.ab.sl==='TE',bz=zoneOn(C)&&C.ab.sl==='RB'&&!S.bzUsed;
  let p=clamp(((S.pl.k==='run'||S.qbRan)?.43+RUNT.tk[CFG.lvl|0]:.5)+(d.a-(C.q&&C.q.str!=null?C.q.str*.8+C.q.spd*.2:C.a))*.3+(near.length-1)*.12+(C.dive>0?.2:0)+(C.exp>0?.25:0)+(d.pen?.3:0)-(gl?.14:0),.1,.9);
  if(wb)p*=.5;if(bz){p=0;S.bzUsed=1}
  if(Math.random()<p){C.down=1;endPlay(Math.random()<.008+(near.length>1?.012:0)?'fumble':'tackle',C.x,null);sfx.hit();return}
  else{C.imm=.4;C.slow=.35;d.imm=.6;d.slow=.5;fx.push({t:'BROKE IT!',x:C.x,y:C.y-24,l:.7,c:'#ffb84a'});sfx.tap();if(bz)fx.push({t:'X-FACTOR: BULLDOZER',x:C.x,y:C.y-36,l:.9,c:'#ff9a3f'});else if(wb)fx.push({t:'X-FACTOR: WRECKING BALL',x:C.x,y:C.y-36,l:.9,c:'#ff9a3f'});else if(gl)ssPop(C,'GOAL LINE BACK');if(C.ab&&C.ab.sl==='TE')zoneAdd(C);return}}}

/* owner Nov 25: after an interception you watch the return. The defender runs for your end zone, his teammates block,
   your whole team (QB too) chases him. Tackled: their ball there. Reaches the end zone: pick six (+7). Out of bounds: their ball there. */
function pickStep(dt){const S=G.pl,K=S.pick,I=K.p;K.t+=dt;S.t+=dt;
 let ay=0;P.off.forEach(o=>{if(o.blkd>0)return;const dd=dst(o,I);if(dd<70&&o.x<I.x+20){ay+=(I.y-o.y)/Math.max(8,dd)*(70-dd)/35}});
 if(I.y<30)ay+=1.4*(30-I.y)/30;if(I.y>FH-30)ay-=1.4*(I.y-FH+30)/30;
 const L=Math.hypot(1,ay),isp=I.spd*1.05*(I.slow>0?.55:1);I.vx=-isp/L;I.vy=isp*ay/L;I.x+=I.vx*dt;I.y+=I.vy*dt;I.f=-1;I.ph+=.14;if(I.slow>0)I.slow-=dt;
 P.def.forEach(d=>{if(d===I)return;if(d.imm>0)d.imm-=dt;let best=null,bd=1e9;P.off.forEach(o=>{if(o.blkd>0&&o.blkBy!==d)return;const q=dst(o,I)+dst(o,d)*.8;if(dst(o,I)<150&&q<bd){bd=q;best=o}});
  if(best){moveTo(d,best.x+(best.x<I.x?6:-6),best.y,d.spd*1.05,dt);d.f=d.vx>=0?1:-1;if(dst(d,best)<11&&!(best.blkd>0)&&Math.random()<dt*3){best.blkd=.8;best.blkBy=d}}
  else moveTo(d,I.x+18,I.y+(d.y>I.y?22:-22),d.spd,dt)});
 P.off.forEach(o=>{if(!S.pick)return;if(K.t<.6){o.vx*=.85;o.vy*=.85;return}/* a beat to react to the pick */if(o.blkd>0){o.blkd-=dt;o.vx*=.5;o.vy*=.5;return}const sp=(o.spd||40*SPD)*(o.role==='ol'?1.15:1.35),lt=clamp(dst(o,I)/Math.max(1,sp),0,.7);
  moveTo(o,I.x+I.vx*lt,I.y+I.vy*lt,sp,dt);o.f=o.vx>=0?1:-1;o.ph+=.05;
  if(dst(o,I)<10&&(o.tk=(o.tk||0)-dt)<=0){o.tk=.45;if(Math.random()<(o.role==='ol'?.3:.45)){I.down=1;sfx.hit();S.pick=null;S.carrier=null;endPlay('int',I.x,'INTERCEPTED!')}else{I.slow=.3;fx.push({t:'MISSED!',x:I.x,y:I.y-24,l:.6,c:'#ffb84a'})}}});
 if(!S.pick)return;
 if(I.x<=EZ){S.pick=null;endPlay('pick6',EZ+4,'PICK SIX!');return}
 I.y=clamp(I.y,4,FH-4);
 camT=I.x-300;stepAnim(dt)}
function stepDef(dt){
 const S=G.pl,t=S.t,C=S.carrier,Q=P.qb,sn=t>=S.snapT;
 P.def.forEach(d=>{
  if(d.imm>0){d.imm-=dt;d.vx*=.8;d.vy*=.8}
  if(d.flyT>0||d.trip>0||d.lungeT>0)return;
  if(S.jb&&d===S.jb.d&&S.ball&&!S.ball.done){moveTo(d,S.ball.tx+5,S.ball.ty+3,d.spd*1.1,dt);return}
  if(d.slow>0)d.slow-=dt;
  let sp=d.spd*(d.slow>0?.5:1)*(d.blk?.22:1);
  if(!sn){if(S.mo)moDef(S,d,dt);return}
  if(!S.shTrig&&S.pl.k!=='ret')dbShiftGo(S);/* snapped before they called it: call it now */
  if(d.shf&&d.shf.x0!=null)return;/* mid-shift: dbShiftTick moves him */
  d.tt-=dt;
  let tx,ty;const _o={};
  const ballIn=S.ball&&!S.ball.done&&!S.ball.drop;
  if(S.bite&&t<S.bite.e&&!ballIn&&d.role==='lb'&&!d.blitz){/* play action: the linebackers bite on the fake and step up (safeties only hesitate, below) */const k=S.bite.k;tx=Math.max(G.los+5,d.x-75*k);ty=d.y+(S.bite.y-d.y)*.3*k;sp*=.5+.6*k}
  else if(C&&!(S.lock===C&&S.pl.tr==='flea'&&(d.role==='s'||d.role==='cb'))){/* owner Nov 25: pursue hard and take angles (aim where he will be, lead up to 0.8 s) */const rs=S.pl.k==='run'||S.qbRan,/* owner Nov 27: runs and scrambles were too fast to get anywhere: defenders pursue at 78% of before and need a beat to read the ball carrier */ms=sp*(d.role==='dl'?1.5:d.role==='lb'?1.68:1.9)*(rs?RUN_PUR*RUNT.pur[CFG.lvl|0]*(C.cs<.4?.6+C.cs:1):1),dc=dst(d,C),ah=d.x>C.x-6,lt=clamp(dc/ms,0,.8)*(ah?1:.35);sp=ms;tx=C.x+C.vx*lt;ty=C.y+C.vy*lt;
   /* owner Nov 25: keep leverage and spread out: defenders in front hold part of their own lane until they are close, so they do not all pile into one spot */
   if(ah&&dc>34){const k=clamp((dc-34)/90,0,.45);ty=ty*(1-k)+d.y*k;tx=Math.max(tx,C.x+Math.min(40,dc*.35))}if(d.pen){tx=C.x-6;ty=C.y}/* the unblocked man runs straight at the back */if(d.fr>t){sp*=.2;if(d.role==='dl'||d.role==='lb'){/* still blocked */}}}
  else if(ballIn&&d.role!=='dl'&&!d.blitz&&S.ball.t>(d.rd==null?(d.rd=(.03+(1-d.a)*.14)*(1.15-.3*dbIQ())):d.rd)){
   /* owner Nov 25: once the ball is up, coverage players read it (reaction 0.06-0.28 s by rating) and attack: the one who can get there
      plays the ball at the catch spot, the others close on the intended receiver so they can hit him or strip it */
   const tg=S.tgt,toLand=Math.hypot(d.x-S.land.x,d.y-S.land.y),left=Math.max(.05,S.ball.T-S.ball.t),reach=d.spd*1.25*left;
   if(toLand<=reach+18||!tg){tx=S.land.x;ty=S.land.y;sp*=1.3}else if(dst(d,tg)<75){tx=tg.x+(S.land.x-tg.x)*.6;ty=tg.y+(S.land.y-tg.y)*.6;sp*=1.2}else{tx=d.zone?d.zone.x:d.x+(S.land.x-d.x)*.25;ty=d.zone?d.zone.y:d.y+(S.land.y-d.y)*.25}}
  else if(ballIn&&S.ball.t>.15&&d.fr<=t+3&&Math.hypot(d.x-S.land.x,d.y-S.land.y)<30){tx=S.land.x;ty=S.land.y;sp*=1.05}
  else if(d.pen&&S.bc){tx=S.bc.x-8;ty=S.bc.y;sp*=S.handed?1.1:.35}/* he waits for the handoff, then closes: the back gets a real chance to juke him */
  else if((d.spy||d.brk)&&dbMove(d,S,Q,_o)){tx=_o.tx;ty=_o.ty;sp=_o.sp*(d.slow>0?.5:1)*(d.blk?.22:1)}
  else if(d.role==='dl'||(d.blitz)){tx=Q.x;ty=Q.y+(d.fr>t?((d.y0||CY)-CY)*.75:0);if(d.fr>t){const u=clamp((t-S.snapT)/Math.max(.5,d.fr-S.snapT),0,1);sp*=.28+.6*u*u;tx=Math.max(Q.x+15,Q.x+(d.fr-t)*10)}}
  else if(d.man){if(d.tt<=0){d.tx=d.man.x+(d.cush||13);d.ty=d.man.y+(d.late?rnd(-9,9):0);d.tt=(d.late?.7:.28)+rnd(0,.2)}tx=d.tx;ty=d.ty;if(S.pl.k==='run'&&!S.handed){tx=d.x;ty=d.y}if(S.pl.k==='run'&&d.fr<=t){tx=S.carrier?S.carrier.x:(S.bc.x+20);ty=S.carrier?S.carrier.y:S.bc.y}}
  else if(d.zone){/* owner Nov 26: drop to the zone, then pick up the closest receiver coming through it (one not already covered) and stay on him */
   const taken=new Set();P.def.forEach(o=>{if(o!==d){if(o.man)taken.add(o.man);if(o.zm)taken.add(o.zm)}});
   if(d.zm&&(Math.hypot(d.zm.x-d.zone.x,d.zm.y-d.zone.y)>120||taken.has(d.zm)))d.zm=null;
   if(!d.zm){let bd=95;P.rc.forEach(r=>{if(taken.has(r)||(r.key==='rb'&&r.blk))return;const dd=Math.hypot(r.x-d.zone.x,r.y-d.zone.y)+Math.hypot(r.x-d.x,r.y-d.y)*.4;if(dd<bd){bd=dd;d.zm=r}})}
   const m=d.zm;if(m){if(d.tt<=0){d.tx=m.x+(m.vx||0)*.3+8;d.ty=m.y+(m.vy||0)*.3;d.tt=.22+(1-d.a)*.15}tx=d.tx;ty=d.ty}
   else{/* nobody near: drift toward the closest receiver but keep the zone's depth */let nr=null,nd=1e9;P.rc.forEach(r=>{const dd=dst(d,r);if(dd<nd){nd=dd;nr=r}});tx=d.zone.x;ty=nr?d.zone.y+(nr.y-d.zone.y)*.35:d.zone.y}
   if(S.pl.k==='run'&&d.fr<=t){tx=S.carrier?S.carrier.x:S.bc.x;ty=S.carrier?S.carrier.y:S.bc.y}}
  else{tx=d.x;ty=d.y}
  if(d.role==='lb'||d.role==='s'||d.role==='cb'){if(!C&&S.pl.k==='run'&&d.fr>t){/* read the run */}}
  if((C||ballIn)&&!d.blk){/* spread out a little, without stalling: the push is capped and only bends the path */let px=0,py=0;P.def.forEach(o=>{if(o===d)return;const ox=d.x-o.x,oy=d.y-o.y,dd=Math.hypot(ox,oy);if(dd>0&&dd<16){px+=ox/dd*(16-dd);py+=oy/dd*(16-dd)}});const pl=Math.hypot(px,py);if(pl>0&&(!C||dst(d,C)>16)){const tl=Math.max(1,Math.hypot(tx-d.x,ty-d.y)),k=Math.min(pl,10)/pl;tx=d.x+(tx-d.x)/tl*30+px*k;ty=d.y+(ty-d.y)/tl*30+py*k}}
  if(S.bite&&t<S.bite.e&&d.role==='s'&&!ballIn)sp*=1-.3*S.bite.k;
  moveTo(d,tx,ty,sp,dt);d.f=d.vx>=0?1:-1})
}
function stepAnim(dt){fx.forEach(f=>f.l-=dt);fx=fx.filter(f=>f.l>0);
 /* tackled players: pile effect */
 if(G.pl&&G.pl.done){}}

/* ---------- ending a play ---------- */
/* owner Nov 25: the clock runs live during the play (update); the time already run comes off what the play would burn afterwards.
   If it hit 0:00 during the play the quarter ends when the play is over. */
const RUNOFF=10;
function burn(s){if(G.ot||G.prac)return;const lv=G.live||0;G.live=0;s=Math.max(0,s-lv);if(G.clock<=0&&!G.over)s=Math.max(s,.001);let left=s;while(left>0&&!G.over){if(left<G.clock){G.clock-=left;left=0}else{left-=G.clock;G.clock=0;qtrEnd();if(G.q===3&&G.half){break}}}}
function qtrEnd(){if(G.q>=4){G.over=true;G.clock=0;return}G.q++;G.clock=CFG.ql;if(G.q===3){G.half=true;G.aud=3}}
const ordn=n=>['','1ST','2ND','3RD','4TH'][n]||'';
function endPlay(kind,x,label){
 const S=G.pl;if(S.done)return;if(S.pl.k==='ret')return retEnd(S,kind,x);dbEnd(S,kind,x);if(kind==='tackle'||kind==='fumble'||kind==='sack'){try{tackleFx(kind==='sack'?P.qb:S.carrier)}catch(_){}}S.done=true;S.end=1.5;S.res=kind;
 const los0=G.los,C=S.carrier,xr=x;x=Math.max(EZ+4,x);
 /* owner Nov 27: a ball carrier who is down (or steps out) past the goal line has scored: a catch in the end zone with a defender on him, a diving catch there, a dive across */
 if(C&&C.ball&&(kind==='tackle'||kind==='oob')&&x>=GOAL){kind='td';S.res='td'}
 if(kind==='td'&&C&&C.ball&&C===S.carrier&&C.tkT==null){C.rin=.9;C.rdir=1;C.vx=C.vy=0}/* owner Dec 2: he runs it into the end zone, not stopping on the line */
 if(G.twoPt){G.twoPt=false;const ok=kind==='td';if(ok){G.score[0]+=2;sfx.td()}else sfx.bad();G.msg={t:ok?'2-POINT GOOD!':'2-POINT FAILED',c:ok?'#ffe14a':'#ff8b5a',s:''};G.rt=0;G.phase='result';G.next=()=>{if(G.over)return toFinal();startOpp(25,'KICKOFF')};return}
 /* owner Dec 3: SAFETY. Tackled (or sacked, or out of bounds) with the ball in your own end zone: they get 2 points and you free-kick it to them from your 20 */
 if(xr<=EZ&&(kind==='tackle'||kind==='sack'||kind==='oob')&&!G.prac&&!G.vs){
  G.score[1]+=2;G.st.pl++;sfx.bad();if(kind==='sack')zoneOut(P.qb,'SACKED');
  if(G.ot){G.over=true}
  G.msg={t:'SAFETY!',c:'#ff5a5a',s:(kind==='sack'?'SACKED':'TACKLED')+' IN YOUR END ZONE, +2 FOR '+G.opp.n};G.rt=0;G.safety=true;
  G.gap=0;burn((G.live||0)+RUNOFF);G.phase='result';
  G.next=()=>{G.safety=false;if(G.over)return toFinal();if(G.half){G.half=false;return halftime()}G.koGo=false;koStart(20)};return}
 let txt='',col='#fff',sub='',tdone=false,cl=0;
 const gainTo=xx=>Math.round((xx-los0)/YD);
 if(kind==='td'){const yd=gainTo(GOAL);txt='TOUCHDOWN!';col='#ffe14a';sub=yd+' YARD SCORE';G.score[0]+=6;G.st.td++;if(S.catchX!==undefined&&C&&C.key)G.st.py+=Math.max(0,Math.round((GOAL-los0)/YD));else G.st.ry+=Math.max(0,yd);sfx.td();G.afterTd=true;cl=6;fx.push({t:'TD!',x:GOAL-20,y:C?C.y-24:60,l:1.4,c:'#ffe14a'})}
 else if(kind==='pick6'){txt='PICK SIX!';col='#ff5a5a';sub='RETURNED FOR A TOUCHDOWN';if(G.ot){G.score[1]+=6;G.over=true;sub='WALK-OFF: GAME OVER'}else{G.score[1]+=7;G.pick6=true}cl=4}/* owner Dec 3: a pick six in overtime ends the game on the spot */
 else if(kind==='int'||kind==='fumble'){txt=kind==='int'?'INTERCEPTED!':'FUMBLE!';col='#ff5a5a';G.turnover=x;cl=3;if(kind==='fumble')sfx.bad()}
 else if(kind==='inc'){txt=label;col='#ffffff';G.down++;S.stopClock=true;cl=2;x=los0}
 else if(kind==='sack'){const yd=gainTo(x);txt='SACKED! '+yd+' YD';col='#ff8b5a';G.los=x;G.down++;cl=7}
 else{const yd=gainTo(x);if(kind==='oob'){txt=(yd>=0?'+':'')+yd+' YDS · OUT OF BOUNDS';cl=3}else{txt=(yd>=0?'+':'')+yd+' YARDS';cl=5+(S.t*1.4)}
  col=yd>=10?'#7dff7d':yd<0?'#ff8b5a':'#fff';
  if(S.catchX!==undefined)G.st.py+=Math.max(-99,Math.round((x-los0)/YD));else G.st.ry+=Math.round((x-los0)/YD);
  G.los=x;G.down++}
 G.st.pl++;
 /* zones from how the play ended: RB 10+ yards, WR catch for 15+ build up; a loss or a fumble knocks out the RB / TE; a sack knocks out the QB */
 {const yd=Math.round(((kind==='td'?GOAL:x)-los0)/YD);if(kind==='sack')zoneOut(P.qb,'SACKED');
  if(C&&C.ab&&C!==P.qb){if(kind==='fumble'||((kind==='tackle'||kind==='oob')&&yd<0)){if(C.ab.sl==='RB'||C.ab.sl==='TE')zoneOut(C,kind==='fumble'?'FUMBLE':'TACKLED FOR A LOSS')}
   else if(kind==='td'||kind==='tackle'||kind==='oob'){if(C.ab.sl==='RB'&&yd>=10)zoneAdd(C);if(C.ab.sl==='WR'&&S.catchX!==undefined&&yd>=15)zoneAdd(C)}}}
 if(C&&kind!=='int'&&kind!=='inc'&&kind!=='sack'&&!G.twoPt){const yd=Math.round(((kind==='td'?GOAL:x)-los0)/YD),pass=S.catchX!==undefined&&C!==P.qb;
  if(pass){psAdd(C.name,posL(C),'recYd',yd);psAdd(P.qb.name,'QB','passYd',yd);if(kind==='td'){psAdd(C.name,posL(C),'recTD');psAdd(P.qb.name,'QB','passTD')}}
  else{psAdd(C.name,posL(C),'car');psAdd(C.name,posL(C),'rushYd',yd);if(kind==='td')psAdd(C.name,posL(C),'rushTD')}}
 if(kind!=='inc'&&kind!=='td'){const yy=kind==='sack'?Q0y(S):(C?C.y:null);if(yy!=null)G.spotY=hashY(yy)}
 let fd=false;
 if(kind!=='td'&&kind!=='int'&&kind!=='fumble'&&kind!=='pick6'){
  if(G.los>=G.fd){fd=true;txt+=' · FIRST DOWN';col='#7dff7d';G.fd=Math.min(GOAL,G.los+10*YD);G.down=1}
  else if(G.down>4){G.turnover=G.los;G.downs=true;txt='TURNOVER ON DOWNS';col='#ff5a5a'}}
 G.msg={t:txt,c:col,s:sub};G.rt=0;
 /* owner Nov 26: recognition after every play on offense: who made it, what he did, and his line so far this game */
 {const Q=P.qb,gy=Math.round(((kind==='td'?GOAL:x)-los0)/YD),tag=(p,act,c,sub)=>p?{n:p.name,pos:posL(p),o:Math.round(p.o),act,c,line:psLine(p.name,posL(p)),sub:sub||''}:null;let h=null;
  if(kind==='inc')h=tag(Q,'INCOMPLETE','#cfd6e0',S.tgt&&S.tgt!==Q?'INTENDED FOR '+lastNm(S.tgt.name):'');
  else if(kind==='sack')h=tag(Q,'SACKED','#ff8b5a');
  else if(kind==='int'||kind==='pick6')h=tag(Q,'INTERCEPTED','#ff5a5a');
  else if(kind==='fumble')h=tag(C||Q,'FUMBLED','#ff5a5a');
  else if(C){const pass=S.catchX!==undefined&&C!==Q,big=gy>=20;
   h=tag(C,(kind==='td'?gy+' YD TD ':(gy>=0?gy:'MINUS '+(-gy))+' YD ')+(pass?'CATCH':'RUN')+(big&&kind!=='td'?' - BIG PLAY':''),kind==='td'?'#ffe14a':gy>=10?'#7dff7d':gy<0?'#ff8b5a':'#fff');
      if(h&&pass)h.sub='THROWN BY '+lastNm(Q.name)+'  '+psLine(Q.name,'QB')}
  if(h&&h.n)G.msg.h=h}
 /* owner Nov 26, real football clock: it STOPS after an incompletion, out of bounds, any score and any change of possession
    (interception, fumble, pick six), so only the seconds that ran during the play count. After a tackle in bounds or a sack it keeps
    running while you get set for the next snap (RUNOFF seconds). */
 const stopK=kind==='inc'||kind==='oob'||kind==='td'||kind==='pick6'||kind==='int'||kind==='fumble';
 G.gap=stopK?0:RUNOFF;burn(G.vs?cl+(stopK?0:6):(G.live||0)+G.gap);
 G.phase='result';
 if(G.prac){G.next=()=>{if(kind==='td'||G.turnover!=null||G.down>4||G.los>=GOAL-5*YD||G.los<EZ+8*YD){G.los=EZ+30*YD;setFD()}G.turnover=null;G.downs=false;G.afterTd=false;G.twoPt=false;toSelect()};return}
 G.next=()=>{
  if(G.over){/* owner Dec 3: a touchdown on the last play still gets its extra point / 2-pt try when that changes the result (it ties it, wins it or ties it from 1-2 down) */const d=G.score[0]-G.score[1];if(kind==='td'&&!G.vs&&d>=-2&&d<=0)return afterTd();return toFinal()}
  if(kind==='td')return afterTd();
  if(G.pick6){G.pick6=false;if(G.half){G.half=false;return halftime()}return startReturn({k:'kick',yl:Math.round(rnd(0,9))})}
  if(G.turnover!==undefined&&G.turnover!==null){const sp=G.turnover;G.turnover=null;G.downs=false;/* owner Dec 3: recovered in the end zone = touchback, they start at their 20 */return startOpp(sp>=GOAL?20:clamp(100-Math.round((sp-EZ)/YD),3,97),kind==='int'?'INTERCEPTION':kind==='fumble'?'FUMBLE':'TURNOVER ON DOWNS')}
  if(G.half){G.half=false;return halftime()}
  toSelect()}}
/* per-player box score for the game (owner, Nov 24): offense from the plays you run, defense from the simulated opponent drives */
function psTo(ps,n,p,k,v){if(!ps||!n)return;const id=n+'|'+p,e=ps[id]||(ps[id]={n,p,s:{}});e.s[k]=(e.s[k]||0)+(v==null?1:v)}
let PSX=null;   /* when set, stats go here (simulated games) instead of the live game */
function psAdd(n,p,k,v){if(PSX)return psTo(PSX,n,p,k,v);if(!G)return;G.ps=G.ps||{};psTo(G.ps,n,p,k,v)}
const posL=pl=>pl?(pl.role==='qb'?'QB':pl.role==='rb'?'RB':pl.role==='te'?'TE':pl.role==='wr'?'WR':String(pl.role||'').toUpperCase()):'';
function afterTd(){G.afterTd=false;G.spotY=CY;G.phase='xp'}
const Q0y=S=>P&&P.qb?P.qb.y:CY;
function kq(k){const a=CFG.ros.k.at||{rng:70,acc:70,spd:70,sta:70};return clamp((a[k]-AMIN)/(AMAX-AMIN),0,1)}
/* kicker: range = how fast a field goal's chance falls with distance (and punt length), accuracy = the XP chance and how forgiving the meter is, speed = how slowly the meter sweeps, stamina = how little he tires over the game's kicks */
const kTire=()=>(G.kn||0)*.012*(1-kq('sta'));
function xpKick(){doFG(true)}
function xpTwo(){G.twoPt=true;G.los=GOAL-2*YD;G.fd=GOAL;G.down=1;G.nofourth=true;toSelect()}
function halftime(){if(G.vs)return vsHalf(true);G.phase='banner';G.banner='HALFTIME';G.sub=TEAMS[0].n+' '+G.score[0]+'  '+TEAMS[1].n+' '+G.score[1];G.next=()=>{G.los=EZ+25*YD;G.spotY=CY;setFD();startReturn({k:'kick',yl:Math.round(rnd(0,9))})};}

/* ---------- 4th down choices ---------- */
function fgDist(){return G.xpk?20:Math.round((GOAL-G.los)/YD)+17}
/* owner Dec 3: punts are simulated, never shown (no kick animation, no meter). Net distance is about 12% shorter than the old hand-kicked punt (44 yds net from your own 15-45, now about 38-39).
   Near their end of the field it is a pooch punt downed inside the 10-20; anywhere else a deep punt with a return (or fair catch / touchback). */
function puSim(){const los=G.los,own=(los-EZ)/YD,rem=100-own,q=rnd(.4,.95);let d=(34+20*q)*.82*(.9+.2*kq('rng')),lab,yl,net;
 const R=x=>clamp(Math.round(100-x),1,99);
 if(Math.random()<.04){d=rnd(14,24);yl=clamp(R(own+d),3,97);lab='SHANKED OUT OF BOUNDS AT THEIR '+yl}
 else if(rem<=48){d=Math.min(d,rem-rnd(9,20));d=Math.max(d,10);yl=clamp(R(own+d),3,97);lab='POOCH PUNT, DOWNED AT THEIR '+yl}
 else if(own+d>=100){d=rem;yl=20;lab='TOUCHBACK'}
 else{const land=own+d,r=Math.random()<.3?0:Math.round(rnd(0,12)*(1-.6*q)+(q<.45?rnd(0,10):0)),fin=land-r;yl=clamp(R(fin),3,97);lab=r?'RETURNED '+r+' TO THEIR '+yl:'FAIR CATCH AT THEIR '+yl}
 net=Math.round(100-yl-own);return{yl,lab:'PUNT '+net+' YDS NET, '+lab,net}}
function doPunt(){P=null;G.pl=null;fx=[];G.spotY=CY;const r=puSim();G.puLast=r;burn(8);
 G.phase='banner';G.banner='PUNT';G.sub=r.lab;sfx.whistle();G.next=()=>startOpp(r.yl,'PUNT')}

/* owner Nov 29: YOU kick off after you score. Pick DEEP / SQUIB / ONSIDE, then stop the timing bar in the gold zone: better timing = better kick
   (deep: touchback; squib: pinned, no big return; onside: real chance to keep the ball). Bad timing: out of bounds / mishit / they get it. */
const KOT={deep:{c:.9,sp:1.15,n:'DEEP KICK',d:'TOUCHBACK IF YOU NAIL IT'},squib:{c:.55,sp:1.35,n:'SQUIB KICK',d:'LOW BOUNCER, SHORT RETURN'},onside:{c:.3,sp:1.7,n:'ONSIDE KICK',d:'RISKY: WIN THE BALL BACK'},pdeep:{c:.85,sp:1.15,n:'DEEP PUNT',d:'SPIRAL FOR DISTANCE, THEY RETURN IT'},pooch:{c:.5,sp:1.5,n:'POOCH PUNT',d:'HIGH, END OVER END, PINNED DEEP'}};
function koStart(yd){P=null;G.pl=null;fx=[];G.los=EZ+(yd||35)*YD;G.spotY=CY;camT=G.los-170;G.phase='kmenu';G.ko={};
 /* full units on the field: 10 on your kick line plus the kicker (11), and their 11: five up front, three, two and the returner deep */
 const x=G.los,kt=G.kt={kick:[],rcv:[]};for(let i=0;i<10;i++){const k=i<5?i:i+1,p=mkP('dl',0,x-9+(k%2?7:-7),clamp(FH*(k+.5)/11,8,FH-8),60,'');p.f=1;kt.kick.push(p)}   /* owner Dec 4: spread across the field like their kick team on a return */
 kt.k=mkP('k',0,x-24,CY,70,'K');kt.k.f=1;
 [[10,-60],[10,-30],[10,0],[10,30],[10,60],[19,-50],[19,0],[19,50],[28,-25],[28,25]].forEach(([d,y])=>{const p=mkP('ol',1,x+d*YD,CY+y,60,'');p.f=-1;kt.rcv.push(p)});
 kt.ret=mkP('wr',1,x+44*YD,CY,60,'');kt.ret.f=-1}
function koPick(t){const o=KOT[t];G.ko={punt:!!(G.kt&&G.kt.punt),t,st:0,c:clamp(o.c+rnd(-.07,.05),.2,.94),v:0,d:1,sp:o.sp,c2:rnd(.25,.75),v2:0,d2:1,sp2:o.sp*.85,qp:0,done:false,t0:performance.now()};G.phase='kmeter'}
/* tap 1 = POWER (gold zone moves every kick), tap 2 = PLACEMENT (stop the marker in the zone: where it lands across the field) */
function koTap(){const M=G.ko;if(!M||M.done||performance.now()-M.t0<300)return;sfx.tap();
 if(M.st===0){M.qp=clamp(1-Math.abs(M.v-M.c)/.3,0,1);M.st=1;M.t0=performance.now();return}
 M.done=true;const qa=clamp(1-Math.abs(M.v2-M.c2)/.25,0,1);koRes(M.qp*.6+qa*.4,M.v2,M.qp>=.85&&qa>=.85)}
/* owner Nov 29 (v818): the kickoff animation follows the real kick. Distance, hang time, ball path and who catches it come from the style and the timing:
   DEEP = high arc, returner drifts under it (touchback lands in the end zone, a return lands inside the 15 and runs it back to the spot),
   SQUIB = low line drive then 4 shrinking bounces to the spot, a front-line man picks it up, ONSIDE = short hop, high pop, pile at the ball, OUT OF BOUNDS = lands at the sideline. */
function koRes(q,lane,perf){const t=G.ko.t,from=G.los,y1=CY+(lane-.5)*110;let to,T,h,lab,yl=25,rec=false,rd=0,fin=null,oob=false,tb=false,yy1=y1;
 if(t==='deep'){
  if(q>=.8){lab='TOUCHBACK';yl=25;tb=true;to=GOAL+rnd(14,46)+(perf?rnd(20,50):0)}
  else if(q<.2){lab='OUT OF BOUNDS';yl=40;oob=true;to=from+rnd(32,42)*YD;yy1=CY+(lane>.5?1:-1)*(FH/2-3)}
  else{yl=Math.round(34-q*10+rnd(-3,3));lab='RETURNED TO THEIR '+yl;const L=clamp(rnd(2,12),2,yl-6);to=GOAL-L*YD;fin=GOAL-yl*YD;rd=Math.abs(to-fin)/100+.4}
  const dd=(to-from)/YD;T=1.6+dd*.025;h=clamp((to-from)*(oob?.11:.14),48,104);if(perf)lab='BOOMER! TOUCHBACK'}   /* owner Dec 4: a real hang time, and the coverage runs at a believable speed */
 else if(t==='squib'){
  if(q<.2){lab='MISHIT, THEY START AT THEIR 40';yl=40}else{yl=Math.round(34-q*12+rnd(-2,2));lab='SQUIB DOWNED AT THEIR '+yl}
  if(perf){lab='PERFECT SQUIB, DOWNED AT THEIR 18';yl=18}
  to=GOAL-yl*YD;T=1.3+(to-from)/YD*.04;h=13;rd=1.0}
 else{to=from+rnd(11,14)*YD;T=1.2;h=26;rec=Math.random()<.05+.5*q*q;lab=rec?'ONSIDE KICK RECOVERED!':'THEY RECOVER THE ONSIDE KICK';yl=Math.round(rnd(48,55));yy1=CY+(lane-.5)*60;rd=.5}
 G.phase='kick';G.kick={kind:'ko',sty:t,from,to,t:-.55,T,h,lab,y0:CY,y1:yy1,tb,oob,rec,rd,fin:fin!=null?fin:to,cov:G.kt.kick,rt:G.kt.rcv,ks:[G.kt.k],ret:G.kt.ret};G.ko=null;
 G.kick.after=()=>{if(rec){G.los=EZ+47*YD;G.spotY=CY;setFD();toSelect()}else{G.koGo=true;startOpp(yl,'KICKOFF')}}}
function drawKO(){const M=G.ko,kt=G.kt;if(kt){[...kt.kick,...kt.rcv,kt.ret,kt.k].forEach(p=>drawPlayer(p));const pu=kt.punt;fball(Math.round((pu?kt.k.x+21:G.los)-camX)+1,Math.round(FT+CY)-2-(pu?12:0),-.9)}rect(0,0,W,H,'rgba(0,0,0,.4)');txt(kt&&kt.punt?'PUNT':'KICKOFF',W/2,28,'#fff',2,'c');
 if(G.phase==='kmenu'){txt('HOW DO YOU KICK IT?',W/2,50,'#ffd23f',1,'c');btns=[];(kt&&kt.punt?['pdeep','pooch']:['deep','squib','onside']).forEach((k,i)=>{const o=KOT[k],y=66+i*34;btn(W/2-80,y,160,22,o.n,()=>koPick(k),{c:k==='onside'?'#c0392b':'#f2c230',tc:k==='onside'?'#fff':'#14110a'});txt(o.d,W/2,y+25,'#cfe8cf',1,'c')});return}
 const bw=260,bx=W/2-bw/2,bh=14,o=KOT[M.t];txt(o.n,W/2,60,'#fff',1,'c');
 if(!M.done){if(M.st===0)M.v+=M.d*M.sp/60,M.v>=1&&(M.v=1,M.d=-1),M.v<=0&&(M.v=0,M.d=1);else M.v2+=M.d2*M.sp2/60,M.v2>=1&&(M.v2=1,M.d2=-1),M.v2<=0&&(M.v2=0,M.d2=1)}
 const bar=(by,lab,c,v,w,act)=>{const zw=Math.round(bw*w),zx=Math.round(bx+bw*c-zw/2),inG=act&&Math.abs(v-c)<w/2,fl=Math.sin(performance.now()/70)>0;
  txt(lab,bx,by-10,act?'#ffd23f':'#8a93a6',1);rect(bx-2,by-2,bw+4,bh+4,'#000');rect(bx,by,bw,bh,'#111');rect(zx,by,zw,bh,'#6b5a10');rect(zx+Math.round(zw*.3),by,Math.round(zw*.4),bh,'#ffd23f');
  rect(Math.round(bx+bw*v)-1,by-3,3,bh+6,inG&&fl?'#fff':act?'#ff4a4a':'#9aa');return inG};
 const a=bar(84,'1. POWER',M.c,M.v,.17,M.st===0);
 const b=M.st===1?bar(122,'2. PLACEMENT (SIDELINE TO SIDELINE)',M.c2,M.v2,.2,true):(rect(bx,122,bw,bh,'rgba(0,0,0,.4)'),false);
 if(!M.done)txt((M.st===0?a:b)?'NOW!':'TAP TO STOP IT',W/2,148,(M.st===0?a:b)?'#7dff7d':'#fff',1,'c')}
/* field goal (owner: you have to earn it): tap 1 sets POWER (must reach the distance line), tap 2 sets AIM (must stop between the uprights).
   Range sets how far a full bar goes, accuracy how wide the uprights look, speed how slowly the meters move. */
/* owner Dec 3 (NFL rule): after a missed or blocked field goal they take over at the spot of the kick (7 yards behind the line of scrimmage), but never worse than their own 20 */
const fgMissYl=los=>clamp(100-Math.round((los-7*YD-EZ)/YD),20,97);
function fgMaxR(){return (44+24*kq('rng'))*(1-kTire())}
/* kicking (owner, Nov 25, from his reference video): on the field with the kick team lined up. Tap 1 stops the POWER bar at the top
   (red = too short for this distance, green = long enough). Tap 2 stops the AIM line that sweeps from the ball toward the posts;
   the ball flies along that line, so it must point between the uprights. Used for field goals and extra points (doFG(true)). */
function doFG(xp){const sp=1.12-.3*kq('spd');G.xpk=!!xp;P=null;G.pl=null;fx=[];   /* clear the last play's players: only the kick unit is on the field */
 const kx=xp?GOAL-3*YD:G.los,ky=xp?CY:(G.spotY==null?CY:G.spotY),hx=kx-7*YD;
 /* field-goal unit (owner, Nov 25): a tight wall of 9 blockers on the line (7 linemen + 2 wings a step back), the holder 7 yards deep
    and the kicker behind him; 9 rushers lined up across from the wall */
 const K=G.kf=[];for(let i=-3;i<=3;i++)K.push(mkP('ol',0,kx-2,ky+i*9,60,'OL'));K.push(mkP('te',0,kx-6,ky-33,60,''),mkP('te',0,kx-6,ky+33,60,''));
 const hd=mkP('h',0,hx+4,ky+3,60,'H'),kk=mkP('k',0,hx-20,ky-12,60,'K');hd.down=0;K.push(hd,kk);
 for(let i=-4;i<=4;i++){const d=mkP('dl',1,kx+11,ky+i*9.5,60,'');d.rush=1;K.push(d)}K.forEach(p=>{p.f=p.side?-1:1;p.ox=p.x;p.oy=p.y});
 const a0=Math.atan2(CY-ky,GPX-hx);G.phase='meter';
 G.meter={st:0,pw:0,pd:1,a:a0-.42,ad:1,a0,hx,ky,kk,psp:.78*sp,asp:.6*sp,done:false,t0:performance.now(),kt:0};camT=clamp(Math.min(hx-40,GPX-W+80),0,FL-W);if(xp){G.los=kx;G.fd=GOAL}}
/* take too long and the rush gets home: after 3 s the block chance climbs (100% at 6 s; at 6 s the kick is blocked by itself) */
const KBLK0=3,KBLK1=6;
function fgTap(){const M=G.meter;if(!M||M.done||performance.now()-M.t0<250)return;sfx.tap();if(M.st===0){M.st=1}else{M.done=true;M.kt=.001;const el=(performance.now()-M.t0)/1000;M.blk=!kAb().z&&Math.random()<clamp((el-KBLK0)/(KBLK1-KBLK0),0,1)*.9}}
/* kicker abilities: CLUTCH LEG +25% wider make window in the 4th quarter / OT, ICE VEINS (in the zone) +50% */
function kAb(){const e=CFG.ros&&CFG.ros.k,a=abOf(e);if(!a)return {m:1};const z=G.zn&&G.zn[e.key]&&G.zn[e.key].on&&a.t==='xf',cl=G.q>=4&&!G.prac;return {m:1+(cl?.25:0)+(z?.5:0),z,cl,a,e}}
/* owner Nov 27: a good kick clears the posts high (a barely-there kick between the crossbar and the tops, a strong one well above them) and sails out over the stadium.
   r = power over what the distance needs (1 to 1.5): the arc's height goes 40 to 96, and its peak sits right over the uprights */
function fgArc(k,r){const zp=24+22*clamp((r-1)/.45,0,1);k.h=zp/.59;const pu=clamp((GPX-k.from)/(k.to-k.from),.3,.95);k.pu=pu;k.pk=Math.log(.82)/Math.log(pu);k.pow=r>=1.28}   /* owner Dec 4: it goes THROUGH the uprights: between the crossbar (14) and the tips (52), on its way down */
/* owner Nov 27: timing help. The angles that split the uprights (same width fgResolve uses): [low, high] */
function aimZone(M){const d=fgDist(),hw=Math.max(3,GPW*(.8+.35*kq('acc'))-Math.max(0,(d-30)*.05)),L=GPX-M.hx;return [Math.atan((CY-hw*kAb().m-M.ky)/L),Math.atan((CY+hw*kAb().m-M.ky)/L)]}
function fgResolve(){const M=G.meter,dist=fgDist();G.kn=(G.kn||0)+1;
 if(M.blk){const kn=CFG.ros.k.n;psAdd(kn,'K',G.xpk?'xpa':'fga');const k={kind:'fg',from:M.hx,to:M.hx+3*YD,y0:M.ky,y1:M.ky+rnd(-20,20),t:0,T:.6,h:10,ok:false,lab:'BLOCKED!',dist,kf:G.kf,blkd:{cx:Math.max(M.hx+30,G.los+4),cy:M.ky,sd:Math.random()<.5?-1:1}};k.T=1.15;G.phase='kick';G.kick=k;G.kf=null;
  if(G.xpk){G.xpk=false;k.after=()=>{if(G.over)return toFinal();startOpp(25,'KICKOFF')};return}
  k.after=()=>startOpp(fgMissYl(G.los),'BLOCKED FG');burn(5);return}const reach=M.pw*fgMaxR()*1.06;
 const KA=kAb(),hw0=GPW*(.8+.35*kq('acc'))-Math.max(0,(dist-30)*.05),hw=hw0*KA.m,yAt=M.ky+Math.tan(M.a)*(GPX-M.hx);const short=reach<dist,wide=Math.abs(yAt-CY)>hw,ok=!short&&!wide;
 if(KA.a&&KA.a.t==='xf'){const kp={ab:KA.a,key:KA.e.key,n:KA.e.n};if(ok)zoneAdd(kp);else zoneOut(kp,short?'SHORT':'WIDE')}
 if(ok&&Math.abs(yAt-CY)>hw0)fx.push({t:KA.z?'X-FACTOR: ICE VEINS':'CLUTCH LEG!',x:GPX,y:CY-50,l:1.4,c:KA.z?'#ff9a3f':'#ffd23f'});
 {const kn=CFG.ros.k.n;if(G.xpk){psAdd(kn,'K','xpa');if(ok)psAdd(kn,'K','xpm')}else{psAdd(kn,'K','fga');if(ok)psAdd(kn,'K','fgm')}}
 const lab=ok?"IT'S GOOD!":short?'SHORT!':(yAt<CY?'WIDE LEFT':'WIDE RIGHT');
 const k={kind:'fg',from:M.hx,to:short?M.hx+reach*YD*.95:GPX+90,y0:M.ky,y1:short?M.ky+Math.tan(M.a)*reach*YD*.95:M.ky+Math.tan(M.a)*(GPX+90-M.hx),t:-.55,T:short?.85:1.2,h:short?44:60,ok,lab,dist,kf:G.kf};   /* owner Dec 4: a real kick: leaves the foot fast and sails through quickly */
 if(!short)fgArc(k,clamp(reach/dist,1,1.5));
 G.phase='kick';G.kick=k;G.kf=null;
 if(G.xpk){G.xpk=false;k.after=()=>{if(ok)G.score[0]+=1;if(G.over)return toFinal();startOpp(25,'KICKOFF')};return}
 k.after=()=>{if(ok){G.score[0]+=3;startOpp(25,'KICKOFF')}else{startOpp(fgMissYl(G.los),'MISSED FG')}};burn(6)}
function fgSettle(acc){const dist=fgDist();G.kn=(G.kn||0)+1;let p=.99-(.0175-.009*kq('rng'))*Math.max(0,dist-18)+(kq('acc')-.5)*.14-kTire();p*=.55+.45*acc;p=clamp(p,.04,.985);const ok=Math.random()<p;
 const from=G.los,to=FL-16;G.phase='kick';G.kick={kind:'fg',from,to,t:-.55,T:1.5,h:44,ok,lab:ok?'FIELD GOAL IS GOOD! +3':'NO GOOD',dist:dist};if(ok){const k=G.kick;k.to=GPX+90;k.T=1.2;fgArc(k,1+.5*clamp(1-(dist-25)/30,0,1))}
 G.kick.after=()=>{if(ok){G.score[0]+=3;startOpp(25,'KICKOFF')}else{startOpp(fgMissYl(G.los),'MISSED FG')}};burn(6)}

