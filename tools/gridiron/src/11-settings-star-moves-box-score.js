function drawSelect(){
 /* owner Nov 28: the in-game playbook. MY PLAYS = your drawn plays, STOCK = the built-in ones; calling a play here is free */
 rect(0,14,W,H-14,'rgba(0,0,0,.72)');
 const mine=PB.plays.map(pbPlay);if(G.pbTab==null)G.pbTab=mine.length?0:1;const tab=mine.length?G.pbTab:1;
 txt('CALL A PLAY',W/2,19,'#f2c230',2,'c');
 btn(8,18,52,16,'CANCEL',()=>{G.phase='presnap'},{c:'#4a5a4c',tc:'#cfe8cf'});
 [['MY PLAYS',0],['STOCK',1]].forEach(([l,i])=>{const on=tab===i;btn(W-150+i*72,18,68,16,l+(i===0?' '+mine.length:''),()=>{G.pbTab=i;G.pbPg=0},{c:on?'#ffd23f':'#2a3346',tc:on?'#14110a':'#8a93a6'})});
 const list=tab===0?mine:PLAYS,per=10,np=Math.max(1,Math.ceil(list.length/per));G.pbPg=clamp(G.pbPg||0,0,np-1);
 if(tab===0&&!mine.length){txt('NO PLAYS YET',W/2,110,'#fff',1,'c');txt('MAKE THEM IN PLAYBOOK ON YOUR TEAM SCREEN',W/2,124,'#8fb39a',1,'c',true)}
 list.slice(G.pbPg*per,G.pbPg*per+per).forEach((pl,i)=>{const col=i%5,row=Math.floor(i/5);const x=14+col*92,y=42+row*92,w=88,h=86;
  btns.push({x,y,w,h,fn:()=>{G.sel=i;G.pbPg=0;choosePlay(pl)}});
  const c={k:pl.k,r:{},bk:{},hot:pl.hot,mo:pl.mo,tr:pl.tr};RK.forEach(k=>{if(pl.hold&&pl.hold.includes(k)&&pl.cust)c.bk[k]=1;else if(pl.r[k])c.r[k]=pl.r[k]});
  pbBoard({x,y,w,h:60,los:52,s:w/300,sy:60/FH},c,{});
  const cur=G.curPlay&&(G.curPlay===pl||(pl.id&&G.curPlay.id===pl.id));
  rect(x-1,y+60,w+2,h-59,'#000');rect(x,y+60,w,h-60,cur?'#3a3410':pl.k==='run'?'#2a2410':'#10202a');
  txt(pl.n.length>14?pl.n.slice(0,14):pl.n,x+w/2,y+64,pl.k==='run'?'#ffd23f':'#fff',1,'c',true);txt(pl.tr&&PBTRN[pl.tr]?PBTRN[pl.tr]:pl.k==='run'?'RUN':'PASS',x+w/2,y+75,pl.tr?'#ff9a4a':'#8fb39a',1,'c',true)});
 if(np>1){btn(W/2-60,226,26,16,'<',()=>{G.pbPg--},{c:'#3d4b3f',tc:'#fff'});txt((G.pbPg+1)+'/'+np,W/2,231,'#cfe8cf',1,'c',true);btn(W/2+34,226,26,16,'>',()=>{G.pbPg++},{c:'#3d4b3f',tc:'#fff'})}
 }
function choosePlay(pl){const was=G.phase==='presnap';setupPlay(pl);G.phase='presnap';G.curPlay=pl;G.runPick=pl.k==='pass'&&pl.fm!=='EMPTY'?pickRun(pl.fm):null;G.runPick2=G.runPick&&(CFG.ros||{}).twoBack?pickRun(pl.fm,'te',G.runPick.id):null;if(!was)G.pcl=25}
function drawFourth(){
 rect(0,14,W,H-14,'rgba(0,0,0,.6)');txt('4TH DOWN',W/2,34,'#f2c230',3,'c');
 const dist=Math.max(1,Math.round((G.fd-G.los)/YD));if(G.fd>=GOAL)txt('GOAL TO GO',W/2,64,'#fff',1,'c');else txt(dist+' YARD'+(dist>1?'S':'')+' TO GO',W/2,64,'#fff',1,'c');
 const fd=fgDist();
 btn(W/2-150,84,90,36,'GO FOR IT',()=>{G.nofourth=true;toSelect()},{c:'#f2c230'});
 btn(W/2-45,84,90,36,'PUNT',()=>{doPunt()},{c:'#9fd8ff'});
 if(fd<=58)btn(W/2+60,84,90,36,'FG '+fd+' YD',()=>{doFG()},{c:fd<=45?'#7dff7d':fd<=52?'#ffd23f':'#ff9a5a'});
 else txt('OUT OF FIELD GOAL RANGE',W/2,126,'#7f9a80',1,'c',true);
 txt('GOING FOR IT AND MISSING GIVES THEM THE BALL HERE',W/2,138,'#8fb39a',1,'c',true)}
function drawPresnap(){
 const S=G.pl,pl=G.curPlay;
 /* routes on the field */
 const run=pl.k==='run';
 P.rc.forEach(r=>{const rt=r.rt;let st=[r.x-camX+(r.real?9:0),FT+r.y];if(r.mo&&r.mo.length){/* motion: dashed path, the route starts where it ends */const q=[st].concat(r.mo.map(m=>[m.x-camX,FT+m.y]));g.setLineDash([3,3]);g.lineDashOffset=-tNow*14;g.beginPath();g.moveTo(q[0][0],q[0][1]);q.slice(1).forEach(p=>g.lineTo(p[0],p[1]));g.strokeStyle='#c9b8ff';g.lineWidth=2;g.stroke();g.setLineDash([]);g.lineDashOffset=0;st=q[q.length-1]}if(!rt.length)return;routeDraw([st].concat(rt.map(q=>[q.x-camX,FT+q.y])),pl.hot===r.key?'#ffffff':r.rcol||'#fff')});
 /* v778: block paths (pulling linemen, lead blockers) in white with a T where they hit */
 [...P.ol,...P.rc].forEach(o=>{if(!o.bp||!o.bp.length)return;const q=[[o.x-camX,FT+o.y]].concat(o.bp.map(p=>[p.x-camX,FT+p.y]));g.lineJoin='round';g.beginPath();g.moveTo(q[0][0],q[0][1]);q.slice(1).forEach(p=>g.lineTo(p[0],p[1]));g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=4;g.stroke();g.strokeStyle='#f4f1e6';g.lineWidth=2;g.stroke();
  const n=q.length,a=Math.atan2(q[n-1][1]-q[n-2][1],q[n-1][0]-q[n-2][0]),px=-Math.sin(a)*5,py=Math.cos(a)*5;g.beginPath();g.moveTo(q[n-1][0]-px,q[n-1][1]-py);g.lineTo(q[n-1][0]+px,q[n-1][1]+py);g.lineWidth=2.5;g.stroke();g.lineJoin='miter'});
 /* owner Dec 3: the RB's run path in white (what happens if you tap him); his pass route stays yellow */
 {const rp=G.runPick;if(pl.k==='pass'&&rp&&P.rb){const r=P.rb,pts=[[r.x-camX+(r.real?9:0),FT+r.y]].concat((rp.r.rb||[]).map(q=>[r.x0+q[0]*.95-camX,FT+clamp(r.y0+q[1]*.95,8,FH-8)]));routeDraw(pts,'#f4f1e6')}const rp2=G.runPick2;if(pl.k==='pass'&&rp2&&P.te&&(CFG.ros||{}).twoBack){const r=P.te,pts=[[r.x-camX+(r.real?9:0),FT+r.y]].concat((rp2.r.te||[]).map(q=>[r.x0+q[0]*.95-camX,FT+clamp(r.y0+q[1]*.95,8,FH-8)]));routeDraw(pts,'#f4f1e6')}}
 nameTags();
 /* owner Nov 28: hot read star from your drawn play, the play's name, and PLAYBOOK to call any play */
 if(pl.hot&&P[pl.hot]){const h=P[pl.hot],hx=Math.round(h.x-camX)+(h.real?9:0),hy=Math.round(FT+h.y)-22+Math.round(Math.sin(tNow*5)*1.5);pxi(PX.star,hx-3,hy,1,'#000');pxi(PX.star,hx-4,hy-1,1,'#ffe14a')}
 if(run&&pl.mo){const a=.6+.4*Math.sin(tNow*5);rect(W/2-70,H-34,140,12,'rgba(0,0,0,.6)');txt('DOUBLE TAP TO START THE MOTION',W/2,H-31,'rgba(201,184,255,'+a.toFixed(2)+')',1,'c',true)}
 const bx=G.twoPt?8:W-112;/* owner Dec 2: on a 2-point try the end zone fills the right of the screen, so the buttons move left and stop hiding the routes */
 btn(bx,22,104,16,'PLAYBOOK',()=>{G.phase='select';G.pbPg=0},{c:'#5ff2ff'});
 {const nm=(G.prac&&PBT?'TESTING: ':'')+pl.n+(pl.tr&&PBTRN[pl.tr]?' - '+PBTRN[pl.tr]:'');const w=tw(nm)+8;if(G.twoPt){rect(bx,102,w,13,'rgba(0,0,0,.6)');txt(nm,bx+4,105,pl.cust?'#5ff2ff':'#fff',1,'l',true)}else{rect(W-118-w,23,w,13,'rgba(0,0,0,.6)');txt(nm,W-122,26,pl.cust?'#5ff2ff':'#fff',1,'r',true)}}
 const au=G.prac?99:G.aud,to=G.prac?99:G.to[0];
 btn(bx,42,104,16,au>0?'AUDIBLE'+(G.prac?'':' ('+au+')'):'NO AUDIBLES LEFT',()=>{if(au>0){if(!G.prac)G.aud--;choosePlay(randPass(G.curPlay))}},{c:au>0?'#0a0d08':'#3a3a3a',tc:au>0?'#fff':'#999'});
 const can=to>0&&!G.vs;
 /* owner Nov 28 (v783): a timeout stops the clock and opens the chalkboard with their defense on it */
 btn(bx,62,104,16,to<=0?'NO TIMEOUTS LEFT':G.vs?(G.gap>0?'TIMEOUT ('+to+')':'CLOCK STOPPED'):'TIMEOUT: DRAW'+(G.prac?'':' ('+to+')'),()=>{if(G.vs){if(to>0&&G.gap>0){G.to[0]--;G.clock=Math.min(CFG.ql,G.clock+G.gap);G.gap=0;fx.push({t:'TIMEOUT',x:G.los+10,y:20,l:1,c:'#ffd23f'});sfx.whistle()}return}if(can){if(!G.prac)G.to[0]--;G.clock=Math.min(CFG.ql,G.clock+G.gap);G.gap=0;sfx.whistle();pbHuddle()}},{c:can||(G.vs&&to>0&&G.gap>0)?'#8a1c1c':'#3a3a3a',tc:can?'#fff':'#999'})
 /* owner Nov 27: under a minute left in the 2nd or 4th quarter and inside their 50, you can kick a field goal on any down */
 if(!G.prac&&!G.twoPt&&!G.vs&&(G.q===2||G.q===4)&&G.clock<60&&G.los>=EZ+50*YD){const fd=fgDist();btn(W-112,82,104,18,'KICK FG '+fd+' YD',()=>{doFG()},{c:fd<=45?'#7dff7d':fd<=52?'#ffd23f':'#ff9a5a'})}}
