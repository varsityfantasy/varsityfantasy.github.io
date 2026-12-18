/* ---------- plays (route points are offsets in px from the start spot, x forward, y down) ---------- */
const PS=.70;/* owner Dec 9: players 10% smaller (was .78) */
/* plays (owner, Nov 19): real concepts with spacing; every receiver finishes in his own part of the field (tools: /tmp check, min 34 px apart) */
const PLAYS=[
 {id:'fourv',fm:'TRIPS R',n:'FOUR VERTS',k:'pass',r:{wr0:[[220,0]],wr1:[[220,0]],wr2:[[30,0],[200,-4]],te:[[30,0],[200,-16]],rb:[[12,18],[38,30]]}},
 {id:'smash',n:'SMASH',k:'pass',r:{wr0:[[64,0],[56,0]],wr2:[[96,0],[180,-26]],wr1:[[64,0],[56,0]],te:[[90,0],[174,36]],rb:[[12,-20],[44,-44]]}},
 {id:'mesh',n:'MESH',k:'pass',r:{wr2:[[20,0],[46,36],[100,96]],te:[[20,0],[46,-36],[100,-72]],wr0:[[110,0],[206,56]],wr1:[[110,0],[194,10]],rb:[[12,18],[38,30]]}},
 {id:'stick',fm:'TRIPS L',n:'STICK',k:'pass',r:{wr2:[[66,0],[62,-22]],wr0:[[220,0]],te:[[12,20],[44,40]],wr1:[[30,0],[94,-56]],rb:[[12,-20],[44,-60]]}},
 {id:'dagger',fm:'SPLIT BACKS',n:'DAGGER',k:'pass',r:{wr2:[[30,0],[200,30]],wr0:[[150,0],[156,70]],wr1:[[90,0],[186,-56]],te:[[70,0],[64,-8]],rb:[[12,18],[38,30]]}},
 {id:'flood',fm:'OFFSET R',n:'FLOOD',k:'pass',r:{wr0:[[220,0]],wr2:[[120,0],[126,-4]],rb:[[12,-20],[44,-74]],wr1:[[130,0],[136,-60]],te:[[60,0],[54,-8]]}},
 {id:'slants',fm:'TRIPS R',n:'SLANTS',k:'pass',r:{wr0:[[30,0],[94,56]],wr2:[[50,0],[56,6]],wr1:[[40,0],[104,-40]],te:[[66,0],[60,-18]],rb:[[12,18],[38,30]]}},
 {id:'curlflat',fm:'SPLIT BACKS',n:'CURL-FLAT',k:'pass',r:{wr0:[[120,0],[108,12]],wr1:[[120,0],[108,-12]],wr2:[[40,0],[46,20]],te:[[12,10],[44,14]],rb:[[12,16],[44,26]]}},
 {id:'snag',fm:'TRIPS L',n:'SNAG',k:'pass',r:{wr0:[[100,0],[184,-6]],wr2:[[60,0],[54,8]],wr1:[[220,0]],te:[[12,-20],[44,-40]],rb:[[12,18],[38,30]]}},
 {id:'ycross',n:'Y-CROSS',k:'pass',r:{te:[[40,0],[80,-30],[170,-74]],wr2:[[220,0]],wr0:[[140,0],[122,-20]],wr1:[[100,0],[196,-56]],rb:[[12,20],[44,40]]}},
 {id:'pashot',fm:'OFFSET L',n:'PLAY ACTION SHOT',k:'pass',r:{wr0:[[130,0],[226,56]],wr1:[[220,0]],wr2:[[90,0],[96,50]],te:[[60,0],[66,30]],rb:[[12,18],[38,30]]}},
 {id:'hitchseam',fm:'EMPTY',n:'HITCH-SEAM',k:'pass',r:{wr0:[[70,0],[62,0]],wr1:[[70,0],[62,0]],wr2:[[30,0],[200,18]],te:[[30,0],[200,-18]],rb:[[12,18],[38,30]]}},
 {id:'wheel',fm:'SPLIT BACKS',n:'WHEEL',k:'pass',r:{rb:[[12,28],[60,44],[210,44]],wr1:[[110,0],[116,-70]],wr0:[[130,0],[118,12]],wr2:[[80,0],[176,56]],te:[[50,0],[44,-8]]}},
 {id:'comeback',fm:'OFFSET R',n:'COMEBACK',k:'pass',r:{wr0:[[150,0],[132,-20]],wr1:[[150,0],[132,20]],wr2:[[100,0],[106,52]],te:[[12,20],[44,34]],rb:[[12,-20],[44,-40]]}},
 {id:'screen',n:'RB SCREEN',k:'pass',sc:1,hold:['rb'],r:{rb:[[-2,26],[22,46]],wr0:[[70,0],[150,0]],wr1:[[70,0],[150,0]],wr2:[[36,0],[56,10]],te:[[40,0]]}},
 {id:'bubble',n:'BUBBLE SCREEN',k:'pass',r:{wr2:[[-6,-10],[26,-26]],wr0:[[60,0],[100,0]],wr1:[[110,0],[186,0]],te:[[40,0],[56,6]],rb:[[10,16],[40,40]]}}
];
const randPass=ex=>{const a=PLAYS.filter(p=>p.k==='pass'&&p!==ex);return a[Math.floor(Math.random()*a.length)]};
/* owner Dec 3: a different run for every formation. Tap the RB before the snap: the run is picked to fit where the backs line up (zone, counter, toss, draw, power, iso) and its path shows in white.
   Routes are offsets from the RB's spot (x forward, y down). Each base run has a mirror; fms = the formations it fits. */
const RUNS=[];{
 const mir=a=>a.map(q=>[q[0],-q[1]]),mf=f=>f.replace(' R',' L').replace('OFFSET L','OFFSET L'),flip=f=>f.endsWith(' R')?f.slice(0,-2)+' L':f.endsWith(' L')?f.slice(0,-2)+' R':f;
 const wr=()=>({wr0:[[60,0]],wr1:[[60,0]],wr2:[[50,0]]});
 const base=[
  ['izone','INSIDE ZONE',[[22,-4],[50,-10],[110,-10]],null,['SPREAD','SPLIT BACKS','OFFSET R','OFFSET L','BUNCH R','BUNCH L','TRIPS R','TRIPS L'],0],
  ['ozone','OUTSIDE ZONE',[[14,-16],[48,-36],[110,-44]],null,['SPREAD','TRIPS R','BUNCH R','SPLIT BACKS','OFFSET L'],1],
  ['counter','COUNTER',[[-6,12],[10,16],[40,-6],[110,-16]],null,['SPREAD','OFFSET R','SPLIT BACKS','BUNCH R','TRIPS R'],1],
  ['toss','TOSS SWEEP',[[12,-30],[54,-54],[120,-58]],'toss',['SPREAD','TRIPS R','BUNCH R','SPLIT BACKS','OFFSET L','OFFSET R'],1],
  ['draw','DRAW',[[44,0],[110,0]],null,['SPREAD','TRIPS R','TRIPS L','BUNCH R','BUNCH L','OFFSET R','OFFSET L'],0],
  ['power','POWER',[[8,-6],[30,-30],[110,-34]],null,['OFFSET R','SPLIT BACKS'],1],
  ['iso','ISO',[[26,0],[110,0]],null,['SPLIT BACKS','SPREAD'],0]];
 base.forEach(([id,n,rb,tr,fms,m])=>{
  const mk=(id,n,rb,fms)=>{const p={id,n,k:'run',r:Object.assign({rb},wr()),fms};if(tr)p.tr=tr;if(id==='draw')p.draw=1;return p};
  RUNS.push(mk(id,n,rb,fms));
  if(m){const f2=[...new Set(fms.map(flip))];RUNS.push(mk(id+'m',n,mir(rb),f2))}
 })}
const pickRun=(fm,bk,not)=>{const f=fm||'SPREAD';let a=RUNS.filter(r=>r.fms.includes(f));if(not&&a.length>1)a=a.filter(r=>r.id!==not);const o=Object.assign({},pick(a.length?a:RUNS),{fm:fm||undefined});if(bk&&bk!=='rb'){/* owner Dec 4: the second back (H-back) carries it on his own run; the RB leads */o.r=Object.assign({},o.r);o.r[bk]=o.r.rb;o.r.rb=[[16,bk==='te'?-12:12]];o.bc=bk}return o};/* owner Dec 3: runs are back as a choice: with the RB in the backfield (not in EMPTY) tap him before the snap to hand off; the passing play stays called */
const RK=['wr0','wr1','wr2','te','rb'];

