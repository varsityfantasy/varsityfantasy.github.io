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
function hsPick(k){HSEL=k;if(HM)HM.dirty=1;if(k==='mt'){setMode('cards');ssLoad()}else if(k==='ms'){if(!CFG.school&&schoolList().length)CFG.school=schoolList()[0];setMode('school');ssLoad()}}
function seasonGo(){if(SS&&SS.done&&SS.wd&&SS.wd.nx){SCR='offs';return}const nw=!SS||!SS.sl||SS.done||!SS.res.some(x=>!x.bye);if(nw){ssNew();SS.lvl=CFG.lvl;SS.lk=true;ssSave()}SCR='season'}
/* the home screen is a smooth HTML layer over the canvas (owner Dec 18: modern look, not pixel art) */
let HM=null;
const hmEsc=v=>String(v==null?'':v).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[x]);
const HM_CSS=`@font-face{font-family:'HMB';font-weight:700;src:url(../../fonts/barlow-condensed-latin-700-normal.woff2) format('woff2')}@font-face{font-family:'HMB';font-weight:900;font-style:italic;src:url(../../fonts/barlow-condensed-latin-900-italic.woff2) format('woff2')}
#hm{position:fixed;inset:0;z-index:20;overflow:hidden;font-family:'HMB','Barlow Condensed','Arial Narrow',Impact,sans-serif;color:#fff;text-transform:uppercase;user-select:none;-webkit-user-select:none;touch-action:manipulation}
#hm .st{position:absolute;left:50%;top:50%;width:1280px;height:720px;transform-origin:center}#hm *{box-sizing:border-box}
#hm .it{font-weight:900;font-style:italic}#hm [data-a]{cursor:pointer}
#hm .top{position:absolute;left:0;right:0;top:0;height:64px;background:#0b0508;display:flex;align-items:center;padding:0 40px;font-size:24px;letter-spacing:.06em}
#hm .top .lg{font-size:32px;display:flex}#hm .top .lg b{background:#fff;color:#0b0508;padding:4px 12px 2px}#hm .top .lg i{padding:4px 12px 2px;font-style:italic}
#hm .set{margin-left:auto;color:#cfc2c6;border:2px solid #ffffff40;padding:6px 18px 3px;font-weight:700}
#hm .tabs{position:absolute;left:56px;top:104px;width:430px;display:flex;flex-direction:column;gap:6px}
#hm .tab{position:relative;padding:15px 22px 12px;background:rgba(11,5,8,.78);border-left:6px solid var(--ac);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 100%,0 100%)}
#hm .tab .t{font-size:36px;line-height:1}#hm .tab .s{font-size:18px;margin-top:6px;color:#b3a4a8;letter-spacing:.04em;font-weight:700}
#hm .tab.on{background:#fff;color:#16050a;border-left:0;padding:20px 22px 16px}#hm .tab.on .t{font-size:50px}#hm .tab.on .s{color:#6b4a52}
#hm .tab em{position:absolute;right:34px;top:16px;font-style:normal;font-size:16px;letter-spacing:.08em;padding:5px 9px 3px;background:#ffffff22}#hm .tab.on em{background:var(--ac);color:var(--ink);top:22px}
#hm .pn{position:absolute;left:520px;top:104px;width:724px;height:540px;background:rgba(11,5,8,.9);border-top:6px solid #fff;padding:24px 30px}
#hm .hd{display:flex;justify-content:space-between;align-items:baseline}#hm .hd .t{font-size:38px}#hm .hd .r{font-size:20px;color:#b3a4a8;letter-spacing:.08em;font-weight:700}
#hm .vs{display:grid;grid-template-columns:200px 1fr 200px;align-items:center;margin-top:22px}
#hm .tm{text-align:center}#hm .tm img,#hm .tm .q{width:104px;height:104px;border-radius:50%;object-fit:contain;background:#f4f1e6;border:4px solid #ffffff30;margin:0 auto;display:block}
#hm .tm .q{background:transparent;border:4px dashed #ffffff60;font-size:70px;line-height:92px;color:#ffffff80;font-weight:900;font-style:italic}
#hm .tm .n{font-size:30px;line-height:.95;margin-top:10px}#hm .tm .m{font-size:17px;color:#b3a4a8;margin-top:5px;font-weight:700;letter-spacing:.05em}
#hm .mid{display:flex;flex-direction:column;gap:9px}#hm .ov{display:flex;justify-content:center;gap:22px;align-items:baseline}#hm .ov b{font-size:64px;line-height:1;font-weight:900;font-style:italic}#hm .ov b:last-child{color:#ffffffa0}#hm .ov span{font-size:17px;color:#b3a4a8;letter-spacing:.1em}
#hm .br{display:grid;grid-template-columns:30px 1fr 40px 1fr 30px;gap:8px;align-items:center;font-size:22px;font-weight:700}#hm .br i{font-style:normal;font-size:17px;color:#b3a4a8;text-align:center}#hm .br u{height:12px;background:#ffffff18;display:flex;text-decoration:none}#hm .br u s{background:#fff;display:block}#hm .br u:first-of-type{justify-content:flex-end}#hm .br b{text-align:right;font-weight:700}#hm .br b+*{}
#hm .rd{display:flex;align-items:center;margin-top:30px;padding-top:22px;border-top:1px solid #ffffff22}
#hm .rd div{height:38px;width:38px;border-radius:50%;display:grid;place-items:center;font-size:19px;font-weight:700;background:#1a2440;border:2px solid #ffffff30;flex:none}#hm .rd .w{background:#2bb673}#hm .rd .l{background:#d6384a}#hm .rd .by{background:#4a5568}#hm .rd .cu{width:48px;height:48px;background:#fff;color:#16050a;border:4px solid var(--ac);font-size:23px}#hm .rd hr{border:0;height:3px;flex:1;background:#ffffff40;margin:0}
#hm .ch{margin-top:30px;border-top:1px solid #ffffff22;padding-top:20px}#hm .ch p{margin:0 0 10px;font-size:18px;color:#b3a4a8;letter-spacing:.1em;font-weight:700}#hm .ch div{display:flex;gap:12px}
#hm .chip{font-size:26px;padding:11px 22px 8px;border:2px solid #ffffff50;color:#e8dde0;font-weight:900;font-style:italic}#hm .chip.on{background:#fff;color:#16050a;border-color:#fff}
#hm .cta{position:absolute;left:30px;right:30px;bottom:28px;height:72px;display:flex;gap:14px}#hm .cta>div{flex:1;background:#fff;color:#16050a;display:flex;align-items:center;justify-content:space-between;padding:0 28px;font-size:40px;font-weight:900;font-style:italic}#hm .cta>div.sc{flex:none;width:210px;background:transparent;color:#fff;border:2px solid #ffffff55;justify-content:center;font-size:30px}
#hm .tx{font-size:20px;color:#b3a4a8;letter-spacing:.05em;line-height:1.4;margin-top:26px;font-weight:700}
#hm .rl{margin-top:14px}#hm .rl div{display:grid;grid-template-columns:60px 1fr 60px;align-items:center;font-size:28px;padding:9px 0;border-bottom:1px solid #ffffff1c;font-weight:900;font-style:italic}#hm .rl span{font-size:19px;color:#b3a4a8;letter-spacing:.08em;font-weight:700;font-style:normal}#hm .rl b{text-align:right;font-weight:900}
#hm .chg{font-size:17px;color:#fff;letter-spacing:.08em;border:2px solid #ffffff55;padding:4px 12px 2px;font-weight:700}
#hm .fld{position:absolute;left:40px;top:96px;width:830px;height:590px;border-top:6px solid #fff;overflow:hidden}


#hm .pl{position:absolute;width:220px;margin-left:-110px;text-align:center;cursor:pointer}#hm .pl svg{width:104px;height:116px}
#hm .pl .nm{display:inline-block;white-space:nowrap;background:rgba(8,4,6,.82);padding:5px 10px 3px;font-size:21px;line-height:1;font-weight:900;font-style:italic;margin-top:2px}#hm .pl .ps{font-style:normal;font-size:14px;font-weight:700;letter-spacing:.08em;opacity:.65;margin-right:7px}#hm .pl .ov{position:absolute;left:50%;top:-4px;margin-left:30px;min-width:38px;height:38px;border-radius:19px;display:grid;place-items:center;font-size:23px;font-weight:900;font-style:italic;color:#14110a;border:3px solid #0b0508;padding:2px 4px 0}
#hm .side{position:absolute;left:896px;top:96px;width:344px;bottom:36px;background:rgba(11,5,8,.9);border-top:6px solid #fff;padding:22px 26px}
#hm .side .k{font-size:17px;letter-spacing:.1em;color:#b3a4a8;font-weight:700}#hm .side .big{font-size:84px;line-height:.9;font-weight:900;font-style:italic}
#hm .un{display:flex;gap:8px;margin:20px 0 6px}#hm .un span{flex:1;text-align:center;font-size:24px;padding:9px 0 6px;border:2px solid #ffffff50;font-weight:900;font-style:italic;color:#e8dde0}#hm .un span.on{background:#fff;color:#16050a;border-color:#fff}
#hm .bt{margin-top:12px;font-size:25px;padding:14px 12px 11px;border:2px solid #ffffff55;font-weight:900;font-style:italic}#hm .bt.pr{background:#fff;color:#16050a;border-color:#fff;margin-top:22px}`;
function hmLogo(n){const k=lgKey(n),u=k&&VBD&&VBD.logos[k];return u?`<img src="${u}" alt="">`:`<div class="q" style="font-size:54px">${hmEsc(String(n||'?')[0])}</div>`}
function hmTeam(n,s,m,q){return `<div class="tm">${q?'<div class="q">?</div>':hmLogo(s||n)}<div class="n it">${hmEsc(n)}</div><div class="m">${hmEsc(m)}</div></div>`}
function hmPos(P){const t=(f,k)=>{const a=P.filter(f).map(x=>x.o).sort((x,y)=>y-x).slice(0,k);return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0};
 return[['QB',t(x=>x.slot==='QB',1)],['RB',t(x=>x.slot==='RB',1)],['WR',t(x=>x.slot==='WR',3)],['DEF',t(x=>x.slot==='DL'||x.slot==='LB'||x.slot==='DB',6)]]}
