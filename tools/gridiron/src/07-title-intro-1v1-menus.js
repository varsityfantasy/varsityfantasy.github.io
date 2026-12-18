/* ---------- INTRO-BEGIN: Friday night lights intro (owner Nov 30, v853). Varsity colors only (navy, gold, white). Tap to skip. ---------- */
const IN={t0:0,out:null,cr:null,cf:[],fl:[],sh:0,hit:{}};
function introStart(){IN.t0=performance.now();IN.out=null;IN.cf=[];IN.fl=[];IN.hit={};SCR='intro'}
function introEnd(){if(IN.out==null)IN.out=(performance.now()-IN.t0)/1000}
/* sounds only if audio is already unlocked (a suspended context would bunch every note up and play them all on the first tap) */
const ib=(f,d,v,ty)=>{if(AC&&AC.state==='running')beep(f,d,v,ty)};
const IN_ON=[.75,1.3,1.85,2.4],IN_TW=[44,156,324,436],IN_HZ=40,IN_FT=98;
const ieo=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3),iback=x=>{x=Math.max(0,Math.min(1,x));const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
function inBank(i,t){const o=IN_ON[i],d=t-o;if(d<0)return 0;if(d<.22)return [1,0,1,.25,1,0,1][Math.floor(d/.032)]||1;return 1}
function inCrowd(){if(IN.cr)return IN.cr;let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,a=[];
 for(let r=0;r<9;r++){const y=50+r*5;for(let x=2;x<W-2;x+=3){if(x>206&&x<274&&r<3)continue;if(R()<.82){const k=R(),c=k<.3?'#f2c230':k<.55?'#123459':k<.8?'#e8eef0':k<.9?'#fff3b0':'#2a3a5a';a.push({x:x+(r%2),y,c,p:R()*6,s:R()})}}}
 return IN.cr=a}
function drawIntro(){
 const now=performance.now(),t=(now-IN.t0)/1000;
 if(IN.out==null&&t>8.6)introEnd();
 /* finished: fade the home screen in from black */
 if(IN.out!=null){const k=t-IN.out;if(k>.28){drawHome();const a=1-Math.min(1,(k-.28)/.4);if(a>0)rect(0,0,W,H,'rgba(0,0,0,'+a+')');else SCR='home';return}}
 btns.push({x:0,y:0,w:W,h:H,fn:()=>{if(t>.25)introEnd()}});
 const L=IN_ON.reduce((s,_,i)=>s+inBank(i,t),0)/4,Ls=Math.min(1,Math.max(0,(t-.75)/1.9));
 /* sounds on the beats */
 const once=(k,at,fn)=>{if(t>=at&&!IN.hit[k]){IN.hit[k]=1;if(t-at<.2)fn()}};
 IN_ON.forEach((o,i)=>once('b'+i,o,()=>{ib(60,.32,.09,'square');ib(118,.18,.05,'sawtooth');IN.sh=.12;IN.fl.push({x:IN_TW[i],t:now})}));
 once('drum1',3.05,()=>{ib(70,.14,.09,'square')});once('drum2',3.25,()=>{ib(70,.14,.09,'square')});once('drum3',3.45,()=>{ib(62,.2,.1,'square')});
 [[3.6,[392,494,587]],[3.95,[440,554,659]],[4.3,[523,659,784,1046]]].forEach(([at,ch],j)=>once('fan'+j,at,()=>ch.forEach(f=>ib(f,j===2?.7:.3,.025,'sawtooth'))));
 once('slam',4.3,()=>{ib(55,.4,.1,'square');IN.sh=.22;for(let i=0;i<70;i++)IN.cf.push({x:Math.random()*W,y:-Math.random()*90,vx:(Math.random()-.5)*20,vy:30+Math.random()*40,c:Math.random()<.6?'#f2c230':Math.random()<.5?'#fff':'#123459',r:Math.random()*6,w:Math.random()<.5?2:1})});
 const shk=IN.sh>0?Math.round(IN.sh*14):0;IN.sh=Math.max(0,IN.sh-1/60);
 g.save();if(shk)g.translate(Math.round((Math.random()-.5)*shk),Math.round((Math.random()-.5)*shk));
 /* sky */
 for(let y=0;y<IN_FT;y+=2){const q=y/IN_FT;g.fillStyle='rgb('+Math.round(4+q*10+L*6)+','+Math.round(7+q*16+L*10)+','+Math.round(16+q*30+L*14)+')';g.fillRect(-8,y,W+16,2)}
 for(let i=0;i<40;i++){const x=(i*73+29)%W,y=(i*37)%42,a=(1-L*.8)*(.35+.4*Math.abs(Math.sin(t*1.7+i)));rect(x,y,1,1,'rgba(255,255,255,'+a+')')}
 /* stands */
 const sd=(c,l)=>{const m=c.match(/\w\w/g).map(h=>parseInt(h,16));return 'rgb('+m.map(v=>Math.round(v*l)).join(',')+')'};
 rect(-8,44,W+16,IN_FT-44,sd('#141b2a',.35+.65*Ls));
 for(let r=0;r<10;r++)rect(-8,48+r*5,W+16,1,sd('#25304a',.3+.7*Ls));
 /* press box */
 rect(204,30,72,20,sd('#0d1a30',.5+.5*Ls));rect(204,30,72,2,'#f2c230');rect(208,36,64,8,'rgba(255,240,180,'+(.08+.5*Ls)+')');
 if(Ls>.05){g.globalAlpha=Math.min(1,Ls*1.5);txt('VARSITY',240,37,'#f2c230',1,'c',true);g.globalAlpha=1}
 /* crowd: dark shapes, lit as the banks come on, bouncing once the band hits */
 const band=t>3.05,cr=inCrowd();
 for(const p of cr){const bob=band?Math.round(Math.max(0,Math.sin(t*9+p.p))*1.6):0,lit=.12+.88*Ls;g.fillStyle=lit<.99?sd(p.c.length===7?p.c:'#888888',lit):p.c;g.fillRect(p.x,p.y-bob,2,2);g.fillStyle=sd('#1a2236',.4+.6*Ls);g.fillRect(p.x,p.y+2-bob,2,2)}
 if(t>2.6)for(let i=0;i<(t>4.3?7:3);i++){const p=cr[Math.floor(Math.random()*cr.length)];rect(p.x-1,p.y-1,3,3,'rgba(255,255,255,.9)');rect(p.x-3,p.y,7,1,'rgba(255,255,255,.4)')}
 rect(-8,IN_FT-3,W+16,2,'#f2c230');rect(-8,IN_FT-1,W+16,1,'#000');
 /* field in perspective (looking down the field from the end zone) */
 const A=4582,yd=y=>A*(1/(y-IN_HZ)-1/210),hw=y=>1.6*(y-IN_HZ);
 for(let y=IN_FT;y<H;y++){const Y=yd(y),st=Math.floor(Y/5)%2,base=st?[27,74,34]:[31,84,40],l=.16+.84*L,glow=Math.max(0,1-Math.abs(y-175)/90)*.12*L;
  g.fillStyle='rgb('+base.map(v=>Math.round(v*l+255*glow*.25)).join(',')+')';g.fillRect(W/2-hw(y),y,hw(y)*2,1);
  g.fillStyle=sd('#0b1a10',.3+.5*L);g.fillRect(-8,y,W/2-hw(y)+8,1);g.fillRect(W/2+hw(y),y,W/2-hw(y)+8,1)}
 const la=.15+.75*L;
 for(let k=0;k<=12;k++){const y=IN_HZ+1/(k*5/A+1/210);if(y<IN_FT||y>H)continue;rect(Math.round(W/2-hw(y)),Math.round(y),Math.round(hw(y)*2),k%2?1:Math.max(1,Math.round((y-IN_FT)/60)),'rgba(255,255,255,'+la*(k%2?.55:.9)+')');
  [-.32,.32].forEach(h=>rect(Math.round(W/2+hw(y)*h),Math.round(y)-1,1,2,'rgba(255,255,255,'+la+')'))}
 g.strokeStyle='rgba(255,255,255,'+la+')';g.lineWidth=2;g.beginPath();g.moveTo(W/2-hw(IN_FT),IN_FT);g.lineTo(W/2-hw(H),H);g.moveTo(W/2+hw(IN_FT),IN_FT);g.lineTo(W/2+hw(H),H);g.stroke();
 /* light cones and pools (additive) */
 g.globalCompositeOperation='lighter';
 IN_TW.forEach((x,i)=>{const s=inBank(i,t);if(!s)return;const tx=W/2+(x-W/2)*.55;
  for(let k=0;k<3;k++){g.fillStyle='rgba(255,236,170,'+(.035*s)+')';g.beginPath();g.moveTo(x-12,26);g.lineTo(x+12,26);g.lineTo(tx+70+k*28,H);g.lineTo(tx-70-k*28,H);g.fill()}
  const gr=g.createRadialGradient(tx,182,4,tx,182,120);gr.addColorStop(0,'rgba(255,240,190,'+(.16*s)+')');gr.addColorStop(1,'rgba(255,240,190,0)');g.fillStyle=gr;g.fillRect(tx-130,IN_FT,260,H-IN_FT)});
 g.globalCompositeOperation='source-over';
 /* light towers */
 IN_TW.forEach((x,i)=>{const s=inBank(i,t);rect(x-1,24,3,26,'#1c2230');rect(x-3,48,7,2,'#141a26');rect(x-15,10,30,16,'#000');rect(x-14,11,28,14,'#2b3345');
  for(let r=0;r<2;r++)for(let q=0;q<4;q++){rect(x-12+q*7,13+r*6,5,4,s?'#fffbe6':'#3a4256');if(s)rect(x-11+q*7,14+r*6,3,2,'#fff')}
  if(s){g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(x,18,2,x,18,34);gr.addColorStop(0,'rgba(255,245,200,.55)');gr.addColorStop(1,'rgba(255,245,200,0)');g.fillStyle=gr;g.fillRect(x-36,0,72,52);
   rect(x-46,17,92,1,'rgba(255,245,210,.22)');g.globalCompositeOperation='source-over'}});
 /* bank-on flash */
 IN.fl=IN.fl.filter(f=>{const k=(now-f.t)/1000;if(k>.5)return false;g.globalCompositeOperation='lighter';const a=1-k/.5,gr=g.createRadialGradient(f.x,18,1,f.x,18,90);gr.addColorStop(0,'rgba(255,250,220,'+.8*a+')');gr.addColorStop(1,'rgba(255,250,220,0)');g.fillStyle=gr;g.fillRect(f.x-90,0,180,120);rect(0,17,W,1,'rgba(255,250,220,'+.4*a+')');g.globalCompositeOperation='source-over';return true});
 /* the Varsity crest rises, rays behind it */
 const cx=W/2,lu=(t-3.5)/.85,cy0=92,cy=lu<0?H+60:cy0+(1-iback(lu))*(H+60-cy0);
 if(lu>0){const ra=Math.min(1,lu)*(.7+.3*Math.sin(t*3));g.save();g.translate(cx,cy);g.rotate(t*.25);g.globalCompositeOperation='lighter';
  for(let k=0;k<12;k++){g.rotate(Math.PI/6);g.fillStyle='rgba(242,194,48,'+(.07*ra)+')';g.beginPath();g.moveTo(0,0);g.lineTo(-14,-170);g.lineTo(14,-170);g.fill()}
  const gr=g.createRadialGradient(0,0,10,0,0,80);gr.addColorStop(0,'rgba(255,220,120,'+.35*ra+')');gr.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=gr;g.fillRect(-80,-80,160,160);g.restore();
  const disk=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(cx,cy,r,0,7);g.fill()};const R=34;
  disk(R+5,'rgba(0,0,0,.45)');disk(R+4,'#000');disk(R+3,'#f4f1e6');disk(R+1,'#f2c230');disk(R-2,'#000');disk(R-3,'#0f2a4a');disk(R-7,'#123459');
  const V=['##.....##','##.....##','.##...##.','.##...##.','..##.##..','..##.##..','...###...','...###...','....#....'];
  pxi(V,cx-17,cy-16,4,'#071a30');pxi(V,cx-18,cy-18,4,'#f2c230');pxi(['#','#'],cx-18,cy-18,4,'#fff3b0');pxi(['#','#'],cx+14,cy-18,4,'#c9961e');
  pxi(PX.star,cx-R+3,cy-4,1,'#f4f1e6');pxi(PX.star,cx+R-10,cy-4,1,'#f4f1e6');
  /* shine across the crest */
  const sw=((t-4.45)%2.6)/.5;if(sw>0&&sw<1){g.save();g.beginPath();g.arc(cx,cy,R+3,0,7);g.clip();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();const sx=cx-50+sw*100;g.moveTo(sx,cy-40);g.lineTo(sx+10,cy-40);g.lineTo(sx-6,cy+40);g.lineTo(sx-16,cy+40);g.fill();g.restore()}}
 /* VARSITY / BOWL slam in */
 const wd=(w,y,sc,c,at)=>{const k=(t-at)/.22;if(k<0)return;const s=k<1?sc*(1+(1-k)*1.6):sc,a=Math.min(1,k);g.globalAlpha=a;const ww=tw(w,s),xx=cx-ww/2,yy=y-(s-sc)*3.5;
  drawStr(w,Math.round(xx)+2,Math.round(yy)+2,'#000',s);drawStr(w,Math.round(xx),Math.round(yy)+1,c==='#f2c230'?'#a8741a':'#8a93a6',s);drawStr(w,Math.round(xx),Math.round(yy),c,s);g.globalAlpha=1;
  const sw=((t-at-.4)%2.6)/.55;if(k>=1&&sw>0&&sw<1){g.save();g.beginPath();const bx=xx-20+sw*(ww+40);g.rect(bx,yy-2,6,7*s+4);g.clip();drawStr(w,Math.round(xx),Math.round(yy),'#fffbe6',s);g.restore()}};
 wd('VARSITY',140,5,'#f2c230',4.3);wd('BOWL',180,3,'#ffffff',4.55);
 if(t>4.3&&t<4.5){g.globalCompositeOperation='lighter';rect(0,0,W,H,'rgba(255,240,200,'+(.5*(1-(t-4.3)/.2))+')');g.globalCompositeOperation='source-over'}
 /* tagline types on */
 if(t>5){const s='FRIDAY NIGHT  ·  HIGH SCHOOL FOOTBALL'.replace('·','-'),n=Math.min(s.length,Math.floor((t-5)*34));rect(cx-120,205,240,11,'rgba(4,8,16,.6)');rect(cx-120,205,240,1,'#f2c230');txt(s.slice(0,n),cx,207,'#cfd8e6',1,'c',true)}
 /* confetti */
 IN.cf.forEach(c=>{c.vy+=6/60;c.x+=(c.vx+Math.sin(t*3+c.r)*10)/60;c.y+=c.vy/60;if(c.y>H+4){c.y=-4;c.vy=30+Math.random()*30}rect(Math.round(c.x),Math.round(c.y),c.w,Math.sin(t*8+c.r)>0?2:1,c.c)});
 g.restore();
 /* vignette and letterbox bars that open when the band hits */
 const vg=g.createRadialGradient(W/2,H*.5,H*.3,W/2,H*.5,W*.65);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,'+(.65-.3*L)+')');g.fillStyle=vg;g.fillRect(0,0,W,H);
 const lb=Math.round(22*(1-ieo((t-2.9)/.6)));if(lb>0){rect(0,0,W,lb,'#000');rect(0,H-lb,W,lb,'#000')}
 if(t<.5)rect(0,0,W,H,'rgba(0,0,0,'+(1-t/.5)+')');
 if(t>5.6&&IN.out==null&&Math.floor(t*2.2)%2===0)txt('TAP TO START',cx,232,'#f2c230',1,'c');
 if(t>.6&&t<5.6&&IN.out==null)txt('TAP TO SKIP',W-6,H-10-Math.max(0,lb-12),'rgba(255,255,255,.4)',1,'r',true);
 if(IN.out!=null){const k=Math.min(1,(t-IN.out)/.28);rect(0,0,W,H,'rgba(0,0,0,'+k+')')}
}
/* INTRO-END */
function qmGo(mode,sc){QMR={mode:CFG.mode,school:CFG.school};QMB=true;if(mode==='school'&&sc){CFG.mode='school';CFG.school=sc}else if(!STANDALONE){CFG.mode='cards'}applyTeam();SCR='game';resetGame()}
function drawQm(){bgHero();rect(0,0,W,H,'rgba(0,0,0,.55)');btn(4,4,36,14,'BACK',()=>{SCR='home'},{c:'#4a5a4c',tc:'#cfe8cf'});
 txt('QUICK MATCH',W/2,26,'#58e06a',2,'c',true);txt('ONE GAME. NO INJURIES: YOUR BEST PLAYERS ARE ALWAYS IN',W/2,48,'#cfe8cf',1,'c',true);
 const w=210,h=96,gap=14,x0=Math.round((W-2*w-gap)/2),y=70;
 const tile=(x,col,t1,t2,t3,fn)=>{btn(x,y,w,h,'',fn,{c:col});txt(t1,x+w/2,y+22,'#10140c',2,'c',true);txt(t2,x+w/2,y+52,'#10140c',1,'c',true);txt(t3,x+w/2,y+66,'#2b3320',1,'c',true)};
 tile(x0,'#f2c230','MY TEAM',STANDALONE?CFG.school.slice(0,24).toUpperCase():(CFG.cardTeam?String(CFG.cardTeam.n||'YOUR CARDS').slice(0,24).toUpperCase():'YOUR CARDS'),'BEST LINEUP, FULL STRENGTH',()=>qmGo('cards'));
 tile(x0+w+gap,'#9fd8ff','PICK A SCHOOL','PLAY AS ANY OF '+schoolList().length+' SCHOOLS','THEIR BEST PLAYERS',()=>{if(!schoolList().length)return;QMP=true;TS.pf=false;TS.back='home';SCR='pick'})}