/* ---------- game state ---------- */
let SCR='home',G=null,P=null,camX=0,camT=0,tNow=0,paused=false,btns=[],fx=[],flash=null;
const TEAMS=[null,null];
/* season: 8 games, then up to 3 playoff rounds for 5+ wins; saved on this device */
/* season (owner, Nov 19): 11 regular-season weeks = 10 games + 1 bye, then QUARTER/SEMI/FINAL if you win 6 of 10 */
/* season (owner, Nov 24): the team's REAL 2026 schedule from VB_DATA.sched (every regular-season game in order, real bye weeks, then its real
   playoff opponents; rounds are added up to the championship with the best remaining teams). Teams without a schedule get the old random
   season: 10 games + 1 bye, QUARTER/SEMI/FINAL. Win about 60% of the regular-season games to make the playoffs. */
/* owner Nov 25: one saved season per team (My Team, and each school), so you can switch teams and come back to where you were */
const SSK='vs-vb-ssn5';let SSALL={};try{SSALL=JSON.parse(localStorage.getItem(SSK)||'{}')||{}}catch(_){}
let SS=null;
function ssLoad(){SS=SSALL[tid()]||null}
const ssSave=()=>{if(SS)SSALL[tid()]=SS;try{localStorage.setItem(SSK,JSON.stringify(SSALL))}catch(_){}};
ssLoad();
function oppObj(n){const d=VBD&&VBD.schools[n];return d?{n:nmS(n),s:n,c1:d.c[0],c2:d.c[1],ov:Math.round(schOv(n)+((SS&&SS.wd&&SS.wd.off[n])||0))}:{n:String(n).toUpperCase().slice(0,16),c1:'#4a4f5c',c2:'#ffffff',ov:64}}
/*LGW-BEGIN*/
/* ---------- the league world (owner Nov 28: simulate the whole league, playoffs, new matchups every year) ----------
   Modeled on the CIF San Diego Section: every school sits in a league (inside a conference such as North County, Metro, City, Coastal,
   Grossmont) and a CIF division (I to V-AA). Year 1 uses every school's REAL 2026 regular-season schedule; later years are generated
   (league round robin in weeks 7 to 11, non-league games matched by strength). Every other game is simulated from team ratings.
   Power rating = 30% win%, 45% opponents' win%, 25% opponents' opponents' win% (so a tough schedule counts).
   Playoffs: OPEN DIVISION = the 4 best teams in the section, then one bracket per division (league champions get in, the rest are
   filled by power rating, top seeds get byes). After the season: schools are re-divided by power rating (with some memory of their old
   division) and the bottom team of a league swaps with the top team of the league below it in the same conference. */
const DIVN=['','DIV I','DIV II','DIV III','DIV IV','DIV V','DIV V-AA'],DIVL=['','I','II','III','IV','V','V-AA'];
const WIX=new WeakMap();
function wdIx(wd){let m=WIX.get(wd);if(!m){m={};wd.t.forEach((n,i)=>{m[n]=i});WIX.set(wd,m)}return m}
const wdMe=wd=>wdIx(wd)[wd.me];
const lgK=a=>a[0]+'|'+a[1];
const lgLab=a=>a?String(a[0]===a[1]?a[0]:a[0]+' '+a[1]).toUpperCase():'';
const wdAl=(wd,i)=>wd.al[wd.t[i]]||['Independent','Independent',3];
function wdR(wd,i){const n=wd.t[i];if(n===wd.me)return simMe();if(i>=wd.nb)return 62;return realOvr({s:n})+(wd.off[n]||0)}
function wdLgs(wd){const o={};for(let i=0;i<wd.nb;i++){const a=wdAl(wd,i);if(a[0]==='Independent')continue;(o[lgK(a)]=o[lgK(a)]||[]).push(i)}return o}
function wdSimG(wd,x,neutral){const rh=wdR(wd,x[1])+(neutral?0:1.5),ra=wdR(wd,x[2]);let [a,b]=simScore(rh,ra,9);
 if(a===b){if(Math.random()<clamp(.5+(rh-ra)*.012,.2,.8))a+=3;else b+=3}x[3]=a;x[4]=b;wd.v++}
/* ----- schedules ----- */
function wdY1(me){const names=schoolList(),t=names.slice(),ix={};t.forEach((n,i)=>ix[n]=i);const S=VBD.sched||{},seen=new Set(),g=[];
 for(const s of names)(S[s]||[]).forEach(x=>{if(x[4])return;const op=x[2],k=x[1]+'|'+(s<op?s+'|'+op:op+'|'+s);if(seen.has(k))return;seen.add(k);
  let oi=ix[op];if(oi==null){oi=t.length;t.push(op);ix[op]=oi}const si=ix[s];g.push([x[0],x[3]?si:oi,x[3]?oi:si,-1,-1])});
 const al={};names.forEach(n=>{const a=VBD.lg&&VBD.lg[n];al[n]=a?a.slice():['Independent','Independent',3]});
 const wd={yr:2026,me,t,nb:names.length,al,off:{},g,v:0,hist:[]};
 wdFill(wd);return wd}
/* the few schools with no 2026 games on file get league games among themselves plus filler games, so every school plays about 10 */
function wdFill(wd){const nb=wd.nb,cnt=Array(nb).fill(0),has=[],played=new Set(),pk=(a,b)=>a<b?a+'|'+b:b+'|'+a,R=[];
 for(let i=0;i<nb;i++){has[i]=new Set();R[i]=wdR(wd,i)}
 for(const x of wd.g){for(const t of [x[1],x[2]])if(t<nb){cnt[t]++;has[t].add(x[0])}if(x[1]<nb&&x[2]<nb)played.add(pk(x[1],x[2]))}
 const add=(a,b,w)=>{const fl=Math.random()<.5;wd.g.push([w,fl?a:b,fl?b:a,-1,-1]);cnt[a]++;cnt[b]++;has[a].add(w);has[b].add(w);played.add(pk(a,b))},short=i=>cnt[i]<8,lgs=wdLgs(wd);
 for(const k in lgs){const m=lgs[k].filter(short);for(let x=0;x<m.length;x++)for(let y=x+1;y<m.length;y++){const a=m[x],b=m[y];if(played.has(pk(a,b)))continue;for(let w=11;w>=7;w--)if(!has[a].has(w)&&!has[b].has(w)){add(a,b,w);break}}}
 for(let i=0;i<nb;i++){if(!short(i))continue;for(let w=1;w<=11&&cnt[i]<10;w++){if(has[i].has(w))continue;let best=-1,bc=1e9;
  for(let b=0;b<nb;b++){if(b===i||has[b].has(w)||played.has(pk(i,b))||cnt[b]>9)continue;const c=Math.abs(R[i]-R[b])+Math.random()*5+(cnt[b]>=8?4:0);if(c<bc){bc=c;best=b}}
  if(best>=0)add(i,best,w)}}}