function hmBars(a,b){return a.map(([l,v],i)=>{const w=b[i][1];return `<div class="br"><b>${v}</b><u><s style="width:${v}%;opacity:${v>=w?1:.55}"></s></u><i>${l}</i><u style="justify-content:flex-start"><s style="width:${w}%;opacity:${w>v?1:.55}"></s></u><span>${w}</span></div>`}).join('')}
function hmRoad(){const o=SS;if(!o||!o.sl)return'';const n=o.res.length;let h='<div class="rd">';for(let i=0;i<o.reg;i++){const r=o.res[i],cur=i===n&&!o.done;h+=(i?'<hr>':'')+`<div class="${cur?'cu':!r?'':r.bye?'by':r.me>r.op?'w':'l'}">${cur?i+1:!r?i+1:r.bye?'-':r.me>r.op?'W':'L'}</div>`}return h+'</div>'}
function homeHtml(){
 const sa=STANDALONE,tm=CFG.team||{},ovr=teamOvr(),mi=ssInfoFor('cards'),si=ssInfoFor('s:'+CFG.school),sch=HSEL==='ms';
 const T=[['qm','Quick match','One game, any school',''],['mt',sa?'Online mode':'My team',sa?'Your packed cards':mi?(mi.live?'Week '+(mi.n+1)+' next · '+mi.w+'-'+mi.l:mi.done?'Season over':'New season'):'New season',sa?'':'Season'],['ms','My school',(CFG.school||'86 real rosters')+(si&&si.live?' · '+si.w+'-'+si.l:''),''],['vs','1v1','Play a friend','Online']];
 let h=`<div class="st"><div class="top"><span class="lg it"><b>Varsity</b><i style="background:var(--ac);color:var(--ink)">Bowl</i></span><span class="set" data-a="settings">Settings</span></div><div class="tabs">`+T.map(([k,t,s,tag])=>`<div class="tab${HSEL===k?' on':''}" data-a="pick" data-v="${k}"><div class="t it">${t}</div><div class="s">${hmEsc(s)}</div>${tag?`<em>${tag}</em>`:''}</div>`).join('')+'</div><div class="pn">';
 const head=(t,r)=>`<div class="hd"><span class="t it">${hmEsc(t)}</span><span class="r">${r&&r.html?r.html:hmEsc(r||'')}</span></div>`,cta=(a,t,v,sec)=>`<div class="cta"><div data-a="${a}"${v!=null?` data-v="${v}"`:''}><span>${t}</span><span>&#9654;</span></div>${sec||''}</div>`,
 chips=`<div class="ch"><p>Difficulty</p><div>${LVL.map((q,i)=>`<span class="chip${CFG.lvl===i?' on':''}" data-a="lvl" data-v="${i}">${q.n}</span>`).join('')}</div></div>`,
 mine=hmTeam(tm.n||'My team',tm.s,'OVR '+ovr+(HSEL==='mt'||sch?'':''));
 if(HSEL==='qm')h+=head('Quick match','One game · no season')+`<div class="vs">${hmTeam(tm.n||'My team',tm.s,'Your best lineup · OVR '+ovr)}<div class="it" style="text-align:center;font-size:76px;color:#ffffff90">VS</div>${hmTeam('Any school',null,'Random opponent',1)}</div>`+chips+cta('qm','Play now',null,'<div class="sc" data-a="qmp">Pick school</div>');
 else if(HSEL==='vs')h+=head('1v1','Online · drive by drive')+`<div class="vs">${hmTeam(tm.n||'You',tm.s,'You · OVR '+ovr)}<div class="it" style="text-align:center;font-size:76px;color:#ffffff90">VS</div>${hmTeam('Your friend',null,'Joins with a code',1)}</div><div class="tx">Create a game and send the code, or enter a friend's code to join theirs.</div>`+cta('vs','Play a friend');
 else if(sa&&HSEL==='mt')h+=head('Online mode','Your packed cards')+`<div class="tx">Log in to play with the cards you packed in the app.</div>`+cta('login','Log in');
 else{const live=SS&&SS.sl&&!SS.done&&SS.res.some(r=>!r.bye),over=SS&&SS.done,nx=!over&&SS&&SS.sl?SS.sl.findIndex((q,i)=>i>=SS.res.length&&!q.bye):-1,opp=nx>=0?SS.sl[nx].o:null,fresh=!SS||!SS.sl||(!SS.res.some(r=>!r.bye)&&!SS.lk);
  const go=SS&&SS.done&&SS.wd&&SS.wd.nx?'Offseason':live?'Continue season':over?'New season':'Start season';
  h+=head(sch?(CFG.school||'My school'):'My team · '+(SS&&SS.wd?SS.wd.yr:'')+' season',sch?{html:'<span class="chg" data-a="chg">Change school</span>'}:live?'Week '+(nx+1)+' of '+SS.reg:'New season');
  const mp=hmPos(fullPool().filter(r=>!SPS.has(r.slot))),op=opp?hmPos(schoolPool(opp.s||opp.n)):null;
  h+=`<div class="vs">${hmTeam(tm.n||'My team',tm.s,(live?SS.sl[nx]&&SS.sl[nx].h===false?'Away · ':'Home · ':'')+(live?ssWins()+'-'+ssLoss():'OVR '+ovr))}<div class="mid"><div class="ov"><b>${ovr}</b><span>Team OVR</span><b>${opp?Math.round(opp.ov||0):'--'}</b></div>${op?hmBars(mp,op):''}</div>${opp?hmTeam(opp.n,opp.s||opp.n,'OVR '+Math.round(opp.ov||0)):hmTeam(over?(SS.champ?'Champions':'Season over'):'First opponent',null,'',1)}</div>`+hmRoad()+(fresh?chips:'')+cta('season',go,null,sch?'':'<div class="sc" data-a="lineup">Lineup</div>')}
 return h+'</div></div>'}