/* ---------- home: four tabs on the left, a preview of the selected one on the right with its own button (owner Dec 18) ---------- */
let HSEL=null;
const hsInfo=o=>{if(!o||!o.sl||!o.res)return null;const reg=o.res.slice(0,o.reg).filter(r=>!r.bye),w=reg.filter(r=>r.me>r.op).length;return{live:!o.done&&o.res.some(r=>!r.bye),done:!!o.done,w,l:reg.length-w,n:o.res.length}};
function hsPick(k){HSEL=k;if(k==='mt'){setMode('cards');ssLoad()}else if(k==='ms'){if(!CFG.school&&schoolList().length)CFG.school=schoolList()[0];setMode('school');ssLoad()}}
function seasonGo(){if(SS&&SS.done&&SS.wd&&SS.wd.nx){SCR='offs';return}const nw=!SS||!SS.sl||SS.done||!SS.res.some(x=>!x.bye);if(nw){ssNew();SS.lvl=CFG.lvl;SS.lk=true;ssSave()}SCR='season'}
function hsBack(c){/* school colour with diagonal stripes, cached per colour */
 if(!hsBack.k||hsBack.k!==c){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.fillStyle=sh(c,-.7);x.fillRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.04)';for(let i=-H;i<W;i+=34){x.beginPath();x.moveTo(i,H);x.lineTo(i+17,H);x.lineTo(i+17+H,0);x.lineTo(i+H,0);x.fill()}hsBack.k=c;hsBack.c=cv}
 g.drawImage(hsBack.c,0,0)}