/* settings (owner Nov 27): controls = phone touch or computer keyboard + mouse. Saved in localStorage 'vs-vb-settings'.
   v761 owner: the in-game list of every move is gone; Settings has a SKILL MOVES key instead (how to do each move and when to use it) */
const SET=Object.assign({ctl:(('ontouchstart' in window)||(navigator.maxTouchPoints>0))?'touch':'kb'},loadJ('vs-vb-settings'));
/* owner Nov 28: difficulty lives in Settings (SET.lvl, saved); quick games and new seasons use it, a season already started keeps its locked level */
if(SET.lvl===0||SET.lvl===1||SET.lvl===2)CFG.lvl=SET.lvl;
function setLvl(i){CFG.lvl=i;SET.lvl=i;saveJ('vs-vb-settings',SET)}
const setSave=()=>saveJ('vs-vb-settings',SET);let SETOPEN=false,SETPG='';
/* SKILL MOVES board (owner Dec 23: the two tables were cluttered). Pick a move on the left, grouped by where the trouble is;
   the right side acts it out on turf and shows the one control for this device. Unbuilt star moves are not listed.
   [name, phone, computer key, colour, when, gesture, also-on-computer] */
const MOVES=[['JUKE','FLICK UP OR DOWN',['W','S'],'#9fd8ff','HE IS CLOSING RIGHT IN FRONT','ud','OR FLICK THE MOUSE'],
 ['SPIN / HURDLE','DOUBLE TAP',['E'],'#9fd8ff','HE IS ONE STEP AWAY','tap2','OR DOUBLE CLICK'],
 ['DEAD LEG','TWO-FINGER TAP',['Q'],'#ffd23f','HE IS SPRINTING STRAIGHT AT YOU','two','OR RIGHT-CLICK'],
 ['TRUCK','HOLD',['T'],'#ff9a3a','ONE WEAK DEFENDER. RISKY','hold','OR HOLD CLICK'],
 ['STIFF ARM','FLICK FWD-DIAGONAL',['F'],'#ffd23f','HE IS RIGHT BESIDE YOU','fd',''],
 ['CUTBACK','FLICK STRAIGHT BACK',['A'],'#ffd23f','THEY ARE OVER-RUNNING THE PLAY','back','OR LEFT ARROW'],
 ['LATERAL','FLICK BACK-DIAGONAL',['P'],'#c9b8ff','TEAMMATE BEHIND YOU. NONE = FUMBLE','bd',''],
 ['JUMP CUT','FLICK UP OR DOWN',['W','S'],'#7dff7d','2 OR MORE DEFENDERS AROUND YOU','ud',''],
 ['DIVE','TAP ONCE',['D','SPACE'],'#ffffff','TACKLE COMING. TAKE THE LAST YARD','tap1','']];
const MVGRP=[['HE IS IN FRONT',[0,1,2,3]],['BESIDE OR BEHIND',[4,5,6]],['CROWD OR FINISH',[7,8]]];
let MVI=0,MVT=0;/* picked move, when it was picked (restarts the demo) */
/* one demo: runner path + defenders, k runs 0..1. Offsets from the middle of the stage, forward is right */
function mvScene(i,k){const e=v=>v<0?0:v>1?1:v*v*(3-2*v),a=e((k-.3)/.3),run=-95+190*k;
 let x=run,y=0,h=0,spin=0,lay=0,d=[],mate=null,ball=null,arm=null;const chase=(sx,sy)=>[sx+(x-sx)*Math.min(.8,k*1.15),sy+(y-sy)*Math.min(.45,k*.8)];
 if(i===0){y=-30*a;d=[[55-60*e(k/.8),0]]}
 else if(i===1){x=run;spin=k>.32&&k<.66?(k-.32)/.34:0;h=Math.sin(Math.PI*e((k-.3)/.4))*16;d=[[10-12*k,0]]}
 else if(i===2){x=-95+190*(k<.34?k:k<.6?.34+(k-.34)*.15:.379+(k-.6)*1.3);y=14*e((k-.55)/.25);d=[[120-215*k,0]]}
 else if(i===3){const q=e((k-.45)/.4);d=[[12+70*q,0]];lay=0}
 else if(i===4){d=[chase(0,34)];if(k>.35&&k<.75)arm=d[0];const q=e((k-.45)/.4);d=[[d[0][0]-20*q,d[0][1]+24*q]]}
 else if(i===5){x=k<.45?-60+170*k:16.5-60*e((k-.45)/.25)+110*e((k-.7)/.3);y=26*e((k-.5)/.3);d=[[-20+110*k,-32+18*k],[-55+130*k,30-10*k]]}
 else if(i===6){mate=[-70+150*k,34];const q=e((k-.38)/.28);ball=q<=0?[x,y]:[x+(mate[0]-x)*q,y+(mate[1]-y)*q-Math.sin(Math.PI*q)*12];d=[[60-90*Math.min(k,.75),-4]]}
 else if(i===7){y=28*a;d=[[22,-24],[34,2],[2,-6]]}
 else{lay=k>.45?1:0;x=k<.45?run:-9.5+62*e((k-.45)/.3);h=k>.45?Math.sin(Math.PI*e((k-.45)/.3))*9:0;d=[chase(40,30)]}
 return{x,y,h,spin,lay,d,mate,ball:ball||[x,y],arm,flat:lay}}
function mvMan(x,y,col,num,lay,spin){g.save();g.translate(Math.round(x),Math.round(y));g.scale(1.6,1.6);x=0;y=0;rect(x-7,y+5,14,3,'rgba(0,0,0,.35)');
 if(lay){rect(x-10,y-2,16,6,col);rect(x+6,y-3,6,6,'#e8b48a');g.restore();return}
 const f=spin?Math.cos(spin*Math.PI*4):1,w=Math.max(3,Math.abs(f)*11);rect(x-w/2,y-7,w,12,col);rect(x-w/2,y-13,w,6,f<0?'#14110a':'#fff');if(w>8&&num)txt(num,x,y-4,'#14110a',1,'c',true);g.restore()}
function mvKey(x,y,w,label,col){rect(x,y+3,w,20,'#06101f');rect(x,y,w,20,'#eef3fb');rect(x,y,w,2,'#fff');txt(label,x+w/2,y+3,'#050c1a',2,'c',true);rect(x,y+19,w,2,col)}
/* the thumb on a phone: dot trail for flicks, rings for taps */
function mvThumb(cx,cy,kind,col,k){const dot=(x,y,r,a)=>{g.globalAlpha=a;g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=1},
  ring=(x,y,r,a)=>{g.globalAlpha=a;g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.globalAlpha=1},
  flick=(dx,dy)=>{const q=Math.min(1,Math.max(0,(k-.2)/.35));for(let n=0;n<7;n++){const t=n/7*q;dot(cx-dx/2+dx*t,cy-dy/2+dy*t,2+n*.4,.2+n*.08)}dot(cx-dx/2+dx*q,cy-dy/2+dy*q,6,1)};
 if(kind==='ud')flick(0,k<.6?-30:30);else if(kind==='back')flick(-44,0);else if(kind==='fd')flick(34,-26);else if(kind==='bd')flick(-34,26);
 else if(kind==='hold'){dot(cx,cy,7,1);g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.arc(cx,cy,14,-1.57,-1.57+6.28*Math.min(1,k/.7));g.stroke()}
 else{const two=kind==='two';(two?[-13,13]:[0]).forEach(o=>{dot(cx+o,cy,two?6:7,1);const beat=two||kind==='tap1'?[.3]:[.25,.5];beat.forEach(b=>{const q=(k-b)/.22;if(q>0&&q<1)ring(cx+o,cy,7+q*12,1-q)})});if(kind==='tap2')txt('x2',cx+22,cy-3,col,1,'l',true)}}
