/* ---------- season screen (owner Nov 28): schedule, league table, rankings, bracket, offseason ---------- */
const SHORT=(s,n)=>String(s).toUpperCase().slice(0,n);
const recOf=(st,i)=>st.W[i]+'-'+st.L[i];
function ssTab(x,y,w,h,lab,on,fn){btns.push({x,y,w,h,fn});rect(x,y,w,h,on?'#f2c230':'#22314a');txt(lab,x+w/2,y+Math.round((h-7)/2),on?'#14110a':'#9fb7a0',1,'c',true)}
function tabSched(wd,x0){const n=SS.res.length,r0=SS.res,rh=Math.min(11.6,128/SS.reg);
 for(let i=0;i<SS.reg;i++){const x=x0,y=Math.round(47+i*rh),r=SS.res[i],cur=i===n&&!SS.done,sl=SS.sl[i];
  if(cur)rect(x-5,y-2,240,Math.min(11,rh+1),'rgba(242,194,48,.25)');
  txt('WK '+(sl.w||i+1),x,y,cur?'#f2c230':sl.lg?'#e8c04a':'#7d8aa3',1);
  if(sl.bye){txt('BYE',x+44,y,'#5d6a82',1);continue}
  if(ssRiv(i)&&!r){rect(x+150,y-2,30,10,'#7a1f2b');txt('RIVAL',x+165,y,'#ffc0c0',1,'c',true)}
  const o=sl.o;if(o){let nx=x+44;txt(sl.h?'VS':'AT',nx,y,'#5d6a82',1);nx+=14;if(lgKey(o.s||o.n)){rect(nx-1,y-2,11,11,'#000');lgo(o.s||o.n,nx,y-1,9)}txt(String(o.n).slice(0,12),nx+14,y,'#fff',1)}
  if(r&&!r.bye&&r.ps){const o2=sl.o||{};btns.push({x:x-5,y:y-2,w:240,h:Math.min(11,rh+1),fn:()=>{SBOX={ps:r.ps,score:[r.me,r.op],n0:CFG.team.n,n1:o2.n||'',sim:r.sim};SCR='sbox'}})}
  if(r&&!r.bye){const s0=(r.me>r.op?'W ':r.me<r.op?'L ':'T ')+r.me+'-'+r.op,rx=x+232,pw2=tw(s0,1)+6,pc=r.me>r.op?'#1f6b34':r.me<r.op?'#7a2b1f':'#3a4252';rect(rx-pw2,y-2,pw2,10,pc);rect(rx-pw2,y-2,pw2,1,sh(pc,.35));txt(s0,rx-3,y,'#fff',1,'r',true);if(r.sim)txt('SIM',rx-pw2-3,y,'#5d6a82',1,'r',true)}}}
function tabLeague(wd,x0){const st=wdStand(wd),mi=wdMe(wd),A=wdAl(wd,mi);
 if(A[0]==='Independent'){txt('INDEPENDENT',x0,52,'#f2c230',1);txt('NO LEAGUE SCHEDULE.',x0,66,'#cfe8cf',1,'l',true);txt('YOU PLAY 10 NON-LEAGUE GAMES AND',x0,77,'#cfe8cf',1,'l',true);txt('GET IN THE PLAYOFFS BY POWER RANK.',x0,88,'#cfe8cf',1,'l',true);return}
 const m=st.lg[lgK(A)];txt('TEAM',x0+28,47,'#7d8aa3',1);txt('ALL',x0+148,47,'#7d8aa3',1,'r');txt('LEAGUE',x0+190,47,'#7d8aa3',1,'r');txt('POWER',x0+236,47,'#7d8aa3',1,'r');
 m.forEach((i,k)=>{const y=58+k*12,me=i===mi;if(me)rect(x0-5,y-2,245,11,'rgba(242,194,48,.25)');
  txt(String(k+1),x0,y,k===0?'#ffd23f':'#7d8aa3',1);const nm=wd.t[i];if(lgKey(nm)){rect(x0+13,y-2,11,11,'#000');lgo(nm,x0+14,y-1,9)}
  txt(SHORT(nm,13),x0+28,y,me?'#ffd23f':'#fff',1);txt(recOf(st,i),x0+148,y,'#cfe8cf',1,'r');txt(st.lw[i]+'-'+st.ll[i],x0+190,y,k===0?'#ffd23f':'#cfe8cf',1,'r');txt('#'+st.rk[i],x0+236,y,'#9fd8ff',1,'r')});
 const yy=58+m.length*12+6;txt(lgLab(A)+' LEAGUE',x0,yy,'#f2c230',1,'l',true);txt('LEAGUE CHAMPION GETS AN AUTO PLAYOFF BID',x0,yy+11,'#7d8aa3',1,'l',true);
 txt(DIVN[A[2]]+'   POWER RANK #'+st.rk[mi]+' OF '+wd.nb,x0,yy+22,'#9fb7a0',1,'l',true)}
const RS=['SECTION','MY DIVISION','MY CONFERENCE'];
function tabRank(wd,x0){const st=wdStand(wd),mi=wdMe(wd),A=wdAl(wd,mi),sc=SS.rs||0;let L=st.ord.slice();
 if(sc===1)L=L.filter(i=>wdAl(wd,i)[2]===A[2]);else if(sc===2)L=L.filter(i=>wdAl(wd,i)[0]===A[0]);
 txt(RS[sc],x0,47,'#f2c230',1);txt('TAP RANKINGS TO SWITCH',x0+238,47,'#5d6a82',1,'r',true);
 const row=(i,k,y)=>{const me=i===mi;if(me)rect(x0-5,y-2,245,11,'rgba(242,194,48,.25)');txt(String(k),x0+14,y,'#7d8aa3',1,'r');const nm=wd.t[i];if(lgKey(nm)){rect(x0+20,y-2,11,11,'#000');lgo(nm,x0+21,y-1,9)}
  txt(SHORT(nm,13),x0+35,y,me?'#ffd23f':'#fff',1);txt('D'+(wdAl(wd,i)[2]===6?'5AA':wdAl(wd,i)[2]),x0+160,y,'#9fb7a0',1,'r');txt(recOf(st,i),x0+196,y,'#cfe8cf',1,'r');txt(String(Math.round(st.P[i]*100)),x0+236,y,'#9fd8ff',1,'r')};
 const top=L.slice(0,10);top.forEach((i,k)=>row(i,k+1,58+k*11));const me=L.indexOf(mi);
 if(me>=10){rect(x0-5,168,245,1,'#3a4252');row(mi,me+1,170)}}
