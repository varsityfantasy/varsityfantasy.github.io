/* Second opinion on every team: a margin-of-victory rating fitted to all finals at once (margins capped at 21, shrunk toward average, home field built in),
   turned into a win chance with a logistic curve. The win chance used for odds is the average of this and the Elo ratings above.
   Tested on this season's finals, predicting each game from the games before it, the blend beats Elo alone (about 70% of winners picked, up from 68%, and better calibrated). */
let _rg=null,_rgN=-1;
function ridgeRatings(){
  const gs=(GAMES&&GAMES.games)||[];if(_rg&&_rgN===gs.length)return _rg;
  const fin=gs.filter(gDone);_rgN=gs.length;
  if(fin.length<20){_rg={r:{},H:0,s:12};return _rg}
  const T=[...new Set(fin.flatMap(g=>[g.h,g.a]))],ix={};T.forEach((t,i)=>{ix[t]=i});
  const n=T.length,r=new Float64Array(n),LAM=12,CAP=21;let H=3;
  const rows=fin.map(g=>({h:ix[g.h],a:ix[g.a],m:Math.max(-CAP,Math.min(CAP,g.hs-g.as))}));
  for(let it=0;it<300;it++){
    const num=new Float64Array(n),den=new Float64Array(n).fill(LAM);
    for(const x of rows){num[x.h]+=(x.m-H)+r[x.a];den[x.h]+=1;num[x.a]+=-(x.m-H)+r[x.h];den[x.a]+=1}
    for(let i=0;i<n;i++)r[i]=num[i]/den[i];
    let e=0;for(const x of rows)e+=x.m-(r[x.h]-r[x.a]);H=e/rows.length;
  }
  let s=12,bl=1e9;
  for(let sc=3;sc<=30;sc+=.5){let l=0,c=0;for(const x of rows){if(!x.m)continue;const p=1/(1+Math.exp(-(r[x.h]-r[x.a]+H)/sc));l-=Math.log(x.m>0?p:1-p);c++}l/=c;if(l<bl){bl=l;s=sc}}
  const out={};T.forEach((t,i)=>{out[t]=r[i]});_rg={r:out,H,s};return _rg;
}
/* v366 (owner): set win chances for specific games, home team's chance, keyed 'date|home|away'. Odds follow from it (7% cut). */
const ODDS_PIN={'2026-11-13|Carlsbad|Santa Fe Christian':.80,'2026-11-21|Carlsbad|Cathedral Catholic':.50,'2026-11-20|Torrey Pines|Granite Hills':.45};   /* home team's win chance. v537 (owner): Open Division game is 50-50, Granite Hills slightly favored (55%) at Torrey Pines */
function oddsFor(g){
  const pin=ODDS_PIN[g.d+'|'+g.h+'|'+g.a];
  if(pin!=null){const dec=p=>Math.round(Math.min(12,Math.max(1.05,.93/p))*100)/100;return {ph:pin,h:dec(pin),a:dec(1-pin)}}
  const r=ratings(),rh=r[g.h]===undefined?1500:r[g.h],ra=r[g.a]===undefined?1500:r[g.a];
  const pe=1/(1+Math.pow(10,(ra-rh)/400));
  const R=ridgeRatings(),pr=1/(1+Math.exp(-((R.r[g.h]||0)-(R.r[g.a]||0))/R.s));
  const ph=Math.min(.94,Math.max(.06,(pe+pr)/2));
  const dec=p=>Math.round(Math.min(12,Math.max(1.05,.93/p))*100)/100;
  return {ph,h:dec(ph),a:dec(1-ph)};
}
const betsOf=u=>((S.picks[u]||{}).bets)||{};
const gameMap=()=>{const m={};((GAMES&&GAMES.games)||[]).forEach(g=>{m[gid(g)]=g});return m};
function betResult(b,g){if(!g||!gDone(g))return'open';if(g.hs===g.as)return'push';return((b.s==='h')===(g.hs>g.as))?'won':'lost'}
function bank(u){
  const gm=gameMap();let t=TOK0+adBonus(u)+rwBonus(u)+lbtBonus(u)+dlyBonus(u)+bndBonus(u)+FG_DAY_PAY*(+fgRec(u).days||0)+invBonus(u)+arcBonus(u)+(+rcRec(u).wn||0)+(+hbRec(u).wn||0)+shBonus(u)+wrBonus(u)+refBonus(u)+dtBonus(u)+lgBank(u);
  Object.entries(betsOf(u)).forEach(([id,b])=>{const st=+b.stake||0,res=betResult(b,gm[id]);t-=st;if(res==='won')t+=st+(st*b.odds-st)*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100);else if(res==='push'||(res==='lost'&&b.bx==='i'))t+=st});
  Object.entries(atsOf(u)).forEach(([id,b])=>{const st=+b.stake||0,res=atsResult(b,gm[id]);t-=st;if(res==='won')t+=st*b.odds;else if(res==='push')t+=st});
  Object.values(parlOf(u)).forEach(b=>{const st=+b.stake||0,res=parlResult(b,gm);t-=st;if(res==='won')t+=st+parlWin(b,gm);else if(res==='push')t+=st});
  Object.values(propsOf(u)).forEach(b=>{const st=+b.stake||0,res=propResult(b,gm);t-=st;if(res==='won')t+=st+(st*b.odds-st)*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100);else if(res==='push'||(res==='lost'&&b.bx==='i'))t+=st});
  return Math.round(t);
}
const tk=n=>Math.round(n).toLocaleString()+' tokens';
/* free picks (made in the phone app, b.fr): no stake, a right one scores PICK_PTS points, more with a card or +25% boost. They never move tokens. */
const PICK_PTS=10,frPts=b=>Math.round(PICK_PTS*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100));
const frRes=(b,res)=>res==='won'?'+'+frPts(b)+' pts':res==='push'?'Push':'0 pts';
const frOnly=m=>NOBET?Object.fromEntries(Object.entries(m).filter(([,b])=>b&&b.fr)):m;   /* the app lists only its own free picks */
/* Starter rewards: +10 tokens the first time you do each of these. Worked out from what you have already done
   (so they can't be farmed) and claimed automatically (picks/<uid>.rw = {key: when}). */
