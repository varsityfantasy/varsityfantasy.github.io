/* ---------- player cards (owner Nov 25): the lineup shown as trading cards. Frame colour = rarity, which follows OVR like the app's cards ---------- */
const RARC={c:'#9fb0cc',u:'#3ddc84',r:'#4c8dff',e:'#b48cff',l:'#ffc23d',m:'#ff4f6d',x:'#7cf3ff'},RNAM={c:'COMMON',u:'UNCOMMON',r:'RARE',e:'EPIC',l:'LEGENDARY',m:'MYTHICAL',x:'IMMORTAL'};
const RSHT={u:'UNCOM.',x:'IMMORT.',c:'COMMON',r:'RARE',e:'EPIC',l:'LEGEND',m:'MYTHIC'};
const rOf=o=>o>=99?'x':o>=94?'m':o>=87?'l':o>=80?'e':o>=73?'r':o>=65?'u':'c';
const HELM={sh:['...######....','.#########...','###########..','############.','############.','#######......','#######......','#######......','.######......'],
 st:['....##.......','....##.......','....##.......'],fm:['.............','.............','.............','.............','.............','.......#.#.#.','.......#####.','.......#.#.#.','.......####..'],
 ear:['.............','.............','.............','.............','...##........'],
 jer:['.............','...######....','.##########..','############.','############.']};
const posCol=p=>p==='K'?'#5fb4ff':['DL','LB','DB'].includes(p)?'#ff6b5e':'#f2c230';
function pcard(x,y,w,h,e,o){o=o||{};const t=performance.now()/1000,walk=!e,ov=walk?WALK:ovrOf(e),rr=walk?'c':rOf(ov),rc=walk?'#4a5568':RARC[rr];
 const sc=walk?'':e.sc||(CFG.mode==='school'?CFG.school:''),tc=sc&&VBD&&VBD.schools[sc]?VBD.schools[sc].c:[CFG.team.c1||'#1d4ed8',CFG.team.c2||'#fff'],c1=walk?'#3a4252':tc[0],c2=walk?'#59627a':(tc[1]||'#fff');
 const lift=o.sel?-3:0;y+=lift;
 rect(x+2,y+h+1-lift,w-2,2,'rgba(0,0,0,.45)');
 rect(x-1,y-1,w+2,h+2,'#000');rect(x,y,w,h,rc);rect(x,y,w,2,sh(rc,.5));rect(x,y+h-2,w,2,sh(rc,-.4));
 const ix=x+3,iy=y+3,iw=w-6,ih=h-6;for(let k=0;k<4;k++)rect(ix,iy+k*ih/4,iw,Math.ceil(ih/4),sh(rc,-.42-k*.1));
 /* backdrop: team-colour stripes, rays for Legend and up */
 for(let k=0;k<iw;k+=6)rect(ix+k,iy,3,ih-20,'rgba(255,255,255,.05)');rect(ix,iy+ih-34,iw,14,'rgba(0,0,0,.25)');
 if('lmx'.includes(rr)&&!walk){const cx=ix+iw/2,cy=iy+34;for(let a=0;a<8;a++){const an=a/8*Math.PI*2+t*.4;for(let d=6;d<30;d+=2)rect(cx+Math.cos(an)*d,cy+Math.sin(an)*d*.8,1,1,sh(rc,.3))}}
 /* OVR top left, position top right */
 txt(String(ov),ix+1,iy+2,walk?'#8a93a6':'#fff',2,'l');
 if(!walk)abBadge(ix+1,iy+18,abT(e));
 const pp=walk?(o.pos||'--'):e.slot,pc=walk?'#59627a':posCol(pp),pw=tw(pp,1)+6,px2=ix+iw-pw-1;rect(px2-1,iy+2,pw+2,12,'#000');rect(px2,iy+3,pw,10,pc);rect(px2,iy+3,pw,1,sh(pc,.5));rect(px2,iy+12,pw,1,sh(pc,-.4));txt(pp,px2+3,iy+5,'#000',1,'l',true);
 /* portrait: the school logo, big, on a light badge (helmet when there is no logo) */
 const top=iy+19,bot=iy+ih-21,L=Math.min(iw-8,bot-top-4),lx=Math.round(ix+iw/2-L/2),ly=Math.round(top+(bot-top-L)/2);
 if(sc&&lgKey(sc)){rect(lx-3,ly-2,L+6,L+4,'#000');rect(lx-2,ly-3,L+4,L+6,'#000');rect(lx-2,ly-1,L+4,L+2,'#f4f1e6');rect(lx-1,ly-2,L+2,L+4,'#f4f1e6');rect(lx-1,ly+L,L+2,2,'#d9d3c0');lgo(sc,lx,ly,L)}
 else{const hs=Math.max(1,Math.floor(iw/16)),hx=Math.round(ix+iw/2-6.5*hs),hy=Math.round(top+2);
  const hc1=lum(c1)<35?sh(c1,.18):c1;[[-1,0],[1,0],[0,-1],[0,1]].forEach(([a,b2])=>{pxi(HELM.jer,hx+a,hy+8*hs+b2,hs,'#000');pxi(HELM.sh,hx+a,hy+b2,hs,'#000')});pxi(HELM.jer,hx,hy+8*hs,hs,sh(hc1,-.2));pxi(HELM.sh,hx,hy,hs,hc1);pxi(HELM.st,hx,hy,hs,c2);pxi(HELM.fm,hx,hy,hs,walk?'#6b7280':'#cfd6e0');pxi(HELM.ear,hx,hy,hs,'rgba(0,0,0,.5)');rect(hx+hs*2,hy+hs,hs*3,hs,'rgba(255,255,255,.35)');
  if(walk)txt('?',hx+4*hs,hy+3*hs,'#9aa3b5',1,'c',true)}
 /* name plate + rarity */
 const nm=walk?'WALK-ON':String(e.n).trim().split(/\s+/).slice(-1)[0].toUpperCase(),mx=Math.floor((iw-2)/6);
 rect(ix,iy+ih-20,iw,11,'#000');rect(ix,iy+ih-20,iw,1,rc);txt(nm.length>mx?nm.slice(0,mx-1)+'.':nm,ix+iw/2,iy+ih-18,'#fff',1,'c',true);
 rect(ix,iy+ih-9,iw,9,sh(rc,-.55));txt(walk?'OPEN SPOT':tw(RNAM[rr],1)>iw-1?RSHT[rr]:RNAM[rr],ix+iw/2,iy+ih-8,walk?'#8a93a6':rc,1,'c',true);
 /* shine sweep on Epic and up */
 if('elmx'.includes(rr)&&!walk){const per=w+h+40,off=((t*55+(o.i||0)*23)%per)-h;for(let k=0;k<h;k++){const xx=x+off+k*.6;if(xx>=x&&xx<x+w-3)rect(xx,y+h-1-k,3,1,'rgba(255,255,255,.22)')}}
 if(o.sel){rect(x-2,y-2,w+4,1,'#fff');rect(x-2,y+h+1,w+4,1,'#fff');rect(x-2,y-2,1,h+4,'#fff');rect(x+w+1,y-2,1,h+4,'#fff')}}
function lineupRows(){/* the title screen pages through ALL active players, 9 a page (owner Dec 7: a 10+ man lineup only showed 9); open spots pad the last page */const L=fullPool(),A=curLineup().map(k=>L.find(r=>r.key===k)).filter(Boolean).sort((x,y)=>SORD.indexOf(x.slot)-SORD.indexOf(y.slot)||y.o-x.o);while(!A.length||A.length%9)A.push(null);return A}
let TPG=0;/* title lineup page */
function drawTitle(){
 bgHero();rect(0,92,W,H-92,'rgba(0,0,0,.3)');
 const sch=CFG.mode==='school';teamBanner(sch?'MY SCHOOL / REAL ROSTER':CFG.real?'MY TEAM / YOUR CARDS':'MY TEAM / SAMPLE CARDS');
 const A=lineupRows(),n=curLineup().length;
 /* starting lineup: nine cards */
 rect(0,94,W,16,'rgba(0,0,0,.6)');rect(0,110,W,1,'#f2c230');txt('STARTING LINEUP',8,99,'#f2c230',1,'l');txt(n+'/'+luCap()+' ACTIVE',112,99,'#9fb7a0',1,'l',true);
 {const pu=Math.round((Math.sin(performance.now()/300)+1)*1.5);rect(W-121-pu,93-pu,116+2*pu,18+2*pu,'rgba(125,255,125,.25)')}btn(W-238,94,112,16,'FACILITIES '+car().cp+' CP',()=>{SCR='fac'},{c:'#ffd23f'});btn(W-298,94,56,16,'PLAYBOOK',()=>{PBV.back='title';SCR='pbook'},{c:'#5ff2ff'});btn(W-120,94,114,16,'EDIT LINEUP  >',()=>luOpen('title'),{c:'#7dff7d'});
 const np=A.length/9,cw=np>1?45:49,gp=3,x0=Math.round((W-(9*cw+8*gp))/2);TPG=clamp(TPG,0,np-1);
 if(np>1){/* more than 9 active: arrows, page dots and a count so every player is reachable */
  const pv=TPG>0,nx=TPG<np-1;btn(2,124,20,62,'<',()=>{if(TPG>0)TPG--},{c:pv?'#f2c230':'#2a3346',tc:pv?'#14110a':'#5a6478'});btn(W-22,124,20,62,'>',()=>{if(TPG<np-1)TPG++},{c:nx?'#f2c230':'#2a3346',tc:nx?'#14110a':'#5a6478'});
  for(let p=0;p<np;p++)rect(W/2-np*5+p*10+2,199,6,3,p===TPG?'#f2c230':'#4a5568');
  const nb=TPG*9,na=A.filter(Boolean).length-nb-9;if(nb)txt('+'+nb,12,174,'#14110a',1,'c',true);if(na>0)txt('+'+na,W-12,174,'#14110a',1,'c',true)}
 A.slice(TPG*9,TPG*9+9).filter((e,i)=>e||np<2).forEach((e,i)=>{const x=x0+i*(cw+gp);btns.push({x,y:113,w:cw,h:84,fn:()=>luOpen('title',e?e.key:null)});pcard(x,113,cw,84,e,{i});const ij=e&&injOf(e.key);if(ij){rect(x,144,cw,22,'rgba(150,10,20,.94)');rect(x,144,cw,1,'#ff6b6b');txt('INJURED',x+cw/2,147,'#fff',1,'c',true);txt('OUT '+ij,x+cw/2,156,'#ffc0c0',1,'c',true)}});
 /* season bar */
 const by=204;panel(8,by,W-16,40,'rgba(8,13,24,.94)');rect(8,by,4,40,'#f2c230');
 const live=SS&&SS.sl&&!SS.done&&SS.res.some(x=>!x.bye),fresh=!live;
 pxi(PX.cup,20,by+10,2,'#f2c230');
 txt(fresh?'SEASON':(SS.wd?SS.wd.yr+' SEASON - ':'SEASON - ')+LVL[SS.lvl].n,44,by+8,'#fff',1,'l');
 txt(fresh?(SS&&SS.done?(SS.champ?'CHAMPIONS! '+SS.wd.yr:'SEASON OVER'):'NEW SEASON'):ssLab(ssIdx())+' NEXT - RECORD '+ssWins()+'-'+ssLoss(),44,by+22,fresh?'#9fb7a0':'#7dff7d',1,'l',true);
 if(fresh){txt('DIFFICULTY',190,by+5,'#9fb7a0',1,'c',true);LVL.forEach((q,i)=>{const x=148+i*44,on=CFG.lvl===i,cc=['#7dff7d','#f2c230','#ff8b5a'][i];btn(x,by+15,42,18,q.n.slice(0,7),()=>setLvl(i),{c:on?cc:'#2a3346',tc:on?'#14110a':'#8a93a6'})})}
 btn(W-150,by+8,134,24,SS&&SS.done&&SS.wd&&SS.wd.nx?'OFFSEASON':live?'CONTINUE':'PLAY SEASON',()=>{if(SS&&SS.done&&SS.wd&&SS.wd.nx){SCR='offs';return}const nw=!SS||!SS.sl||SS.done||!SS.res.some(x=>!x.bye);if(nw){ssNew();SS.lvl=CFG.lvl;SS.lk=true;ssSave()}SCR='season'},{c:'#f2c230',sc:1})}