function wdGen(wd){const nb=wd.nb,R=[],g=[],played=new Set(),has=[],L=Array(nb).fill(0),pk=(a,b)=>a<b?a+'|'+b:b+'|'+a;
 for(let i=0;i<nb;i++){R[i]=wdR(wd,i);has[i]=new Set()}
 const lgs=wdLgs(wd);
 for(const k in lgs){const a=lgs[k].slice().sort(()=>Math.random()-.5);if(a.length<2)continue;if(a.length%2)a.push(null);
  const n=a.length,rounds=n-1,st=12-rounds;
  for(let r=0;r<rounds;r++){for(let i=0;i<n/2;i++){const x=a[i],y=a[n-1-i];if(x==null||y==null)continue;const w=st+r,fl=(r+i)%2;
   g.push([w,fl?x:y,fl?y:x,-1,-1]);played.add(pk(x,y));has[x].add(w);has[y].add(w);L[x]++;L[y]++}a.splice(1,0,a.pop())}}
 const need=[],free=[],A=i=>wdAl(wd,i);
 for(let i=0;i<nb;i++){need[i]=Math.max(0,10-L[i]);free[i]=11-has[i].size}
 for(let w=1;w<=11;w++){const must=[],may=[],av=[];
  for(let i=0;i<nb;i++){if(has[i].has(w))continue;av.push(i);if(need[i]>0)(need[i]>=free[i]?must:may).push(i)}
  const play=must.slice();for(const i of may)if(Math.random()<need[i]/free[i]*1.15)play.push(i);
  if(play.length%2){const e=may.find(i=>!play.includes(i));if(e!=null)play.push(e);else{const d=play.findIndex(i=>!must.includes(i));if(d>=0)play.splice(d,1);else play.pop()}}
  const left=play.slice().sort((a,b)=>R[b]-R[a]+(Math.random()-.5)*8),used=new Set();
  for(const a of left){if(used.has(a))continue;let best=-1,bc=1e9;
   for(const b of left){if(b===a||used.has(b))continue;const A1=A(a),B1=A(b);let c=Math.abs(R[a]-R[b])+Math.random()*5+(A1[0]===B1[0]?-2:0)+(A1[2]===B1[2]?-1:0);
    if(played.has(pk(a,b))||(A1[0]!=='Independent'&&lgK(A1)===lgK(B1)))c+=1000;if(c<bc){bc=c;best=b}}
   if(best<0||bc>=1000)continue;used.add(a);used.add(best);played.add(pk(a,best));const fl=Math.random()<.5;g.push([w,fl?a:best,fl?best:a,-1,-1]);need[a]--;need[best]--}
  for(const i of av)free[i]--}
 return g}
/* play every game up to calendar week w (the player's own games are filled in by the player) */
function wdAdvance(wd,w){for(const x of wd.g)if(x[3]<0&&x[0]<=w)wdSimG(wd,x)}
/* ----- standings, power rating ----- */
let WC={wd:null,v:-1,s:null};
function wdStand(wd){if(WC.wd===wd&&WC.v===wd.v)return WC.s;
 const n=wd.t.length,nb=wd.nb,o=()=>Array(n).fill(0),W=o(),L=o(),PF=o(),PA=o(),lw=o(),ll=o(),opp=[],h2h={};for(let i=0;i<n;i++)opp.push([]);
 for(const x of wd.g){if(x[3]<0)continue;const h=x[1],a=x[2],hw=x[3]>x[4],wn=hw?h:a,ls=hw?a:h;
  PF[h]+=x[3];PA[h]+=x[4];PF[a]+=x[4];PA[a]+=x[3];W[wn]++;L[ls]++;opp[h].push([a,hw?1:0]);opp[a].push([h,hw?0:1]);h2h[wn+'>'+ls]=(h2h[wn+'>'+ls]||0)+1;
  if(h<nb&&a<nb){const A=wdAl(wd,h),B=wdAl(wd,a);if(A[0]!=='Independent'&&lgK(A)===lgK(B)){lw[wn]++;ll[ls]++}}}
 const G=i=>W[i]+L[i],WP=[],OWP=[],OOWP=[],P=[];
 for(let i=0;i<n;i++)WP[i]=G(i)?W[i]/G(i):.5;
 for(let i=0;i<n;i++){if(i>=nb||!opp[i].length){OWP[i]=.5;continue}let s=0;for(const [j,iw] of opp[i]){if(j>=nb){s+=.5;continue}const gj=G(j)-1;s+=gj>0?(W[j]-(iw?0:1))/gj:.5}OWP[i]=s/opp[i].length}
 for(let i=0;i<n;i++){if(i>=nb||!opp[i].length){OOWP[i]=.5;P[i]=i<nb?.5:0;continue}let s=0;for(const [j] of opp[i])s+=j<nb?OWP[j]:.5;OOWP[i]=s/opp[i].length;P[i]=.3*WP[i]+.45*OWP[i]+.25*OOWP[i]}
 for(let i=0;i<nb;i++){const g=G(i),pri=clamp(.5+(wdR(wd,i)-77)*.011,.1,.9);P[i]=((g?P[i]:.5)*g+3*pri)/(g+3)}
 const ord=[];for(let i=0;i<nb;i++)ord.push(i);ord.sort((a,b)=>P[b]-P[a]||WP[b]-WP[a]||a-b);const rk=[];ord.forEach((i,r)=>rk[i]=r+1);
 const lp=i=>lw[i]+ll[i]?lw[i]/(lw[i]+ll[i]):.5,cmp=(a,b)=>lp(b)-lp(a)||(h2h[b+'>'+a]||0)-(h2h[a+'>'+b]||0)||WP[b]-WP[a]||(PF[b]-PA[b])-(PF[a]-PA[a])||P[b]-P[a]||a-b;
 const lg=wdLgs(wd);for(const k in lg)lg[k].sort(cmp);
 const s={W,L,PF,PA,lw,ll,WP,OWP,OOWP,P,ord,rk,lg};WC={wd,v:wd.v,s};return s}
/* ----- playoffs ----- */
function wdFields(wd,st){const op=st.ord.filter(i=>wdAl(wd,i)[2]<=2).slice(0,4),openS=new Set(op),F=[{k:0,n:'OPEN DIVISION',s:op}];
 for(let d=1;d<=6;d++){const m=st.ord.filter(i=>wdAl(wd,i)[2]===d&&!openS.has(i)),n=m.length;if(n<2)continue;
  let B=n<=4?n:Math.min(16,Math.max(4,Math.round(n*.75)));if(B%2&&B<n)B++;
  const f=new Set();for(const k in st.lg){const c=st.lg[k][0];if(m.includes(c))f.add(c)}for(const i of m){if(f.size>=B)break;f.add(i)}
  F.push({k:d,n:'DIVISION '+DIVL[d],s:m.filter(i=>f.has(i))})}
 return F}
function brMake(f){const B=f.s.length;let P=2;while(P<B)P*=2;let ord=[1];while(ord.length<P){const m=ord.length*2+1;ord=ord.flatMap(x=>[x,m-x])}
 const sd={};f.s.forEach((t,i)=>sd[t]=i+1);return {k:f.k,n:f.n,B,P,s:f.s.slice(),sd,cur:ord.map(q=>q<=B?f.s[q-1]:-1),rds:[],nx:null,open:false,champ:-1}}
function brOpen(br){const cur=br.cur,r=br.rds.length,games=[],nx=[];
 for(let k=0;k<cur.length;k+=2){const a=cur[k],b=cur[k+1];if(a>=0&&b>=0){const ha=br.sd[a]<br.sd[b];games.push([r,ha?a:b,ha?b:a,-1,-1,k>>1]);nx.push(-2)}else nx.push(a>=0?a:b)}
 br.rds.push(games);br.nx=nx;br.open=true}
const brLast=br=>br.rds[br.rds.length-1]||[];
function brSimRound(wd,br,skip){const me=wdMe(wd),fin=br.cur.length===2;for(const x of brLast(br))if(x[3]<0&&!(skip&&(x[1]===me||x[2]===me)))wdSimG(wd,x,fin)}
function brClose(br){for(const x of brLast(br))br.nx[x[5]]=x[3]>x[4]?x[1]:x[2];br.cur=br.nx;br.nx=null;br.open=false;if(br.cur.length===1)br.champ=br.cur[0]}
function brFull(wd,br){if(br.open){brSimRound(wd,br,false);brClose(br)}while(br.champ<0){brOpen(br);brSimRound(wd,br,false);brClose(br)}}
const brRN=br=>({2:'FINAL',4:'SEMIFINAL',8:'QUARTERFINAL',16:'ROUND OF 16',32:'ROUND OF 32'})[br.cur.length]||'ROUND '+(br.rds.length);
const brRNS=n=>({'FINAL':'FINAL','SEMIFINAL':'SEMI','QUARTERFINAL':'QUARTER','ROUND OF 16':'RD OF 16','ROUND OF 32':'RD OF 32'})[n]||String(n).slice(0,8);
/* the regular season is over: rank everyone, set the brackets, run every bracket except the player's own */
function wdEndReg(wd){wdAdvance(wd,99);const st=wdStand(wd),mi=wdMe(wd);
 wd.br=wdFields(wd,st).map(brMake);wd.myBr=wd.br.findIndex(b=>b.s.includes(mi));
 const A=wdAl(wd,mi),k=lgK(A),pl=A[0]==='Independent'?0:st.lg[k].indexOf(mi)+1;
 wd.reg={w:st.W[mi],l:st.L[mi],lw:st.lw[mi],ll:st.ll[mi],place:pl,champ:pl===1,rk:st.rk[mi],p:st.P[mi],lgn:A[0]==='Independent'?0:st.lg[k].length};
 wd.br.forEach((b,i)=>{if(i!==wd.myBr)brFull(wd,b)});return wd.reg}