function tabBrkt(wd,x0){const br=wd.br&&wd.myBr>=0?wd.br[wd.myBr]:null;
 if(!wd.br){const pj=wdProj(wd);if(!pj.in){txt('PLAYOFF PICTURE',x0,47,'#f2c230',1);txt('YOU WOULD MISS THE PLAYOFFS RIGHT NOW',x0,62,'#ff9a8a',1,'l',true);txt('POWER RANK #'+pj.rk+' OF '+wd.nb,x0,76,'#cfe8cf',1,'l',true);txt('WIN LEAGUE GAMES AND PLAY A TOUGH SCHEDULE.',x0,90,'#9fb7a0',1,'l',true);return}
  const st=wdStand(wd),f=pj.f.s,mi=wdMe(wd),w0=Math.max(0,Math.min(pj.seed-6,f.length-11));txt('PROJECTED: '+pj.n.replace('DIVISION','DIV')+' ('+f.length+' TEAMS)',x0,47,'#f2c230',1,'l',true);
  f.slice(w0,w0+11).forEach((i,k)=>{const y=58+k*10,me=i===mi;if(me)rect(x0-5,y-2,245,10,'rgba(242,194,48,.25)');txt('#'+(w0+k+1),x0+20,y,'#7d8aa3',1,'r');txt(SHORT(wd.t[i],14),x0+28,y,me?'#ffd23f':'#fff',1);txt(recOf(st,i),x0+196,y,'#cfe8cf',1,'r');txt(String(Math.round(st.P[i]*100)),x0+236,y,'#9fd8ff',1,'r')});return}
 if(!br){txt('CIF CHAMPIONS',x0,47,'#f2c230',1);wd.br.forEach((b,k)=>{const y=60+k*13;txt(SHORT(b.n.replace('DIVISION','DIV'),14),x0,y,'#9fb7a0',1);if(b.champ>=0){const nm=wd.t[b.champ];if(lgKey(nm)){rect(x0+115,y-2,11,11,'#000');lgo(nm,x0+116,y-1,9)}txt(SHORT(nm,16),x0+131,y,'#fff',1)}});return}
 const rs=br.rds.length,mi=wdMe(wd);let mr=-1;br.rds.forEach((q,k)=>{if(q.some(x=>x[1]===mi||x[2]===mi))mr=k});let ri=SS.bri==null||SS.bri>=rs?(mr>=0?mr:rs-1):SS.bri;if(ri<0)ri=0;const gm=br.rds[ri]||[];
 txt(br.n+(br.champ>=0&&br.champ===mi?'  CHAMPION!':''),x0,47,'#f2c230',1,'l',true);
 const nm=(i)=>(br.sd[i]?'('+br.sd[i]+') ':'')+SHORT(wd.t[i],10);
 gm.forEach((x,k)=>{const y=60+k*11,me=x[1]===mi||x[2]===mi;if(me)rect(x0-5,y-2,245,11,'rgba(242,194,48,.25)');
  const hw=x[3]>=0&&x[3]>x[4],aw=x[3]>=0&&x[4]>x[3];txt(nm(x[1]),x0,y,hw?'#fff':x[3]>=0?'#6b7487':'#cfd6e0',1);txt(x[3]>=0?x[3]+'-'+x[4]:'VS',x0+135,y,'#9fd8ff',1,'c',true);txt(nm(x[2]),x0+236,y,aw?'#fff':x[3]>=0?'#6b7487':'#cfd6e0',1,'r')});
 const lab=(rs===0?'':RDN2(br,ri));btns.push({x:x0,y:168,w:30,h:11,fn:()=>{SS.bri=Math.max(0,ri-1)}});rect(x0,168,30,10,'#22314a');txt('<',x0+15,170,'#cfe8cf',1,'c',true);
 btns.push({x:x0+210,y:168,w:30,h:11,fn:()=>{SS.bri=Math.min(rs-1,ri+1)}});rect(x0+210,168,30,10,'#22314a');txt('>',x0+225,170,'#cfe8cf',1,'c',true);txt(lab,x0+120,170,'#f2c230',1,'c',true)}
const RDN2=(br,ri)=>{const P=br.P;const left=P/Math.pow(2,ri);return ({2:'FINAL',4:'SEMIFINAL',8:'QUARTERFINAL',16:'ROUND OF 16',32:'ROUND OF 32'})[left]||'ROUND '+(ri+1)};
function drawSeason(){
 const wd=SS.wd,mi=wdMe(wd),A=wdAl(wd,mi),w=ssWins(),l=ssLoss(),n=SS.res.length,tab=SS.tab||'SCHED',x0=28;
 bgHero();rect(0,0,W,H,'rgba(4,8,14,.6)');
 {const c1=CFG.team.c1||'#1d4ed8',hc=lum(c1)<40?sh(c1,.25):c1;rect(0,0,W,24,hc);rect(0,0,W,1,sh(hc,.4));rect(0,23,W,1,'#000');rect(0,24,W,1,'#f2c230');if(lgKey(CFG.team.s)){rect(45,2,20,20,'#000');lgo(CFG.team.s,46,3,18)}
  txt(String(CFG.team.n)+' '+wd.yr+' SEASON',70,5,lum(hc)>150?'#111':'#fff',1,'l');txt(lgLab(A)+' - '+DIVN[A[2]]+' - '+(SS.lk||SS.res.some(r=>!r.bye)?LVL[SS.lvl].n:'PICK A DIFFICULTY'),70,15,lum(hc)>150?'#333':'rgba(255,255,255,.7)',1,'l',true);
  rect(W-62,3,56,18,'#000');rect(W-61,4,54,16,'#14110a');txt(w+'-'+l,W-34,8,'#ffd23f',1,'c')}
 btn(4,5,36,14,'BACK',()=>{SCR='title'},{c:'#4a5a4c',tc:'#cfe8cf'});
 panel(20,30,440,150,'rgba(8,13,24,.94)');rect(20,30,250,13,'#22314a');
 [['SCHED','SCHEDULE'],['LEAGUE','LEAGUE'],['RANK','RANKINGS'],['BRKT','BRACKET']].forEach(([k,lab],i)=>{const on=tab===k;ssTab(22+i*62,31,60,11,lab,on,()=>{if(on&&k==='RANK')SS.rs=((SS.rs||0)+1)%3;else{SS.tab=k;SS.bri=null}})});
 rect(280,30,180,13,'#22314a');txt('PLAYOFFS',288,33,'#f2c230',1);rect(274,30,2,150,'#000');
 if(tab==='SCHED')tabSched(wd,x0);else if(tab==='LEAGUE')tabLeague(wd,x0);else if(tab==='RANK')tabRank(wd,x0);else tabBrkt(wd,x0);
 /* right column: the player's own playoff path, or the playoff picture */
 const np=SS.sl.length-SS.reg;
 if(np>0){for(let k=0;k<np;k++){const i=SS.reg+k,sl=SS.sl[i],r=SS.res[i],y=48+k*29,cur=i===n&&!SS.done;if(cur)rect(283,y-2,174,26,'rgba(242,194,48,.25)');
   txt(sl.bye?'BYE WEEK':SHORT(sl.pn,14),288,y,cur?'#f2c230':'#7d8aa3',1,'l',true);if(sl.bye)continue;const o=sl.o;if(o){if(lgKey(o.s||o.n)){rect(287,y+9,11,11,'#000');lgo(o.s||o.n,288,y+10,9)}txt((sl.sd?'('+sl.sd+') ':'')+SHORT(o.n,13),302,y+11,'#fff',1,'l',true)}
   if(r&&!r.bye&&r.ps){const o2=sl.o||{};btns.push({x:283,y:y-2,w:174,h:26,fn:()=>{SBOX={ps:r.ps,score:[r.me,r.op],n0:CFG.team.n,n1:o2.n||'',sim:r.sim};SCR='sbox'}})}
   if(r&&!r.bye){const s0=(r.me>r.op?'W ':'L ')+r.me+'-'+r.op,pw2=tw(s0,1)+6,pc=r.me>r.op?'#1f6b34':'#7a2b1f';rect(456-pw2,y-1,pw2,10,pc);txt(s0,453,y+1,'#fff',1,'r',true)}}}
 else{const pj=wdProj(wd),st=wdStand(wd),L=[];L.push('POWER RANK #'+pj.rk+' OF '+wd.nb);
  if(A[0]!=='Independent'){const m=st.lg[lgK(A)],p=m.indexOf(mi)+1;L.push('LEAGUE: '+p+(p===1?'ST':p===2?'ND':p===3?'RD':'TH')+' OF '+m.length+' ('+st.lw[mi]+'-'+st.ll[mi]+')')}
  L.push(pj.in?'IN: '+pj.n.replace('DIVISION','DIV')+' #'+pj.seed+' SEED':'OUT OF THE FIELD RIGHT NOW');
  L.push(pj.in&&pj.k===0?'OPEN: TOP 4 IN SECTION':'TOP '+(pj.B||0)+' OF YOUR DIV GET IN');
  L.forEach((s,k)=>txt(s,288,50+k*13,k===2?(pj.in?'#7dff7d':'#ff9a8a'):'#cfe8cf',1,'l',true));
  txt('GOLD WEEK: LEAGUE GAME',288,118,'#e8c04a',1,'l',true);txt('LEAGUE TITLE: AUTO BID',288,131,'#9fb7a0',1,'l',true);txt('TOUGH SCHEDULE RAISES POWER',288,144,'#9fb7a0',1,'l',true)}
 if(!SS.done&&!SS.msg&&SS.sl[n]&&!SS.sl[n].bye){const ch=ssChal(n),rv=ssRiv(n);txt((rv?'RIVALRY WEEK, DOUBLE CP!  ':'')+'CHALLENGE: '+ch.t+'  +'+CH_CP+' CP',W/2,186,rv?'#ff6b6b':'#ffd23f',1,'c')}
 else txt(SS.msg||'',W/2,186,SS.champ?'#ffe14a':'#cfe8cf',SS.champ?2:1,'c');if(SS.pmsg)txt(SS.pmsg,W/2,198,'#9fd8ff',1,'c',true);else if(SS.res.some(x=>x.ps))txt('TAP A RESULT FOR ITS BOX SCORE',W/2,198,'#5d6a82',1,'c');
 if(!SS.done&&!ssLk()){txt('CHOOSE YOUR DIFFICULTY · LOCKED FOR THE WHOLE SEASON',W/2,198,'#f2c230',1,'c',true);
  LVL.forEach((q,i)=>btn(W/2-150+i*102,208,96,24,q.n,()=>{SS.lvl=i;SS.lk=true;ssSave()},{c:['#7dff7d','#f2c230','#ff8b5a'][i]}))}
 else if(!SS.done){btn(36,208,132,24,'PLAY '+ssLab(ssIdx()),ssPlay,{c:'#f2c230'});btn(174,208,100,24,'SIMULATE',ssSim,{c:'#9fd8ff'});btn(280,208,124,24,ssIdx()<SS.reg?'SIM REST OF SEASON':'SIM PLAYOFFS',ssSimAll,{c:'#7d8aa3'})}
 else btn(W/2-70,208,140,24,'OFFSEASON',()=>{SCR='offs'},{c:'#f2c230'})}
