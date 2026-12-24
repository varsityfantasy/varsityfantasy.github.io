
'use strict';
/* Varsity Bowl: a bird's-eye pixel football game in the style of Retro Bowl. You run the offense: pick a play, tap a receiver
   (or flick toward him) to throw, drag to scramble and run, flick to juke, tap to dive. The opponent's drives are simulated.
   Your cards (OVR) set speed, arm, hands and pass protection. Embedded by index.html (v617); also runs on its own with a demo roster. */
const W=480,H=250,cv=document.getElementById('c'),g=cv.getContext('2d');cv.width=W;cv.height=H;g.imageSmoothingEnabled=false;
const YD=12,EZ=10*YD,GOAL=EZ+100*YD,FL=GOAL+EZ,FT=40,FH=188,CY=FH/2;
/* hash marks (owner, Nov 24): high school hashes split the field in thirds; a play that ends outside them is spotted on the nearer hash, between them it stays where it ended */
const HL=Math.round(FH/3),HR=FH-HL,hashY=y=>clamp(Math.round(y),HL,HR);
const rnd=(a,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,dst=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const A=o=>clamp((o-45)/50,0,1);
/* owner Dec 3: run difficulty by level (hands-off RB-tap runs from your own 40: ROOKIE 6-9 yd, PRO 4-6, VARSITY 3-5): pur = extra pursuit speed on runs, tk = extra tackle chance on runs */
const RUNT={pur:[1.06,.93,.86],tk:[0,-.01,-.03],tfl:[.8,.5,.35]};
const RUN_PUR=.94;/* defender pursuit speed on runs and scrambles */
const SPD=.647;   /* everyone runs at this share of the first version's speed (owner: players moved way too fast) */
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- bitmap font (5x7) ---------- */
const FONT={};(()=>{const S='A:01110,10001,10001,11111,10001,10001,10001;B:11110,10001,10001,11110,10001,10001,11110;C:01110,10001,10000,10000,10000,10001,01110;D:11110,10001,10001,10001,10001,10001,11110;E:11111,10000,10000,11110,10000,10000,11111;F:11111,10000,10000,11110,10000,10000,10000;G:01110,10001,10000,10111,10001,10001,01111;H:10001,10001,10001,11111,10001,10001,10001;I:01110,00100,00100,00100,00100,00100,01110;J:00111,00010,00010,00010,00010,10010,01100;K:10001,10010,10100,11000,10100,10010,10001;L:10000,10000,10000,10000,10000,10000,11111;M:10001,11011,11111,10101,10001,10001,10001;N:10001,11001,10101,10011,10001,10001,10001;O:01110,10001,10001,10001,10001,10001,01110;P:11110,10001,10001,11110,10000,10000,10000;Q:01110,10001,10001,10001,10101,10010,01101;R:11110,10001,10001,11110,10100,10010,10001;S:01111,10000,10000,01110,00001,00001,11110;T:11111,00100,00100,00100,00100,00100,00100;U:10001,10001,10001,10001,10001,10001,01110;V:10001,10001,10001,10001,10001,01010,00100;W:10001,10001,10001,10101,10101,11011,10001;X:10001,10001,01010,00100,01010,10001,10001;Y:10001,10001,01010,00100,00100,00100,00100;Z:11111,00001,00010,00100,01000,10000,11111;0:01110,10001,10011,10101,11001,10001,01110;1:00100,01100,00100,00100,00100,00100,01110;2:01110,10001,00001,00010,00100,01000,11111;3:11110,00001,00001,01110,00001,00001,11110;4:00010,00110,01010,10010,11111,00010,00010;5:11111,10000,11110,00001,00001,10001,01110;6:00110,01000,10000,11110,10001,10001,01110;7:11111,00001,00010,00100,01000,01000,01000;8:01110,10001,10001,01110,10001,10001,01110;9:01110,10001,10001,01111,00001,00010,01100;.:00000,00000,00000,00000,00000,01100,01100;-:00000,00000,00000,11111,00000,00000,00000;+:00000,00100,00100,11111,00100,00100,00000;::00000,01100,01100,00000,01100,01100,00000;!:00100,00100,00100,00100,00100,00000,00100;?:01110,10001,00001,00010,00100,00000,00100;/:00001,00001,00010,00100,01000,10000,10000;\':00100,00100,01000,00000,00000,00000,00000;,:00000,00000,00000,00000,01100,00100,01000;>:10000,01000,00100,00010,00100,01000,10000;<:00001,00010,00100,01000,00100,00010,00001;[:01110,01000,01000,01000,01000,01000,01110;]:01110,00010,00010,00010,00010,00010,01110;&:01100,10010,10100,01000,10101,10010,01101;%:11001,11010,00010,00100,01000,01011,10011;#:01010,01010,11111,01010,11111,01010,01010;=:00000,00000,11111,00000,11111,00000,00000;(:00010,00100,01000,01000,01000,00100,00010;):01000,00100,00010,00010,00010,00100,01000';
S.split(';').forEach(e=>{const k=e[0],rows=e.slice(2).split(',').map(r=>parseInt(r,2));FONT[k]=rows});FONT[' ']=[0,0,0,0,0,0,0];FONT['&']=[12,18,20,8,21,18,13];FONT[':']=[0,12,12,0,12,12,0];FONT["'"]=[4,4,8,0,0,0,0];FONT[',']=[0,0,0,0,12,4,8]})();
function drawStr(s,x,y,c,sc){g.fillStyle=c;for(let i=0;i<s.length;i++){const gl=FONT[s[i]];if(!gl)continue;for(let r=0;r<7;r++){const row=gl[r];if(!row)continue;for(let k=0;k<5;k++)if(row&(16>>k))g.fillRect(x+(i*6+k)*sc,y+r*sc,sc,sc)}}}
function tw(s,sc){return String(s).length*6*(sc||1)-(sc||1)}
function txt(s,x,y,c,sc,al,ns){s=String(s).toUpperCase();sc=sc||1;const w=tw(s,sc);if(al==='c')x-=w/2;else if(al==='r')x-=w;x=Math.round(x);y=Math.round(y);if(!ns)drawStr(s,x+sc,y+sc,'#000',sc);drawStr(s,x,y,c,sc);return w}
/* text turned on its side (end zones): dir -1 reads bottom to top, +1 top to bottom */
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function sh(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,gg=n>>8&255,b=n&255;if(f>=0){r+=(255-r)*f;gg+=(255-gg)*f;b+=(255-b)*f}else{r*=1+f;gg*=1+f;b*=1+f}return'#'+[r,gg,b].map(v=>('0'+Math.round(clamp(v,0,255)).toString(16)).slice(-2)).join('')}
const lum=hex=>{const n=parseInt(hex.slice(1),16);return((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)};
function line(x0,y0,x1,y1,c,w){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;g.fillStyle=c;for(let n=0;n<2000;n++){g.fillRect(x0,y0,w,w);if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}}
/* route previews: each receiver has his own colour; outlined pixel path with a solid arrowhead */
const RCOL=['#ffe14a','#ffe14a','#ffe14a','#ffe14a','#ffe14a'];
function routeDraw(pts,c){if(pts.length<2)return;
 const P_=pts.map(p=>[Math.round(p[0])+.5,Math.round(p[1])+.5]),n=P_.length,[x0,y0]=P_[n-2],[x1,y1]=P_[n-1],a=Math.atan2(y1-y0,x1-x0),stop=[x1-Math.cos(a)*4,y1-Math.sin(a)*4];
 const path=()=>{g.beginPath();g.moveTo(P_[0][0],P_[0][1]);for(let i=1;i<n-1;i++)g.arcTo(P_[i][0],P_[i][1],P_[i+1][0],P_[i+1][1],7);g.lineTo(stop[0],stop[1])};
 g.lineJoin='round';g.lineCap='round';
 path();g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=5;g.stroke();
 path();g.strokeStyle=c;g.lineWidth=2.4;g.stroke();
 const head=(k,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x1+Math.cos(a)*(3+k),y1+Math.sin(a)*(3+k));g.lineTo(x1+Math.cos(a+2.5)*(7+k),y1+Math.sin(a+2.5)*(7+k));g.lineTo(x1+Math.cos(a-2.5)*(7+k),y1+Math.sin(a-2.5)*(7+k));g.closePath();g.fill()};
 head(1.6,'rgba(0,0,0,.6)');head(0,c);g.lineCap='butt';g.lineJoin='miter'}
function arrow(x0,y0,x1,y1,c,w){line(x0,y0,x1,y1,c,w);const a=Math.atan2(y1-y0,x1-x0);for(const s of[-2.5,2.5])line(x1,y1,x1-Math.cos(a+s*.4)*6,y1-Math.sin(a+s*.4)*6,c,w)}

/* ---------- sound ---------- */
let AC=null;function beep(f,d,v,ty){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),gn=AC.createGain();o.type=ty||'square';o.frequency.value=f;gn.gain.value=v||.04;o.connect(gn);gn.connect(AC.destination);o.start();gn.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.stop(AC.currentTime+d)}catch(_){}}
const sfx={hit:()=>{beep(90,.14,.08,'sawtooth')},td:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.16,.05),i*110))},tap:()=>beep(520,.05,.03),throw:()=>beep(300,.12,.03),catch:()=>beep(700,.06,.04),bad:()=>beep(140,.3,.06,'sawtooth'),whistle:()=>beep(1500,.25,.03,'sine'),shift:()=>{[1200,820,520,300].forEach((f,i)=>setTimeout(()=>beep(f,.07,.035,i<2?'triangle':'sawtooth'),i*35));setTimeout(()=>beep(95,.12,.06,'square'),150)}};

