/* ---------- field ---------- */
function drawField(){
 g.fillStyle='#000';g.fillRect(0,0,W,H);
 /* stands */
 for(let y=14;y<30;y+=2){for(let x=-(Math.floor(camX)%6)-6;x<W;x+=3){const wx=Math.floor((x+camX)/3),h=((wx*73856093)^(y*19349663))>>>0,v=h%11;const c=v<2?'#c9423c':v<4?'#3d6ad8':v<6?'#e8d9a0':v<8?'#2b3345':'#444b5e';if(G&&G.cheerP){const jy=-Math.round(Math.abs(Math.sin(tNow*9+wx*.9+y*.35))*4);rect(x,y+jy,3,2,c);if(v%2===0)rect(x+(v%4===0?-1:3),y+jy-2,1,3,'#e8b890')}else rect(x,y,3,2,c)}}
 rect(0,30,W,FT-30,'#1f6a2a');rect(0,30,W,2,'#2b2f3d');
 /* sidelines figures */
 for(let i=0;i<30;i++){const wx=i*52+13;if(wx-camX<-8||wx-camX>W+8)continue;const x=wx-camX,y=33+((i*7)%4);rect(x,y,3,5,i%3?'#e8e8e8':TEAMS[i%2].j);rect(x,y-2,3,2,'#c68642')}
 /* grass */
 const x0=Math.floor((camX-EZ)/60)*60+EZ;
 for(let wx=x0-60;wx<camX+W+60;wx+=60){const s=Math.round((wx-EZ)/60)%2===0;const sx=wx-camX;rect(sx,FT,60,FH,s?'#35983a':'#2c8630')}
 /* mowing texture, light and dark speckle, fixed to the field */
 {const a=Math.floor(camX/4)-1;for(let i=a;i<a+W/4+3;i++){for(let j=0;j<FH/4;j++){const h=((i*374761393)^(j*668265263))>>>0,v=h%23;if(v<2)rect(i*4-camX+(h>>8)%3,FT+j*4+(h>>12)%3,1,2,'rgba(255,255,255,.06)');else if(v<4)rect(i*4-camX+(h>>8)%3,FT+j*4+(h>>12)%3,1,1,'rgba(0,0,0,.09)')}}}
 /* shade toward the sidelines */
 rect(0,FT,W,8,'rgba(0,0,0,.10)');rect(0,FT+FH-8,W,8,'rgba(0,0,0,.10)');rect(0,FT,W,3,'rgba(0,0,0,.08)');rect(0,FT+FH-3,W,3,'rgba(0,0,0,.08)');
 /* end zones: the intro's (owner Dec 14): home team's colour with the school name in block letters, both ends. No logo: the stadium's own green end zones with white stripes */
 const HI=G&&G.home===0?1:0,FZ=fezGet(TEAMS[HI]);
 for(const k of[0,1]){const sx=Math.round((k?GOAL:0)-camX);if(sx>W||sx+EZ<0)continue;
  if(FZ.ez){g.imageSmoothingEnabled=true;g.drawImage(FZ.ez[k],sx,FT,EZ,FH);g.imageSmoothingEnabled=false}
  else{g.save();g.beginPath();g.rect(sx,FT,EZ,FH);g.clip();g.strokeStyle='rgba(235,243,225,.85)';g.lineWidth=1.5;for(let d=-FH;d<EZ+FH;d+=16){g.beginPath();g.moveTo(sx+d,FT);g.lineTo(sx+d+FH*.6,FT+FH);g.stroke()}g.restore()}}
 /* yard lines */
 for(let y=0;y<=100;y+=5){const wx=EZ+y*YD,sx=Math.round(wx-camX);if(sx<-4||sx>W+4)continue;rect(sx,FT,y%10===0||y===50?2:1,FH,'rgba(235,243,225,.92)');
  if(y%5===0){for(let k=0;k<5;k++){const hx=sx+k*YD/5*2;}}}
 for(let y=1;y<100;y++){if(y%5===0)continue;const sx=Math.round(EZ+y*YD-camX);if(sx<0||sx>W)continue;rect(sx-1,FT+HL-1,3,1,'#dfeccf');rect(sx-1,FT+HR,3,1,'#dfeccf');rect(sx,FT+2,1,3,'#b9d4b0');rect(sx,FT+FH-5,1,3,'#b9d4b0')}
 for(let y=10;y<=90;y+=10){const sx=EZ+y*YD-camX,n=y<=50?y:100-y;if(sx<-30||sx>W+30)continue;const s=String(n);const w=tw(s,2);for(let i=0;i<s.length;i++){drawFlip(s[s.length-1-i],sx-w/2+i*12,FT+8,'#e6efd6',2,1);drawStr(s[i],Math.round(sx-w/2+i*12),FT+FH-22,'#e6efd6',2)}}
 /* mid logo */
 {const sx=Math.round(EZ+50*YD-camX),cy=FT+CY;if(sx>-40&&sx<W+40){const r=24,disk=(rr,col)=>{g.fillStyle=col;g.beginPath();g.arc(sx,cy,rr,0,Math.PI*2);g.fill()};
  /* owner Dec 14: the intro's midfield logo: the home team's logo cut out of its background, no disk, about 28% of the field's width; no logo: the Varsity logo */
  if(FZ.lg){const D=Math.round(FH*.29);g.imageSmoothingEnabled=true;g.globalAlpha=.94;g.drawImage(FZ.lg,sx-D/2,cy-D/2,D,D);g.globalAlpha=1;g.imageSmoothingEnabled=false}else{
  const HT=TEAMS[HI];
  if(HT&&lgKey(HT.lg)){const R=r+2,ln=2*(R-3);   /* one clean disk: team-color ring, the logo filling the circle and clipped round */
   disk(R+2,'rgba(0,0,0,.28)');disk(R,HT.e||'#123459');disk(R-3,'#fff');
   g.save();g.beginPath();g.arc(sx,cy,R-3,0,Math.PI*2);g.clip();lgo(HT.lg,sx-ln/2,cy-ln/2,ln);g.restore()}else{
  disk(r+4,'rgba(0,0,0,.3)');disk(r+3,'#f4f1e6');disk(r+1,'#f2c230');disk(r-2,'#0f2a4a');disk(r-5,'#123459');
  const V=['##.....##','##.....##','.##...##.','.##...##.','..##.##..','..##.##..','...###...','...###...','....#....'];
  pxi(V,sx-13,cy-12,3,'#071a30');pxi(V,sx-14,cy-14,3,'#f2c230');pxi(['#','#'],sx-14,cy-14,3,'#fff3b0');
  pxi(PX.star,sx-r+2,cy-3,1,'#f4f1e6');pxi(PX.star,sx+r-9,cy-3,1,'#f4f1e6')}}}}
 /* sidelines */
 rect(0,FT-3,W,3,'#e6efd6');rect(0,FT+FH,W,3,'#e6efd6');
 rect(0,FT+FH+3,W,H-FT-FH-3,'#1f6a2a');
 for(let wx=Math.floor(camX/24)*24;wx<camX+W+24;wx+=24)rect(wx-camX,FT+FH+10,12,1,'#cfd8bd');
 for(let wx=Math.floor(camX/120)*120;wx<camX+W+120;wx+=120){const x=wx-camX;rect(x,FT-9,4,5,'#f08a24');rect(x+1,FT-11,2,2,'#f08a24');rect(x,FT+FH+6,4,5,'#f08a24');rect(x+1,FT+FH+4,2,2,'#f08a24')}
 for(let i=0;i<26;i++){const wx=i*61+30;if(wx-camX<-8||wx-camX>W+8)continue;const x=wx-camX,y=FT+FH+14+((i*5)%6);rect(x,y,3,5,i%2?TEAMS[0].j:TEAMS[1].j);rect(x,y-2,3,2,'#8d5524')}
 /* goal lines */
 rect(EZ-camX-1,FT,2,FH,'#fff');rect(GOAL-camX-1,FT,2,FH,'#fff');
 /* pylons */
 for(const gx of[EZ,GOAL])for(const gy of[FT-2,FT+FH-1]){rect(gx-camX-2,gy-1,4,5,'#f08a24')}
}
function ezc(i){const T=TEAMS[i];return Math.abs(lum(T.e)-lum(T.a))>70?T.a:lum(T.e)>128?'#111':'#fff'}
function drawFlip(ch,x,y,c,sc,flip){const gl=FONT[ch];if(!gl)return;g.fillStyle=c;for(let r=0;r<7;r++){const row=gl[6-r];if(!row)continue;for(let k=0;k<5;k++)if(row&(1<<k))g.fillRect(Math.round(x)+k*sc,Math.round(y)+r*sc,sc,sc)}}