/* ---------- team screen (School / My Team) and the school picker ---------- */
const TS={sel:0,pk:0,ly:null,back:null,pf:false};
/* team OVR (owner Nov 25, second ask) = average of the 18 best players you own / on the roster (not just the active 9) */
const top18=L=>{const a=L.map(r=>r.o).sort((x,y)=>y-x).slice(0,18);return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):WALK};
const teamOvr=()=>top18(fullPool());
function setMode(m){if(STANDALONE)m='school';CFG.mode=m;CFG.chosen=true;applyTeam()}
/* the numbers the screen shows and edits: your own draft (it may have points left over) or the natural spread */
function rawAt(e){const c=e.key&&CFG.build[e.key];if(buildOk(e,c))return c;return natAt(e.slot,e.o,e.g,e.s)}
function trainAdj(e,k,d){const ks=AT[grp(e.slot)],tot=atTot(e),b=Object.assign({},rawAt(e)),left=tot-ks.reduce((a,x)=>a+b[x],0);
 if(d<=0)return;d=Math.min(d,left,AMAX-b[k]);if(!d)return;b[k]+=d;CFG.build[e.key]=b;saveJ(BKEY,CFG.build);applyTeam()}
/* menu look: night stadium, crowd, light towers, striped turf, vignette */
let _mb=null;
function menuBg(sky){
 if(!_mb||_mb.sky!==sky){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const F=(col,a,b,w,h)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
  F('#06090f',0,0,W,H);
  for(let y=0;y<sky;y+=2){const t=y/sky,r=Math.round(8+t*14),gg=Math.round(12+t*30),bb=Math.round(26+t*52);F('rgb('+r+','+gg+','+bb+')',0,y,W,2)}
  if(sky>40){for(let i=0;i<46;i++)F('rgba(255,255,255,'+(.25+R()*.5)+')',Math.floor(R()*W),Math.floor(R()*(sky-30)),1,1);
   /* crowd */
   const cy=sky-22;F('#0a0d14',0,cy,W,22);
   for(let yy=0;yy<4;yy++)for(let xx=0;xx<W;xx+=3){if(R()<.7){const k=R(),col=k<.2?'#c8102e':k<.4?'#f2c230':k<.6?'#9fd8ff':k<.8?'#e8e8e8':'#3b5ccc';F(col,xx+(yy%2),cy+3+yy*5,2,2);F('#1a1f2b',xx+(yy%2),cy+5+yy*5,2,2)}}
   F('#f2c230',0,sky-2,W,2);F('#000',0,sky,W,1);
   /* light towers */
   [[34,0],[W-34,0]].forEach(([lx])=>{F('#1c2230',lx-1,cy-24,3,24);F('#2b3345',lx-14,cy-38,28,14);for(let r=0;r<2;r++)for(let q=0;q<4;q++)F('#fff7c8',lx-12+q*7,cy-36+r*6,5,4);
    for(let k=0;k<6;k++){x.fillStyle='rgba(255,247,200,'+(.07-.01*k)+')';x.beginPath();x.moveTo(lx-14,cy-24);x.lineTo(lx+14,cy-24);x.lineTo(lx+40+k*8,sky+90);x.lineTo(lx-40-k*8,sky+90);x.fill()}})}
  else{F('#0b0f18',0,0,W,sky);F('#f2c230',0,sky,W,1)}
  /* turf */
  const top=sky+(sky>40?2:1);
  for(let i=0;i*30<W+30;i++)F(i%2?'#1b4a22':'#1f5428',i*30,top,30,H-top);
  for(let xx=0;xx<W;xx+=30)F('rgba(255,255,255,.13)',xx,top,1,H-top);
  for(let yy=top+((sky>40)?20:34);yy<H;yy+=50)F('rgba(255,255,255,.08)',0,yy,W,1);
  /* vignette */
  const gr=x.createRadialGradient(W/2,H*.55,H*.35,W/2,H*.55,W*.62);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=gr;x.fillRect(0,top,W,H-top);
  _mb={sky,c}}
 g.drawImage(_mb.c,0,0);camX=0}
/* school logos (small copies in vb-data.js); draws nothing if the team has none */
const LGI={};let LGK=null;
function lgKey(n){if(!(VBD&&VBD.logos))return null;if(!LGK){LGK={};for(const k in VBD.logos)LGK[k.toLowerCase()]=k}const q=String(n||'').toLowerCase();if(LGK[q])return LGK[q];if(q.length>3)for(const k in LGK)if(k.startsWith(q+' ')||q.startsWith(k+' '))return LGK[k];return null}
function lgo(n,x,y,sz,bd){n=lgKey(n);const u=n&&VBD.logos[n];if(!u)return false;let im=LGI[n];if(!im){im=LGI[n]=new Image();im.src=u}if(!im.complete||!im.naturalWidth)return true;
 if(bd){rect(x-1,y-1,sz+2,sz+2,'rgba(0,0,0,.55)')}const sm=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;g.drawImage(im,Math.round(x),Math.round(y),sz,sz);g.imageSmoothingEnabled=sm;return true}
function bgHero(){menuBg(92);const t=performance.now()/1000;
 for(let i=0;i<10;i++){const x=(i*47+13)%W,y=(i*29)%60;const a=.3+.5*Math.abs(Math.sin(t*1.3+i*1.7));rect(x,y,1,1,'rgba(255,255,255,'+a+')');if(a>.75){rect(x-1,y,3,1,'rgba(255,255,255,.35)');rect(x,y-1,1,3,'rgba(255,255,255,.35)')}}
 for(let xx=0;xx<W;xx+=3){const w=Math.sin(xx*.045-t*2.6);if(w>.82)rect(xx,70-Math.round((w-.82)*16),2,2,'rgba(255,255,255,.75)')}
 const p=.05+.03*Math.sin(t*2);[34,W-34].forEach(lx=>rect(lx-12,54,24,36,'rgba(255,247,200,'+p+')'));
 rect(0,H-44,W,1,'rgba(255,255,255,.1)')}
function logo(y,sc){[['VARSITY','#f2c230',0],['BOWL','#fff',1]].forEach(([w,c,i])=>{const yy=y+i*Math.round(sc*7.5);txt(w,W/2,yy+sc,i?'#8a93a6':'#a8741a',sc,'c',true);txt(w,W/2,yy,c,sc,'c')})}
function bgPlain(){menuBg(22);rect(0,22,W,1,'#000')}
function drawTeam(){
 bgHero();rect(0,0,W,H,'rgba(4,8,14,.55)');rect(0,0,W,23,'rgba(0,0,0,.6)');rect(0,22,W,1,'#f2c230');const cards=CFG.mode==='cards',cap=luCap(),L=fullPool(),act=curLineup(),on=new Set(act);
 btn(4,4,36,14,'BACK',()=>{SCR=TS.back||'title';TS.back=null;TS.sw=null},{c:'#4a5a4c',tc:'#cfe8cf'});
 txt('EDIT ROSTER',48,7,'#f2c230',1);
 if(!cards)btn(130,4,150,14,CFG.school.slice(0,22),()=>{TS.sw=null;SCR='pick'},{c:'#9fd8ff'});
 else txt(CFG.real?'YOUR CARDS':'SAMPLE: ZED HORNBY\'S CARDS',130,8,'#9fb7a0',1);
 txt('ACTIVE '+act.length+'/'+cap,W-8,8,act.length<cap?'#ffd23f':'#7dff7d',1,'r');
 /* everyone: active first, then the bench */
 const so=(x,y)=>SORD.indexOf(x.slot)-SORD.indexOf(y.slot)||y.o-x.o,A=L.filter(r=>on.has(r.key)).sort(so),B=L.filter(r=>!on.has(r.key)).sort(so);
 const rows=[{hd:'ACTIVE'},...A,{hd:'BENCH · TAP A PLAYER, THEN SUB IN'},...B],RH=10.5,top=29,vh=186,max=Math.max(0,rows.length*RH-vh);TS.ts=clamp(TS.ts||0,0,max);
 if(!TS.cur||!L.some(r=>r.key===TS.cur))TS.cur=(A[0]||B[0]||{}).key;
 panel(4,26,236,192,'rgba(8,13,24,.94)');TS.tl={x:4,y:26,w:236,h:192};
 rows.forEach((r,i)=>{const y=top+i*RH-TS.ts;if(y<top-1||y>top+vh-RH)return;
  if(r.hd){rect(6,y-1,232,9,'rgba(242,194,48,.14)');txt(r.hd,10,y,'#f2c230',1,'l',true);return}
  const sel=r.key===TS.cur,isOn=on.has(r.key);
  btns.push({x:4,y:y-1,w:236,h:10,fn:()=>{if(TS.sw&&isOn){const k=act.slice(),ix=k.indexOf(r.key);k[ix]=TS.sw;TS.cur=TS.sw;TS.sw=null;setLineup(k)}else{TS.sw=null;TS.cur=r.key}}});
  if(sel){rect(5,y-1,234,10,'rgba(242,194,48,.3)');rect(5,y-1,1,10,'#f2c230')}else if(TS.sw&&isOn)rect(5,y-1,234,10,'rgba(159,216,255,.16)');
  rect(7,y+1,4,4,isOn?'#7dff7d':'#3a463c');
  if(car().kr===r.key&&isOn){rect(196,y-1,18,9,'#ffd23f');txt('KR',205,y,'#14110a',1,'c',true)}txt(r.slot,14,y,grp(r.slot)==='DF'?'#ff9a8a':r.slot==='K'?'#5fb4ff':'#f2c230',1);if(cards)lgo(r.sc,34,y-1,9);txt(String(r.n).slice(0,cards?15:22),cards?46:34,y,isOn?'#fff':'#b9c4ba',1);if(cards)txt(scAb(r.sc),144,y,'#8fa592',1,'l',true);{const ro=ovrOf(r);txt(String(ro),234,y,ro>=85?'#ffd23f':ro>=72?'#7dff7d':'#fff',1,'r')}});
 if(max>0){const h=Math.max(14,vh*vh/(rows.length*RH)),yy=top+(vh-h)*TS.ts/max;rect(236,top,2,vh,'#0b0f18');rect(236,yy,2,h,'#9fd8ff')}
 const e0=L.find(r=>r.key===TS.cur);panel(246,26,230,192,'rgba(8,13,24,.94)');if(!e0)return;
 const e=mkEnt(e0),isOn=on.has(e.key);
 pcard(252,32,58,96,e0,{i:0});txt(String(e.n).slice(0,26),318,30,'#fff',1);txt(scAb(e.sc||CFG.school),318,40,'#8fa592',1,'l',true);
 const ks=AT[grp(e.slot)],b=rawAt(e),tot=atTot(e),left=tot-ks.reduce((a,k)=>a+b[k],0);
 ks.forEach((k,i)=>{const y=52+i*20;txt(ALAB[k],318,y,'#cfe8cf',1,'l',true);rect(318,y+9,78,6,'#0b0f18');const w=Math.round(78*(b[k]-AMIN)/(AMAX-AMIN));rect(318,y+9,w,6,b[k]>=85?'#ffd23f':b[k]>=70?'#7dff7d':b[k]>=55?'#9fd8ff':'#ff9a8a');
  txt(String(b[k]),414,y+8,'#fff',1,'r');
  btn(442,y+5,18,13,'+',()=>trainAdj(e,k,1),{c:left>0&&b[k]<AMAX?'#7dff7d':'#4a5a4c'})});
 {const m=morOf(e.key),mc=m>=80?'#7dff7d':m>=60?'#ffd23f':'#ff6b6b';txt('MORALE '+m,252,134,mc,1,'l',true);rect(252,143,58,4,'#000');rect(252,143,Math.round(58*(m-20)/79),4,mc);const ij=injOf(e.key);if(ij)txt('OUT '+ij+' GM',252,151,'#ff6b6b',1,'l',true);
  const bo=car().bo[e.key]||0,ok=car().cp>=trCP()&&bo<trMax();btn(392,131,74,12,bo>=trMax()?'MAX TRAINED':ADMIN?'TRAIN FREE':'TRAIN 6 CP',()=>{const cc=car();if(cc.cp<trCP()||(cc.bo[e.key]||0)>=trMax())return;cc.cp-=trCP();cc.bo[e.key]=(cc.bo[e.key]||0)+1;carSave();applyTeam()},{c:ok?'#7dff7d':'#2a3346',tc:ok?'#14110a':'#6b7280'});if(bo)txt('+'+bo+' TRAINED',318,40,'#7dff7d',1,'l',true)}
 txt('PTS LEFT '+left,318,134,left>0?'#ffd23f':'#9fb7a0',1);
 txt('TRAIN, THEN + TO PLACE POINTS',254,152,'#9fb7a0',1,'l',true);
 if(isOn)btn(312,167,154,13,'TAKE OUT OF LINEUP',()=>{TS.sw=null;setLineup(act.filter(k=>k!==e.key))},{c:'#ff8b5a'});
 else if(act.length<cap)btn(312,167,154,13,'ADD TO LINEUP',()=>{TS.sw=null;setLineup(act.concat([e.key]))},{c:'#7dff7d'});
 else btn(312,167,154,13,TS.sw===e.key?'CANCEL':'SUB IN',()=>{TS.sw=TS.sw===e.key?null:e.key},{c:TS.sw===e.key?'#4a5a4c':'#7dff7d',tc:TS.sw===e.key?'#fff':'#14110a'});
 if(isOn&&['RB','TE','WR'].includes(e.slot)){const kr=car().kr===e.key;btn(386,184,80,13,kr?'KICK RETURNER':'SET AS KR',()=>{const c=car();c.kr=kr?null:e.key;carSave()},{c:kr?'#ffd23f':'#9fd8ff'})}
 if(TS.sw)txt('TAP A BLUE ACTIVE PLAYER TO SWAP OUT',254,188,'#9fd8ff',1,'l',true);
 else txt(isOn?'ACTIVE':'ON THE BENCH',254,188,isOn?'#7dff7d':'#9fb7a0',1,'l',true);
 txt('EMPTY SPOTS ARE WALK-ONS, OVR '+WALK,8,224,'#7f9a80',1,0,true);
 btn(400,232,70,14,'DONE',()=>{SCR=TS.back||'title';TS.back=null;TS.sw=null},{c:'#f2c230'})}