/* ---------- config / roster (filled by the app through postMessage) ---------- */
let CFG={team:{n:'VARSITY',c1:'#1d4ed8',c2:'#ffffff'},opps:[{n:'RIVALS',c1:'#c8102e',c2:'#ffffff'},{n:'TITANS',c1:'#0b6e4f',c2:'#ffd23f'},{n:'ROYALS',c1:'#5b2a86',c2:'#ffffff'},{n:'COUGARS',c1:'#e07a10',c2:'#101010'}],
 ros:{qb:{n:'J.Walker',o:72},rb:{n:'M.Reyes',o:70},wr:[{n:'D.Mills',o:72},{n:'T.Hart',o:68},{n:'K.Lee',o:66}],te:{n:'C.Price',o:64},k:{n:'A.Cruz',o:65},df:64},real:false,ql:150,lvl:1};
const LVL=[{n:'ROOKIE',o:58},{n:'PRO',o:78},{n:'VARSITY',o:92}];
/* owner Dec 18: the line's average rating (an empty spot counts 70) moves blocking: 92 is about 83 here; The Wall coach adds a little */
const rosOl=()=>{const R=CFG.ros,a=R&&R.olAll;if(!a||!a.length)return 70;const m=a.reduce((t,e)=>t+e.o,0)/a.length;return clamp(70+(m-70)*.6,58,86)*(1+hcB('wall'))};


/* ---------- attributes: each is 40 to 99, and a player's four always average his OVR ----------
   QB: arm, accuracy, speed, stamina.  RB / WR / TE: catching, speed, stamina, strength.  Defense (DL, LB, DB): tackling, speed, strength, stamina. */
const VBD=window.VB_DATA||null;
/* standalone App Store build (Capacitor wrapper or ?app=1, not inside the Varsity Fantasy iframe): no card collection, school rosters only */
const STANDALONE=window.top===window&&(!!window.Capacitor||/[?&]app=1/.test(location.search));
const AMIN=40,AMAX=99;
const AT={QB:['arm','acc','spd','sta'],SK:['cat','spd','sta','str'],DF:['tkl','spd','str','sta'],KK:['rng','acc','spd','sta']};
const ALAB={rng:'RANGE',arm:'ARM',acc:'ACCURACY',spd:'SPEED',sta:'STAMINA',cat:'CATCHING',str:'STRENGTH',tkl:'TACKLING',jk:'JUKE',jb:'JUMP BALL',tr:'TRUCK'};
/* owner Nov 27: one signature attribute per skill position, built from his other ratings (so training them raises it too) */
const SPEC={RB:['jk','JUKE'],WR:['jb','JUMP BALL'],SLOT:['jb','JUMP BALL'],TE:['tr','TRUCK']};
function specVal(k,a,o){o=clamp(o,AMIN,AMAX);const v=k==='jk'?.6*a.spd+.4*o:k==='jb'?.6*a.cat+.2*a.str+.2*o:.65*a.str+.35*o;return Math.round(clamp(v,AMIN,AMAX))}
function elusOf(a,o){return Math.round(clamp(.55*a.spd+.25*a.sta+.2*clamp(o,AMIN,AMAX),AMIN,AMAX))}
const starsOf=v=>clamp(Math.round(((v-AMIN)/(AMAX-AMIN))*8+2)/2,1,5);
function drawStars(x,y,n){for(let i=0;i<5;i++){const cx=x+i*9+4,cy=y+4,f=n>=i+1?1:n>=i+.5?.5:0;const pts=[];for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?1.8:4.2;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
 const path=()=>{g.beginPath();pts.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()};
 g.fillStyle='#2a3242';path();g.fill();if(f){g.save();g.beginPath();g.rect(cx-5,cy-5,f===1?10:5,10);g.clip();g.fillStyle='#ffd23f';path();g.fill();g.restore()}}}