/* ---------- players ---------- */
const OUTL='rgba(8,14,6,.9)';
function parts(x,y,f,ps){for(let o=1;o>=0;o--)for(const q of ps){const w=q[2],h=q[3],rx=f>0?q[0]:-q[0]-w;if(o){g.fillStyle=OUTL;g.fillRect(x+rx-1,y+q[1]-1,w+2,h+2)}else{g.fillStyle=q[4];g.fillRect(x+rx,y+q[1],w,h)}}}
function drawPlayer(p,opt){
 const x=Math.round(p.x-camX),y=Math.round(FT+p.y);if(x<-20||x>W+20)return;
 const f=p.f||1;
 /* owner Nov 27: spin move. Three fading afterimages trail the spin */
 if(p.spinT>0){const u=1-p.spinT/p.spin0;for(let k=3;k>=1;k--){const uu=u-k*.07;if(uu<=0)continue;g.save();g.globalAlpha=.13*(4-k);drawBody(p,null,x-Math.round((p.vx||0)*.03*k),y,uu,true);g.restore()}}
 /* speed lines behind a truck or a hurdle */
 if(p.trkT>0||(p.hurT>0&&p.air>3)){g.save();withPS(x,y);const n=p.trkT>0?5:3;for(let i=0;i<n;i++){const ph=(tNow*6.5+i*.37)%1,lx=x-f*(9+ph*24),ly=Math.round(y-(p.trkT>0?4+i*3:7+i*4)-(p.air||0)),ll=Math.round(9*(1-ph))+3;g.fillStyle='rgba(255,255,255,'+(.65*(1-ph)).toFixed(2)+')';g.fillRect(Math.round(f>0?lx-ll:lx),ly,ll,1)}g.restore()}
 drawBody(p,opt,x,y,p.spinT>0?1-p.spinT/p.spin0:-1,false);
 /* spin: wind arcs whip around him at shoulder, hip and ankle height */
 if(p.spinT>0){const u=1-p.spinT/p.spin0,a=u*Math.PI*2*(f>0?1:-1),fade=Math.sin(Math.min(1,u*1.15)*Math.PI);g.save();withPS(x,y);g.lineCap='round';
  const ay=Math.round(p.air||0);
  for(const [cy,rx,ry,al,lw] of [[y-15-ay,12,3.8,1,2],[y-9-ay,10.5,3.3,.7,1.6],[y-3,11.5,3.6,.5,1.3]]){
   g.strokeStyle='rgba(255,255,255,'+(al*fade).toFixed(2)+')';g.lineWidth=lw;g.beginPath();g.ellipse(x+.5,cy,rx,ry,0,a+.5,a+3.4);g.stroke();
   g.strokeStyle='rgba(170,215,255,'+(al*fade*.45).toFixed(2)+')';g.lineWidth=lw*.7;g.beginPath();g.ellipse(x+.5,cy,rx+2,ry+.8,0,a+3.7,a+5.6);g.stroke()}
  g.restore()}}
function withPS(x,y){g.translate(x,y);g.scale(PS,PS);g.translate(-x,-y)}
function drawBody(p,opt,x,y,su,ghost){g.save();withPS(x,y);const f0=p.f;
 try{
  if(p.rot){const cy=y-9-(p.air||0);g.translate(x,cy);g.rotate(p.rot);g.translate(-x,-cy)}
  /* spin: the body turns (squeezes to edge-on, then flips to the other side and back) */
  if(su>=0){const c=Math.cos(su*Math.PI*2);g.translate(x,0);g.scale(Math.max(.18,Math.abs(c)),1);g.translate(-x,0);if(c<0)p.f=-(f0||1)}
  /* hurdle: crouch to load, lean into the leap, squash on the landing */
  if(p.hurT>0){const u=1-p.hurT/p.hur0;if(u<.14||u>.86){const k=u<.14?Math.sin(u/.14*Math.PI):Math.sin((u-.86)/.14*Math.PI);g.translate(x,y);g.scale(1+.1*k,1-.17*k);g.translate(-x,-y)}
   else{const lean=Math.sin(clamp((u-.14)/.72,0,1)*Math.PI)*.2*(f0||1),cy=y-8-(p.air||0);g.translate(x,cy);g.rotate(lean);g.translate(-x,-cy)}}
  if(ghost){const b=p.ball;p.ball=false;drawPlayer0(p,opt,x,y);p.ball=b}else drawPlayer0(p,opt,x,y)}
 finally{p.f=f0;g.restore()}}