function drawMovesKey(){const T=SET.ctl==='touch',m=MOVES[MVI],col=m[3],now=performance.now(),k=((now-MVT)%2200)/2200;
 rect(0,0,W,H,'#050c1a');rect(0,0,W,24,'#0b1730');rect(0,24,W,1,'#1a2d52');
 txt('SKILL MOVES',146,5,'#ffc23d',2,'l');txt(T?'TOUCH':'KEYBOARD + MOUSE',W-8,9,'#93a3bf',1,'r',true);
 btn(6,4,54,16,'BACK',()=>{SETPG=''},{c:'#142748',tc:'#eef3fb'});
 /* the list */
 let y=29;MVGRP.forEach(([l,ids])=>{txt(l,8,y+1,'#93a3bf',1,'l',true);rect(8,y+10,128,1,'#1a2d52');y+=13;
  ids.forEach(i=>{const on=i===MVI,c=MOVES[i][3];btns.push({x:6,y,w:132,h:18,fn:()=>{MVI=i;MVT=performance.now()}});
   rect(6,y,132,17,on?c:'#0f1e3b');if(!on)rect(6,y,3,17,c);txt(MOVES[i][0],15,y+5,on?'#050c1a':'#eef3fb',1,'l',true);y+=19});y+=2});
 /* the demo */
 const X=146,Y=29,w=W-X-6,h=132,cx=X+w/2,cy=Y+h/2+4;rect(X,Y,w,h,'#14512c');
 g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();for(let n=0;n<9;n++){const lx=X+n*44-((k*40)%44)+20;if(n%2)rect(lx,Y,44,h,'#125028');rect(lx,Y,1,h,'rgba(255,255,255,.35)')}
 const S=mvScene(MVI,k),gx=v=>cx+v*1.45,gy=v=>cy+v*1.15;
 for(let n=1;n<=10;n++){const q=k-n*.035;if(q<0)break;const p=mvScene(MVI,q);g.globalAlpha=.7-n*.06;rect(gx(p.x)-2,gy(p.y)+2,4,4,col);g.globalAlpha=1}
 S.d.forEach(d=>mvMan(gx(d[0]),gy(d[1]),'#ff6b6b','',MVI===3&&k>.7,0));
 if(S.mate)mvMan(gx(S.mate[0]),gy(S.mate[1]),'#ffc23d','22',0,0);
 mvMan(gx(S.x),gy(S.y)-S.h,'#ffc23d','7',S.lay,S.spin);
 if(S.arm){g.strokeStyle='#e8b48a';g.lineWidth=3;g.beginPath();g.moveTo(gx(S.x),gy(S.y)-3);g.lineTo(gx(S.arm[0]),gy(S.arm[1])-6);g.stroke()}
 rect(gx(S.ball[0])+6,gy(S.ball[1])-6-S.h,11,6,'#7a3f1d');rect(gx(S.ball[0])+9,gy(S.ball[1])-4-S.h,5,1,'#fff');
 g.restore();rect(X,Y,w,2,col);
 txt(m[0],X+8,Y+9,'#fff',3,'l');
 /* the control, then when to use it */
 const by=Y+h;rect(X,by,w,58,'#0f1e3b');
 if(T){mvThumb(X+40,by+29,m[5],col,k);txt(m[1],X+84,by+13,col,tw(m[1],2)>w-90?1:2,'l');txt(m[4],X+84,by+39,'#eef3fb',1,'l',true)}
 else{let x=X+10;m[2].forEach((key,n)=>{const kw=Math.max(24,tw(key,2)+12);if(n){txt('OR',x,by+13,'#93a3bf',1,'l',true);x+=18}mvKey(x,by+7,kw,key,col);x+=kw+6});
  if(m[6])txt(m[6],x+6,by+13,'#93a3bf',1,'l',true);txt(m[4],X+10,by+40,'#eef3fb',1,'l',true)}
 txt('RINGS SHOW WHO YOU CAN BEAT. ONE SHARED COOLDOWN.',X,by+65,'#93a3bf',1,'l',true);
 txt('WRONG MOVE = STUMBLE AND FUMBLE RISK.',X,by+76,'#ff8b5a',1,'l',true)}
/* v761 owner: Superstar / X-Factor details. Tap a badge (lineup legend, zone chip, zone banner, QB/carrier tag before the snap) or STARS + X-FACTORS
   in the pause menu. ABI = {l: roster entries, i: one being shown (-1 = the list), g: opened in a game (pauses it), p: opened from the pause menu} */
let ABI=null;
function abList(){const R=CFG.ros||{};return [R.qb,R.rb,...(R.wr||[]),R.te,R.k,...(R.dl||[]),...(R.lb||[]),...(R.db||[])].filter(e=>e&&abT(e)).sort((a,b)=>(abT(b)==='xf')-(abT(a)==='xf')||b.o-a.o)}
function abOpen(l,i,inG){ABI={l,i:l.length===1?0:(i==null?-1:i),g:!!inG,p:false};if(inG)paused=true}
const abZ=e=>G&&G.zn?G.zn[e.key]:null;
function drawAbi(){const A=ABI;btns=[];rect(0,0,W,H,G?'rgba(0,0,0,.86)':'rgba(4,7,12,.94)');
 const close=()=>{const un=A.g&&!A.p;ABI=null;if(un)paused=false};btns.push({kd:'abi',dk:'bg',x:0,y:0,w:W,h:H,fn:()=>{}});
 if(A.i<0){txt('SUPERSTARS + X-FACTORS',W/2,8,'#fff',2,'c');
  abBadge(70,27,'ss');txt('SUPERSTAR: OVR 84-91 - HIS PERK IS ALWAYS ON',84,28,'#ffd23f',1,'l',true);
  abBadge(70,39,'xf');txt('X-FACTOR: OVR 92+ - SUPERSTAR PERK + A ZONE PERK',84,40,'#ff9a4a',1,'l',true);
  if(!A.l.length){txt('NO SUPERSTARS OR X-FACTORS IN YOUR LINEUP YET',W/2,100,'#cfd6e0',1,'c',true);txt('SUPERSTAR AT OVR 84, X-FACTOR AT OVR 92',W/2,114,'#9fb7a0',1,'c',true)}
  A.l.slice(0,24).forEach((e,i)=>{const col=i<12?0:1,x=10+col*234,y=56+(i%12)*13,t=abT(e),a=ABIL[abSlot(e.slot)],z=abZ(e);
   rect(x-2,y-2,228,12,'rgba(255,255,255,'+(i%2?.04:.08)+')');abBadge(x,y-1,t,!!(z&&z.on));txt(e.slot,x+13,y,'#9fb7a0',1,'l',true);txt(lastNm(e.n).slice(0,11),x+43,y,'#fff',1,'l',true);
   txt(t==='xf'?a.xf[0]:a.ss[0],x+113,y,t==='xf'?'#ff9a4a':'#ffd23f',1,'l',true);
   if(t==='xf'&&G&&z)txt(z.on?'ZONE':z.n+'/'+a.xf[4],x+224,y,z.on?'#ffb02f':'#8a93a6',1,'r',true);
   btns.push({kd:'abi',dk:'r'+i,x:x-2,y:y-2,w:228,h:12,fn:()=>{A.i=i}})});
  txt('OUT-OF-POSITION PLAYERS AND WALK-ONS HAVE NO PERKS. TAP A PLAYER FOR DETAILS.',W/2,216,'#8a93a6',1,'c',true);
  const b={x:W/2-45,y:228,w:90,h:18};btn(b.x,b.y,b.w,b.h,'CLOSE',close,{c:'#f2c230'});btns[btns.length-1].kd='abi';btns[btns.length-1].dk='close';return}
 const e=A.l[A.i],t=abT(e),a=ABIL[abSlot(e.slot)],z=abZ(e),X=60;let y=10;
 abBadge(X,y+1,t,!!(z&&z.on));txt(String(e.n).slice(0,26),X+14,y,'#fff',2,'l');txt(e.slot+'  OVR '+ovrOf(e)+'  ·  '+(t==='xf'?'X-FACTOR':'SUPERSTAR'),X+14,y+18,t==='xf'?'#ff9a4a':'#ffd23f',1,'l',true);
 y=44;rect(X-6,y-4,W-2*X+12,44,'rgba(255,210,63,.08)');rect(X-6,y-4,2,44,'#ffd23f');
 txt('SUPERSTAR PERK: '+a.ss[0],X,y,'#ffd23f',1,'l',true);txt('WHAT IT DOES: '+a.ss[1],X,y+12,'#fff',1,'l',true);txt('HOW YOU GET IT: ALWAYS ON WHEN THAT SITUATION COMES UP',X,y+24,'#cfd6e0',1,'l',true);
 y=98;
 if(t==='xf'){rect(X-6,y-4,W-2*X+12,72,'rgba(255,122,47,.10)');rect(X-6,y-4,2,72,'#ff7a2f');
  txt('X-FACTOR PERK: '+a.xf[0],X,y,'#ff9a4a',1,'l',true);txt('WHAT IT DOES: '+a.xf[1]+' - ONLY IN THE ZONE',X,y+12,'#fff',1,'l',true);
  txt('GET IN THE ZONE: '+a.xf[2],X,y+24,'#7dff7d',1,'l',true);txt('KNOCKED OUT OF THE ZONE BY: '+a.xf[3],X,y+36,'#ff8b5a',1,'l',true);
  txt('GET BACK IN: '+a.xf[2]+' AGAIN',X,y+48,'#cfd6e0',1,'l',true);
  y=180;if(G&&G.zn)txt(z&&z.on?'IN THE ZONE RIGHT NOW':'ZONE PROGRESS THIS GAME: '+((z&&z.n)||0)+' OF '+a.xf[4],W/2,y,z&&z.on?'#ffb02f':'#cfd6e0',1,'c');
  else txt('EVERY GAME STARTS OUT OF THE ZONE',W/2,y,'#9fb7a0',1,'c',true)}
 else{txt('NOT AN X-FACTOR YET: REACH OVR 92 TO ADD A ZONE PERK',X,y,'#9fb7a0',1,'l',true);txt('X-FACTOR AT '+e.slot+': '+a.xf[0]+' - '+a.xf[1],X,y+12,'#8a93a6',1,'l',true)}
 const two=A.l.length>1;
 if(two){btn(W/2-96,222,90,20,'BACK',()=>{A.i=-1},{c:'#4a5a4c',tc:'#cfe8cf'});btns[btns.length-1].kd='abi';btns[btns.length-1].dk='back'}
 btn(two?W/2+6:W/2-45,222,90,20,'CLOSE',close,{c:'#f2c230'});btns[btns.length-1].kd='abi';btns[btns.length-1].dk='close'}
