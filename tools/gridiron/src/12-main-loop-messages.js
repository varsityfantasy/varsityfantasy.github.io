/* ---------- main loop ---------- */
let last=performance.now();
/* owner Dec 8: the play clock only runs while you are on the game: it stops when the page is hidden or another window/app has focus (the app forwards keys from its own page, so its focus counts too) */
const vbAway=()=>{if(document.hidden)return true;if(document.hasFocus())return false;try{return !(parent!==window&&parent.document.hasFocus()&&!parent.document.hidden)}catch(_){return true}};
/* owner Dec 2: INSTANT REPLAY after every play. Every frame of the play is recorded (all 22 players, the ball, the camera); once the whistle has been
   shown the replay loops until you tap (that tap goes straight to the next play). Nothing is stepped during a replay, so no clock moves. */
let RP={on:false};
const rpOk=()=>!!(G&&P&&P.all&&G.pl&&!G.vs);
const rpPending=()=>!!(rpOk()&&G.phase==='result'&&G.rec&&G.rec.pl===G.pl&&!G.rec.stop&&G.rec.fr.length>15);
function rpSnap(){const S=G.pl;return{pl:P.all.map(p=>{const o={};for(const k in p){const v=p[k];if(v===null||typeof v==='number'||typeof v==='string'||typeof v==='boolean')o[k]=v}return o}),
 ball:S.ball?Object.assign({},S.ball):null,tos:S.tos?Object.assign({},S.tos):null,car:S.carrier||null,thrown:S.thrown,t:S.t,cam:camX}}
function rpRec(dt){if(!rpOk()||RP.on||(G.phase!=='play'&&G.phase!=='result'))return;let R=G.rec;
 if(!R||R.pl!==G.pl){if(G.phase!=='play')return;R=G.rec={pl:G.pl,fr:[],T:[],t:0,los:G.los,fd:G.fd,stop:false}}
 if(R.stop||R.fr.length>2600)return;R.t+=dt;R.fr.push(rpSnap());R.T.push(R.t)}
function rpStart(){const R=G.rec,S=G.pl;R.stop=true;if(R.cT===undefined){R.cT=null;for(let i=1;i<R.fr.length;i++){const f=R.fr[i];if(f.thrown&&f.car&&(!R.fr[i-1].car||R.fr[i-1].car!==f.car)){R.cT=R.T[i];break}}}RP={on:true,t:0,hold:0,R,bk:P.all.map(p=>Object.assign({},p)),sv:{ball:S.ball,tos:S.tos,car:S.carrier,thrown:S.thrown,t:S.t},fx,camX,camT,los:G.los,fd:G.fd,pt:PT.splice(0),ptr:0};fx=[];G.los=R.los;G.fd=R.fd}
function rpEnd(){if(!RP.on)return;try{if(P&&P.all)P.all.forEach((p,i)=>Object.assign(p,RP.bk[i]));const S=G&&G.pl;if(S)Object.assign(S,RP.sv);fx=RP.fx;camX=RP.camX;camT=RP.camT;if(G){G.los=RP.los;G.fd=RP.fd}PT.length=0;PT.push(...RP.pt)}catch(e){console.error(e)}RP={on:false}}
function rpApply(){const R=RP.R,n=R.fr.length;let i=0;while(i<n-1&&R.T[i]<RP.t)i++;const f=R.fr[i],S=G.pl;
 P.all.forEach((p,k)=>{const o=f.pl[k];if(!o)return;for(const key in p){const v=p[key];if(!(key in o)&&(v===null||typeof v==='number'||typeof v==='string'||typeof v==='boolean'))delete p[key]}Object.assign(p,o)});S.ball=f.ball;S.tos=f.tos;S.carrier=f.car;S.thrown=f.thrown;S.t=f.t;camX=f.cam;camT=f.cam}
function rpTick(dt){if(!RP.on)return;if(!rpOk()||G.rec!==RP.R||G.phase!=='result'){rpEnd();return}
 const R=RP.R,end=R.T[R.T.length-1];if(RP.t>=end){RP.hold+=dt;if(RP.hold>.9){RP.t=0;RP.hold=0}}else{/* owner Dec 3: slow motion around the catch, easing back up to full speed */let sp=1;if(R.cT!=null){const d=Math.abs(RP.t-R.cT-.15)-.35;sp=clamp(.25+Math.max(0,d)/.35*.75,.25,1)}RP.t+=dt*sp}}
function rpDraw(){const bl=Math.floor(tNow*2)%2===0;
 rect(0,0,W,H,'rgba(30,60,130,.14)');for(let y=0;y<H;y+=3)rect(0,y,W,1,'rgba(0,0,0,.12)');
 const bc=bl?'#ff3b3b':'#b01818';rect(0,0,W,2,bc);rect(0,H-2,W,2,bc);rect(0,0,2,H,bc);rect(W-2,0,2,H,bc);
 const w=tw('REPLAY',1)+20;rect(6,31,w,9,'rgba(0,0,0,.85)');if(bl)rect(10,33,5,5,'#ff3b3b');txt('REPLAY',19,32,'#fff',1,'l',true);
 const y=H-14;rect(0,y,W,12,'rgba(0,0,0,.7)');txt('TAP TO SKIP',W/2,y+2,'#ffe14a',1,'c',true)}