/* a round football helmet seen from the side: shell, stripe, ear hole, facemask inside the outline */
function helmetR(cx,cy,f,T,HL,HD,SK){g.save();g.translate(Math.round(cx)+.5,Math.round(cy)+.5);g.scale(f>0?1:-1,1);
 const E=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()};
 E(0,0,6.4,5.8,OUTL);E(0,0,5.4,4.8,T.h);
 g.save();g.beginPath();g.ellipse(0,0,5.4,4.8,0,0,7);g.clip();g.fillStyle=T.a;g.fillRect(-.8,-5,1.7,10);E(-5,1,2.6,5,HD);g.restore();
 E(-1.6,-2.6,2.4,1,HL);
 E(-1.2,.6,1.5,1.4,HD);E(-1.2,.6,.6,.6,'#05070a');
 E(3.6,1.4,1.9,2.2,SK);
 g.strokeStyle='#2e343d';g.lineWidth=1.1;g.beginPath();g.moveTo(.9,-.6);g.lineTo(4.9,-.6);g.moveTo(.9,1.6);g.lineTo(5.1,1.6);g.moveTo(1.6,3.6);g.lineTo(4.4,3.6);g.moveTo(5.1,-1.2);g.lineTo(5.1,4);g.stroke();
 g.restore()}
/* owner Nov 29 (v821): a real kicking motion. p.kP = seconds from contact (backswing -0.22..-0.08, whip to the ball -0.08..0, follow through 0..0.18, recover to 0.6);
   p.kneel = the holder on one knee with his hands out for the ball. Legs are two segments (thigh + shank) so the knee bends and the foot whips through. */
function kickAng(tk){const ez=v=>v*v*(3-2*v);
 if(tk<-.08)return -1.05*ez(Math.min(1,(tk+.22)/.14));
 if(tk<0)return -1.05+1.65*Math.pow((tk+.08)/.08,1.4);
 if(tk<.18)return .6+1.4*Math.sin(tk/.18*Math.PI/2);
 return 2.0-1.8*ez(Math.min(1,(tk-.18)/.42))}
function kickBody(p,x,y,f,T,K,D,PD,SH,SK,SKD,HL,HD){
 const L=(x0,y0,x1,y1,w,c)=>{g.lineCap='butt';g.strokeStyle=OUTL;g.lineWidth=w+2;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};
 if(p.kneel&&p.ball){/* owner Dec 2: taking a knee: upright, one knee down, ball held to the chest, head down */
  parts(x,y,f,[[-9,-3,9,3,T.p],[-10,-2,3,2,SH],[-1,-9,6,3,PD],[3,-6,3,6,T.p],[3,-1,5,2,SH],[-4,-19,9,10,T.j],[-4,-19,9,1,K],[-4,-10,9,1,D],[-1,-15,2,2,T.a],[2,-17,4,2,SK],[2,-14,4,2,SKD]]);
  helmetR(x+f*3,y-23,f,T,HL,HD,SK);fball(x+f*7,y-14,f>0?-.8:.8,1);return}
 if(p.kneel){
  parts(x,y,f,[[-9,-3,9,3,T.p],[-10,-2,3,2,SH],[-1,-9,6,3,PD],[3,-6,3,6,T.p],[3,-1,5,2,SH],
   [-4,-19,9,10,T.j],[-4,-19,9,1,K],[-4,-10,9,1,D],[-1,-15,2,2,T.a],[3,-17,9,2,SK],[4,-14,8,2,SKD]]);
  helmetR(x+f*2,y-24,f,T,HL,HD,SK);if(p.ball)fball(x+f*10,y-15,f>0?-.3:.3,1);return}
 const tk=p.kP,th=kickAng(tk),bend=tk<-.08?.6:tk<0?.6*(-tk/.08):tk<.18?0:.5*Math.min(1,(tk-.18)/.42),
  lean=(tk<-.08?-.12:tk<0?0:tk<.2?.2:.07)*f,hx=x,hy=y-11;
 const a=th*.8-.1,b=th*1.15-bend,kx=hx+f*Math.sin(a)*6,ky=hy+Math.cos(a)*6,fx=kx+f*Math.sin(b)*6,fy=ky+Math.cos(b)*6;
 g.save();
 /* plant leg (the far one) */
 L(hx,hy,x-f*1,y-1,3.4,PD);g.fillStyle=OUTL;g.fillRect(x-f*1-3,y-3,7,4);g.fillStyle=SH;g.fillRect(x-f*1-2,y-2,5,2);
 /* kicking leg: thigh, shank, shoe */
 L(hx,hy,kx,ky,3.6,T.p);L(kx,ky,fx,fy,3.2,T.p);
 {const ex=fx+f*Math.sin(b)*2.4,ey=fy+Math.cos(b)*2.4;L(fx,fy,ex,ey,3.4,SH)}
 /* torso leans with the swing */
 g.translate(hx,hy);g.rotate(lean);
 g.fillStyle=OUTL;g.fillRect(-5,-13,10,14);g.fillStyle=T.j;g.fillRect(-4,-12,8,11);g.fillStyle=K;g.fillRect(-4,-12,8,1.5);g.fillStyle=D;g.fillRect(-4,-3,8,1.5);g.fillStyle=T.a;g.fillRect(-1,-8,2,3);
 /* arms swing against the kick for balance */
 const sw=Math.max(-1,Math.min(1,th*.7));L(0,-10,f*(4+3*sw),-10+4+2*Math.abs(sw),2.6,SK);L(0,-10,-f*(4+4*sw),-10+3+1.5*Math.abs(sw),2.6,SKD);
 g.restore();
 const hax=hx+Math.sin(lean)*17,hay=hy-Math.cos(lean)*17;
 helmetR(hax,hay-2,f,T,HL,HD,SK)}