/* projected field (before the season ends) */
function wdProj(wd){const st=wdStand(wd),mi=wdMe(wd),F=wdFields(wd,st),i=F.findIndex(f=>f.s.includes(mi));return i<0?{in:false,rk:st.rk[mi],B:0}:{in:true,k:F[i].k,n:F[i].n,seed:F[i].s.indexOf(mi)+1,B:F[i].s.length,f:F[i],rk:st.rk[mi]}}
/* ----- after the season: development, re-division, promotion and relegation, next year's schedule ----- */
function wdNext(wd){const st=wdStand(wd),nb=wd.nb,names=wd.t.slice(0,nb),mi=wdMe(wd),poW=Array(nb).fill(0),champ=new Set();
 for(const br of wd.br){br.rds.forEach(r=>r.forEach(x=>{if(x[3]>=0){const w=x[3]>x[4]?x[1]:x[2];if(w<nb)poW[w]++}}));if(br.champ>=0&&br.champ<nb)champ.add(br.champ)}
 const sc=i=>st.P[i]+.025*poW[i]+(champ.has(i)?.04:0);
 const off={};for(let i=0;i<nb;i++){const n=names[i];off[n]=clamp((wd.off[n]||0)*.6+(Math.random()+Math.random()+Math.random()-1.5)*2.2+(st.WP[i]-.5)*2,-7,7)}
 const cnt=[0,0,0,0,0,0,0];names.forEach((n,i)=>cnt[wdAl(wd,i)[2]]++);const cum=[0,0];for(let d=2;d<=7;d++)cum[d]=cum[d-1]+cnt[d-1];
 const byS=[];for(let i=0;i<nb;i++)byS.push(i);byS.sort((a,b)=>sc(b)-sc(a)||a-b);const rp=[];byS.forEach((i,r)=>rp[i]=r/Math.max(1,nb-1));
 const q=i=>{const d=wdAl(wd,i)[2];return .6*rp[i]+.4*((cum[d]+cnt[d]/2)/nb)},qs=byS.slice().sort((a,b)=>q(a)-q(b)||a-b),dv={};let p=0;
 for(let d=1;d<=6;d++)for(let k=0;k<cnt[d];k++)dv[names[qs[p++]]]=d;
 const al={};names.forEach((n,i)=>{const a=wdAl(wd,i);al[n]=[a[0],a[1],dv[n]]});
 const mem=wdLgs(wd),byC={},mv=[],moved=new Set(),avg=m=>m.reduce((x,i)=>x+sc(i),0)/m.length;
 for(const k in mem)(byC[k.split('|')[0]]=byC[k.split('|')[0]]||[]).push(k);
 for(const c in byC){const ks=byC[c].sort((a,b)=>avg(mem[b])-avg(mem[a])),cur={};ks.forEach(k=>cur[k]=mem[k].slice());
  for(let t=0;t+1<ks.length;t++){const H=ks[t],Lw=ks[t+1],ns=cur[H].length>=6&&cur[Lw].length>=6?2:1;
   for(let s=0;s<ns;s++){const hs=cur[H].filter(i=>!moved.has(i)).sort((a,b)=>sc(a)-sc(b)),ls=cur[Lw].filter(i=>!moved.has(i)).sort((a,b)=>sc(b)-sc(a));if(!hs.length||!ls.length)break;
    const wo=hs[0],be=ls[0];if(sc(be)>sc(wo)+(s?.1:.05)){cur[H][cur[H].indexOf(wo)]=be;cur[Lw][cur[Lw].indexOf(be)]=wo;moved.add(wo);moved.add(be);
     const hl=H.split('|'),ll2=Lw.split('|');al[names[be]][1]=hl[1];al[names[wo]][1]=ll2[1];mv.push({up:be,dn:wo,from:Lw,to:H})}}}}
 const nw={yr:wd.yr+1,me:wd.me,t:names,nb,al,off,g:[],v:0,hist:wd.hist||[]};nw.g=wdGen(nw);
 const oppAvg=(w2)=>{const m=wdIx(w2)[w2.me],a=w2.g.filter(x=>x[1]===m||x[2]===m).map(x=>wdR(w2,x[1]===m?x[2]:x[1]));return a.length?a.reduce((x,y)=>x+y,0)/a.length:0};
 const mine=mv.find(x=>x.up===mi||x.dn===mi),a0=wdAl(wd,mi),a1=al[wd.me];
 const info={lg0:lgLab(a0),lg1:lgLab(a1),d0:a0[2],d1:a1[2],mv:mine?(mine.up===mi?'UP':'DOWN'):'STAY',sos0:oppAvg(wd),sos1:oppAvg(nw),n:mv.length,
  champs:wd.br.map(b=>[b.n,b.champ>=0?wd.t[b.champ]:'']),rk:st.rk[mi]};
 return {wd:nw,info}}
/*LGW-END*/

const mySchool=()=>{const q=CFG.mode==='school'?CFG.school:CFG.cardSchool;if(q&&VBD&&VBD.schools[q])return q;const L=schoolList().slice().sort((x,y)=>realOvr({s:x})-realOvr({s:y}));return L[L.length>>1]};
function ssSlots(wd){const mi=wdMe(wd),my=[];wd.g.forEach((x,gi)=>{if(x[1]===mi||x[2]===mi)my.push([x,gi])});my.sort((a,b)=>a[0][0]-b[0][0]);const sl=[];if(!my.length)return sl;
 const w0=my[0][0][0],w1=my[my.length-1][0][0],lk=gi=>{const A=wdAl(wd,mi);return A[0]!=='Independent'&&gi<wd.nb&&lgK(wdAl(wd,gi))===lgK(A)};
 for(let w=w0;w<=w1;w++){const gm=my.filter(q=>q[0][0]===w);if(!gm.length)sl.push({bye:1,w});else gm.forEach(([x,gi])=>{const home=x[1]===mi,oi=home?x[2]:x[1];sl.push({o:oppObj(wd.t[oi]),h:home?1:0,w,gi,lg:lk(oi)?1:0})})}
 return sl}
function ssBuild(wd,keep){const sl=ssSlots(wd);SS={wd,sl,reg:sl.length,res:[],lvl:keep?keep.lvl:CFG.lvl,lk:!!keep,ql:CFG.ql,done:false,champ:false,msg:'',real:wd.me,ng:sl.filter(x=>!x.bye).length,tab:'SCHED',hist:keep?keep.hist:[]};
 while(SS.sl[SS.res.length]&&SS.sl[SS.res.length].bye)SS.res.push({bye:1});ssSave()}
function ssNew(){ssBuild(wdY1(mySchool()),null)}
/* owner Nov 28: after a season you move on to the next year with new matchups (see wdNext) */
function ssNextYear(){const nx=SS&&SS.wd&&SS.wd.nx;if(!nx)return ssNew();const hist=(SS.hist||[]).concat(SS.sum?[SS.sum]:[]);ssBuild(nx.wd,{lvl:SS.lvl,hist})}
const ssIdx=()=>SS.res.length,ssLab=i=>!SS.sl[i]?'':i<SS.reg?'WEEK '+(SS.sl[i].w||i+1):(SS.sl[i].pn||'PLAYOFFS');
const ssReg=()=>SS.res.slice(0,SS.reg).filter(r=>!r.bye);
const ssWins=()=>ssReg().filter(r=>r.me>r.op).length;
const ssLoss=()=>ssReg().filter(r=>r.me<r.op).length;
const ssOpp=i=>(SS.sl[i]||{}).o||{n:'RIVALS',c1:'#c8102e',c2:'#ffffff'};
/* simulate a game: drive-by-drive dice using team strength (your TEAM OVR vs the opponent's rating) */
function simScore(my,op,drives){let a=0,b=0;const pd=clamp(.3+(my-op)*.009,.08,.62),po=clamp(.3+(op-my)*.009,.08,.62);
 for(let i=0;i<drives;i++){let r=Math.random();if(r<pd)a+=Math.random()<.92?7:6;else if(r<pd+.14)a+=3;r=Math.random();if(r<po)b+=Math.random()<.92?7:6;else if(r<po+.14)b+=3}return[a,b]}