function drawSettings(){const inG=!!G;btns=[];btns.push({x:0,y:0,w:W,h:H,fn:()=>{}});
 if(inG)rect(0,0,W,H,'rgba(0,0,0,.85)');else{bgHero();rect(0,0,W,H,'rgba(0,0,0,.62)')}
 if(SETPG==='moves'){drawMovesKey();return}
 txt('SETTINGS',W/2,16,'#fff',3,'c');
 const row=(y,label,opts)=>{txt(label,W/2,y,'#f2c230',1,'c');const bw=150,gap=8,x0=Math.round(W/2-(opts.length*bw+(opts.length-1)*gap)/2);opts.forEach((o,i)=>{const on=o[2];btn(x0+i*(bw+gap),y+12,bw,24,o[0],o[1],{c:on?'#58e06a':'#3d4b3f'});if(on)txt('SELECTED',x0+i*(bw+gap)+bw/2,y+39,'#7dff7d',1,'c',true)})};
 row(40,'CONTROLS',[['TOUCH',()=>{SET.ctl='touch';setSave()},SET.ctl==='touch'],['KEYBOARD + MOUSE',()=>{SET.ctl='kb';setSave()},SET.ctl==='kb']]);
 /* owner Nov 28: difficulty level */
 {txt('DIFFICULTY',W/2,96,'#f2c230',1,'c');const bw=110,gap=8,x0=Math.round(W/2-(3*bw+2*gap)/2),cc=['#7dff7d','#f2c230','#ff8b5a'],dsc=['ROOKIE: EASIER OPPONENTS, DEFENSE BARELY ADJUSTS','PRO: EVEN MATCHUPS, DEFENSE ADJUSTS TO YOU','VARSITY: TOUGHEST, DEFENSE READS YOU FAST'];
  LVL.forEach((q,i)=>{const on=CFG.lvl===i;btn(x0+i*(bw+gap),108,bw,22,q.n,()=>setLvl(i),{c:on?cc[i]:'#3d4b3f',tc:on?'#14110a':'#cfd6e0'})});
  const lk=SS&&SS.sl&&!SS.done&&ssLk()&&SS.lvl!==CFG.lvl;txt(dsc[CFG.lvl]+(lk?' · THIS SEASON STAYS '+LVL[SS.lvl].n:''),W/2,135,lk?'#ffd23f':'#9fb7a0',1,'c',true)}
 /* owner Nov 28: show their coverage and its details, or read it yourself */
 {const on=covOn();txt('SHOW THEIR COVERAGE',W/2-62,153,'#f2c230',1,'c');btn(W/2+30,147,52,18,'ON',()=>{SET.cov=true;setSave()},{c:on?'#58e06a':'#3d4b3f',tc:on?'#14110a':'#cfd6e0'});btn(W/2+88,147,52,18,'OFF',()=>{SET.cov=false;setSave()},{c:!on?'#ff8b5a':'#3d4b3f',tc:!on?'#14110a':'#cfd6e0'});
  txt(on?'THEIR AUDIBLE SIGN SHOWS THE CALL AND THE SHIFT TAGS':'AUDIBLE SIGN ONLY: READ THE COVERAGE YOURSELF',W/2,170,'#9fb7a0',1,'c',true)}
 btn(W/2-100,182,200,20,'SKILL MOVES: HOW + WHEN',()=>{SETPG='moves';MVT=performance.now()},{c:'#9fd8ff',tc:'#14110a'});
 const T=SET.ctl==='touch';txt(T?'PHONE: DRAG TO RUN, FLICK TO JUKE, TAP TO DIVE':'COMPUTER: DRAG THE MOUSE TO RUN, ARROWS/WASD TO JUKE, SPACE TO DIVE',W/2,208,'#9fb7a0',1,'c',true);
 btn(W/2-50,222,100,22,'DONE',()=>{SETPG='';SETRST=false;if(inG)SETOPEN=false;else SCR='home'},{c:'#f2c230'});
 /* owner Nov 28: full reset, from the home screen's Settings only (not mid-game), with a confirm step */
 if(!inG)btn(8,222,130,22,'RESET VARSITY BOWL',()=>{SETRST=true},{c:'#c0392b',tc:'#fff'});
 if(SETRST){btns=[];btns.push({x:0,y:0,w:W,h:H,fn:()=>{}});rect(0,0,W,H,'rgba(0,0,0,.8)');panel(W/2-170,58,340,130,'rgba(20,8,10,.97)');rect(W/2-170,58,340,2,'#ff6b6b');
  txt('FULLY RESET VARSITY BOWL?',W/2,70,'#ff6b6b',2,'c');
  txt('ERASES ALL YOUR PROGRESS ON THIS DEVICE:',W/2,96,'#fff',1,'c',true);
  txt('COACH POINTS, TRAINING, DRILLS, FACILITIES, SEASONS,',W/2,108,'#cfd6e0',1,'c',true);txt('LINEUPS AND YOUR RECORD. THIS CAN\'T BE UNDONE.',W/2,119,'#cfd6e0',1,'c',true);
  btn(W/2-150,150,140,24,'YES, RESET',()=>vbReset(),{c:'#c0392b',tc:'#fff'});btn(W/2+10,150,140,24,'CANCEL',()=>{SETRST=false},{c:'#4a5a4c',tc:'#fff'})}}
let SETRST=false;
function drawPlayUI(){const S=G.pl;
 if(S&&S.pl.k==='ret'&&S.ret.k==='punt'&&!S.done&&S.t<S.snapT+1.4&&S.carrier&&!ptr.down)btn(W/2-45,H-26,90,16,'FAIR CATCH',()=>retEnd(S,'fair',S.carrier.x),{c:'#9fd8ff'});
 if(S.done)return;

 /* owner Nov 27: remind about the double tap while an RB or TE is carrying (first few carries of a game) */
 {const C=S.carrier;if(C&&(C.role==='rb'||C.role==='te'||C.role==='wr')&&!S.ko&&(C.cs||0)<1.6&&((G.dtH||0)<6||S.dtH)){if(!S.dtH){S.dtH=1;G.dtH=(G.dtH||0)+1}const hi=G.dtH||1,t=hi<=2?(C.role==='te'?'DOUBLE TAP OR HOLD: TRUCK':'DOUBLE TAP: SPIN/HURDLE  HOLD: TRUCK (RISKY)'):hi<=4?'FLICK FWD-DIAG: STIFF ARM  BACK: CUTBACK':'2 FINGERS: DEAD LEG  BACK-DIAG: PITCH';rect(W/2-tw(t,1)/2-4,H-16,tw(t,1)+8,11,'rgba(0,0,0,.6)');txt(t,W/2,H-14,'#ffe14a',1,'c')}}
 if(ptr.down&&ptr.moved>9&&S.carrier){}}