let LTU='Offense';
const LT_ROWS={Offense:[['TE','WR','ATH'],['QB'],['RB']],Line:[['OT','OG','C','OL']],Defense:[['DL'],['LB'],['DB']],Special:[['HC'],['K','KR','PR']]};
const LT_Y={Offense:[.27,.56,.84],Line:[.5],Defense:[.25,.54,.83],Special:[.3,.7]},LT_UN=['Offense','Line','Defense','Special'];
function hmJersey(c1,c2,lab){lab=String(lab);const dk=sh(c1,-.5),lt=sh(c1,.18),ink=lum(c1)>150?'#14110a':'#fff',cc=lum(c2)>20&&c2!==c1?c2:sh(c1,.55),fs=lab.length>2?28:lab.length>1?44:50;
 return `<svg viewBox="0 0 100 112"><ellipse cx="50" cy="108" rx="34" ry="4.5" fill="#000" opacity=".35"/><path d="M30 8 L9 20 L1 47 L18 53 L22 41 L22 104 L78 104 L78 41 L82 53 L99 47 L91 20 L70 8 Q60 20 50 20 Q40 20 30 8Z" fill="${c1}" stroke="${dk}" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 41 L22 104 L32 104 L32 44Z M78 41 L78 104 L68 104 L68 44Z" fill="${dk}" opacity=".38"/><path d="M30 8 L9 20 L12 27 Q30 22 38 12Z M70 8 L91 20 L88 27 Q70 22 62 12Z" fill="${lt}" opacity=".7"/><path d="M3 38 L19 44 L18 49 L2 43Z M5 28 L20 34 L19 38 L3 33Z M97 38 L81 44 L82 49 L98 43Z M95 28 L80 34 L81 38 L97 33Z" fill="${cc}"/><path d="M31 9 Q50 32 69 9" fill="none" stroke="${cc}" stroke-width="5"/><text x="50" y="82" text-anchor="middle" font-family="HMB,Barlow Condensed,Impact,sans-serif" font-weight="900" font-style="italic" font-size="${fs}" fill="${ink}" stroke="${dk}" stroke-width="3" paint-order="stroke">${lab}</text></svg>`}