/* simulated games (owner asked how sims are decided, Nov 25): both teams are rated the SAME way, the average OVR of their 18 starters
   (your TEAM OVR vs the opponent's real roster built with buildRoster), and the level only nudges the opponent (ROOKIE -5, PRO 0, VARSITY +5).
   Teams outside the game's 86 schools rate 62. Played games still use the level's opponent strength. */
const _ro={};function realOvr(o){const k=o&&o.s;if(!k||!VBD||!VBD.schools[k])return 62;if(_ro[k]==null){_ro[k]=top18(schoolPool(k))}return _ro[k]}
const simOppO=(o,lvl)=>realOvr(o)+((SS&&SS.wd&&o&&o.s&&SS.wd.off[o.s])||0)+[-5,0,5][lvl==null?1:lvl];
/* box score for a simulated game or the simulated rest of a game (owner, Nov 24: stats after every game): the offense gets lines that add up
   to your points (TDs split pass/run, the kicker's FGs/XPs, completions spread over your targets by OVR); the defense plays out the
   opponent's drives with oppSim (TDs and FGs matching their points, the rest punts or a turnover) so tackles, sacks and picks are real plays. */
function simPS(ps,me,op,drives,opp){PSX=ps;OPPX=opp;const R=CFG.ros,ri=(a,b)=>Math.round(rnd(a,b)),f=Math.max(.15,drives/9);
 try{let tds=Math.floor(me/7),fg=Math.round((me-tds*7)/3);if(tds*7+fg*3<me-1&&me%7===6)tds++;
  const att=ri(18,32)*f|0,cmp=Math.round(att*rnd(.52,.72)),int=Math.random()<.3*f?1:0,ptd=Math.round(tds*rnd(.4,.75)),rtd=tds-ptd;
  const qb=R.qb,rec=[[R.wr[0],'WR',.3],[R.wr[1],'WR',.24],[R.wr[2],'WR',.17],[R.te,'TE',.15],[R.rb,'RB',.14]],pickR=()=>{let x=Math.random();for(const q of rec){x-=q[2];if(x<=0)return q}return rec[0]};
  psAdd(qb.n,'QB','att',att);psAdd(qb.n,'QB','cmp',cmp);psAdd(qb.n,'QB','int',int);
  let py=0;for(let i=0;i<cmp;i++){const q=pickR(),y=Math.max(-2,Math.round(rnd(2,14)+(Math.random()<.12?rnd(10,35):0)));psAdd(q[0].n,q[1],'rec');psAdd(q[0].n,q[1],'recYd',y);py+=y}
  psAdd(qb.n,'QB','passYd',py);for(let i=0;i<ptd;i++){const q=pickR();psAdd(q[0].n,q[1],'recTD');psAdd(qb.n,'QB','passTD')}
  const car=ri(16,28)*f|0,qc=Math.round(car*.15);for(const [e,p,c] of [[R.rb,'RB',car-qc],[qb,'QB',qc]]){if(c<=0)continue;psAdd(e.n,p,'car',c);psAdd(e.n,p,'rushYd',Math.round(c*rnd(2.8,5.6)))}
  for(let i=0;i<rtd;i++){const rb=Math.random()<.8||qc<=0;psAdd(rb?R.rb.n:qb.n,rb?'RB':'QB','rushTD')}
  const kn=R.k.n;psAdd(kn,'K','xpa',tds);psAdd(kn,'K','xpm',tds);psAdd(kn,'K','fga',fg+(Math.random()<.3?1:0));psAdd(kn,'K','fgm',fg);
  /* their drives */
  let otd=Math.floor(op/7),ofg=Math.round((op-otd*7)/3);const n=Math.max(otd+ofg+1,Math.round(drives));const outs=[];for(let i=0;i<otd;i++)outs.push('td');for(let i=0;i<ofg;i++)outs.push('fg');
  if(outs.length<n&&Math.random()<.7)outs.push('turnover');while(outs.length<n)outs.push('punt');
  outs.forEach(o=>{const D=oppSim(Math.round(rnd(18,35)),o);D.all.forEach(p=>(p.cr||[]).forEach(([d,k])=>psAdd(d.n,d.p,k)))})}
 finally{PSX=null;OPPX=null}return ps}
/* weekly challenge (one per game, same for everyone on that schedule) and rivalry week (the last regular-season game) */
const hashS=x=>{let h=7;for(const ch of String(x))h=(h*31+ch.charCodeAt(0))>>>0;return h};
const CHAL=[{t:'SCORE 35+ POINTS',f:g=>g.score[0]>=35},{t:'ALLOW NO SACKS',f:g=>g.st.sk===0},{t:'THROW FOR 250+ YARDS',f:g=>g.st.py>=250},{t:'RUSH FOR 120+ YARDS',f:g=>g.st.ry>=120},
 {t:'HOLD THEM TO 14 OR LESS',f:g=>g.score[1]<=14},{t:'WIN BY 21 OR MORE',f:g=>g.score[0]-g.score[1]>=21},{t:'SCORE 4+ TOUCHDOWNS',f:g=>g.st.td>=4},{t:'THROW NO INTERCEPTIONS',f:g=>g.st.it===0}];
const CH_CP=15;
const ssChal=i=>CHAL[hashS((SS.real||'x')+'|'+i)%CHAL.length];
const ssRiv=i=>{let last=-1;for(let j=0;j<SS.reg;j++)if(SS.sl[j]&&!SS.sl[j].bye)last=j;return i===last};
const simMe=()=>{const c=car(),a=curLineup(),fs=Object.values(c.fac).reduce((x,y)=>x+y,0),mo=a.length?a.reduce((x,k)=>x+morOf(k),0)/a.length:70;return teamOvr()+fs*.4+(mo-70)/8};
function ssCareer(r,i){const c=car(),win=r.me>r.op,riv=i<SS.reg&&ssRiv(i),po=i>=SS.reg,L=[];let cp=0;const add=(n,t)=>{cp+=n;L.push([t,n])};
 if(r.sim)add(win?6:2,win?'SIMULATED WIN':'SIMULATED LOSS');else{add(win?12:4,win?'WIN':'LOSS');const td=(G&&G.st&&G.st.td)||0;if(td)add(td*2,td+' TOUCHDOWN'+(td>1?'S':''))}
 if(r.ch)add(CH_CP,'CHALLENGE DONE');
 if(riv&&win){add(cp,'RIVALRY WIN, DOUBLE POINTS');c.tro.rv++}
 if(po&&win)add(15,'PLAYOFF WIN');
 if(SS.champ){add(50,'CHAMPIONSHIP');c.tro.t++}
 if(SS.done)c.tro.sn++;
 c.cp+=cp;r.cp=cp;
 const act=curLineup(),P0=fullPool(),byN={};P0.forEach(x=>{if(act.includes(x.key))byN[x.n]=x.key});act.forEach(k=>morAdd(k,win?4:-4));
 let star=null,sv=-1,goat=null;Object.values(r.ps||{}).forEach(e=>{const k=byN[e.n];if(!k)return;const q=e.s||{},v=(q.passTD||0)*4+((q.rushTD||0)+(q.recTD||0))*6+((q.passYd||0)+(q.rushYd||0)+(q.recYd||0))/20+(q.sack||0)*4+(q.dInt||0)*6+(q.tkl||0)+(q.fgm||0)*2;if(v>sv){sv=v;star=k}if((q.int||0)>=2)goat=k});
 if(star)morAdd(star,6);if(goat)morAdd(goat,-6);
 SS.inj=SS.inj||{};for(const k in SS.inj){SS.inj[k]--;if(SS.inj[k]<=0)delete SS.inj[k]}
 const md=c.fac.md||0,hurt=[];if(!SS.done)act.forEach(k=>{if(SS.inj[k]||hurt.length>=1)return;if(Math.random()<.011-.002*md){const n=Math.max(1,1+(Math.random()<.3?1:0)+(Math.random()<.1?1:0)-(md>=3?1:0));/* owner Dec 2: injuries were far too common (3.5% a player a game, up to 3 games): now about 1%, usually 1 game, at most one hurt a game */SS.inj[k]=n;hurt.push([k,n])}});
 SS.press={q:pressQ(win,riv,star,goat,hurt),L,cp,hurt,ch:r.ch?1:0,chT:ssChal(i).t,sim:!!r.sim};carSave();applyTeam()}