function drawResult(){
 const m=G.msg;if(!m)return;G.rt+=0;
 /* owner Nov 26: the player tag for the play (recognition), sliding in above the result */
 if(m.h){const h=m.h,k=clamp(G.rt/.22,0,1),ch=h.sub?44:34,cw=Math.max(240,Math.min(W-20,Math.max(tw(h.n,1),tw(h.act,1),tw(h.line||'',1),tw(h.sub||'',1))+70)),cx=Math.round(W/2-cw/2),cy=Math.round(134-ch-(1-k)*12);
  g.save();g.globalAlpha=k;panel(cx,cy,cw,ch,'rgba(8,13,24,.95)');rect(cx,cy,3,ch,h.c);
  [[-1,0],[1,0],[0,-1],[0,1]].forEach(([a,b])=>pxi(GSTAR,cx+8+a,cy+5+b,1,'#3a2400'));pxi(GSTAR,cx+8,cy+5,1,'#ffc400');pxi(GSTAR_HI,cx+8,cy+5,1,'#fff09a');
  const pc=posCol(h.pos==='QB'||h.pos==='RB'||h.pos==='WR'||h.pos==='TE'?h.pos:'QB'),px=cx+31;rect(px,cy+3,18,10,pc);txt(h.pos,px+9,cy+5,'#000',1,'c',true);
  txt(String(h.o),px+22,cy+5,ovC(h.o),1,'l');txt(h.n,px+22+tw(String(h.o),1)+6,cy+5,'#fff',1,'l');
  txt(h.act,px,cy+17,h.c,1,'l');if(h.line)txt('TODAY: '+h.line,px,cy+27,'#9fb7a0',1,'l',true);if(h.sub)txt(h.sub,px,cy+37,'#9fd8ff',1,'l',true);
  g.restore()}
 const y=146;rect(0,y-8,W,50,'rgba(0,0,0,.62)');
 const big=m.t.length<=16?3:2;txt(m.t,W/2,y,m.c,big,'c');if(m.s)txt(m.s,W/2,y+24,'#fff',1,'c');
 if(G.rt>.5&&!rpPending())txt('TAP TO CONTINUE',W/2,y+32,'#aab',1,'c',true)}
function drawXP(){rect(0,14,W,H-14,'rgba(0,0,0,.6)');txt('TOUCHDOWN!',W/2,30,'#ffe14a',3,'c');txt('AFTER THE TOUCHDOWN',W/2,62,'#fff',1,'c');
 btn(W/2-130,84,120,36,'KICK +1',xpKick,{c:'#9fd8ff'});btn(W/2+10,84,120,36,'GO FOR 2',xpTwo,{c:'#f2c230'});txt('2 POINTS: ONE PLAY FROM THE 2 YARD LINE',W/2,134,'#8fb39a',1,'c',true)}
function drawOpp(){
 const o=G.opp2,t=G.camOpp;rect(0,14,W,H-14,'rgba(0,0,0,.78)');
 lgo(G.opp.s||G.opp.n,W/2-tw((G.opp.n+' DRIVE').toUpperCase(),2)/2-40,18,28,1);txt(G.opp.n+' DRIVE',W/2+18,24,'#fff',2,'c');
 txt(o.why+'  /  BALL AT '+ylS(o.yl),W/2,44,'#9fb7a0',1,'c');
 const step=.5,shown=Math.min(o.lines.length,Math.floor(t/step)+1),done=t>o.lines.length*step+.3,RH=o.lines.length>6?14:18;
 panel(24,56,432,o.lines.length*RH+6,'rgba(8,13,24,.9)');
 o.lines.slice(0,shown).forEach((l,i)=>{const y=61+i*RH;rect(28,y-1,86,13,l.k===2?'#22314a':'#151d2c');txt(l.dd,71,y+2,'#f2c230',1,'c');
  const s2=l.txt.length>54?l.txt.slice(0,54):l.txt;txt(s2,122,y+2,l.c||'#fff',1)});
 const yb=62+o.lines.length*RH+6;
 if(done){txt(o.res,W/2,yb,o.col,2,'c');txt(o.sum+'  /  CLOCK -'+Math.floor(o.burnT/60)+':'+('0'+(o.burnT%60)).slice(-2),W/2,yb+20,'#9fb7a0',1,'c');
  btn(W/2-60,Math.min(H-26,yb+34),120,22,'CONTINUE',()=>oppApply(),{c:'#f2c230',sc:1})}
 else btn(W-70,H-22,64,16,'SKIP',()=>{G.camOpp=99},{c:'#4a5a4c',tc:'#cfe8cf'})}