const RW_PAY=10;   /* v358 (owner): 10 per starter reward (was 5), also counted again for rewards already done */
const rwList=()=>[
  ['profile','Make your profile',()=>!!myProfile()],
  ['league','Create or join a league',()=>myGroups().length>0],
  ['lineup','Set a lineup',()=>Object.keys(((S.lineups[ME.uid]||{}).g)||{}).length>0||myGroups().some(g=>g.draft&&g.draft.picks&&Object.values(g.draft.picks).some(x=>x&&x.uid===ME.uid))],
  ['invite','Invite a friend who joins your league',()=>myGroups().some(g=>g.ownerId===ME.uid&&Object.keys(g.members).length>1)],
  ['chat','Send a league chat message',()=>myGroups().some(g=>Object.values(g.chat||{}).some(m=>m&&m.u===ME.uid&&m.k!=='tx'))],
  ['pick','Make a Pick ’em pick',()=>Object.keys(betsOf(ME.uid)).length>0],
  ['pkl','Join a Pick ’em league',()=>myPKL().length>0],
  ['prop','Make a player over/under pick',()=>Object.keys(propsOf(ME.uid)).length>0],
  ['draw','Deal a 5 Card Draw hand',()=>Object.keys(fcDoc(ME.uid)).length>0],
  ['sim','Simulate a 10-0 season',()=>!!(S.picks[ME.uid]||{}).sim],
  ['rc','Play Ring Chaser',()=>!!(S.picks[ME.uid]||{}).rc],
  ['fg','Play '+(FG_SPORT==='bb'?'Hoops':'Field Goal'),()=>!!(S.picks[ME.uid]||{}).fg],
  ['ad','Watch a sponsor spot',()=>adBonus(ME.uid)>0]];
const rwOf=u=>((S.picks[u]||{}).rw)||{};
/* v356 (owner): the token leaderboard ranks by every token you have ever earned (start, rewards, sponsors, daily
   challenge, minigame pay, duplicate refunds, gifts received, and winnings on picks and props). Spending tokens or
   losing a wager never lowers it. The current balance (bank) shows next to it and does not affect rank. */
function earned(u){
  const gm=gameMap(),v=invOf(u);let t=TOK0+adBonus(u)+rwBonus(u)+lbtBonus(u)+dlyBonus(u)+bndBonus(u)+FG_DAY_PAY*(+fgRec(u).days||0)+(+v.dup||0)+(+v.tpb||0)+arcBonus(u)+(+rcRec(u).wn||0)+(+hbRec(u).wn||0)+shBonus(u)+wrBonus(u)+refBonus(u)+dtBonus(u)+lgEarn(u);
  for(const x of giftsIn(u))t+=+x.a||0;
  const win=b=>{const st=+b.stake||0;return (st*b.odds-st)*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100)};
  Object.entries(betsOf(u)).forEach(([id,b])=>{if(betResult(b,gm[id])==='won')t+=win(b)});
  Object.entries(atsOf(u)).forEach(([id,b])=>{const st=+b.stake||0;if(atsResult(b,gm[id])==='won')t+=st*b.odds-st});
  Object.values(propsOf(u)).forEach(b=>{if(propResult(b,gm)==='won')t+=win(b)});
  Object.values(parlOf(u)).forEach(b=>{if(parlResult(b,gm)==='won')t+=parlWin(b,gm)});
  return Math.round(t);
}
function tokRows(){const ids=new Set(Object.keys(S.picks).filter(u=>S.profiles[u]));if(ME.uid&&ME.mode!=='guest')ids.add(ME.uid);
  return [...ids].filter(u=>!/^\s*ari\s+borkar\s*$/i.test((S.profiles[u]||{}).name||'')).map(u=>({u,t:earned(u),b:bank(u)})).sort((a,b)=>b.t-a.t||b.b-a.b)}
/* v1014 (owner: make the token leaderboard nicer): Play tab board. Top 3 on a podium, then the next ranks, your own row always shown. */
function tokBoardHub(){const R=tokRows().filter(x=>x.t>0||x.u===ME.uid);if(!R.length)return '';
  const N=Math.min(R.length,8+10*(+UI.mgN||0)),meI=R.findIndex(x=>x.u===ME.uid),sn=u=>{const p=String(nm(u)||'Player').trim().split(/\s+/);return esc(p[0]+(p[1]?' '+p[1][0]+'.':''))};
  const pod=[1,0,2].filter(i=>R[i]).map(i=>{const x=R[i];return `<li class="tkp tkp${i+1}${x.u===ME.uid?' me':''}">${av(nm(x.u),x.u,i?44:56)}<b class="tkp-n">${sn(x.u)}</b><span class="tkp-t">${x.t.toLocaleString()}</span><span class="tkp-b">${i+1}</span></li>`}).join('');
  const row=(x,i)=>`<li class="tkr${x.u===ME.uid?' me':''}"><span class="tkr-r">${i+1}</span>${av(nm(x.u),x.u,30)}<b>${sn(x.u)}${x.u===ME.uid?' <em>you</em>':''}</b><span class="tkr-t">${x.t.toLocaleString()}</span></li>`;
  const rest=R.slice(3,N).map((x,k)=>row(x,k+3)).join('')+(meI>=N?`<li class="tkr-gap" aria-hidden="true"></li>${row(R[meI],meI)}`:'');
  const more=R.length>N?`<button type="button" class="tkb-more" data-act="mgMore">Show more</button>`:R.length>8?`<button type="button" class="tkb-more" data-act="mgMore" data-reset="1">Show less</button>`:'';
  return `<section class="tkb" aria-labelledby="tkb-h"><div class="tkb-hd"><h3 id="tkb-h">Token leaderboard</h3><small>Total tokens earned</small></div><ol class="tkb-pod">${pod}</ol>${rest?`<ol class="tkb-rows">${rest}</ol>`:''}${more}</section>`}