addEventListener('pointermove',e=>{if(G||SCR!=='team'||!ptr.down||!TS.tl)return;const p=toC(e);if(ptr.sx<TS.tl.x||ptr.sx>TS.tl.x+TS.tl.w||ptr.sy<TS.tl.y||ptr.sy>TS.tl.y+TS.tl.h)return;if(TS.ty!=null)TS.ts=(TS.ts||0)-(p.y-TS.ty);TS.ty=p.y});
addEventListener('pointerup',()=>{TS.ty=null});addEventListener('pointercancel',()=>{TS.ty=null});
addEventListener('wheel',e=>{if(!G&&SCR==='team'){TS.ts=(TS.ts||0)+e.deltaY*.5;e.preventDefault()}},{passive:false});

/* ---------- lineup screen (owner Nov 26): looks like a real depth chart. OFFENSE / DEFENSE tabs; the starters stand in their formation
   on top (from CFG.ros, so walk-ons and out-of-position players show as they will play), the BENCH is a strip below that you slide
   sideways. Tap a bench player to put him in (at the spot you picked, else at his own position); tap a starter for his details. ---------- */
const LU={tab:'O',sel:null,bx:0,sw:null,msg:'',back:null,flip:null,drag:null};
const CW=44,CH=40;
const LUF={O:[['wr',0,'WR',6,30],['wr',2,'SLOT',58,30],['te',0,'TE',330,30],['wr',1,'WR',430,30],['qb',0,'QB',218,70],['rb',0,'RB',218,110],['k',0,'K',430,110]],
 D:[['dl',0,'DL',143,30],['dl',1,'DL',193,30],['dl',2,'DL',243,30],['dl',3,'DL',293,30],['db',0,'CB',6,70],['lb',0,'LB',168,70],['lb',1,'LB',218,70],['lb',2,'LB',268,70],['db',1,'CB',430,70],['db',2,'S',168,110],['db',3,'S',268,110]]};
const luEnt=(f,i)=>{const R=CFG.ros,v=R&&R[f],e=Array.isArray(v)?v[i]:v;if(e&&!e.walk&&String(e.key||'').startsWith('f:'))e.walk=1;return e};
const luSlot=f=>({qb:'QB',rb:'RB',wr:'WR',te:'TE',k:'K',dl:'DL',lb:'LB',db:'DB'})[f];
/* a small player chip: rarity frame, OVR, position, school logo, last name */
function chip(x,y,e,o){o=o||{};const walk=!e||e.walk,ov=walk?(e&&e.o)||WALK:ovrOf(e),rr=walk?'c':rOf(ov),rc=walk?'#4a5568':RARC[rr],lift=o.sel?-2:0;y+=lift;
 if(o.back&&!walk){LU.bf={x,y,e,rc,ov};return}
 const sc=walk?'':e.sc||(CFG.mode==='school'?CFG.school:''),tc=sc&&VBD&&VBD.schools[sc]?VBD.schools[sc].c[0]:(CFG.team.c1||'#1d4ed8');
 rect(x+2,y+CH+1-lift,CW-2,2,'rgba(0,0,0,.45)');rect(x-1,y-1,CW+2,CH+2,'#000');rect(x,y,CW,CH,rc);rect(x,y,CW,1,sh(rc,.5));
 rect(x+2,y+2,CW-4,CH-4,walk?'#20262f':sh(lum(tc)<30?sh(tc,.25):tc,-.55));rect(x+2,y+2,CW-4,1,'rgba(255,255,255,.12)');
 txt(String(ov),x+4,y+4,walk?'#8a93a6':ovC(ov),1,'l');
 if(!walk)abBadge(x+3,y+13,abT(e));
 const pp=o.pos||(e&&e.slot)||'',pc=walk?'#59627a':posCol(['CB','S'].includes(pp)?'DB':pp==='SLOT'?'WR':pp),pw=tw3(pp)+4;rect(x+CW-pw-3,y+4,pw,7,pc);txt3(pp,x+CW-pw-1,y+5,'#000');
 if(!walk&&sc&&lgKey(sc))lgo(sc,x+CW/2-7,y+13,14);else{rect(x+CW/2-6,y+14,12,10,walk?'#2c3440':'#2a3346');txt(walk?'?':'',x+CW/2,y+15,'#8a93a6',1,'c',true)}
 const nm=walk?'WALK-ON':lastNm(e.n),mx=Math.floor((CW-4)/4);rect(x+2,y+CH-11,CW-4,9,'#000');txt3(nm.length>mx?nm.slice(0,mx):nm,x+CW/2-Math.floor(tw3(nm.length>mx?nm.slice(0,mx):nm)/2),y+CH-9,walk?'#8a93a6':'#fff');
 if(e&&e.oop&&!walk){rect(x+2,y+CH-18,CW-4,7,'rgba(255,139,90,.9)');txt3('OUT OF POS',x+CW/2-19,y+CH-17,'#000')}
 if(o.inj){rect(x+2,y+14,CW-4,10,'rgba(150,10,20,.94)');txt3('INJURED',x+CW/2-13,y+17,'#fff')}
 if(o.sel){rect(x-3,y-3,CW+6,1,'#fff');rect(x-3,y+CH+2,CW+6,1,'#fff');rect(x-3,y-3,1,CH+6,'#fff');rect(x+CW+2,y-3,1,CH+6,'#fff')}
 if(o.hint){const a=.35+.35*Math.sin(performance.now()/180);rect(x-2,y-2,CW+4,CH+4,'rgba(159,216,255,'+a.toFixed(2)+')');rect(x,y,CW,CH,'rgba(0,0,0,0)')}}
/* owner Nov 26: drag and swap. Drag a bench player onto a starter to swap him in (the starter goes to the bench), or drag a starter onto
   a bench player to swap them. Dragging a bench player up off the bench starts it; sideways still slides the bench. Dropping on an empty spot
   fills it from the bench. A tap still flips the card. */
function luMove(e){if(G||SCR!=='lineup'||!ptr.down||!ptr.hitb||!ptr.hitb.dk||ptr.hitb.kd==='abi')return;const p=toC(e),dx=p.x-ptr.sx,dy=p.y-ptr.sy;
 if(!LU.drag){if(Math.hypot(dx,dy)<12)return;if(ptr.hitb.kd==='bench'&&!(dy<-8&&Math.abs(dy)>Math.abs(dx)))return;LU.drag={k:ptr.hitb.dk,kd:ptr.hitb.kd};LU.flip=null;LU.sel=null}
 LU.drag.x=p.x;LU.drag.y=p.y}
function luDrop(d,t){const act=curLineup(),cap=luCap(),L=fullPool(),nm=k=>{const r=L.find(x=>x.key===k);return r?lastNm(r.n):'PLAYER'};
 if(d.kd==='bench'){
  if(t.kd==='spot'){const q=t.sq;
   if(q.e&&!q.e.walk&&q.e.key){if(act.includes(d.k))return luSay('ALREADY IN THE LINEUP');const k=act.slice(),ix=k.indexOf(q.e.key);k[ix]=d.k;setLineup(k);luSay(nm(d.k)+' IN, '+nm(q.e.key)+' TO THE BENCH');return}
   if(act.length<cap){setLineup(act.concat([d.k]));luSay(nm(d.k)+' IN AT '+q.lab);return}
   return luSay('LINEUP IS FULL. DRAG A STARTER OFF FIRST')}
  return luSay('DRAG ONTO A STARTER OR AN EMPTY SPOT')}
 /* a starter dragged onto a bench player */
 if(t.kd==='bench'){const k=act.slice(),ix=k.indexOf(d.k);if(ix<0)return;k[ix]=t.dk;setLineup(k);luSay(nm(t.dk)+' IN, '+nm(d.k)+' TO THE BENCH');return}
 if(t.kd==='spot'&&(!t.sq.e||t.sq.e.walk))return luSay('TO FILL AN EMPTY SPOT, DRAG A BENCH PLAYER THERE');
 return luSay('TO SWAP TWO STARTERS, DRAG ONE ONTO A BENCH PLAYER')}
function lineUp(e){const p=toC(e),hb=ptr.hitb,l=Math.hypot(p.x-ptr.sx,p.y-ptr.sy);ptr.down=false;ptr.hitb=null;
 if(LU.drag){const d=LU.drag;LU.drag=null;const t=hitBtn(p);if(t&&t.kd&&t.dk!==d.k)luDrop(d,t);return}
 /* the button list is rebuilt every frame, so compare the button's place and kind, not the object (a press held over a few frames never matched before) */
 const t=hitBtn(p);if(hb&&t&&l<14&&t.x===hb.x&&t.y===hb.y&&t.w===hb.w&&t.h===hb.h&&t.kd===hb.kd&&t.dk===hb.dk)t.fn()}