function drawOff(){const wd=SS.wd,nx=wd.nx,I=nx.info,mi=wdMe(wd),st=wdStand(wd),rg=wd.reg||{},x0=28;
 bgHero();rect(0,0,W,H,'rgba(4,8,14,.72)');
 rect(0,0,W,24,'#14110a');rect(0,23,W,1,'#f2c230');txt(wd.yr+' SEASON COMPLETE',W/2,8,'#ffd23f',1,'c');btn(4,5,36,14,'BACK',()=>{SCR='season'},{c:'#4a5a4c',tc:'#cfe8cf'});
 panel(14,30,226,170,'rgba(8,13,24,.94)');rect(14,30,226,13,'#22314a');txt('THIS SEASON',22,33,'#f2c230',1);
 txt(SS.msg||'',22,48,SS.champ?'#ffe14a':'#cfe8cf',1,'l',true);
 txt('RECORD '+recOf(st,mi)+'   LEAGUE '+(rg.lgn?rg.lw+'-'+rg.ll:'NONE'),22,60,'#fff',1,'l',true);
 txt(rg.lgn?'LEAGUE FINISH: '+rg.place+(rg.place===1?'ST (CHAMPS)':rg.place===2?'ND':rg.place===3?'RD':'TH')+' OF '+rg.lgn:'INDEPENDENT',22,71,rg.place===1?'#ffd23f':'#cfe8cf',1,'l',true);
 txt('POWER RANK #'+I.rk+' OF '+wd.nb,22,82,'#9fd8ff',1,'l',true);
 txt('CIF CHAMPIONS',22,98,'#f2c230',1);I.champs.forEach(([nm,ch],k)=>{const y=110+k*11;txt(SHORT(nm.replace('DIVISION','DIV').replace(' DIVISION',''),9),22,y,'#7d8aa3',1,'l',true);if(lgKey(ch)){rect(86,y-2,11,11,'#000');lgo(ch,87,y-1,9)}txt(SHORT(ch,15),101,y,ch===wd.me?'#ffd23f':'#fff',1,'l',true)});
 panel(246,30,220,170,'rgba(8,13,24,.94)');rect(246,30,220,13,'#22314a');txt('NEXT SEASON: '+(wd.yr+1),254,33,'#f2c230',1);
 txt('LEAGUE',254,50,'#7d8aa3',1,'l',true);txt(I.lg1,254,60,I.mv==='UP'?'#7dff7d':I.mv==='DOWN'?'#ff9a8a':'#fff',1,'l',true);
 txt(I.mv==='UP'?'PROMOTED FROM '+I.lg0:I.mv==='DOWN'?'RELEGATED FROM '+I.lg0:I.lg1==='INDEPENDENT'?'STILL INDEPENDENT':'STAYING IN YOUR LEAGUE',254,70,I.mv==='UP'?'#7dff7d':I.mv==='DOWN'?'#ff9a8a':'#9fb7a0',1,'l',true);
 txt('DIVISION',254,86,'#7d8aa3',1,'l',true);txt(DIVN[I.d1]+(I.d1<I.d0?'  MOVED UP':I.d1>I.d0?'  MOVED DOWN':'  SAME'),254,96,I.d1<I.d0?'#7dff7d':I.d1>I.d0?'#ff9a8a':'#fff',1,'l',true);
 const dl=I.sos1-I.sos0;txt('SCHEDULE',254,112,'#7d8aa3',1,'l',true);txt((dl>=1?'TOUGHER':dl<=-1?'EASIER':'ABOUT THE SAME')+'  AVG OPP OVR '+Math.round(I.sos1),254,122,dl>=1?'#ff9a8a':dl<=-1?'#7dff7d':'#fff',1,'l',true);
 txt(I.n+' LEAGUE SWAPS ACROSS THE SECTION',254,138,'#5d6a82',1,'l',true);
 const H2=(SS.hist||[]).slice(-2).concat([SS.sum]).filter(Boolean).slice(-3);H2.forEach((h,k)=>txt(h.yr+'  '+h.w+'-'+h.l+'  '+SHORT(h.po||'',20),254,152+k*10,'#9fb7a0',1,'l',true));
 btn(W/2-70,208,140,24,'NEXT SEASON',()=>{ssNextYear();SCR='season'},{c:'#f2c230'});
 btn(14,212,92,16,SS.cf?'SURE? TAP AGAIN':'START OVER',()=>{if(!SS.cf){SS.cf=1;return}ssNew();SCR='season'},{c:SS.cf?'#ff6b6b':'#2a3346',tc:SS.cf?'#14110a':'#8a93a6'})}