function drawPlayer0(p,opt,x,y){
 const T=TEAMS[p.side],mv=Math.hypot(p.vx,p.vy)>10,f=p.f||1,K=sh(T.j,.28),D=sh(T.j,-.28),PD=sh(T.p,-.25),SH='#1c1c24',SK=p.skin,SKD=sh(p.skin,-.25),HL=sh(T.h,.55),HD=sh(T.h,-.3),MK='#e9edf2';
 {const sw0=p.air>0?Math.max(6,12-Math.round(p.air*.4)):12;g.fillStyle='rgba(0,0,0,'+(p.air>0?Math.max(.15,.34-p.air*.012):.34).toFixed(2)+')';g.fillRect(x-sw0/2,y-1,sw0,3)}
 if(p.air>0)y-=Math.round(p.air);
 if(p.kP!=null||p.kneel)return kickBody(p,x,y,f,T,K,D,PD,SH,SK,SKD,HL,HD);
 if(p.dcT>0){ /* diving catch: airborne, body flat, arms stretched to the ball */
  const air=p.dcT>.1?Math.round(Math.sin(clamp(1-(p.dcT-.1)/.4,0,1)*Math.PI)*9):0;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-9,y-1,18,3);
  parts(x,y-air,f,[[-11,-6,5,4,PD],[-12,-3,2,2,SH],[-6,-8,10,6,T.j],[-6,-8,10,2,K],[-3,-6,3,3,T.a],[4,-9,5,6,T.h],[4,-9,3,1,HL],[7,-7,3,3,MK],[8,-10,5,2,SK],[8,-6,5,2,SK]]);
  if(p.ball||G.pl&&G.pl.dcatch===p)fball(x+f*14,y-air-9,0,1);return}
 /* owner Nov 27: hurdle in the air. Lead leg out straight, trail leg tucked, free arm thrown back, ball tucked high */
 if(p.hurT>0){const u=1-p.hurT/p.hur0;if(u>=.14&&u<=.86){const e=Math.round(2*Math.sin((u-.14)/.72*Math.PI)),PK=sh(T.p,-.25);
  parts(x,y,f,[[-6,-10,4,2,T.p],[-8,-15,2,6,T.p],[-9,-17,3,2,SH],
   [1,-11,6+e,2,T.p],[1,-10,6+e,1,PK],[6+e,-14,2,4,SH],
   [-3,-12,6,2,PD],
   [-2,-18,6,6,T.j],[-2,-18,6,1,K],[-2,-13,6,1,D],
   [-4,-19,10,3,T.j],[-4,-19,10,1,K],
   [0,-16,2,3,T.a],
   [-10,-21,6,2,SK],[-5,-20,2,2,T.j],
   [2,-15,5,2,SK],[1,-16,2,2,T.j],
   [-1,-21,4,2,SKD]]);
  helmetR(x+f*2,y-26,f,T,HL,HD,SK);if(p.ball)fball(x+f*6,y-17,f>0?-.3:.3,1);return}}
 /* owner Nov 27: truck. Body bent low, shoulder pad leading, forearm braced, legs driving */
 if(p.trkT>0){const sw=Math.sin(p.ph*Math.PI),fw=sw>0;y+=Math.abs(sw)>.6?-1:0;
  parts(x,y,f,[
   ...(fw?[[2,-8,2,6,T.p],[2,-2,4,2,SH],[-9,-7,6,2,T.p],[-11,-7,2,3,SH]]:[[0,-8,2,6,T.p],[0,-2,4,2,SH],[-8,-6,5,2,T.p],[-10,-5,3,2,SH]]),
   [-4,-10,6,2,PD],
   [-3,-13,6,4,T.j],[0,-15,6,4,T.j],[-3,-13,6,1,K],[0,-15,6,1,K],[-3,-10,6,1,D],
   [1,-13,2,2,T.a],
   [4,-17,7,5,T.j],[4,-17,7,1,K],[10,-16,1,3,D],
   [7,-12,4,2,SK],[6,-13,2,2,T.j],
   [-1,-11,5,2,SK],
   [7,-18,3,2,SKD]]);
  helmetR(x+f*11,y-19,f,T,HL,HD,SK);if(p.ball)fball(x+f*3,y-11,f>0?-.5:.5,1);return}
 if(p.dive>0||(p.down>0&&!(p.tkU<1))||p.trip>0){ /* stretched out / on the ground */
  const dv=p.dive>0;
  parts(x,y,f,[[-9,-6,5,4,PD],[-10,-3,2,2,SH],[-5,-8,9,6,T.j],[-5,-8,9,2,K],[-2,-6,3,3,T.a],[3,-9,5,6,T.h],[3,-9,3,1,HL],[6,-7,3,3,MK],[1,dv?-11:-3,4,2,SK]]);
  if(p.ball)fball(x+f*8,y-12,0,1);return}