const koSm=x=>x*x*(3-2*x);
function drawKickoff(k){
 const sm=koSm,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),t=k.t,tt=Math.max(0,t),u=Math.min(1,tt/k.T),ru=cl((t+.55)/.55,0,1),st=k.sty,dp=st==='deep'||st==='pdeep',from=k.from,to=k.to;
 if(!k.i0){k.i0=1;k.bn=0;k.ret.f=-1;
  k.c0=k.cov.map(p=>[p.x,p.y]);k.r0=k.rt.map(p=>[p.x,p.y]);k.rs=[k.ret.x,k.ret.y];
  let car=null;if(dp){if(!k.oob)car=k.ret}
  else{const pool=k.cp==='cov'||(st==='onside'&&k.rec)?k.cov:k.rt;let bd=1e9;pool.forEach(p=>{const d=Math.hypot(p.x-to,p.y-k.y1);if(d<bd){bd=d;car=p}});}
  k.car=car;k.cs=car?[car.x,car.y]:null}
 /* ball: progress, height by style (arc, or arc + shrinking bounces) */
 const xu=(dp||st==='pooch')?u:1-Math.pow(1-u,st==='squib'?1.45:1.3);
 let x=from+(to-from)*xu,yy=k.y0+(k.y1-k.y0)*xu,z=0,spin=u*7;
 const segs=dp?null:st==='pooch'?[[0,.74,k.h],[.74,.9,7],[.9,1,2.5]]:st==='squib'?[[0,.46,13],[.46,.7,8],[.7,.86,4.5],[.86,.95,2],[.95,1,0]]:[[0,.42,14],[.42,1,k.h]];
 if(!segs){z=k.h*4*u*(1-u);if(st==='pdeep')spin=-Math.atan2(k.h*4*(1-2*u),(to-from)/k.T*k.T)*1+Math.sin(tt*26)*.05}
 else{spin=u*(st==='pooch'?28:st==='squib'?20:16);let bi=0;segs.forEach((sg,i)=>{if(u>=sg[0])bi=i});const sg=segs[bi],ss=cl((u-sg[0])/(sg[1]-sg[0]),0,1);z=sg[2]*4*ss*(1-ss);
  if(bi>k.bn&&tt>0){k.bn=bi;dust(x,yy,5,'#d8c9a0');sfx.hit&&sfx.hit()}
  if(st==='squib')yy+=Math.sin(u*18)*2.5*(1-u)}
 if(!k.bn)k.bn=0;
 /* the kick: a pop of turf at contact, then a short slow-motion beat */
 if(k.pt&&t<0)z=12*(1-cl((t+.12)/.12,0,1)*.8);
 if(t>=0&&!k.fx0){k.fx0=1;burst(from,k.y0,6);grass(from,k.y0,10);dust(from,k.y0,8,'#d8c9a0');sfx.hit&&sfx.hit()}
 k.sl=(t>-.08&&t<.14)?.45:1;
 if(t>=0&&u<1){(k.tr=k.tr||[]).push([x,yy,z]);if(k.tr.length>(dp?22:10))k.tr.shift()}
 if(u>=1&&!k.fx1){k.fx1=1;dust(x,yy,6,'#d8c9a0');if(dp&&!k.oob)sfx.tap&&sfx.tap()}
 const T=k.T,rd=k.rd,w=cl((t-T)/Math.max(rd,.5),0,1),ws=sm(w),done=t>=T+rd;
 /* kicker: run-up, strike, follow through */
 const kk=k.ks[0];kk.x=from-60+53*ru+(t>0?koSm(cl(t/.4,0,1))*18:0);kk.y=CY;kk.f=1;kk.ph+=(t<-.22)?.3:0;kk.kP=t>-.22&&t<.7?t:null;
 /* owner Dec 4: the hands team RUNS: each man sprints downfield at his own steady speed (set so the lead man reaches the returner just as he is brought down), funnels toward the ball, then wraps up the returner. The returner is worked out first so they can chase him. */
 const TT=T+rd,fin0=(k.fin!=null?k.fin:to);
 let rx,ry;{const R0=k.ret;if(dp&&!k.oob){const e=sm(cl(tt/(T*.9),0,1));rx=k.rs[0]+(to-k.rs[0])*e;ry=k.rs[1]+(k.y1-k.rs[1])*e;if(u>=1&&k.fin!==to){rx=to+(k.fin-to)*ws;ry=k.y1+(CY-k.y1)*.35*ws+Math.sin(w*Math.PI*2)*11}}else{rx=to;ry=k.y1}}
 if(!k.cvv){k.cvv=k.cov.map((p,i)=>{const c0=k.c0[i],tx=fin0+9+(i*7)%26;return Math.max(40,(tx-c0[0]-14)/Math.max(.8,TT))*(i===k.lead?1:.8+.15*((i*5)%7)/6)});
  let bd=1e9;k.lead=0;k.cov.forEach((p,i)=>{const d=Math.abs(k.c0[i][1]-k.y1);if(d<bd){bd=d;k.lead=i}});k.cvv[k.lead]=Math.max(40,(fin0+9-k.c0[k.lead][0]-14)/Math.max(.8,TT))}
 k.cov.forEach((p,i)=>{const c0=k.c0[i],lead=i===k.lead,v=k.cvv[i],run=Math.max(0,t+.3);let px=c0[0]+14*ru+v*run,py=c0[1]+(ry-c0[1])*sm(cl(tt/Math.max(.5,TT),0,1))*(lead?.97:.3+.35*((i*3)%5)/4);
  if(!done)px=Math.min(px,rx-7-(lead?0:5+i*2));
  if(done){const e=sm(cl((t-TT)/.5,0,1)),sx2=fin0+9+(i*7)%26-18,sy2=ry+(i-4.5)*5;px+=(Math.min(px,rx+6+(i%3)*4)-px)*e;py+=(sy2-py)*e*.5}
  if(p===k.car){px=k.cs[0]+(to-k.cs[0])*sm(cl(u*1.05,0,1));py=k.cs[1]+(k.y1-k.cs[1])*sm(cl(u*1.05,0,1))}
  p.x=px;p.y=clamp(py,8,FH-8);p.f=1;p.moving=!done;if(t>=-.4&&!(t>TT))p.ph+=.2+Math.min(.1,v/900)});
 /* receiving team: backpedals into a wall around the catch (squib/onside: breaks to the ball), then blocks while the return runs */
 const catchX=dp&&!k.oob?to:to;
 k.rt.forEach((p,i)=>{const r0=k.r0[i],s=sm(cl(tt/(T*.85),0,1));let tx,ty;
  if(dp){tx=Math.min(r0[0],catchX-38-(i%3)*15);ty=r0[1]+(k.y1-r0[1])*.5;if(k.fin!==to&&!k.oob)tx+=(k.fin-catchX)*ws*(i%3<2?.8:.55)}
  else{tx=r0[0]+(to+6*(i%3)-r0[0])*.55;ty=r0[1]+(k.y1-r0[1])*.5}
  let px=r0[0]+(tx-r0[0])*s,py=r0[1]+(ty-r0[1])*s;
  if(p===k.car){px=k.cs[0]+(to-k.cs[0])*sm(cl(u*1.05,0,1));py=k.cs[1]+(k.y1-k.cs[1])*sm(cl(u*1.05,0,1))}
  p.x=px;p.y=py;p.f=-1;if(t>0&&!(t>T+rd))p.ph+=.2});
 /* returner (deep): drifts under the ball, arms up, catches, then runs it back to the spot weaving through the wall */
 const R=k.ret;
 if(dp){const e=sm(cl(tt/(T*.9),0,1));let px=k.rs[0]+(to-k.rs[0])*e,py=k.rs[1]+(k.y1-k.rs[1])*e;
  if(!k.oob&&u>=1&&k.fin!==to){px=to+(k.fin-to)*ws;py=k.y1+(CY-k.y1)*.35*ws+Math.sin(w*Math.PI*2)*11}
  R.x=px;R.y=py;R.f=-1;if(tt>0&&!(u>=1&&(k.tb||done)))R.ph+=.2;R.pose=(!k.oob&&u>.78&&u<1)?'up':null;if(!k.oob&&u>=1)R.ball=true}
 if(dp&&!k.oob&&u>=1){const e=sm(cl((t-TT)/.4,0,1));R.rot=-Math.PI*.5*e;R.air=Math.sin(e*Math.PI)*2;if(t>TT-.25)k.cov.forEach((p,i)=>{if(Math.hypot(p.x-R.x,p.y-R.y)<46)p.pose='reach'})}   /* the tackle: the first men there wrap him up and he goes down */
 if(k.car&&k.car!==R&&u>=1){k.car.ball=true;k.car.pose=null;if(k.car.f===undefined)k.car.f=-1}
 if(k.car&&k.car!==R&&u>.8&&u<1)k.car.pose='reach';
 if(k.car&&done&&!k.tk){k.tk=1;burst(k.car.x,k.car.y,8);if(dp&&k.fin!==to)sfx.hit&&sfx.hit()}
 const fo=k.car===R?R:k.car;
 /* camera follows the ball, then the carrier */
 const fx0=(u>=1&&fo)?fo.x:x;camT=clamp(fx0-190,0,FL-W);
 const sx=Math.round(x-camX),sy=Math.round(FT+yy);
 const all=[kk,...k.cov,...k.rt,R].sort((a,b)=>a.y-b.y);all.forEach(p=>drawPlayer(p));
 const loose=!(u>=1&&k.car);
 /* landing marker: a ring on the grass where it comes down, shrinking as it falls */
 if(t>0&&u<1&&(dp||st==='pooch')&&!k.oob){const rr=3+(1-u)*11;g.save();g.strokeStyle='rgba(255,255,255,'+(.25+.25*Math.sin(tNow*10)).toFixed(2)+')';g.lineWidth=1;g.beginPath();g.ellipse(Math.round(to-camX)+.5,Math.round(FT+k.y1)+.5,rr,rr*.38,0,0,7);g.stroke();g.restore()}
 if(loose&&z>14){g.fillStyle='rgba(255,255,255,.16)';g.fillRect(sx,sy-Math.round(z),1,Math.round(z))}
 if(loose){const sw=Math.max(2,6-Math.round(z/18));rect(sx-Math.round(sw/2),sy,sw,3,'rgba(0,0,0,.35)');
  if(k.tr&&t>0&&u<1){const n=k.tr.length;
   if(st==='pdeep'){g.save();g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1;for(let i=-1;i<=1;i++){const o=i*1.6;g.beginPath();g.moveTo(sx-Math.cos(spin)*5-Math.sin(spin)*o,sy-Math.round(z)-2+Math.sin(spin)*5-Math.cos(spin)*o);g.lineTo(sx-Math.cos(spin)*(12+(i+1)*3)-Math.sin(spin)*o,sy-Math.round(z)-2+Math.sin(spin)*(12+(i+1)*3)-Math.cos(spin)*o);g.stroke()}g.restore()}
   else if(n>7)[[3,.9,.28],[6,1.8,.14]].forEach(([b,da,al])=>{const q=k.tr[n-1-b];g.save();g.globalAlpha=al;fball(Math.round(q[0]-camX),Math.round(FT+q[1]-q[2]-2),spin-da);g.restore()})}
  if(k.tr)k.tr.forEach((q,i,A)=>{const a=(i+1)/A.length*.5;rect(Math.round(q[0]-camX),Math.round(FT+q[1]-q[2]-2),2,2,'rgba(255,255,255,'+a+')')});
  fball(sx,sy-Math.round(z)-2,t<0?-.9:spin)}
 if(t>0&&u<1&&!k.oob){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(W/2-100,36,200,13);txt('DIST '+Math.max(0,Math.round((x-from)/YD))+' YD',W/2-52,39,'#fff',1,'c',true)}
 rect(0,14,W,16,'rgba(0,0,0,.5)');txt(k.pt?'PUNT - '+(st==='pdeep'?'DEEP SPIRAL':'POOCH'):'KICKOFF - '+(dp?'DEEP':st==='squib'?'SQUIB':'ONSIDE'),W/2,18,'#fff',1,'c');
 if(done){rect(0,H-44,W,28,'rgba(0,0,0,.72)');txt(k.lab,W/2,H-38,'#fff',2,'c');if(t>T+rd+1.3&&!k.go){k.go=true;const a=k.after;G.kick=null;R.ball=false;R.pose=null;if(G.over)return toFinal();a()}}}