/*PBK-BEGIN*/
/* ---------- PLAYBOOK (owner Nov 28: build a playbook, draw your own plays) ----------
   Saved on this device in localStorage 'vs-vb-pbook': {plays:[{id,n,k:'pass'|'run',r:{wr0:[[dx,dy]..],..},bk:{key:1},hot:key,on:1}],auto:'mix'|'mine'|'stock'}
   Route points use the same offsets as PLAYS (px from the player's start spot, x forward, y down). Players: X = wr0 (top), Z = wr1 (bottom),
   H = wr2 (slot), Y = te, RB. BLOCK keeps a player in to protect: each blocker buys the QB a little more time (custom plays only, in setupPlay).
   Screens: SCR 'pbook' (the binder) and 'pdraw' (the chalkboard designer). In a game, PLAYBOOK in the pre-snap opens the 'select' phase
   (tabs MY PLAYS / STOCK) and the play caller (toSelect) uses pbAuto(): STOCK, MIX (half yours) or MY PLAYS. */
const PBK='vs-vb-pbook',PBMAX=16;
const PB=Object.assign({plays:[],auto:'mix',adv:0},loadJ(PBK));if(!Array.isArray(PB.plays))PB.plays=[];PB.plays.forEach(c=>{if(c&&c.k==='run'){c.k='pass';if(['give','toss','option','reverse','jet'].includes(c.tr)){c.tr=null;c.hot=null}}});/* owner Dec 2: your saved run plays become pass plays */
const pbSave=()=>saveJ(PBK,PB);
const PBL={wr0:'X',wr1:'Z',wr2:'H',te:'Y',rb:'RB'},PBC={wr0:'#5ff2ff',wr1:'#ff6bd6',wr2:'#a6ff4d',te:'#ff9a3a',rb:'#ffd23f'};
/* where everyone lines up, relative to the line of scrimmage (shotgun, as in setupPlay) */
const PBF={wr0:[-3,14],wr1:[-3,FH-14],wr2:[-12,38],te:[-4,CY+50],rb:[-46,CY+16]};
/* owner Nov 28 (v778): the five linemen can move too (pulls, climbs, screen releases). c.bp = block paths for linemen and for anyone set to BLOCK */
const OLK=['ol0','ol1','ol2','ol3','ol4'];OLK.forEach((k,i)=>{PBF[k]=[-7,CY-28+i*14];PBL[k]=['LT','LG','C','RG','RT'][i];PBC[k]='#f4f1e6'});
/* owner Nov 28 (v785): formations. Only the five skill spots move (offsets from the line: [x, y]); c.fm names one, none = spread. */
const PBF0={};RK.forEach(k=>PBF0[k]=PBF[k].slice());
const mir=f=>{const o={};RK.forEach(k=>o[k]=[f[k][0],FH-f[k][1]]);return o};
const PBFM={SPREAD:PBF0,
 'TRIPS R':{wr0:[-3,14],wr1:[-3,178],wr2:[-9,154],te:[-4,130],rb:[-46,CY-16]},
 'BUNCH R':{wr0:[-3,14],wr1:[-3,180],wr2:[-9,158],te:[-8,138],rb:[-46,CY-16]},
 'EMPTY':{wr0:[-3,14],wr2:[-10,42],wr1:[-3,178],te:[-10,152],rb:[-6,128]},
 /* owner Dec 2: two backs. The TE lines up as the second back (H-back) and runs routes like a receiver */
 'SPLIT BACKS':{wr0:[-3,14],wr2:[-10,44],wr1:[-3,176],te:[-44,CY-23],rb:[-44,CY+23]},
 'OFFSET R':{wr0:[-3,14],wr1:[-3,178],wr2:[-9,156],te:[-34,CY-26],rb:[-50,CY+20]}};
PBFM['OFFSET L']=mir(PBFM['OFFSET R']);PBFM['TRIPS L']=mir(PBFM['TRIPS R']);PBFM['BUNCH L']=mir(PBFM['BUNCH R']);PBFM['TRIPS L'].rb=[-46,CY+16];PBFM['BUNCH L'].rb=[-46,CY+16];
const PBFN=['SPREAD','TRIPS R','TRIPS L','BUNCH R','BUNCH L','EMPTY','SPLIT BACKS','OFFSET R','OFFSET L'];
const pbForm=c=>{const f=PBFM[c&&c.fm]||PBF0;RK.forEach(k=>{PBF[k]=f[k].slice()})};
const PBQO={'PULL UP':()=>[[-8,0],[-10,-64],[34,-84]],'PULL DN':()=>[[-8,0],[-10,64],[34,84]],CLIMB:()=>[[56,0]],'SCREEN UP':()=>[[22,-40],[52,-52]],'SCREEN DN':()=>[[22,40],[52,52]],'KICK OUT':s=>[[-6,0],[2,-50*s],[20,-90*s]]};
const PBQB={CRACK:s=>[[18,34*s]],'LEAD UP':s=>[[34,-6*s],[90,-10*s]],'PASS PRO':()=>[[-14,0]],STALK:s=>[[44,0]]};
const isBk=(c,k)=>OLK.includes(k)||!!(c.bk&&c.bk[k]);
const PBN1=['TRIPS','BUNCH','TWINS','SPREAD','EMPTY','ACE','DOUBLES','GUN','PISTOL','SLOT','WING','STACK','FLEX','HEAVY'],
 PBN2=['VIPER','GHOST','BLACKOUT','LASER','NOVA','RIPTIDE','INFERNO','MIRAGE','CYCLONE','HAVOC','ECLIPSE','STEALTH','JETSTREAM','WILDFIRE','PHANTOM','TORPEDO','QUASAR','VOLT','COBRA','RAZOR','THUNDER','ORBIT','FURY','SHADOW','BLITZ','COMET'];
function pbName(){for(let t=0;t<20;t++){let n=pick(PBN1)+' '+pick(PBN2);if(Math.random()<.35)n+=' '+(10+Math.floor(Math.random()*89));if(n.length<=16&&!PB.plays.some(p=>p.n===n))return n}return 'PLAY '+(PB.plays.length+1)}
/* turn a saved custom play into a play object setupPlay understands */
function pbPlay(c){pbForm(c);const r={},hold=[];RK.forEach(k=>{if(c.bk&&c.bk[k]){r[k]=[[6,0]];hold.push(k)}else if(c.r[k]&&c.r[k].length)r[k]=c.r[k].map(q=>q.slice())});
 if(c.k==='run'&&!r.rb){r.rb=[[26,-10],[110,-10]]}
 const tr=PBTRS[c.k].includes(c.tr)?c.tr:null,mo=c.mo&&c.mo.p&&c.mo.p.length?{k:c.mo.k,t:c.mo.t,p:c.mo.p.map(q=>q.slice())}:null;
 const bp={};if(c.bp)for(const k in c.bp){if((OLK.includes(k)||(c.bk&&c.bk[k]))&&c.bp[k]&&c.bp[k].length)bp[k]=c.bp[k].map(q=>q.slice())}
 return {id:c.id,n:c.n,k:c.k,fm:PBFM[c.fm]&&c.fm!=='SPREAD'?c.fm:null,r,hold:hold.length?hold:null,hot:c.hot||null,cust:1,tr,mo,bc:tr==='jet'&&mo?mo.k:tr==='give'&&c.hot?c.hot:null,bp,gm:c.gm==='pitch'?'pitch':'hand',pp:c.gm==='pitch'&&c.tr==='give'?(c.pp!=null?c.pp:pbMesh(c,c.hot).at):null}}