/* linemen get down in a three-point stance until the snap */
 if((p.role==='ol'||p.role==='dl')&&G.phase==='presnap'||(p.role==='ol'||p.role==='dl')&&G.phase==='play'&&G.pl&&G.pl.t<G.pl.snapT&&!G.pl.ko&&G.pl.pl.k!=='ret'){
  parts(x,y,f,[[-6,-5,4,5,T.p],[-7,-1,3,2,SH],[-1,-4,4,4,T.p],[1,-1,4,2,SH],[-6,-10,6,5,PD],[-6,-10,6,1,K],
   [-3,-12,10,5,T.j],[-3,-12,10,1,K],[-3,-8,10,1,D],[-1,-10,2,2,T.a],[4,-13,3,3,T.j],
   [6,-8,2,8,SK],[5,-1,4,1,SKD],
   [7,-12,3,1,SKD]]);
  helmetR(x+f*10,y-14,f,T,HL,HD,SK);return}
 const sw=mv?Math.sin(p.ph*Math.PI):0,cw=mv?Math.cos(p.ph*Math.PI):0,fast=mv&&Math.hypot(p.vx,p.vy)>50;
 const by=mv?-(Math.abs(cw)>.55?1:0):0,ln=mv?(fast?2:1):0,sA=Math.round(sw*(fast?4:3)),sB=-sA,liA=cw>.3?2:0,liB=cw<-.3?2:0,aA=Math.round(-sw*2.4),aB=-aA;
 const ps=[
  [-3+sA,-8-liA+by*0,2,6-liA,T.p],[-3+sA+(sA>1?1:0),-2-liA,3,2,SH],       /* back leg + shoe */
  [1+sB,-8-liB,2,6-liB,T.p],[1+sB+(sB>1?1:0),-2-liB,3,2,SH],              /* front leg + shoe */
  [-3+ln,-9+by,6,2,PD],                                                    /* hips and belt */
  [-3+ln,-14+by,6,6,T.j],[-3+ln,-14+by,6,1,K],[-3+ln,-9+by,6,1,D],         /* torso */
  [-5+ln,-15+by,10,3,T.j],[-5+ln,-15+by,10,1,K],                           /* shoulder pads */
  [-1+ln,-12+by,2,3,T.a],                                                  /* number */
  ...(p.pose==='up'||p.pose==='blk'?[[-4+ln,-25+by,2,10,SK],[-4+ln,-15+by,2,2,T.j],[3+ln,-26+by,2,11,SK],[3+ln,-15+by,2,2,T.j]]   /* both arms straight up */
   :p.spinT>0?[[-10+ln,-13+by,7,2,SK],[-5+ln,-14+by,2,2,T.j],[3+ln,-13+by,7,2,SK],[3+ln,-14+by,2,2,T.j]]   /* arms out wide in the spin */
   :p.thrT>0?(p.thrT>.22?[[-6+ln,-26+by,2,10,SK],[-6+ln,-17+by,2,2,T.j],[3+ln,-14+by,6,2,SK],[2+ln,-12+by,2,2,T.j]]:[[3+ln,-18+by,9,2,SK],[1+ln,-16+by,3,2,T.j],[-5+ln,-12+by,2,5,SK],[-5+ln,-13+by,2,2,T.j]])
   :p.pose==='reach'?[[3+ln,-14+by,7,2,SK],[2+ln,-11+by,7,2,SK],[-1+ln,-13+by,3,2,T.j]]   /* hands out in front */
   :[[-5+ln+aB,-12+by+(mv?(aB>0?-1:1):0),2,5,SK],[-5+ln+aB,-13+by+(mv?(aB>0?-1:1):0),2,2,T.j],[3+ln+aA,-12+by+(mv?(aA>0?-1:1):0),2,5,SK],[3+ln+aA,-13+by+(mv?(aA>0?-1:1):0),2,2,T.j]]),  /* arms */
  [-2+ln,-16+by,4,2,SKD],                                                  /* neck */
  [-2+ln,-16+by,4,1,SKD]
 ];
 parts(x,y,f,ps);
 helmetR(x+f*ln,y-21+by,f,T,HL,HD,SK);
 if(p.ball){if(p.spinT>0)fball(x+f*10,y-13,0,1);else if(p.pose==='up')fball(x+f*1,y-28,0,1);else if(p.pose==='reach')fball(x+f*11,y-13,0,1);else fball(x+f*7,y-12,f>0?-.35:.35,1)}
 if(opt&&opt.ring){g.strokeStyle='#4aa0ff';g.lineWidth=1;g.beginPath();g.ellipse(x+.5,y+.5,11,5,0,0,7);g.stroke()}}

function fball(x,y,ang,sc){sc=sc||1;g.save();g.translate(Math.round(x)+.5,Math.round(y)+.5);g.rotate(ang||0);g.scale(sc,sc);
 g.fillStyle='#2a1608';g.beginPath();g.ellipse(0,0,4.6,2.8,0,0,7);g.fill();g.fillStyle='#93582a';g.beginPath();g.ellipse(0,-.2,3.9,2.1,0,0,7);g.fill();g.fillStyle='#b06c36';g.beginPath();g.ellipse(-.2,-.8,2.8,.9,0,0,7);g.fill();
 g.fillStyle='#f0e6d2';g.fillRect(-1.6,-.5,3.2,.8);g.fillRect(-1,-1.3,.6,2.6);g.fillRect(.4,-1.3,.6,2.6);g.fillRect(-2.4,-1.3,.5,2.6);
 g.restore()}
function star(x,y,r,fill,line){g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,rr=k%2?r*.45:r;g.lineTo(Math.round(x+Math.cos(a)*rr)+.5,Math.round(y+Math.sin(a)*rr*.8)+.5)}g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=line;g.lineWidth=1;g.stroke()}

/* DB-BEGIN: defense brain (owner Nov 28): the defense watches how you play and adjusts, smarter by difficulty.
   It tracks your calls (run/pass), throw depth, favourite target and scrambles, weighting recent plays and plays that hurt it most.
   ROOKIE barely adapts and still blows coverages; PRO adjusts after a few plays; VARSITY adjusts fast, reads down and distance, and has
   watched your film from earlier games. Answers: deep balls -> 2-deep / 3-deep / quarters shells with deeper safeties and bigger cushions;
   one go-to receiver -> a safety bracketing him over the top (and the zone player locks on); quick game -> press man and more blitz;
   run heavy -> a safety in the box; scrambling QB -> a linebacker spies him. */
const DIQ=[.25,.62,1],DDK=[.8,.88,.93],DFILM=[0,.3,.65];
const dbNew=()=>({n:0,pass:0,run:0,scr:0,thr:0,deep:0,mid:0,short:0,tg:{}});
function dbIQ(){return DIQ[CFG.lvl]||DIQ[0]}
function dbT(){if(!G.tn){let f=null;try{f=JSON.parse(localStorage.getItem('vs-vb-film')||'null')}catch(e){}const T=dbNew(),k=DFILM[CFG.lvl]||0;
  if(f&&k&&!G.vs)for(const a in T){if(a==='tg'){for(const r in f.tg||{})T.tg[r]=(f.tg[r]||0)*k}else T[a]=(f[a]||0)*k}G.tn=T}return G.tn}
function dbSnap(k){if(k!=='pass'&&k!=='run')return;const T=dbT(),dk=DDK[CFG.lvl]||.85;for(const a in T){if(a==='tg'){for(const r in T.tg)T.tg[r]*=dk}else T[a]*=dk}T.n++;T[k]++}
function dbThrow(air,r){const T=dbT();T.thr++;T[air>=18?'deep':air>=8?'mid':'short']++;if(r&&r.key)T.tg[r.key]=(T.tg[r.key]||0)+1}
function dbScr(){const T=dbT();T.scr++}
/* a play that hurt the defense counts extra */
function dbEnd(S,kind,x){if(!G||!G.tn||!S||!S.pl||(S.pl.k!=='pass'&&S.pl.k!=='run'))return;const T=G.tn,yd=(x-G.los)/YD,big=kind==='td'||yd>=15;if(!big)return;
 if(S.qbRan)T.scr+=.8;else if(S.thrown&&S.air!=null){T[S.air>=18?'deep':S.air>=8?'mid':'short']+=.8;if(S.tgK)T.tg[S.tgK]=(T.tg[S.tgK]||0)+.8}else if(S.pl.k==='run')T.run+=.5}