const pnm=k=>{const x=fullPool().find(r=>r.key===k);return x?shortN(x.n):'YOUR STAR'};
function pressQ(win,riv,star,goat,hurt){
 if(hurt.length)return {q:'HOW DO YOU REPLACE '+pnm(hurt[0][0])+'?',a:[['NEXT MAN UP',{all:3}],['WE NEED HIM BACK FAST',{k:hurt[0][0],m:8,all:-2}],['HE HAS TO PLAY SMARTER',{k:hurt[0][0],m:-10,cp:5}]]};
 if(riv)return win?{q:'YOU OWN THIS RIVALRY NOW?',a:[['RESPECT TO THEM',{all:2}],['WE OWN THIS TOWN',{all:5,cp:-3}],['ON TO THE PLAYOFFS',{cp:4}]]}:{q:'TOUGH RIVALRY LOSS. THOUGHTS?',a:[['WE WILL GET THEM NEXT YEAR',{all:2}],['WE WERE NOT READY',{all:-3,cp:6}],['NO EXCUSES',{all:3,cp:-2}]]};
 if(goat&&!win)return {q:pnm(goat)+' THREW 2 PICKS. WHAT HAPPENED?',a:[['THAT IS ON ME',{k:goat,m:6,cp:-2}],['HE HAS TO BE BETTER',{k:goat,m:-8,all:2}],['WE WIN AND LOSE TOGETHER',{all:3}]]};
 if(win&&star)return Math.random()<.5?{q:'WHO GETS THE CREDIT FOR THIS WIN?',a:[[pnm(star)+' WAS UNSTOPPABLE',{k:star,m:8,all:-1}],['THE WHOLE TEAM',{all:3}],['OUR GAME PLAN',{cp:6,all:-1}]]}
  :{q:pnm(star)+' WANTS THE BALL MORE. WILL HE GET IT?',a:[['ABSOLUTELY',{k:star,m:10,all:-2}],['EVERYONE EATS HERE',{k:star,m:-6,all:3}],['WE WILL SEE',{}]]};
 if(win)return {q:'NICE WIN. WHAT IS NEXT?',a:[['STAY HUMBLE',{all:3}],['WE ARE COMING FOR A TITLE',{all:5,cp:-2}],['BACK TO WORK',{cp:5}]]};
 return {q:'WHAT WENT WRONG TODAY?',a:[['WE WILL BOUNCE BACK',{all:3}],['THE REFS',{all:1,cp:-3}],['WE HAVE TO PRACTICE HARDER',{all:-2,cp:8}]]}}
function pressAns(ef){const c=car();if(ef.all)curLineup().forEach(k=>morAdd(k,ef.all));if(ef.k)morAdd(ef.k,ef.m||0);if(ef.cp)c.cp=Math.max(0,c.cp+ef.cp);
 const bits=[];if(ef.all)bits.push('TEAM MORALE '+(ef.all>0?'UP':'DOWN'));if(ef.k)bits.push(pnm(ef.k)+' MORALE '+((ef.m||0)>0?'UP':'DOWN'));if(ef.cp)bits.push((ef.cp>0?'+':'')+ef.cp+' CP');
 SS.pmsg=bits.join(' - ')||'NO CHANGE';SS.press=null;carSave();ssSave();applyTeam()}
function drawPress(){const P=SS.press;bgHero();rect(0,0,W,H,'rgba(4,8,14,.72)');
 panel(16,10,W-32,H-20,'rgba(8,13,24,.97)');rect(16,10,W-32,16,'#c8102e');rect(16,26,W-32,1,'#f2c230');txt('POSTGAME',24,15,'#fff',1,'l');txt('COACH POINTS '+car().cp,W-24,15,'#ffd23f',1,'r');
 /* what you earned */
 let y=34;txt('YOU EARNED +'+P.cp+' CP',24,y,'#ffd23f',1);y+=11;P.L.forEach(([t,n])=>{txt(t,30,y,'#cfe8cf',1,'l',true);txt('+'+n,200,y,'#7dff7d',1,'r',true);y+=9});
 if(!P.sim){txt((P.ch?'CHALLENGE DONE: ':'CHALLENGE MISSED: ')+P.chT,30,y,P.ch?'#7dff7d':'#ff8b5a',1,'l',true);y+=9}
 P.hurt.forEach(([k,n])=>{txt('INJURY: '+pnm(k)+' OUT '+n+' GAME'+(n>1?'S':''),30,y,'#ff6b6b',1,'l',true);y+=9});
 /* the press conference */
 const qx=220;rect(qx,34,W-qx-24,76,'rgba(255,255,255,.05)');pxi(['.###.','#####','#####','#####','.###.','..#..','..#..','.###.'],qx+8,42,3,'#cfd6e0');rect(qx+14,66,3,10,'#6b7280');
 txt('PRESS CONFERENCE',qx+32,40,'#f2c230',1,'l');const words=P.q.q.split(' ');let line='',ly=54;words.forEach(w=>{if(tw(line+' '+w,1)>W-qx-64){txt(line,qx+32,ly,'#fff',1,'l');ly+=11;line=w}else line=line?line+' '+w:w});txt(line,qx+32,ly,'#fff',1,'l');
 P.q.a.forEach((a,i)=>btn(qx,120+i*26,W-qx-24,20,a[0],()=>pressAns(a[1]),{c:['#f2c230','#9fd8ff','#cfd6e0'][i]}));
 txt('ANSWERS CHANGE MORALE AND CP',qx+(W-qx-24)/2,H-26,'#7d8aa3',1,'c',true)}
/* facilities, training points and the trophy case */
function drawFac(){const c=car();bgHero();rect(0,0,W,H,'rgba(4,8,14,.6)');rect(0,0,W,23,'rgba(0,0,0,.6)');rect(0,22,W,1,'#f2c230');
 btn(4,4,36,14,'BACK',()=>{SCR='title'},{c:'#4a5a4c',tc:'#cfe8cf'});txt('FACILITIES',48,7,'#f2c230',1);
 rect(W-104,3,98,16,'#000');rect(W-103,4,96,14,'#14110a');txt(c.cp+' CP',W-55,8,'#ffd23f',1,'c');
 FAC.forEach((f,i)=>{const y=30+i*38,lv=c.fac[f.k]||0;panel(8,y,300,32,'rgba(8,13,24,.94)');rect(8,y,4,32,f.c);
  txt(f.n,18,y+4,'#fff',1,'l');txt(f.d,18,y+15,'#8fa592',1,'l',true);for(let k=0;k<FMAX;k++){rect(18+k*14,y+24,12,5,'#000');rect(19+k*14,y+25,10,3,k<lv?f.c:'#2a3346')}
  if(lv>=FMAX)txt('MAX',290,y+12,f.c,1,'r');else{const cost=facCost(lv),ok=c.cp>=cost;btn(214,y+8,84,16,'UPGRADE '+cost,()=>{if(car().cp<cost)return;const cc=car();cc.cp-=cost;cc.fac[f.k]=lv+1;carSave();applyTeam()},{c:ok?f.c:'#2a3346',tc:ok?'#14110a':'#6b7280'})}});
 /* trophy case */
 panel(318,30,154,146,'rgba(8,13,24,.94)');rect(318,30,154,13,'#22314a');txt('TROPHY CASE',326,33,'#f2c230',1);
 const t=c.tro;[[PX.cup,'#ffd23f','TITLES',t.t],[PX.cup,'#c0c7d4','RIVALRY WINS',t.rv],[PX.cup,'#cd7f32','SEASONS',t.sn]].forEach(([ic,col,lab,v],i)=>{const y=52+i*28;pxi(ic,328,y,2,col);txt(lab,352,y+2,'#cfe8cf',1,'l',true);txt(String(v||0),352,y+12,'#fff',1,'l')});
 for(let k=0;k<Math.min(8,t.t||0);k++)pxi(PX.cup,330+k*17,150,1.5,'#ffd23f');
 txt('EARN CP BY WINNING, SCORING AND BEATING CHALLENGES',W/2,186,'#7d8aa3',1,'c',true);
 btn(W/2-60,206,120,22,'DONE',()=>{SCR='title'},{c:'#f2c230'})}