const rwBonus=u=>RW_PAY*rwList().filter(([k])=>rwOf(u)[k]).length;
let rwPend='';
function rwClaim(){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks||!S.loaded.groups)return;
  const have=rwOf(ME.uid),add={};let names=[];
  for(const [k,l,f] of rwList()){if(have[k])continue;let ok=false;try{ok=f()}catch(_){}if(ok){add[k]=NOW();names.push(l)}}
  const sig=Object.keys(add).sort().join(',');if(!sig||sig===rwPend)return;rwPend=sig;
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{rw:Object.assign({},have,add)});
  upsert('picks/'+ME.uid,{rw:add}).then(()=>{say(`+${RW_PAY*names.length} tokens · ${names.length===1?names[0]:names.length+' starter rewards'}`);render(true)},()=>{rwPend=''});
}
function standingsHTML(gs,school){
  const t={};
  gs.filter(gDone).forEach(g=>{[[g.h,g.hs,g.as,true],[g.a,g.as,g.hs,false]].forEach(([n,f,a,hm])=>{if(!SD_SCHOOLS.includes(n))return;const x=t[n]=t[n]||{n,w:0,l:0,t:0,pf:0,pa:0};x.pf+=f;x.pa+=a;const fr=fRes(g,hm);if(fr?fr>0:f>a)x.w++;else if(fr?fr<0:f<a)x.l++;else x.t++})});
  /* section (playoff division) and seed for every team in a known bracket */
  const dv={};PO_DEFS.forEach(d=>d.rounds.forEach(r=>r.games.forEach(([p,q])=>[p,q].forEach(z=>{if(z.n&&!z.from)dv[z.n]={div:d.div,seed:z.s}}))));
  const OTHER='Division not set yet',divs=PO_DEFS.map(d=>d.div).concat([OTHER]);
  const sec=UI.gsec||'ALL';
  let rows=Object.values(t).map(x=>Object.assign(x,{div:(dv[x.n]||{}).div||OTHER,seed:(dv[x.n]||{}).seed}));
  if(school!=='ALL')rows=rows.filter(x=>x.n===school);
  const cmp=(a,b)=>(b.w/(b.w+b.l+b.t||1))-(a.w/(a.w+a.l+a.t||1))||(b.pf-b.pa)-(a.pf-a.pa)||a.n.localeCompare(b.n);
  const chips=`<div class="chips gm-divs gpl" role="group" aria-label="Section">${['ALL',...divs].map(d=>`<button class="chip" data-act="gsec" data-v="${esc(d)}" aria-pressed="${sec===d}">${d==='ALL'?'All sections':esc(d)}</button>`).join('')}</div>`;
  const tbl=(name,list)=>list.length?`<section class="card"><div class="qh"><h3>${esc(name)}</h3><span class="muted">${list.length} ${list.length===1?'team':'teams'}${list.every(x=>x.seed)?' · # is the playoff seed':''}</span></div><div class="scroll"><table><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th></tr></thead><tbody>${(list.every(x=>x.seed)?list.sort((a,b)=>a.seed-b.seed):list.sort(cmp)).map((x,i)=>`<tr class="${CH(x.n).trim()}"><td class="rk">${x.seed||i+1}</td><td><span class="sch">${slogo(x.n,22)}<b>${tlk(x.n)}</b></span></td><td>${x.w}-${x.l}${x.t?'-'+x.t:''}</td><td>${x.pf}</td><td>${x.pa}</td></tr>`).join('')}</tbody></table></div></section>`:'';
  const body=(sec==='ALL'?divs:[sec]).map(d=>tbl(d,rows.filter(x=>x.div===d))).join('');
  return chips+(body||'<p class="empty">No results yet.</p>');
}