/* owner Nov 27: joke attributes, shown on the card back only. They never touch OVR, ratings or play. */
const JOKE_AT=[{n:'West Meisel',sc:"Bishop's",l:'BAGGY UNDERSHIRT DRIP',v:99}];
const jokeAt=e=>JOKE_AT.filter(j=>j.n===e.n&&(!e.sc||e.sc===j.sc));
function specAt(e){const sp=SPEC[e.slot];return sp?[sp[1],specVal(sp[0],rawAt(e),e.o)]:null}
/* owner Nov 27: SUPERSTAR and X-FACTOR abilities, perks that kick in when certain things happen.
   SUPERSTAR (OVR 84-91, and every X-Factor too): always on, works whenever its situation comes up.
   X-FACTOR (OVR 92+): has to get IN THE ZONE first (zone: what he must do in this game), then the big perk is on until he is knocked out (out:).
   One ability per position. Out-of-position players and walk-ons have none. Defense plays out in the simulated drives (startOpp / oppSim).
   ABIL[slot] = {ss:[name, what it does], xf:[name, what it does, zone trigger, knocked out by, plays needed]} */
const SS_OVR=84,XF_OVR=92;
const ABIL={
 QB:{ss:['POCKET POISE','NO MISSES UNDER PRESSURE'],xf:['LASER','THROWS HIT THE SPOT','3 STRAIGHT COMPLETIONS','INC, PICK OR SACK',3]},
 RB:{ss:['GOAL LINE BACK','BREAKS TACKLES IN THE 20'],xf:['BULLDOZER','1ST TACKLE ALWAYS MISSES','2 PLAYS OF 10+ YARDS','LOSS OR FUMBLE',2]},
 WR:{ss:['DEEP THREAT','WINS BALLS 20+ YDS DEEP'],xf:['SKY HIGH','WINS CONTESTED CATCHES','2 CATCHES FOR 15+','DROP, PBU OR PICK',2]},
 TE:{ss:['SAFETY VALVE','SURE HANDS ON 3RD & 4TH'],xf:['WRECKING BALL','TACKLERS BOUNCE OFF','2 BROKEN TACKLES','LOSS, FUMBLE OR DROP',2]},
 K:{ss:['CLUTCH LEG','WIDER POSTS IN THE 4TH'],xf:['ICE VEINS','WIDEST POSTS, NO BLOCKS','2 KICKS GOOD IN A ROW','A MISSED KICK',2]},
 DL:{ss:['QUICK FIRST STEP','MORE SACKS'],xf:['HAVOC','MORE SACKS, FEWER TDS','A SACK','THEIR TOUCHDOWN',1]},
 LB:{ss:['RUN STOPPER','MORE STOPS FOR LOSS'],xf:['HEAT SEEKER','FORCES FUMBLES','2 STOPS FOR LOSS','THEIR TOUCHDOWN',2]},
 DB:{ss:['LOCKDOWN','MORE PASSES BROKEN UP'],xf:['BALL HAWK','MORE INTERCEPTIONS','A PBU OR PICK','THEIR TOUCHDOWN',1]}};
const abSlot=sl=>sl==='SLOT'?'WR':sl;
/* his tier: 'xf', 'ss' or '' */
function abT(e){if(!e||e.walk||e.oop||!e.key||String(e.key).startsWith('f:')||!ABIL[abSlot(e.slot)])return '';return e.o>=XF_OVR?'xf':e.o>=SS_OVR?'ss':''}
const abOf=e=>{const t=abT(e);return t?{t,sl:abSlot(e.slot),ss:ABIL[abSlot(e.slot)].ss,xf:t==='xf'?ABIL[abSlot(e.slot)].xf:null}:null};
/* in-game zone state, G.zn[key] = {n: progress, on}. p is a field player (setQ gives him .ab and .ekey) or a roster entry */
const zk=p=>p&&(p.ekey||p.key);
const hasSS=(p,sl)=>!!(p&&p.ab&&p.ab.sl===sl);
const zoneOn=p=>!!(p&&p.ab&&p.ab.t==='xf'&&G&&G.zn&&G.zn[zk(p)]&&G.zn[zk(p)].on);
function zoneAdd(p,k){if(!p||!p.ab||p.ab.t!=='xf'||!G||!G.zn)return;const z=G.zn[zk(p)]=G.zn[zk(p)]||{n:0,on:false};if(z.on)return;z.n+=k||1;
 if(z.n>=p.ab.xf[4]){z.on=true;G.zb={k:zk(p),t:'X-FACTOR: '+String(p.name||p.n||'').toUpperCase().slice(0,22)+' IS IN THE ZONE',s:p.ab.xf[0]+' · '+p.ab.xf[1],l:2.4,c:'#ff7a2f'};try{sfx.td()}catch(_){}}}
function zoneOut(p,why){if(!p||!p.ab||p.ab.t!=='xf'||!G||!G.zn)return;const z=G.zn[zk(p)];if(!z)return;
 if(z.on)G.zb={k:zk(p),t:'ZONE BROKEN: '+String(p.name||p.n||'').toUpperCase().slice(0,22),s:(why||p.ab.xf[3])+' · '+p.ab.xf[2]+' TO GET IT BACK',l:2,c:'#9fb7a0'};z.on=false;z.n=0}