let JN=0;const jnK=x=>String(x||'').trim().toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ');
function jnum(r){if(JN===0){JN=1;const e=document.createElement('script');e.src='../../jerseys.js';e.onload=()=>{JN=2;if(HM)HM.dirty=1};document.head.appendChild(e)}
 const J=JN===2&&window.JERSEYS&&JERSEYS.fb;return J&&J[jnK(r.n)+'|'+jnK(r.sc)]||''}   /* real jersey numbers (jerseys.js, same file the app uses) */
const ltCol=o=>o>=94?'#ff5a5f':o>=87?'#ffb02f':o>=80?'#b072ff':o>=73?'#4da3ff':'#9aa6bd';
function ltHtml(){
 const tm=CFG.team||{},c1=tm.c1||'#8d1230',c2=tm.c2||'#ffffff',R=lineupRows().filter(Boolean),ovr=teamOvr(),sch=CFG.mode==='school';
 const grp=r=>['QB','RB','WR','TE','ATH'].includes(r.slot)?'Offense':['OL','OT','OG','C'].includes(r.slot)?'Line':['DL','LB','DB'].includes(r.slot)?'Defense':'Special',U=R.filter(r=>grp(r)===LTU);
 const av=u=>{const a=R.filter(r=>grp(r)===u).map(r=>r.o);return a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0};
 const nameCol=lum(sh(c1,-.45))>150?'#14110a':'#fff',plate=sh(c1,-.45),W0=830,H0=590,T=44,tl=215,tr=615;
 const X=(t,l,r)=>l+(r-l)*t,rows=[];for(let i=0;i<10;i++){const f0=i/10,f1=(i+1)/10;rows.push(`<polygon points="${X(f0,tl,tr)},${T} ${X(f1,tl,tr)},${T} ${X(f1,0,W0)},${H0} ${X(f0,0,W0)},${H0}" fill="${i%2?'#1a6f37':'#15602d'}"/>`)}
 const yl=[];for(let i=1;i<7;i++){const y=T+(H0-T)*Math.pow(i/7,1.5),t=(y-T)/(H0-T);yl.push(`<line x1="${X(t,tl,0)}" y1="${y}" x2="${X(t,tr,W0)}" y2="${y}" stroke="#fff" stroke-opacity=".5" stroke-width="${1+i*.5}"/>`)}
 const lg=(()=>{const k=lgKey(tm.s),u=k&&VBD&&VBD.logos[k];return u?`<clipPath id="lc"><circle cx="415" cy="318" r="82"/></clipPath><ellipse cx="415" cy="326" rx="98" ry="36" fill="#000" opacity=".25"/><g transform="translate(415 318) scale(1 .62) translate(-415 -318)"><circle cx="415" cy="318" r="84" fill="#f4f1e6" opacity=".92"/><image href="${u}" x="335" y="238" width="160" height="160" clip-path="url(#lc)" preserveAspectRatio="xMidYMid meet"/></g>`:''})();
 const nm=String(tm.n||'').toUpperCase().slice(0,14);
 let f=`<div class="fld" style="border-top-color:${c1}"><svg viewBox="0 0 ${W0} ${H0}" width="${W0}" height="${H0}" style="position:absolute;left:0;top:0"><rect width="${W0}" height="${H0}" fill="#0c1a12"/><rect width="${W0}" height="${T}" fill="${plate}"/><text x="${W0/2}" y="33" text-anchor="middle" font-family="HMB,Barlow Condensed,Impact,sans-serif" font-weight="900" font-style="italic" font-size="34" letter-spacing="10" fill="${nameCol}">${hmEsc(nm)}</text>${rows.join('')}${yl.join('')}${LTU==='Special'?'':lg}</svg>`;
 LT_ROWS[LTU].forEach((row,i)=>{const y=LT_Y[LTU][i],P=U.filter(r=>row.includes(r.slot));if(LTU==='Line'){const R2=CFG.ros,o=['OT','OG','C','OG','OT'],en=[R2.ot[0],R2.og[0],R2.c,R2.og[1],R2.ot[1]];P.length=0;en.forEach((e,n)=>{const r=e&&!e.walk&&U.find(x=>x.key===e.key);if(r)P.push(Object.assign({},r,{slot:o[n]}))})}const k=.78+.3*y,fx=.58+.42*y;
  P.forEach((r,j)=>{const x=415+((j+1)/(P.length+1)*W0-415)*fx,nu=jnum(r);f+=`<div class="pl" data-a="pl" data-v="${hmEsc(r.key)}" style="left:${Math.round(x)}px;top:${Math.round(y*H0-84*k)}px;transform:scale(${k.toFixed(2)});transform-origin:50% 0">${hmJersey(c1,c2,nu||r.slot)}<div class="ov" style="background:${ltCol(r.o)}">${Math.round(r.o)}</div><div><span class="nm" style="background:${plate};color:${nameCol}"><i class="ps">${r.slot}</i>${hmEsc(String(r.n).trim().split(/\s+/).pop())}</span></div></div>`})});
 f+='</div>';
 const best=U.slice().sort((a,b)=>b.o-a.o)[0],bar=(u)=>{const v=av(u);return `<div style="margin-top:12px;opacity:${LTU===u?1:.55}"><div style="display:flex;justify-content:space-between;font-size:20px;font-weight:700;letter-spacing:.06em"><span>${u}</span><b>${v}</b></div><div style="height:10px;background:#ffffff18;margin-top:4px"><div style="height:10px;width:${v}%;background:${LTU===u?'var(--ac)':'#fff'}"></div></div></div>`};
 return `<div class="st"><div class="top" style="border-bottom:4px solid ${c1}"><span class="lg it"><b>Varsity</b><i style="background:var(--ac);color:var(--ink)">Bowl</i></span><span style="margin-left:30px;font-size:22px;color:#b3a4a8;letter-spacing:.08em;font-weight:700">${sch?'My school':'My team'} · Starting lineup</span><span class="set" data-a="back">Back</span></div>${f}
 <div class="side"><div style="display:flex;align-items:flex-end;gap:22px"><div><div class="k">Team OVR</div><div class="big">${ovr}</div></div><div style="padding-bottom:6px"><div class="k">Active</div><div class="it" style="font-size:36px;line-height:1">${R.length}<span style="color:#b3a4a8"> / ${luCap()}</span></div></div></div>
 <div style="margin-top:18px">${LT_UN.map(bar).join('')}</div>
 <div class="un">${LT_UN.map(u=>`<span class="${LTU===u?'on':''}" data-a="unit" data-v="${u}">${u}</span>`).join('')}</div>
 <div class="bt pr" data-a="edit">Edit lineup</div><div style="display:flex;gap:10px"><div class="bt" style="flex:1;text-align:center" data-a="fac">Facilities</div><div class="bt" style="flex:1;text-align:center" data-a="pbook">Playbook</div></div></div></div>`}