/* tricks you can pick per play type, and pre-snap motion presets (offsets from the player's spot; s = +1 toward the middle) */
const PBTRS={pass:[null,'pa','flea','shovel','bubble','screen'],run:[null,'give','toss','reverse','jet']};
const PBTRD={bubble:['QUICK BUBBLE TO THE SLOT:','YOU THROW IT, X BLOCKS'],screen:['LINEMEN LET THEM IN, THEN','RELEASE: YOU THROW IT'],give:['PICK WHO GETS IT, DRAW','HIS ROUTE THROUGH THE RING'],bubble:['QUICK FLIP TO THE SLOT,','THE OUTSIDE MAN BLOCKS'],screen:['LINEMEN LET THEM IN, THEN','RELEASE: RB GETS A WALL'],pa:['FAKE THE HANDOFF, THE','LINEBACKERS BITE: GO DEEP'],flea:['HANDOFF, THE RB PITCHES','IT BACK, QB LAUNCHES IT'],shovel:['QB FLIPS IT SHORT TO THE','HOT READ AUTOMATICALLY'],
 toss:['QB PITCHES TO THE RB ON','THE RUN: GET TO THE EDGE'],option:['QB KEEPS IT, RB TRAILS:','PITCH IT: FLICK BACK / P'],reverse:['RB HANDS IT TO A RECEIVER','GOING THE OTHER WAY'],jet:['THE MAN IN MOTION GETS','THE BALL AT FULL SPEED']};
const PBMO=[null,'JET','ORBIT','SHIFT'];
function pbMoP(k,t){const f=PBF[k],s=pbSide(k),fx=f[0],fy=f[1],o=a=>a.map(q=>[Math.round(q[0]-fx),Math.round(q[1]-fy)]);
 if(t==='JET')return o([[-18,clamp(CY+40*s,18,FH-18)]]);
 if(t==='ORBIT')return o([[-34,fy+(CY-fy)*.5],[-64,CY],[-40,clamp(CY+46*s,18,FH-18)]]);
 if(t==='SHIFT')return o([[Math.min(fx,-4),clamp(fy+34*s,12,FH-12)]]);return null}
/* the mesh: how close does player k's route (from where he is at the snap) come to the QB in the gun, and how far has he run by then */
const PBQM=[-46,CY],PBMR=12,PBPR=36;/* handoff ring ~1 yard, pitch ring ~3 yards (a pitch must go sideways or back) */
const pbR=c=>c&&c.gm==='pitch'?PBPR:PBMR;
/* v782 pitch point: you put a point on his route and he gets the ball right there (it has to be level with or behind the QB, within 5 yards) */
const PBPX=60;
function pbRoutePts(c,k){const f=PBF[k],e=c.mo&&c.mo.k===k&&c.mo.p&&c.mo.p.length?c.mo.p[c.mo.p.length-1]:[0,0],x0=f[0]+e[0],y0=f[1]+e[1];return [[x0,y0]].concat((c.r[k]||[]).map(q=>[x0+q[0],clamp(y0+q[1],8,FH-8)]))}
function pbAt(pts,d){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=L){const u=L?d/L:0;return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]}d-=L}return pts[pts.length-1]}
function pbProj(pts,x,y){let best=1e9,bd=0,run=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(L*L),0,1),px=a[0]+dx*u,py=a[1]+dy*u,d=Math.hypot(x-px,y-py);if(d<best){best=d;bd=run+L*u}run+=L}return {d:best,at:bd}}
function pbPP(c){if(c.tr!=='give'||c.gm!=='pitch'||!c.hot)return null;const pts=pbRoutePts(c,c.hot);let at=c.pp;if(at==null)at=pbMesh(c,c.hot).at;const p=pbAt(pts,at),ok=p[0]<=PBQM[0]+6&&Math.hypot(p[0]-PBQM[0],p[1]-PBQM[1])<=PBPX;return {at,p,ok}}
function pbMesh(c,k){if(!k)return {d:1e9,at:0};const f=PBF[k],e=c.mo&&c.mo.k===k&&c.mo.p&&c.mo.p.length?c.mo.p[c.mo.p.length-1]:[0,0],pt=c.gm==='pitch',R=pbR(c),lat=(px)=>!pt||px<=PBQM[0]+6;let x=f[0]+e[0],y=f[1]+e[1],best=lat(x)?Math.hypot(x-PBQM[0],y-PBQM[1]):1e9,at=0,run=0;if(pt&&best<=R)return {d:best,at:0};
 for(const q of (c.r[k]||[])){const nx=f[0]+e[0]+q[0],ny=clamp(f[1]+e[1]+q[1],8,FH-8),L=Math.hypot(nx-x,ny-y);for(let i=1;i<=12;i++){const u=i/12,px=x+(nx-x)*u,py=y+(ny-y)*u,d=lat(px)?Math.hypot(px-PBQM[0],py-PBQM[1]):1e9;if(d<best){best=d;at=run+L*u;if(pt&&d<=R)return {d,at}}}run+=L;x=nx;y=ny}return {d:best,at}}
/* a route that goes through the mesh, then turns upfield the way he was heading */
function pbMeshRt(k,c){if(c&&c.gm==='pitch'){const e=c.mo&&c.mo.k===k&&c.mo.p&&c.mo.p.length?c.mo.p[c.mo.p.length-1]:[0,0],x=PBF[k][0]+e[0],y=PBF[k][1]+e[1],s=y<CY-4?1:-1;return [[-50-x,CY-26*s-y],[-30-x,CY+30*s-y],[70-x,CY+60*s-y]].map(q=>q.map(Math.round))}const e=c&&c.mo&&c.mo.k===k&&c.mo.p&&c.mo.p.length?c.mo.p[c.mo.p.length-1]:[0,0],x=PBF[k][0]+e[0],y=PBF[k][1]+e[1],s=y<CY-4?1:-1;return [[-40-x,CY-y],[-6-x,CY+26*s-y],[90-x,CY+40*s-y]].map(q=>q.map(Math.round))}
const pbMoE=(c,k)=>c.mo&&c.mo.k===k&&c.mo.p&&c.mo.p.length?c.mo.p[c.mo.p.length-1]:[0,0];
const pbMine=()=>PB.plays.filter(p=>p.on!==0);
/* auto play call between downs */
function pbAuto(ex){const m=pbMine(),mode=m.length?PB.auto:'stock';
 /* owner Nov 29: random every time, from stock plays (passes AND runs), your plays, or both; never the same play twice in a row */
 const st=()=>{const a=PLAYS.filter(p=>p!==ex&&!(ex&&ex.id&&p.id===ex.id)),two=(CFG.ros||{}).twoBack&&Math.random()<.6,b=two?a.filter(p=>/^(SPLIT BACKS|OFFSET)/.test(p.fm||'')):[];return pick(b.length?b:a)};/* owner Dec 4: two real backs = the double-back sets come up more often */
 const my=()=>{const a=m.length>1?m.filter(c=>!ex||c.id!==ex.id):m;return pbPlay(pick(a))};
 return mode==='stock'?st():mode==='mine'?my():(Math.random()<.5?st():my())}