/* SUPERSTAR pop-up over the player, at most once per play per player */
function ssPop(p,lab){const S=G.pl;if(S){S.ssp=S.ssp||{};if(S.ssp[zk(p)+lab])return;S.ssp[zk(p)+lab]=1}fx.push({t:lab+'!',x:p.x,y:p.y-34,l:1,c:'#ffd23f'})}
/* the little badge: gold star = Superstar, orange X = X-Factor (o = lit up because he is in the zone) */
function abBadge(x,y,t,o){if(!t)return;if(t==='ss'){rect(x,y,9,9,'#000');rect(x+1,y+1,7,7,'#3a2a00');star(x+4,y+5,4,'#ffd23f','#ffd23f')}
 else{const c=o?'#ffb02f':'#ff7a2f';rect(x,y,9,9,'#000');rect(x+1,y+1,7,7,o?'#7a2a00':'#3a1400');for(let i=0;i<5;i++){rect(x+2+i,y+2+i,1,1,c);rect(x+6-i,y+2+i,1,1,c)}if(o){const a=.35+.35*Math.sin(performance.now()/150);rect(x-1,y-1,11,11,'rgba(255,160,40,'+a.toFixed(2)+')')}}}
const grp=sl=>sl==='QB'?'QB':sl==='K'?'KK':(sl==='DL'||sl==='LB'||sl==='DB')?'DF':'SK';
const PRE={QB:{GUNSLINGER:[1.25,.95,.9,.9],POCKET:[1,1.22,.8,1],SCRAMBLER:[.9,.95,1.3,1.05]},SK:{BURNER:[.9,1.3,1,.8],HANDS:[1.25,.9,1,.85],POWER:[.9,.9,1.05,1.3]},KK:{BOOMER:[1.3,.9,.9,.9],PRECISE:[.9,1.3,.9,.9],ICEMAN:[.95,1.05,.85,1.15]},DF:{HITTER:[1.25,.9,1.05,.8],SPEEDSTER:[.95,1.25,.8,1],BRUISER:[.95,.85,1.3,.9]}};
/* scale four raw numbers so they sum to tot with every one inside 40..99 */
function fit(raw,tot){let v=raw.slice(),fx=v.map(()=>false);
 for(let it=0;it<8;it++){const free=v.map((x,i)=>i).filter(i=>!fx[i]);if(!free.length)break;
  const fs=free.reduce((a,i)=>a+v[i],0),rem=tot-fx.reduce((a,f,i)=>a+(f?v[i]:0),0),k=rem/Math.max(1e-6,fs);let hit=false;
  free.forEach(i=>{let x=v[i]*k;if(x<AMIN){x=AMIN;fx[i]=true;hit=true}else if(x>AMAX){x=AMAX;fx[i]=true;hit=true}v[i]=x});if(!hit)break}
 v=v.map(Math.round);let d=tot-v.reduce((a,b)=>a+b,0);
 for(let i=0;d&&i<60;i++){const j=i%v.length;if(d>0&&v[j]<AMAX){v[j]++;d--}else if(d<0&&v[j]>AMIN){v[j]--;d++}}
 return v}
/* where the points start: the player's real season shapes them a little (a passer with big yards leans arm, a pass rusher leans strength...) */
function natAt(sl,o,gm,st){o=clamp(o,AMIN,AMAX);const s=st||{},n=Math.max(1,gm||0),q=k=>(s[k]||0)/n;let w;
 if(sl==='QB')w=[1+clamp((q('passYd')-110)/700,-.12,.2),1+clamp(((s.passTD||0)-(s.int||0)*2)/n/12,-.12,.15),1+clamp(q('rushYd')/120,0,.2),1];
 else if(sl==='RB')w=[1+clamp(q('rec')/12,0,.15),1+clamp(q('rushYd')/200,0,.16),1,1+clamp(q('rushTD')/8,0,.1)];
 else if(sl==='WR')w=[1+clamp(q('rec')/16,0,.15),1+clamp(((s.recYd||0)/Math.max(1,s.rec||0)-10)/60,-.05,.18),1,.93];
 else if(sl==='TE')w=[1+clamp(q('rec')/14,0,.15),.92,1,1.12];
 else if(sl==='DL')w=[1+clamp(q('tkl')/30,0,.1),.92,1.1+clamp((q('sack')+q('tfl'))/6,0,.12),1];
 else if(sl==='LB')w=[1.12+clamp(q('tkl')/25,0,.1),1,1.02,1.04];
 else if(sl==='K')w=[1.04,1.04,.96,.96];
 else if(sl==='OL')w=[.86,.88,1.04,1.22];
 else w=[.94,1.1+clamp((q('dInt')+q('pbu'))/4,0,.08),.9,1.02];
 const v=fit(w.map(x=>x*o),4*o),r={};AT[grp(sl)].forEach((k,i)=>r[k]=v[i]);return r}
const BKEY='vs-vb-build',CKEY='vs-vb-cfg';
const loadJ=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(_){return {}}};
const saveJ=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const nmS=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9' ]/g,'').replace(/\b(HIGH SCHOOL|HIGH|ACADEMY|CHARTER|SCHOOL)\b/g,'').trim().slice(0,9)||'VARSITY';
const FILLN=['J.Walker','M.Reyes','D.Mills','T.Hart','K.Lee','C.Price','A.Cruz','R.Boyd','L.Vega','S.Tran'];
Object.assign(CFG,{mode:'school',school:'',pool:[],cardTeam:null,cardSchool:'',build:loadJ(BKEY)});
/* a starter's attributes: your own build (My Team only), else the natural spread */
/* ---------- career (owner Nov 25, Retro Bowl style): coach points (CP), facilities, training, morale, injuries, press conferences,
   weekly challenges, rivalry week and a trophy case. Saved per team (My Team, or each school) in localStorage 'vs-vb-career'. ---------- */
const CRK='vs-vb-career',CAR0=(()=>{try{return JSON.parse(localStorage.getItem('vs-vb-career')||'{}')||{}}catch(_){return {}}})();
const tid=()=>CFG.mode==='cards'?'cards':'s:'+CFG.school;
function car(){const k=tid();const c=CAR0[k]=CAR0[k]||{cp:25};c.fac=c.fac||{wt:0,tr:0,fl:0,md:0};c.bo=c.bo||{};c.db=c.db||{};c.mor=c.mor||{};c.tro=c.tro||{t:0,rv:0,pw:0,sn:0};return c}
function carSave(){try{localStorage.setItem(CRK,JSON.stringify(CAR0))}catch(_){}}
const FAC=[{k:'wt',n:'WEIGHT ROOM',d:'+2 STRENGTH, TACKLE, ARM',a:['str','tkl','arm'],c:'#ff8b5a'},{k:'tr',n:'TRACK',d:'+2 SPEED, STAMINA',a:['spd','sta'],c:'#7dff7d'},
 {k:'fl',n:'FILM ROOM',d:'+2 CATCH, ACCURACY, RANGE',a:['cat','acc','rng'],c:'#9fd8ff'},{k:'md',n:'TRAINING ROOM',d:'FEWER, SHORTER INJURIES',a:[],c:'#ff6b9a'}];