function homeShow(){
 if(!HM){const st=document.createElement('style');st.textContent=HM_CSS;document.head.appendChild(st);HM=document.createElement('div');HM.id='hm';document.body.appendChild(HM);
  HM.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;const k=a.dataset.a,v=a.dataset.v;if(/^rm/.test(k)){v1Tap(k,v);return}
   if(k==='pick')hsPick(v);else if(k==='lvl')setLvl(+v);else if(k==='qm')qmGo('cards');
   else if(k==='qmp'){if(!schoolList().length)return;QMP=true;TS.pf=false;TS.back='home';SCR='pick'}
   else if(k==='season')seasonGo();else if(k==='lineup')SCR='title';else if(k==='chg'){TS.pf=true;setMode('school');SCR='pick'}
   else if(k==='vs'){setMode('cards');SCR='v1'}else if(k==='back')SCR='home';else if(k==='unit')LTU=v;else if(k==='edit')luOpen('title');else if(k==='pl')luOpen('title',v);else if(k==='fac')SCR='fac';else if(k==='pbook'){PBV.back='title';SCR='pbook'}else if(k==='login')location.href='https://varsityfantasy.com/?vbapp=1';else if(k==='settings')SCR='settings';
   HM.dirty=1});
  addEventListener('resize',()=>{HM.dirty=1})}
 if(HM.m!==SCR){HM.m=SCR;HM.dirty=1}if(HM.style.display==='none'||HM.dirty!==0){HM.style.display='block';const tm=CFG.team||{},c1=tm.c1||'#8d1230',ac=lum(c1)<60?sh(c1,.4):lum(c1)>200?sh(c1,-.3):c1;
  HM.style.cssText+=`;--ac:${ac};--ink:${lum(ac)>120?'#14110a':'#fff'};background:${sh(c1,-.72)} repeating-linear-gradient(115deg,rgba(255,255,255,.045) 0 46px,transparent 46px 92px)`;
  HM.innerHTML=SCR==='title'?ltHtml():SCR==='v1room'?v1Html():homeHtml();fitStage(HM.querySelector('.st'),1280,720);HM.dirty=0;if(SCR==='v1room')v1Upd()}}
function homeHide(){if(HM&&HM.style.display!=='none'){HM.style.display='none';HM.dirty=1}}
function drawHome(){
 if(QMB){QMB=false;if(QMR){CFG.mode=QMR.mode;CFG.school=QMR.school;QMR=null}applyTeam()}/* quick match is over: back to your own team */
 v1Back();rect(0,0,W,H,'#0b0508');if(SCR!=='home')return;
 if(HSEL==null)HSEL=STANDALONE||CFG.mode==='school'?'ms':'mt';
 homeShow()}
function ssInfoFor(id){return hsInfo(SSALL[id])}
/* ---------- 1v1: drive by drive against a friend ---------- */
const NETV={role:'',code:'',ch:null,bc:null,sb:null,st:'',err:'',last:0,opp:null,tm:0},SB_URL='https://urdkamhsdjhzhrjwzyoq.supabase.co',SB_KEY='sb_publishable_Kwc2VdtM1AbcKB7xgsOhlw_KOw02EOb';
const VQ=new URLSearchParams(location.search),LOCALNET=VQ.get('local')==='1';
function vHello(){let tp=[],ov=0,ps=[];try{const L=viMap(fullPool().filter(r=>!SPS.has(r.slot)));tp=viTop3(L).map(p=>({key:viKey(p)||p.key||'',n:p.n,sc:p.sc||'',o:Math.round(p.o),slot:p.slot||''}));ov=viOvr(L);ps=hmPos(L).map(x=>x[1])}catch(_){}
 const n=String(CFG.team.n||'MY TEAM');return{n:n.slice(0,14),fn:String(CFG.mode==='school'?CFG.school:n).slice(0,48),pk:CFG.mode==='cards'?'cards':CFG.school,s:CFG.team.s||'',c1:CFG.team.c1,c2:CFG.team.c2,df:Math.round(CFG.ros.df||64),tp,ov,ps}}   /* owner Dec 15: tp/ov = my 3 best players and team OVR, for the friend's matchup screen */
function vTx(o){try{if(NETV.bc)NETV.bc.postMessage(o);else if(NETV.ch)NETV.ch.send({type:'broadcast',event:'v',payload:o})}catch(_){}}
function vClose(){clearInterval(NETV.tm);clearInterval(NETV.sp);try{if(NETV.bc)NETV.bc.close()}catch(_){}try{if(NETV.sb&&NETV.ch)NETV.sb.removeChannel(NETV.ch)}catch(_){}Object.assign(NETV,{bc:null,ch:null,sb:null,st:'',err:'',opp:null,rdy:null,role:'',id:'',gid:'',on:0,go:null,mr:false,or:false})}
async function vLib(){if(window.supabase&&window.supabase.createClient)return true;
 for(const u of ['../../vendor/supabase.min.js','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'].filter(u=>location.hostname!=='localhost'||!/^https:/.test(u))){
  const ok=await new Promise(r=>{const x=document.createElement('script');x.src=u;x.onload=()=>r(true);x.onerror=()=>r(false);document.head.appendChild(x)});if(ok&&window.supabase&&window.supabase.createClient)return true}return false}