function hsTeamBox(n,s,x,cy,ov,sub,left){/* logo, name and OVR centred on x */
 const sz=34;if(s&&lgKey(s)){rect(x-sz/2-1,cy-sz/2-1,sz+2,sz+2,'#000');lgo(s,x-sz/2,cy-sz/2,sz)}else{rect(x-sz/2,cy-sz/2,sz,sz,'#000');rect(x-sz/2+2,cy-sz/2+2,sz-4,sz-4,'#1c2230');txt(s===null?'?':String(n||'?')[0],x,cy-4,'#7d8aa3',2,'c',true)}
 txt(SHORT(n,15),x,cy+sz/2+4,'#fff',1,'c');if(sub)txt(sub,x,cy+sz/2+14,'#9fb7a0',1,'c',true)}
function hsRoad(x,y,w){/* win/loss row, one bubble a week */
 const o=SS;if(!o||!o.sl)return;const reg=o.reg,st=Math.min(28,Math.floor(w/reg)),d=Math.min(14,st-4),n=o.res.length;
 for(let i=0;i<reg;i++){const bx=x+i*st,r=o.res[i],cur=i===n&&!o.done,c=!r?'#1f2a40':r.bye?'#4a5568':r.me>r.op?'#2bb673':'#d6384a';
  if(cur)rect(bx-2,y-2,d+4,d+4,'#fff');rect(bx,y,d,d,'#000');rect(bx+1,y+1,d-2,d-2,c);rect(bx,y,1,1,'rgba(0,0,0,.6)');rect(bx+d-1,y,1,1,'rgba(0,0,0,.6)');
  if(r&&!r.bye)txt(r.me>r.op?'W':'L',bx+d/2,y+2,'#fff',1,'c',true);else if(cur)txt(String(i+1),bx+d/2,y+3,'#fff',1,'c',true)}}
