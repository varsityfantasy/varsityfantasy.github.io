/* v266 start screen: title, your numbers, how to play, the power-ups, and a pulsing tip-off button. The ball bobs with its flight path shown. */
function fgReady(c,g,W,H,s,bb,top){
  const now=performance.now()/1000,dly=g.mode==='daily',my=ME.uid?fgRec(ME.uid):{},d=ME.uid?fgDay(ME.uid):null,sk=ME.uid?fgStreak(ME.uid):0;
  const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)};
  const fit=(txt,font,max,px)=>{let f=px;c.font=font.replace('#',Math.round(f));while(c.measureText(txt).width>max&&f>8){f-=1;c.font=font.replace('#',Math.round(f))}return f};
  /* dim the field a little so the screen reads */
  const vg=c.createLinearGradient(0,0,0,H);vg.addColorStop(0,'rgba(3,8,22,.78)');vg.addColorStop(.42,'rgba(3,8,22,.25)');vg.addColorStop(.62,'rgba(3,8,22,.35)');vg.addColorStop(1,'rgba(3,8,22,.85)');c.fillStyle=vg;c.fillRect(0,0,W,H);
  /* flight path preview: the arc one tap makes */
  c.save();c.fillStyle='rgba(255,255,255,.55)';let px=g.x,py=g.y,vy=-7.2*s;for(let i=0;i<34;i++){px+=3.4*s;vy+=.42*s;py+=vy;if(i%2===0){c.globalAlpha=.65*(1-i/34);c.beginPath();c.arc(px+22*s,py,2.4*s,0,7);c.fill()}}c.restore();
  const cx=W/2,mw=Math.min(W-32,400);
  /* title */
  const ty=top+64*s,title=bb?'HOOPS':'FIELD GOAL';c.save();c.textAlign='center';
  fit(title,'900 italic #px system-ui,sans-serif',mw,58*s);
  const tg=c.createLinearGradient(0,ty-48*s,0,ty+6*s);tg.addColorStop(0,'#FFF3C4');tg.addColorStop(.55,'#FFC23D');tg.addColorStop(1,'#E8891C');
  c.lineWidth=8*s;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(title,cx,ty);c.shadowColor='rgba(255,194,61,.65)';c.shadowBlur=24*s+Math.sin(now*2.4)*8*s;c.fillStyle=tg;c.fillText(title,cx,ty);c.shadowBlur=0;
  /* shine sweeping across the title */
  const tw=c.measureText(title).width,sx=cx-tw/2+((now*.45)%1.6-.3)*tw;c.globalCompositeOperation='source-atop';const sh=c.createLinearGradient(sx-30*s,0,sx+30*s,0);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(.5,'rgba(255,255,255,.75)');sh.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=sh;c.fillText(title,cx,ty);c.globalCompositeOperation='source-over';
  /* mode pill */
  const ml=dly?'DAILY CHALLENGE · TRY '+Math.min(FG_TRIES,FG_TRIES-fgTriesLeft()+1)+' OF '+FG_TRIES:'UNLIMITED';c.font=`800 ${Math.round(12*s)}px system-ui,sans-serif`;const mlw=c.measureText(ml).width+26*s;
  rr(cx-mlw/2,ty+14*s,mlw,24*s,12*s);c.fillStyle=dly?'rgba(255,194,61,.18)':'rgba(47,107,255,.25)';c.fill();c.strokeStyle=dly?'#FFC23D':'#5B8CFF';c.lineWidth=1.5;c.stroke();c.fillStyle=dly?'#FFD66B':'#BFD3FF';c.fillText(ml,cx,ty+30.5*s);
  if(g.gold){c.fillStyle='#FFD54A';c.font=`800 ${Math.round(12*s)}px system-ui,sans-serif`;c.fillText('GOLDEN BALL · '+sk+'-DAY STREAK',cx,ty+56*s)}
  c.restore();
  /* your numbers */
  const best=dly?(d&&d.best)||0:(+my.best||0),stats=[[dly?'BEST TODAY':'BEST RUN',best?best+' pts':'–'],[dly?'TRIES LEFT':'RUNS',dly?String(fgTriesLeft()):String(+my.runs||0)],['STREAK',sk+(sk===1?' day':' days')]];
  const sy=ty+(g.gold?70:50)*s,bw=(mw-16*s)/3;stats.forEach(([l,v],i)=>{const x=cx-mw/2+i*(bw+8*s);c.save();rr(x,sy,bw,48*s,12*s);c.fillStyle='rgba(5,12,30,.72)';c.fill();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.stroke();
    c.textAlign='center';c.fillStyle='#98A8BA';c.font=`800 ${Math.round(9.5*s)}px system-ui,sans-serif`;c.fillText(l,x+bw/2,sy+17*s);c.fillStyle='#fff';fit(v,'900 #px system-ui,sans-serif',bw-12*s,19*s);c.fillText(v,x+bw/2,sy+38*s);c.restore()});
  /* how to play + power-ups, in the lower part so the ball stays in view */
  const ch=Math.min(196*s,H*.3),cy=Math.max(g.y+60*s,H-ch-96*s);c.save();rr(cx-mw/2,cy,mw,ch,16*s);c.fillStyle='rgba(5,12,30,.8)';c.fill();c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1;c.stroke();
  const rows=[['•','Tap to rise, let go to fall'],['•','Fly '+(bb?'through the hoops':'between the uprights')+' · gold = 3 pts'],['•','Dead centre = '+(bb?'SWISH':'PERFECT')+' +1 · chain for x3']];
  c.textAlign='left';const lh=Math.min(26*s,(ch-78*s)/3);rows.forEach(([ic,tx],i)=>{const y=cy+22*s+i*lh;c.font=`${Math.round(15*s)}px system-ui,sans-serif`;c.fillStyle='#fff';c.fillText(ic,cx-mw/2+16*s,y+5*s);c.fillStyle='#EAF0F8';fit(tx,'700 #px system-ui,sans-serif',mw-60*s,13*s);c.fillText(tx,cx-mw/2+44*s,y+5*s)});
  const py2=cy+22*s+3*lh+6*s;c.strokeStyle='rgba(255,255,255,.1)';c.beginPath();c.moveTo(cx-mw/2+14*s,py2-8*s);c.lineTo(cx+mw/2-14*s,py2-8*s);c.stroke();
  c.textAlign='center';c.fillStyle='#98A8BA';c.font=`800 ${Math.round(9.5*s)}px system-ui,sans-serif`;c.fillText('POWER-UPS ON THE COURSE',cx,py2+6*s);
  const ks=['sh','x2','mg','sl'],pw=(mw-20*s)/4;ks.forEach((kk,i)=>{const P=FG_PW[kk],x=cx-mw/2+10*s+pw*i+pw/2,y=py2+30*s+Math.sin(now*3+i)*2*s,R=12*s;
    c.shadowColor=P.c;c.shadowBlur=10*s;c.strokeStyle=P.c;c.lineWidth=2.5*s;c.beginPath();c.arc(x,y,R,0,7);c.stroke();c.shadowBlur=0;
    fgPwIcon(c,kk,P.c,x,y,7*s,11*s);c.textBaseline='alphabetic';
    c.fillStyle='#cfd9e6';fit(P.n,'700 #px system-ui,sans-serif',pw-6*s,10.5*s);c.fillText(P.n,x,y+R+14*s)});
  c.restore();
  /* pulsing tip-off button */
  const pulse=1+Math.sin(now*4)*.04,bwid=Math.min(mw,280*s),bh=50*s,by=Math.min(H-bh-26*s,cy+ch+18*s);c.save();c.translate(cx,by+bh/2);c.scale(pulse,pulse);
  const bg=c.createLinearGradient(0,-bh/2,0,bh/2);bg.addColorStop(0,'#FFD66B');bg.addColorStop(1,'#F29A1D');c.shadowColor='rgba(255,194,61,.7)';c.shadowBlur=22*s;rr(-bwid/2,-bh/2,bwid,bh,bh/2);c.fillStyle=bg;c.fill();c.shadowBlur=0;
  c.fillStyle='#2A1700';c.textAlign='center';c.textBaseline='middle';c.font=`900 italic ${Math.round(19*s)}px system-ui,sans-serif`;c.fillText(bb?'TAP TO TIP OFF':'TAP TO KICK OFF',0,1*s);c.restore();
}
function fgDraw(){
  const g=FG,c=g.cx,W=g.W,H=g.H,s=g.s,ground=H-Math.round(56*s),bb=FG_SPORT==='bb';
  /* zones, like Geometry Dash: the look changes as your score climbs (fgZone), fading from one theme to the next */
  const zl=FG_ZONES[bb?'bb':'fb'],zi=fgZoneAt(g.st==='ready'?0:g.t);
  if(g.zone==null){g.zone=zi;g.zprev=zi;g.zat=-9999}
  if(zi!==g.zone){g.zprev=g.zone;g.zone=zi;g.zat=performance.now()}
  const zk=Math.min(1,(performance.now()-g.zat)/900),P=fgMix(zl[g.zprev],zl[g.zone],zk);
  const tnow=performance.now()/1000;
  if(bb){
    const gr=c.createLinearGradient(0,0,0,H);gr.addColorStop(0,P.b1);gr.addColorStop(1,P.b2);c.fillStyle=gr;c.fillRect(0,0,W,H);
    fgFx(c,g,P,W,H,ground,s,tnow);
    c.fillStyle=P.floor;c.fillRect(0,ground,W,H-ground);c.strokeStyle=P.fl;c.lineWidth=2;for(let x=-g.yl;x<W;x+=40*s){c.beginPath();c.moveTo(x,ground);c.lineTo(x,H);c.stroke()}
    c.fillStyle=P.ln;c.globalAlpha=.85;c.fillRect(0,ground,W,3*s);c.globalAlpha=1}
  else{
    /* a real field scrolling by: 5-yard mowed stripes between the yard lines, hash marks, and yard numbers every 10 yards */
    const st=80*s,base=Math.floor(g.dist/st);
    c.fillStyle=P.f1;c.fillRect(0,0,W,ground);
    if(P.glow>0){c.save();c.shadowColor=P.ln;c.shadowBlur=14*s*P.glow}
    for(let k=0,x=-(g.dist%st);x<W+st;k++,x+=st){
      const idx=base+k;
      if(idx%2===0){c.fillStyle=P.f2;c.fillRect(x,0,st,ground)}
      c.fillStyle=P.ln;c.globalAlpha=.55;c.fillRect(x-1.5*s,0,3*s,ground);                       /* yard line */
      c.globalAlpha=.45;
      for(let h=1;h<5;h++){const hx=x+h*st/5;c.fillRect(hx-1*s,ground*.30,2*s,9*s);c.fillRect(hx-1*s,ground*.68,2*s,9*s)}   /* hash marks */
      if(idx%2===0){const yd=((idx/2)%10+10)%10,num=(yd<=5?yd:10-yd)*10;
        if(num>0){c.globalAlpha=.38;c.font=`900 ${Math.round(30*s)}px system-ui,sans-serif`;c.textAlign='center';
          c.fillText(String(num),x,ground*.88);c.save();c.translate(x,ground*.14);c.rotate(Math.PI);c.fillText(String(num),0,0);c.restore()}}
      c.globalAlpha=1;
    }
    if(P.glow>0)c.restore();
    fgFx(c,g,P,W,H,ground,s,tnow);
    /* sideline at the bottom */
    c.fillStyle=P.side;c.fillRect(0,ground,W,H-ground);c.fillStyle=P.ln;c.globalAlpha=.9;c.fillRect(0,ground,W,5*s);
    c.globalAlpha=.12;for(let x=-(g.dist%(24*s));x<W;x+=24*s)c.fillRect(x,ground+14*s,12*s,3*s);c.globalAlpha=1}
  /* goals: a team banner hangs from the top, a real goalpost (base post, crossbar, two uprights) stands below.
     Fly between the uprights, above the crossbar and under the banner. */
  for(const p of g.posts){
    const t=p.c-p.gap/2,b=p.c+p.gap/2,bw=(p.small?54:64)*s,cw=(p.small?60:78)*s,up=fgUp(p,s);
    const gold=p.small,col=gold?'#FFD54A':(bb?'#ff7a1a':'#FFC52E'),dk=gold?'#a77c00':(bb?'#9b3f00':'#b8860b');
    /* banner */
    const tm=p.tm||{},h=t;c.save();
    c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=12*s;c.shadowOffsetX=3*s;
    c.fillStyle=tm.c||'#1f3b73';c.beginPath();c.moveTo(p.x-bw/2,-4);c.lineTo(p.x+bw/2,-4);c.lineTo(p.x+bw/2,h-10*s);c.lineTo(p.x,h);c.lineTo(p.x-bw/2,h-10*s);c.closePath();c.fill();
    c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetX=0;
    c.strokeStyle=tm.c2||'#ffffff';c.lineWidth=3*s;c.stroke();
    c.fillStyle='rgba(255,255,255,.12)';c.fillRect(p.x-bw/2+5*s,-4,4*s,Math.max(0,h-14*s));
    const L=Math.min(bw-14*s,40*s);
    if(tm.img&&tm.img.complete&&tm.img.naturalWidth&&h>L+22*s){c.fillStyle='#fff';c.beginPath();c.arc(p.x,h-18*s-L/2,L/2+3*s,0,7);c.fill();c.drawImage(tm.img,p.x-L/2,h-18*s-L,L,L)}
    else if(h>40*s){c.fillStyle='#fff';c.font=`900 ${Math.round(16*s)}px system-ui,sans-serif`;c.textAlign='center';c.fillText(tm.ab||'V',p.x,h-20*s)}
    if(tm.n&&h>L+80*s){c.translate(p.x,h-26*s-L);c.rotate(-Math.PI/2);c.fillStyle='rgba(255,255,255,.92)';c.font=`800 ${Math.round(11*s)}px system-ui,sans-serif`;c.textAlign='left';c.fillText(tm.n.toUpperCase().slice(0,16),6*s,4*s)}
    c.restore();
    if(bb){
      /* the hoop: a pole from the floor, a net trailing behind, and the back half of the rim (the front half is drawn after the ball,
         so the ball goes through the ring) */
      const {rx,ry}=fgRim(p,s),nl=Math.min(74*s,p.gap*.55);
      c.save();
      c.fillStyle='#24324d';c.fillRect(p.x-5*s,p.c+ry,10*s,ground-p.c-ry);c.fillStyle='rgba(255,255,255,.16)';c.fillRect(p.x-5*s,p.c+ry,3*s,ground-p.c-ry);
      c.fillStyle='#16213a';c.beginPath();c.roundRect?c.roundRect(p.x-16*s,ground-11*s,32*s,11*s,3*s):c.rect(p.x-16*s,ground-11*s,32*s,11*s);c.fill();
      c.strokeStyle='rgba(255,255,255,.88)';c.lineWidth=1.6*s;
      for(let i=0;i<=6;i++){const y0=p.c-ry+2*ry*i/6,y1=p.c+(y0-p.c)*.5;c.beginPath();c.moveTo(p.x+2*s,y0);c.quadraticCurveTo(p.x+nl*.55,y0+(y1-y0)*.35,p.x+nl,y1);c.stroke()}
      for(let j=1;j<=3;j++){const k=j/3;c.beginPath();c.ellipse(p.x+nl*k,p.c,rx*(1-.35*k),ry*(1-.5*k),0,0,Math.PI*2);c.stroke()}
      if(gold){c.shadowColor='rgba(255,213,74,.95)';c.shadowBlur=18*s}
      c.strokeStyle=dk;c.lineWidth=7*s;c.beginPath();c.ellipse(p.x,p.c,rx,ry,0,-Math.PI/2,Math.PI/2);c.stroke();
      c.restore();
      if(gold){c.fillStyle='#FFD54A';c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=4;c.font=`900 ${Math.round(16*s)}px system-ui,sans-serif`;c.textAlign='center';c.strokeText('3 PTS',p.x,p.c+ry+24*s);c.fillText('3 PTS',p.x,p.c+ry+24*s)}
      if(p.flash){c.fillStyle=`rgba(255,213,74,${p.flash})`;c.font=`900 ${Math.round(22*s)}px system-ui,sans-serif`;c.textAlign='center';c.fillText('+'+(p.got||p.pts),p.x+nl*.5,p.c);if(p.perf){c.font=`900 italic ${Math.round(18*s)}px system-ui,sans-serif`;c.fillStyle=`rgba(255,255,255,${p.flash})`;c.fillText('SWISH!'+(p.mult>1?' x'+p.mult:''),p.x+nl*.5,p.c-26*s)}p.flash=Math.max(0,p.flash-.03)}
      continue;
    }
    /* goalpost (the 3-point ones glow) */
    c.save();if(gold){c.shadowColor='rgba(255,213,74,.9)';c.shadowBlur=16*s}
    c.fillStyle=col;c.strokeStyle=dk;c.lineWidth=1.5;
    c.fillRect(p.x-5*s,b,10*s,ground-b);c.strokeRect(p.x-5*s,b,10*s,ground-b);                     /* base post */
    c.fillStyle='rgba(0,0,0,.18)';c.fillRect(p.x-8*s,ground-4*s,16*s,4*s);c.fillStyle=col;
    c.fillRect(p.x-cw/2,b,cw,7*s);c.strokeRect(p.x-cw/2,b,cw,7*s);                                   /* crossbar */
    c.fillRect(p.x-cw/2,b-up,5*s,up+3*s);c.fillRect(p.x+cw/2-5*s,b-up,5*s,up+3*s);                   /* uprights */
    c.fillStyle='#e8472b';c.fillRect(p.x-cw/2,b-up-6*s,5*s,7*s);c.fillRect(p.x+cw/2-5*s,b-up-6*s,5*s,7*s);   /* flags on top */
    c.restore();
    if(gold){c.fillStyle='#FFD54A';c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=4;c.font=`900 ${Math.round(16*s)}px system-ui,sans-serif`;c.textAlign='center';c.strokeText('3 PTS',p.x,b+24*s);c.fillText('3 PTS',p.x,b+24*s)}
    if(p.flash){c.font=`900 ${Math.round(22*s)}px system-ui,sans-serif`;c.textAlign='center';
      if(p.miss){c.lineWidth=4;c.strokeStyle=`rgba(0,0,0,${.6*p.flash})`;c.strokeText('NO GOOD',p.x,t+28*s);c.fillStyle=`rgba(255,90,90,${p.flash})`;c.fillText('NO GOOD',p.x,t+28*s)}
      else{c.fillStyle=`rgba(255,213,74,${p.flash})`;c.fillText('+'+(p.got||p.pts),p.x,p.c);if(p.perf){c.font=`900 italic ${Math.round(18*s)}px system-ui,sans-serif`;c.fillStyle=`rgba(255,255,255,${p.flash})`;c.fillText('PERFECT!'+(p.mult>1?' x'+p.mult:''),p.x,p.c-26*s)}}p.flash=Math.max(0,p.flash-.025)}
  }
  /* v262: moving-goal arrows, power-ups, defenders, wind */
  for(const p of g.posts)if(p.amp&&p.x>-20&&p.x<W+40){c.save();c.globalAlpha=.85;c.fillStyle='#fff';c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=3;c.font=`900 ${Math.round(18*s)}px system-ui,sans-serif`;c.textAlign='center';const ax=p.x+(bb?-30*s:(p.small?36:46)*s);c.strokeText('↕',ax,p.c+6*s);c.fillText('↕',ax,p.c+6*s);c.restore()}
  for(const it of g.items){if(it.x<-40||it.x>W+60)continue;c.save();
    if(it.k==='hz'){const R=17*s;c.translate(it.x,it.y);c.shadowColor='rgba(255,40,40,.8)';c.shadowBlur=14*s;
      if(bb){c.fillStyle='#d62839';c.beginPath();c.arc(0,0,R,0,7);c.fill();c.shadowBlur=0;c.font=`${Math.round(20*s)}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('✋',0,1*s)}
      else{c.fillStyle='#c81d25';c.beginPath();c.arc(0,0,R,0,7);c.fill();c.shadowBlur=0;c.fillStyle='rgba(255,255,255,.85)';c.fillRect(-R*.15,-R,R*.3,R*2);   /* helmet stripe */
        c.strokeStyle='#d9dde3';c.lineWidth=2.5*s;c.beginPath();c.moveTo(-R*.95,-R*.25);c.lineTo(-R*.35,-R*.25);c.moveTo(-R*.95,R*.2);c.lineTo(-R*.35,R*.2);c.moveTo(-R*.6,-R*.45);c.lineTo(-R*.6,R*.45);c.stroke();   /* face mask, facing you */
        c.fillStyle='#111';c.beginPath();c.arc(-R*.15,-R*.05,R*.18,0,7);c.fill()}
      c.restore();continue}
    const P=FG_PW[it.k],R=15*s,bob=Math.sin(performance.now()/260+it.x)*3*s;c.translate(it.x,it.y+bob);
    c.shadowColor=P.c;c.shadowBlur=16*s;c.fillStyle='rgba(5,12,30,.75)';c.beginPath();c.arc(0,0,R+3*s,0,7);c.fill();c.shadowBlur=0;
    c.strokeStyle=P.c;c.lineWidth=3*s;c.beginPath();c.arc(0,0,R,0,7);c.stroke();
    fgPwIcon(c,it.k,P.c,0,0,9.5*s,13*s);c.restore()}
  if(g.wind&&g.st==='play'){const now=g.t,up=g.wind.d<0;c.save();
    if(now<g.wind.a){const bl=Math.floor(now*6)%2;if(bl){c.textAlign='center';c.font=`900 ${Math.round(20*s)}px system-ui,sans-serif`;c.lineWidth=5;c.strokeStyle='rgba(0,0,0,.55)';const tx=(up?'⬆ GUST UP ⬆':'⬇ GUST DOWN ⬇');c.strokeText(tx,W/2,H*.2);c.fillStyle='#BFE3FF';c.fillText(tx,W/2,H*.2)}}
    else{c.strokeStyle='rgba(220,240,255,.35)';c.lineWidth=2*s;for(let i=0;i<14;i++){const x=(i*97+((g.dist*.3)|0))%W,ph=((now*900+i*137)%H);const y=up?H-ph:ph;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+(up?-1:1)*26*s);c.stroke()}}
    c.restore()}
  /* golden ball sparkle trail */
  if(g.gold&&g.st!=='ready'){c.save();for(let i=1;i<=7;i++){const a=(1-i/8)*.7,tx=g.x-i*9*s,ty=g.y+Math.sin((g.dist/14)+i)*4*s;c.globalAlpha=a;c.fillStyle=i%2?'#FFD54A':'#fff6c8';c.beginPath();c.arc(tx,ty,(5-i*.5)*s,0,7);c.fill()}c.restore()}
  if(g.st==='play'||g.st==='over')fgFireDraw(c,g);
  /* ball */
  c.save();c.translate(g.x,g.y);c.rotate(g.rot);if((performance.now()<g.inv||g.invP)&&!(g.paused&&!g.invP))c.globalAlpha=.45+.45*Math.sin(performance.now()/60);
  if(bb){const r=17*s;c.rotate(g.st==='ready'?performance.now()/900:g.dist/(r*2.2)-g.rot);   /* a basketball spins as it flies */
    const G=g.gold,PL=fgPal(g),gr=c.createRadialGradient(-r*.35,-r*.4,r*.08,0,0,r*1.05);gr.addColorStop(0,PL?PL.c[0]:'#ffa75a');gr.addColorStop(.55,PL?PL.c[1]:'#ee6a1f');gr.addColorStop(1,PL?PL.c[2]:'#b8470f');
    if(PL&&PL.glow){c.shadowColor=PL.glow;c.shadowBlur=18*s}
    c.fillStyle=gr;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.shadowBlur=0;c.shadowColor='transparent';
    c.save();c.beginPath();c.arc(0,0,r,0,7);c.clip();
    c.fillStyle=PL?PL.peb:'rgba(90,30,0,.22)';for(const [px,py] of FG_PEB)c.fillRect(px*r,py*r,1.3*s,1.3*s);   /* pebbled leather */
    c.strokeStyle=PL?PL.seam:'#1c0c03';c.lineWidth=2.1*s;c.lineCap='round';
    c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.moveTo(0,-r);c.lineTo(0,r);c.stroke();
    c.beginPath();c.arc(-r*1.32,0,r*1.02,-.98,.98);c.stroke();c.beginPath();c.arc(r*1.32,0,r*1.02,Math.PI-.98,Math.PI+.98);c.stroke();
    c.restore();
    c.strokeStyle=PL?PL.seam:'#1c0c03';c.lineWidth=1.8*s;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
    c.rotate(-(g.st==='ready'?performance.now()/900:g.dist/(r*2.2)-g.rot));   /* the shine stays on top-left while the ball turns */
    c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.ellipse(-r*.38,-r*.45,r*.38,r*.2,-.6,0,7);c.fill()}
  else{c.scale(1.25,1.25);const PL=fgPal(g);if(PL){const fg=c.createRadialGradient(-5*s,-4*s,1*s,0,0,17*s);fg.addColorStop(0,PL.c[0]);fg.addColorStop(.5,PL.c[1]);fg.addColorStop(1,PL.c[2]);c.fillStyle=fg;if(PL.glow){c.shadowColor=PL.glow;c.shadowBlur=16*s}}else c.fillStyle='#8a4b22';
    c.beginPath();c.ellipse(0,0,16*s,10*s,0,0,7);c.fill();c.shadowBlur=0;c.shadowColor='transparent';c.strokeStyle=PL?PL.seam:'#5a2e12';c.lineWidth=1.5*s;c.stroke();
    c.strokeStyle=PL?PL.lace:'#fff';c.lineWidth=2*s;c.beginPath();c.moveTo(-6*s,0);c.lineTo(6*s,0);c.stroke();c.lineWidth=1.4*s;for(let i=-4;i<=4;i+=2.7){c.beginPath();c.moveTo(i*s,-3*s);c.lineTo(i*s,3*s);c.stroke()}
    c.beginPath();c.moveTo(-15*s,-2*s);c.lineTo(-11*s,-3*s);c.moveTo(-15*s,2*s);c.lineTo(-11*s,3*s);c.moveTo(15*s,-2*s);c.lineTo(11*s,-3*s);c.moveTo(15*s,2*s);c.lineTo(11*s,3*s);c.stroke()}
  c.restore();
  if(g.t<g.pw.sh&&g.st!=='ready'){c.save();c.strokeStyle='rgba(61,220,132,'+(g.pw.sh-g.t<3&&Math.floor(g.t*6)%2?'.3':'.9')+')';c.lineWidth=3*s;c.shadowColor='#3DDC84';c.shadowBlur=12*s;c.beginPath();c.arc(g.x,g.y,24*s+Math.sin(performance.now()/150)*2*s,0,7);c.stroke();c.restore()}
  if(bb)for(const p of g.posts){const {rx,ry}=fgRim(p,s),gold=p.small;c.save();if(gold){c.shadowColor='rgba(255,213,74,.95)';c.shadowBlur=18*s}
    c.strokeStyle=gold?'#FFD54A':'#ff7a1a';c.lineWidth=7*s;c.beginPath();c.ellipse(p.x,p.c,rx,ry,0,Math.PI/2,Math.PI*1.5);c.stroke();
    c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=2*s;c.beginPath();c.ellipse(p.x-1.5*s,p.c,rx,ry,0,Math.PI*.62,Math.PI*1.38);c.stroke();c.restore()}
  /* scoreboard: points in the middle, clock on the left */
  const top=Math.max(14,(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||0)+14);
  c.textAlign='center';c.fillStyle='#fff';c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=5;c.font=`900 ${Math.round(44*s)}px system-ui,sans-serif`;
  if(g.st!=='ready'){c.strokeText(g.score,W/2,top+40*s);c.fillText(g.score,W/2,top+40*s);
  c.textAlign='left';c.font=`800 ${Math.round(17*s)}px system-ui,sans-serif`;c.lineWidth=4;const tt=''+fgTime(g.t);c.strokeText(tt,14,top+20*s);c.fillText(tt,14,top+20*s)}
  if(g.st!=='ready'){const zn=zl[g.zone];c.font=`800 ${Math.round(12*s)}px system-ui,sans-serif`;c.lineWidth=3;const zt='ZONE '+(g.zone+1);c.strokeText(zt,14,top+40*s);c.fillStyle=zn.acc;c.fillText(zt,14,top+40*s);c.fillStyle='#fff'}
  if(g.st!=='ready'){const m=fgMult(g.combo);if(m>1){c.textAlign='center';c.font=`900 italic ${Math.round(16*s)}px system-ui,sans-serif`;c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.55)';const ct='COMBO x'+m;c.strokeText(ct,W/2,top+64*s);c.fillStyle='#FFC23D';c.fillText(ct,W/2,top+64*s)}
    let hx=W-30*s;for(const kk of ['sh','x2','mg','sl']){const P=FG_PW[kk],on=g.t<g.pw[kk];if(!on)continue;const R=14*s,cy=top+62*s;
      c.save();c.fillStyle='rgba(5,12,30,.75)';c.beginPath();c.arc(hx,cy,R+2*s,0,7);c.fill();c.strokeStyle=P.c;c.lineWidth=3*s;c.beginPath();
      {const left=Math.max(0,(g.pw[kk]-g.t)/P.d);c.arc(hx,cy,R,-Math.PI/2,-Math.PI/2+left*Math.PI*2)}c.stroke();
      fgPwIcon(c,kk,P.c,hx,cy,8.5*s,11*s);c.restore();hx-=38*s}}
  for(const q of g.pops){const age=(performance.now()-q.t0)/1000;if(age>1.1)continue;c.save();c.globalAlpha=Math.min(1,(1.1-age)/.3);c.textAlign='center';c.font=`900 ${Math.round(16*s)}px system-ui,sans-serif`;c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(q.txt,q.x,q.y-age*30*s);c.fillStyle=q.col;c.fillText(q.txt,q.x,q.y-age*30*s);c.restore()}
  {const age=(performance.now()-g.zat)/1000;if(g.zone>0&&age<2.2&&g.st==='play'){const zn=zl[g.zone],a=Math.min(1,age/.25)*Math.min(1,(2.2-age)/.4),sl=(1-Math.min(1,age/.3))*W*.4;
    c.save();c.globalAlpha=a;c.textAlign='center';c.fillStyle=zn.acc;c.font=`900 ${Math.round(15*s)}px system-ui,sans-serif`;c.fillText('ZONE '+(g.zone+1),W/2+sl,H*.24);
    {let fs=34*s;c.font=`900 italic ${Math.round(fs)}px system-ui,sans-serif`;const w=c.measureText(zn.n.toUpperCase()).width;if(w>W-36){fs*=(W-36)/w;c.font=`900 italic ${Math.round(fs)}px system-ui,sans-serif`}}c.lineWidth=6;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(zn.n.toUpperCase(),W/2-sl,H*.24+38*s);c.fillStyle='#fff';c.fillText(zn.n.toUpperCase(),W/2-sl,H*.24+38*s);c.restore()}}
  const msg=(a,b)=>{c.fillStyle='rgba(5,12,30,.78)';const w=Math.min(W-40,330),h=b?150*s:96*s,x=(W-w)/2,y=g.st==='over'?H*.3:H*.58;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,18):c.rect(x,y,w,h);c.fill();
    c.fillStyle='#fff';c.textAlign='center';c.font=`900 ${Math.round(26*s)}px system-ui,sans-serif`;c.fillText(a,W/2,y+42*s);
    if(b){c.font=`700 ${Math.round(15*s)}px system-ui,sans-serif`;b.split('\n').forEach((l,i)=>c.fillText(l,W/2,y+74*s+i*24*s))}};
  if(g.st==='ready')fgReady(c,g,W,H,s,bb,top);
  else if(false)msg(bb?'Tap to tip off':'Tap to kick off',(g.gold?'Golden ball · '+fgStreak(ME.uid)+'-day streak\n':'')+(g.mode==='daily'?'Daily challenge · try '+(Math.min(FG_TRIES,FG_TRIES-fgTriesLeft()+1))+' of '+FG_TRIES+'\n':'')+(bb?'Through the hoops. Gold = 3 pts':'Through the uprights. Gold = 3 pts'));
  else if(g.paused&&g.st==='play'){msg(g.invP?'Revived!':'Paused','Tap to keep going');}
  if(g.st==='over'||g.el.querySelector('.fgx-more'))fgOut();
  if(g.st==='over'){const dly=g.mode==='daily',my=ME.uid?fgRec(ME.uid):{},d=ME.uid?fgDay(ME.uid):null,best=dly?(d&&d.best):my.best,line1=`${g.score} pts · ${g.goals} ${g.goals===1?(bb?'hoop':'goal'):(bb?'hoops':'goals')} · ${fgTime(g.t)}`;
    if(g.offer)msg(bb?'Brick!':'No good!',line1+'\nKeep this run going?');
    else{const out=dly&&ME.uid&&ME.mode!=='guest'&&!fgTriesLeft();msg(g.newBest&&g.score>0?(dly?'New best today!':'New best!'):(bb?'Brick!':'No good!'),`${line1}\n${best?(dly?'Best today: ':'Best: ')+best+' pts':''}\n${out?'Daily tries used':dly?'Tap to try again ('+fgTriesLeft()+' left)':'Tap to try again'}`)}}
}
/* ---- Ring Chaser: fill a lineup one random school at a time.
   Spin a school, pick one of its players for an open spot, spin again (the same school can come up again).
   Only players who fit a still-open spot are shown, best season points first. Score = the lineup's season points. ---- */
const RC_SLOTS=[
  {k:'QB',label:'QB',elig:['QB']},{k:'RB',label:'RB',elig:['RB']},{k:'WR1',label:'WR',elig:['WR']},{k:'WR2',label:'WR',elig:['WR']},
  {k:'TE',label:'TE',elig:['TE']},{k:'FLEX',label:'FLEX',elig:['RB','WR','TE']},
  {k:'DL',label:'DL',elig:['DEF'],sub:['DL']},{k:'LB',label:'LB',elig:['DEF'],sub:['LB']},{k:'DB',label:'DB',elig:['DEF'],sub:['DB','CB','S']}];
const rcRec=u=>((S.picks[u]||{}).rc)||{};
/* v520 (owner): 50 tokens the first time each day you finish sharing a card (rank card, player card or All-Varsity team) from the share sheet. Not mentioned anywhere in the app. */
const SH_PAY=50,shRec=u=>((S.picks[u]||{}).shr)||{},shBonus=u=>SH_PAY*(+shRec(u).n||0);
async function shPay(){if(!ME.uid)return;const r=shRec(ME.uid),d=new Date().toLocaleDateString('en-CA');if(r.d===d)return;const o={n:(+r.n||0)+1,d};if(await act(()=>upsert('picks/'+ME.uid,{shr:o})))say('+'+SH_PAY+' tokens');render(true)}
const hbRec=u=>((S.picks[u]||{}).hb)||{};   /* v465: Hoops Battle wagers, net tokens in .wn (counted in bank) */
/* everything in Ring Chaser is per game: average fantasy points and average stats */
const rcAvg=p=>{const a=agg(p,'season');return a.n?Math.round(a.v/a.n*10)/10:0};
let _rcP=null,_rcR=-1;
const rcPool=()=>{if(_rcR!==_rev||!_rcP){_rcP=players().filter(p=>p.mp&&mgOk(p)&&p.school&&agg(p,'season').n>0).map(p=>(p._rcv=rcAvg(p),p));_rcR=_rev}return _rcP};
const rcOpen=t=>RC_SLOTS.filter(s=>!t.sl[s.k]);
/* a player can only be on one team: yours or the AI's */
const rcUsed=m=>new Set([...Object.values(m.me.sl),...Object.values(m.ai.sl)]);
/* players of a school who fit an open spot on team t, best first */
const rcFits=(m,t,school)=>{const open=rcOpen(t),used=rcUsed(m);return rcPool().filter(p=>p.school===school&&!used.has(p.key)&&open.some(s=>slotOk(s,p))).sort((a,b)=>b._rcv-a._rcv)};
/* the spot a pick goes into: its own position first, FLEX last */
const rcSlotFor=(t,p)=>rcOpen(t).find(s=>slotOk(s,p));
const rcSchools=()=>[...new Set(rcPool().map(p=>p.school))];
const rcSum=t=>Math.round(RC_SLOTS.reduce((a,s)=>a+(t.sl[s.k]?rcAvg(pByKey(t.sl[s.k])):0),0)*10)/10;
const rcLine=p=>tickLine(p,agg(p,'season'),1)+' per game';
function rcSpin(){
  const m=UI.rc;if(!m)return;
  const all=rcSchools(),ok=all.filter(sc=>rcFits(m,m.me,sc).length);
  if(!ok.length){m.school=null;m.stuck=true;rcFinish();return}
  m.n=(m.n||0)+1;m.school=ok[Math.floor((m.daily?fgSeed(hash('rc|'+FG_SPORT+'|'+TODAY()+'|'+m.n)):Math.random)()*ok.length)];m.spinning=true;render();
  const n=m.n;let i=0;
  const tick=()=>{if(!UI.rc||UI.rc.n!==n)return;i++;const el=document.querySelector('.rc-school.spin');if(i<9&&el){const sc=all[Math.floor(Math.random()*all.length)];el.innerHTML=`${slogo(sc,44)}<div><small>Spinning…</small><b>${esc(sc)}</b></div>`;setTimeout(tick,55+i*10)}else{UI.rc.spinning=false;render()}};
  setTimeout(tick,40);
}
/* the AI gets its own random school (same luck as you) and then plays to build the best team it can:
   for each player it could take, it compares his per-game average with what it could expect to get for that spot
   from a random school later, and takes the biggest gain. So it grabs a star at a scarce position before a
   slightly better player at a position that is easy to fill. */
function rcAiTurn(){
  const m=UI.rc;if(!m)return;const open=rcOpen(m.ai);if(!open.length)return;
  const ok=rcSchools().filter(sc=>rcFits(m,m.ai,sc).length);
  if(!ok.length){m.aiLast=null;return}
  const school=ok[Math.floor((m.daily?fgSeed(hash('rca|'+FG_SPORT+'|'+TODAY()+'|'+(m.n||0))):Math.random)()*ok.length)],list=rcFits(m,m.ai,school),used=rcUsed(m);
  /* expected best player for each open spot from a random school */
  const best={};for(const p of rcPool()){if(used.has(p.key)||p.school===undefined)continue;for(const s of open)if(slotOk(s,p)){const b=best[s.k]||(best[s.k]={});if((b[p.school]||0)<p._rcv)b[p.school]=p._rcv}}
  const nS=rcSchools().length,rep={};for(const s of open){const b=best[s.k]||{};rep[s.k]=Object.values(b).reduce((a,v)=>a+v,0)/nS}
  let pick=null,gain=-1e9;
  for(const p of list){const s=rcSlotFor(m.ai,p);
    const g=p._rcv-rep[s.k];if(g>gain||(g===gain&&p._rcv>pick._rcv)){gain=g;pick=p}}
  const s=rcSlotFor(m.ai,pick);m.ai.sl[s.k]=pick.key;m.aiLast={key:pick.key,school,slot:s.label};
}
function rcStart(daily){UI.rc={me:{sl:{}},ai:{sl:{}},school:null,done:false,n:0,aiLast:null,daily:!!daily};rcSpin()}
async function rcFinish(){
  const m=UI.rc;if(!m||m.done)return;
  while(rcOpen(m.ai).length&&rcSchools().some(sc=>rcFits(m,m.ai,sc).length))rcAiTurn();
  m.done=true;m.school=null;m.total=rcSum(m.me);m.aiTotal=rcSum(m.ai);
  m.res=m.total>m.aiTotal?'w':m.total<m.aiTotal?'l':'t';
  if(m.daily)dgScore('rc',m.total);
  const my=ME.uid?rcRec(ME.uid):{};m.newBest=m.total>(+my.bpg||0);render();
  if(ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline'){
    const o={bpg:Math.max(+my.bpg||0,m.total),last:m.total,runs:(+my.runs||0)+1,w:(+my.w||0)+(m.res==='w'),l:(+my.l||0)+(m.res==='l'),t:(+my.t||0)+(m.res==='t'),at:NOW()};
    if(await act(()=>upsert('picks/'+ME.uid,{rc:o}),m.res==='w'?'Win saved':m.res==='l'?'Loss saved':'Tie saved')&&m.res==='w')cupRcWin();
  }
  render();
}
async function rcPick(key){
  const m=UI.rc;if(!m||m.spinning||m.done)return;const p=pByKey(key);if(!p||p.school!==m.school)return;
  const s=rcSlotFor(m.me,p);if(!s)return;m.me.sl[s.k]=p.key;
  rcAiTurn();
  if(!rcOpen(m.me).length)return rcFinish();
  rcSpin();
}
function rcSlots(t,who){return `<div class="rc-slots">${RC_SLOTS.map(s=>{const p=pByKey(t.sl[s.k]);return `<div class="rc-slot ${p?'on':''}"><span class="rc-sl">${s.label}</span>${p?`${av(p.name,p.school,30)}<span class="rc-who"><b>${esc(p.name)}</b><small><b class="rc-v">${f1(rcAvg(p))}</b> · ${esc(p.school)}</small><small class="rc-st">${esc(rcLine(p))}</small></span>`:`<span class="rc-who muted">Open</span>`}</div>`}).join('')}</div>`}
function rcHTML(){
  if(UI.rco)return rcoHTML();
  rcoResume();
  const m=UI.rc,my=ME.uid?rcRec(ME.uid):{},can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const rows=Object.keys(S.picks).map(u=>({u,b:+rcRec(u).bpg||0})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b).map(x=>({u:x.u,v:f1(x.b)}));
  const board=mgBoard('Highest Ring Chaser team totals',rows);
  const ready=rcPool().length>=RC_SLOTS.length*2&&rcPool().some(p=>p._rcv>0);
  const rec=`${+my.w||0}-${+my.l||0}${+my.t?'-'+my.t:''}`;
  const on=my.on||{},orec=`${+on.w||0}-${+on.l||0}${+on.t?'-'+on.t:''}`,hasOn=(+on.w||0)+(+on.l||0)+(+on.t||0)>0;
  const myBar=my.runs||hasOn?`<div class="fc-bar" style="grid-template-columns:repeat(${hasOn?3:2},1fr)"><div><small>Record vs AI</small><b>${rec}</b></div>${hasOn?`<div><small>Online record</small><b>${orec}</b></div>`:''}<div><small>Best lineup</small><b>${f1(my.bpg||0)}</b></div></div>`:'';
  const bz=UI.rcoBusy?'disabled':'';
  const play=`<div class="rco-modes"><button class="btn" data-act="rcStart" ${bz}>Play the AI</button><button class="btn" data-act="rcoFind" ${bz}>Find an opponent</button><button class="btn ghost" data-act="rcoParty" ${bz}>Create a party</button></div>
    <div class="rco-join"><label class="sr-only" for="rcCode">Party code</label><input id="rcCode" class="rco-in" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Party code" value="${esc(UI.rcCode||'')}"><button class="btn ghost" type="button" data-act="rcoJoin" ${bz}>Join a party</button></div>
    ${UI.rcoBusy?'<p class="hint">Connecting…</p>':''}`;
  if(!m&&dgMode('rc')==='daily')return dgCard('rc');
  if(!m)return `<section class="card rc-card">${mgHd('rc','Ring Chaser')}${dgSeg('rc')}
    <p class="muted">Spin a school, pick a player. Best lineup wins.</p>
    ${myBar}<div class="fc-deal">${ready?play:'<p class="hint">Ring Chaser opens once players have stats.</p>'}</div>${can?'':'<p class="hint">Log in to save your record and play online.</p>'}</section>`+board;
  const score=`<div class="rc-vs"><div class="${m.done&&m.res==='w'?'win':''}"><small>You · pts/game</small><b>${f1(m.done?m.total:rcSum(m.me))}</b></div><span>vs</span><div class="${m.done&&m.res==='l'?'win':''}"><small>AI · pts/game</small><b>${f1(m.done?m.aiTotal:rcSum(m.ai))}</b></div></div>`;
  const teams=`<div class="rc-two"><section class="card"><div class="qh"><h3>Your lineup</h3><span class="muted">${f1(rcSum(m.me))} pts/game</span></div>${rcSlots(m.me)}${m.done?'':'<button class="btn sm ghost rc-quit" data-act="rcQuit">Quit</button>'}</section>
    <section class="card"><div class="qh"><h3>AI lineup</h3><span class="muted">${f1(rcSum(m.ai))} pts/game</span></div>${rcSlots(m.ai)}</section></div>`;
  if(m.done)return `<section class="card rc-card"><div class="qh"><h3>${m.res==='w'?'You win! ':m.res==='l'?'The AI wins':'It’s a tie'}</h3></div>${score}
    <p class="muted" style="text-align:center">${m.res==='w'?'Your lineup averages more fantasy points per game than the AI’s.':m.res==='l'?'The AI’s lineup averages more fantasy points per game. Run it back?':'Same total, down to the decimal.'}${m.newBest?' New best lineup!':''}</p>
    <div class="btns" style="justify-content:center;margin-top:8px"><button class="btn" data-act="rcStart">Play again</button><button class="btn ghost" data-act="rcQuit">Done</button></div></section>`+teams+board;
  const open=rcOpen(m.me),need=[...new Set(open.map(s=>s.label))].join(', ');
  const ap=m.aiLast&&pByKey(m.aiLast.key);
  const aiNote=ap?`<div class="rc-ai"><span class="rc-tag">AI</span>${av(ap.name,ap.school,30)}<span class="rc-who"><small>AI spun ${esc(m.aiLast.school)} and took</small><b>${esc(ap.name)} <span class="muted">· ${m.aiLast.slot} · ${f1(rcAvg(ap))}</span></b><small class="rc-st">${esc(rcLine(ap))}</small></span></div>`:'';
  let pick='';
  if(m.school){
    const list=m.spinning?[]:rcFits(m,m.me,m.school);
    pick=`<div class="rc-school ${m.spinning?'spin':''}">${slogo(m.school,44)}<div><small>${m.spinning?'Spinning…':'Your school'}</small><b>${esc(m.school)}</b></div></div>
      ${m.spinning?'':`<p class="muted rc-need">Pick one player for: <b>${esc(need)}</b>. Best per game first.</p>
      <div class="rc-list">${list.map((p,i)=>{const s=rcSlotFor(m.me,p);return `<button class="rc-p" data-act="rcPick" data-id="${esc(p.key)}"><span class="rc-rk">${i+1}</span>${av(p.name,p.school,36)}<span class="rc-who"><b>${esc(p.name)}</b><small>${pb(p.pos,p.sub,p.est)} ${agg(p,'season').n} games</small><small class="rc-st">${esc(rcLine(p))}</small></span><span class="rc-pts"><b>${f1(rcAvg(p))}</b><small>pts/g · ${s?s.label:''}</small></span></button>`}).join('')}</div>`}`;
  }
  return `<section class="card rc-card"><div class="qh"><h3>Ring Chaser</h3><span class="muted">${RC_SLOTS.length-open.length} of ${RC_SLOTS.length} filled</span></div>${score}${aiNote}${pick}</section>`+teams;
}