function drawKick(){
 const k=G.kick;if(k.kind==='ko')return drawKickoff(k);
 /* owner Dec 3: FG/XP: the ball sits on the kicker's foot for a moment and is pushed off (it was leaving the instant of contact and looked like it was just flying) */
 const kw=Math.max(0,k.t),tw=kw,u=Math.min(1,tw/k.T);let x=k.from+(k.to-k.from)*u,z=Math.sin(u*Math.PI)*k.h,yy=k.y0!=null?k.y0+(k.y1-k.y0)*u:CY,spin=u*9;
 if(k.pk){const w=Math.pow(u,k.pk);z=k.h*4*w*(1-w);spin=u*30;
  if(!k.fx0&&k.t>=0){k.fx0=1;burst(k.from,yy,6);grass(k.from,yy,10);dust(k.from,yy,8,'#d8c9a0');sfx.hit&&sfx.hit()}   /* contact: a pop of turf and a flash */
  if(!k.blkd&&k.t>=0)z+=k.h*.3*Math.sin(Math.PI*Math.max(0,Math.min(1,u/.22)));   /* owner Dec 4: it jumps off the foot instead of sliding along the grass */
  k.sl=(k.ok&&u>k.pu-.06&&u<k.pu+.08)?.4:1;   /* slow motion as it goes through */
  if(k.ok&&!k.fx1&&u>=k.pu){k.fx1=1;burst(x,yy,z);if(k.pow)fx.push({t:'SPLIT THE UPRIGHTS!',x:x-40,y:yy-z-24,l:1.1,c:'#ffe14a'})}
  if(u<1){(k.tr=k.tr||[]).push([x,yy,z]);if(k.tr.length>16)k.tr.shift()}}
 /* owner Nov 25: a blocked kick is actually blocked: the closest rusher leaps with his arms up, the ball smacks off his hands and bounces away */
 if(k.kind==='fg'&&!k.blkd){if(k.t<0){z=3;spin=-.6;x=k.from;yy=k.y0}if(k.t>-.1&&k.t<.14)k.sl=.45;if(k.pk==null&&!k.fx0&&k.t>=0){k.fx0=1;burst(k.from,yy,6);grass(k.from,yy,10);dust(k.from,yy,8,'#d8c9a0');sfx.hit&&sfx.hit()}}
 if(k.blkd){const B=k.blkd;if(!B.bp&&k.kf){let bd=1e9;k.kf.forEach(p=>{if(p.rush){const d=Math.abs(p.y-B.cy)+Math.abs(p.x-B.cx)*.5;if(d<bd){bd=d;B.bp=p}}});if(B.bp){B.bx=B.bp.x;B.by=B.bp.y}}
  const bp=B.bp,lt=Math.min(1,k.t/.2);if(bp){bp.x=B.bx+(B.cx+3-B.bx)*lt;bp.y=B.by+(B.cy-B.by)*lt;bp.f=-1;bp.pose='blk';bp.air=k.t<.7?Math.sin(Math.min(1,k.t/.7)*Math.PI)*9:0;if(k.t>.9)bp.pose=null}
  const c1=.18;if(k.t<c1){const v=k.t/c1;x=k.from+(B.cx-k.from)*v;yy=k.y0+(B.cy-k.y0)*v;z=4+12*v}else{if(!B.hit){B.hit=1;sfx.hit();fx.push({t:'BLOCKED!',x:B.cx,y:B.cy-40,l:1,c:'#ff5a5a'})}const v=k.t-c1;x=B.cx-34*v;yy=B.cy+B.sd*26*v;z=16+26*v-70*v*v;if(z<0){const v2=v-(13/35);z=Math.abs(8*Math.sin(v2*7))*Math.max(0,1-v2*1.5)}spin=k.t*22}}
 camT=k.kind==='fg'?clamp(Math.min(Math.max(x-200,k.from-130),GPX-W+60),0,FL-W):x-190;   /* owner Dec 4: the camera stays on the kick unit until the ball has really left (it used to whip away with the ball) */
 /* owner Dec 4: the kicker and holder in the field-goal / extra-point unit were never animated, so the ball just left the holder. Now the holder kneels beside the ball, the kicker runs up from behind and swings through it, and the ball pops off his foot. */
 if(k.kf&&k.kind==='fg'){const kk=k.kf.find(p=>p.role==='k'),hh=k.kf.find(p=>p.role==='h'),yk=k.y0!=null?k.y0:CY;
  if(kk&&hh){if(k.kst==null){k.kst=[kk.x,kk.y]}const ru=Math.max(0,Math.min(1,(k.t+.55)/.33)),e=ru*ru*(3-2*ru);
   kk.x=k.kst[0]+(k.from-11-k.kst[0])*e+(k.t>0?Math.min(1,k.t/.3)*13:0);kk.y=k.kst[1]+(yk-k.kst[1])*e;kk.f=1;kk.ph+=k.t<-.22?.3:0;kk.kP=k.t>-.22&&k.t<.7?k.t:null;
   hh.x=k.from-2;hh.y=yk+9;hh.f=1;hh.ball=false;hh.kneel=k.t<.45}}
 if(k.kf)k.kf.forEach(p=>{if(p.side&&k.t>.2){p.x-=10*(1/60);p.ph+=.1}drawPlayer(p)});
 else{if(!k.ks){k.ks=[mkP('k',0,k.from-40,CY,70,'K'),mkP('h',0,k.from-10,CY,70,'H')];k.ks.forEach(p=>p.f=1)}
  if(k.kind==='fg'&&!k.blkd){const K0=k.ks[0],H0=k.ks[1],yk=k.y0!=null?k.y0:CY,ru=Math.max(0,Math.min(1,(k.t+.55)/.33));
   K0.x=k.from-47+33*ru+(k.t>0?Math.min(1,k.t/.3)*14:0);K0.y=yk-22+27*ru+(k.t>0?Math.min(1,k.t/.3)*-3:0);K0.f=1;K0.ph+=k.t<-.22?.3:0;K0.kP=k.t>-.22&&k.t<.7?k.t:null;H0.x=k.from-9;H0.y=yk-1;H0.f=1;H0.kneel=k.t<.45}
  if(k.t<.75||k.kind==='ko')k.ks.forEach(p=>drawPlayer(p))}
 if(k.cov){const r=Math.min(1,k.t/(k.T*1.2));k.cov.forEach((p,i)=>{p.x=k.from-6+(k.to-k.from)*r*(.82+.02*i);p.y+=((k.y1||CY)-p.y)*.004*(i%3+1);p.ph+=.22;drawPlayer(p)})}
 if(k.rt)k.rt.forEach(p=>{if(u>.15){p.x+=(k.to-p.x)*.004;p.ph+=.15}drawPlayer(p)});
 if(k.ret){if(u>.2){k.ret.x+=(k.to-k.ret.x)*.05;k.ret.y+=(k.y1-k.ret.y)*.05;k.ret.ph+=.2}drawPlayer(k.ret)}
 if(k.kind==='ko'&&k.ks){const kk=k.ks[0];kk.x=Math.min(k.from-3,k.from-24+k.t*90);kk.ph+=.25}
 const sx=Math.round(x-camX),sy=Math.round(FT+yy);rect(sx-3,sy,6,3,'rgba(0,0,0,.35)');
 if(k.tr)k.tr.forEach((q,i,A)=>{const a=(i+1)/A.length*.55;rect(Math.round(q[0]-camX),Math.round(FT+q[1]-q[2]-2),2,2,(k.pow?'rgba(255,225,74,':'rgba(255,255,255,')+a+')')});
 fball(sx,sy-Math.round(z)-2,spin,k.kind==='fg'&&k.t>=0?1.5:1);
 if(k.kind!=='fg'){rect(0,14,W,16,'rgba(0,0,0,.5)');txt(k.kind==='punt'?'PUNT':'KICK',W/2,18,'#fff',1,'c')}
 if(u>=1){rect(0,H-44,W,28,'rgba(0,0,0,.72)');txt(k.lab,W/2,H-38,k.kind==='fg'?(k.ok?'#ffe14a':'#ff5a5a'):'#fff',2,'c');if(k.t>k.T+1.3&&!k.go){k.go=true;const a=k.after;G.kick=null;if(G.over)return toFinal();a()}}}
function drawMeter(){
 const M=G.meter,d=fgDist(),need=Math.min(1,d/(fgMaxR()*1.06));
 /* kick team */
 const kick=M.kt>0,el=(performance.now()-M.t0)/1000;
 if(!kick&&el>=KBLK1){M.done=true;M.kt=.001;M.blk=true}
 if(!kick){const push=clamp((el-1.2)/(KBLK1-1.2),0,1);G.kf.forEach(p=>{if(p.rush){p.x=p.ox-push*(p.ox-M.hx-6)*(Math.abs(p.oy-M.ky)<14?1:.55);p.y=p.oy+(M.ky-p.oy)*push*.35;p.ph+=.12*push}else if(p.role==='ol'||p.role==='te'){p.x=p.ox-push*18*(Math.abs(p.oy-M.ky)<14?1:.6)}})}
 if(el>KBLK0&&!kick){rect(0,H-48,W,14,'rgba(0,0,0,.5)');txt('HURRY! THEY ARE COMING THROUGH',W/2,H-45,'#ff8b5a',1,'c')}
 if(kick){M.kt+=1/60;const kk=M.kk;kk.x+=60/60;kk.ph+=.2;if(M.kt>.32&&!M.res){M.res=1;fgResolve();return}}
 [...G.kf].sort((a,b)=>a.y-b.y).forEach(p=>drawPlayer(p));
 const bx=Math.round(M.hx-camX),by=Math.round(FT+M.ky);fball(bx+1,by-2,-.9);
 /* aim line from the ball toward the posts */
 if(M.st>=1&&!kick){const L=150,ex=bx+Math.cos(M.a)*L,ey=by+Math.sin(M.a)*L;g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=3;g.beginPath();g.moveTo(bx,by);g.lineTo(ex,ey);g.stroke();{const z=aimZone(M);g.strokeStyle=M.a>=z[0]&&M.a<=z[1]?'#7dff7d':'#fff'}g.lineWidth=1.5;g.beginPath();g.moveTo(bx,by);g.lineTo(ex,ey);g.stroke()}
 /* power bar */
 const pw=220,px=W/2-pw/2,py=20,ph=14;rect(px-2,py-2,pw+4,ph+4,'#000');rect(px,py,pw,ph,'#111');
 const rw=Math.round(pw*need),fw=Math.round(pw*M.pw);rect(px,py,Math.min(fw,rw),ph,'#ff2a2a');if(fw>rw)rect(px+rw,py,fw-rw,ph,'#21e83c');
 rect(px+rw,py-3,1,ph+6,'rgba(255,255,255,.7)');
 txt(G.xpk?'EXTRA POINT':d+' YDS',W-8,py+3,'#fff',1,'r');
 /* timing help: the power bar shows a gold zone just past the line (full power needed + a little more) and flashes when you are in it */
 if(!kick&&M.st===0){const gx=px+rw,gw=Math.max(8,Math.round(pw*.16)),inG=M.pw>=need&&M.pw<=need+.16,fl=Math.sin(performance.now()/70)>0;g.strokeStyle=inG&&fl?'#fff':'#ffd23f';g.lineWidth=2;g.strokeRect(gx+.5,py-1.5,Math.min(gw,px+pw-gx)+.5,ph+3);txt(inG?'NOW!':'TAP IN THE GOLD',px+pw/2,py+ph+4,inG?'#7dff7d':'#ffd23f',1,'c')}
 /* the aim gauge: a marker sweeps left to right, tap while it is in the green */
 if(!kick&&M.st>=1){const gw=220,gx=W/2-gw/2,gy=H-64,gh=12,z=aimZone(M),sp2=.84,mp=a=>gx+gw*clamp((a-(M.a0-.42))/sp2,0,1),zl=Math.round(mp(z[0])),zr=Math.round(mp(z[1])),inZ=M.a>=z[0]&&M.a<=z[1];
  rect(gx-2,gy-2,gw+4,gh+4,'#000');rect(gx,gy,gw,gh,'#3a1010');rect(zl,gy,Math.max(3,zr-zl),gh,'#21e83c');rect(Math.round((zl+zr)/2),gy,1,gh,'#eaffea');
  const mx=Math.round(mp(M.a));rect(mx-1,gy-5,3,gh+10,inZ?'#fff':'#ffd23f');rect(mx-3,gy-7,7,3,inZ?'#fff':'#ffd23f');
  txt(inZ?'NOW! TAP!':'TAP WHEN IT IS IN THE GREEN',W/2,gy-16,inZ?'#7dff7d':'#fff',1,'c')}
 if(!kick){rect(0,H-30,W,16,'rgba(0,0,0,.6)');txt(M.st===0?'TAP TO SET THE POWER':'TAP TO KICK, AIM BETWEEN THE POSTS',W/2,H-26,'#fff',1,'c')}
 if(!M.done)btns.push({x:0,y:14,w:W,h:H-14,fn:()=>{}})}