function update(dt){
  if(RP.on){if(!paused)rpTick(dt);return}
  if(G&&G.score){if(G._s0==null)G._s0=G.score[0];if(G.score[0]>G._s0){if(G.score[0]-G._s0>=2)G.cheerP=1;G._s0=G.score[0]}else G._s0=G.score[0]}/* owner Dec 2: the fans jump and cheer when you score a TD or field goal. Dec 3: it lasts until the next play starts (snap or kick), not a timer */
  if(G&&!paused){
   stepPT(dt);if(G.shk>0)G.shk=Math.max(0,G.shk-dt);if(G.aud2&&G.aud2.l>0)G.aud2.l-=dt;if(G.zb&&G.zb.l>0)G.zb.l-=dt;
   if(G.phase==='play'&&G.pl&&!G.pl.done&&!G.ot&&!G.prac&&!G.over&&!G.vs){const S=G.pl;if(!S.ko&&(S.t>=S.snapT||S.pick)&&G.clock>0){const d=Math.min(dt,G.clock);G.clock-=d;G.live=(G.live||0)+d}}
   if(P&&P.all)P.all.forEach(p=>{if(p.thrT>0){p.thrT-=dt;if(p.thrT<=0)p.thrT=0}if(tkStep(p,dt))return;if(flyStep(p,dt))return;if(p.jmpT>0){p.jmpT-=dt;const u=1-p.jmpT/p.jmp0;p.air=Math.max(0,Math.sin(Math.min(1,u)*Math.PI))*11;p.pose='up';if(p.jmpT<=0){p.jmpT=0;p.air=0;p.pose=null}return}if(p.poseT>0){p.poseT-=dt;if(p.pose==='blk')p.air=Math.max(0,Math.sin((1-p.poseT/p.poseT0)*Math.PI))*(p.pose==='blk'?9:7);if(p.poseT<=0){p.pose=null;p.air=0}}});
   if(P&&P.all&&G.pl&&(G.phase==='play'||G.phase==='result')){const cr=G.pl.carrier;for(const p of P.all){if(p===cr||!isFinite(p.x)||!isFinite(p.y))continue;if(p.y<3)p.y=3;else if(p.y>FH-3)p.y=FH-3;if(p.x<3)p.x=3;else if(p.x>FL-3)p.x=FL-3}}/* owner Dec 3: nobody but the ball carrier leaves the field */
   if(G.pl&&(G.phase==='presnap'||G.phase==='play'))dbShiftTick(dt);
   /* owner Nov 29: play clock. 25 seconds to snap it, then DELAY OF GAME costs 5 yards and the clock resets (paused while the chalkboard is open) */
   if(G.phase==='presnap'&&G.pcl>0&&!G.prac&&!G.vs&&!G.over&&!PBH&&!PD&&!vbAway()){G.pcl-=dt;if(G.pcl<=0){G.los-=Math.min(5*YD,(G.los-EZ)/2);G.pcl=25;/* owner Dec 3: never more than half the distance to your own goal */sfx.whistle();setupPlay(G.curPlay);fx.push({t:'DELAY OF GAME -5',x:G.los+10,y:20,l:1.4,c:'#ffd23f'})}}
   if(G.phase==='play'&&G.pl)stepPlay(dt);
   else if(G.phase==='presnap'&&P){P.all.forEach(p=>{p.vx=0;p.vy=0})}
   else if(G.phase==='result'){G.rt+=dt;if(G.pl)stepAnim(dt);if(G.pl&&G.pl.res)stepDef2(dt);if(G.pl)runInStep(dt)}
   else if(G.phase==='opp')G.camOpp+=dt;
   else if(G.phase==='kick'&&G.kick){G.kick.t+=dt*(G.kick.sl||1);if(G.kick.t>0)G.cheerP=0}
   else if(G.phase==='meter'){const M=G.meter;if(!M.done){if(M.st===0){M.pw+=M.pd*M.psp*dt;if(M.pw>=1){M.pw=1;M.pd=-1}if(M.pw<=0){M.pw=0;M.pd=1}}else{M.a+=M.ad*M.asp*dt;if(M.a>=M.a0+.42){M.a=M.a0+.42;M.ad=-1}if(M.a<=M.a0-.42){M.a=M.a0-.42;M.ad=1}}}}}try{if(paused||!G)return;rpRec(dt);if(G.phase==='result'&&G.rt>=1.0&&rpPending()&&!(G.pl&&G.pl.carrier&&G.pl.carrier.rin>0))rpStart()}catch(e){console.error(e)}}
let GI=null;   /* the intro while it plays: {vid,t,ph} */
/* owner Dec 14: the Higgsfield stadium video plays before every game (intro/stadium-intro.mp4), with the home team's colour and name painted in both
   end zones and its logo at midfield, tracked frame by frame (intro/intro-data.json). No logo = the stadium's own green end zones and the Varsity logo.
   Tap to skip. If the video hasn't loaded or can't play, the game starts without an intro. */
const VI={v:null,d:null,el:null,b:/^https?:/.test(location.protocol)?'intro/':'https://varsityfantasy.com/tools/gridiron/intro/'};   /* iOS app: the video stays on the site, not in the app bundle */
function viPrep(){if(VI.v)return;try{const v=VI.v=document.createElement('video');v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.muted=true;v.crossOrigin='anonymous';v.src=VI.b+'stadium-intro.mp4';v.load();
 VI.lt=new Image();VI.lt.crossOrigin='anonymous';VI.lt.src=VI.b+'light.png';VI.fa=new Image();VI.fa.crossOrigin='anonymous';VI.fa.src=VI.b+'field.png';
 fetch(VI.b+'intro-data.json').then(r=>r.ok?r.json():null).then(d=>{VI.d=d}).catch(()=>{})}catch(_){}}
function viRdy(){const v=VI.v;return!!(VI.d&&v&&!v.error&&v.readyState>=3)}
const viM3=h=>`matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,${h[8]})`;
function viFrame(n){const D=VI.d,el=VI.el;if(!el)return;n=Math.max(0,Math.min(D.n-1,n));
 /* Z: one homography per frame for each end zone and the logo (tracked on its own, so each stays on its painted area while the AI field shifts) */
 el.ez[0].style.transform=viM3(D.Z[0][n]);el.ez[1].style.transform=viM3(D.Z[1][n]);el.lg.style.transform=viM3(D.Z[2][n]);   /* owner Dec 14: on the field from the first frame (tracked the whole way, dimmed with the video's own light), never popping in part way */
 el.pt.style.filter=`brightness(${Math.min(1,D.b[n]*1.4+.05).toFixed(3)})`}   /* always solid: a see-through end zone let the stadium's stripes show through (owner Dec 14) */
function viDraw(n){const el=VI.el;if(!el)return;if(el.gl&&viGLDraw(el,n,VI.v))return;try{el.vx.drawImage(VI.v,0,0,VI.d.w,VI.d.h)}catch(_){}viFrame(n)}
/* owner Dec 14: the end zones and logo must look like part of the same shot, not stickers. So they are painted INTO each video frame on the GPU:
   lit by that frame's own light (intro/light.png, rows 0..n-1: how lit each strip of each end zone / the logo spot is vs the last frame, colour cast included;
   rows n..2n-1: how bright a pixel must be to be fireworks in front of the paint), soft-edged and grained like the video. CSS layers stay as the fallback. */
const VI_VS=`#version 300 es
in vec2 a;out vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;
const VI_FS=`#version 300 es
precision highp float;uniform sampler2D V,E0,E1,LG,LT,FA;uniform float mg;uniform mat3 H0,H1,H2;uniform vec2 S0,S1,S2,R;uniform vec3 on;uniform float row,nr,sd;in vec2 p;out vec4 o;
float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
void lay(inout vec3 c,inout float tot,vec3 vd,float tm,sampler2D T,mat3 H,vec2 S,float b,float n,float k,vec2 px,vec4 fa){
 vec3 h=H*vec3(px,1.);vec2 t=h.xy/h.z/S,fw=max(fwidth(t),vec2(1e-7)),d=min(t,1.-t)/fw;float a=clamp(min(d.x,d.y)*.55+.5,0.,1.);
 vec4 tx=texture(T,clamp(t,0.,1.),.6);float cx=(b+clamp(t.y*n-.5,0.,n-1.)+.5)/20.;
 vec3 L=texture(LT,vec2(cx,(row+.5)/(2.*nr))).rgb*2.;vec3 Q=texture(LT,vec2(cx,(nr+row+.5)/(2.*nr))).rgb;float gm=max(Q.g*.5,.004),dt=clamp(tm/gm,.85,1.15);
 /* owner Dec 14: the fireworks are in front of the paint. E = the brightest the painted field can be here this frame (field.png: the final frame's field,
    brightest line nearby, times this frame's light). Brighter than that is fireworks, blended in front of the paint by how much brighter
    (owner Dec 14: a cut-off left paint over the glow and sparks). Only while fireworks are on screen (mg). */
 float E=texture(FA,clamp(vec2(fa.x+t.x*fa.z,t.y*fa.w),0.,1.)).r*lu(L)*1.1;
 float lv=lu(vd),fo=pow(clamp((lv-E)/max(.3*(1.-E),.04),0.,1.),.7)*mg;   /* how much of this pixel is fireworks: from nothing at the brightest the field could be, to all of it well before white */
 a*=tx.a*k;vec3 pc=tx.rgb/max(tx.a,1e-4);pc=mix(vec3(lu(pc)),pc,Q.b);c=mix(c,mix(pc*L*mix(1.,dt,.35),vd,fo),a);tot=max(tot,a);}