/* quick routes: s = +1 toward the middle of the field for this player, -1 toward his sideline */
const PBQ={GO:s=>[[220,0]],SLANT:s=>[[24,0],[110,60*s]],OUT:s=>[[72,0],[78,-46*s]],DIG:s=>[[100,0],[106,80*s]],POST:s=>[[100,0],[210,60*s]],
 CORNER:s=>[[100,0],[200,-56*s]],CURL:s=>[[110,0],[96,10*s]],FLAT:s=>[[12,-20*s],[44,-50*s]],WHEEL:s=>[[12,-28*s],[60,-44*s],[210,-44*s]],
 DRAG:s=>[[20,0],[44,40*s],[90,120*s]],COMEBK:s=>[[150,0],[132,-20*s]],SEAM:s=>[[30,0],[200,18*s]]};
const PBQR={DIVE:()=>[[26,-10],[110,-10]],'SWEEP UP':()=>[[10,-30],[58,-58],[110,-58]],'SWEEP DN':()=>[[10,14],[56,38],[110,38]],
 COUNTER:()=>[[8,22],[30,-6],[110,-20]],BOUNCE:()=>[[30,-6],[44,-40],[120,-60]],DRAW:()=>[[44,0],[110,0]]};
/* ---- the designer state ---- */
let PD=null,PBV={pg:0,cf:null};
function pdOpen(c){const src=c||{id:'u'+Date.now().toString(36),n:pbName(),k:'pass',r:{},bk:{},bp:{},hot:null,on:1,tr:null,mo:null};
 PD={c:JSON.parse(JSON.stringify(src)),isNew:!c,sel:null,hist:[],drag:null,anim:-1,msg:'',mt:0,cf:0,remix:-1};if(!PD.c.bk)PD.c.bk={};if(!PD.c.bp)PD.c.bp={};pbForm(PD.c);{const q=PD.c;if(q.mo||Object.keys(q.bk).length||Object.keys(q.bp).length)PB.adv=1}SCR='pdraw'}