function drawBanner(){rect(0,70,W,70,'rgba(0,0,0,.75)');txt(G.banner,W/2,82,'#f2c230',3,'c');txt(G.sub,W/2,114,'#fff',1,'c');btn(W/2-50,150,100,20,'CONTINUE',()=>advance(),{c:'#f2c230'})}
function drawFinal(){
 rect(0,14,W,H-14,'rgba(0,0,0,.78)');
 txt(G.win?'YOU WIN!':G.tie?'TIE GAME':'YOU LOSE',W/2,28,G.win?'#ffe14a':G.tie?'#fff':'#ff6a6a',4,'c');
 [0,1].forEach(i=>{const t=TEAMS[i].n.slice(0,12)+'  '+G.score[i],y=64+i*34;txt(t,W/2+18,y+8,'#fff',2,'c');lgo(TEAMS[i].lg,W/2+18-tw(t.toUpperCase(),2)/2-38,y-2,32,1)});
 const st=G.st;txt('PASS YDS '+st.py+'   RUSH YDS '+st.ry+'   TDS '+st.td,W/2,136,'#9fb7a0',1,'c');txt('COMP '+st.cmp+'/'+st.att+'   INT '+st.it+'   SACKS '+st.sk,W/2,148,'#9fb7a0',1,'c');if(G.rew)txt('+'+G.rew.cp+' COACH POINTS'+(G.rew.ch?' - CHALLENGE DONE!':' - CHALLENGE MISSED'),W/2,159,G.rew.ch?'#7dff7d':'#ffd23f',1,'c',true);
 if(G.box)return drawBox();
 /* owner Nov 25: every game ends on its box score (it opens by itself after 2.5 s), and CONTINUE is on the box score */
 G.fin=(G.fin||0)+1/60;if(G.fin>2.5){G.box=true;return}btn(W/2-70,172,140,24,'BOX SCORE  >',()=>{G.box=true},{sc:1,c:'#f2c230'})}
function finCont(){vClose();SCR=G.ssn?'season':G.vs?'home':'title';G=null}
/* box score: every player who recorded a stat, offense left, defense right */
function drawBox(B){B=B||{ps:G.ps,score:G.score,n0:TEAMS[0].n,n1:TEAMS[1].n,backL:'CONTINUE',back:finCont,res:G.win?'W':G.tie?'T':'L'};
 rect(0,B.top||14,W,H-(B.top||14),'#04080e');txt('BOX SCORE',W/2,18,'#f2c230',2,'c');{const rs=B.res||(B.score[0]>B.score[1]?'W':B.score[0]<B.score[1]?'L':'T');txt(rs==='W'?'WIN':rs==='L'?'LOSS':'TIE',W-12,20,rs==='W'?'#7dff7d':rs==='L'?'#ff6a6a':'#fff',2,'r');if(B.sim)txt('SIM',12,20,'#9fd8ff',2,'l')}txt(String(B.n0).slice(0,12)+' '+B.score[0]+' - '+B.score[1]+' '+String(B.n1).slice(0,12)+(B.sim?'  (SIMULATED)':''),W/2,36,'#cfe8cf',1,'c');
 const L=Object.values(B.ps||{}),v=(e,k)=>e.s[k]||0,nm=(e,m)=>shortN(e.n).slice(0,m);
 /* a section = title, column headers with their right edges, rows of [name, cells] */
 const col=(x,w,sections)=>{let y=50;sections.forEach(([title,cols,rows])=>{if(!rows.length)return;rect(x,y-2,w,10,'#22314a');txt(title,x+3,y,'#f2c230',1);cols.forEach(([h,cx])=>txt(h,x+cx,y,'#9fb7a0',1,'r'));y+=11;
   rows.forEach(([a,cells])=>{if(y>H-30)return;txt(a,x+3,y,'#fff',1);cells.forEach((c,i)=>txt(String(c),x+cols[i][1],y,'#fff',1,'r'));y+=9});y+=3})};
 const by=(f,sc)=>L.filter(f).sort((a,b)=>sc(b)-sc(a));
 col(8,228,[
  ['PASSING',[['C/ATT',140],['YDS',172],['TD',196],['INT',224]],by(e=>v(e,'att'),e=>v(e,'att')).map(e=>[nm(e,13),[v(e,'cmp')+'/'+v(e,'att'),v(e,'passYd'),v(e,'passTD'),v(e,'int')]])],
  ['RUSHING',[['CAR',140],['YDS',176],['TD',224]],by(e=>v(e,'car'),e=>v(e,'rushYd')).map(e=>[nm(e,13)+' '+e.p,[v(e,'car'),v(e,'rushYd'),v(e,'rushTD')]])],
  ['RECEIVING',[['REC',140],['YDS',176],['TD',224]],by(e=>v(e,'rec'),e=>v(e,'recYd')).map(e=>[nm(e,13)+' '+e.p,[v(e,'rec'),v(e,'recYd'),v(e,'recTD')]])],
  ['KICKING',[['FG',176],['XP',224]],by(e=>v(e,'fga')||v(e,'xpa'),e=>0).map(e=>[nm(e,13),[v(e,'fgm')+'/'+v(e,'fga'),v(e,'xpm')+'/'+v(e,'xpa')]])]]);
 col(244,228,[['DEFENSE',[['TKL',112],['TFL',134],['SK',152],['INT',176],['PD',196],['FF',220]],by(e=>['DL','LB','DB'].includes(e.p),e=>v(e,'tkl')*10+v(e,'sack')*5+v(e,'dInt')*8).map(e=>[nm(e,11)+' '+e.p,[v(e,'tkl'),v(e,'tfl'),v(e,'sack'),v(e,'dInt'),v(e,'pbu'),v(e,'ff')]])]]);
 if(!L.length)txt('NO PLAYER STATS FOR THIS GAME',W/2,110,'#9fb7a0',1,'c');
 btn(W/2-60,H-24,120,18,B.backL||'BACK',B.back,{c:'#f2c230'})}
function drawSBox(){bgPlain();drawBox({ps:SBOX.ps,score:SBOX.score,n0:SBOX.n0,n1:SBOX.n1,sim:SBOX.sim,top:0,backL:'CONTINUE',back:()=>{SBOX=null;SCR='season'}})}
function drawPause(){rect(0,0,W,H,'rgba(0,0,0,.7)');txt('PAUSED',W/2,70,'#fff',3,'c');txt('TAP TO RESUME',W/2,106,'#cfe8cf',1,'c');btns=[];if(G&&!G.vs&&!G.prac&&!G.over)btn(W/2-60,126,120,20,'SIMULATE REST',simRest,{c:'#9fd8ff'});btn(W/2-50,G&&!G.vs&&!G.prac?180:156,100,20,'SETTINGS',()=>{SETOPEN=true},{c:'#9fb7a0'});btn(W/2-70,G&&!G.vs&&!G.prac?206:182,140,20,'STARS + X-FACTORS',()=>{ABI={l:abList(),i:-1,g:true,p:true}},{c:'#ff9a4a',tc:'#14110a'});btn(W/2-50,G&&!G.vs&&!G.prac?154:130,100,20,'QUIT GAME',()=>{paused=false;const vs=G&&G.vs;if(vs)vTx({k:'bye'});vClose();SCR=G&&G.ssn?'season':vs?'home':'title';G=null},{c:'#ff8b5a'})}