/* ---------- playoff brackets: seeded pairings, with winners moving ahead as final scores come in ---------- */
const PO_DATES={r1:'2026-11-06',r2:'2026-11-13',r3:'2026-11-20',r4:'2026-11-27'};
const PO_DEFS=(()=>{
  const T=(n,s)=>({n,s}),W=(r,g)=>({from:[r,g]}),B=(n,s)=>({n,s,bye:1});
  /* 12-team: seeds 1-4 have byes. Round 1 is 8v9, 5v12, 7v10, 6v11. */
  const twelve=(dv,r1,by)=>({div:dv,rounds:[
    {name:'Round 1',d:PO_DATES.r1,games:r1},
    {name:'Quarterfinals',d:PO_DATES.r2,games:[[B(by[0],1),W(0,0)],[B(by[3],4),W(0,1)],[B(by[1],2),W(0,2)],[B(by[2],3),W(0,3)]]},
    {name:'Semifinals',d:PO_DATES.r3,games:[[W(1,0),W(1,1)],[W(1,2),W(1,3)]]},
    {name:'Championship',d:PO_DATES.r4,games:[[W(2,0),W(2,1)]]}]});
  const r1=(a,b,c,d)=>[a,b,c,d];
  return [
    {div:'Open Division',rounds:[{name:'Semifinals',d:PO_DATES.r2,games:[[T('Carlsbad',1),T('Santa Fe Christian',4)],[T('Cathedral Catholic',2),T('Mission Hills',3)]]},
      {name:'Championship',d:PO_DATES.r3,games:[[W(0,0),W(0,1)]]}]},
    {div:'Division I',rounds:[{name:'Quarterfinals',d:PO_DATES.r2,games:[[T('Helix',1),T('Torrey Pines',8)],[T('Granite Hills',4),T('San Marcos',5)],[T('La Costa Canyon',2),T('Rancho Bernardo',7)],[T('Oceanside',3),T('Lincoln',6)]]},
      {name:'Semifinals',d:PO_DATES.r3,games:[[W(0,0),W(0,1)],[W(0,2),W(0,3)]]},
      {name:'Championship',d:PO_DATES.r4,games:[[W(1,0),W(1,1)]]}]},
    twelve('Division II',[[T('Holtville',8),T('Ramona',9)],[T('Mater Dei Catholic',5),T('Mount Miguel',12)],[T('Imperial',7),T('Patrick Henry',10)],[T('El Camino',6),T('Grossmont',11)]],['Poway','Del Norte','St. Augustine','Point Loma']),
    twelve('Division III',[[T('Christian High',8),T('Valhalla',9)],[T('La Jolla',5),T('Central Union',12)],[T('Madison',7),T('Mira Mesa',10)],[T('Eastlake',6),T('Scripps Ranch',11)]],['Steele Canyon','San Diego','San Pasqual','University City']),
    twelve('Division IV',[[T('El Capitan',8),T('Santana',9)],[T('Mission Bay',5),T('Army and Navy Academy',12)],[T('West Hills',7),T('Rancho Buena Vista',10)],[T('Westview',6),T('Brawley',11)]],['Valley Center','Maranatha Christian','Otay Ranch',"Bishop's"]),
    {div:'Division V',rounds:[{name:'Round 1',d:PO_DATES.r1,games:[[T('Morse',1),T('Monte Vista',16)],[T('Coronado',8),T('Southwest San Diego',9)],[T('La Jolla Country Day',4),T('Classical Academy',13)],[T('Bonita Vista',5),T('Olympian',12)],[T('Mount Carmel',6),T('Hilltop',11)],[T('Fallbrook',3),T('Mar Vista',14)],[T('Chula Vista',7),T('Coastal Academy',10)],[T('Hoover',2),T('Canyon Hills',15)]]},
      {name:'Round 2',d:PO_DATES.r2,games:[[W(0,0),W(0,1)],[W(0,2),W(0,3)],[W(0,4),W(0,5)],[W(0,6),W(0,7)]]},
      {name:'Semifinals',d:PO_DATES.r3,games:[[W(1,0),W(1,1)],[W(1,2),W(1,3)]]},
      {name:'Championship',d:PO_DATES.r4,games:[[W(2,0),W(2,1)]]}]},
    {div:'Division V-AA',rounds:[{name:'Quarterfinals',d:PO_DATES.r1,games:[[T('Escondido Charter',1),T('Foothills Christian',8)],[T('Mountain Empire',4),T('Clairemont',5)],[T('Palo Verde Valley',2),T('Calipatria',7)],[T('Vincent Memorial',3),T("O'Farrell",6)]]},
      {name:'Semifinals',d:PO_DATES.r2,games:[[W(0,0),W(0,1)],[W(0,2),W(0,3)]]},
      {name:'Championship',d:PO_DATES.r3,games:[[W(1,0),W(1,1)]]}]}
  ];
})();
function buildBrackets(){
  const gs=((GAMES&&GAMES.games)||[]).filter(g=>gDone(g)&&g.d>=PO_DATES.r1);
  const res=(x,y)=>gs.find(g=>(g.h===x&&g.a===y)||(g.h===y&&g.a===x));
  return PO_DEFS.map(df=>{
    const out=[];
    df.rounds.forEach((r,ri)=>{out.push({name:r.name,games:r.games.map(([p,q])=>{
      const side=z=>z.from?(()=>{const g=out[z.from[0]].games[z.from[1]];return g.win?{n:g.win,s:g.winS}:{n:null,s:null,tbd:1}})():z;
      const A=side(p),B=side(q);let hs=null,as=null,win=null,winS=null;
      if(A.n&&B.n){const g=res(A.n,B.n);if(g){const ah=g.h===A.n,sA=ah?g.hs:g.as,sB=ah?g.as:g.hs;as=sA;hs=sB;if(sA!==sB){win=(sA>sB)?A.n:B.n;winS=(sA>sB)?A.s:B.s}}}   /* a = A, h = B: each side shows its own score (v271 fix: they were swapped on the card) */
      return {w:0,d:r.d,k:'P',a:A.n,h:B.n,sa:A.s,sh:B.s,hs,as,win,winS,r:A.bye&&!A.n?'':''}
    })})});
    /* byes: seed placeholders have no real name; show them as the seed */
    return {div:df.div,rounds:out.map((r,ri)=>({name:r.name,games:r.games.map((g,gi)=>{const [p,q]=df.rounds[ri].games[gi];const nm=z=>z&&z.bye?z.n:null;return Object.assign({},g,{a:g.a||nm(p),h:g.h||nm(q)})})}))};
  });
}
/* owner-approved mockup D: the whole bracket on one sideways board with connector lines. Same scrolling as before
   (.br snaps one round per swipe, opens on the current round via .br-col.cur), no round tabs. The final is the only gold
   (edge + Champion label); your own school's rows get a blue edge. Long names wrap to two lines instead of being cut. */