function dbSave(){if(!G||!G.tn||G.vs)return;try{localStorage.setItem('vs-vb-film',JSON.stringify(G.tn))}catch(e){}}
/* the plan for this play: coverage weights, blitz chance and the special calls */
function dbPlan(pl){const T=dbT(),iq=dbIQ(),k=pl.k,D={bz:.17,w:{c2:2,c3:3,c4:2,c2m:1,c3m:1,man:1},sd:0,cu:1,spy:0,box:0,brk:null,late:1-iq*.7,msg:''};
 if(k!=='pass'&&k!=='run')return D;
 /* ROOKIE: some plays it just calls something at random */
 if(Math.random()<(1-iq)*.6)return D;
 const conf=clamp(T.n/5,0,1),a=iq*conf,th=Math.max(1,T.thr),deep=T.deep/th,shortQ=T.short/th,run=T.n?T.run/T.n:0,scr=T.pass?T.scr/T.pass:0;
 let fav=null,fs=0;for(const r in T.tg){const s=T.tg[r]/th;if(s>fs){fs=s;fav=r}}
 const w=D.w,msgs=[];
 if(T.thr>=2&&deep>.3){const d=a*(deep-.2)*1.6;w.c2+=5*d;w.c4+=5*d;w.c3+=3*d;w.man*=1-.8*d;w.c2m*=1-.5*d;D.bz*=1-.85*Math.min(1,d);D.sd=34*d;D.cu=1+1.1*d;if(d>.3)msgs.push('THEY ARE ONTO THE DEEP BALL')}
 if(T.thr>=2&&shortQ>.45){const d=a*(shortQ-.35)*1.6;w.man+=4*d;w.c2m+=2*d;w.c3m+=2*d;D.bz+=.2*d;D.cu*=1-.45*Math.min(1,d);if(d>.3)msgs.push('PRESS COVERAGE ON THE SHORT GAME')}
 if(fav&&T.thr>=3&&fs>.38&&a*fs>.22){D.brk=fav;msgs.push('DOUBLE TEAM ON @B')}
 if(T.n>=3&&run>.55&&a*(run-.4)>.08){D.box=1;w.c3+=2;w.c3m+=1.5;w.c4*=.5;w.c2*=.6;if(k==='pass'&&iq>.9)D.bz+=.05;msgs.push('EIGHT IN THE BOX')}
 if(T.scr>=1.5&&scr>.18&&a*scr>.1){D.spy=1;D.bz*=.7;msgs.push('QB SPY')}
 /* PRO and VARSITY read the situation: 3rd and long sits deep, short yardage and the red zone tighten up */
 if(iq>.5){const togo=(G.fd-G.los)/YD,rz=(GOAL-G.los)/YD;
  if(G.down>=3&&togo>=8){w.c2+=2*iq;w.c4+=3*iq;w.man*=.6;D.sd+=10*iq;D.cu*=1.2;D.bz*=.7}
  else if(G.down>=3&&togo<=2){w.man+=2*iq;w.c3m+=1;D.bz+=.12*iq;if(k==='run')D.box=1}
  if(rz<=20){w.man+=1.5*iq;w.c2m+=1;D.sd=Math.min(D.sd,0)-10;D.cu*=.8}}
 D.bz=clamp(D.bz,.03,.45);D.msg=msgs.join(' - ');return D}
function dbCov(D,blitz){if(blitz)return pick(D.w.man>2||D.spy?['blitz1','blitz1','blitz3']:['blitz1','blitz3']);let s=0;for(const c in D.w)s+=Math.max(0,D.w[c]);let r=Math.random()*s;for(const c in D.w){r-=Math.max(0,D.w[c]);if(r<=0)return c}return 'c3'}
/* after the coverage is set: deeper safeties, spy, box safety, bracket */
function dbApply(S,pl,cb0,cb1,s0,s1,LB){const D=S.dp;if(!D)return;
 [s0,s1].forEach(d=>{if(d.zone&&d.zone.x-G.los>80)d.zone.x=Math.min(GOAL+EZ-10,d.zone.x+D.sd)});
 if(D.sd>12)[cb0,cb1].forEach(d=>{if(d.zone&&d.zone.x-G.los>60)d.zone.x+=D.sd*.5});
 if(D.sd>14)[s0,s1].forEach(d=>{if(d.zone&&!d.man)d.shL='DEEP'});
 if(D.cu<.75&&!S.blitz)[cb0,cb1,s0,s1,...LB].forEach(d=>{if(d.man&&!d.late)d.shL='PRESS'});
 if(D.box&&!s1.man&&!S.blitz){s1.zone={x:G.los+34,y:CY+rnd(-20,20)};s1.box=1;s1.shL='BOX';if(pl.k==='run')s1.fr=rnd(.45,.9)}
 if(D.spy&&!LB[1].blitz){const b=LB[1];b.zone=null;b.man=null;b.spy=1;b.shL='SPY';b.fr=pl.k==='run'?rnd(.6,1.1):9}
 if(D.brk&&P[D.brk]&&!S.blitz){const f=P[D.brk];let h=null;
  /* over the top: the safety on his side (or the free one); for a TE or RB it is a linebacker underneath */
  if(f.key==='te'||f.key==='rb'){h=LB.find(b=>!b.blitz&&!b.spy&&b.man!==f)}else{const c=[s0,s1].filter(d=>!d.man&&!d.box);h=c.sort((p,q)=>Math.abs(p.y0-f.y0)-Math.abs(q.y0-f.y0))[0]||null}
  if(h){h.brk=f;h.man=null;h.zone=null;h.shL='DOUBLE'}
  /* VARSITY: whoever is on him plays tighter */
  if(dbIQ()>.9)[cb0,cb1,s0,s1,...LB].forEach(d=>{if(d.man===f)d.cush=Math.max(5,(d.cush||10)*.7)})}
 dbReadForm(S,pl,cb0,cb1,s0,s1,LB);
 const m0=(D.msg||'').split(' - ')[0].replace('@B',D.brk&&P[D.brk]&&P[D.brk].name?String(P[D.brk].name).trim().split(/\s+/).pop():'YOUR TOP TARGET');
 /* the defense disguises it: nothing shows before the snap; a new adjustment gets the big banner when the shift fires */
 S.shNew=m0&&m0!==G.dbMsg?m0:'';if(m0)G.dbMsg=m0;else G.dbMsg=''}