function drawHome(){
 if(QMB){QMB=false;if(QMR){CFG.mode=QMR.mode;CFG.school=QMR.school;QMR=null}applyTeam()}/* quick match is over: back to your own team */
 const sa=STANDALONE;if(HSEL==null)HSEL=sa||CFG.mode==='school'?'ms':'mt';
 const tm=CFG.team||{},c1=tm.c1||'#8d1230',ac=lum(c1)<45?sh(c1,.5):lum(c1)>200?sh(c1,-.3):c1,ink=lum(ac)>105?'#14110a':'#fff';
 hsBack(c1);
 rect(0,0,W,22,'#0b0508');rect(0,22,W,1,ac);txt('VARSITY',10,7,'#fff',1);txt('BOWL',10+tw('VARSITY ',1),7,ac,1);btn(W-70,4,64,14,'SETTINGS',()=>{SCR='settings'},{c:'#3d4b3f'});
 const mi=ssInfoFor('cards'),si=ssInfoFor('s:'+CFG.school),T=[
  ['qm','QUICK MATCH','ONE GAME, ANY SCHOOL'],
  ['mt',sa?'ONLINE MODE':'MY TEAM',sa?'YOUR PACKED CARDS':mi?(mi.live?'WEEK '+(mi.n+1)+' NEXT - '+mi.w+'-'+mi.l:mi.done?'SEASON OVER':'NEW SEASON'):'NEW SEASON',sa?'':'SEASON'],
  ['ms','MY SCHOOL',SHORT(CFG.school||'86 REAL ROSTERS',20)+(si&&si.live?' '+si.w+'-'+si.l:''),''],
  ['vs','1V1','PLAY A FRIEND','ONLINE']],mx=8,my=30,mw=152,mh=46,gap=4;
 T.forEach(([k,t,sub,tag],i)=>{const y=my+i*(mh+gap),on=HSEL===k;btns.push({x:mx,y,w:mw,h:mh,fn:()=>hsPick(k)});
  for(let r=0;r<mh;r++){const ww=mw-Math.round(r/mh*8);if(on)rect(mx,y+r,ww,1,'#fff');else{rect(mx,y+r,ww,1,'rgba(8,4,6,.78)')}}
  if(!on)rect(mx,y,3,mh,ac);
  txt(t,mx+10,y+9,on?'#14110a':'#fff',2,'l',on);txt(sub,mx+10,y+30,on?'#5a4a4e':'#9d8f93',1,'l',true);
  if(tag){const w2=tw(tag,1)+6;rect(mx+mw-w2-14,y+5,w2,9,on?ac:'rgba(255,255,255,.15)');txt(tag,mx+mw-w2/2-14,y+6,on?ink:'#fff',1,'c',true)}});
 /* right: the selected tab's preview */
 const px=170,py=30,pw=W-px-8,ph=H-py-10;rect(px,py,pw,ph,'rgba(8,4,6,.88)');rect(px,py,pw,3,'#fff');
 let HB=14;const head=(a,b)=>{txt(a,px+12,py+11,'#fff',2,'l');if(b)txt(b,px+pw-10,py+HB,'#9d8f93',1,'r',true)},cta=(label,fn,x,w,c)=>btn(x,py+ph-36,w,28,label,fn,{c:c||ac,tc:c?'#cfc2c6':ink}),line=py+ph-44;
 const chips=y=>{txt('DIFFICULTY',px+12,y,'#9d8f93',1,'l',true);LVL.forEach((q,i)=>{const on=CFG.lvl===i;btn(px+12+i*58,y+10,54,16,q.n,()=>setLvl(i),{c:on?ac:'#2a2a33',tc:on?ink:'#9d8f93'})})};
 const ovr=teamOvr();
 if(HSEL==='qm'){head('QUICK MATCH','ONE GAME - NO SEASON');
  hsTeamBox(sa?CFG.school:(tm.n||'MY TEAM'),tm.s,px+66,py+62,ovr,'BEST LINEUP - OVR '+ovr);txt('VS',px+pw/2,py+54,'#ffffff90',3,'c',true);
  rect(px+pw-100,py+43,68,38,'#000');rect(px+pw-99,py+44,66,36,'#1c2230');txt('?',px+pw-66,py+52,'#7d8aa3',3,'c',true);txt('ANY SCHOOL',px+pw-66,py+88,'#fff',1,'c');txt('RANDOM OPPONENT',px+pw-66,py+98,'#9fb7a0',1,'c',true);
  chips(py+118);cta('PLAY NOW',()=>qmGo('cards'),px+12,150);cta('PICK SCHOOL',()=>{if(!schoolList().length)return;QMP=true;TS.pf=false;TS.back='home';SCR='pick'},px+170,pw-182,'#2a2a33')}
 else if(HSEL==='vs'){head('1V1','ONLINE - DRIVE BY DRIVE');
  hsTeamBox(tm.n||'YOU',tm.s,px+66,py+62,ovr,'YOU - OVR '+ovr);txt('VS',px+pw/2,py+54,'#ffffff90',3,'c',true);
  rect(px+pw-100,py+43,68,38,'#000');rect(px+pw-99,py+44,66,36,'#1c2230');txt('?',px+pw-66,py+52,'#7d8aa3',3,'c',true);txt('YOUR FRIEND',px+pw-66,py+88,'#fff',1,'c');txt('JOINS WITH A CODE',px+pw-66,py+98,'#9fb7a0',1,'c',true);
  txt('CREATE A GAME AND SEND THE CODE,',px+12,py+122,'#9d8f93',1,'l',true);txt('OR ENTER YOURS TO JOIN',px+12,py+134,'#9d8f93',1,'l',true);cta('PLAY A FRIEND',()=>{setMode('cards');SCR='v1'},px+12,pw-24)}
 else if(sa&&HSEL==='mt'){head('ONLINE MODE','YOUR PACKED CARDS');txt('LOG IN TO PLAY WITH THE CARDS',px+12,py+50,'#cfc2c6',1,'l',true);txt('YOU PACKED IN THE APP',px+12,py+62,'#cfc2c6',1,'l',true);cta('LOG IN',()=>{location.href='https://varsityfantasy.com/?vbapp=1'},px+12,pw-24)}
 else{/* MY TEAM / MY SCHOOL: season panel */
  const sch=HSEL==='ms';HB=sch?5:14;const live=SS&&SS.sl&&!SS.done&&SS.res.some(r=>!r.bye),over=SS&&SS.done,nx=!over&&SS&&SS.sl?SS.sl.findIndex((q,i)=>i>=SS.res.length&&!q.bye):-1,opp=nx>=0?SS.sl[nx].o:null;
  head(sch?SHORT(CFG.school||'MY SCHOOL',16):'MY TEAM',SS&&SS.wd?SS.wd.yr+' SEASON'+(live?' - '+ssLab(ssIdx()):''):'NEW SEASON');
  hsTeamBox(tm.n||'MY TEAM',tm.s,px+58,py+62,ovr,'OVR '+ovr+(live?'  '+ssWins()+'-'+ssLoss():''));
  txt(live?(SS.sl[nx]&&SS.sl[nx].h===false?'AWAY':'HOME'):'',px+pw/2,py+34,'#9d8f93',1,'c',true);txt('VS',px+pw/2,py+54,'#ffffff90',3,'c',true);
  if(opp)hsTeamBox(opp.n,opp.s||opp.n,px+pw-58,py+62,opp.ov,'OVR '+Math.round(opp.ov||0));else hsTeamBox(over?(SS.champ?'CHAMPIONS':'SEASON OVER'):'FIRST OPPONENT',null,px+pw-58,py+62,0,null);
  if(SS&&SS.sl&&!over||over)hsRoad(px+12,py+112,pw-24);
  if(!SS||!SS.sl||(SS&&!SS.res.some(r=>!r.bye)&&!SS.lk))chips(py+130);
  const go=SS&&SS.done&&SS.wd&&SS.wd.nx?'OFFSEASON':live?'CONTINUE SEASON':over?'NEW SEASON':'START SEASON';
  cta(go,seasonGo,px+12,sch?pw-24:pw-96);if(!sch)cta('LINEUP',()=>{SCR='title'},px+pw-76,64,'#2a2a33');
  if(sch)btn(px+pw-92,py+17,84,10,'',()=>{TS.pf=true;setMode('school');SCR='pick'},{c:'#2a2a33'}),txt('CHANGE SCHOOL',px+pw-50,py+18,'#cfc2c6',1,'c',true)}
}
function ssInfoFor(id){return hsInfo(SSALL[id])}
/* ---------- 1v1: drive by drive against a friend ---------- */
const NETV={role:'',code:'',ch:null,bc:null,sb:null,st:'',err:'',last:0,opp:null,tm:0},SB_URL='https://urdkamhsdjhzhrjwzyoq.supabase.co',SB_KEY='sb_publishable_Kwc2VdtM1AbcKB7xgsOhlw_KOw02EOb';
const VQ=new URLSearchParams(location.search),LOCALNET=VQ.get('local')==='1';
function vHello(){let tp=[],ov=0;try{const L=viMap(fullPool());tp=viTop3(L).map(p=>({key:viKey(p)||p.key||'',n:p.n,sc:p.sc||'',o:Math.round(p.o),slot:p.slot||''}));ov=viOvr(L)}catch(_){}
 return{n:String(CFG.team.n||'MY TEAM').slice(0,14),s:CFG.team.s||'',c1:CFG.team.c1,c2:CFG.team.c2,df:Math.round(CFG.ros.df||64),tp,ov}}   /* owner Dec 15: tp/ov = my 3 best players and team OVR, for the friend's matchup screen */