function brBoard(b){const cur=brCur(b),d0=((b.rounds[cur]||{}).games||[{}])[0].d,soon=d0&&(new Date(d0+'T12:00:00Z')-new Date(TODAY()+'T12:00:00Z'))<=7*864e5&&d0>=TODAY();
  const mine=(myProfile()||{}).school,L=b.rounds.length,n=ri=>(b.rounds[ri]||{games:[]}).games.length;
  const row=(t,s,seed,done,win)=>`<div class="brx-r${done?(win?' w':' l'):''}${t&&t===mine?' me':''}"><small>${seed||''}</small>${t?slogo(t,20):'<i class="brx-nl"></i>'}<b>${t?tlk(t):'TBD'}</b><span>${done&&s!=null?s:''}</span></div>`;
  const card=(g,fin)=>{const done=g.hs!=null&&g.as!=null&&!!g.win;
    return `<div class="brx-g${fin?' fin':''}">${fin?'<p class="brx-champ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/></svg>Champion</p>':''}${row(g.a,g.as,g.sa,done,done&&g.win===g.a)}${row(g.h,g.hs,g.sh,done,done&&g.win===g.h)}${fin&&done?`<p class="brx-cap">${esc(g.win)}, ${Math.max(g.as,g.hs)}-${Math.min(g.as,g.hs)}</p>`:''}</div>`};
  const when=r=>{const g=r.games.find(x=>x.d);return g&&!r.games.some(x=>x.hs!=null)?`<small>${esc(fmtDate(g.d))}</small>`:''};
  return `<div class="br brx" style="--cols:${L}">${b.rounds.map((r,ri)=>{const k=ri<L-1?(n(ri+1)*2===n(ri)?' half':' feed'):'',fin=ri===L-1&&n(ri)===1;
    return `<div class="br-col${ri===cur?' cur'+(soon?' now':''):''}${k}${ri?' fed':''}"><h4>${esc(r.name)}${ri===cur&&soon?'':when(r)}</h4><div class="brx-gs" style="--n:${n(0)}">${r.games.map(g=>`<div class="brx-slot">${card(g,fin)}</div>`).join('')}</div></div>`}).join('')}</div>`;
}
function playoffsHTML(){
  const bracketHTML=brBoard;   /* shadows the plain js/06 bracket here only; the name stays so make_basketball.py's text swap still matches */
  const tog=BK_ON?`<div class="chips bk-tog gpl" role="group" aria-label="Playoffs"><button class="chip" data-act="gpo" data-v="br" aria-pressed="${UI.gpo!=='ch'}">Bracket</button><button class="chip bk-chip" data-act="gpo" data-v="ch" aria-pressed="${UI.gpo==='ch'}">Bracket Challenge</button></div>`:'';
  if(BK_ON&&UI.gpo==='ch')return tog+bkHTML();
  const brs=buildBrackets(),d=brs.find(b=>b.div===UI.gdiv)||brs[0];
  return tog+`<div class="chips gm-divs gpl" role="group" aria-label="Division">${brs.map(b=>`<button class="chip" data-act="gdiv" data-v="${esc(b.div)}" aria-pressed="${b===d}">${esc(b.div)}</button>`).join('')}</div>
    <section class="card"><div class="qh"><h3>${esc(d.div)}</h3><span class="muted">Playoffs</span></div>${bracketHTML(d)}</section>`;
}
/* ---------- Playoff Bracket Challenge (v310) ----------
   Free: pick the winner of every playoff game in every division (Scores tab → Playoff bracket → Bracket Challenge). Later rounds use your own
   earlier picks, like a classic bracket. Points per correct pick: Round 1 = 1, Round 2 / Quarterfinals = 2, Semifinals = 4, Championship = 8
   (a pick counts if that team really wins that slot, even if it got there differently than you thought). A round locks at the start of its day.
   Saved in picks/<uid>.bk = {'Division|round|game': teamName}. When every championship is final: 1st a Champion pack (v323), 2nd-3rd a Rookie pack,
   the rest of the top 50% +100 tokens (inv.fr.bk, lbt.bk). Football only (the basketball bracket is only a projection). */
const BK_ON=true;
const bkWt=n=>/champ/i.test(n)?8:/semi/i.test(n)?4:/quarter|round 2/i.test(n)?2:1;
const bkOf=u=>((S.picks[u]||{}).bk)||{};
const bkId=(div,ri,gi)=>div+'|'+ri+'|'+gi;
const bkLocked=r=>NOWPT()>=r.d+'T00:00';
function bkTrees(u,stage){const P=Object.assign({},u?bkOf(u):{},stage||{}),brs=buildBrackets();
  return PO_DEFS.map((df,di)=>{const br=brs[di],rounds=[];
    df.rounds.forEach((r,ri)=>{const games=r.games.map(([p,q],gi)=>{
      const rg=br.rounds[ri].games[gi],id=bkId(df.div,ri,gi);
      const side=z=>{if(z.from){const pg=rounds[z.from[0]].games[z.from[1]];if(pg.win)return{n:pg.win,s:pg.winS};const pk=pg.pick;return pk?{n:pk,s:pk===pg.a?pg.sa:pg.sh,guess:1}:{n:null,s:null}}return{n:z.n,s:z.s}};
      const A=side(p),B=side(q);let pick=P[id]||null;if(pick&&pick!==A.n&&pick!==B.n)pick=null;
      return{id,a:A.n,h:B.n,sa:A.s,sh:B.s,ga:!!A.guess,gh:!!B.guess,win:rg.win||null,as:rg.as,hs:rg.hs,pick,locked:bkLocked(r),wt:bkWt(r.name)}});
      rounds.push({name:r.name,d:r.d,games})});
    return{div:df.div,rounds}})}
let _bkA=null;
function bkActual(){if(_bkA&&Date.now()-_bkA.at<1500)return _bkA.v;const m={};let done=true;
  bkTrees(null).forEach(d=>{d.rounds.forEach(r=>r.games.forEach(g=>{if(g.win)m[g.id]={win:g.win,wt:g.wt}}));const f=d.rounds[d.rounds.length-1].games[0];if(!f.win)done=false});
  _bkA={at:Date.now(),v:{m,done}};return _bkA.v}