addEventListener('pointermove',luMove);
/* owner Nov 26: stats comparison. Your player against another at his position, attribute by attribute (the same numbers that make up his OVR) */
function drawLcmp(){
 bgPlain();const L=fullPool(),A=L.find(r=>r.key===LU.cmpA);
 if(!A){SCR='lineup';return}
 const list=L.filter(r=>r.slot===A.slot&&r.key!==A.key).sort((x,y)=>y.o-x.o);
 LU.cmpI=clamp(LU.cmpI||0,0,Math.max(0,list.length-1));const B=list[LU.cmpI]||null;
 btn(4,4,36,14,'BACK',()=>{SCR='lineup'},{c:'#4a5a4c',tc:'#cfe8cf'});
 txt('COMPARE  ·  '+A.slot,W/2,8,'#f2c230',1,'c');
 const sk=SPEC[A.slot],ra=Object.assign({},rawAt(mkEnt(A))),ks=AT[grp(A.slot)].concat(sk?[sk[0]]:[]),rb=B?Object.assign({},rawAt(mkEnt(B))):null,half=W/4;if(sk){ra[sk[0]]=specVal(sk[0],ra,A.o);if(rb)rb[sk[0]]=specVal(sk[0],rb,B.o)}
 txt(lastNm(A.n),half,22,'#fff',1,'c',true);txt(String(A.o),half,31,ovC(A.o),2,'c');
 if(B){txt(lastNm(B.n),W-half,22,'#fff',1,'c',true);txt(String(B.o),W-half,31,ovC(B.o),2,'c')}
 else txt('NO OTHER '+A.slot+' ON YOUR ROSTER',W/2,40,'#9fb7a0',1,'c',true);
 const cx=W/2,maxW=W/2-100,y0=54,RH=Math.min(24,Math.floor(160/Math.max(1,ks.length))),lx=cx-40,rx=cx+40;
 ks.forEach((k,i)=>{const y=y0+i*RH,va=ra[k],vb=rb?rb[k]:null,fa=clamp((va-AMIN)/(AMAX-AMIN),0,1),fb=vb==null?0:clamp((vb-AMIN)/(AMAX-AMIN),0,1),aw=vb==null||va>=vb,bw=vb!=null&&vb>=va;
  txt(ALAB[k],cx,y,'#cfe8cf',1,'c',true);
  rect(lx-maxW,y+10,maxW,6,'#0b0f18');rect(lx-Math.round(maxW*fa),y+10,Math.round(maxW*fa),6,aw?'#ffd23f':'#6b7a6d');txt(String(Math.round(va)),lx-maxW-4,y+10,aw?'#ffd23f':'#9fb7a0',1,'r',true);
  if(vb!=null){rect(rx,y+10,maxW,6,'#0b0f18');rect(rx,y+10,Math.round(maxW*fb),6,bw?'#9fd8ff':'#6b7a6d');txt(String(Math.round(vb)),rx+maxW+4,y+10,bw?'#9fd8ff':'#9fb7a0',1,'l',true)}});
 if(list.length>1){btn(8,222,72,16,'< PREV',()=>{LU.cmpI=(LU.cmpI-1+list.length)%list.length},{c:'#2a3346',tc:'#fff'});btn(W-80,222,72,16,'NEXT >',()=>{LU.cmpI=(LU.cmpI+1)%list.length},{c:'#2a3346',tc:'#fff'})}
 txt(B?'VS '+lastNm(B.n)+' '+B.slot+' '+B.o+'   '+(LU.cmpI+1)+'/'+list.length:'',W/2,229,'#9fb7a0',1,'c',true)}
function luSay(t){LU.msg=t;LU.mt=performance.now()}
function luPut(b,spot){/* put bench player b in at spot ([f,i,label]) */
 const act=curLineup(),cap=luCap(),e=luEnt(spot[0],spot[1]);
 /* owner Nov 28: injured players can't go in; a full lineup swaps out an injured starter (same position first) instead of asking for a healthy one */
 if(injOf(b.key)){luSay(lastNm(b.n)+' IS INJURED (OUT '+injOf(b.key)+')');return}
 if(act.length>=cap){const hurt=act.filter(k=>injOf(k)),L0=fullPool(),slotOf=k=>(L0.find(r=>r.key===k)||{}).slot,h=hurt.find(k=>slotOf(k)===b.slot)||hurt.find(k=>sideOf(slotOf(k)||'')===sideOf(b.slot))||hurt[0];
  if(h){const k=act.slice(),hr=L0.find(r=>r.key===h);k[k.indexOf(h)]=b.key;setLineup(k);luSay(lastNm(b.n)+' IN FOR INJURED '+(hr?lastNm(hr.n):'PLAYER'));LU.sel=null;LU.sw=null;return}}
 if(e&&!e.walk&&e.key&&act.includes(e.key)){const k=act.slice();k[k.indexOf(e.key)]=b.key;setLineup(k);luSay(lastNm(b.n)+' IN, '+lastNm(e.n)+' TO THE BENCH');LU.sel=null;LU.sw=null;return}
 if(act.length<cap){setLineup(act.concat([b.key]));luSay(lastNm(b.n)+' IN AT '+spot[2]);LU.sel=null;LU.sw=null;return}
 LU.sw=b.key;luSay('LINEUP IS FULL ('+cap+'/'+cap+'). TAP A STARTER TO SEND TO THE BENCH')}
/* owner Nov 26: a flipped card shows a full player stat card, anchored on his own spot and drawn on top (its size grows only while it is flipped) */
function lineBack(){const f=LU.bf;if(!f)return;const e=f.e,p=e.slot,rc=f.rc;
 /* owner Nov 27: the back of the card shows attributes (speed, strength, catching...), not yards */
 const ks=AT[grp(p)],at=rawAt(e);
 const rows=ks.map(k=>[ALAB[k],Math.round(at[k])]);
 /* owner Nov 27: ELUSIVENESS for ball carriers; signature moves (JUKE, JUMP BALL, TRUCK) shown as 1-5 stars */
 if(['QB','RB','WR','SLOT','TE'].includes(p))rows.push(['ELUSIVE',elusOf(at,e.o)]);
 {const sp=specAt(e);if(sp)rows.push([sp[0],sp[1],1])}
 /* owner Nov 27: SUPERSTAR / X-FACTOR ability under the ratings */
 jokeAt(e).forEach(j=>rows.push([j.l,j.v,2]));
 const ab=abOf(e),al=[];if(ab){al.push(['SUPERSTAR: '+ab.ss[0],'#ffd23f'],[ab.ss[1],'#cfd6e0']);if(ab.xf)al.push(['X-FACTOR: '+ab.xf[0],'#ff9a3f'],[ab.xf[1],'#cfd6e0'],['ZONE: '+ab.xf[2],'#9fd8ff'],['OUT: '+ab.xf[3],'#9fb7a0'])}
 const BW=Math.max(100,...al.map(a=>tw(a[0],1)+12),...rows.map(r=>tw(r[0],1)+36)),BH=34+rows.length*13+(al.length?al.length*10+6:0),bx=clamp(f.x-4,2,W-BW-2),by=clamp(f.y-4,22,222-BH);
 rect(bx-1,by-1,BW+2,BH+2,'#000');rect(bx,by,BW,BH,f.rc);rect(bx+2,by+2,BW-4,BH-4,'#0b1220');
 txt(String(f.ov),bx+6,by+5,ovC(f.ov),2,'l');
 txt(String(e.n).slice(0,Math.max(11,Math.floor((BW-38)/7))),bx+32,by+5,'#fff',1,'l');
 txt(p,bx+32,by+15,'#9fd8ff',1,'l',true);
 rect(bx+4,by+26,BW-8,1,'rgba(255,255,255,.2)');
 rows.forEach(([l,v,st],i)=>{const yy=by+30+i*13;if(st===2){txt(l,bx+6,yy,'#ff7ad9',1,'l',true);txt(String(v),bx+BW-6,yy,'#ff7ad9',1,'r',true);rect(bx+6,yy+8,BW-12,2,'#000');rect(bx+6,yy+8,BW-12,2,'#ff7ad9');return}if(st){txt(l,bx+6,yy,'#ffd23f',1,'l',true);drawStars(bx+BW-6-5*9,yy-1,starsOf(v));return}const c=v>=85?'#ffd23f':v>=70?'#7dff7d':v>=55?'#9fd8ff':'#ff8b5a';txt(l,bx+6,yy,'#9fb7a0',1,'l',true);txt(String(v),bx+BW-6,yy,'#fff',1,'r',true);rect(bx+6,yy+8,BW-12,2,'#000');rect(bx+6,yy+8,Math.round((BW-12)*(v-AMIN)/(AMAX-AMIN)),2,c)});
 if(al.length){const y0=by+30+rows.length*13+2;rect(bx+4,y0-2,BW-8,1,'rgba(255,255,255,.2)');al.forEach(([t,c],i)=>txt(t,bx+6,y0+2+i*10,c,1,'l',true))}
 LU.bfRect={x:bx,y:by,w:BW,h:BH}}
/* owner Nov 27: TRAIN tab next to OFFENSE / DEFENSE. Spend coach points (CP, the same currency as My Team's TRAIN button and the facilities) to raise any one attribute of any player by 1.
   Each +1 adds 1 point to his attribute total (`car().bo[key]`, max TRAIN_MAX) and puts it straight into the attribute you picked, so his OVR rises as the total does. */
function luTabs(T){[['O','OFFENSE'],['D','DEFENSE'],['T','TRAIN']].forEach(([k,l],i)=>btn(44+i*76,3,72,16,l,()=>{LU.tab=k;LU.sel=null;LU.flip=null;LU.bx=0},{c:T===k?(k==='T'?'#7dff7d':'#f2c230'):'#2a3346',tc:T===k?'#14110a':'#cfd6e0'}))}
function trainBoost(e,k){const cc=car(),bo=cc.bo[e.key]||0;if(!e.key||cc.cp<trCP()||bo>=trMax())return;const b=Object.assign({},rawAt(e));if(b[k]>=AMAX)return;
 cc.cp-=trCP();cc.bo[e.key]=bo+1;b[k]+=1;CFG.build[e.key]=b;saveJ(BKEY,CFG.build);carSave();applyTeam();luSay(lastNm(e.n)+' +1 '+ALAB[k])}
function drawTrain(){
 bgPlain();LU.bl=null;const c=car(),L=fullPool().filter(r=>r.key),so=(x,y)=>SORD.indexOf(x.slot)-SORD.indexOf(y.slot)||y.o-x.o,list=L.slice().sort(so);
 btn(4,4,36,14,'BACK',()=>{SCR=LU.back||'title';LU.back=null;LU.sw=null;LU.sel=null;LU.flip=null},{c:'#4a5a4c',tc:'#cfe8cf'});luTabs('T');
 rect(W-104,3,98,16,'#000');rect(W-103,4,96,14,'#14110a');txt(c.cp+' CP',W-55,8,'#ffd23f',1,'c');
 const RH=11,top=30,vh=186,max=Math.max(0,list.length*RH-vh);LU.ts=clamp(LU.ts||0,0,max);LU.tl={x:4,y:26,w:236,h:192};
 if(!LU.tc||!list.some(r=>r.key===LU.tc))LU.tc=(list[0]||{}).key;
 panel(4,26,236,192,'rgba(8,13,24,.94)');
 list.forEach((r,i)=>{const y=top+i*RH-LU.ts;if(y<top-2||y>top+vh-RH)return;const sel=r.key===LU.tc,bo=c.bo[r.key]||0;
  btns.push({x:4,y:y-1,w:232,h:RH,fn:()=>{LU.tc=r.key}});
  if(sel){rect(5,y-1,234,RH-1,'rgba(125,255,125,.25)');rect(5,y-1,1,RH-1,'#7dff7d')}
  txt(r.slot,10,y,grp(r.slot)==='DF'?'#ff9a8a':r.slot==='K'?'#5fb4ff':'#f2c230',1);txt(String(r.n).slice(0,22),42,y,'#fff',1);if(bo)txt('+'+bo,196,y,'#7dff7d',1,'r',true);{const ro=ovrOf(r);txt(String(ro),234,y,ovC(ro),1,'r')}});
 if(max>0){const h=Math.max(14,vh*vh/(list.length*RH)),yy=top+(vh-h)*LU.ts/max;rect(236,top,2,vh,'#0b0f18');rect(236,yy,2,h,'#9fd8ff')}
 panel(246,26,230,192,'rgba(8,13,24,.94)');
 const r0=list.find(r=>r.key===LU.tc);if(!r0){txt('NO PLAYERS TO TRAIN',361,110,'#9fb7a0',1,'c',true);return}
 const e=mkEnt(r0),bo=c.bo[e.key]||0,sk=SPEC[e.slot],b=rawAt(e),ks=AT[grp(e.slot)],maxed=bo>=trMax(),ok=c.cp>=trCP()&&!maxed;
 pcard(252,32,58,96,r0,{i:0});txt(String(e.n).slice(0,24),318,30,'#fff',1);txt(e.slot+'  OVR '+e.ov,318,40,ovC(e.ov),1,'l',true);
 txt(ADMIN?'+'+bo+' TRAINED  ADMIN: NO LIMIT':maxed?'MAX TRAINED':bo?'+'+bo+' / '+TRAIN_MAX+' TRAINED':'0 / '+TRAIN_MAX+' TRAINED',318,50,maxed?'#ffd23f':'#7dff7d',1,'l',true);
 ks.forEach((k,i)=>{const y=62+i*19,v=b[k],can=ok&&v<AMAX;txt(ALAB[k],318,y,'#cfe8cf',1,'l',true);rect(318,y+8,78,5,'#0b0f18');rect(318,y+8,Math.round(78*clamp((v-AMIN)/(AMAX-AMIN),0,1)),5,v>=85?'#ffd23f':v>=70?'#7dff7d':v>=55?'#9fd8ff':'#ff9a8a');
  txt(String(v),402,y+7,'#fff',1,'r');btn(408,y+2,62,13,v>=AMAX?'MAX':ADMIN?'+1  FREE':'+1  '+TRAIN_CP+' CP',()=>trainBoost(e,k),{c:can?'#7dff7d':'#2a3346',tc:can?'#14110a':'#6b7280'})});
 if(sk){const y=62+ks.length*19;txt(ALAB[sk[0]],318,y,'#cfe8cf',1,'l',true);const v=Math.round(specVal(sk[0],b,e.o));rect(318,y+8,78,5,'#0b0f18');rect(318,y+8,Math.round(78*clamp((v-AMIN)/(AMAX-AMIN),0,1)),5,'#9fd8ff');txt(String(v),402,y+7,'#fff',1,'r');txt('BUILT FROM HIS RATINGS',318,y+16,'#7d8aa3',1,'l',true)}
 {const used=drUsed();btn(252,182,104,16,used?'DRILL DONE':'DAILY DRILL',()=>{if(!drUsed())drOpen(e.key)},{c:used?'#2a3346':'#ffd23f',tc:used?'#6b7280':'#14110a'});txt(used?'BACK TOMORROW':ADMIN?'ADMIN: UNLIMITED DRILLS':'1 FREE PLAY A DAY: +1 TO +4',362,187,used?'#9fb7a0':'#ffd23f',1,'l',true)}
 const m=LU.msg&&performance.now()-LU.mt<4000?LU.msg:c.cp<trCP()?'NOT ENOUGH CP. WIN GAMES IN SEASON MODE TO EARN MORE':'TAP A PLAYER, THEN +1 ON THE RATING TO RAISE';
 txt(m.slice(0,56),252,206,c.cp<trCP()?'#ff9a8a':'#9fb7a0',1,'l',true)}