const pdPush=()=>{PD.hist.push(JSON.stringify(PD.c));if(PD.hist.length>40)PD.hist.shift()};
const pdMsg=(m)=>{PD.msg=m;PD.mt=1.8};
/* board: field x from LOS-60 to LOS+240 drawn 1:1, field y 0..FH */
const PBB={x:6,y:34,w:300,h:FH,los:66};
const pbStart=(k,B)=>{const f=PBF[k];return [B.x+(B.los+f[0])*B.s,B.y+f[1]*B.sy]};
const pbSide=k=>{const f=PBF[k];return f[1]<CY?1:-1};
/* chalkboard + play diagram. B = {x,y,w,h,los,s,sy}; o.big for the designer */
function pbBoard(B,c,o){o=o||{};pbForm(c);
 rect(B.x-1,B.y-1,B.w+2,B.h+2,'#000');rect(B.x,B.y,B.w,B.h,'#13241b');
 /* chalk dust */
 let sd=7;const r_=()=>{sd=(sd*9301+49297)%233280;return sd/233280};
 const nd=Math.round(B.w*B.h/(o.big?90:160));for(let i=0;i<nd;i++){rect(B.x+Math.floor(r_()*B.w),B.y+Math.floor(r_()*B.h),1,1,'rgba(220,255,230,'+(.03+r_()*.05).toFixed(3)+')')}
 /* yard lines every 5 yards */
 for(let yd=-5;yd<=20;yd+=5){const x=Math.round(B.x+(B.los+yd*YD)*B.s);if(x<B.x||x>B.x+B.w)continue;rect(x,B.y,1,B.h,yd===0?'rgba(120,190,255,.55)':'rgba(220,255,230,.10)');
  if(o.big&&yd>0)txt(String(yd),x+2,B.y+3,'rgba(220,255,230,.22)',1,'l',true)}
 if(o.big){const fx=Math.round(B.x+(B.los+10*YD)*B.s);for(let y=B.y;y<B.y+B.h;y+=6)rect(fx,y,1,3,'rgba(255,225,74,.35)')}
 /* hashes */
 for(const hy of[HL,HR])for(let yd=-5;yd<=20;yd++){const x=Math.round(B.x+(B.los+yd*YD)*B.s);if(x>=B.x&&x<B.x+B.w)rect(x,Math.round(B.y+hy*B.sy),1,1,'rgba(220,255,230,.18)')}
 const lx=Math.round(B.x+B.los*B.s);
 /* ghost defense (chalk X's) */
 if(o.big&&PD&&PD.huddle&&c===PD.c)pbDefDraw(B,PD.huddle);
 else if(o.big){const dX=(x,y)=>{const px=Math.round(B.x+(B.los+x)*B.s),py=Math.round(B.y+y*B.sy);for(let k=-2;k<=2;k++){rect(px+k,py+k,1,1,'rgba(255,120,120,.28)');rect(px+k,py-k,1,1,'rgba(255,120,120,.28)')}};
  [-39,-13,13,39].forEach(d=>dX(10,CY+d));[-66,0,66].forEach(d=>dX(24,CY+d));dX(11,14);dX(11,FH-14);dX(44,46);dX(52,FH-46)}
 /* routes */
 const pt0=k=>pbStart(k,B),pt=k=>{const e=pbMoE(c,k),a=pt0(k);return [a[0]+e[0]*B.s,a[1]+e[1]*B.sy]};
 /* motion: a ghost where he lines up and a dashed line to where he is at the snap */
 if(c.mo&&c.mo.p&&c.mo.p.length){const k=c.mo.k,a=pt0(k),col=PBC[k],q=[a].concat(c.mo.p.map(m=>[a[0]+m[0]*B.s,a[1]+m[1]*B.sy]));
  g.setLineDash(o.big?[3,3]:[2,2]);g.lineDashOffset=o.big?-tNow*12:0;g.beginPath();g.moveTo(q[0][0]+.5,q[0][1]+.5);q.slice(1).forEach(p=>g.lineTo(p[0]+.5,p[1]+.5));g.strokeStyle=col;g.globalAlpha=.8;g.lineWidth=o.big?1.5:1;g.stroke();g.globalAlpha=1;g.setLineDash([]);g.lineDashOffset=0;
  if(o.big){pbO(Math.round(a[0]),Math.round(a[1]),3,'rgba(255,255,255,.25)',false);txt3('MOTION',Math.round(a[0])-10,Math.round(a[1])+(a[1]>B.y+B.h-30?-12:7),'rgba(201,184,255,.8)')}}
 RK.forEach(k=>{const [sx,sy]=pt(k),col=PBC[k],e=pbMoE(c,k);
  if(c.bk&&c.bk[k]){pbBlk(B,c,k,sx,sy,col,o);return}
  const rt=c.r[k];if(!rt||!rt.length)return;
  const pts=[[sx,sy]].concat(rt.map(q=>[B.x+(B.los+PBF[k][0]+e[0]+q[0])*B.s,B.y+clamp(PBF[k][1]+e[1]+q[1],8,FH-8)*B.sy]));
  const bcK=c.k==='run'?(c.tr==='jet'&&c.mo?c.mo.k:c.tr==='give'&&c.hot?c.hot:'rb'):null,run=k===bcK,hot=c.hot===k,dim=o.sel&&o.sel!=='__'&&o.sel!==k;
  if(o.big){const cc=dim?sh(col,-.35):col;
   if(run||c.k!=='run'||(c.tr==='reverse'&&hot))routeDraw(pts,cc);else{/* decoys on a run: dashed */g.setLineDash([4,3]);g.beginPath();g.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>g.lineTo(p[0],p[1]));g.strokeStyle=cc;g.lineWidth=1.5;g.stroke();g.setLineDash([])}
   if(hot){/* marching glow on the hot read */g.setLineDash([3,7]);g.lineDashOffset=-tNow*30;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>g.lineTo(p[0],p[1]));g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1.2;g.stroke();g.setLineDash([]);g.lineDashOffset=0}}
  else{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(i===pts.length-1)arrow(a[0],a[1],b[0],b[1],col,1);else line(a[0],a[1],b[0],b[1],col,1)}}});
 /* v781 HANDOFF TO: the mesh ring around the QB, green when his route goes through it */
 if(o.big&&c.tr==='give'&&c.gm==='pitch'){const q=pbPP(c),qx=B.x+(B.los+PBQM[0])*B.s,qy=B.y+PBQM[1]*B.sy;g.save();g.beginPath();g.rect(B.x,B.y,B.w,B.h);g.clip();g.setLineDash([2,4]);g.strokeStyle='rgba(255,225,74,.45)';g.lineWidth=1;g.beginPath();g.arc(qx+.5,qy+.5,PBPX,Math.PI/2,Math.PI*1.5);g.lineTo(qx+6.5,qy-PBPX);g.lineTo(qx+6.5,qy+PBPX);g.closePath();g.stroke();g.setLineDash([]);txt3('PITCH RANGE',Math.round(qx)+10,Math.round(qy-PBPX)+2,'rgba(255,225,74,.6)');g.restore();
  if(q){const x=B.x+(B.los+q.p[0])*B.s,y=B.y+q.p[1]*B.sy,col=q.ok?'#ffe14a':'#ff6b6b',pu=Math.sin(tNow*6)*1.5;line(qx,qy,x,y,q.ok?'rgba(255,225,74,.5)':'rgba(255,107,107,.5)',1);g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.arc(x+1,y+1,5+pu,0,7);g.fill();g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x+.5,y+.5,5+pu,0,7);g.stroke();g.fillStyle='#b5651d';g.beginPath();g.ellipse(x+.5,y+.5,3,2,.4,0,7);g.fill();txt3(q.ok?'PITCH HERE':'TOO FAR',Math.round(x)-18,Math.round(y)+9,col)}}
 else if(o.big&&c.tr==='give'){const R=pbR(c),m=pbMesh(c,c.hot),ok=m.d<=R,qx=B.x+(B.los+PBQM[0])*B.s,qy=B.y+PBQM[1]*B.sy,r=R+Math.sin(tNow*5)*1.2;g.setLineDash([3,3]);g.lineDashOffset=-tNow*10;g.strokeStyle=ok?'#7dff7d':'#ff6b6b';g.lineWidth=1.5;g.beginPath();g.arc(qx+.5,qy+.5,r,0,7);g.stroke();g.setLineDash([]);g.lineDashOffset=0;
  g.fillStyle=ok?'rgba(125,255,125,.10)':'rgba(255,107,107,.10)';g.beginPath();g.arc(qx+.5,qy+.5,r,0,7);g.fill();txt3(ok?(c.gm==='pitch'?'PITCH':'MESH'):'MISS',Math.round(qx)-9,Math.round(qy-r)-7,ok?'#7dff7d':'#ff6b6b');if(c.gm==='pitch'){/* pitches can't go forward: shade the front half */g.strokeStyle='rgba(255,107,107,.35)';g.lineWidth=1;g.beginPath();g.moveTo(qx+6.5,qy-r);g.lineTo(qx+6.5,qy+r);g.stroke()}}
 /* offensive line + QB */
 OLK.forEach(k=>{const [px0,py0]=pbStart(k,B),px=Math.round(px0),py=Math.round(py0),on=o.sel===k,mv=c.bp&&c.bp[k]&&c.bp[k].length;
  if(mv)pbBlk(B,c,k,px,py,'#f4f1e6',o);
  if(o.big&&on){const p=Math.round(2+Math.sin(tNow*6)*1.5);g.strokeStyle='#fff';g.lineWidth=1;g.beginPath();g.arc(px+.5,py+.5,6+p,0,7);g.stroke()}
  pbO(px,py,o.big?3:1,mv?'#ffffff':'rgba(240,240,230,.8)',on);if(o.big&&(on||mv))txt3(PBL[k],px-10-PBL[k].length*4,py-2,mv?'#fff':'rgba(255,255,255,.6)')});
if(!o.noqb){const px=Math.round(B.x+(B.los-46)*B.s),py=Math.round(B.y+CY*B.sy);pbO(px,py,o.big?3:1,'#fff',true);if(o.big)txt3('QB',px-3,py+6,'rgba(255,255,255,.7)')}
 /* skill players */
 RK.forEach(k=>{const [sx,sy]=pt(k),on=o.sel===k,col=PBC[k],e=pbMoE(c,k);
  if(o.big&&on){const p=Math.round(3+Math.sin(tNow*6)*1.5);g.strokeStyle=col;g.lineWidth=1;g.beginPath();g.arc(Math.round(sx)+.5,Math.round(sy)+.5,7+p,0,7);g.stroke()}
  pbO(Math.round(sx),Math.round(sy),o.big?4:1,col,on);
  if(o.big){const lb=PBL[k];txt3(lb,Math.round(sx)-lb.length*2+1,Math.round(sy)+(PBF[k][1]+e[1]>FH-30?-12:7),col)}
  if(c.hot===k){const hx=Math.round(sx)+(o.big?5:2),hy=Math.round(sy)-(o.big?13:5);if(o.big)pxi(PX.star,hx,hy,1,'#ffe14a');else rect(hx,hy,2,2,'#ffe14a')}})}
/* a block: his path (if any) and a T bar where he hits someone */
function pbBlk(B,c,k,sx,sy,col,o){const bp=(c.bp&&c.bp[k])||[],e=pbMoE(c,k);let lx=sx,ly=sy,a=0;
 if(!bp.length){const bx=sx+7*B.s;line(sx,sy,bx,sy,col,1);line(bx,sy-3*B.s-1,bx,sy+3*B.s+1,col,o.big?2:1);return}
 const dim=o.sel&&o.sel!=='__'&&o.sel!==k,cc=dim?'rgba(244,241,230,.45)':col;
 bp.forEach(q=>{const nx=B.x+(B.los+PBF[k][0]+e[0]+q[0])*B.s,ny=B.y+clamp(PBF[k][1]+e[1]+q[1],8,FH-8)*B.sy;a=Math.atan2(ny-ly,nx-lx);if(o.big){g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=4;g.beginPath();g.moveTo(lx,ly);g.lineTo(nx,ny);g.stroke();g.strokeStyle=cc;g.lineWidth=2;g.beginPath();g.moveTo(lx,ly);g.lineTo(nx,ny);g.stroke()}else line(lx,ly,nx,ny,cc,1);lx=nx;ly=ny});
 const L=o.big?5:2,px=-Math.sin(a)*L,py=Math.cos(a)*L;g.strokeStyle=cc;g.lineWidth=o.big?2.5:1;g.beginPath();g.moveTo(lx-px,ly-py);g.lineTo(lx+px,ly+py);g.stroke()}