const FMAX=5,facCost=l=>30+l*20,TRAIN_CP=6,TRAIN_MAX=24;
/* v761 owner: admin accounts train free with no cap (0 CP, no TRAIN_MAX). Ratings still stop at AMAX. `ADMIN` is set from the init message. */
const trCP=()=>ADMIN?0:TRAIN_CP,trMax=()=>ADMIN?Infinity:TRAIN_MAX;
const atTot=e=>4*clamp(e.o,AMIN,AMAX)+((e.key&&car().bo[e.key])||0)+((e.key&&car().db[e.key])||0);/* bo = CP training, db = daily drill points */
const morOf=k=>{const m=car().mor[k];return m==null?70:m};
function morAdd(k,d){if(!k)return;car().mor[k]=clamp(Math.round(morOf(k)+d),20,99)}
function injOf(k){try{return (SS&&SS.inj&&SS.inj[k])||0}catch(_){return 0}}
/* your own players: facility levels add points; morale moves every rating (99 morale +3, 20 morale -8) */
function carMod(e){if(!e.key||String(e.key).startsWith('f:'))return;const c=car(),m=(morOf(e.key)-70)/10;
 for(const f of FAC)for(const a of f.a)if(e.at[a]!=null)e.at[a]=clamp(e.at[a]+2*(c.fac[f.k]||0),AMIN,AMAX);
 for(const a in e.at)e.at[a]=clamp(Math.round(e.at[a]+(m>0?m:m*1.6)),AMIN,AMAX)}
/* owner Nov 28: you can't move points from one rating to another (no strength for speed). A saved build only counts if every
   rating is at least his natural one (`natAt`); trained and drill points only ever add. */
function buildOk(e,c){if(!c)return false;const ks=AT[grp(e.slot)],n=natAt(e.slot,e.o,e.g,e.s);return ks.every(k=>c[k]>=AMIN&&c[k]<=AMAX&&c[k]>=Math.min(n[k],AMAX))&&ks.reduce((a,k)=>a+c[k],0)<=atTot(e)}
/* owner Nov 28: OVR follows training and upgrades: his whole attribute total (trained + drill points) plus the facility upgrades, over 4 */
function ovrOf(r){if(r&&SPS.has(r.slot))return Math.round(r.o);if(!r||r.walk||!r.key||String(r.key).startsWith('f:'))return Math.round(r?r.o:WALK);const e=r.at?r:{slot:r.slot,o:Math.round(r.o),key:r.key,g:r.g||0,s:r.s||{}},ks=AT[grp(e.slot)],c=car();
 let fb=0;for(const f of FAC)for(const a of f.a)if(ks.includes(a))fb+=2*(c.fac[f.k]||0);return Math.round(clamp((atTot(e)+fb)/4,AMIN,AMAX))}
function getAt(e){const tot=atTot(e),ks=AT[grp(e.slot)],c=e.key&&CFG.build[e.key];
 if(c&&buildOk(e,c)){const sum=ks.reduce((a,k)=>a+c[k],0);if(sum<=tot){const v=sum===tot?ks.map(k=>c[k]):fit(ks.map(k=>c[k]),tot),r={};ks.forEach((k,i)=>r[k]=v[i]);return r}}
 const n=natAt(e.slot,e.o,e.g,e.s),sum=ks.reduce((a,k)=>a+n[k],0);if(tot>sum){const v=fit(ks.map(k=>n[k]),tot),r={};ks.forEach((k,i)=>r[k]=v[i]);return r}return n}
const scAb=n=>String(n||'').replace(' Country Day',' CD').replace(' Academy','').replace(' Catholic',' Cath.').replace('Rancho ','Rch ').replace('Ranch','Rnch').replace(' Canyon',' Cyn').replace(' Christian',' Chr.').slice(0,12);
function mkEnt(r){const e={slot:r.slot,n:r.n,o:Math.round(r.o),key:r.key||null,g:r.g||0,s:r.s||{},sc:r.sc||''};if(r.sp){e.sp=r.sp;e.cr=r.r}const sp=SPS.has(r.slot);e.at=sp?{}:getAt(e);e.ov=sp?e.o:ovrOf(e);return e}
/* lineup (owner, Nov 25): you pick who plays. My Team and School: up to 9 active players, any positions (owner Nov 25: same rule for both).
   Each spot on the field takes an active player of that position; extra active players fill other spots on the same side of the ball
   (out of position: -6 OVR, -15 at QB); any spot still open is a walk-on (OVR 50, kicker 45). Stack the defense and it gets better, and so on. */
/* owner Nov 27: every rostered player is in the school pools, so linemen (OL) and players whose roster lists no position (ATH) sit on the bench too;
   nothing needs them, but either can sub in and play out of position */
const NEED={QB:1,RB:1,WR:3,TE:1,K:1,DL:4,LB:3,DB:4,OL:0,ATH:0,OT:2,OG:2,C:1,HC:1,KR:1,PR:1},SORD=['QB','RB','WR','TE','K','DL','LB','DB','OL','ATH','OT','OG','C','HC','KR','PR'],WALK=50;
/* owner Dec 18: eight new lineup spots: 2 OT, 2 OG, 1 C (O-line), head coach, KR, PR. An empty spot is neutral (70), never a penalty. Coach boost size by rarity (%). */
const SPS=new Set(['OT','OG','C','HC','KR','PR']),NEUT=70,HC_BOOST={c:1,u:1.5,r:2,e:3,l:4,m:5};
const HC_N={ground:'Ground & Pound',air:'Air Raid',iron:'Iron Curtain',blitz:'Blitz Happy',hawk:'Ballhawk',wall:'The Wall',st:'Special Teams Guru',twomin:'Two-Minute Drill',sling:'Gunslinger',turn:'Turnover Machine',old:'Old School'};
const hbf=(h,k)=>h&&!h.walk&&h.sp===k?(HC_BOOST[h.cr]||1)/100:0,hcB=k=>hbf(CFG.ros&&CFG.ros.hc,k);
const sideOf=sl=>SPS.has(sl)?'X':sl==='K'?'K':(sl==='DL'||sl==='LB'||sl==='DB')?'D':'O';
function autoKeys(list){const by={};list.forEach(r=>(by[r.slot]=by[r.slot]||[]).push(r));const out=[];SORD.forEach(sl=>(by[sl]||[]).slice().sort((x,y)=>y.o-x.o).slice(0,NEED[sl]).forEach(r=>out.push(r.key)));
 const has=['OT','OG','C'].reduce((n,s)=>n+Math.min((by[s]||[]).length,NEED[s]),0);(by.OL||[]).slice().sort((x,y)=>y.o-x.o).slice(0,Math.max(0,5-has)).forEach(r=>out.push(r.key));return out}