async function vOpen(role,code){vClose();const id=Math.random().toString(36).slice(2,10);Object.assign(NETV,{role,code,id,st:'connecting',err:'',last:performance.now()});v1Me();
 if(LOCALNET){NETV.bc=new BroadcastChannel('vb-room-'+code);NETV.bc.onmessage=e=>vMsg(e.data);NETV.st='waiting';v1Send();v1Beat();return}
 if(!await vLib()){NETV.err='COULD NOT LOAD THE ONLINE LIBRARY. CHECK YOUR CONNECTION.';NETV.st='error';return}
 try{const sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:20}}});NETV.sb=sb;
  const ch=sb.channel('vb-room-'+code,{config:{broadcast:{self:false,ack:false}}});NETV.ch=ch;
  ch.on('broadcast',{event:'v'},({payload})=>{if(payload)vMsg(payload)}).subscribe(s=>{if(NETV.id!==id)return;if(s==='SUBSCRIBED'){NETV.st='waiting';v1Send();v1Beat()}else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'){NETV.err='COULD NOT REACH THE ONLINE SERVER. TRY AGAIN.';NETV.st='error'}})}
 catch(e){NETV.err='COULD NOT CONNECT.';NETV.st='error'}
 if(role==='guest')setTimeout(()=>{if(NETV.id===id&&NETV.st==='waiting'&&!NETV.opp){clearInterval(NETV.tm);NETV.err='NO GAME FOUND WITH THAT CODE';NETV.st='error'}},12000)}
function vMsg(m){if(m.k==='join'&&NETV.role==='host'&&NETV.gid&&m.id!==NETV.gid){if(m.id)vTx({k:'full',g:m.id});return}
 if(m.g&&NETV.role==='guest'&&m.g!==NETV.id)return;
 NETV.last=performance.now();
 if(m.k==='join'&&NETV.role==='host'){
  if(NETV.on){if(m.id&&NETV.go)vTx(NETV.go);return}   /* he never got the start message: send it again */
  if(!m.v){NETV.opp=v1Clean(m.h);v1Start();return}   /* a friend on an older version has no lobby: straight into the game */
  const nw=!NETV.gid;NETV.gid=m.id;NETV.opp=v1Clean(m.h);NETV.or=!!m.r;if(nw){v1Enter();v1Send()}else v1Upd();v1Try()}
 else if(m.k==='lb'&&NETV.role==='guest'){if(NETV.on)return;const nw=!NETV.opp;NETV.opp=v1Clean(m.h);NETV.or=!!m.r;if(nw)v1Enter();else v1Upd()}
 else if(m.k==='start'&&NETV.role==='guest'){if(NETV.on)return;NETV.opp=v1Clean(m.h);if(m.gp&&m.gp!==NETV.me.pk)v1Use(m.gp);startVersus(m.first)}
 else if(m.k==='full'&&NETV.role==='guest'&&!NETV.on)v1Out('THAT GAME ALREADY HAS TWO PLAYERS');
 else if(m.k==='bye'&&!NETV.on){if(NETV.role==='guest')v1Out('YOUR FRIEND LEFT');else if(m.id===NETV.gid)v1Lost()}
 else if(!G||!G.vs)return;
 else if(m.k==='st'){G.vs.st=m}
 else if(m.k==='sp'){G.vs.sp=spIn(m,G.vs.sp);camT=clamp(FL-m.cam-W,0,FL-W)}
 else if(m.k==='ho')vsReceive(m);
 else if(m.k==='half'){vsSync(m);vsHalf(false)}
 else if(m.k==='end'){vsSync(m);G.vs.fin=1;G.over=true;toFinal()}
 else if(m.k==='bye')G.vs.gone=true;
 if(NETV.rdy&&(m.k==='rdy'||m.r)&&!NETV.rdy.opp){NETV.rdy.opp=1;vsGo()}}
function vsSync(m){G.score=[m.sc[1],m.sc[0]];G.q=m.q;G.clock=m.clock;G.gap=0}
function startVersus(first){const h=NETV.opp;NETV.on=1;SCR='game';NETV.rdy={me:0,opp:0};resetGame({opp:{n:h.n,s:h.s,c1:h.c1,c2:h.c2,tp:h.tp,ov:h.ov},nokick:true});
 G.oppO=clamp(Math.round(h.df||64),40,99);G.vs={role:NETV.role,first,hasBall:first===NETV.role,st:null,gone:false,fin:0};
 if(!G.vs.hasBall){G.phase='wait';P=null}
 if(!GI)NETV.rdy.me=1;   /* no intro on this side (video not loaded, reduced motion): ready straight away */
 clearInterval(NETV.tm);clearInterval(NETV.sp);NETV.last=performance.now();
 NETV.sp=setInterval(spSend,100);
 NETV.tm=setInterval(()=>{if(!G||!G.vs){clearInterval(NETV.tm);return}
  if(G.vs.hasBall&&G.phase!=='final')vTx({k:'st',d:G.down,tg:Math.max(1,Math.round((G.fd-G.los)/YD)),l:Math.round((G.los-EZ)/YD),q:G.q,clock:Math.round(G.clock),sc:G.score.slice(),ph:G.phase,r:NETV.rdy&&NETV.rdy.me});else vTx({k:'ping',r:NETV.rdy&&NETV.rdy.me});
  if(performance.now()-NETV.last>25000&&!G.vs.gone&&G.phase!=='final')G.vs.gone=true},1000)}
/* ---------- 1v1 lobby (owner Dec 24): both pick a team at the same time, see each other's pick live, ready up; the game starts when both are ready.
   The guest repeats 'join' and the host repeats 'lb' once a second with pick + ready, so a lost message fixes itself. The host starts the game. ---------- */
const v1Hex=(c,d)=>/^#[0-9a-f]{6}$/i.test(c||'')?c:d,v1Nm=h=>String(h&&(h.fn||h.n)||'Your friend');
const v1Clean=h=>{h=h||{};return Object.assign({},h,{c1:v1Hex(h.c1,'#8d1230'),c2:v1Hex(h.c2,'#ffffff'),tp:Array.isArray(h.tp)?h.tp.slice(0,3):[],ps:Array.isArray(h.ps)?h.ps.slice(0,4).map(x=>clamp(+x||0,0,99)):[]})};
function v1Me(){NETV.me=v1Clean(vHello());if(SCR==='v1room'){v1Send();v1Upd()}}
function v1Send(){if(NETV.on)return;if(NETV.role==='guest')vTx({k:'join',v:2,id:NETV.id,h:NETV.me,r:NETV.mr?1:0});else if(NETV.gid)vTx({k:'lb',g:NETV.gid,h:NETV.me,r:NETV.mr?1:0})}
function v1Beat(){clearInterval(NETV.tm);let t=performance.now();NETV.tm=setInterval(()=>{const n=performance.now();if(n-t>4000)NETV.last=n;t=n;   /* this phone was asleep: give the friend time to answer again */
  v1Send();if(!NETV.opp)return;if(n-NETV.last>25000){if(NETV.role==='host')v1Lost();else v1Out('LOST CONNECTION TO YOUR FRIEND');return}v1Upd()},1000)}
const v1Slow=()=>performance.now()-NETV.last>6000;
function v1Enter(){if(!V1R)V1R={mode:CFG.mode,school:CFG.school};NETV.mr=false;NETV.pg=null;SCR='v1room';if(HM)HM.dirty=1}
function v1Back(){if(!V1R)return;CFG.mode=V1R.mode;CFG.school=V1R.school;V1R=null;applyTeam()}   /* your own team again */
function v1Lost(){Object.assign(NETV,{opp:null,gid:'',mr:false,or:false,note:'YOUR FRIEND LEFT. THE CODE STILL WORKS.'});v1Back();v1Me();SCR='v1host'}
function v1Out(why){const c=NETV.code;vClose();v1Back();NETV.code=c;NETV.err=why;SCR='v1join'}
function v1Leave(){vTx(NETV.role==='host'?{k:'bye',g:NETV.gid}:{k:'bye',id:NETV.id});const N=NETV.sb,C=NETV.ch;NETV.sb=null;NETV.ch=null;vClose();if(N&&C)setTimeout(()=>{try{N.removeChannel(C)}catch(_){}},400);v1Back();SCR='v1'}   /* the channel closes a moment later so the goodbye gets out */
function v1Use(pk){if(pk==='cards'&&!STANDALONE)CFG.mode='cards';else if(VBD&&VBD.schools[pk]){CFG.mode='school';CFG.school=pk}else return;applyTeam();v1Me()}
function v1Ready(){NETV.mr=!NETV.mr;v1Send();v1Upd();v1Try()}
function v1Try(){if(NETV.role==='host'&&!NETV.on&&NETV.opp&&NETV.mr&&NETV.or&&!v1Slow())v1Start()}
function v1Start(){const first=Math.random()<.5?'host':'guest';NETV.go={k:'start',g:NETV.gid||undefined,gp:NETV.opp.pk,h:NETV.me,first};vTx(NETV.go);startVersus(first)}
const RM_CSS=`#hm .rs{position:absolute;top:92px;bottom:32px;width:318px;background:rgba(11,5,8,.9);border-top:8px solid var(--tc);padding:18px 22px;text-align:center}
#hm .rs .who{font-size:20px;font-weight:700;color:#cfc2c6}#hm .rs img,#hm .rs .q{width:122px;height:122px;border-radius:50%;object-fit:contain;background:#f4f1e6;border:5px solid var(--tc);margin:10px auto 0;display:block}
#hm .rs .q{font-size:64px!important;line-height:114px;color:#16050a;font-weight:900;font-style:italic}
#hm .rs .n{font-size:34px;line-height:.95;margin-top:12px;min-height:65px;display:grid;place-items:center}#hm .rs .o{font-size:24px;font-weight:700;color:#cfc2c6;margin-top:4px}#hm .rs .o b{font-size:46px;color:#fff;font-weight:900;font-style:italic;margin-left:8px}
#hm .rs .p{display:grid;grid-template-columns:44px 1fr 34px;text-align:left;font-size:21px;font-weight:700;padding:7px 0 5px;border-top:1px solid #ffffff22;line-height:1.05}#hm .rs .p span{color:#b3a4a8}#hm .rs .p b{text-align:right}
#hm .rs .go{position:absolute;left:22px;right:22px;bottom:22px;height:76px;display:grid;place-items:center;font-size:38px;font-weight:900;font-style:italic;background:#fff;color:#16050a}
#hm .rs .go.on{background:#2bb673;color:#04150c}#hm .rs .go.w{background:transparent;border:2px solid #ffffff40;color:#cfc2c6;font-size:28px}
#hm .rg{position:absolute;left:378px;top:92px;width:524px;bottom:32px}#hm .rg .g{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:122px;gap:8px;margin-top:12px}#hm .rg.lk .g{opacity:.45}
#hm .rt{position:relative;background:rgba(11,5,8,.82);border:3px solid transparent;text-align:center;padding:7px 4px 0}#hm .rt img,#hm .rt .q{width:46px;height:46px;border-radius:50%;object-fit:contain;background:#f4f1e6;margin:0 auto;display:block}#hm .rt .q{font-size:28px!important;line-height:48px;color:#16050a;font-weight:900}
#hm .rt .n{font-size:17px;font-weight:700;line-height:1;height:35px;display:grid;place-items:center;margin-top:4px}#hm .rt .v{font-size:18px;color:#cfc2c6;font-weight:700}
#hm .rt.me{border-color:#fff}#hm .rt.op{border-color:#ffb02f}#hm .rt.me.op{border-color:#fff #ffb02f #ffb02f #fff}
#hm .rt i{position:absolute;top:0;font-style:normal;font-size:15px;font-weight:700;padding:3px 6px 1px;display:none}#hm .rt.me i.a{display:block;left:0;background:#fff;color:#16050a}#hm .rt.op i.b{display:block;right:0;background:#ffb02f;color:#16050a}
#hm .pgr{position:absolute;left:0;right:0;bottom:0;height:52px;display:flex;align-items:center;justify-content:space-between;font-size:22px;font-weight:700}#hm .pgr span[data-a]{border:2px solid #ffffff55;height:52px;width:150px;display:grid;place-items:center;font-size:26px;font-weight:900;font-style:italic}`;
const V1PG=16,v1List=()=>(STANDALONE?[]:['cards']).concat(schoolList());
function v1Side(h,me){const rd=me?NETV.mr:NETV.or;
 return `<div class="who">${me?'You':'Your friend'}</div>${hmLogo(h.s||h.n)}<div class="n it">${hmEsc(v1Nm(h))}</div><div class="o">OVR<b>${hmEsc(h.ov||'--')}</b></div><div style="margin-top:12px">${h.tp.map(p=>`<div class="p"><span>${hmEsc(p&&p.slot)}</span><div>${hmEsc(p&&p.n)}</div><b>${hmEsc(p&&p.o)}</b></div>`).join('')}</div>`
 +(me?`<div class="go${rd?' on':''}" data-a="rmr">${rd?'Ready &#10003;':'Ready up'}</div>`:`<div class="go ${rd&&!v1Slow()?'on':'w'}">${v1Slow()?'Reconnecting...':rd?'Ready &#10003;':'Picking a team'}</div>`)}
function v1Grid(){const L=v1List(),n=Math.max(1,Math.ceil(L.length/V1PG));if(NETV.pg==null)NETV.pg=Math.max(0,Math.floor(L.indexOf(NETV.me.pk)/V1PG));NETV.pg=(NETV.pg+n)%n;
 const ct=CFG.cardTeam||SAMPLE_TEAM;
 return `<div class="g">${L.slice(NETV.pg*V1PG,NETV.pg*V1PG+V1PG).map(k=>{const c=k==='cards',sc=c?ct.s:k,ov=c?'Your cards':'OVR '+Math.round(schOv(k));return `<div class="rt" data-a="rmp" data-v="${hmEsc(k)}"><i class="a">You</i><i class="b">Friend</i>${hmLogo(sc||ct.n)}<div class="n">${c?'My team':hmEsc(k)}</div><div class="v">${ov}</div></div>`}).join('')}</div>
 <div class="pgr"><span data-a="rmg" data-v="-1">&#9664; Back</span><div>${NETV.pg+1} of ${n}</div><span data-a="rmg" data-v="1">More &#9654;</span></div>`}
function v1Html(){return `<style>${RM_CSS}</style><div class="st"><div class="top"><span class="lg it"><b>Varsity</b><i style="background:#ffb02f;color:#16050a">Bowl</i></span><span id="rmh" style="margin-left:30px;font-size:24px;font-weight:700;letter-spacing:0"></span><span class="set" data-a="rml">Leave</span></div>
 <div class="rs" id="rma" style="left:40px"></div><div class="rg" id="rmg">${v1Grid()}</div><div class="rs" id="rmb" style="right:40px"></div></div>`}
/* only what changed is redrawn, so a tap is never lost when the friend's news arrives */
function v1Upd(){const o=NETV.opp;if(SCR!=='v1room'||!o||!HM)return;const q=id=>HM.querySelector('#'+id);if(!q('rma'))return;
 const put=(e,h)=>{if(e._h!==h){e._h=h;e.innerHTML=h}};
 [['rma',NETV.me,1],['rmb',o,0]].forEach(([id,h,me])=>{const e=q(id);put(e,v1Side(h,me));e.style.setProperty('--tc',lum(h.c1)<45?sh(h.c1,.35):h.c1)});
 put(q('rmh'),NETV.mr&&!NETV.or?'Waiting for your friend to ready up':NETV.mr?'Starting...':NETV.or?'Your friend is ready':'Pick your team');
 q('rmg').classList.toggle('lk',NETV.mr);
 HM.querySelectorAll('.rt').forEach(e=>{e.classList.toggle('me',e.dataset.v===NETV.me.pk);e.classList.toggle('op',e.dataset.v!=='cards'&&e.dataset.v===o.pk)})}
function v1Tap(k,v){if(!NETV.opp||NETV.on)return;if(k==='rmr')v1Ready();else if(k==='rml')v1Leave();
 else if(k==='rmp'){if(!NETV.mr)v1Use(v)}   /* ready locks your pick: tap Ready again to change it */
 else if(k==='rmg'){NETV.pg+=+v;HM.querySelector('#rmg').innerHTML=v1Grid();v1Upd()}}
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
 tile(px+20,py+28,150,74,'#5fd38a',()=>{const c=String(Math.floor(1000+Math.random()*9000));NETV.note='';SCR='v1host';vOpen('host',c)},[[PX.plus,'#fff7c8']],'CREATE GAME','GET A CODE');
 tile(px+pw-170,py+28,150,74,'#5fb4ff',()=>{NETV.code='';NETV.err='';SCR='v1join'},[[PX.key,'#fff7c8']],'JOIN GAME','ENTER A CODE');
 btn(px+pw/2-50,py+116,100,16,'EDIT LINEUP',()=>luOpen('v1'),{c:'#3d4b3f',tc:'#e8f0e8'})}