function bkScore(u){const A=bkActual().m,P=bkOf(u);let p=0,c=0,n=0,f=0;for(const id in P){n++;const a=A[id];if(a){f++;if(a.win===P[id]){p+=a.wt;c++}}}return{p,c,n,f}}
function bkRank(){return Object.keys(S.picks).filter(u=>Object.keys(bkOf(u)).length&&S.profiles[u]).map(u=>({u,s:bkScore(u)})).sort((a,b)=>b.s.p-a.s.p||b.s.c-a.s.c||b.s.n-a.s.n||(a.u<b.u?-1:1))}
function bkPrizes(u){if(!u||!BK_ON)return[];try{if(!bkActual().done)return[];if(((invOf(u).fr||{}).bk))return[];const r=bkRank(),i=r.findIndex(x=>x.u===u);return i>=0&&i<3?[{place:i+1,type:i===0?'champs':'rookie'}]:[]}catch(_){return[]}}
function bkTokDue(u){try{if(!BK_ON||!bkActual().done)return false;const r=bkRank(),i=r.findIndex(x=>x.u===u);return i>=0&&lbHalf(i,r.length)}catch(_){return false}}
function bkFav(){const st=Object.assign({},UI.bkS);for(let k=0;k<6;k++){let add=0;bkTrees(ME.uid,st).forEach(d=>d.rounds.forEach(r=>r.games.forEach(g=>{if(g.locked||g.win||st[g.id]||g.pick||!g.a||!g.h)return;const sa=+g.sa||99,sh=+g.sh||99;st[g.id]=sa<=sh?g.a:g.h;add++})));if(!add)break}UI.bkS=st}
function bkHTML(){
  if(!BK_ON)return `<section class="card"><b>Bracket Challenge</b><p class="muted">It opens when the real playoff bracket is set.</p></section>`;
  const can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly',stage=UI.bkS||{},T=bkTrees(ME.uid,stage);
  const d=T.find(x=>x.div===UI.bkdiv)||T[0],sc=can?bkScore(ME.uid):{p:0,c:0,n:0,f:0},rows=bkRank(),mi=can?rows.findIndex(x=>x.u===ME.uid):-1;
  const saved=can?bkOf(ME.uid):{},dirty=Object.entries(stage).filter(([id,n])=>saved[id]!==n).length;
  const open=x=>{let k=0;x.rounds.forEach(r=>r.games.forEach(g=>{if(!g.locked&&!g.win&&!g.pick)k++}));return k};
  const nextR=[].concat(...T.map(x=>x.rounds)).filter(r=>!bkLocked(r)).map(r=>r.d).sort()[0];
  const sum=`<section class="card bk-hd"><div class="qh"><h3>Bracket Challenge</h3><span class="muted">${bkActual().done?'Final':'Live'}</span></div>
    <p class="muted">Pick every playoff winner. Later rounds are worth more. A round locks when it starts.</p>
    <div class="cup-sc2"><div><small>Your points</small><b>${sc.p}</b></div><div><small>Correct</small><b>${sc.c}/${sc.f}</b></div><div><small>Rank</small><b>${mi>=0?(mi+1)+' of '+rows.length:'–'}</b></div></div>
    ${nextR?`<p class="muted">Next round locks ${esc(fmtDate(nextR,1))}.</p>`:''}
    <p class="muted">When all championships are final: <b>1st</b> ${esc(PACKS.champs.n)}, <b>2nd–3rd</b> ${esc(PACKS.rookie.n)}, <b>top 50%</b> +${LB_TOK} tokens. Free to play.${can&&bkPrizes(ME.uid).length?` <a href="#shop"><b>Your prize is waiting →</b></a>`:''}</p></section>`;
  const chips=`<div class="chips gm-divs" role="group" aria-label="Division">${T.map(x=>`<button class="chip" data-act="bkDiv" data-v="${esc(x.div)}" aria-pressed="${x===d}">${esc(x.div)}${open(x)?` <small class="bk-n">${open(x)}</small>`:''}</button>`).join('')}</div>`;
  const card=g=>{const lock=g.locked||!!g.win,cur=g.pick;
    const btn=(n,s,guess)=>{if(!n)return `<div class="bk-t tbd"><b>To be decided</b></div>`;const on=cur===n,res=g.win?(on?(g.win===n?'ok':'no'):(g.win===n?'was':'')):'',sc2=g.win&&g.as!=null?(n===g.a?g.as:g.hs):null;
      return `<button class="bk-t${CH(n)} ${on?'on':''} ${res} ${guess?'gs':''}" data-act="bkPick" data-id="${esc(g.id)}" data-n="${esc(n)}" ${lock||!can?'disabled':''} aria-pressed="${on}">${slogo(n,22)}<b>${s?`<small class="gm-seed">${s}</small>`:''}${esc(n)}</b>${sc2!=null?`<span class="pkl-sc">${sc2}</span>`:''}</button>`};
    return `<div class="bk-g ${g.win?'fin':lock?'lk':''}">${btn(g.a,g.sa,g.ga)}${btn(g.h,g.sh,g.gh)}<div class="bk-m">${g.win?(g.pick?(g.pick===g.win?'+'+g.wt:'0'):'No pick'):lock?'Locked':g.pick?'Picked':'+'+g.wt}</div></div>`};
  const br=`<section class="card"><div class="qh"><h3>${esc(d.div)}</h3><span class="muted">${open(d)} to pick</span></div>
    <div class="br" style="--cols:${d.rounds.length}">${d.rounds.map((r,ri)=>`<div class="br-col"><h4>${esc(r.name)} · ${bkWt(r.name)} pt${bkWt(r.name)===1?'':'s'}</h4><div class="br-games" style="--gap:${Math.pow(2,ri)*10}px">${r.games.map(card).join('')}</div></div>`).join('')}</div></section>`;
  const bar=can?`<div class="pkl-bar"><div><b>${dirty} unsaved ${dirty===1?'pick':'picks'}</b><small class="muted">You can change picks until their round locks.</small></div><div class="btns" style="margin:0"><button class="btn sm ghost" data-act="bkFav">Fill with higher seeds</button><button class="btn sm" data-act="bkSave" ${dirty?'':'disabled'}>${dirty?'Save '+dirty+(dirty===1?' pick':' picks'):'Saved'}</button></div></div>`:`<p class="hint">Log in to make bracket picks.</p>`;
  const board=mgBoard('Bracket leaderboard',rows.map(x=>({u:x.u,v:x.s.p+' pts'})),'No brackets yet. Be the first.');
  return sum+chips+bar+br+board;
}
/* ---------- 5 Card Draw: a game for the whole app ----------
   Every week each player is dealt 5 random players from the app and gets FC_REDRAWS (5) redraws. A redraw swaps one card for a new random player,
   so using all five leaves you with up to 5 new players and 2 of the originals. Your hand scores the week's fantasy points from those 5 players.
   Everyone in the app is on one leaderboard. A card whose game already has stats in is locked, and new cards only come from players who have not played yet this week.
   A hand lives on the player's own picks document (picks/<uid>.fc[week] = {h: the 5 players, r: redraws used, d: players swapped out}). */