/* owner Nov 27: DAILY DRILL v2, one free play a day (per device, local date) from the TRAIN tab. Each position has its OWN drill:
   QB THREAD THE NEEDLE (lead a moving receiver), RB BREAK THE LINE (dodge waves of tacklers), WR CATCH TIMING (tap as the ring closes),
   TE POWER HIT (hold, release in the gold), K FIELD GOAL (power then aim, with wind), DL SWIM MOVE (swipe the prompted way fast),
   LB READ THE GAP (ignore the fake, hit the gap he commits to), DB MIRROR (drag to stay on the receiver). Score is 0-100%;
   the tier sets the free reward on the rating you picked (+1 to +4, stored in car().db, not counted against TRAIN_MAX). Best per position kept in 'vs-vb-drill'. */
const DRK='vs-vb-drill',DR_TIER=[[0,1,'BRONZE','#d08a4a'],[45,2,'SILVER','#cfd6e0'],[70,3,'GOLD','#ffd23f'],[90,4,'ELITE','#7dff7d']];
let DR=null;
const drToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const drSave=()=>{try{return JSON.parse(localStorage.getItem(DRK)||'{}')||{}}catch(_){return {}}};
const drPut=sv=>{try{localStorage.setItem(DRK,JSON.stringify(sv))}catch(_){}};
let ADMIN=false;/* v760 owner: admin accounts get unlimited daily drills */
const drUsed=()=>!ADMIN&&drSave().d===drToday();
const drTier=sc=>DR_TIER.reduce((a,t)=>sc>=t[0]?t:a,DR_TIER[0]);
const drPos=s=>s==='SLOT'?'WR':s;
const dc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(Math.round(x),Math.round(y),r,0,7);g.fill()};
const dpl=(x,y,c,lab,sc)=>{sc=sc||1;dc(x+1,y+2,7*sc,'rgba(0,0,0,.35)');dc(x,y,7*sc,'#000');dc(x,y,6*sc,c);dc(x,y-2*sc,3*sc,'#f0cfa8');if(lab)txt(lab,x,y+9*sc,'#fff',1,'c',true)};
function drField(){rect(0,0,W,H,'#1f5a28');for(let i=0;i<W+40;i+=40)rect(i-4,0,20,H,'rgba(255,255,255,.035)');for(let y=48;y<H;y+=48)rect(0,y,W,1,'rgba(255,255,255,.12)')}
function drRep(pts,msg,col){DR.res.push(Math.round(clamp(pts,0,100)));DR.msg={t:msg,c:col,l:1};DR.pause=.95;if(pts>=70)sfx.catch();else sfx.tap()}
function drEnd(pct,msg){DR.pct=Math.round(clamp(pct,0,100));DR.msg=null;DR.st='res';DR.endMsg=msg||'';drFinish()}
const DRL={
 QB:{n:'THREAD THE NEEDLE',i:['TAP WHERE THE BALL SHOULD LAND.','THE RECEIVER KEEPS RUNNING, SO LEAD HIM.'],
  init(){const k=DR.res.length;DR.s={t:0,x0:70,cy:70+Math.random()*120,vx:80+Math.random()*35+k*7,ph:Math.random()*6,amp:14+Math.random()*(22+k*3),fq:1.1+Math.random()*1.3,ball:null,frz:null}},
  pos(s,t){return{x:s.x0+s.vx*t,y:clamp(s.cy+s.amp*Math.sin(s.fq*t+s.ph),44,H-16)}},
  step(dt){const s=DR.s;if(s.frz)return;s.t+=dt;if(s.ball){s.ball.t+=dt;if(s.ball.t>=s.ball.T){const r=this.pos(s,s.t),e=Math.hypot(r.x-s.ball.ax,r.y-s.ball.ay);s.frz=r;drRep(e<7?100:100-(e-7)*3.4,e<10?'PERFECT':e<22?'COMPLETE':e<40?'OFF TARGET':'MISSED',e<22?'#7dff7d':'#ff9a8a')}}
   else if(this.pos(s,s.t).x>W-16){s.frz=this.pos(s,s.t);drRep(0,'TOO LATE','#ff6b6b')}},
  down(p){const s=DR.s;if(s.ball||s.frz||p.y<26)return;s.ball={ax:p.x,ay:p.y,T:Math.max(.35,Math.hypot(p.x-24,p.y-135)/235),t:0};sfx.throw()},
  draw(){const s=DR.s,r=s.frz||this.pos(s,s.t);dpl(24,135,'#3b6fd8','QB');dpl(Math.min(W-14,r.x+14),r.y+(s.cy>130?-12:12),'#d33b3b','');dpl(r.x,r.y,'#f2c230','WR');
   if(s.ball){const b=s.ball,u=Math.min(1,b.t/b.T);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.arc(b.ax,b.ay,5,0,7);g.stroke();dc(24+(b.ax-24)*u,135+(b.ay-135)*u-Math.sin(u*3.14)*16,3,'#c27a3a')}}},
 RB:{n:'BREAK THE LINE',i:['TAP A LANE TO CUT INTO IT. DODGE EVERY WAVE.','CUT LATE FOR CLOSE CALLS: THEY ARE WORTH 20% EXTRA.'],single:1,NW:24,
  start(){DR.s={t:0,lane:2,y:134,ws:[],nw:0,nx:.7,surv:0,cl:0,sw:-9,dead:false,pas:0}},
  lanes:[50,92,134,176,218],
  step(dt){const s=DR.s;if(s.dead){s.dt=(s.dt||0)+dt;if(s.dt>.9)drEnd(this.pct(),'TACKLED');return}
   s.t+=dt;s.y+=(this.lanes[s.lane]-s.y)*Math.min(1,dt*18);
   if(s.nw<this.NW&&s.t>=s.nx){const open=Math.floor(Math.random()*5),sp=190+6*s.nw;for(let l=0;l<5;l++)if(l!==open)s.ws.push({x:W+14,l,sp,w:s.nw,p:false});s.nw++;s.nx=s.t+Math.max(.46,.95-.03*s.nw)}
   for(const d of s.ws){d.x-=d.sp*dt;if(Math.abs(d.x-80)<13&&Math.abs(this.lanes[d.l]-s.y)<17){s.dead=true;sfx.hit();DR.shk=.3;return}
    if(!d.p&&d.x<66)d.p=true}
   const done=new Set();s.ws.forEach(d=>{if(d.p)done.add(d.w)});
   for(const w of done){if(!s.cnt)s.cnt={};if(!s.cnt[w]){s.cnt[w]=1;s.surv++;if(s.t-s.sw<.45){s.cl++;DR.fx.push({t:'CLOSE!',x:80,y:s.y-18,l:.6,c:'#ffd23f'})}}}
   s.ws=s.ws.filter(d=>d.x>-20);
   if(s.nw>=this.NW&&s.surv>=this.NW)drEnd(this.pct(),'NOBODY TOUCHED YOU')},
  pct(){const s=DR.s;return 80*s.surv/this.NW+20*Math.min(1,s.cl/12)},
  down(p){const s=DR.s;if(s.dead)return;const l=clamp(Math.floor((p.y-26)/45),0,4);if(l!==s.lane){s.lane=l;s.sw=s.t}},
  draw(){const s=DR.s;this.lanes.forEach(y=>rect(0,y+24,W,1,'rgba(255,255,255,.18)'));
   s.ws.forEach(d=>dpl(d.x,this.lanes[d.l],'#d33b3b','',1));
   dpl(80,s.y,s.dead?'#8a8a8a':'#f2c230','RB');
   txt('WAVES '+s.surv+'/'+this.NW+'   CLOSE CALLS '+s.cl,W-8,26,'#cfe8cf',1,'r',true)}},
 WR:{n:'CATCH TIMING',i:['THE BALL IS COMING. A RING SHRINKS AROUND YOUR HANDS.','TAP THE MOMENT IT CLOSES. TOO EARLY IS A DROP.'],
  init(){const k=DR.res.length;DR.s={t:0,delay:.5+Math.random()*.9,T:clamp(1.2-.07*k+rnd(-.1,.1),.55,1.3),x:230+Math.random()*150,y:80+Math.random()*110,tap:false}},
  step(dt){const s=DR.s;s.t+=dt;if(!s.tap&&s.t>s.delay+s.T+.28){s.tap=true;drRep(0,'DROPPED IT','#ff6b6b')}},
  down(){const s=DR.s;if(s.tap)return;s.tap=true;if(s.t<s.delay){drRep(0,'TOO EARLY','#ff6b6b');return}const e=Math.abs(s.t-s.delay-s.T);s.ter=e;
   drRep(e<.04?100:100-(e-.04)*420,e<.05?'PERFECT':e<.11?'GOOD HANDS':e<.2?'LATE/EARLY':'MISTIMED',e<.11?'#7dff7d':'#ff9a8a')},
  draw(){const s=DR.s;dpl(26,135,'#3b6fd8','QB');dpl(s.x,s.y,'#f2c230','WR');
   if(s.t<s.delay)txt('WATCH THE QB',W/2,34,'#9fb7a0',1,'c',true);
   else{const u=Math.min(1.2,(s.t-s.delay)/s.T);if(u<=1){dc(26+(s.x-26)*u,135+(s.y-135)*u-Math.sin(u*3.14)*34,3,'#c27a3a')}
    const r=44*(1-Math.min(1,u))+9;g.strokeStyle=u>.88&&u<1.08?'#7dff7d':'#fff';g.lineWidth=2;g.beginPath();g.arc(s.x,s.y,r,0,7);g.stroke();g.strokeStyle='rgba(255,225,74,.9)';g.lineWidth=1;g.beginPath();g.arc(s.x,s.y,9,0,7);g.stroke()}}},
 TE:{n:'POWER HIT',i:['PRESS AND HOLD TO CHARGE.','RELEASE WHEN THE METER IS IN THE GOLD.'],
  init(){const k=DR.res.length;DR.s={t:0,ch:0,hold:false,done:false,ctr:.55+Math.random()*.35,w:Math.max(.08,.22-.016*k)}},
  step(dt){const s=DR.s;if(s.done)return;s.t+=dt;if(s.hold){s.ch+=dt/1.3;if(s.ch>=1.15){s.done=true;drRep(0,'OVERCHARGED','#ff6b6b')}}else if(s.t>6){s.done=true;drRep(0,'TOO SLOW','#ff6b6b')}},
  down(){const s=DR.s;if(!s.done)s.hold=true},
  up(){const s=DR.s;if(s.done||!s.hold)return;s.done=true;s.hold=false;const e=Math.abs(s.ch-s.ctr),h=s.w/2;
   drRep(e<=h?60+40*(1-e/h):Math.max(0,45-(e-h)*180),e<=h*.5?'PERFECT HIT':e<=h?'SOLID HIT':s.ch<s.ctr?'TOO WEAK':'TOO EARLY',e<=h?'#7dff7d':'#ff9a8a')},
  draw(){const s=DR.s,bx=150,bw=180,by=206;dpl(110,110,'#f2c230','TE',1.3);const dx=s.done?150:s.hold?340-190*Math.min(1,s.ch):350;dpl(dx,110,'#d33b3b','',1.3);
   rect(bx-1,by-1,bw+2,12,'#000');rect(bx,by,bw,10,'#14110a');rect(bx+Math.round((s.ctr-s.w/2)*bw/1.15),by,Math.round(s.w*bw/1.15),10,'#ffd23f');
   rect(bx,by,Math.round(Math.min(1.15,s.ch)*bw/1.15),10,s.ch>1?'rgba(255,107,107,.8)':'rgba(125,255,125,.75)');txt('HOLD TO CHARGE, RELEASE IN THE GOLD',W/2,by+14,'#9fb7a0',1,'c',true)}},
 K:{n:'FIELD GOAL',reps:6,i:['TWO TAPS PER KICK: STOP THE POWER IN THE GREEN,','THEN STOP THE AIM. THE WIND PUSHES THE BALL.'],
  init(){const k=DR.res.length;DR.s={ph:0,p:0,pd:1,a:.5,ad:1,wind:rnd(-.3,.3),sp:1.3+.14*k,asp:1.5+.18*k,pw:Math.max(.08,.14-.008*k),aw:Math.max(.07,.14-.01*k),pq:0,aq:0,kt:0,ko:null}},
  step(dt){const s=DR.s;if(s.ph===0){s.p+=s.pd*s.sp*dt;if(s.p>=1){s.p=1;s.pd=-1}if(s.p<=0){s.p=0;s.pd=1}}
   else if(s.ph===1){s.a+=s.ad*s.asp*dt;if(s.a>=1){s.a=1;s.ad=-1}if(s.a<=0){s.a=0;s.ad=1}}
   else if(s.ph===2){s.kt+=dt;if(s.kt>=.9&&!s.ko){s.ko=1;const pts=50*s.pq+50*s.aq;drRep(pts,pts>=85?'GOOD! RIGHT DOWN THE MIDDLE':pts>=55?'GOOD, BARELY':s.pq<.5?'SHORT':'WIDE','#'+(pts>=55?'7dff7d':'ff9a8a'))}}},
  ac(s){return .5-s.wind},
  down(){const s=DR.s;if(s.ph===0){const e=Math.abs(s.p-.9);s.pq=e<s.pw/2?1:Math.max(0,1-(e-s.pw/2)*3.5);s.ph=1;sfx.tap()}else if(s.ph===1){const e=Math.abs(s.a-this.ac(s));s.aq=e<s.aw/2?1:Math.max(0,1-(e-s.aw/2)*3);s.ph=2;sfx.hit()}},
  draw(){const s=DR.s;rect(W/2-2,40,4,70,'#ffd23f');rect(W/2-44,40,4,70,'#ffd23f');rect(W/2+40,40,4,70,'#ffd23f');rect(W/2-44,100,88,3,'#ffd23f');
   const u=Math.min(1,s.kt/.9),drift=(s.a-this.ac(s))*-90,hgt=s.pq;if(s.ph===2)dc(W/2+drift*u+(s.wind*40)*u,200-(200-60)*u*(.5+.5*hgt),3,'#c27a3a');else dc(W/2,200,3,'#c27a3a');
   const bx=60,bw=360;rect(bx-1,150,bw+2,10,'#000');rect(bx,151,bw,8,'#14110a');rect(bx+Math.round((.9-s.pw/2)*bw),151,Math.round(s.pw*bw),8,'#3ddc5a');
   rect(bx+Math.round(s.p*bw)-2,147,4,16,s.ph===0?'#fff':'#9fb7a0');
   rect(bx-1,175,bw+2,10,'#000');rect(bx,176,bw,8,'#14110a');const ac=this.ac(s);rect(bx+Math.round((ac-s.aw/2)*bw),176,Math.round(s.aw*bw),8,s.ph>=1?'#3ddc5a':'#1c4a28');rect(bx+Math.round(s.a*bw)-2,172,4,16,s.ph===1?'#fff':'#9fb7a0');
   txt('POWER',bx,141,'#cfe8cf',1,'l',true);txt(s.ph>=1?'AIM  (WIND '+(s.wind<0?'<':'>')+' '+Math.round(Math.abs(s.wind)*30)+' MPH)':'AIM',bx,166,'#cfe8cf',1,'l',true)}},
 DL:{n:'SWIM MOVE',i:['WAIT FOR THE ARROW, THEN SWIPE THAT WAY FAST.','SWIPE BEFORE IT SHOWS AND YOU JUMP OFFSIDE.'],
  init(){const k=DR.res.length;DR.s={t:0,delay:.5+Math.random()*1,dir:Math.floor(Math.random()*3),win:Math.max(.45,.95-.07*k),done:false,dn:0}},
  step(dt){const s=DR.s;if(s.done)return;s.t+=dt;if(s.t>s.delay+s.win){s.done=true;drRep(0,'TOO SLOW, BLOCKED','#ff6b6b')}},
  down(){DR.s.dn=DR.s.t},
  up(p){const s=DR.s;if(s.done)return;const dx=p.x-DR.sx,dy=p.y-DR.sy;if(Math.hypot(dx,dy)<26)return;const dir=Math.abs(dx)>Math.abs(dy)?(dx<0?0:1):(dy<0?2:3);s.done=true;
   if(s.dn<s.delay){drRep(0,'OFFSIDE','#ff6b6b');return}const rt=s.dn-s.delay;if(dir!==s.dir){drRep(0,'WRONG WAY','#ff6b6b');return}
   drRep(100*(1-(rt-.2)/(s.win-.2)),rt<.35?'BEAT HIM CLEAN':rt<.6?'GOT BY':'BARELY','#7dff7d')},
  draw(){const s=DR.s;for(let i=0;i<5;i++)dpl(150+i*45,60,'#8a93a6','',.9);dpl(240,120,'#d33b3b','OL',1.3);dpl(240,170,'#3b6fd8','DL',1.3);dpl(240,225,'#e6e6e6','QB',.9);
   if(s.t>=s.delay&&!s.done){const a=[[-1,0],[1,0],[0,-1]][s.dir],cx=240+a[0]*70,cy=120+a[1]*40+40;g.strokeStyle='#ffe14a';g.lineWidth=4;g.beginPath();g.moveTo(240,150);g.lineTo(cx,cy);g.stroke();
    g.fillStyle='#ffe14a';g.beginPath();const nx=a[0],ny=a[1];g.moveTo(cx+nx*10,cy+ny*10);g.lineTo(cx-ny*9-nx*4,cy+nx*9-ny*4);g.lineTo(cx+ny*9-nx*4,cy-nx*9-ny*4);g.fill();
    rect(120,H-8,Math.round(240*(1-(s.t-s.delay)/s.win)),4,'#ffe14a')}
   else if(!s.done)txt('SET...',W/2,34,'#9fb7a0',1,'c',true)}},
 LB:{n:'READ THE GAP',i:['THE RUNNER HEADS FOR A GAP. TAP THAT GAP.','HE WILL FAKE ONE WAY FIRST. DO NOT BITE.'],
  init(){const k=DR.res.length,t=Math.floor(Math.random()*3);DR.s={t:0,delay:.7+Math.random()*.6,tgt:t,fake:k>=3?(t+1+Math.floor(Math.random()*2))%3:-1,win:Math.max(.5,1-.07*k),done:false}},
  gx:[80,240,400],
  step(dt){const s=DR.s;if(s.done)return;s.t+=dt;if(s.t>s.delay+s.win){s.done=true;drRep(0,'TOO SLOW','#ff6b6b')}},
  down(p){const s=DR.s;if(s.done)return;const z=p.x<160?0:p.x<320?1:2;s.done=true;s.z=z;
   if(s.t<s.delay){drRep(0,z===s.fake?'FELL FOR THE FAKE':'GUESSED EARLY','#ff6b6b');return}
   if(z!==s.tgt){drRep(0,'WRONG GAP','#ff6b6b');return}const rt=s.t-s.delay;drRep(100*(1-(rt-.18)/(s.win-.18)),rt<.35?'TACKLE FOR LOSS':rt<.6?'STOPPED HIM':'BARELY','#7dff7d')},
  draw(){const s=DR.s;for(let i=0;i<4;i++)dpl(40+i*134,62,'#8a93a6','',.9);for(let z=0;z<3;z++){rect(z*160+4,40,152,H-46,z===s.z&&s.done?'rgba(255,255,255,.1)':'rgba(255,255,255,.04)');txt('GAP '+(z+1),z*160+80,H-14,'#7d8aa3',1,'c',true)}
   dpl(240,150,'#3b6fd8','LB',1.2);let rx=240,ry=205;
   if(s.fake>=0&&s.t>s.delay-.55&&s.t<s.delay){rx=240+(this.gx[s.fake]-240)*.22}
   if(s.t>=s.delay){const u=Math.min(1,(s.t-s.delay)/.5);rx=240+(this.gx[s.tgt]-240)*u;ry=205-70*u}
   dpl(rx,ry,'#f2c230','RB',1.1)}},
 DB:{n:'MIRROR',i:['DRAG YOUR FINGER LEFT AND RIGHT.','STAY ON THE RECEIVER. HE WILL CUT AWAY.'],single:1,T:20,
  start(){DR.s={t:0,wx:240,tx:240,nt:.5,db:240,inn:0,tot:0}},
  step(dt){const s=DR.s;s.t+=dt;const u=s.t/this.T,v=110+130*u,r=28-9*u;s.nt-=dt;if(s.nt<=0){s.tx=40+Math.random()*400;s.nt=rnd(.45,1.1)-.3*u}
   const d=s.tx-s.wx,m=Math.min(Math.abs(d),v*dt);s.wx+=Math.sign(d)*m;if(DR.pd)s.db+=(DR.px-s.db)*Math.min(1,dt*14);
   s.tot+=dt;if(Math.abs(s.db-s.wx)<r)s.inn+=dt;s.r=r;if(s.t>=this.T)drEnd(100*s.inn/s.tot,'')},
  draw(){const s=DR.s,ok=Math.abs(s.db-s.wx)<(s.r||28);g.strokeStyle=ok?'#7dff7d':'#ff6b6b';g.lineWidth=2;g.beginPath();g.arc(s.wx,128,s.r||28,0,7);g.stroke();
   dpl(s.wx,128,'#d33b3b','WR');dpl(s.db,160,'#3b6fd8','DB');txt(ok?'ON HIM':'BEATEN',W/2,200,ok?'#7dff7d':'#ff6b6b',1,'c');
   txt('COVERED '+Math.round(100*s.inn/Math.max(.01,s.tot))+'%',8,26,'#cfe8cf',1,'l',true)}}
};
const drD=()=>DRL[drPos(DR.pos)]||DRL.WR;
function drOpen(key){const r=fullPool().find(x=>x.key===key);DR={key,st:'pick',k:null,pos:r?r.slot:'WR'};SCR='drill'}
function drStart(k){const sv=drSave();sv.d=drToday();drPut(sv);
 DR.k=k;DR.st='count';DR.c=3;DR.res=[];DR.pause=0;DR.msg=null;DR.fx=[];DR.pd=false;DR.shk=0;DR.lt=performance.now();DR.reps=drD().reps||8;DR.s=null}