/* movement for the special jobs; returns true when it set the target */
function dbMove(d,S,Q,o){if(d.spy){if(S.carrier)return false;/* mirror the QB a few yards past the line, then come when he runs */o.tx=Math.max(G.los+30,Q.x+60);o.ty=Q.y;o.sp=d.spd*1.1;if(S.ball&&!S.ball.done){o.tx=S.land.x;o.ty=S.land.y}return true}
 if(d.brk){if(S.carrier||(S.ball&&!S.ball.done))return false;const f=d.brk;if(S.pl.k==='run'&&d.fr<=S.t)return false;
  const dp=d.role==='lb'?-6:30;o.tx=Math.max(f.x+dp,d.role==='lb'?f.x-8:G.los+50);o.ty=f.y+(CY-f.y)*.12;o.sp=d.spd*(d.role==='lb'?1:1.05);return true}
 return false}
/* THE SHIFT (owner Nov 28: "when they do make the shift make it happen right as the play starts, make it look cool, be creative").
   Before the snap the defense shows its normal look (a disguise). The instant you snap, every player who is part of an adjustment
   bursts into his real spot: dust off the plant foot, after-images trailing him, a speed streak, an orange ring and a tag (SPY, DOUBLE,
   BOX, DEEP, PRESS). A new adjustment also gets a full-width slash banner with a flash and a whoosh. ROOKIE and PRO defenders give
   it away a little before the snap (the shifters fidget toward where they are going); VARSITY stands dead still. */
const COVN={c2:'COVER 2',c3:'COVER 3',c4:'QUARTERS',c2m:'COVER 2 MAN',c3m:'COVER 3 MAN',man:'MAN FREE',blitz1:'BLITZ',blitz3:'FIRE ZONE'};
/* owner Nov 28: the audible starts BEFORE the snap and runs on its own clock (S.shClk), not on the snap. A moment after you line up,
   the caller flashes the sign, then the shifters dash to their new spots. Snap mid-shift and they finish it during the play. */
const SHT=.5,SHSIG=.32;
/* v814 (owner Nov 29): the defense reads the formation. It lines up in its normal look, then the audible slides it to match: 3+ receivers
   to one side (TRIPS, or BUNCH when they are stacked tight) pull a safety and a linebacker (a corner too on a bunch) over; the RB split out
   (EMPTY) sends a linebacker to him. ROOKIE often misses it, PRO usually sees it, VARSITY always does. */
function dbHeavy(){const R=[P.wr0,P.wr1,P.wr2,P.te].filter(Boolean),top=R.filter(r=>r.y<CY),bot=R.filter(r=>r.y>=CY),h=bot.length>=top.length?bot:top;if(h.length<3)return null;
 const ys=h.map(r=>r.y);return{y:ys.reduce((a,b)=>a+b,0)/ys.length,w:Math.max(...ys)-Math.min(...ys)}}
function dbReadForm(S,pl,cb0,cb1,s0,s1,LB){if(pl.k==='ret'||S.blitz||Math.random()>.3+.7*dbIQ()+(dbIQ()>.9?1:0))return;
 const h=dbHeavy(),free=a=>a.filter(d=>!d.man&&!d.box&&!d.brk&&!d.spy&&!d.blitz&&!d.shL);
 if(h){const by=a=>a.sort((p,q)=>Math.abs(p.y0-h.y)-Math.abs(q.y0-h.y))[0],tag=h.w<=34?'BUNCH':'TRIPS',pick2=[by(free([s0,s1])),by(free(LB.slice()))];if(tag==='BUNCH')pick2.push(by([cb0,cb1].filter(d=>!d.shL)));
  pick2.forEach(d=>{if(!d)return;d.shL=tag;if(d.zone)d.zone.y+=(h.y-d.zone.y)*(d.role==='lb'?.6:.5)});return}
 if(P.rb&&Math.abs(P.rb.y-CY)>48&&P.rb.x>G.los-34){const b=free(LB.slice()).sort((p,q)=>Math.abs(p.y0-P.rb.y)-Math.abs(q.y0-P.rb.y))[0];if(b){b.zone=null;b.man=P.rb;b.cush=b.cush||9;b.shL='EMPTY'}}}
function dbShiftTarget(d,S){const Q=P.qb,los=G.los;
 if(d.spy)return{x:Math.max(los+30,Q.x+60),y:Q.y};
 if(d.brk){const f=d.brk;return d.role==='lb'?{x:Math.max(los+14,f.x+12),y:f.y+(CY-f.y)*.15}:{x:Math.max(f.x+56,los+62),y:f.y+(CY-f.y)*.12}}
 if(d.box)return{x:d.zone.x,y:d.zone.y};
 if(d.shL==='TRIPS'||d.shL==='BUNCH'){const h=dbHeavy();if(h)return{x:d.x+(d.shL==='BUNCH'&&d.role==='cb'?10:0),y:d.y+(h.y-d.y)*(d.role==='lb'?.6:.55)}}
 if(d.shL==='EMPTY'&&P.rb)return{x:Math.max(los+10,P.rb.x+8),y:P.rb.y};
 if(d.shL==='DEEP')return{x:d.x+S.dp.sd*.9+10,y:d.y+(d.zone?(d.zone.y-d.y)*.35:0)};
 if(d.shL==='PRESS'&&d.man)return{x:d.man.x+5,y:d.man.y};
 return null}
/* call it: work out who moves; the sign goes up now, the players move SHSIG later */
function dbShiftGo(S){if(S.shTrig)return;S.shTrig=1;if(!P||!P.def)return;const sh=[],t0=(S.shClk||0)+SHSIG;
 P.def.forEach(d=>{if(!d.shL)return;const t=dbShiftTarget(d,S);if(!t||Math.hypot(t.x-d.x,t.y-d.y)<6)return;d.shf={x1:t.x,y1:clamp(t.y,6,FH-6),T:SHT,t0};sh.push(d)});
 if(!sh.length)return;S.shOn=1;S.gh=[];
 const who=P.lb.find(b=>b.spy)||P.lb[1]||sh[0];G.aud2={l:1.4,L:1.4,p:who,t2:covOn()?(COVN[S.cov]||''):''};sfx.tap()}