function pbO(x,y,r,c,fill){if(r<=1){rect(x-1,y-1,3,3,c);return}g.strokeStyle=c;g.lineWidth=1.5;g.beginPath();g.arc(x+.5,y+.5,r,0,7);g.stroke();if(fill){g.fillStyle=c;g.beginPath();g.arc(x+.5,y+.5,r-1.5,0,7);g.fill()}}
/* position along a route after d px (for the preview) */
function pbAlong(st,rt,d,ext){let x=st[0],y=st[1],dx=1,dy=0;for(const q of rt){const l=Math.hypot(q[0]-x,q[1]-y);if(l>0){dx=(q[0]-x)/l;dy=(q[1]-y)/l}if(d<=l){return [x+dx*d,y+dy*d]}d-=l;x=q[0];y=q[1]}if(ext&&rt.length){d=Math.min(d,60);return [x+dx*d,y+dy*d]}return [x,y]}
function pdBoardB(){return {x:PBB.x,y:PBB.y,w:PBB.w,h:PBB.h,los:PBB.los,s:1,sy:1}}
function pdAbs(k){const B=pdBoardB(),e=pbMoE(PD.c,k),[s0,s1]=pbStart(k,B),sx=s0+e[0],sy=s1+e[1],src=isBk(PD.c,k)?((PD.c.bp||{})[k]||[]):(PD.c.r[k]||[]),rt=src.map(q=>[B.x+B.los+PBF[k][0]+e[0]+q[0],B.y+clamp(PBF[k][1]+e[1]+q[1],8,FH-8)]);return {st:[sx,sy],s0:[s0,s1],rt}}
/* ---- the binder ---- */
function drawPBook(){
 menuBg(22);rect(0,0,W,26,'#0d0b07');rect(0,25,W,1,'#f2c230');
 btn(4,5,36,14,'BACK',()=>{SCR=PBV.back||'title'},{c:'#4a5a4c',tc:'#cfe8cf'});
 txt('PLAYBOOK',W/2,6,'#ffd23f',2,'c');txt(PB.plays.length+'/'+PBMAX,W-8,9,'#9fb7a0',1,'r',true);
 const list=PB.plays.slice(),per=8,np=Math.max(1,Math.ceil((list.length+1)/per));PBV.pg=clamp(PBV.pg,0,np-1);
 const items=list.concat(list.length<PBMAX?[null]:[]).slice(PBV.pg*per,PBV.pg*per+per);
 items.forEach((c,i)=>{const col=i%4,row=Math.floor(i/4),w=110,h=78,x=11+col*(w+5),y=32+row*(h+6);
  if(!c){/* NEW PLAY */const pu=(Math.sin(tNow*4)+1)/2;rect(x-1,y-1,w+2,h+2,'#000');rect(x,y,w,h,'rgba(20,36,27,.85)');
   g.setLineDash([4,3]);g.strokeStyle='rgba(255,225,74,'+(.5+pu*.4)+')';g.lineWidth=1;g.strokeRect(x+3.5,y+3.5,w-7,h-7);g.setLineDash([]);
   txt('+',x+w/2,y+18,'#ffd23f',3,'c');txt('NEW PLAY',x+w/2,y+46,'#ffd23f',1,'c');txt('DRAW IT YOURSELF',x+w/2,y+58,'#8fb39a',1,'c',true);
   btns.push({x,y,w,h,fn:()=>pdOpen(null)});return}
  const B={x,y,w,h:56,los:54,s:w/300,sy:56/FH};pbBoard(B,c,{});
  rect(x-1,y+56,w+2,h-55,'#000');rect(x,y+56,w,h-56,c.k==='run'?'#2a2410':'#10202a');rect(x,y+56,w,1,c.k==='run'?'#ffd23f':'#5ff2ff');
  txt(c.n.length>17?c.n.slice(0,17):c.n,x+4,y+60,'#fff',1,'l',true);txt(c.tr&&PBTRN[c.tr]?PBTRN[c.tr]:c.k==='run'?'RUN':'PASS',x+4,y+69,c.tr?'#ff9a4a':c.k==='run'?'#ffd23f':'#5ff2ff',1,'l',true);
  if(c.mo){txt('MOTION',x+w-4,y+69,'#c9b8ff',1,'r',true)}else if(c.hot){txt('HOT '+PBL[c.hot],x+w-4,y+69,PBC[c.hot],1,'r',true)}else if(c.bk&&Object.keys(c.bk).length)txt(Object.keys(c.bk).length+' BLOCK',x+w-4,y+69,'#cfe8cf',1,'r',true);
  btns.push({x,y,w,h:56,fn:()=>pdOpen(c)});
  /* in the play call rotation or not */
  const on=c.on!==0;btn(x+w-30,y+3,27,10,on?'ON':'OFF',()=>{c.on=on?0:1;c.mt=Date.now();pbSave()},{c:on?'#7dff7d':'#3a4252',tc:on?'#14110a':'#8a93a6'});
  if(PB.plays.length<PBMAX)btn(x+w-62,y+3,29,10,'COPY',()=>{const d=JSON.parse(JSON.stringify(c));d.id='u'+Date.now().toString(36);d.n=(c.n.length>12?c.n.slice(0,12):c.n)+' 2';PB.plays.push(d);pbSave();PBV.pg=Math.floor((PB.plays.length-1)/8);pdOpen(d);PD.isNew=true;pdMsg('COPY - CHANGE IT, THEN SAVE')},{c:'#9fd8ff',tc:'#14110a'})});
 if(np>1){btn(W/2-60,198,26,14,'<',()=>{PBV.pg--},{c:'#3d4b3f',tc:'#fff'});txt((PBV.pg+1)+'/'+np,W/2,202,'#cfe8cf',1,'c',true);btn(W/2+34,198,26,14,'>',()=>{PBV.pg++},{c:'#3d4b3f',tc:'#fff'})}
 /* play calling */
 panel(8,216,W-16,28,'rgba(8,13,24,.94)');txt('AUTO PLAY CALL',16,220,'#f2c230',1,'l');txt(pbMine().length?'PRE-SNAP: TAP PLAYBOOK TO CALL ANY PLAY':'DRAW A PLAY TO USE IT IN GAMES',16,232,'#8fb39a',1,'l',true);
 [['stock','STOCK'],['mix','MIX'],['mine','MY PLAYS']].forEach(([k,l],i)=>{const on=PB.auto===k;btn(W-206+i*66,221,62,18,l,()=>{PB.auto=k;pbSave()},{c:on?'#ffd23f':'#2a3346',tc:on?'#14110a':'#8a93a6'})})}
