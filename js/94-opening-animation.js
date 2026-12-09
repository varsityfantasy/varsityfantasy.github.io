
/* Opening animation: once each time the app opens. Tap anywhere (or Skip) to jump straight in.
   A canvas layer draws the stadium (light beams, perspective turf, dust) and every particle; the logo, word and
   players are real elements. The two players are drawn as articulated figures with a proper run cycle. */
const __introRun=()=>{
  const el=document.getElementById('intro');if(!el)return;
  let seen=false;try{seen=sessionStorage.getItem('vs-intro')==='1'||localStorage.getItem('vs-intro-seen')==='1'}catch(_){}
  if(seen||matchMedia('(prefers-reduced-motion: reduce)').matches||!el.animate){el.remove();return}
  try{sessionStorage.setItem('vs-intro','1');localStorage.setItem('vs-intro-seen','1')}catch(_){}   /* v1013 (owner: opening the app was slow): the intro plays once per device, not on every open (it held the app ~3.5 s) */
  el.hidden=false;el.classList.add('go');document.documentElement.style.overflow='hidden';
  const $$=s=>el.querySelector(s),stage=$$('.in-stage'),halo=$$('.in-halo'),letters=[...el.querySelectorAll('.in-word span')],turf=$$('.in-turf'),tag=$$('.in-tag'),cv=$$('canvas'),cx=cv.getContext('2d');
  let done=false,timers=[],raf=0;
  const at=(ms,f)=>timers.push(setTimeout(f,ms));
  const finish=()=>{if(done)return;done=true;timers.forEach(clearTimeout);cancelAnimationFrame(raf);
    /* draw the app behind the intro first, then fade, so the fade never stutters while the app builds */
    try{window.releaseHold&&window.releaseHold()}catch(_){}
    const fade=()=>requestAnimationFrame(()=>{el.classList.add('out');setTimeout(()=>{el.remove();document.documentElement.style.overflow=''},270)});
    requestAnimationFrame(()=>requestAnimationFrame(()=>window.requestIdleCallback?requestIdleCallback(fade,{timeout:200}):setTimeout(fade,120)))};
  el.addEventListener('pointerdown',finish);
  el.querySelector('.in-skip').addEventListener('click',finish);
  try{el.querySelector('.in-skip').focus({preventScroll:true})}catch(_){}   /* shown as a real dialog: Skip is focusable and takes focus */

  /* v874 (owner): new opening. The Varsity diamond is a few hundred shards that tumble around in a swirl, then spiral in and lock together into the logo. The logo image is cut into triangles (only the ones that hold part of the diamond) and every triangle is drawn on one canvas. */
  const img=new Image();img.onerror=finish;img.onload=()=>{try{start()}catch(_){finish()}};img.src='logo.png';
  const start=()=>{
    const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
    const sr=stage.getBoundingClientRect(),CX=sr.left+sr.width/2,CY=sr.top+sr.height*.30,S=Math.min(W*.54,270,H*.4),K=S/256,R=Math.min(W,H)*.48;
    let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
    /* alpha map of the logo, used to keep only the triangles that touch the diamond */
    const oc=document.createElement('canvas');oc.width=oc.height=256;const ox=oc.getContext('2d');ox.drawImage(img,0,0,256,256);let px;try{px=ox.getImageData(0,0,256,256).data}catch(_){px=new Uint8Array(256*256*4).fill(255)}
    const al=(x,y)=>px[((Math.max(0,Math.min(255,y|0)))*256+Math.max(0,Math.min(255,x|0)))*4+3];
    const N=11,cell=256/N,P=[];for(let j=0;j<=N;j++){P[j]=[];for(let i=0;i<=N;i++){const edge=i===0||j===0||i===N||j===N;P[j][i]=[i*cell+(edge?0:(rnd()-.5)*cell*.62),j*cell+(edge?0:(rnd()-.5)*cell*.62)]}}
    const tris=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i];if(rnd()<.5){tris.push([a,b,c],[a,c,d])}else{tris.push([a,b,d],[b,c,d])}}
    const sh=[];tris.forEach(t=>{const gx=(t[0][0]+t[1][0]+t[2][0])/3,gy=(t[0][1]+t[1][1]+t[2][1])/3;let m=al(gx,gy);t.forEach(v=>{m=Math.max(m,al(gx+(v[0]-gx)*.6,gy+(v[1]-gy)*.6))});if(m<40)return;
      const hx=(gx-128)*K,hy=(gy-128)*K,d=Math.hypot(hx,hy)/(S*.5),r=R*(.3+.7*rnd());
      sh.push({gx,gy,v:t.map(v=>[(v[0]-gx)*1.05,(v[1]-gy)*1.05]),hx,hy,d,r,a0:rnd()*6.283,w:(.45+rnd()*.4)*(1.35-.55*r/R),rot0:rnd()*6.283,sp:(rnd()-.5)*3,f0:rnd()*6.283,fs:1.5+rnd()*1.5,dl:d*.35+rnd()*.05,z:0})});
    const dust=[];for(let i=0;i<46;i++)dust.push({x:rnd()*W,y:rnd()*H,r:.6+rnd()*1.8,s:.15+rnd()*.5,p:rnd()*6.283});
    const T_CONV=.9,DUR=.85,T_SNAP=T_CONV+.4+DUR+.05;
    const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out3=t=>1-Math.pow(1-t,3),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const sparks=[];for(let i=0;i<34;i++){const an=rnd()*6.283;sparks.push({an,v:.5+rnd()*1.1,l:.35+rnd()*.5,c:i%3?'255,236,170':'170,210,255'})}
    const lg=document.createElement('canvas');lg.width=lg.height=Math.round(S*dpr);const lx=lg.getContext('2d');
    /* owner Dec 8: a gold rim (--accent #FFC23D) round the chrome diamond, built once: the logo's shape filled gold, stamped in a small circle behind it */
    const LW=lg.width,rp=Math.max(2,Math.round(LW*.011)),rim=document.createElement('canvas');rim.width=rim.height=LW+rp*2;
    {const sl=document.createElement('canvas');sl.width=sl.height=LW;const q=sl.getContext('2d');q.drawImage(img,0,0,LW,LW);q.globalCompositeOperation='source-in';
     const gg=q.createLinearGradient(0,0,LW,LW);gg.addColorStop(0,'#FFE7A3');gg.addColorStop(.45,'#FFC23D');gg.addColorStop(1,'#B97A0C');q.fillStyle=gg;q.fillRect(0,0,LW,LW);
     const rq=rim.getContext('2d');for(let i=0;i<16;i++){const a=i*Math.PI/8;rq.drawImage(sl,rp+Math.cos(a)*rp,rp+Math.sin(a)*rp)}}
    const RS=S*rim.width/LW;
    let snapped=false;const t0=performance.now();
    const frame=now=>{
      const t=(now-t0)/1000;cx.clearRect(0,0,W,H);
      /* dust */
      cx.fillStyle='#BFD3FF';dust.forEach(d=>{cx.globalAlpha=.18+.22*Math.sin(t*1.6+d.p);cx.beginPath();cx.arc(d.x,(d.y-t*d.s*14+H*3)%H,d.r,0,6.283);cx.fill()});cx.globalAlpha=1;
      const asm=clamp((t-T_CONV)/(T_SNAP-T_CONV),0,1);
      /* soft blue glow behind the diamond that grows as it comes together */
      const gr=cx.createRadialGradient(CX,CY,0,CX,CY,S*(.7+.5*asm));gr.addColorStop(0,`rgba(90,150,255,${.12+.42*asm})`);gr.addColorStop(1,'rgba(40,90,220,0)');cx.fillStyle=gr;cx.fillRect(0,0,W,H);
      if(t<T_SNAP){
        const burst=out3(clamp(t/.35,0,1)),fade=clamp(t/.25,0,1);
        sh.forEach(s=>{
          const an=s.a0+t*s.w,ox=Math.cos(an)*s.r,oy=Math.sin(an)*s.r*.8,dep=.5+.5*Math.sin(an);
          let x=CX+ox*burst,y=CY+oy*burst+(1-burst)*0,sc=.8+.9*dep,rot=s.rot0+t*s.sp,flip=Math.cos(s.f0+t*s.fs),al=fade*(.55+.45*dep);
          const p=ease(clamp((t-T_CONV-s.dl)/DUR,0,1));
          if(p>0){x+=(CX+s.hx-x)*p;y+=(CY+s.hy-y)*p;sc+=(1-sc)*p;const tw=Math.round(rot/6.283)*6.283;rot+=(tw-rot)*p;flip+=(1-flip)*p;al+=(1-al)*p}
          s.X=x;s.Y=y;s.SC=sc;s.ROT=rot;s.FL=flip;s.AL=al;s.P=p;s.z=p>0?1:dep});
        sh.sort((a,b)=>a.z-b.z);
        sh.forEach(s=>{
          cx.save();cx.translate(s.X,s.Y);cx.rotate(s.ROT);cx.scale(s.SC*K*(Math.abs(s.FL)<.08?.08:s.FL),s.SC*K);cx.globalAlpha=s.AL;
          cx.beginPath();cx.moveTo(s.v[0][0],s.v[0][1]);cx.lineTo(s.v[1][0],s.v[1][1]);cx.lineTo(s.v[2][0],s.v[2][1]);cx.closePath();cx.clip();
          cx.drawImage(img,-s.gx,-s.gy);
          const sp=Math.max(0,Math.sin(s.f0+t*s.fs*2))*(1-s.P);
          if(sp>.05){cx.globalCompositeOperation='lighter';cx.globalAlpha=s.AL*sp*.55;cx.drawImage(img,-s.gx,-s.gy);cx.globalCompositeOperation='source-over'}
          cx.globalAlpha=s.AL*(1-s.P)*.55;cx.strokeStyle='#CFE4FF';cx.lineWidth=1/(s.SC*K);cx.stroke();
          cx.restore()});
      }else{
        /* locked: the whole logo, a shine sweeping across it, a ring and sparks */
        const u=t-T_SNAP,pop=1+.07*Math.max(0,1-u/.28)*Math.cos(u*22);
        lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,lg.width,lg.height);lx.drawImage(img,0,0,lg.width,lg.height);
        const sw=clamp(u/.55,0,1);if(sw<1){const bx=(-.4+1.8*sw)*lg.width,g2=lx.createLinearGradient(bx-lg.width*.25,0,bx+lg.width*.25,lg.height*.4);g2.addColorStop(0,'rgba(255,255,255,0)');g2.addColorStop(.5,'rgba(255,255,255,.85)');g2.addColorStop(1,'rgba(255,255,255,0)');lx.globalCompositeOperation='source-atop';lx.fillStyle=g2;lx.fillRect(0,0,lg.width,lg.height);lx.globalCompositeOperation='source-over'}
        cx.save();cx.translate(CX,CY);cx.scale(pop,pop);cx.globalAlpha=.9*clamp(u/.22,0,1);cx.drawImage(rim,-RS/2,-RS/2,RS,RS);cx.globalAlpha=1;cx.drawImage(lg,-S/2,-S/2,S,S);cx.restore();
        const ring=clamp(u/.6,0,1);if(ring<1){cx.strokeStyle=`rgba(255,194,61,${.75*(1-ring)})`;cx.lineWidth=3*(1-ring)+1;cx.beginPath();cx.arc(CX,CY,S*(.3+.95*out3(ring)),0,6.283);cx.stroke()}
        cx.globalCompositeOperation='lighter';sparks.forEach(p=>{const l=clamp(u/p.l,0,1);if(l>=1)return;const d=S*.3+p.v*S*.9*out3(l);cx.strokeStyle=`rgba(${p.c},${1-l})`;cx.lineWidth=2;cx.beginPath();cx.moveTo(CX+Math.cos(p.an)*(d-10*(1-l)),CY+Math.sin(p.an)*(d-10*(1-l)));cx.lineTo(CX+Math.cos(p.an)*d,CY+Math.sin(p.an)*d);cx.stroke()});cx.globalCompositeOperation='source-over';
      }
      if(!snapped&&t>=T_SNAP){snapped=true;snap()}
      raf=requestAnimationFrame(frame)};
    const snap=()=>{
      if(navigator.vibrate)try{navigator.vibrate([20,30,40])}catch(_){}
      halo.animate([{opacity:0,transform:'translate(-50%,-50%) scale(.6)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:500,fill:'both',easing:'ease-out'});
      turf.animate([{opacity:0,transform:'scaleX(0)'},{opacity:1,transform:'scaleX(1)'}],{duration:600,delay:120,fill:'both',easing:'cubic-bezier(.2,.8,.2,1)'});
      letters.forEach((l,i)=>{l.animate([{opacity:0,transform:'translateY(38px) scale(1.3)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:380,delay:80+i*60,fill:'both',easing:'cubic-bezier(.2,1.25,.3,1)'});
        l.animate([{backgroundPosition:'200% 0, 0 0'},{backgroundPosition:'-100% 0, 0 0'}],{duration:700,delay:520+i*55,fill:'both',easing:'ease-in-out'})});
      tag.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,delay:560,fill:'both',easing:'ease-out'});
      at(900,finish)};
    raf=requestAnimationFrame(frame);
  };
};
/* start once the page has finished loading (at most 0.7 s), so the app's own start-up work never lands mid-animation */
(()=>{const el=document.getElementById('intro');let seen=false;try{seen=sessionStorage.getItem('vs-intro')==='1'||localStorage.getItem('vs-intro-seen')==='1'}catch(_){}
  if(!el||seen||matchMedia('(prefers-reduced-motion: reduce)').matches||!el.animate)return __introRun();
  el.hidden=false;let go=false;const run=()=>{if(go)return;go=true;requestAnimationFrame(()=>requestAnimationFrame(__introRun))};
  if(document.readyState==='complete')run();else{addEventListener('load',run,{once:true});setTimeout(run,300)}})();