function buildRoster(list,keys,mod){
 if(!keys)keys=autoKeys(list);const act=[];keys.forEach(k=>{const r=list.find(x=>x.key===k);if(r&&!act.includes(r))act.push(r)});
 const by={},left=[];act.forEach(r=>(by[r.slot]=by[r.slot]||[]).push(r));
 /* owner Dec 4: five skill spots (RB, TE, 3 WR) next to the QB. An active second RB or second TE is a real starter, not an out-of-position filler: 2 RB = the double-back set (he lines up as the H-back and the TE moves out to a receiver spot), 2 TE = the second TE lines up out wide. Each one takes a WR spot. */
 const srt=sl=>(by[sl]||[]).slice().sort((x,y)=>y.o-x.o),xRB=srt('RB').length>1?1:0,xTE=srt('TE').length>1?1:0,N=Object.assign({},NEED,{WR:3-xRB-xTE});
 const pick={},ex={rb:null,te:null};SORD.forEach(sl=>{const a=srt(sl);pick[sl]=a.slice(0,N[sl]);left.push(...a.slice(pick[sl].length))});
 if(xRB){ex.rb=srt('RB')[1];left.splice(left.indexOf(ex.rb),1)}if(xTE){ex.te=srt('TE')[1];left.splice(left.indexOf(ex.te),1)}
 {const ol=left.filter(r=>r.slot==='OL').sort((x,y)=>y.o-x.o);['C','OT','OG'].forEach(sl=>{while(pick[sl].length<N[sl]&&ol.length){const r=ol.shift();left.splice(left.indexOf(r),1);pick[sl].push(Object.assign({},r,{slot:sl}))}})}
 left.sort((x,y)=>y.o-x.o);
 ['DB','LB','DL','WR','TE','RB','QB'].forEach(sl=>{while(pick[sl].length<N[sl]){const i=left.findIndex(r=>sideOf(r.slot)===sideOf(sl));if(i<0)break;const r=left.splice(i,1)[0];pick[sl].push(Object.assign({},r,{slot:sl,o:Math.max(AMIN,r.o-(sl==='QB'?15:6)),oop:r.slot}))}});
 const get=(sl,i0)=>{const a=pick[sl].map(mkEnt);while(a.length<N[sl])a.push(mkEnt({slot:sl,n:FILLN[(i0+a.length)%FILLN.length],o:SPS.has(sl)?NEUT:sl==='K'?45:WALK,key:'f:'+sl+a.length,walk:1}));a.forEach((e,i)=>{if(pick[sl][i]&&pick[sl][i].oop)e.oop=pick[sl][i].oop;if(mod)mod(e)});return a};
 const ros={qb:get('QB',0)[0],rb:get('RB',1)[0],wr:get('WR',2),te:get('TE',5)[0],k:get('K',6)[0],dl:get('DL',1),lb:get('LB',3),db:get('DB',5),ot:get('OT',0),og:get('OG',1),c:get('C',2)[0],hc:get('HC',3)[0],kr:get('KR',4)[0],pr:get('PR',5)[0]};
 ros.olAll=[...ros.ot,...ros.og,ros.c];
 if(ex.rb||ex.te){const mk=r=>{const e=mkEnt(r);if(mod)mod(e);return e};
  if(ex.rb){const b=mk(ex.rb);ros.wr.push(ros.te);ros.te=b}
  if(ex.te)ros.wr.push(mk(ex.te));
  ros.twoBack=!!ex.rb}
 const av=(a,w)=>a.reduce((t,e)=>t+AT.DF.reduce((x,k,i)=>x+(w[k]||0)*e.at[k],0),0)/a.length;
 ros.dsub={dl:av(ros.dl,{str:.4,tkl:.35,spd:.25}),lb:av(ros.lb,{tkl:.5,str:.2,spd:.15,sta:.15}),db:av(ros.db,{spd:.45,tkl:.3,sta:.15,str:.1})};
 {const h=ros.hc,I=hbf(h,'iron'),bl=hbf(h,'blitz'),tu=hbf(h,'turn'),hk=hbf(h,'hawk');ros.dsub.dl*=1+I+bl;ros.dsub.lb*=1+I+tu;ros.dsub.db*=1+I+hk}/* coach: defence specialties lift the matching unit a little */
 ros.df=Math.round(ros.dsub.dl*.3+ros.dsub.lb*.3+ros.dsub.db*.4);return ros}
/* owner Dec 2: QUICK MATCH = your best possible team (no injuries, no morale) or any school. QMB: use the best lineup; QMP: picking a school for a quick match; QMR: what to put back afterwards */
let QMB=false,QMP=false,QMR=null,V1R=null;   /* V1R: your own team, put back after picking another one in a 1v1 lobby */
const LKEY='vs-vb-lineup';CFG.lu=loadJ(LKEY);
/* owner Nov 26: every spot on the field can be filled now (7 offense incl. K + 11 defense = 18); it was 9 active players */
const luCap=()=>26,luId=()=>CFG.mode==='cards'?'cards':'s:'+CFG.school;
const fullPool=()=>CFG.mode==='cards'?(CFG.pool.length?CFG.pool:demoPool()):schoolPool(CFG.school);
function defKeys(list){const used=new Set(),out=[];
 ['QB','RB','WR','WR','DL','LB','DB','DB','K'].forEach(sl=>{const r=list.filter(x=>x.slot===sl&&!used.has(x.key)).sort((x,y)=>y.o-x.o)[0];if(r){used.add(r.key);out.push(r.key)}});
 autoKeys(list).forEach(k=>{if(!used.has(k)){used.add(k);out.push(k)}});
 list.slice().sort((x,y)=>y.o-x.o).forEach(r=>{if(out.length<luCap()&&!used.has(r.key)){used.add(r.key);out.push(r.key)}});return out}