function dbShiftTick(dt){const S=G.pl;if(!S||!P||!P.def||S.pl.k==='ret')return;S.shClk=(S.shClk||0)+dt;
 if(S.shAt==null)S.shAt=rnd(.45,.85);
 if(!S.shTrig&&S.shClk>=S.shAt)dbShiftGo(S);
 const stop=S.carrier||(S.ball&&!S.ball.done)||S.done;
 P.def.forEach(d=>{const f=d.shf;if(!f)return;if(stop){d.shf=null;d.shEnd=S.shClk;return}
  const u=(S.shClk-f.t0)/f.T;if(u<0)return;
  if(f.x0==null){f.x0=d.x;f.y0=d.y;dust(d.x,d.y,7,'#d8c9a0');grass(d.x,d.y,4);if(!S.shBoom){S.shBoom=1;G.shk=Math.max(G.shk||0,.12);sfx.shift()}}
  if(u>=1){d.x=d.tx=d.x0=f.x1;d.y=d.ty=d.y0=f.y1;d.vx=d.vy=0;d.shf=null;d.shEnd=S.shClk;return}
  const e=1+2.4*Math.pow(u-1,3)+1.4*Math.pow(u-1,2),ox=d.x,oy=d.y;/* ease out back */
  d.x=f.x0+(f.x1-f.x0)*e;d.y=f.y0+(f.y1-f.y0)*e;d.vx=(d.x-ox)/Math.max(dt,.001);d.vy=(d.y-oy)/Math.max(dt,.001);d.f=f.x1>=f.x0?1:-1;d.ph=(d.ph||0)+.12;
  if((d.ghT=(d.ghT||0)-dt)<=0){d.ghT=.035;S.gh.push({p:d,x:d.x,y:d.y,l:.26})}});
 S.gh=(S.gh||[]).filter(q=>(q.l-=dt)>0)}
/* pre-snap tell for ROOKIE and PRO: before the audible the shifters lean and bounce toward their real spot */
function dbTell(p){if(!G||G.phase!=='presnap'||!p.shL||CFG.lvl>=2||!G.pl||G.pl.shTrig)return null;const t=dbShiftTarget(p,G.pl);if(!t)return null;const a=Math.atan2(t.y-p.y,t.x-p.x),k=(CFG.lvl===0?2.2:1.2)*(.5+.5*Math.sin(performance.now()/90+p.y));return{x:Math.cos(a)*k,y:Math.sin(a)*k*.6}}
function dbDrawUnder(S){if(!S||!S.shOn)return;const T=S.shClk||0;
 (S.gh||[]).forEach(q=>{g.save();g.globalAlpha=clamp(q.l/.26,0,1)*.42;drawPlayer({...q.p,x:q.x,y:q.y,ball:false},{});g.restore()});
 P.def.forEach(d=>{const mv=d.shf&&d.shf.x0!=null,on=mv||(d.shEnd!=null&&T-d.shEnd<.7);if(!on)return;const x=Math.round(d.x-camX)+.5,y=Math.round(FT+d.y+2)+.5,pu=.5+.5*Math.sin(T*28),k=mv?1:1-(T-d.shEnd)/.7;
  g.lineWidth=2;g.strokeStyle='rgba(255,139,90,'+(.95*k)+')';g.beginPath();g.ellipse(x,y,9+pu*2,4+pu,0,0,7);g.stroke();
  if(mv){const f=d.shf,sx=f.x0-camX,sy=FT+f.y0;const gr=g.createLinearGradient(sx,sy,x,y-6);gr.addColorStop(0,'rgba(255,225,74,0)');gr.addColorStop(1,'rgba(255,225,74,.8)');g.strokeStyle=gr;g.lineWidth=3;g.beginPath();g.moveTo(sx,sy-6);g.lineTo(x,y-6);g.stroke()}
  if(covOn()&&d.shL){g.save();g.globalAlpha=clamp(k,0,1);txt(d.shL,x,y-34,'#ffe14a',1,'c');g.restore()}})}
/* the audible sign: a little signal board on a stick pops up over the caller, flashes AUDIBLE!, then the call (if SHOW THEIR COVERAGE is on) */
function dbDrawSign(){const A=G&&G.aud2;if(!A||A.l<=0||!A.p)return;const u=1-A.l/A.L,p=A.p;
 const t1='AUDIBLE!',t2=A.t2,w=Math.max(tw(t1,1),t2?tw(t2,1):0)+10,h=t2?21:12,pop=u<.12?Math.round((1-u/.12)*-8):0,fade=u>.85?1-(u-.85)/.15:1;
 const x=Math.round(p.x-camX),top=Math.round(FT+p.y)-30-h+pop;g.save();g.globalAlpha=clamp(fade,0,1);
 rect(x-1,top+h,2,10-pop,'#3a2a18');/* the stick */
 const wig=u<.5?Math.round(Math.sin(u*60)*1.5):0;/* he shakes it */
 rect(x-w/2-1+wig,top-1,w+2,h+2,'#000');rect(x-w/2+wig,top,w,h,u%.2<.1&&u<.5?'#fff':'#ff8b5a');rect(x-w/2+wig,top,w,2,'rgba(255,255,255,.5)');
 txt(t1,x+wig,top+3,'#14110a',1,'c',true);if(t2)txt(t2,x+wig,top+12,'#14110a',1,'c',true);
 if(u<.5){g.strokeStyle='rgba(255,225,74,.9)';g.lineWidth=1;[-1,1].forEach(sd=>{const bx=x+wig+sd*(w/2+3);g.beginPath();g.moveTo(bx,top+3);g.lineTo(bx+sd*4,top);g.moveTo(bx,top+h/2);g.lineTo(bx+sd*5,top+h/2);g.moveTo(bx,top+h-3);g.lineTo(bx+sd*4,top+h);g.stroke()})}
 g.restore()}
const covOn=()=>SET.cov!==false;/* Settings: SHOW THEIR COVERAGE */
/* DB-END */