function drStep(dt){const D=drD();
 if(DR.st==='count'){DR.c-=dt;if(DR.c<=0){DR.st='play';DR.c=0;if(D.single)D.start();else D.init()}return}
 if(DR.st!=='play')return;DR.shk=Math.max(0,DR.shk-dt);DR.fx.forEach(f=>{f.l-=dt;f.y-=dt*16});DR.fx=DR.fx.filter(f=>f.l>0);
 if(DR.msg)DR.msg.l-=dt;
 if(D.single){D.step(dt);return}
 if(DR.pause>0){DR.pause-=dt;if(DR.pause<=0){if(DR.res.length>=DR.reps){const a=DR.res.reduce((x,y)=>x+y,0)/DR.reps;drEnd(a,'')}else D.init()}return}
 D.step(dt)}
function drFinish(){const sv=drSave(),tr=drTier(DR.pct);sv.bp=sv.bp||{};const pos=drPos(DR.pos);DR.best=sv.bp[pos]||0;DR.nb=DR.pct>DR.best;if(DR.nb){sv.bp[pos]=DR.pct;drPut(sv)}
 const r0=fullPool().find(r=>r.key===DR.key);DR.got=0;if(!r0)return;const e=mkEnt(r0),cc=car();
 for(let i=0;i<tr[1];i++){const b=Object.assign({},rawAt(e));if(b[DR.k]>=AMAX)break;cc.db[e.key]=(cc.db[e.key]||0)+1;b[DR.k]+=1;CFG.build[e.key]=b;DR.got++}
 saveJ(BKEY,CFG.build);carSave();applyTeam();sfx.td()}