/* owner Dec 7: the saved lineup must survive reopening. It used to be pruned IN MEMORY against whatever pool was loaded, and the game runs once
   before the app sends your cards (demo pool), so every saved card was dropped and you got walk-ons. Now the saved list is never changed here:
   cards you don't have right now are skipped, and only their spots are refilled with your best unused players (defKeys order: QB first). */
function curLineup(){const list=fullPool(),id=luId(),sv=CFG.lu[id];if(!Array.isArray(sv))return defKeys(list);const sl=new Map(list.map(r=>[r.key,r.slot])),isL=x=>{const s=sl.get(x);return SPS.has(s)||s==='OL'};
 const has=new Set(list.map(r=>r.key)),k=[...new Set(sv)].filter(x=>has.has(x)).slice(0,luCap()),want=Math.min(luCap(),sv.length);
 if(k.length<want)for(const x of defKeys(list)){if(k.length>=want)break;if(!k.includes(x))k.push(x)}
 /* an older saved lineup has none of the new line/coach/returner spots: fill them with your best (in memory only, like the refill above) */
 if(!k.some(isL))autoKeys(list).forEach(x=>{if(isL(x)&&!k.includes(x)&&k.length<luCap())k.push(x)});return k}
function setLineup(k){CFG.lu[luId()]=k.slice(0,luCap());saveJ(LKEY,CFG.lu);applyTeam()}
const schoolList=()=>VBD?Object.keys(VBD.schools):[];
const schoolPool=sc=>{const d=VBD&&VBD.schools[sc];return d?d.r.map(x=>({slot:x[0],n:x[1],o:x[2],g:x[3],s:x[4],sc,key:'s:'+sc+'|'+x[0]+'|'+x[1]})):[]};
/* sample team (owner, Nov 19): Zed Hornby's real cards, read from his signed-in account (OVR already includes the rarity bump). Used when the game is opened without the app's cards. */
const SAMPLE_TEAM={n:"BISHOP'S",s:"Bishop's",c1:'#800001',c2:'#cea978'},SAMPLE_POOL=[["DB","Noah Lauifi",89,11,{"tkl":80,"dInt":1,"tfl":2,"pbu":6},"Cathedral Catholic"],["DL","Isaiah Garcia",95,11,{"tkl":68,"sack":11.5,"dInt":1,"ff":2,"tfl":26.5},"Bishop's"],["DB","Carson Hasting",57,2,{"tkl":2},"Granite Hills"],["DL","Hunter Torino",58,2,{"tkl":2},"La Costa Canyon"],["DL","Reese Monahan",59,1,{"tkl":1},"Rancho Bernardo"],["WR","Rory Dunn",85,8,{"passYd":199,"passTD":2,"rushYd":12,"rec":20,"recYd":270,"recTD":3},"Scripps Ranch"],["DL","Aaron Pena",94,11,{"tkl":52,"sack":3.5,"ff":1,"fr":1,"tfl":12},"Otay Ranch"],["DB","Tomas Zaldivar",78,10,{"tkl":28,"dInt":1,"pbu":5},"Eastlake"],["DB","Nolan Seelhorst",87,8,{"tkl":37,"dInt":1,"ff":1,"tfl":1,"pbu":2},"Torrey Pines"],["WR","Nolan Seelhorst",52,8,{"rushYd":28},"Torrey Pines"],["DB","Jaeden Blossom",67,4,{"tkl":4},"Steele Canyon"],["QB","Evin Dill",95,12,{"passYd":1463,"passTD":14,"int":7,"rushYd":1015,"rushTD":12,"rec":1},"West Hills"],["DB","Derick Beane",64,2,{"tkl":2,"tfl":1},"Madison"],["DL","Teddy Irvin",76,10,{"tkl":21,"sack":2,"tfl":6},"La Jolla Country Day"],["DB","Marcel Banuelos",73,8,{"tkl":17,"fr":1,"pbu":1},"Southwest EC"],["DL","Christopher Angeles",56,2,{"tkl":2},"Otay Ranch"],["RB","Yacub Abdulahhi",65,4,{"rushYd":52},"Crawford"],["DL","Lukas Franco",59,5,{"tkl":8},"Victory Christian Academy"],["WR","Bruce Esajian",76,9,{"rushYd":12,"rec":10,"recYd":114,"recTD":1},"Bishop's"],["WR","Zed Hornby",87,11,{"rushYd":22,"rec":48,"recYd":614,"recTD":8},"Bishop's"],["WR","Aden Brown",74,6,{"rushYd":-1,"rec":14,"recYd":143},"Steele Canyon"],["LB","Steven Gomez",79,6,{"tkl":26,"tfl":4},"Poway"],["DB","Adrian Ismaili",67,9,{"tkl":11,"dInt":1,"tfl":1},"Poway"],["WR","Aidan Flores",77,9,{"rushYd":76,"rec":5,"recYd":130,"recTD":3},"Montgomery"],["RB","Elijah Richardson",86,10,{"rushYd":593,"rushTD":5,"rec":3,"recYd":23,"fumLost":1},"Chula Vista"],["LB","Xander Molina",76,6,{"tkl":43},"Christian"],["LB","Jax Vizkeleti",73,8,{"tkl":22,"tfl":1},"Foothills Christian"],["DB","Nicholas Hedgecock",70,9,{"tkl":21,"pbu":2},"La Jolla Country Day"],["LB","Riley Davis-Reagan",86,11,{"tkl":71,"sack":1,"dInt":2,"tfl":4,"pbu":4},"La Jolla Country Day"],["WR","Cyrus King",71,1,{"rec":1,"recYd":1},"Mt. Carmel"],["RB","Mateo De Alba",72,8,{"rushYd":94,"rushTD":1},"Victory Christian Academy"],["K","Victor Ruiz",85,7,{"xpm":17,"xpMiss":1,"fgm":4,"puntYd":822,"punts":24},"Hilltop"],["K","Luis Bautista",45,2,{"xpMiss":1,"fgMiss":1},"Helix"]];
const demoPool=()=>SAMPLE_POOL.map(x=>({slot:x[0],n:x[1],o:x[2],g:x[3],s:x[4],sc:x[5],key:'d:'+x[0]+x[1]}));
const schOv=sc=>{const a=schoolPool(sc).map(x=>x.o).sort((x,y)=>y-x).slice(0,11);return a.length?a.reduce((x,y)=>x+y,0)/a.length:0};
function applyTeam(){
 if(CFG.mode==='school'&&!(VBD&&VBD.schools[CFG.school]))CFG.mode='cards';
 try{ssLoad()}catch(_){}
 CFG.ros=QMB?buildRoster(fullPool(),defKeys(fullPool()),null):buildRoster(fullPool(),curLineup().filter(k=>!injOf(k)),carMod);
 if(CFG.mode==='school'){const d=VBD.schools[CFG.school];CFG.team={n:nmS(CFG.school),s:CFG.school,c1:d.c[0],c2:d.c[1]}}
 else if(CFG.cardTeam)CFG.team=CFG.cardTeam;
 else CFG.team=SAMPLE_TEAM;
 const mine=CFG.mode==='school'?CFG.school:CFG.cardSchool;
 if(VBD){const o=schoolList().filter(x=>x!==mine).map(x=>({n:nmS(x),s:x,c1:VBD.schools[x].c[0],c2:VBD.schools[x].c[1],ov:Math.round(schOv(x))}));if(o.length)CFG.opps=o}
 if(!QMB&&!V1R)saveJ(CKEY,{mode:CFG.mode,school:CFG.school,chosen:!!CFG.chosen})}