void main(){vec2 px=p*R;vec3 vd=texture(V,p).rgb,c=vd;float tot=0.,tm=1.;
 for(int j=-3;j<=3;j+=3)for(int i=-3;i<=3;i+=3)tm=min(tm,lu(texture(V,p+vec2(i,j)/R).rgb));   /* the turf under the paint, white stripes removed: its grain and light falloff show through */
 lay(c,tot,vd,tm,E0,H0,S0,0.,8.,on.x,px,vec4(0.,0.,1./3.,1.));lay(c,tot,vd,tm,E1,H1,S1,8.,8.,on.y,px,vec4(1./3.,0.,1./3.,1.));lay(c,tot,vd,tm,LG,H2,S2,16.,4.,on.z,px,vec4(2./3.,0.,1./3.,.2));
 c+=(fract(sin(dot(px,vec2(12.9898,78.233))+sd)*43758.5453)-.5)*(3./255.)*tot;o=vec4(c,1.);}`;
function viGL(el){const D=VI.d,L=VI.lt,FA=VI.fa;if(!L||!L.complete||!L.naturalWidth||!FA||!FA.complete||!FA.naturalWidth)return null;
 const c=document.createElement('canvas');c.width=D.w;c.height=D.h;c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';
 const gl=c.getContext('webgl2',{alpha:false,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)return null;
 const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VI_VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,VI_FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
 const U=n=>gl.getUniformLocation(pr,n);
 const tex=(i,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 const T=[tex(0),tex(1,1),tex(2,1),tex(3,1),tex(4),tex(5)];['V','E0','E1','LG','LT','FA'].forEach((n,i)=>gl.uniform1i(U(n),i));
 gl.activeTexture(gl.TEXTURE4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,L);gl.activeTexture(gl.TEXTURE5);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,FA);
 gl.uniform2f(U('R'),D.w,D.h);gl.uniform1f(U('nr'),D.n);gl.uniform2f(U('S0'),D.ezw,D.ezh);gl.uniform2f(U('S1'),D.ezw,D.ezh);gl.uniform2f(U('S2'),256,256);
 return{c,gl,T,U,H:[U('H0'),U('H1'),U('H2')],ov:-1}}
const viInv=m=>{const[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,k=1/(a*A+b*B+c*C);return[A*k,(c*h-b*i)*k,(b*f-c*e)*k,B*k,(a*i-c*g)*k,(c*d-a*f)*k,C*k,(b*g-a*h)*k,(a*e-b*d)*k]};
function viGLDraw(el,n,src){const G=el.gl,gl=G.gl,D=VI.d;n=Math.max(0,Math.min(D.n-1,n));
 try{gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src)}catch(e){el.gl=null;G.c.remove();el.vc.style.display='';el.pt.style.display='';return false}   /* can't read the video (CORS): back to the CSS layers */
 if(G.ov!==VI.ov){G.ov=VI.ov;gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);[el.ez[0],el.ez[1],el.lg].forEach((c,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)});gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)}
 for(let k=0;k<3;k++)gl.uniformMatrix3fv(G.H[k],true,viInv(D.Z[k][n]));
 gl.uniform3f(G.U('on'),el.ez[0].style.display==='none'?0:1,el.ez[1].style.display==='none'?0:1,1);gl.uniform1f(G.U('row'),n);gl.uniform1f(G.U('sd'),n*.618%7);gl.uniform1f(G.U('mg'),Math.max(0,Math.min(1,(112-n)/12)));
 gl.viewport(0,0,D.w,D.h);gl.drawArrays(gl.TRIANGLES,0,3);return true}   /* video frame and overlay in the same paint */
const viNm=T=>String(T.lg||T.n).replace(/\s+High( School)?$/i,'').toUpperCase();   /* full school name (T.n is the short scoreboard name) */
/* end zones: team colour, a thin second-colour border, the school name in big block letters with an outline (like a painted end zone).
   midfield: the logo cut out of its white box (no disk behind it). */
/* cut a logo out of its background: grow in from the edges through the background (also a two-tone or shaded one), then also clear the enclosed bits of the same colours
   (the holes in a B or an O), soften the rim and crop to the logo so it fills S. Returns null if the pixels can't be read (no CORS). */
function viCut(im,S){const N=512,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),r=Math.min(N/im.width,N/im.height),w=im.width*r,h=im.height*r;x.drawImage(im,(N-w)/2,(N-h)/2,w,h);
 let d;try{d=x.getImageData(0,0,N,N)}catch(_){return null}const p=d.data,M=N*N,gone=new Uint8Array(M),ref=new Int32Array(M),q=[];
 /* owner Dec 14: the old fill compared each pixel with its neighbour, so it crept through the soft edges of small logos and erased the whole logo (Carlsbad, Helix).
    Now every pixel is compared with the background colour where the fill started. */
 const tr=i=>p[i*4+3]<24,far=(i,j)=>Math.max(Math.abs(p[i*4]-p[j*4]),Math.abs(p[i*4+1]-p[j*4+1]),Math.abs(p[i*4+2]-p[j*4+2]));
 for(let k=0;k<N;k++)q.push(k,M-N+k,k*N,k*N+N-1);q.forEach(i=>{gone[i]=1;ref[i]=i});
 while(q.length){const i=q.pop(),X=i%N,Y=(i/N)|0,s0=ref[i];for(const n of [X>0?i-1:-1,X<N-1?i+1:-1,Y>0?i-N:-1,Y<N-1?i+N:-1])if(n>=0&&!gone[n]&&(tr(n)||(!tr(s0)&&far(s0,n)<=40))){gone[n]=1;ref[n]=tr(n)?n:s0;q.push(n)}}
 let ng=0;const bin=i=>((p[i*4]>>4)<<8)|((p[i*4+1]>>4)<<4)|(p[i*4+2]>>4),cnt=new Map();for(let i=0;i<M;i++)if(gone[i]&&!tr(i)){ng++;const b=bin(i);cnt.set(b,(cnt.get(b)||0)+1)}
 if(ng>M*.95)return null;
 /* letter holes (the inside of a B or an O): small enclosed patches of the background colours are cleared; big areas of that colour are part of the logo and stay */
 if(ng>M*.05){const bg=new Set([...cnt].filter(([,n])=>n>ng*.01).map(([b])=>b)),seen=new Uint8Array(M),cap=M*.02;
  for(let i0=0;i0<M;i0++){if(gone[i0]||seen[i0]||tr(i0)||!bg.has(bin(i0)))continue;const comp=[i0],st=[i0];seen[i0]=1;
   while(st.length){const i=st.pop(),X=i%N;for(const n of [X>0?i-1:-1,X<N-1?i+1:-1,i>=N?i-N:-1,i<M-N?i+N:-1])if(n>=0&&!gone[n]&&!seen[n]&&!tr(n)&&bg.has(bin(n))){seen[n]=1;st.push(n);comp.push(n)}}
   if(comp.length<cap)comp.forEach(i=>gone[i]=2)}}
 for(let i=0;i<M;i++){if(gone[i]){p[i*4+3]=0;continue}const X=i%N;if((X>0&&gone[i-1])||(X<N-1&&gone[i+1])||(i>=N&&gone[i-N])||(i<M-N&&gone[i+N]))p[i*4+3]=Math.round(p[i*4+3]*.55)}
 x.putImageData(d,0,0);let x0=N,y0=N,x1=-1,y1=-1;for(let j=0;j<N;j++)for(let i=0;i<N;i++)if(p[(j*N+i)*4+3]>24){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}
 if(x1-x0<N*.15&&y1-y0<N*.15)return null;const o=document.createElement('canvas');o.width=o.height=S;const bw=x1-x0+1,bh=y1-y0+1,z=S/Math.max(bw,bh);o.getContext('2d').drawImage(c,x0,y0,bw,bh,(S-bw*z)/2,(S-bh*z)/2,bw*z,bh*z);return o}
/* owner Dec 14: like an NFL end zone: the school name in tall block letters (Anton) across most of the end zone, white (dark on light colours) with a thick outline in the second colour.
   One painter for the intro and the game field, so both show the same end zones (canvas w = end zone depth, h = sideline to sideline; i 0 reads bottom to top, 1 top to bottom). */
let VIF=null;const viFont=()=>VIF||(VIF=new Promise(r=>{try{const f=new FontFace('VIEz',`url(${VI.b}../../../fonts/anton-latin-400-normal.woff2)`);f.load().then(f=>{document.fonts.add(f);r(1)},()=>r(0))}catch(_){r(0)}}));
function viEzDraw(c,i,T){const ink=lum(T.e)>150?'#14181f':'#ffffff',acc=(()=>{const a=T.a||'';return a&&Math.abs(lum(a)-lum(T.e))>50&&Math.abs(lum(a)-lum(ink))>50?a:(lum(T.e)>150?'#ffffff':'#0b0f16')})(),F="VIEz,Anton,Impact,sans-serif";
 const x=c.getContext('2d'),w=c.width,h=c.height,name=viNm(T).toUpperCase();x.clearRect(0,0,w,h);x.fillStyle=T.e;x.fillRect(0,0,w,h);
 let s=Math.round(w*.74);const sp=()=>{try{x.letterSpacing=Math.round(s*.03)+'px'}catch(_){}};
 do{x.font=`400 ${s}px ${F}`;sp();if(x.measureText(name).width<=h*.84)break;s-=2}while(s>w*.12);
 x.save();x.translate(w/2,h/2);x.rotate(i===0?-Math.PI/2:Math.PI/2);x.textAlign='center';x.textBaseline='middle';x.lineJoin='miter';x.miterLimit=3;
 const y=Math.round(s*.05);x.lineWidth=Math.max(w/40,s*.14);x.strokeStyle=acc;x.strokeText(name,0,y);x.fillStyle=ink;x.fillText(name,0,y);x.restore()}
/* midfield: the school logo cut out of its background (whatever logo loads, cut here); cb gets a 512 canvas each time a better logo is ready. No logo: the Varsity logo */
function viLogo(T,logo,cb){
 const put=src=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{let cc=viCut(im,512);if(!cc){if(src!==logo&&logo)return put(logo);cc=document.createElement('canvas');cc.width=cc.height=512;const r=512/Math.max(im.width,im.height);cc.getContext('2d').drawImage(im,(512-im.width*r)/2,(512-im.height*r)/2,im.width*r,im.height*r)}cb(cc)}   /* a logo that can't be cut is still drawn as it is: never an empty midfield */;im.onerror=()=>{if(src!==logo)put(logo)};im.src=src};
 if(!logo){put(VI.b+'varsity-logo.png');return}
 const A=viApp(),sc=T.lg;let t=0,best='';
 if(!A)return put(logo);
 /* the raw logos from the app (the 512 px MaxPreps one, else its 128 px one), cut here; the app's own cut leaves the holes of letters filled */
 const go=()=>{let hi='',lo='';try{const H=A.eval('typeof SDHI!=="undefined"&&SDHI');if(H)hi=H[sc]||'';else A.sdHi(sc);const u=A.eval('logoFor')(sc);if(u)lo=new URL(u,A.location.href).href}catch(_){}
  const s2=hi||(t>=12?lo||logo:'');if(s2&&s2!==best){best=s2;put(s2)}if(hi||t>=12)return;t++;setTimeout(go,150)};go()}
function viPaint(T,logo,ez,lg){
 const draw=()=>{ez.forEach((c,i)=>viEzDraw(c,i,T));VI.ov=(VI.ov|0)+1};
 if(!logo)ez.forEach(c=>c.style.display='none');else{draw();viFont().then(draw)}
 viLogo(T,logo,cc=>{const x=lg.getContext('2d'),z=256*.62;x.clearRect(0,0,256,256);x.globalAlpha=.94;x.drawImage(cc,(256-z)/2,(256-z)/2,z,z);x.globalAlpha=1;VI.ov=(VI.ov|0)+1})}
/* owner Dec 14: the game field wears the intro's end zones and midfield logo (same colour, lettering and cut-out logo). Built once per home team, painted twice as long as it is drawn: the game's field is squashed side to side like the intro's camera angle, so the lettering is squashed with it and fills the end zone the same way. */
const FEZ={k:'',ez:null,lg:null};
function fezGet(T0){if(!T0)return{};const k=(T0.lg||T0.n)+'|'+T0.e+'|'+T0.a+'|'+!!(VBD&&VBD.logos);if(FEZ.k===k)return FEZ;const T=viCol(T0),logo=(()=>{const q=lgKey(T.lg);return q&&VBD&&VBD.logos[q]||''})();
 Object.assign(FEZ,{k,lg:null,ez:null,T});
 if(logo){const mk=()=>{if(FEZ.k!==k)return;FEZ.ez=[0,1].map(i=>{const c=document.createElement('canvas');c.width=EZ*2;c.height=FH*4.4;viEzDraw(c,i,T);return c})};mk();viFont().then(mk)}
 viLogo(T,logo,cc=>{if(FEZ.k===k)FEZ.lg=cc});return FEZ}
const VI_CSS=`#vi-pv{position:absolute;left:0;top:0;width:1280px;height:716px;display:none;font-family:'Barlow Condensed',Impact,'Arial Narrow',sans-serif;color:#eef3fb}
#vi-pv *{box-sizing:border-box}#vi-dim{position:absolute;inset:0;background:rgba(5,12,26,.5);opacity:0;transition:opacity .35s}#vi-pv.go #vi-dim{opacity:1}
#vi-fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#vi-wk{position:absolute;left:0;right:0;top:24px;text-align:center;font:italic 900 52px/1 'Barlow Condensed',Impact,sans-serif;text-transform:uppercase;text-shadow:0 3px 0 rgba(0,0,0,.5);opacity:0}
.vi-side{position:absolute;top:0;width:640px;height:520px}.vi-crest{position:absolute;left:50%;top:76px;width:150px;margin-left:-75px;opacity:0}
.vi-cards{position:absolute;left:0;right:0;top:262px;display:flex;justify-content:center;gap:14px}.vi-c{width:168px;height:233px;opacity:0;position:relative}
.vi-fc{position:absolute;inset:0;border-radius:12px;border:3px solid rgba(255,255,255,.85);overflow:hidden;box-shadow:0 8px 18px rgba(0,0,0,.5);text-align:center}
.vi-fc b{display:block;margin-top:26px;font:italic 900 74px/1 'Barlow Condensed',Impact,sans-serif}.vi-fc i{display:block;font:700 24px/1 'Barlow Condensed',Impact,sans-serif;font-style:normal;opacity:.85;margin-top:4px}
.vi-fc u{position:absolute;left:8px;right:8px;bottom:16px;text-decoration:none;font:italic 900 24px/1.05 'Barlow Condensed',Impact,sans-serif;text-transform:uppercase}
#vi-tap{position:absolute;left:0;right:0;top:138px;text-align:center;font:italic 900 40px/1 'Barlow Condensed',Impact,sans-serif;text-transform:uppercase;color:#f5c542;text-shadow:0 3px 0 rgba(0,0,0,.55);opacity:0}
#vi-tap.on{opacity:1;animation:vitp 1.6s ease-in-out infinite}@keyframes vitp{0%,100%{opacity:1}50%{opacity:.55}}
#vi-bar{position:absolute;left:0;top:511px;width:1280px;height:124px}.vi-slab{position:absolute;top:0;height:124px;width:700px;display:flex;align-items:center}
#vi-sa{left:0;clip-path:polygon(0 0,100% 0,calc(100% - 60px) 100%,0 100%);justify-content:flex-end;padding-right:236px;transform:translateX(-960px)}
#vi-sh{right:0;clip-path:polygon(60px 0,100% 0,100% 100%,0 100%);justify-content:flex-start;padding-left:236px;transform:translateX(960px)}
.vi-nm{font:italic 900 60px/1 'Barlow Condensed',Impact,sans-serif;text-transform:uppercase;white-space:nowrap;max-width:420px}
.vi-sub{font:700 22px/1 'Barlow Condensed',Impact,sans-serif;text-transform:uppercase;opacity:.8;margin-top:6px}#vi-sa .vi-t{text-align:right}
.vi-slab img{position:absolute;width:96px;height:96px;border-radius:50%;object-fit:contain;background:#f4f1e6}#vi-sa img{right:120px}#vi-sh img{left:120px}
#vi-vs{position:absolute;left:600px;top:533px;width:80px;height:80px;border-radius:50%;background:#0b1424;border:3px solid #eef3fb;display:flex;align-items:center;justify-content:center;font:italic 900 44px/1 'Barlow Condensed',Impact,sans-serif;opacity:0}`;
const viHx=h=>{h=String(h||'#1c2335');return[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)||0)},viMix=(a,b,t)=>{const A=viHx(a),B=viHx(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function viCrest(c,logo,ovr,id){ovr=Math.round(ovr)||ovr;const lt=lum(c)>140,top=lt?viMix(c,'#000000',.12):viMix(c,'#ffffff',.1),mid=viMix(c,'#000000',lt?.48:.3),bot=viMix(c,'#000000',lt?.72:.62);
 const wm='';
 return `<svg viewBox="0 0 220 250" width="150" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="vrim${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff5cf"/><stop offset=".22" stop-color="#e9b43c"/><stop offset=".40" stop-color="#8c5c0c"/><stop offset=".55" stop-color="#ffe596"/><stop offset=".72" stop-color="#c98e1c"/><stop offset=".88" stop-color="#fff2bf"/><stop offset="1" stop-color="#a8730f"/></linearGradient>
<linearGradient id="vfld${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${bot}"/></linearGradient><linearGradient id="vnum${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#fff1c4"/><stop offset="1" stop-color="#f2c14e"/></linearGradient>
<clipPath id="vlc${id}"><circle cx="110" cy="130" r="68"/></clipPath><filter id="vds${id}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".55"/></filter><filter id="vts${id}"><feDropShadow dx="0" dy="3" stdDeviation="2" flood-color="#000" flood-opacity=".6"/></filter></defs>
<g filter="url(#vds${id})"><path d="M12 12 H208 V128 C208 186 160 218 110 238 C60 218 12 186 12 128 Z" fill="#0b0b0b"/><path d="M15 15 H205 V128 C205 184 158 215 110 234 C62 215 15 184 15 128 Z" fill="url(#vrim${id})"/></g>
<path d="M24 24 H196 V128 C196 178 154 206 110 224 C66 206 24 178 24 128 Z" fill="url(#vfld${id})" stroke="#000" stroke-opacity=".5" stroke-width="2"/>${wm}<path d="M31 31 H189 V128 C189 173 150 199 110 216 C70 199 31 173 31 128 Z" fill="none" stroke="url(#vrim${id})" stroke-width="1.6" opacity=".9"/>
<text x="110" y="62" text-anchor="middle" font-family="Barlow Condensed,Impact,sans-serif" font-weight="700" font-size="22" fill="#ffe596" filter="url(#vts${id})">TEAM OVR</text>
<text x="110" y="162" text-anchor="middle" font-family="Barlow Condensed,Impact,sans-serif" font-style="italic" font-weight="900" font-size="86" textLength="${String(ovr).length>2?150:112}" lengthAdjust="spacingAndGlyphs" fill="url(#vnum${id})" stroke="#1a1205" stroke-width="2.5" paint-order="stroke" filter="url(#vts${id})">${ovr}</text></svg>`}
/* inside the app (Minigames iframe) the cards are the app's own player cards (cardArt), drawn in a shadow root with the app's styles; on their own (direct link, iOS) a plain card */
function viApp(){try{const p=parent;if(p!==window&&typeof p.cardArt==='function'&&typeof p.players==='function')return p}catch(_){}return null}
let VIK=null,VIS=null;
/* viKey: the app player key. My Team cards arrive as card ids ('pc:<key>', 'sc:<style>:<key>'); School mode as 's:...' (looked up by name|school) */
const viCid=p=>{const k=String(p.cid&&!/^dc:/.test(p.cid)?p.cid:p.key||'');return/^(pc|sc|ac):/.test(k)?k:null};
function viKey(p){const k=String(p.key||'');if(/^(pc|sc):/.test(k))return k.split(':').pop();if(k&&!/^(s|f):/.test(k))return k;const A=viApp();if(!A)return null;
 if(!VIK){VIK={};try{A.players().forEach(x=>{if(x&&x.key&&x.name)(VIK[(x.name+'|'+x.school).toLowerCase()]||(VIK[(x.name+'|'+x.school).toLowerCase()]=[])).push(x)})}catch(_){}}
 /* a two-way player has one card per side: take the side this roster row is (it used to take whichever came last, so a 98 DL showed as his 65 RB) */
 const L=VIK[(p.n+'|'+p.sc).toLowerCase()],d=['DL','LB','DB'].includes(p.slot),x=L&&(L.find(q=>(q.pos==='DEF')===d)||L[0]);return x?x.key:null}
function viAppCss(A){if(VIS!=null)return VIS;let css='',ff='';try{for(const sh of A.document.styleSheets){let R;try{R=sh.cssRules}catch(_){continue}for(const r of R){if(r.type===5)ff+=r.cssText+'\n';else if(r.type!==3)css+=r.cssText+'\n'}}}catch(_){}
 if(ff){const st=document.createElement('style');st.textContent=ff;document.head.appendChild(st)}
 try{VIS=new CSSStyleSheet();VIS.replaceSync(css+':host{display:block}')}catch(_){VIS=css}return VIS}   /* one shared sheet for all six cards */
const viRar=o=>o>=99?'x':o>=94?'m':o>=87?'l':o>=80?'e':o>=73?'r':o>=65?'u':'c';
function viCard(el,p,c){const A=viApp(),k=A&&viKey(p);let h='';
 if(k){try{let o=p.o;try{o=A.eval('ovrOf')(k)||p.o}catch(_){}const id=viCid(p)||'pc:'+k;let r=viRar(o);try{const R=A.eval('typeof cardR=="function"&&typeof ME!=="undefined"&&ME.uid?cardR(ME.uid,'+JSON.stringify(id)+'):null');if(R)r=R}catch(_){}h=A.cardArt(id,r,233);h=h.replace(/(src|href)="(?!data:|https?:|blob:|#)([^"]*)"/g,(m,a,u)=>a+'="'+new URL(u,A.location.href).href+'"')}catch(_){h=''}}
 if(h){const sr=el.attachShadow({mode:'open'}),cs=viAppCss(A);if(typeof cs==='string')h=`<style>${cs}:host{display:block}</style>`+h;else sr.adoptedStyleSheets=[cs];sr.innerHTML=`<div style="width:168px;height:233px;display:flex;justify-content:center">`+h+'</div>';return}
 const e=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[x]),ink=lum(c)>140?'#1e1400':'#eef3fb';
 el.innerHTML=`<div class="vi-fc" style="background:linear-gradient(160deg,${viMix(c,'#ffffff',.12)},${viMix(c,'#000000',.55)});color:${ink}"><b>${Math.round(p.o)}</b><i>${e(p.slot)}</i><u>${e(p.n)}</u></div>`}
function viMap(P){const Ap=viApp();let ov=null;try{ov=Ap&&Ap.eval('ovrOf')}catch(_){}   /* inside the app: the app's overalls (the numbers the cards show) for ranking and TEAM OVR */
 return ov?P.map(p=>{const k=viKey(p),o=k&&ov(k);return o?Object.assign({},p,{o}):p}):P}
function viTop3(P){const seen=new Set();return P.slice().sort((a,b)=>b.o-a.o).filter(p=>{if(!p||seen.has(p.n))return false;seen.add(p.n);return true}).slice(0,3)}
const viOvr=P=>{const a=P.map(p=>p.o).sort((x,y)=>y-x).slice(0,11);return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):'–'};
function viWeek(){try{if(G.playoff)return 'Playoffs';if(G.ssn&&typeof ssIdx==='function')return 'Week '+(ssIdx()+1)}catch(_){}return G.vs||NETV.opp?'1 v 1':'Quick Match'}
function viCol(t){try{const Ap=viApp(),J=Ap&&Ap.eval('typeof JER_COL!=="undefined"?JER_COL:null'),c=J&&J[t.lg];if(c&&/^#[0-9a-f]{6}$/i.test(c[0]))return Object.assign({},t,{e:c[0]})}catch(_){}return t}   /* inside the app: the same team colour as the prop jerseys (Cathedral red) */
function viStart(){const D=VI.d,v=VI.v,HI=G.home===0?1:0,T=viCol(TEAMS[HI]),A=viCol(TEAMS[1-HI]),lg=t=>{const k=lgKey(t.lg);return k&&VBD&&VBD.logos[k]||''};
 const O=G.opp||{},P=[fullPool().filter(r=>!SPS.has(r.slot)),O.tp&&O.tp.length?O.tp:(O.s?schoolPool(O.s):[])].map(viMap),PH=P[HI],PA=P[1-HI],OV=[viOvr(P[0]),Math.round(O.ov||viOvr(P[1]))];   /* 1v1: the friend's 3 best come with their hello */
 const wrap=document.createElement('div');wrap.style.cssText='position:fixed;inset:0;background:#000;z-index:50;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none';
 const st=document.createElement('div');st.style.cssText=`position:absolute;left:50%;top:50%;width:${D.w}px;height:${D.h}px;overflow:hidden;transform-origin:center`;
 const fit=()=>fitStage(st,D.w,D.h);fit();wrap.fit=fit;addEventListener('resize',fit);
 v.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';
 const still=new Image();still.src=VI.b+'lit.jpg';still.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:none';
 const pt=document.createElement('div');pt.style.cssText=`position:absolute;left:0;top:0;width:${D.w}px;height:${D.h}px;pointer-events:none`;
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0';pt.appendChild(c);return c};
 const vc=document.createElement('canvas');vc.width=D.w;vc.height=D.h;vc.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%';const vx=vc.getContext('2d');
 const ez=[cv(D.ezw,D.ezh),cv(D.ezw,D.ezh)],lgc=cv(256,256);viPaint(T,lg(T),ez,lgc);
 const hint=document.createElement('div');hint.textContent='Tap to skip';hint.style.cssText="position:absolute;right:22px;bottom:16px;font:600 20px system-ui,sans-serif;color:rgba(255,255,255,.7)";
 const pv=document.createElement('div');pv.id='vi-pv';
 pv.innerHTML=`<style>${VI_CSS}</style><div id="vi-dim"></div><div id="vi-wk"></div><div class="vi-side" style="left:0"><div class="vi-crest" id="vi-ca"></div><div class="vi-cards" id="vi-cda"></div></div><div class="vi-side" style="left:640px"><div class="vi-crest" id="vi-ch"></div><div class="vi-cards" id="vi-cdh"></div></div>
<div id="vi-tap">Tap to play</div><div id="vi-bar"><div class="vi-slab" id="vi-sa"><div class="vi-t"><div class="vi-nm" id="vi-na"></div><div class="vi-sub">Away</div></div><img id="vi-la" alt=""></div><div class="vi-slab" id="vi-sh"><img id="vi-lh" alt=""><div class="vi-t"><div class="vi-nm" id="vi-nh"></div><div class="vi-sub">Home</div></div></div></div><div id="vi-vs">VS</div><div id="vi-fl"></div>`;
 let gl=null;try{gl=viGL()}catch(e){console.warn('intro gl',e)}
 st.append(v,vc,still,pt,...(gl?[gl.c]:[]),hint,pv);if(gl){vc.style.display='none';pt.style.display='none'}   /* vc: each video frame is painted here together with its overlay position, so the end zones never run a frame behind the camera (owner Dec 14: they slid while the camera moved) */wrap.appendChild(st);document.body.appendChild(wrap);
 const q=id=>pv.querySelector('#'+id);
 q('vi-wk').textContent=viWeek();
 [['vi-sh','vi-nh','vi-lh',T,'h'],['vi-sa','vi-na','vi-la',A,'a']].forEach(([s,n,l,t,id])=>{const el=q(s);el.style.background=t.e;el.style.color=lum(t.e)>140?'#1e1400':'#eef3fb';q(n).textContent=viNm(t);q(l).src=lg(t)||VI.b+'varsity-logo.png';
  q(id==='h'?'vi-ch':'vi-ca').innerHTML=viCrest(t.e,lg(t),id==='h'?OV[HI]:OV[1-HI],id)});
 /* the cards are drawn when the matchup screen opens: the app cuts each school logo out of its background in the background, and a card drawn before that has no logo */
 const C=[[PH,'vi-cdh',T],[PA,'vi-cda',A]].map(([L,id,t])=>[viTop3(L),id,t]);
 try{const Ap=viApp();if(Ap&&Ap.cutLogo)C.forEach(([L])=>L.forEach(p=>{const k=viKey(p),x=k&&Ap.eval('pByKey')(k);if(x&&x.school)Ap.cutLogo(x.school)}))}catch(_){}
 VI.el={wrap,ez,lg:lgc,pt,pv,still,hint,q,C,vc,vx,gl};GI={vid:1,t:0,ph:'intro'};viFrame(0);
 try{VI.sl=VI.sl||new Audio(VI.b+'crowd-loop.m4a');VI.sl.loop=true;VI.ss=VI.ss||new Audio(VI.b+'slam.m4a')}catch(_){}
 v.style.display='';v.currentTime=0;v.muted=false;v.play().catch(()=>{v.muted=true;v.play().catch(()=>viPreview())});
 if(v.requestVideoFrameCallback){const tk=(_,m)=>{if(!GI||!GI.vid||GI.ph!=='intro')return;viDraw(Math.round(m.mediaTime*D.fps));v.requestVideoFrameCallback(tk)};v.requestVideoFrameCallback(tk)}
 v.onended=()=>viPreview()}
const viAn=(el,kf,o)=>el&&el.animate(kf,Object.assign({fill:'forwards',easing:'cubic-bezier(.2,.8,.2,1)'},o));
function viPreview(){const el=VI.el;if(!el||!GI||!GI.vid||GI.ph!=='intro')return;GI.ph='pv';const q=el.q,v=VI.v;
 try{v.pause()}catch(_){}el.hint.style.opacity=0;el.still.style.display='block';v.style.display='none';el.vc.style.display='none';viFrame(VI.d.n-1);
 if(el.gl){el.still.style.display='none';const dr=()=>{if(VI.el===el&&el.gl&&!viGLDraw(el,VI.d.n-1,el.still))el.still.style.display='block'};el.still.complete?dr():el.still.addEventListener('load',dr)}
 try{VI.sl.currentTime=0;VI.sl.volume=.8;VI.sl.play().catch(()=>{})}catch(_){}
 el.C.forEach(([L,id,t])=>{const box=q(id);box.innerHTML='';L.forEach(p=>{const d=document.createElement('div');d.className='vi-c';box.appendChild(d);viCard(d,p,t.e)})});
 el.pv.style.display='block';requestAnimationFrame(()=>el.pv.classList.add('go'));
 const shrink=()=>{for(const id of['vi-nh','vi-na']){const e=q(id);let s=60;e.style.fontSize=s+'px';e.style.whiteSpace='nowrap';while(e.scrollWidth>e.clientWidth+1&&s>30){s-=2;e.style.fontSize=s+'px'}if(e.scrollWidth>e.clientWidth+1){e.style.whiteSpace='normal';e.style.lineHeight='.92'}}};
 shrink();try{document.fonts.ready.then(shrink)}catch(_){}setTimeout(shrink,450);   /* again once the display font has loaded (long names were cut off) */
 viAn(q('vi-sa'),[{transform:'translateX(-960px)'},{transform:'translateX(0)'}],{duration:280});viAn(q('vi-sh'),[{transform:'translateX(960px)'},{transform:'translateX(0)'}],{duration:280});
 setTimeout(()=>{if(!VI.el)return;try{VI.ss.currentTime=0;VI.ss.play().catch(()=>{})}catch(_){}try{if(navigator.vibrate)navigator.vibrate(35)}catch(_){}
  q('vi-fl').animate([{opacity:.35},{opacity:0}],{duration:140});el.pv.animate([{translate:'7px 3px'},{translate:'-5px -2px'},{translate:'3px 1px'},{translate:'0 0'}],{duration:260});
  viAn(q('vi-vs'),[{opacity:0,transform:'scale(1.6)'},{opacity:1,transform:'scale(1)'}],{duration:260});viAn(q('vi-wk'),[{opacity:0},{opacity:1}],{duration:300});
  [q('vi-ca'),q('vi-ch')].forEach((c,i)=>viAn(c,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1.08)',offset:.7},{opacity:1,transform:'scale(1)'}],{duration:380,delay:100+i*50}));
  [...q('vi-cda').children,...q('vi-cdh').children].forEach((c,i)=>viAn(c,[{opacity:0,transform:'translateY(46px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,delay:220+(i%3)*70+(i>2?40:0)}));
  setTimeout(()=>{if(!VI.el||!GI||!GI.vid)return;q('vi-tap').classList.add('on');GI.ph='ready';vsGo();if(vsRdy())setTimeout(()=>{if(VI.el===el&&GI&&GI.ph==='ready')vsReady()},1800)},900)},280)}
function viTap(){if(!GI||!GI.vid)return;if(GI.ph==='intro')viPreview();else if(GI.ph==='ready'){if(vsRdy())vsReady();else GI=null}}
/* owner Dec 24: both players ready up in the 1v1 lobby, so the matchup screen needs no tap: it goes on by itself once both have reached it (each side's ready rides on every 1 s ping, so a lost message can't strand anyone) */
const vsRdy=()=>!!(NETV.rdy&&G&&G.vs);
function vsReady(){const r=NETV.rdy;if(!r.me){r.me=1;vTx({k:'rdy'})}vsGo()}
function vsGo(){const r=NETV.rdy;if(!r||!GI||!GI.vid)return;const el=VI.el,t=el&&el.q&&el.q('vi-tap'),on=String((NETV.opp&&NETV.opp.n)||'Your friend').toUpperCase();
 if(r.me&&(r.opp||(G&&G.vs&&G.vs.gone))){GI=null;return}
 if(t&&GI.ph==='ready')t.textContent=r.me?'Waiting for '+on:'Get ready'}
addEventListener('pointerdown',e=>{if(GI){if(GI.vid)viTap();else GI=null;e.stopImmediatePropagation();e.preventDefault()}},true);
addEventListener('keydown',e=>{if(GI){if(GI.vid)viTap();else GI=null;e.stopImmediatePropagation();e.preventDefault()}},true);
function viTick(dt){const v=VI.v,el=VI.el;GI.t+=dt;if(!el){GI=null;return}
 if(GI.ph==='intro'&&!v.requestVideoFrameCallback)viDraw(Math.round(v.currentTime*VI.d.fps));
 if(GI.ph==='intro'&&GI.t>(v.duration||12)+5&&(v.ended||v.paused||v.readyState<3))viPreview()}   /* safety: a video that stalls or never plays still reaches the matchup screen */
function viEnd(){const el=VI.el;VI.el=null;if(!el)return;try{VI.v.pause()}catch(_){}removeEventListener('resize',el.wrap.fit);
 try{const a=VI.sl,t0=a.volume;let k=0;const f=setInterval(()=>{k++;a.volume=Math.max(0,t0*(1-k/10));if(k>=10){clearInterval(f);a.pause()}},60)}catch(_){}
 el.wrap.style.transition='opacity .5s';el.wrap.style.opacity=0;setTimeout(()=>el.wrap.remove(),550)}
try{viPrep()}catch(_){}
/* owner Dec 14: the Higgsfield video is the only intro (the old drawn one is gone): a new game (not practice or online) opens with it once it has loaded; off with reduced motion */
function giStart(){if(!G||G.prac||G.vs)return;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return}catch(_){}
 if(viRdy())viStart()}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;tNow=now/1000;if(SCR!=='home'&&SCR!=='title'&&SCR!=='v1room')homeHide();
 try{if(GI&&G&&!paused){try{viTick(dt)}catch(e){console.error(e);GI=null}}else{if(VI.el&&!GI)viEnd();const sl=G&&G.phase==='play'&&G.slow?G.slow:1;update(dt*sl);if(!paused)jbStep(dt);draw()}}catch(err){console.error(err);try{g.fillStyle='#f66';g.fillRect(0,0,4,4)}catch(_){}}
 requestAnimationFrame(frame)}
function stepDef2(dt){/* after the whistle, nobody moves */ if(P)P.all.forEach(p=>{p.vx*=.7;p.vy*=.7})}
/* tap while the field-goal meter runs */
addEventListener('pointerup',e=>{if(G&&G.phase==='kmeter'&&G.ko&&!G.ko.done&&(performance.now()-ptr.t0)<400)koTap();if(G&&G.phase==='meter'&&G.meter&&!G.meter.done&&(performance.now()-ptr.t0)<400)fgTap()});

/* owner Nov 28: one-time Varsity Bowl resets by account (profile name from the app's init message), done once per device, marked in localStorage 'vs-vb-fix'.
   ovr: every team's trained points, drill points, saved rating builds and rating facilities (Weight Room, Track, Film Room) go back to zero, so every player is at his base OVR again. */
const VB_FIX=[{id:'ab-ovr-1',who:/^\s*ari\s+borkar\s*$/i,ovr:1},{id:'ab-full-1',who:/^\s*ari\s+borkar\s*$/i,full:1}];
/* owner Nov 28: full reset (Settings > RESET VARSITY BOWL, and VB_FIX full): erases every saved Varsity Bowl thing on this device
   (career, coach points, training, facilities, seasons, lineups, builds, drills, win record) and reloads. Keeps Settings and the VB_FIX marks. */
function vbReset(){try{const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^vs-vb/.test(k)&&k!=='vs-vb-fix'&&k!=='vs-vb-settings'&&k!=='vs-vb-sync'&&k!=='vs-vb-bak')ks.push(k)}ks.forEach(k=>localStorage.removeItem(k));localStorage.setItem('vs-vb-wipe',String(Date.now()))}catch(_){}location.reload()}
function vbFix(who){if(!who)return;let done={};try{done=JSON.parse(localStorage.getItem('vs-vb-fix')||'{}')||{}}catch(_){}let ch=0;
 for(const f of VB_FIX){if(done[f.id]||!f.who.test(who))continue;done[f.id]=1;ch=1;
  if(f.full){try{localStorage.setItem('vs-vb-fix',JSON.stringify(done))}catch(_){}vbReset();return}
  if(f.ovr){for(const k in CAR0){CAR0[k].bo={};CAR0[k].db={};if(CAR0[k].fac){CAR0[k].fac.wt=0;CAR0[k].fac.tr=0;CAR0[k].fac.fl=0}}carSave();CFG.build={};saveJ(BKEY,CFG.build);try{localStorage.setItem('vs-vb-wipe',String(Date.now()))}catch(_){}}}
 if(ch){try{localStorage.setItem('vs-vb-fix',JSON.stringify(done))}catch(_){}applyTeam()}}
/* ---------- messages from the app ---------- */
addEventListener('message',e=>{const d=e.data;if(!d||!d.vb)return;
 if(d.vb==='init'){ADMIN=!!d.admin;try{vbFix(d.who)}catch(_){}if(d.team)CFG.cardTeam=d.team;if(d.school)CFG.cardSchool=d.school;if(Array.isArray(d.pool)&&d.pool.length){CFG.pool=d.pool.filter(x=>x&&x.slot&&x.n).map(x=>({slot:x.slot,n:x.n,o:+x.o||55,g:+x.g||0,s:x.s||{},sc:x.sc||'',key:x.key,cid:x.cid,sp:x.sp,r:x.r}));CFG.real=true;
   if(!CFG.chosen)CFG.mode='cards'}
  if(!VBD&&d.opps&&d.opps.length)CFG.opps=d.opps;
  applyTeam();if(NETV.id&&!NETV.on)v1Me()}});
addEventListener('resize',layout);layout();
try{parent.postMessage({vb:'ready'},'*')}catch(_){}
const q=new URLSearchParams(location.search);if(q.get('demo')==='1'){}
if(q.get('room')&&/^[0-9]{4}$/.test(q.get('room'))){CFG.chosen=true;setMode('cards');SCR='v1join';NETV.code=q.get('room');vOpen('guest',q.get('room'))}
if(SCR==='home'&&q.get('nointro')!=='1')introStart();
window.__vb={introStart,drawPlayer,mkP,koStart,koRes,doPunt,puSim,pbHuddle,pbHuddleEnd,get PBH(){return PBH},pdTrick,pbMoP,PB,pdOpen,pbPlay,pbAuto,get PD(){return PD},get PBT(){return PBT},dbPlan,dbSnap,dbThrow,dbScr,get dbT(){return dbT},oppSim,startOpp,ssNew,get SSx(){return SS},NETV,vOpen,vMsg,startReturn,retEnd,throwAt,get camX(){return camX},xpKick,xpTwo,ssNew,ssPlay,get SS(){return SS},get SCR(){return SCR},update,oppApply,fgSettle,get G(){return G},get P(){return P},CFG,PLAYS,resetGame,choosePlay,snap,throwTo,juke,dive,stiffArm,cutback,deadLeg,pitch,flick,advance,tackles,ptr,get fx(){return fx},setCam(x){camX=x;camT=x}};
requestAnimationFrame(frame);