function drawDrill(){
 const now=performance.now(),dt=Math.min(.05,(now-(DR&&DR.lt||now))/1000);if(DR)DR.lt=now;
 if(!DR){SCR='lineup';return}
 const r0=fullPool().find(r=>r.key===DR.key);if(!r0){SCR='lineup';DR=null;return}
 const e=mkEnt(r0),D=drD();
 if(DR.st==='pick'){bgPlain();btn(4,4,36,14,'BACK',()=>{SCR='lineup';DR=null},{c:'#4a5a4c',tc:'#cfe8cf'});txt('DAILY DRILL  ·  '+D.n,W/2,8,'#7dff7d',1,'c');
  panel(8,28,140,190,'rgba(8,13,24,.94)');pcard(36,36,84,138,r0,{i:0});txt(lastNm(e.n),78,182,'#fff',1,'c');txt(e.slot+'  OVR '+e.ov,78,194,ovC(e.ov),1,'c',true);
  panel(156,28,316,190,'rgba(8,13,24,.94)');txt(D.n,314,34,'#ffd23f',1,'c');D.i.forEach((l,i)=>txt(l,314,46+i*10,'#cfe8cf',1,'c',true));
  txt('PICK THE RATING THIS DRILL WILL RAISE',314,74,'#f2c230',1,'c',true);
  const ks=AT[grp(e.slot)],b=rawAt(e);ks.forEach((k,i)=>{const y=86+i*22,full=b[k]>=AMAX;btn(170,y,288,17,ALAB[k]+'  '+b[k]+(full?'  (MAX)':''),()=>{if(!full)drStart(k)},{c:full?'#2a3346':'#9fd8ff',tc:full?'#6b7280':'#14110a'})});
  const y2=86+ks.length*22+4;txt('BRONZE +1  SILVER 45% +2  GOLD 70% +3  ELITE 90% +4',314,y2,'#ffd23f',1,'c',true);const bs=(drSave().bp||{})[drPos(e.slot)];if(bs)txt('YOUR BEST AT '+drPos(e.slot)+': '+bs+'%',314,y2+10,'#9fb7a0',1,'c',true);
  txt('ONE TRY A DAY. IT STARTS WHEN YOU PICK.',314,206,'#ff9a9a',1,'c',true);return}
 drStep(dt);
 g.save();if(DR.shk>0)g.translate(Math.round((Math.random()-.5)*4),Math.round((Math.random()-.5)*3));
 drField();if(DR.st==='play'||DR.st==='res'){if(DR.s)D.draw()}
 DR.fx.forEach(f=>txt(f.t,f.x,f.y,f.c,1,'c'));g.restore();
 rect(0,0,W,22,'rgba(0,0,0,.65)');rect(0,22,W,1,'#7dff7d');
 txt(lastNm(e.n)+'  '+ALAB[DR.k],8,7,'#cfe8cf',1,'l',true);txt(D.n,W/2,7,'#7dff7d',1,'c',true);
 if(D.single&&D.T&&DR.s)txt(Math.max(0,D.T-DR.s.t).toFixed(1)+'S',W-8,7,'#fff',1,'r');else if(!D.single)txt('REP '+Math.min(DR.reps,DR.res.length+(DR.pause>0?0:1))+'/'+DR.reps,W-8,7,'#fff',1,'r');
 if(!D.single&&DR.res.length){const a=Math.round(DR.res.reduce((x,y)=>x+y,0)/DR.res.length);txt('AVG '+a+'%',W-8,26,drTier(a)[3],1,'r',true)}
 if(DR.msg&&DR.msg.l>0&&DR.st==='play')txt(DR.msg.t,W/2,H/2-6,DR.msg.c,2,'c');
 if(DR.st==='count'){rect(0,23,W,H-23,'rgba(0,0,0,.55)');txt(String(Math.ceil(DR.c)),W/2,H/2-30,'#fff',4,'c');D.i.forEach((l,i)=>txt(l,W/2,H/2+8+i*10,'#cfe8cf',1,'c',true))}
 if(DR.st==='res'){rect(0,0,W,H,'rgba(4,8,14,.84)');const t2=drTier(DR.pct);panel(W/2-150,30,300,190,'rgba(8,13,24,.96)');
  txt('DRILL COMPLETE',W/2,38,'#7dff7d',1,'c');txt(DR.pct+'%',W/2,52,'#fff',3,'c');txt(t2[2],W/2,80,t2[3],2,'c');if(DR.nb)txt('NEW BEST!',W/2,98,'#ffd23f',1,'c');
  if(DR.endMsg)txt(DR.endMsg,W/2,110,'#9fb7a0',1,'c',true);
  txt(DR.got?lastNm(e.n)+'  +'+DR.got+' '+ALAB[DR.k]:'THAT RATING IS MAXED',W/2,130,'#7dff7d',1,'c');txt('NOW '+rawAt(e)[DR.k]+' · OVR '+ovrOf(e),W/2,144,'#9fb7a0',1,'c',true);
  txt(ADMIN?'ADMIN: DRILL AGAIN ANYTIME':'NEXT DRILL TOMORROW',W/2,166,'#9fb7a0',1,'c',true);btn(W/2-50,186,100,20,'DONE',()=>{SCR='lineup';DR=null},{c:'#f2c230'})}}