let SBOX=null;
/* difficulty (owner Nov 25): chosen once before week 1, then locked for the whole season */
const ssLk=()=>SS.lk||SS.res.some(r=>!r.bye);
function ssSimOne(){SS.pmsg='';const i=ssIdx();let [me,op]=simScore(simMe(),simOppO(ssOpp(i),SS.lvl)+(ssRiv(i)?4:0),9);if(me===op){if(Math.random()<.5)me+=3;else op+=3}const o=ssOpp(i),ps=simPS({},me,op,9,o);ssAfter({me,op,sim:1,ps});return {ps,me,op,o}}
function ssSim(){if(!ssLk())return;const q=ssSimOne();SBOX={ps:q.ps,score:[q.me,q.op],n0:CFG.team.n,n1:q.o.n,sim:1};SCR='sbox'}
/* owner Nov 28: sim the rest of the regular season (stops at the playoffs so you can play them), or the rest of the playoffs */
function ssSimAll(){if(!ssLk()||SS.done)return;const reg=ssIdx()<SS.reg;let n=0;while(!SS.done&&n++<40&&(!reg||ssIdx()<SS.reg)){ssSimOne();SS.press=null}SS.pmsg=reg&&!SS.done?'SEASON SIMULATED. PLAY THE PLAYOFFS OR SIM THEM':'SIMULATED';ssSave()}
function simRest(){if(!G||G.vs||G.prac||G.over)return;const left=((4-G.q)*CFG.ql+G.clock)/(4*CFG.ql),d=Math.max(0,Math.round(9*left));const [a,b]=simScore(simMe(),simOppO(G.opp,CFG.lvl),d);G.ps=G.ps||{};simPS(G.ps,a,b,d,G.opp);G.score[0]+=a;G.score[1]+=b;if(G.score[0]===G.score[1]){if(Math.random()<.5)G.score[0]+=3;else G.score[1]+=3}G.q=4;G.clock=0;G.over=true;paused=false;P=null;G.pl=null;toFinal()}
function ssPlay(){if(!ssLk())return;SS.pmsg='';const i=ssIdx();CFG.lvl=SS.lvl;CFG.ql=150;SCR='game';resetGame({opp:ssOpp(i),bump:i*1.3+(ssRiv(i)?4:0),ssn:true,po:i>=SS.reg,home:SS.sl[i]&&SS.sl[i].h===0?0:1,after:()=>{if(ssRiv(i))fx.push({t:'RIVALRY WEEK!',x:G.los+60,y:60,l:2.2,c:'#ff6b6b'})}})}
/* the player's result goes into the league world; the rest of that week's games are simulated */
function wdMyRes(wd,sl0,r){if(sl0.po){const x=brLast(wd.br[wd.myBr])[sl0.gi];if(sl0.h){x[3]=r.me;x[4]=r.op}else{x[3]=r.op;x[4]=r.me}wd.v++}else{const x=wd.g[sl0.gi];if(sl0.h){x[3]=r.me;x[4]=r.op}else{x[3]=r.op;x[4]=r.me}wd.v++}}
function wdPoNext(wd){const br=wd.br[wd.myBr],me=wdMe(wd);
 for(let k=0;k<6;k++){if(!br.open)brOpen(br);brSimRound(wd,br,true);const gi=brLast(br).findIndex(x=>x[3]<0&&(x[1]===me||x[2]===me)),rn=brRN(br);
  if(gi>=0){const x=brLast(br)[gi],home=x[1]===me,oi=home?x[2]:x[1];SS.sl.push({o:oppObj(wd.t[oi]),h:home?1:0,po:1,pn:rn,gi,sd:br.sd[oi]});return}
  SS.sl.push({bye:1,po:1,pn:'BYE'});SS.res.push({bye:1});brClose(br)}}
function wdFinish(wd){wd.br.forEach(b=>brFull(wd,b));const mi=wdMe(wd),A=wdAl(wd,mi),rg=wd.reg||{};
 const m=SS.msg||'',mm=/^KNOCKED OUT IN THE (.*)$/.exec(m);SS.sum={yr:wd.yr,w:rg.w||0,l:rg.l||0,po:SS.champ?'CHAMPIONS':mm?'LOST IN '+brRNS(mm[1]):'MISSED PLAYOFFS',lg:lgLab(A),d:A[2]};wd.nx=wdNext(wd)}
function ssAfter(r){const wd=SS.wd,i0=SS.res.length,sl0=SS.sl[i0];SS.res.push(r);
 try{wdMyRes(wd,sl0,r);
  if(i0<SS.reg){while(SS.sl[SS.res.length]&&SS.sl[SS.res.length].bye&&SS.res.length<SS.reg)SS.res.push({bye:1});
   const i=SS.res.length;wdAdvance(wd,(SS.sl[i-1]||sl0).w||99);
   if(i>=SS.reg){const rg=wdEndReg(wd),extra=[];
    if(rg.champ){car().cp+=20;extra.push('LEAGUE CHAMPS +20 CP')}
    if(wd.myBr>=0){car().cp+=10;extra.push('PLAYOFF BERTH +10 CP');carSave();const br=wd.br[wd.myBr];SS.msg='PLAYOFFS! '+br.n.replace('DIVISION','DIV')+' #'+br.sd[wdMe(wd)]+' SEED  '+rg.w+'-'+rg.l+(extra.length?'  '+extra.join(' / '):'');wdPoNext(wd)}
    else{carSave();SS.done=true;SS.msg='MISSED THE PLAYOFFS / '+rg.w+'-'+rg.l+(extra.length?'  '+extra.join(' / '):'')}}}
  else{const br=wd.br[wd.myBr];brSimRound(wd,br,false);brClose(br);
   if(r.me<=r.op){SS.done=true;SS.msg='KNOCKED OUT IN THE '+sl0.pn}
   else if(br.champ===wdMe(wd)){SS.done=true;SS.champ=true;SS.msg='CHAMPIONS!'}
   else{SS.msg='';wdPoNext(wd)}}
  if(SS.done)wdFinish(wd)}catch(e){SS.err=String(e&&e.message||e);if(!SS.done){SS.done=true;SS.msg='SEASON ENDED (ERROR)'}}
 try{ssCareer(r,i0)}catch(_){}ssSave()}
/* owner Dec 14: before a game you pick each team's uniform from its colours (team colour, white, second colour, black), e.g. a white Bishop's
   against a light-blue Maranatha. The choice is remembered per school (localStorage 'vs-vb-kit'). Online 1v1 and practice skip it. */
let KIT=[null,null],KS=null;
const KIT_N={c:'COLOR',w:'WHITE',a:'ALT',b:'BLACK'};
function kitOpts(c1,c2){const o=['c','w'];if(Math.abs(lum(c2)-lum(c1))>40&&lum(c2)<225)o.push('a');if(lum(c1)>45&&lum(c2)>45)o.push('b');return o}
function kitCols(c1,c2,k){const lt=x=>lum(x)>130;
 if(k==='w')return{j:'#f2f2f2',a:lum(c1)>200?c2:c1,p:lum(c1)>200?c2:c1};
 if(k==='a')return{j:c2,a:Math.abs(lum(c1)-lum(c2))>55?c1:(lt(c2)?'#111':'#fff'),p:lt(c2)?c1:'#e8e8e8'};
 if(k==='b')return{j:'#1b1d22',a:c1,p:'#2a2c33'};
 return{j:c1,a:Math.abs(lum(c1)-lum(c2))>55?c2:(lt(c1)?'#111':'#fff'),p:lt(c2)?c2:'#e8e8e8'}}
const kitKey=t=>String(t.s||t.n||'');
function kitOpen(o){const op=o.opp||(CFG.opps.length?pick(CFG.opps):{n:'RIVALS',c1:'#c8102e',c2:'#ffffff'}),T=[CFG.team,op],sv=loadJ('vs-vb-kit');
 const home=o.home===0?1:0,opts=T.map(t=>kitOpts(t.c1,t.c2)),sel=T.map((t,i)=>{const k=sv[kitKey(t)];return opts[i].includes(k)?k:'c'});
 const away=1-home;if(!sv[kitKey(T[away])]&&Math.abs(lum(kitCols(T[0].c1,T[0].c2,sel[0]).j)-lum(kitCols(T[1].c1,T[1].c2,sel[1]).j))<55)sel[away]='w';   /* default: the away team wears white when the colours clash */
 KS={o:Object.assign({},o,{opp:op}),T,opts,sel,home,back:o.ssn?'season':'home'};G=null;SCR='kit'}