const FC_SIZE=5,FC_REDRAWS=5,FC_BANK_MAX=6;
/* v313: a 5 Card Draw hand belongs to a SLOT. Football: the week. Basketball (FC_DAILY): one game day, and only players whose team plays that day can be dealt.
   A basketball slot id is the day number since Nov 1 2026 (so hands, redraw banks and prizes keep their numeric logic); prizes and the Cup still run by calendar week. */
const FC_DAILY=false;
const dayNo=d=>Math.round((Date.parse(d+'T00:00:00Z')-Date.UTC(2026,10,1))/864e5);
const dayOf=n=>new Date(Date.UTC(2026,10,1)+n*864e5).toISOString().slice(0,10);
let _fgA=null,_fgD=null,_fgW=null;
function fcIdx(){const A=(GAMES&&GAMES.games)||[];if(_fgA!==A||!_fgD){_fgA=A;_fgD={};_fgW={};A.forEach(g=>{(_fgD[g.d]=_fgD[g.d]||[]).push(g);(_fgW[g.w]=_fgW[g.w]||[]).push(g)})}return{d:_fgD,w:_fgW}}
const fcGamesOf=s=>{const x=fcIdx();return (FC_DAILY?x.d[dayOf(s)]:x.w[s])||[]};
const fcSlotsOf=w=>FC_DAILY?[...new Set((fcIdx().w[w]||[]).map(g=>dayNo(g.d)))].sort((a,b)=>a-b):[w];
/* v391 (owner): the new week's hand opens on its own Monday, even while last week's prizes wait on missing stats.
   Calendar week = the latest week whose Monday (on or before its first game) has come; never behind the admin's week setting. */
const fcMon=d=>{const t=new Date(d+'T12:00:00Z'),k=(t.getUTCDay()+6)%7;return new Date(t.getTime()-k*864e5).toISOString().slice(0,10)};
const fcMaxW=()=>Math.max(WEEKS,...Object.keys(fcIdx().w).map(Number));
function fcCalW(){const t=TODAY();let best=0;const W=fcIdx().w;for(const k of Object.keys(W)){const d=W[k].map(g=>g.d).sort()[0];if(d&&fcMon(d)<=t&&+k>best)best=+k}return best}
function fcCur(){if(!FC_DAILY)return Math.min(fcMaxW(),Math.max(CURW(),fcCalW()));const ds=Object.keys(fcIdx().d).sort(),t=TODAY();return dayNo(ds.find(x=>x>=t)||ds[ds.length-1]||t)}
/* owner Dec 3: weeks 1-11 are 'Week N', then 'Playoffs Week N' (week 12 = Playoffs Week 1) */
const fcWk=w=>w>=PO_FROM?'Playoffs Week '+(w-PO_FROM+1):'Week '+w;
const fcLabel=s=>FC_DAILY?new Date(dayOf(s)+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}):fcWk(s);
const fcUnit=()=>FC_DAILY?'day':'week';
/* the player's stat line for that slot, or null. A basketball day uses the player's own game line (gl) for that date; week-only data counts only when his team played once that week. */
function fcPts(p,s){if(!p)return null;if(!FC_DAILY)return (p.games&&p.games[s-1])||null;
  const d=dayOf(s),g=fcGamesOf(s).find(g=>g.h===p.school||g.a===p.school);if(!g)return null;const x=p.games&&p.games[g.w-1];if(!x)return null;
  if(x.gl&&x.gl.length){const y=x.gl.find(y=>y.d===d);return y?{stat:y.stat,ver:x.ver}:null}
  const n=(fcIdx().w[g.w]||[]).filter(h=>h.h===p.school||h.a===p.school).length;return n===1?x:null}