(()=>{const c=loadJ(CKEY),sl=schoolList();CFG.school=sl.includes(c.school)?c.school:(sl.includes('Carlsbad')?'Carlsbad':sl[0]||'');CFG.mode=(c.mode==='cards'&&!STANDALONE)?'cards':'school';CFG.chosen=!!c.chosen;applyTeam()})();


/* owner Nov 26: a tiny 3x5 pixel font for the name tags under players (the 5x7 font is too wide for a crowded line) */
const F3={A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,5,5,5],N:[6,5,5,5,5],O:[2,5,5,5,2],P:[6,5,6,4,4],Q:[2,5,5,6,3],R:[6,5,6,5,5],S:[3,4,2,1,6],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,5,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[6,1,2,4,7],'3':[6,1,2,1,6],'4':[5,5,7,1,1],'5':[7,4,6,1,6],'6':[3,4,7,5,7],'7':[7,1,2,2,2],'8':[7,5,7,5,7],'9':[7,5,7,1,6],'.':[0,0,0,0,2],'-':[0,0,7,0,0],"'":[2,2,0,0,0],'/':[1,1,2,4,4],' ':[0,0,0,0,0]};
const tw3=s=>String(s).length*4-1;
function txt3(s,x,y,c){s=String(s).toUpperCase();g.fillStyle=c;x=Math.round(x);y=Math.round(y);for(let i=0;i<s.length;i++){const gl=F3[s[i]];if(!gl)continue;for(let r=0;r<5;r++)for(let k=0;k<3;k++)if(gl[r]&(4>>k))g.fillRect(x+i*4+k,y+r,1,1)}}
function lastNm(n){n=String(n||'').trim();const a=n.split(/[\s.]+/).filter(Boolean);return (a.length?a[a.length-1]:n).toUpperCase().replace(/[^A-Z0-9'-]/g,'').slice(0,10)}
const ovC=o=>o>=85?'#ffd23f':o>=72?'#7dff7d':'#d7e6d8';
/* this game's line for one player, from the box score (G.ps) */
function psLine(n,pos){const e=G&&G.ps&&G.ps[n+'|'+pos];if(!e)return '';const s=e.s,o=[],td=k=>s[k]?' '+s[k]+' TD':'';
 if(pos==='QB'&&s.att)o.push((s.cmp||0)+'/'+s.att+' '+(s.passYd||0)+' YDS'+td('passTD'));
 if(s.rec)o.push(s.rec+' REC '+(s.recYd||0)+' YDS'+td('recTD'));
 if(s.car)o.push(s.car+' CAR '+(s.rushYd||0)+' YDS'+td('rushTD'));
 return o.join(' / ')}
/* owner Nov 26: before the snap your ball players (QB, RB, TE, WRs) have a small name tag with their OVR under them. Kept simple on purpose
   (owner: "don't make it look bunched up"): no tags on linemen or defenders, plain text on a soft shadow, above the player only if the space below is taken.
   Only players with 85+ OVR show one by default; tap any other player before the snap to show (or hide) his (G.tags, kept for the game; the RB tap is still the handoff) */
function nameTags(){const S=G.pl;let al=1;if(G.phase==='play'&&S)al=clamp((S.snapT+.25-S.t)/.25,0,1);if(al<=0)return;
 const tg=G.tags||{},me=[P.qb,P.rb,P.te,P.wr0,P.wr1,P.wr2].filter(p=>p&&(tg[p.name]!=null?tg[p.name]:true)),placed=[];
 g.save();g.globalAlpha=al;
 const one=(p,mine)=>{const x=Math.round(p.x-camX),y=Math.round(FT+p.y);if(x<-30||x>W+30)return;
  const nm=lastNm(p.name),o=Math.round(p.o),star=o>=85,ov=star?String(o):'',w=tw3(star?nm+' '+ov:nm)+4,h=7;
  const hit=(a,t)=>placed.some(r=>a<r.x+r.w+1&&a+w+1>r.x&&t<r.y+r.h+1&&t+h+1>r.y),xs=[x-Math.floor(w/2),x+4-w,x-w-8],ys=[y+3,y-22,y+11];
  let tx=clamp(xs[0],1,W-w-1),ty=ys[0];found:for(const t of ys)for(const a0 of xs){const a=clamp(a0,1,W-w-1);if(!hit(a,t)){tx=a;ty=t;break found}}
  ty=clamp(ty,FT-3,H-h-1);placed.push({x:tx,y:ty,w,h});
  if(star){rect(tx,ty,w,h,'rgba(0,0,0,.55)');rect(tx,ty+h-1,w,1,'#ffc400');txt3(nm,tx+2,ty+1,'#fff');txt3(ov,tx+2+(nm.length+1)*4,ty+1,ovC(o))}
  else{rect(tx,ty,w,h,'rgba(0,0,0,.28)');txt3(nm,tx+2,ty+1,'rgba(255,255,255,.78)')}};
 me.forEach(p=>one(p,true));g.restore()}