addEventListener('pointerdown',e=>{if(G||SCR!=='drill'||!DR||DR.st!=='play')return;const D=drD();if(!D.single&&DR.pause>0)return;const p=toC(e);DR.pd=true;DR.px=p.x;DR.py=p.y;DR.sx=p.x;DR.sy=p.y;if(D.down&&DR.s)D.down(p)});
addEventListener('pointermove',e=>{if(G||SCR!=='drill'||!DR||!DR.pd)return;const p=toC(e);DR.px=p.x;DR.py=p.y;const D=drD();if(D.move&&DR.s)D.move(p)});
const drUp=e=>{if(G||SCR!=='drill'||!DR||!DR.pd)return;DR.pd=false;const p=toC(e),D=drD();if(DR.st==='play'&&D.up&&DR.s&&(D.single||DR.pause<=0))D.up(p)};
addEventListener('pointerup',drUp);addEventListener('pointercancel',drUp);
function drawLineup(){
 if(LU.tab==='T'){drawTrain();return}
 LU.bf=null;LU.bfRect=null;
 bgPlain();const T=LU.tab,cap=luCap(),L=fullPool(),act=curLineup(),on=new Set(act),spots=LUF[T].map(q=>({f:q[0],i:q[1],lab:q[2],x:q[3],y:q[4],e:luEnt(q[0],q[1])}));
 const side=T==='O'?['QB','RB','WR','TE','K']:['DL','LB','DB'];
 btn(4,4,36,14,'BACK',()=>{SCR=LU.back||'title';LU.back=null;LU.sw=null;LU.sel=null;LU.flip=null},{c:'#4a5a4c',tc:'#cfe8cf'});
 luTabs(T);
 if(CFG.mode!=='cards')btn(274,4,122,14,CFG.school.slice(0,19),()=>{LU.sw=null;LU.flip=null;TS.pf=false;TS.back='lineup';SCR='pick'},{c:'#9fd8ff'});else txt(CFG.real?'YOUR CARDS':'SAMPLE CARDS',280,8,'#9fb7a0',1,'l',true);
 txt('ACTIVE '+act.length+'/'+cap,W-8,8,act.length<cap?'#ffd23f':'#7dff7d',1,'r');
 /* the field */
 rect(0,24,W,130,'#1d5025');for(let i=0;i<W;i+=40)rect(i,24,20,130,'rgba(255,255,255,.035)');for(let y=24;y<154;y+=22)rect(0,y,W,1,'rgba(255,255,255,.08)');
 rect(0,28,W,1,'rgba(255,255,255,.55)');
 if(T==='O'){for(let i=0;i<5;i++){const x=158+i*34;rect(x-1,35,30,26,'#000');rect(x,36,28,24,'#2a3346');rect(x,36,28,1,'#3d4a63');rect(x+9,40,10,7,'#cfd6e0');rect(x+9,44,10,3,'#8a93a6');txt3('OL',x+9,51,'#cfd6e0')}
  txt3('LINE '+rosOl(),226,63,'#9fb7a0')}
 const flipE=LU.flip?L.find(r=>r.key===LU.flip)||null:null,flipOn=!!flipE&&on.has(flipE.key),selS=LU.sel?spots.find(q=>q.f+q.i===LU.sel)||null:null;
 /* a spot to put a bench player into: the spot you picked if it is his position, else his own position */
 const benchSpot=b=>{if(selS&&luSlot(selS.f)===b.slot)return selS;const own=spots.filter(q=>luSlot(q.f)===b.slot);return own.find(q=>!q.e||q.e.walk)||own[0]||spots.find(q=>!q.e||q.e.walk)||spots[0]};
 spots.forEach(q=>{const hit=!!LU.sw&&q.e&&!q.e.walk,sel=!!flipE&&!!q.e&&q.e.key===flipE.key;chip(q.x,q.y,q.e,{pos:q.lab,sel,back:sel,hint:hit});
  if(q.e&&!q.e.walk&&car().kr===q.e.key){rect(q.x+CW-14,q.y+CH-20,12,7,'#ffd23f');txt3('KR',q.x+CW-12,q.y+CH-19,'#14110a')}
  btns.push({dk:(q.e&&!q.e.walk&&q.e.key)||('spot:'+q.f+q.i),kd:'spot',sq:q,x:q.x-4,y:q.y-4,w:CW+8,h:CH+8,fn:()=>{
   if(LU.sw){if(q.e&&!q.e.walk&&q.e.key&&on.has(q.e.key)){const b=L.find(r=>r.key===LU.sw),k=act.slice();k[k.indexOf(q.e.key)]=LU.sw;setLineup(k);luSay((b?lastNm(b.n):'PLAYER')+' IN, '+lastNm(q.e.n)+' TO THE BENCH');LU.sw=null;LU.sel=null;LU.flip=null}else luSay('PICK A REAL STARTER, NOT A WALK-ON');return}
   LU.msg='';
   if(q.e&&!q.e.walk&&q.e.key){LU.flip=LU.flip===q.e.key?null:q.e.key;LU.sel=LU.flip?q.f+q.i:null;return}
   LU.flip=null;LU.sel=q.f+q.i;luSay('EMPTY SPOT: TAP A BENCH PLAYER TO FILL IT')}})});
 /* the bench: the rest of this side of the ball, best first, slides sideways (injured starters listed last) */
 const injOn=L.filter(r=>on.has(r.key)&&injOf(r.key)&&side.includes(r.slot)),bn=L.filter(r=>!on.has(r.key)&&side.includes(r.slot)).sort((a,b)=>b.o-a.o),B=bn.filter(r=>!injOf(r.key)).concat(injOn,bn.filter(r=>injOf(r.key)));
 const by0=158;rect(0,by0-2,W,60,'rgba(6,10,18,.92)');rect(0,by0-2,W,1,'#f2c230');
 txt('BENCH',8,by0+1,'#f2c230',1,'l');txt('SLIDE TO SEE EVERYONE · TAP A PLAYER TO SEE HIS CARD',48,by0+1,'#9fb7a0',1,'l',true);
 const gap=6,bw=B.length*(CW+gap),vx0=6,vw=W-12,max=Math.max(0,bw-vw);LU.bx=clamp(LU.bx,0,max);LU.bl={x:0,y:by0+10,w:W,h:CH+6};
 g.save();g.beginPath();g.rect(vx0-3,by0+9,vw+6,CH+8);g.clip();
 B.forEach((b,i)=>{const x=Math.round(vx0+i*(CW+gap)-LU.bx);if(x<-CW||x>W)return;const inj=!!injOf(b.key),e=mkEnt(b);chip(x,by0+12,e,{inj,sel:!!flipE&&flipE.key===b.key,back:!!flipE&&flipE.key===b.key});
  if(x>=vx0-CW/2&&x<=vx0+vw-CW/2)btns.push({dk:b.key,kd:'bench',x,y:by0+12,w:CW,h:CH,fn:()=>{
   if(LU.sw===b.key){LU.sw=null;luSay('');return}
   if(LU.sw&&on.has(b.key)){const nb=L.find(r=>r.key===LU.sw),k=act.slice();k[k.indexOf(b.key)]=LU.sw;setLineup(k);luSay((nb?lastNm(nb.n):'PLAYER')+' IN, '+lastNm(b.n)+' TO THE BENCH');LU.sw=null;LU.sel=null;LU.flip=null;return}
   LU.msg='';LU.flip=LU.flip===b.key?null:b.key;
   LU.sel=LU.flip&&selS&&luSlot(selS.f)===b.slot?selS.f+selS.i:null}})});
 g.restore();
 if(max>0){const w=Math.max(20,vw*vw/bw),xx=vx0+(vw-w)*LU.bx/max;rect(vx0,by0+55,vw,2,'#0b0f18');rect(xx,by0+55,w,2,'#9fd8ff');if(LU.bx<max)txt('>',W-8,by0+26,'#fff',1,'r');if(LU.bx>0)txt('<',4,by0+26,'#fff',1,'l')}
 /* v761 owner: legend for the badges, tap it for every Superstar and X-Factor in the lineup and what they do */
 {const n=abList().length,x=6,y=120,w=150,h=30;rect(x-1,y-1,w+2,h+2,'#000');rect(x,y,w,h,'rgba(6,10,18,.88)');rect(x,y,w,1,'#ff9a4a');
  abBadge(x+4,y+4,'ss');txt('SUPERSTAR',x+16,y+5,'#ffd23f',1,'l',true);abBadge(x+76,y+4,'xf');txt('X-FACTOR',x+88,y+5,'#ff9a4a',1,'l',true);
  txt(n?n+' IN LINEUP · TAP TO SEE':'NONE YET · TAP FOR INFO',x+4,y+19,'#cfd6e0',1,'l',true);
  btns.push({kd:'abi',dk:'abi',x,y,w,h,fn:()=>abOpen(abList(),null,false)})}
 lineBack();
 if(LU.drag){const d=LU.drag,ge=L.find(r=>r.key===d.k);if(ge)chip(Math.round(d.x-CW/2),Math.round(d.y-CH/2),mkEnt(ge),{});}
 /* bottom bar: what you can do with the player you flipped */
 const yb=222;
 if(flipE){const e=flipE;
  txt(e.slot+'  '+String(e.n).slice(0,20)+'  OVR '+ovrOf(e)+(e.oop?'  (OUT OF POSITION)':''),8,yb,'#fff',1,'l');
  const ijF=injOf(e.key);
  if(flipOn){txt(ijF?'INJURED, OUT '+ijF+' GM  ·  NOT PLAYING, PUT A BENCH PLAYER IN':'IN THE LINEUP  ·  MORALE '+morOf(e.key),8,yb+11,ijF?'#ff6b6b':'#9fb7a0',1,'l',true);
   btn(236,yb-2,82,16,'DETAILS',()=>{TS.back='lineup';TS.cur=e.key;TS.sw=null;SCR='team'},{c:'#9fd8ff'});
   btn(236,yb+16,82,12,'COMPARE',()=>{LU.cmpA=e.key;LU.cmpI=0;SCR='lcmp'},{c:'#7dff7d',tc:'#14110a'});
   btn(322,yb-2,72,16,'BENCH HIM',()=>{setLineup(act.filter(k=>k!==e.key));luSay(lastNm(e.n)+' SENT TO THE BENCH');LU.flip=null;LU.sel=null},{c:'#ff8b5a'})}
  else if(ijF){txt('INJURED, OUT '+ijF+' GM  ·  CAN\'T PLAY YET',8,yb+11,'#ff6b6b',1,'l',true);
   btn(236,yb+16,82,12,'COMPARE',()=>{LU.cmpA=e.key;LU.cmpI=0;SCR='lcmp'},{c:'#7dff7d',tc:'#14110a'})}
  else{const sp=benchSpot(e);txt('ON THE BENCH  ·  FILLS '+sp.lab,8,yb+11,'#9fb7a0',1,'l',true);
   btn(236,yb+16,82,12,'COMPARE',()=>{LU.cmpA=e.key;LU.cmpI=0;SCR='lcmp'},{c:'#7dff7d',tc:'#14110a'});
   btn(322,yb-2,72,16,'PUT IN',()=>{const s2=benchSpot(e);luPut(e,[s2.f,s2.i,s2.lab]);LU.flip=null},{c:'#7dff7d',tc:'#14110a'})}}
 else{const m=LU.msg&&performance.now()-LU.mt<6000?LU.msg:(LU.sw?LU.msg:'TAP A PLAYER TO SEE HIS CARD. GREY SPOTS ARE WALK-ONS (OVR '+WALK+')');txt(m.slice(0,52),8,yb+5,LU.sw?'#9fd8ff':'#9fb7a0',1,'l',true);
  /* owner Nov 27: autofill. Best OVR at every position, then the best players left fill any empty spots */
  if(!LU.sw)btn(322,yb-2,72,26,'AUTOFILL',()=>{const L=fullPool().filter(r=>!injOf(r.key)),k=autoKeys(L),u=new Set(k);L.slice().sort((x,y)=>y.o-x.o).forEach(r=>{if(k.length<luCap()&&!u.has(r.key)){u.add(r.key);k.push(r.key)}});setLineup(k);LU.flip=null;LU.sel=null;luSay('LINEUP AUTOFILLED: BEST PLAYER AT EVERY SPOT')},{c:'#9fd8ff',tc:'#14110a'})}
 if(LU.sw)btn(322,yb+16,72,12,'CANCEL',()=>{LU.sw=null;luSay('')},{c:'#4a5a4c',tc:'#fff'});
 btn(400,yb-2,72,26,'DONE',()=>{SCR=LU.back||'title';LU.back=null;LU.sw=null;LU.sel=null;LU.flip=null},{c:'#f2c230'});
 if(ABI)drawAbi()}
addEventListener('pointermove',e=>{if(G||SCR!=='lineup'||!ptr.down||!LU.bl||LU.drag)return;const p=toC(e);if(ptr.sy<LU.bl.y||ptr.sy>LU.bl.y+LU.bl.h){LU.bdx=null;return}if(LU.bdx!=null)LU.bx-=p.x-LU.bdx;LU.bdx=p.x});
addEventListener('pointerup',()=>{LU.bdx=null});addEventListener('pointercancel',()=>{LU.bdx=null});
addEventListener('pointermove',e=>{if(G||SCR!=='lineup'||LU.tab!=='T'||!ptr.down||!LU.tl)return;const p=toC(e);if(ptr.sx<LU.tl.x||ptr.sx>LU.tl.x+LU.tl.w||ptr.sy<LU.tl.y||ptr.sy>LU.tl.y+LU.tl.h)return;if(LU.ty!=null)LU.ts=(LU.ts||0)-(p.y-LU.ty);LU.ty=p.y});
addEventListener('pointerup',()=>{LU.ty=null});addEventListener('pointercancel',()=>{LU.ty=null});
addEventListener('wheel',e=>{if(!G&&SCR==='lineup'&&LU.tab==='T'){LU.ts=(LU.ts||0)+e.deltaY*.5;e.preventDefault();return}if(!G&&SCR==='lineup'){LU.bx+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*.6;e.preventDefault()}},{passive:false});
function luOpen(back,key){LU.back=back;LU.sw=null;LU.sel=null;LU.flip=null;LU.drag=null;LU.bx=0;LU.msg='';if(key){for(const t of ['O','D']){const q=LUF[t].find(q=>{const e=luEnt(q[0],q[1]);return e&&e.key===key});if(q){LU.tab=t;LU.sel=q[0]+q[1];LU.flip=key;break}}}SCR='lineup'}
function drawPick(){
 bgPlain();const L=schoolList(),RH=22,vis=8,max=Math.max(0,L.length*RH-vis*RH);TS.pk=clamp(TS.pk,0,max);
 btn(4,4,36,14,'BACK',()=>{if(QMP){QMP=false;SCR='qm';return}SCR=TS.pf?'home':TS.back==='lineup'?'lineup':'team';TS.pf=false},{c:'#4a5a4c',tc:'#cfe8cf'});txt(QMP?'QUICK MATCH: PLAY AS WHICH SCHOOL?':'PICK YOUR SCHOOL',W/2,8,'#f2c230',1,'c');txt(L.length+' SCHOOLS · DRAG TO SCROLL',W-8,8,'#7f9a80',1,'r',true);
 panel(60,26,360,vis*RH+4,'rgba(0,0,0,.6)');
 const i0=Math.floor(TS.pk/RH);for(let i=i0;i<Math.min(L.length,i0+vis+1);i++){const y=28+i*RH-TS.pk;if(y<26||y>26+vis*RH-4)continue;const sc=L[i],on=sc===CFG.school;
  btns.push({x:60,y:y-1,w:360,h:RH,fn:()=>{if(QMP){QMP=false;qmGo('school',sc);return}CFG.school=sc;CFG.chosen=true;applyTeam();SCR=TS.pf?'title':TS.back==='lineup'?'lineup':'team';TS.pf=false}});if(on)rect(61,y-1,358,RH-1,'rgba(242,194,48,.3)');
  const c=VBD.schools[sc].c;lgo(sc,66,y+1,18,1);rect(92,y+5,8,8,c[0]);rect(101,y+5,8,8,c[1]);txt(sc.slice(0,38),118,y+6,on?'#ffd23f':'#fff',1);txt(String(Math.round(schOv(sc))),412,y+6,'#9fb7a0',1,'r')}
 if(max>0){const h=Math.max(16,(vis*RH)*(vis*RH)/(L.length*RH)),yy=28+(vis*RH-h)*TS.pk/max;rect(424,28,3,vis*RH,'#0b0f18');rect(424,yy,3,h,'#9fd8ff')}}
addEventListener('pointermove',e=>{if(G||SCR!=='pick'||!ptr.down)return;const p=toC(e);if(TS.ly!=null)TS.pk-=p.y-TS.ly;TS.ly=p.y});
addEventListener('pointerup',()=>{TS.ly=null});addEventListener('pointercancel',()=>{TS.ly=null});
addEventListener('wheel',e=>{if(!G&&SCR==='pick'){TS.pk+=e.deltaY*.5;e.preventDefault()}},{passive:false});