/* v315 (basketball): a hand can only be dealt, redrawn or locked on a game day, and only before that day's first tip-off (7:00 PM when a game has no time listed). No games today = no hand. */
const fcClose=s=>{const g=fcGamesOf(s);return g.length?g[0].d+'T19:00':''};   /* v583 (owner): basketball's 5 Card Draw closes at 7:00 PM Pacific on the game day (was 6:30 in v581) */
const fcOpen=s=>!FC_DAILY||(dayOf(s)===TODAY()&&!!fcClose(s)&&NOWPT()<fcClose(s));
const fcNextDay=()=>{const t=TODAY(),ds=Object.keys(fcIdx().d).sort().filter(d=>d>t);return ds.length?dayNo(ds[0]):null};
const fcStarted=(p,s)=>fcGamesOf(s).some(g=>(g.h===p.school||g.a===p.school)&&tipped(g));
/* v339 (owner): unused redraws do NOT carry over. Every hand starts with FC_REDRAWS (plus any Locker extras for that hand). fcBank stays so old callers keep working. */
function fcBank(u,w){return 0}
const fcX=(u,w)=>+(((invOf(u).fcx)||{})[w])||0;   /* extra redraws from the Locker for that week */
const fcAllow=(u,w)=>FC_REDRAWS+fcBank(u,w)+fcX(u,w);
const fcLeft=(u,w)=>{const h=fcHand(u,w);return Math.max(0,fcAllow(u,w)-(h?h.r||0:0))};
const fcDoc=u=>(S.picks[u]||{}).fc||{};
const fcHand=(u,w)=>fcDoc(u)[w]||null;
function fcSet(w,v){const d=S.picks[ME.uid]=S.picks[ME.uid]||{};d.fc=Object.assign({},d.fc||{},{[w]:v})}
const fcKeep=()=>{const f=fcDoc(ME.uid),o={},a=atsOf(ME.uid),sm=(S.picks[ME.uid]||{}).sim,ad=(S.picks[ME.uid]||{}).ad,fgx=(S.picks[ME.uid]||{}).fg,rcx=(S.picks[ME.uid]||{}).rc;if(rcx)o.rc=rcx;{const rwx=(S.picks[ME.uid]||{}).rw;if(rwx)o.rw=rwx;const lbx=(S.picks[ME.uid]||{}).lbt;if(lbx)o.lbt=lbx;const dlx=(S.picks[ME.uid]||{}).dly;if(dlx)o.dly=dlx;for(const k of ['gft','gsn','bnd','bnd2','cup','bk','str','parl','dt']){const kv=(S.picks[ME.uid]||{})[k];if(kv)o[k]=kv}const pk=(S.picks[ME.uid]||{}).pkl;if(pk)o.pkl=pk;const iv=(S.picks[ME.uid]||{}).inv;if(iv)o.inv=iv}if(sm)o.sim=sm;if(ad)o.ad=ad;if(fgx)o.fg=fgx;if(Object.keys(f).length)o.fc=f;if(Object.keys(a).length)o.ats=a;const pr=propsOf(ME.uid);if(Object.keys(pr).length)o.props=pr;return o};   /* keeps a hand when a Pick 'em save rewrites the document */
function fcScore(u,w){const hd=fcHand(u,w);if(!hd)return 0;let t=0;for(const k of hd.h||[]){const x=fcPts(pByKey(k),w);if(x)t+=pts(x.stat)}return Math.round(t*10)/10}
const fcSeason=u=>Math.round(Object.keys(fcDoc(u)).reduce((a,w)=>a+fcScore(u,+w),0)*10)/10;
const fcRnd=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(_){return Math.floor(Math.random()*n)}};
/* anyone with a game on record and no stats in yet this week, and a team that is not on a bye */
/* only players whose team still has a game this week that has not started (when this week's schedule is listed) */
const fcPlays=p=>{const gs=fcGamesOf(fcCur());return !gs.length||gs.some(g=>(g.h===p.school||g.a===p.school)&&!tipped(g))};
const FC_MIN_OVR=65;   /* v548 (owner): 5 Card Draw never deals a player under 65 OVR */
const fcPool=ex=>{const s=fcCur(),base=players().filter(p=>p.mp&&mgOk(p)&&!ex.has(p.key)&&!fcPts(p,s)&&!fcStarted(p,s)&&fcPlays(p)&&agg(p,'season').n>0&&(FC_DAILY||!(oppInfo(p.school)||{}).bye)),hi=base.filter(p=>ovrOf(p.key)>=FC_MIN_OVR);
  return hi.length>=FC_SIZE||!base.some(p=>ovrOf(p.key)>0)?(hi.length>=FC_SIZE?hi:base):hi};   /* if nobody has an overall yet (basketball before stats), deal from everyone */
const fcDraw=(pool,n)=>{const out=[],a=pool.slice();while(out.length<n&&a.length){out.push(a.splice(fcRnd(a.length),1)[0].key)}return out};
let _fcBusy=false;
async function fcDeal(){
  if(_fcBusy||ME.mode==='guest'||ME.mode==='readonly'||!ME.uid)return;
  const w=fcCur();if(fcHand(ME.uid,w))return;
  if(!fcOpen(w)){say(dayOf(w)!==TODAY()?'No games today. Your next hand opens '+fcLabel(w)+'.':'Today’s hand closed at 7:00 PM. The next game day opens at midnight.');return}
  _fcBusy=true;
  try{
    /* one hand per week, for good: always ask the server first, so a refresh (or a slow load) can never deal a second hand
       over the one you already have */
    let saved=null;
    try{const d=await DB.doc('picks/'+ME.uid).get();saved=d.exists?(((d.data()||{}).fc)||{})[w]||null:null}
    catch(_){say('Could not load your hand. Check your connection and try again.');return}
    if(saved){fcSet(w,saved);say('You already have a hand for '+(FC_DAILY?'this day':'week '+w));return}
    const hand=fcDraw(fcPool(new Set()),FC_SIZE);if(hand.length<FC_SIZE){say(fcGamesOf(w).some(started)?(FC_DAILY?'Today’s games have started. The next game day opens at midnight.':'This week’s games have started. 5 Card Draw opens again once stats post.'):'Not enough players to deal a hand yet');return}
    const nx={h:hand,r:0,d:[],rd:[],at:NOW()};fcSet(w,nx);
    const t0=Date.now(),st=hand.map(()=>'back');UI.fcDeal={w,st};render();   /* five face-down cards, then they flip one by one */
    if(!await act(()=>upsert('picks/'+ME.uid,{fc:{[w]:nx}}),'Your hand is dealt')){const f={...fcDoc(ME.uid)};delete f[w];S.picks[ME.uid].fc=f;UI.fcDeal=null}
    else{const sl=ms=>new Promise(r=>setTimeout(r,ms));await sl(Math.max(0,1100-(Date.now()-t0)));
      st.fill('flip');render();   /* one smooth flip per card, staggered left to right */
      await sl(700+130*st.length);UI.fcDeal=null}}
  finally{_fcBusy=false;render()}
}