function kitJersey(cx,y,c,num){const R=(x,yy,w,h,col)=>rect(cx+x,y+yy,w,h,col),O='#000';
 [[-27,5,54,6],[-27,8,12,16],[15,8,12,16],[-17,8,34,32],[-15,39,30,14],[-8,-11,16,14]].forEach(([x,yy,w,h])=>R(x-1,yy-1,w+2,h+2,O));
 R(-8,-11,16,14,c.h);R(-8,-11,16,3,sh(c.h,.35));R(3,-6,6,5,'#cfd5dc');
 R(-27,5,54,6,c.j);R(-27,8,12,16,c.j);R(15,8,12,16,c.j);R(-17,8,34,32,c.j);R(-27,17,12,3,c.a);R(15,17,12,3,c.a);R(-5,5,10,3,c.a);
 R(-17,8,34,2,sh(c.j,.25));txt(num,cx,y+19,c.a,2,'c');
 R(-15,39,30,14,c.p);R(-15,43,30,2,c.a);R(-1,47,2,6,O)}
function drawKit(){const K=KS;if(!K){SCR='home';return}bgHero();rect(0,0,W,H,'rgba(0,0,0,.62)');
 btn(4,4,36,14,'BACK',()=>{KS=null;SCR=K.back},{c:'#4a5a4c',tc:'#fff'});
 txt('CHOOSE UNIFORMS',W/2,8,'#ffd23f',2,'c');
 const cols=K.T.map((t,i)=>Object.assign({h:sh(t.c1,-.15)},kitCols(t.c1,t.c2,K.sel[i])));
 K.T.forEach((t,i)=>{const cx=i?W*3/4:W/4,nm=String(t.n||'').toUpperCase().slice(0,16);lgo(t.s||t.n,cx-tw(nm,1)/2-16,33,12);txt(nm,cx+7,36,'#fff',1,'c');txt(i===K.home?'HOME':'AWAY',cx,48,'#9fb3c8',1,'c');
  kitJersey(cx,74,cols[i],i?'7':'1');
  const n=K.opts[i].length,bw=44,gap=4,x0=Math.round(cx-(n*bw+(n-1)*gap)/2);
  K.opts[i].forEach((k,j)=>{const on=K.sel[i]===k,cc=kitCols(t.c1,t.c2,k);btn(x0+j*(bw+gap),150,bw,16,KIT_N[k],()=>{K.sel[i]=k},{c:on?'#f2c230':'#3a4658',tc:on?'#1a1205':'#fff'});rect(x0+j*(bw+gap)+2,168,bw-4,3,cc.j)})});
 const d=Math.abs(lum(cols[0].j)-lum(cols[1].j)),hx=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),cd=hx(cols[0].j).reduce((s,v,i)=>s+Math.abs(v-hx(cols[1].j)[i]),0);
 if(d<40&&cd<160)txt('TOO SIMILAR: PICK DIFFERENT COLORS',W/2,184,'#ff6b6b',1,'c');
 btn(W/2-50,200,100,24,'PLAY',()=>{const sv=loadJ('vs-vb-kit');K.T.forEach((t,i)=>{sv[kitKey(t)]=K.sel[i]});saveJ('vs-vb-kit',sv);KIT=K.sel.slice();KS=null;SCR='game';resetGame(Object.assign(K.o,{kitOK:1}))},{c:'#7dd87d'})}
function teamCols(){const me=CFG.team,op=G.opp;let c1=me.c1,c2=me.c2,d1=op.c1,d2=op.c2;if(Math.abs(lum(c1)-lum(d1))<55){d1=lum(d2)>140&&Math.abs(lum(c1)-lum(d2))>55?d2:'#f4f4f4';if(Math.abs(lum(c1)-lum(d1))<55)d1='#1a1a1a'}
 TEAMS[0]={e:me.c1,j:c1,p:lum(c2)>130?c2:'#e8e8e8',h:sh(c1,-.15),a:c2,n:me.n,lg:me.s||me.n};TEAMS[1]={e:op.c1,j:d1,p:lum(d2)>130?d2:'#e8e8e8',h:sh(d1,-.15),a:d2,n:op.n,lg:op.s||op.n};
 if(KIT[0]||KIT[1])[me,op].forEach((t,i)=>{if(KIT[i])Object.assign(TEAMS[i],kitCols(t.c1,t.c2,KIT[i]),{h:sh(t.c1,-.15)})})}   /* the uniforms picked before the game */
const SKIN=['#f1c27d','#c68642','#8d5524','#e0ac69','#6f4a2b'];
function setQ(p,e){p.ekey=e&&e.key;p.real=!!(e&&e.key&&!String(e.key).startsWith('f:')&&!e.walk);const ks=AT[grp(e.slot||(p.role==='qb'?'QB':'WR'))],q={};ks.forEach(k=>{q[k]=clamp(((e.at&&e.at[k]!=null?e.at[k]:e.o)-AMIN)/(AMAX-AMIN),0,1)});const on=clamp(((e.o||60)-AMIN)/(AMAX-AMIN),0,1);if(q.spd!=null&&q.cat!=null){q.jk=clamp(.6*q.spd+.4*on,0,1);q.jb=clamp(.6*q.cat+.2*q.str+.2*on,0,1);q.tr=clamp(.65*q.str+.35*on,0,1);q.sa=clamp(.6*q.str+.2*q.spd+.2*on,0,1);q.cb=clamp(.5*q.spd+.25*q.sta+.25*on,0,1);q.dl=clamp(.55*q.spd+.45*on,0,1);q.jc=clamp(.5*q.spd+.3*q.sta+.2*on,0,1);q.pt=clamp(.5*q.cat+.3*q.sta+.2*on,0,1)}p.q=q;p.slot=e.slot||'';p.ab=p.side===0&&p.real?abOf(e):null}
function mkP(role,side,x,y,o,name){return{role,side,x,y,x0:x,y0:y,vx:0,vy:0,o,a:A(o),name:name||'',ph:Math.random()*6,f:side?-1:1,fr:0,rt:[],ri:0,imm:0,slow:0,tk:0,man:null,zone:null,skin:pick(SKIN),spd:60}}

function resetGame(o){o=o||{};if(!o.prac&&!o.nokick&&!o.kitOK&&!o.vs){kitOpen(o);return}if(o.prac||o.nokick||o.vs)KIT=[null,null];if(!o.ssn){try{if(SET.lvl===0||SET.lvl===1||SET.lvl===2)CFG.lvl=SET.lvl}catch(_){}}
 const op=o.opp||(CFG.opps.length?pick(CFG.opps):{n:'RIVALS',c1:'#c8102e',c2:'#ffffff'});
 G={q:1,clock:CFG.ql,to:[3,3],aud:3,gap:0,score:[0,0],los:EZ+25*YD,fd:0,down:1,phase:'select',opp:op,oppO:Math.min(99,LVL[CFG.lvl].o+(o.bump||0)+(op.ov?clamp((op.ov-66)*.45,-6,8):0)),ssn:!!o.ssn,home:o.home===0?0:1,playoff:!!o.po,prac:!!o.prac,ot:0,over:false,msg:null,rt:0,next:null,st:{py:0,ry:0,td:0,pl:0,cmp:0,att:0,it:0,sk:0},hint:true,hintN:0,sel:-1,zn:{},zb:null};
 teamCols();setFD();
 /* owner Nov 25: the game opens with you returning the opening kickoff */
 if(!G.prac&&!o.nokick)startReturn({k:'kick',yl:Math.round(rnd(0,9))});else toSelect();
 giStart();if(o.after)o.after()}
function setFD(){G.fd=Math.min(GOAL,G.los+10*YD);G.down=1}
function toSelect(){const fourth=G.down===4&&!G.nofourth&&!G.prac;G.nofourth=false;camT=G.los-170;P=null;fx=[];if(fourth){G.phase='fourth';return}choosePlay(G.prac&&PBT?PBT:pbAuto(G.curPlay))}