function vTx(o){try{if(NETV.bc)NETV.bc.postMessage(o);else if(NETV.ch)NETV.ch.send({type:'broadcast',event:'v',payload:o})}catch(_){}}
function vClose(){clearInterval(NETV.tm);clearInterval(NETV.sp);try{if(NETV.bc)NETV.bc.close()}catch(_){}try{if(NETV.sb&&NETV.ch)NETV.sb.removeChannel(NETV.ch)}catch(_){}Object.assign(NETV,{bc:null,ch:null,sb:null,st:'',err:'',opp:null,rdy:null,role:''})}
async function vLib(){if(window.supabase&&window.supabase.createClient)return true;
 for(const u of ['../../vendor/supabase.min.js','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js']){
  const ok=await new Promise(r=>{const x=document.createElement('script');x.src=u;x.onload=()=>r(true);x.onerror=()=>r(false);document.head.appendChild(x)});if(ok&&window.supabase&&window.supabase.createClient)return true}return false}
async function vOpen(role,code){vClose();Object.assign(NETV,{role,code,st:'connecting',err:'',last:performance.now()});
 if(LOCALNET){NETV.bc=new BroadcastChannel('vb-room-'+code);NETV.bc.onmessage=e=>vMsg(e.data);NETV.st='waiting';if(role==='guest')vTx({k:'join',h:vHello()});return}
 if(!await vLib()){NETV.err='COULD NOT LOAD THE ONLINE LIBRARY. CHECK YOUR CONNECTION.';NETV.st='error';return}
 try{const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:20}}});NETV.sb=sb;
  const ch=sb.channel('vb-room-'+code,{config:{broadcast:{self:false,ack:false}}});NETV.ch=ch;
  ch.on('broadcast',{event:'v'},({payload})=>{if(payload)vMsg(payload)}).subscribe(s=>{if(s==='SUBSCRIBED'){NETV.st='waiting';if(role==='guest')vTx({k:'join',h:vHello()})}else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'){NETV.err='COULD NOT REACH THE ONLINE SERVER. TRY AGAIN.';NETV.st='error'}})}
 catch(e){NETV.err='COULD NOT CONNECT.';NETV.st='error'}
 if(role==='guest')setTimeout(()=>{if(NETV.st==='waiting'&&!NETV.opp){NETV.err='NO GAME FOUND WITH THAT CODE';NETV.st='error'}},12000)}
function vMsg(m){NETV.last=performance.now();
 if(m.k==='join'&&NETV.role==='host'&&!NETV.opp){NETV.opp=m.h;const first=Math.random()<.5?'host':'guest';vTx({k:'start',h:vHello(),first});startVersus(first)}
 else if(m.k==='start'&&NETV.role==='guest'&&!NETV.opp){NETV.opp=m.h;startVersus(m.first)}
 else if(!G||!G.vs)return;
 else if(m.k==='st'){G.vs.st=m}
 else if(m.k==='sp'){G.vs.sp=spIn(m,G.vs.sp);camT=clamp(FL-m.cam-W,0,FL-W)}
 else if(m.k==='ho')vsReceive(m);
 else if(m.k==='half'){vsSync(m);vsHalf(false)}
 else if(m.k==='end'){vsSync(m);G.vs.fin=1;G.over=true;toFinal()}
 else if(m.k==='bye')G.vs.gone=true;
 if(NETV.rdy&&(m.k==='rdy'||m.r)&&!NETV.rdy.opp){NETV.rdy.opp=1;vsGo()}}
function vsSync(m){G.score=[m.sc[1],m.sc[0]];G.q=m.q;G.clock=m.clock;G.gap=0}
function startVersus(first){const h=NETV.opp;SCR='game';NETV.rdy={me:0,opp:0};resetGame({opp:{n:h.n,s:h.s,c1:h.c1,c2:h.c2,tp:h.tp,ov:h.ov},nokick:true});
 G.oppO=clamp(Math.round(h.df||64),40,99);G.vs={role:NETV.role,first,hasBall:first===NETV.role,st:null,gone:false,fin:0};
 if(!G.vs.hasBall){G.phase='wait';P=null}
 if(!GI)NETV.rdy.me=1;   /* no intro on this side (video not loaded, reduced motion): ready straight away */
 clearInterval(NETV.tm);clearInterval(NETV.sp);NETV.last=performance.now();
 NETV.sp=setInterval(spSend,100);
 NETV.tm=setInterval(()=>{if(!G||!G.vs){clearInterval(NETV.tm);return}
  if(G.vs.hasBall&&G.phase!=='final')vTx({k:'st',d:G.down,tg:Math.max(1,Math.round((G.fd-G.los)/YD)),l:Math.round((G.los-EZ)/YD),q:G.q,clock:Math.round(G.clock),sc:G.score.slice(),ph:G.phase,r:NETV.rdy&&NETV.rdy.me});else vTx({k:'ping',r:NETV.rdy&&NETV.rdy.me});
  if(performance.now()-NETV.last>25000&&!G.vs.gone&&G.phase!=='final')G.vs.gone=true},1000)}
/* my drive is over: tell the friend where they get the ball, then wait */
function vsHandoff(yl,why){
 if(G.over)return toFinal();
 if(G.half){G.half=false;return vsHalf(true)}
 const t=why==='KICKOFF'?'kick':why==='PUNT'?'punt':'ball';
 vTx({k:'ho',t,yl:Math.round(yl),sc:G.score.slice(),q:G.q,clock:Math.round(G.clock)});
 G.vs.hasBall=false;G.vs.st=null;G.phase='wait';P=null;G.msg=null}
function vsReceive(m){vsSync(m);const v=G.vs;v.hasBall=true;v.st=null;G.turnover=null;G.afterTd=false;G.twoPt=false;
 if(m.t==='kick'){if(Math.random()<.14){G.los=EZ+25*YD;setFD();toSelect()}else startReturn({k:'kick',yl:Math.round(rnd(0,9))})}
 else if(m.t==='punt')startReturn({k:'punt',yl:clamp(m.yl,3,60)});
 else{G.los=EZ+clamp(m.yl,1,99)*YD;setFD();toSelect()}}
/* halftime for both: whoever did not take the opening kickoff gets the ball at their 25 */
function vsHalf(send){if(send){G.half=false;G.q=3;G.clock=CFG.ql;G.aud=3;vTx({k:'half',sc:G.score.slice(),q:3,clock:Math.round(G.clock)})}
 G.aud=3;G.phase='banner';G.banner='HALFTIME';G.sub=TEAMS[0].n+' '+G.score[0]+'  '+TEAMS[1].n+' '+G.score[1];P=null;
 G.next=()=>{const v=G.vs;v.hasBall=v.role!==v.first;if(v.hasBall){G.los=EZ+25*YD;setFD();toSelect()}else{G.phase='wait';P=null}}}
/* SPECTATE (owner Dec 1): the player waiting for the ball watches the friend's drive live. The friend's game sends ~10 snapshots a second
   (every player, the ball, LOS and first-down line, camera); the watcher mirrors the field (x -> FL-x, sides swapped) so the friend attacks toward the watcher's own end zone. */
function spBall(){const S=G.pl;if(!S)return null;
 if(S.ball&&!S.ball.done){const b=S.ball;return[Math.round(b.x),Math.round(b.y),Math.round(b.z||0),Math.round(Math.atan2(b.ty-b.fy,b.tx-b.fx)*.6*100)/100]}
 if(S.ball&&S.ball.drop)return[Math.round(S.ball.x),Math.round(S.ball.y)-1,0,.3];
 if(S.tos)return[Math.round(S.tos.x),Math.round(S.tos.y),Math.round(S.tos.z||0),Math.round(S.tos.t*14*100)/100];
 if(!S.carrier&&!S.thrown&&P&&P.qb){const sn=S.t>=S.snapT||S.sg;return[Math.round(sn?P.qb.x:G.los-3),Math.round(sn?P.qb.y:CY)-3,0,0]}
 return null}
function spSend(){if(!G||!G.vs||!G.vs.hasBall||!P||!P.all||!['presnap','play','result'].includes(G.phase)||G.pl&&G.pl.ko)return;
 const r=n=>Math.round((n||0)*10)/10;
 vTx({k:'sp',los:Math.round(G.los),fd:Math.round(G.fd),ph:G.phase,cam:Math.round(camX),b:spBall(),
  p:P.all.map(q=>[q.role,q.side,r(q.x),r(q.y),q.f||1,r(q.vx),r(q.vy),r(q.air),q.pose||0,q.ball?1:0,q.down?1:0,q.dive?1:0,q.trip?1:0,r(q.rot),r(q.dcT),q.kneel?1:0])})}
function spIn(m,old){const o=old&&old.p&&old.p.length===m.p.length?old.p:null;
 const p=m.p.map((a,i)=>{const t={role:a[0],side:1-a[1],tx:FL-a[2],ty:a[3],f:-a[4],vx:-a[5],vy:a[6],air:a[7],pose:a[8],ball:!!a[9],down:!!a[10],dive:!!a[11],trip:!!a[12],rot:-a[13],dcT:a[14],kneel:!!a[15],skin:SKIN[i%SKIN.length],ph:o?o[i].ph:i*1.7};
  if(o&&Math.abs(o[i].x-t.tx)<70&&Math.abs(o[i].y-t.ty)<70){t.x=o[i].x;t.y=o[i].y}else{t.x=t.tx;t.y=t.ty}return t});
 return{t:performance.now(),los:FL-m.los,fd:FL-m.fd,ph:m.ph,p,b:m.b?[FL-m.b[0],m.b[1],m.b[2],-m.b[3]]:null}}
function spV(){const v=G&&G.vs&&G.vs.sp;return v&&G.phase==='wait'&&performance.now()-v.t<900?v:null}
function drawSpec(v){
 for(const q of v.p){q.x+=(q.tx-q.x)*.35;q.y+=(q.ty-q.y)*.35;if(Math.hypot(q.vx,q.vy)>8)q.ph+=.08}
 [...v.p].sort((a,b)=>a.y-b.y).forEach(q=>drawPlayer(q));
 if(v.b){const x=Math.round(v.b[0]-camX),y=Math.round(FT+v.b[1]);rect(x-4,y-1,8,3,'rgba(0,0,0,.35)');fball(x,y-Math.round(v.b[2]),v.b[3])}}
function drawWait(){const v=G.vs,s=v&&v.st;
 if(spV()){rect(0,14,W,22,'rgba(0,0,0,.55)');txt('WATCHING '+TEAMS[1].n.slice(0,12)+' DRIVE',W/2,18,'#ffd23f',1,'c');
  if(s)txt(ordn(s.d)+' & '+s.tg+'  '+(s.l>50?'OPP '+(100-s.l):'OWN '+s.l),W/2,28,'#fff',1,'c');return}
 rect(0,14,W,H-14,'rgba(0,0,0,.78)');txt(TEAMS[1].n.slice(0,14)+' HAVE THE BALL',W/2,30,'#ffd23f',2,'c');
 txt('YOUR FRIEND IS ON OFFENSE',W/2,56,'#cfe8cf',1,'c');
 if(s){const q=s.q===5?'OT':['','1ST','2ND','3RD','4TH'][s.q]+' QTR',m=Math.floor(s.clock/60),sec=Math.floor(s.clock%60);
  txt(ordn(s.d)+' & '+s.tg+' · BALL ON THEIR '+(s.l>50?'OPP '+(100-s.l):'OWN '+s.l),W/2,80,'#fff',1,'c');
  rect(60,100,360,10,'#0b0f18');rect(60,100,Math.round(360*clamp(s.l/100,0,1)),10,'#ff8b5a');rect(59,98,2,14,'#fff');rect(419,98,2,14,'#fff');txt('THEIR GOAL',60,114,'#7f9a80',1,'l',true);txt('YOUR GOAL',420,114,'#7f9a80',1,'r',true);
  txt(q+' '+m+':'+('0'+sec).slice(-2),W/2,134,'#9fb7a0',1,'c')}
 else txt('WAITING FOR THEIR NEXT PLAY...',W/2,92,'#9fb7a0',1,'c');
 txt(TEAMS[0].n.slice(0,10)+' '+G.score[0]+'   '+TEAMS[1].n.slice(0,10)+' '+G.score[1],W/2,166,'#fff',1,'c')}
function drawGone(){rect(0,0,W,H,'rgba(0,0,0,.8)');btns=[];txt('YOUR FRIEND LEFT THE GAME',W/2,92,'#ff8b5a',2,'c');btn(W/2-50,130,100,20,'BACK',()=>{vClose();SCR='home';G=null},{c:'#f2c230'})}
function bgV(){bgPlain()}
function drawV1(){bgHero();rect(0,92,W,H-92,'rgba(0,0,0,.18)');teamBanner('ONLINE 1V1 / VS A FRIEND');
 const px=60,py=98,pw=360,ph=146;panel(px,py,pw,ph,'rgba(8,13,24,.94)');rect(px,py,pw,15,'#22314a');rect(px,py,pw,1,'#3a4d6e');rect(px,py+15,pw,1,'#000');rect(px,py+16,pw,1,'#f2c230');
 txt('PLAY A FRIEND',px+7,py+4,'#f2c230',1,'l');txt('TAKE TURNS ON OFFENSE',px+pw-7,py+4,'#7d8aa3',1,'r',true);
 tile(px+20,py+28,150,74,'#5fd38a',()=>{const c=String(Math.floor(1000+Math.random()*9000));SCR='v1host';vOpen('host',c)},[[PX.plus,'#fff7c8']],'CREATE GAME','GET A CODE');
 tile(px+pw-170,py+28,150,74,'#5fb4ff',()=>{NETV.code='';NETV.err='';SCR='v1join'},[[PX.key,'#fff7c8']],'JOIN GAME','ENTER A CODE');
 btn(px+pw/2-50,py+116,100,16,'EDIT LINEUP',()=>luOpen('v1'),{c:'#3d4b3f',tc:'#e8f0e8'})}
function drawV1Host(){bgV();btn(4,4,36,14,'BACK',()=>{vClose();SCR='v1'},{c:'#4a5a4c',tc:'#cfe8cf'});txt('CREATE GAME',W/2,8,'#f2c230',1,'c');
 txt('YOUR GAME CODE',W/2,50,'#9fb7a0',1,'c');txt(NETV.code,W/2,70,'#ffd23f',5,'c');
 if(NETV.st==='error')txt(NETV.err,W/2,130,'#ff8b5a',1,'c');else txt('WAITING FOR YOUR FRIEND'+'...'.slice(0,Math.floor(tNow*2)%4),W/2,130,'#cfe8cf',1,'c');
 txt('YOUR FRIEND TAPS 1V1, THEN JOIN GAME, AND ENTERS THE CODE',W/2,160,'#7f9a80',1,'c',true);
 btn(W/2-60,184,120,16,'COPY INVITE LINK',()=>{try{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('room',NETV.code);if(LOCALNET)u.searchParams.set('local','1');navigator.clipboard.writeText(u.toString())}catch(_){}},{c:'#4a5a4c',tc:'#cfe8cf'})}
function drawV1Join(){bgV();btn(4,4,36,14,'BACK',()=>{vClose();SCR='v1'},{c:'#4a5a4c',tc:'#cfe8cf'});txt('JOIN GAME',W/2,8,'#f2c230',1,'c');
 const c=NETV.code||'';txt('TYPE YOUR FRIEND\'S CODE',W/2,30,'#9fb7a0',1,'c');
 for(let i=0;i<4;i++){rect(W/2-100+i*52,44,44,34,'#000');rect(W/2-99+i*52,45,42,32,'#10201a');txt(c[i]||'',W/2-78+i*52,52,'#ffd23f',3,'c')}
 const keys=['1','2','3','4','5','6','7','8','9','DEL','0','GO'];
 keys.forEach((k,i)=>{const x=W/2-90+(i%3)*62,y=92+Math.floor(i/3)*26;
  btn(x,y,56,22,k,()=>{if(k==='DEL'){NETV.code=c.slice(0,-1)}else if(k==='GO'){if(c.length===4){NETV.err='';vOpen('guest',c)}}else if(c.length<4){NETV.code=c+k}},{c:k==='GO'?(c.length===4?'#7dff7d':'#4a5a4c'):k==='DEL'?'#ff8b5a':'#9fd8ff'})});
 if(NETV.st==='waiting'&&NETV.role==='guest')txt('LOOKING FOR THE GAME...',W-8,24,'#cfe8cf',1,'r');
 if(NETV.err)txt(NETV.err,W/2,H-8,'#ff8b5a',1,'c',true)}
addEventListener('keydown',e=>{if(G||SCR!=='v1join')return;const k=e.key;if(/^[0-9]$/.test(k)&&(NETV.code||'').length<4)NETV.code=(NETV.code||'')+k;else if(k==='Backspace')NETV.code=(NETV.code||'').slice(0,-1);else if(k==='Enter'&&(NETV.code||'').length===4)vOpen('guest',NETV.code)});

/* ---------- mode pages: pixel-art menus (title for My Team / My School, and the 1v1 lobby) ---------- */
const PX={bolt:['...###','..###.','.###..','######','..###.','.###..','###...','##....'],
 cup:['#########','#.#####.#','#.#####.#','.#######.','..#####..','...###...','....#....','..#####..','..#####..'],
 ball:['...####...','.########.','##########','##########','##########','.########.','...####...'],
 lace:['..........','..........','...#.#.#..','..######..','...#.#.#..','..........','..........'],
 star:['...#...','...#...','#######','.#####.','..###..','.##.##.','#.....#'],
 plus:['..##..','..##..','######','######','..##..','..##..'],
 key:['.###......','#...#.....','#...######','#...#.#.#.','.###......']};
const GSTAR=['........#........','.......###.......','......#####......','#################','.###############.','...###########...','....#########....','...#####.#####...','..####.....####..','..##.........##..'],
 GSTAR_HI=['........#........','.......#.#.......','.................','.######...######.'];
function pxi(m,x,y,s,c){g.fillStyle=c;m.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]==='#')g.fillRect(Math.round(x+i*s),Math.round(y+j*s),s,s)})}
function pxw(m,s){return m[0].length*s}
/* chunky 3D tile button with a pixel icon; sinks while pressed */
function tile(x,y,w,h,c,fn,icons,label,sub,tc){btns.push({x,y,w,h,fn});tc=tc||'#14110a';
 const down=ptr.down&&ptr.hitb&&ptr.hitb.x===x&&ptr.hitb.y===y,d=down?2:0;
 rect(x-1,y-1,w+2,h+2,'#000');rect(x,y+h-4,w,4,sh(c,-.45));rect(x,y+d,w,h-4,c);rect(x,y+d,w,2,sh(c,.5));rect(x,y+d+2,2,h-8,sh(c,.25));rect(x+w-2,y+d+2,2,h-8,sh(c,-.15));
 rect(x-1,y-1,2,2,'#000');rect(x+w-1,y-1,2,2,'#000');rect(x-1,y+h-1,2,2,'#000');rect(x+w-1,y+h-1,2,2,'#000');
 if(icons){const s=h>=70?3:2,iw=pxw(icons[0][0],s),ih=icons[0][0].length*s,top=y+d+4,bot=y+d+h-(sub?27:19),ix=x+w/2-iw/2,iy=Math.round(top+(bot-top-ih)/2);icons.forEach(([m,col],k)=>{if(k===0)pxi(m,ix+1,iy+1,s,'rgba(0,0,0,.35)');pxi(m,ix,iy,s,col)})}
 txt(label,x+w/2,y+d+h-(sub?24:16),tc,1,'c',true);if(sub)txt(sub,x+w/2,y+d+h-14,sh(c,-.55),1,'c',true)}