function drawV1Host(){bgV();btn(4,4,36,14,'BACK',()=>{vClose();SCR='v1'},{c:'#4a5a4c',tc:'#cfe8cf'});txt('CREATE GAME',W/2,8,'#f2c230',1,'c');
 txt('YOUR GAME CODE',W/2,50,'#9fb7a0',1,'c');txt(NETV.code,W/2,70,'#ffd23f',5,'c');
 if(NETV.st==='error')txt(NETV.err,W/2,130,'#ff8b5a',1,'c');else{if(NETV.note)txt(NETV.note,W/2,114,'#ff8b5a',1,'c');txt('WAITING FOR YOUR FRIEND'+'...'.slice(0,Math.floor(tNow*2)%4),W/2,130,'#cfe8cf',1,'c')}
 txt('YOUR FRIEND TAPS 1V1, THEN JOIN GAME, AND ENTERS THE CODE',W/2,160,'#7f9a80',1,'c',true);
 btn(W/2-60,184,120,16,'COPY INVITE LINK',()=>{try{const u=new URL(location.protocol==='capacitor:'?'https://varsityfantasy.com/tools/gridiron/varsity-bowl.html':location.href);u.search='';u.hash='';u.searchParams.set('room',NETV.code);if(LOCALNET)u.searchParams.set('local','1');navigator.clipboard.writeText(u.toString())}catch(_){}},{c:'#4a5a4c',tc:'#cfe8cf'})}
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