/* the team banner (pennant in team colours) and the OVR shield */
function teamBanner(tag){
 const sch=CFG.mode==='school',nm=sch?CFG.school:(CFG.team.s||CFG.team.n),c1=CFG.team.c1||'#1d4ed8',c2=CFG.team.c2||'#fff',ink=lum(c1)>150?'#111':'#fff';
 btn(6,10,32,22,'',()=>{vClose();SCR='home'},{c:'#3d4b3f'});pxi(['...##','..##.','.##..','##...','.##..','..##.','...##'],17,13,2,'#000');pxi(['...##','..##.','.##..','##...','.##..','..##.','...##'],16,12,2,'#e8f0e8');
 const x=46,y=5,w=292,h=34;rect(x-1,y-1,w+10,h+2,'#000');rect(x,y,w,h,c1);rect(x,y,w,2,sh(c1,.35));rect(x,y+h-3,w,3,sh(c1,-.35));
 for(let k=0;k<h/2;k++){rect(x+w+Math.floor(k/2.2),y+k,8-Math.floor(k/2.2),1,c1);rect(x+w+Math.floor(k/2.2),y+h-1-k,8-Math.floor(k/2.2),1,c1)}
 const has=lgKey(nm);if(has){rect(x+5,y+4,26,26,'#000');rect(x+6,y+5,24,24,'#fff');lgo(nm,x+6,y+5,24)}
 const tx=has?x+38:x+10,full=String(sch?CFG.school:(CFG.team.s||CFG.team.n)).toUpperCase(),max=Math.floor((w-(tx-x)-8)/12);
 txt(full.length>max?full.slice(0,max):full,tx,y+6,ink,2,'l');txt(tag,tx,y+24,lum(c1)>150?'#3a3a3a':(Math.abs(lum(c2)-lum(c1))>60?c2:'#f2c230'),1,'l',true);
 /* shield */
 const sx=W-58,sy=3,sw=50;const ovr=teamOvr();
 for(let r=0;r<46;r++){const ins=r<32?0:Math.round((r-32)*1.75),c=r<2?'#fff3b0':r>42?'#9a6a0c':'#f2c230';rect(sx+ins-1,sy+r,sw-2*ins+2,1,'#000');if(sw-2*ins>2)rect(sx+ins,sy+r,sw-2*ins,1,c)}
 rect(sx,sy-1,sw,1,'#000');rect(sx+3,sy+3,sw-6,1,'#c9930f');txt('OVR',sx+sw/2,sy+6,'#5a3d05',1,'c',true);txt(String(ovr),sx+sw/2,sy+16,'#1a1205',3,'c',true)}
