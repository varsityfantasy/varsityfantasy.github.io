/* the description under each page title lives behind a small "i" button */
function infoIcons(){
  document.querySelectorAll('#main .head:not(.sub)').forEach(h=>{
    const h2=h.querySelector('h2'),p=h.querySelector(':scope > p, :scope > div > p');
    if(!h2||!p||h2.querySelector('.ib'))return;
    const pop=document.createElement('div');pop.className='ib-pop';pop.hidden=true;pop.innerHTML=p.innerHTML;p.replaceWith(pop);
    h2.insertAdjacentHTML('beforeend','<button class="ib" type="button" data-act="info" aria-label="About this page" aria-expanded="false">i</button>');
  });
}
/* league settings: everything about how this league plays, in one place inside the league */
function lgSettingsHTML(g){
  const bud=lgMode(g)==='budget',di=draftInfo(g),clk=(g.draft&&g.draft.clock)||0;
  const row=(k,v)=>`<div class="ls-row"><span>${k}</span><b>${v}</b></div>`;
  const sc=viewScoring().replace(/^<div class="head">[\s\S]*?<\/div>/,'');
  return `<section class="card ls-card"><div class="qh"><h3>League settings</h3><button class="btn sm ghost" data-act="lgSet">Close</button></div>
    ${row('League type',bud?'Budget · '+money(capOf(g))+' salary cap':'Snake draft')}
    ${row('Players from',esc(areaNm(lgArea(g))))}
    ${row('Roster',esc(rosterText(g.roster||ROSTER_DEFAULT)))}
    ${bud?'':row('Trade deadline',tdlOf(g)?'After week '+tdlOf(g):'None')}
    ${bud?'':row('Draft',di.status==='done'?'Complete':di.status==='live'?'Live now':'Not started')+(clk?row('Pick clock',clk>=60&&clk%60===0?clk/60+' min':clk+' sec'):'')}
    ${(()=>{const n=Object.keys(g.members).length,cap=lgCap(g);   /* v998: the commissioner can change the team cap, never below the teams already in */
      return g.ownerId===ME.uid?`<div class="ls-row"><span>Teams</span><label class="ls-cap">${n} of <select id="lg-cap" data-gid="${esc(g.id)}" aria-label="Team cap">${Array.from({length:LG_MAX-Math.max(2,n)+1},(_,i)=>i+Math.max(2,n)).map(v=>`<option value="${v}"${v===cap?' selected':''}>${v}</option>`).join('')}</select></label></div>`:row('Teams',n+' of '+cap)})()}
    ${LG_PO?row('Playoffs',poOn(g)?'Top '+poSize(Object.keys(g.members).length)+' · weeks '+(PO_F-(PO_SPEC[poSize(Object.keys(g.members).length)].length-1))+'-'+PO_F+(PO_WHEN?' ('+PO_WHEN+')':''):startWeek(g)>PO_MINSTART?'None (league started after week '+PO_MINSTART+')':'Needs 2+ teams'):''}
    ${+g.buy?row('Buy-in',(+g.buy).toLocaleString()+' tokens · set at creation'):''}
    ${row('Commissioner',esc(nm(g.ownerId))+(g.ownerId===ME.uid?' (you)':''))}
    ${g.ownerId===ME.uid?cmToolsHTML(g,di):''}
    <details class="ls-sc"><summary>Scoring rules${g.sc?' (custom for this league)':''}</summary>${g.sc?lgScHTML(g):sc}</details></section>`;
}
const lgScHTML=g=>{const T=lgPTS(g);return `<ul class="ls-scl">${Object.keys(PTS).filter(k=>T[k]||PTS[k]).map(k=>`<li><span>${esc(LABEL[k]||k)}</span><b>${T[k]>0?'+':''}${T[k]}</b></li>`).join('')}</ul>`};
/* v999 commissioner tools (the league's ownerId only; the handlers are in js/93) */
function cmToolsHTML(g,di){
  const n=Object.keys(g.members).length,live=di.status==='live',pz=dPaused(g),done=di.status==='done'||lgMode(g)==='budget',
    trs=Object.values(g.trades||{}).some(t=>t&&t.status==='accepted'&&!t.rv&&!t.rvId);
  const b=(a,t,s,dis)=>`<button class="cm-b" data-act="${a}"${dis?' disabled':''}><span><b>${t}</b><small>${s}</small></span>${FZI.chev}</button>`;
  const L=[live?b(pz?'cmResume':'cmPause',pz?'Resume the draft':'Pause the draft',pz?'The team on the clock gets a fresh clock':'Stops the clock and every pick until you resume'):'',
    n>1?b('cmRemove','Remove a team',live?'Wait until the draft is over':'For a team that stopped playing',live):'',
    done&&n>1?b('cmLuPick','Set a lineup','For a team whose owner is away this week'):'',
    trs?b('cmRev','Reverse a trade','Send the players back where they came from'):'',
    n>1?b('cmHand','Hand off commissioner','Make another team the commissioner'):'',
    lgMode(g)==='draft'?b('cmTdl','Trade deadline',tdlOf(g)?'No trades after week '+tdlOf(g):'None'):'',
    b('cmNote','League notice',g.note&&g.note.t?'Shown at the top of the league':'Post a message every team sees'),
    b('cmScore','Edit scoring',g.sc?'Custom points for this league':'Standard Varsity scoring'),
    b('cmName','Rename the league',esc(g.name))].join('');
  return L?`<div class="cm-tools"><h4>Commissioner tools</h4><p>Only you see these. Each change goes in the league’s transaction log.</p>${L}</div>`:'';
}
/* a 1080x1920 story card for any player: name, school, season fantasy points, rank and stat line */
async function playerCardBlob(p){
  const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  try{await document.fonts.ready}catch(_){}
  const F=(w,sz,it)=>`${it?'italic ':''}${w} ${sz}px 'Barlow Condensed','Arial Narrow',sans-serif`,B=(w,sz)=>`${w} ${sz}px Jost,system-ui,sans-serif`;
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0B1A33');gr.addColorStop(1,'#050B16');g.fillStyle=gr;g.fillRect(0,0,W,H);
  let rg=g.createRadialGradient(W*.85,0,0,W*.85,0,W);rg.addColorStop(0,'rgba(47,107,255,.45)');rg.addColorStop(1,'rgba(47,107,255,0)');g.fillStyle=rg;g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(255,255,255,.05)';g.lineWidth=3;for(let x=90;x<W;x+=150){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
  g.fillStyle='#fff';g.font=F(900,74,1);g.textBaseline='alphabetic';g.fillText('VARSITY',90,170);
  g.fillStyle='#FFC23D';g.font=F(800,34);g.fillText('VARSITY · 2026',90,225);
  const src=(window.SCHOOL_LOGOS||{})[p.school];
  if(src){try{const im=new Image();im.src=src;await im.decode();g.save();g.beginPath();g.arc(W/2,450,170,0,7);g.fillStyle='#fff';g.fill();g.clip();const k=Math.min(290/im.width,290/im.height);g.drawImage(im,W/2-im.width*k/2,450-im.height*k/2,im.width*k,im.height*k);g.restore()}catch(_){}}
  else{g.beginPath();g.arc(W/2,450,170,0,7);g.fillStyle='#1B2E47';g.fill();g.fillStyle='#fff';g.font=F(800,140);g.textAlign='center';g.fillText(String(p.school||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2),W/2,500);g.textAlign='left'}
  g.textAlign='center';
  const tags=[avKind(p)==='nat'?'ALL-VARSITY':avKind(p)==='sec'?'ALL-SECTION':'',isT10(p)?'TOP 10':'',potwRank(p)===1?'PLAYER OF THE WEEK':potwRank(p)?'POTW #'+potwRank(p):''].filter(Boolean);
  let y=730;if(tags.length){g.font=F(800,40);const t=tags.join('  ·  '),w=g.measureText(t).width+70;g.fillStyle='#FFC23D';g.beginPath();g.roundRect(W/2-w/2,y-52,w,72,36);g.fill();g.fillStyle='#0B1626';g.fillText(t,W/2,y-2);y+=70}
  let fs=150;g.font=F(800,fs);const nm=String(p.name).toUpperCase();while(g.measureText(nm).width>W-140&&fs>70){fs-=6;g.font=F(800,fs)}
  g.fillStyle='#fff';g.fillText(nm,W/2,y+110);
  g.fillStyle='#B4C2D2';g.font=B(500,44);g.fillText(`${p.school} · ${p.pos==='DEF'&&p.sub?p.sub:p.pos}${(p.gr||classOf(p.name,p.school))?' · '+gLbl(p.gr||classOf(p.name,p.school)):''}`,W/2,y+190);
  const a=agg(p,'season'),gs=p.games.filter(Boolean),best=bestG(p);
  const pool=players().filter(x=>x.mp&&x.pos===p.pos).map(x=>agg(x,'season').v).sort((m,n)=>n-m),rk=pool.findIndex(v=>v<=a.v)+1;
  g.fillStyle='#FFC23D';g.font=F(800,260);g.fillText(f1(a.v),W/2,y+470);
  g.fillStyle='#98A8BA';g.font=F(800,46);g.fillText('SEASON FANTASY POINTS',W/2,y+535);
  const box=(x,v,l)=>{g.fillStyle='rgba(17,30,48,.9)';g.beginPath();g.roundRect(x,y+610,280,190,28);g.fill();g.fillStyle='#fff';g.font=F(800,92);g.fillText(v,x+140,y+715);g.fillStyle='#98A8BA';g.font=B(600,30);g.fillText(l,x+140,y+770)};
  box(90,f1(a.n?a.v/a.n:0),'per game');box(400,f1(best),'best game');box(710,rk?'#'+rk:'—',`among ${p.pos==='DEF'?'defenders':p.pos+'s'}`);
  g.fillStyle='#C9D4E0';g.font=B(500,38);const ln=String(line(p.pos,a.s)||'').replace(/<[^>]+>/g,'');
  const words=ln.split(' ');let L='',yy=y+900;for(const w of words){const t=L?L+' '+w:w;if(g.measureText(t).width>W-180){g.fillText(L,W/2,yy);yy+=54;L=w}else L=t}if(L)g.fillText(L,W/2,yy);
  g.fillStyle='rgba(255,255,255,.14)';g.fillRect(90,H-170,W-180,2);
  g.fillStyle='#98A8BA';g.font=F(800,36);g.textAlign='left';g.fillText(`${gs.length} GAMES · ${String(window.MAXPREPS&&MAXPREPS.through||'').split(' (')[0].toUpperCase()}`,90,H-105);
  g.textAlign='right';g.fillStyle='#fff';g.font=F(900,40,1);g.fillText('VARSITY',W-90,H-105);
  return await new Promise(r=>c.toBlob(r,'image/png'));
}
/* ---- Field Goal: tap to keep the ball in the air and kick it through the uprights (Flappy Bird style).
   Normal goals score 1, narrow gold goals score 3. Touching a post, the ground or the top ends the run.
   The game runs in its own full-screen layer, so app re-renders never interrupt it. ---- */
const FG_SPORT='fb';
/* Hoops (basketball): each obstacle is a hoop turned on its side, rim facing you; this is its rim's half-width and half-height */
const fgRim=(p,s)=>({rx:Math.max(10*s,p.gap*.13),ry:p.gap/2+5*s});
/* Field Goal: how tall the uprights stand above the crossbar. Over their tops is still open air (you keep flying), but it's no good: no points */
const fgUp=(p,s)=>Math.min(p.gap*.6,115*s);
const fgRec=u=>((S.picks[u]||{}).fg)||{};
const FG_TRIES=3,FG_DAY_PAY=5,FG_GOLD=7;
/* daily challenge streak: fg.sk = {last: day played, n: days in a row, best}. It is still alive if you played today or yesterday.
   7 days in a row turns the ball gold, and it stays gold every day until the streak breaks. */
/* v311: ONE account-wide streak. Any play extends it (saving a pick, dealing a hand, starting a run, finishing a match).
   picks/<uid>.str = {last: day, n: days in a row, best, fm: 'YYYY-MM', fu: free freezes used that month}. A missed day is covered
   automatically by a free freeze (STR_FREE a month), then by a Streak freeze perk. No weekend shield. Field Goal's old fg.sk is read once as the starting value. */
const STR_FREE=2;
const dayDiff=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
const strOf=u=>{const o=(S.picks[u]||{}).str;if(o&&o.last)return o;const k=fgRec(u).sk;return k&&k.last?{last:k.last,n:+k.n||0,best:+k.best||0}:{}};
const strFreeLeft=u=>{const o=strOf(u);return Math.max(0,STR_FREE-(o.fm===TODAY().slice(0,7)?+o.fu||0:0))};
const fgStreak=u=>{const o=strOf(u);if(!o.last)return 0;const miss=dayDiff(o.last,TODAY())-1;if(miss<=0)return +o.n||0;
  return miss<=strFreeLeft(u)+(typeof invLeft==='function'?invLeft(u,'p_freeze'):0)?+o.n||0:0};
let strPend='';
async function playMark(){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks)return;
  try{dlyClaim()}catch(_){}
  const t=TODAY(),o=strOf(ME.uid);if(o.last===t||strPend===t)return;strPend=t;
  const mo=t.slice(0,7);let fu=o.fm===mo?+o.fu||0:0,n=1,miss=0,usedF=0;
  if(o.last){miss=dayDiff(o.last,t)-1;
    if(miss<=0){miss=0;n=(+o.n||0)+1}
    else{const free=Math.max(0,STR_FREE-fu),f=Math.min(miss,free),rest=miss-f;
      if(rest<=invLeft(ME.uid,'p_freeze')){for(let i=0;i<rest;i++)await invUse('p_freeze');fu+=f;usedF=miss;n=(+o.n||0)+1}
      else miss=0}}
  const nx={last:t,n,best:Math.max(+o.best||0,n),fm:mo,fu};
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{str:nx});
  upsert('picks/'+ME.uid,{str:nx}).then(()=>{
    setTimeout(()=>say(n>1?`${n}-day streak${usedF?` · a freeze covered ${usedF} ${usedF===1?'day':'days'}`:''}${n===FG_GOLD?' · Golden ball unlocked':''}`:'Streak started. Play any game each day to grow it.','top'),1500);render(true)},
    ()=>{strPend='';S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{str:o.last?o:undefined})})}
const fgGold=u=>!!u&&fgStreak(u)>=FG_GOLD;
const fgDay=u=>{const d=fgRec(u).dd;return d&&d.d===TODAY()?d:null};
/* daily leaderboard prizes (v256): when a day ends, 1st place gets a Pro pack (key 'player'), 2nd and 3rd a Rookie pack.
   Each day's best is kept in fg.dh[date]={b,t} so finished days can be ranked; claims are inv.fr.lb[date]. */
const FG_LB_START='2026-11-07',FG_LB_BACK=7,FG_LB_PRIZE=['player','rookie','rookie'];
const fgDayOf=(u,day)=>{const r=fgRec(u),h=(r.dh||{})[day];if(h)return {best:+h.b||0,t:+h.t||0};const d=r.dd;return d&&d.d===day?{best:+d.best||0,t:+d.t||0}:null};
const fmtDay=day=>new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});
const fgRank=day=>Object.keys(S.picks).map(u=>({u,d:fgDayOf(u,day)})).filter(x=>x.d&&x.d.best>0).sort((a,b)=>b.d.best-a.d.best||(a.d.t||0)-(b.d.t||0));
function fgPrizes(u){if(!u)return[];const out=[],cl=((invOf(u).fr||{}).lb)||{},d=new Date(TODAY()+'T12:00:00Z');
  for(let i=1;i<=FG_LB_BACK;i++){d.setUTCDate(d.getUTCDate()-1);const day=d.toISOString().slice(0,10);if(day<FG_LB_START)break;if(cl[day])continue;
    const pl=fgRank(day).findIndex(x=>x.u===u);if(pl>=0&&pl<3)out.push({day,place:pl+1,type:FG_LB_PRIZE[pl]})}
  return out}
/* v292: leaderboard rewards. Daily Field Goal/Hoops and weekly 5 Card Draw pay the same way: 1st a Pro pack, 2nd-3rd a Rookie pack,
   and everyone else in the top half of the board +100 tokens. Packs are opened from the Shop; tokens are claimed automatically
   into picks/<uid>.lbt = {'fg|YYYY-MM-DD':100, 'fc|w':100} and added in bank(). */
const LB_TOK=100,FC_LB_START=12,FC_LB_BACK=3;
const lbHalf=(i,n)=>i>=3&&i<Math.floor(n/2);
/* owner Nov 29: daily challenges for 10-0 / 82-0 and Ring Chaser, same format as the daily Field Goal / Hoops: one seeded draw for everyone,
   3 tries a day (a try counts when you start) plus 1 more by watching an ad, best counts. Prizes: 1st Pro pack, 2nd-3rd Rookie pack, top half +100 tokens.
   picks/<uid>.dg = {sim|rc: {d, tries, x, adt, best, at, h:{day:[best,at]}}}; pack claims inv.fr.dg['sim|day']; token claims lbt['sim|day'] */
const DG_TRIES=3,DG_START='2026-11-30',DG_G=['sim','rc'];
const dgNm=g=>g==='sim'?(FG_SPORT==='bb'?'82-0':'10-0'):'Ring Chaser';
const dgRec=(u,g)=>(((S.picks[u]||{}).dg)||{})[g]||{};
const dgDay=(u,g)=>{const r=dgRec(u,g);return r.d===TODAY()?r:null};
const dgLeft=g=>{const d=ME.uid?dgDay(ME.uid,g):null;return Math.max(0,DG_TRIES+(d?(+d.x||0)-(+d.tries||0):0))};
const dgOf=(u,g,day)=>{const h=(dgRec(u,g).h||{})[day];return h?{best:+h[0]||0,at:+h[1]||0}:null};
const dgRank=(g,day)=>Object.keys(S.picks).map(u=>({u,d:dgOf(u,g,day)})).filter(x=>x.d&&x.d.best>0).sort((a,b)=>b.d.best-a.d.best||a.d.at-b.d.at);
const dgOk=()=>!!ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly'&&ME.mode!=='offline';
function dgPut(g,o){const u=ME.uid,all=Object.assign({},(S.picks[u]||{}).dg,{[g]:o});S.picks[u]=Object.assign({},S.picks[u],{dg:all});return upsert('picks/'+u,{dg:all})}
async function dgBegin(g){
  if(!dgOk()){say('Log in to play the daily challenge');return false}
  if(!dgLeft(g)){say('You’ve used today’s tries. A new draw tomorrow.');return false}
  /* owner Dec 12: a try is used only when the game can really start (players loaded), and the game no longer waits for the save:
     on a busy server that wait made Play look dead and every extra tap queued another try. dgPut updates your copy at once; later saves carry it. */
  if(!(g==='sim'?SIM_SLOTS.every(sl=>simPool(sl,new Set()).length):rcSchools().length)){say('Players are still loading. Try again in a second.');return false}
  const r=dgRec(ME.uid,g),t=TODAY(),c=r.d===t?r:{d:t,tries:0,x:0,adt:0,best:0,at:0};
  dgPut(g,{...c,d:t,tries:(+c.tries||0)+1,h:r.h||{}}).catch(()=>{});
  try{playMark()}catch(_){}return true}
async function dgScore(g,v){
  if(!dgOk())return;const r=dgRec(ME.uid,g),t=TODAY();if(r.d!==t)return;v=Math.round(v*10)/10;if(!(v>(+r.best||0)))return;
  const h={...(r.h||{}),[t]:[v,Date.now()]};Object.keys(h).sort().slice(0,-12).forEach(k=>delete h[k]);
  try{await dgPut(g,{...r,best:v,at:Date.now(),h});say('Best today: '+v)}catch(_){}}
function dgAdTry(g){if(!dgOk())return;const r=dgRec(ME.uid,g);if(r.d!==TODAY()||r.adt)return;
  dgPut(g,{...r,x:(+r.x||0)+1,adt:1}).catch(()=>{});say('+1 try for today’s challenge');render()}
function dgPrizes(u){if(!u)return[];const out=[],cl=((invOf(u).fr||{}).dg)||{};
  for(const g of DG_G){const d=new Date(TODAY()+'T12:00:00Z');for(let i=1;i<=FG_LB_BACK;i++){d.setUTCDate(d.getUTCDate()-1);const day=d.toISOString().slice(0,10);if(day<DG_START)break;if(cl[g+'|'+day])continue;
    const pl=dgRank(g,day).findIndex(x=>x.u===u);if(pl>=0&&pl<3)out.push({g,day,place:pl+1,type:FG_LB_PRIZE[pl]})}}
  return out}
const dgMode=g=>((UI.dgm||{})[g])==='free'?'free':'daily';
const dgSeg=g=>`<div class="chips fg-seg" role="group" aria-label="${dgNm(g)} mode">${[['daily','Daily challenge'],['free','Unlimited']].map(([v,l])=>`<button class="chip" data-act="dgm" data-v="${g}|${v}" aria-pressed="${dgMode(g)===v}">${l}</button>`).join('')}</div>`;
function dgCard(g){
  const can=dgOk(),left=can?dgLeft(g):DG_TRIES,d=can?dgDay(ME.uid,g):null,sk=can?fgStreak(ME.uid):0,pz=can&&dgPrizes(ME.uid).some(x=>x.g===g);
  const rows=dgRank(g,TODAY()).map(x=>({u:x.u,v:f1(x.d.best)+(g==='sim'?' pts':' pts/game')}));
  const more=can&&!left&&d&&!d.adt?'<button type="button" class="btn fgm-ad" data-act="dgAd" data-v="'+g+'">▶ Watch an ad for 1 more try</button>':'';
  return `<section class="card fg-card"><h3>${dgNm(g)}</h3>${dgSeg(g)}<p class="fg-note">${g==='sim'?'Same starting players for everyone':'Same schools to spin for everyone'} · ${DG_TRIES} tries, best counts.</p>
    <p class="fg-prize">Daily prizes: <b>1st</b> ${esc(PACKS.player.n)} · <b>2nd–3rd</b> ${esc(PACKS.rookie.n)} · <b>Top 50%</b> +${LB_TOK} tokens${pz?` <a href="#shop"><b>You have a prize waiting →</b></a>`:''}</p>
    <div class="fc-bar" style="grid-template-columns:repeat(3,1fr)"><div><small>Your best today</small><b>${d&&d.best?f1(d.best):'–'}</b></div><div><small>Tries left</small><b>${left} of ${DG_TRIES}</b></div><div><small>Streak</small><b>${sk} ${sk===1?'day':'days'}</b></div></div>
    <div class="fc-deal">${left?`<button class="btn" data-act="dgPlay" data-v="${g}">Play today’s challenge</button>`:more+`<button class="btn ghost" data-act="dgm" data-v="${g}|free">Play Unlimited</button>`}</div>${can?'':'<p class="hint">Log in to save your scores and get on the leaderboards.</p>'}</section>`+mgBoard('Today’s leaderboard',rows,'No one has played today’s draw yet. Be the first.')}
/* v320 (owner): basketball 5 Card Draw pays tokens only to the top 25% (football and the other boards keep the top half) */
const FC_TOP=()=>FC_DAILY?.25:.5,lbTopFc=(i,n)=>i>=3&&i<Math.floor(n*FC_TOP());   /* i = 0-based place; top 50% minus the three pack places */
/* prizes and the Cup run by calendar week: in basketball a week's score is the sum of that week's daily hands */
const fcWkScore=(u,w)=>Math.round(fcSlotsOf(w).reduce((a,s)=>a+fcScore(u,s),0)*10)/10;
const fcRank=w=>Object.keys(S.picks).filter(u=>fcSlotsOf(w).some(s=>fcHand(u,s))).map(u=>({u,t:fcWkScore(u,w)})).sort((a,b)=>b.t-a.t||(a.u<b.u?-1:1));
/* a 5 Card Draw week is finished once every game that week has a score and 2 days have passed since the last one (time for stats to come in) */
/* v316 (owner): a player with no line whose team's game is final AND whose team has a real box score (3+ of its players have lines that day/week) did not play: he counts as 0 points, so he never holds up the payout */
let _bx={r:-1,s:{}};
function fcBox(sl){if(_bx.r!==_rev)_bx={r:_rev,s:{}};if(_bx.s[sl])return _bx.s[sl];const m={};players().forEach(p=>{if(p.mp&&fcPts(p,sl))m[p.school]=(m[p.school]||0)+1});return _bx.s[sl]=m}
const fcDnp=(p,sl)=>{if(!p||fcPts(p,sl))return false;const g=fcGamesOf(sl).find(g=>g.h===p.school||g.a===p.school);return !!g&&gDone(g)&&(fcBox(sl)[p.school]||0)>=3};
/* hand players with no stat line yet (and not a did-not-play), across every hand that week (all days in basketball) */
function fcWaiting(w,only){let n=0;const seen=new Set();for(const u of Object.keys(S.picks))for(const sl of (only!=null?[only]:fcSlotsOf(w))){const hd=fcHand(u,sl);if(!hd)continue;for(const k of hd.h||[]){const p=pByKey(k),id=k+'|'+sl;if(p&&!seen.has(id)){seen.add(id);if(!fcPts(p,sl)&&!fcDnp(p,sl))n++}}}return n}
/* v315 (owner): prizes and tokens pay out only when every game that week is final AND every player in every hand has a stat line, so the winners are known for sure.
   (Before v315 a missing stat line stopped blocking after the Thursday following the week.) */
/* v461 (owner): football 5 Card Draw pays on the Friday after the week's last game (Pacific date) even if some stats or scores are still missing (a missing line counts as 0) */
const fcFriday=w=>{const ds=(fcIdx().w[w]||[]).map(g=>g.d).filter(Boolean).sort();if(!ds.length)return '';const d=new Date(ds[ds.length-1]+'T12:00:00Z'),add=((5-d.getUTCDay()+7)%7)||7;return new Date(d.getTime()+add*864e5).toISOString().slice(0,10)};
const fcPastFriday=w=>{if(FC_DAILY)return false;const f=fcFriday(w);return !!f&&TODAY()>=f};
function fcWeekDone(w){const gs=fcIdx().w[w]||[];if(!gs.length)return w<CURW();if(fcPastFriday(w))return true;if(!gs.every(gDone))return false;return fcWaiting(w)===0}
const fcWaitNote=w=>{const gs=fcGamesOf(w);if(!gs.length||!gs.every(gDone))return '';const n=FC_DAILY?fcWaiting(null,w):fcWaiting(w);return n?`<p class="hint">Prizes pay out once every player in every hand has a stat line (a player who didn’t play counts as 0), or ${FC_DAILY?'a week after the game day':'on the Friday after the week’s last game'}, whichever comes first. Waiting on ${n} ${n===1?'player':'players'}.</p>`:''};
/* v319 (owner): basketball 5 Card Draw prizes are DAILY: each game day has its own board (that day's hands), paid once every game that day is final and every hand player has a line.
   The prize unit is the slot (the day number in basketball, the week in football); fcLbWeeks lists the last finished units. The School Cup stays weekly (fcWeekDone / fcRank). */
const FC_LB_DAYS=7;
/* v462 (owner): basketball 5 Card Draw pays once every stat is in, or a week after the game day at the latest (a missing line counts as 0) */
const fcDayLate=s=>{const d=dayOf(s);return !!d&&TODAY()>=new Date(new Date(d+'T12:00:00Z').getTime()+7*864e5).toISOString().slice(0,10)};
function fcDayDone(s){const gs=fcGamesOf(s);if(!gs.length)return false;if(fcDayLate(s))return true;if(!gs.every(gDone))return false;return fcWaiting(null,s)===0}
const fcPrizeRank=s=>FC_DAILY?Object.keys(S.picks).filter(u=>fcHand(u,s)).map(u=>({u,t:fcScore(u,s)})).sort((a,b)=>b.t-a.t||(a.u<b.u?-1:1)):fcRank(s);
const fcLbWeeks=()=>{const out=[];
  if(FC_DAILY){for(const d of Object.keys(fcIdx().d).sort().reverse()){const s=dayNo(d);if(s<FC_LB_START)break;if(fcDayDone(s)){out.push(s);if(out.length>=FC_LB_DAYS)break}}return out}
  for(let w=fcMaxW();w>=FC_LB_START&&out.length<FC_LB_BACK+3;w--)if(fcWeekDone(w))out.push(w);return out.slice(0,FC_LB_BACK)};
/* v396 (owner): a finished-looking week whose prizes are still held shows why (stat lines / games still missing) */
function fcPending(u){if(!u||FC_DAILY)return[];const out=[];for(const k of Object.keys(fcDoc(u))){const w=+k;if(w<FC_LB_START||w>=fcCur()&&false)continue;const gs=fcGamesOf(w);if(!gs.length||fcWeekDone(w))continue;
  const open=gs.filter(g=>!gDone(g)).length;if(w===fcCur()&&open===gs.length)continue;out.push({w,open,wait:open?0:fcWaiting(w)})}return out.sort((a,b)=>b.w-a.w)}
function fcPrizes(u){if(!u)return[];const cl=((invOf(u).fr||{}).fc)||{},out=[];
  for(const w of fcLbWeeks()){if(cl[w])continue;const pl=fcPrizeRank(w).findIndex(x=>x.u===u);if(pl>=0&&pl<3)out.push({w,place:pl+1,type:FG_LB_PRIZE[pl]})}return out}
/* v293/v311: daily bonus. +25 tokens the first time you play any game each day (Pacific time), claimed automatically by playMark().
   picks/<uid>.dly = {d: last day claimed, n: days claimed}; bank() adds DLY_PAY*n. Two phones on the same day write the same value. */
const DLY_PAY=25;   /* v311: 25, paid the first time you play any game each day. Days claimed at the old 50 keep their 50 (dly.t is the running total). */
/* v559 (owner): daily tasks. +DT_PAY tokens the first time each day you do each thing in DT_TASKS. picks/<uid>.dt={d:day,k:{task:1},t:lifetime tokens}; k starts over every Pacific day. dtMark(keys) is called from playHook (the picks keys a game writes) and from adGrant. */
const DT_PAY=10;
const DT_TASKS=[['ad','Watch a sponsor video'],['bets','Make a pick'],['props','Make a player prop pick'],['pkl','Pick the winners in a Pick ’em league'],['fc','Play 5 Card Draw'],['fg','Play '+(FG_SPORT==='bb'?'Hoops':'Field Goal')],['rc','Play Ring Chaser'],['sim','Simulate a season'],['ig','Share your rank card to Instagram',250]];
/* v592 (owner): the Instagram task pays 250. A web page cannot see which app the share sheet sent to, so it counts when you finish sharing your rank card from Save / Share (cardPreview, fn varsity-rank.png). */
const dtPay=k=>{const x=DT_TASKS.find(y=>y[0]===k);return (x&&x[2])||DT_PAY};
const dtOf=u=>((S.picks[u]||{}).dt)||{};
const dtDone=u=>{const o=dtOf(u);return o.d===TODAY()?(o.k||{}):{}};
const dtBonus=u=>+dtOf(u).t||0;
function dtMark(keys){
  if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks)return;
  const o=dtOf(ME.uid),t=TODAY(),k=Object.assign({},dtDone(ME.uid)),add=keys.filter(x=>DT_TASKS.some(y=>y[0]===x)&&!k[x]);if(!add.length)return;
  add.forEach(x=>{k[x]=1});const pay=add.reduce((a,x)=>a+dtPay(x),0);const nx={d:t,k,t:(+o.t||0)+pay};
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{dt:nx});
  upsert('picks/'+ME.uid,{dt:nx}).then(()=>{say(`+${pay} tokens · daily task${add.length>1?'s':''}: ${add.map(x=>DT_TASKS.find(y=>y[0]===x)[1]).join(', ')}`);render(true)},()=>{S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{dt:o})})}
function dtHTML(){const d=dtDone(ME.uid),dl=dlyOf(ME.uid).d===TODAY(),ig1=(k=>`<li class="${d[k]?'ok':''}"><span class="rw-c" aria-hidden="true">${d[k]?'✓':''}</span><span>${esc(DT_TASKS.find(x=>x[0]===k)[1])}</span><b>+${dtPay(k)}</b></li>`)('ig'),n=DT_TASKS.filter(x=>d[x[0]]).length+(dl?1:0);
  return `<div class="rw"><div class="rw-h"><b>Daily tasks</b><small class="muted">${n} of ${DT_TASKS.length+1} today · resets daily</small></div>
    <ul>${ig1}<li class="${dl?'ok':''}"><span class="rw-c" aria-hidden="true">${dl?'✓':''}</span><span>Daily bonus: play any game</span><b>+${DLY_PAY}</b></li>${DT_TASKS.filter(x=>x[0]!=='ig').map(([k,l])=>`<li class="${d[k]?'ok':''}"><span class="rw-c" aria-hidden="true">${d[k]?'✓':''}</span><span>${esc(l)}</span><b>+${dtPay(k)}</b></li>`).join('')}</ul></div>`}
function dlyOf(u){return ((S.picks[u]||{}).dly)||{}}
function dlyBonus(u){const d=dlyOf(u);return d.t!=null?+d.t||0:50*(+d.n||0)}
let dlyPend='';
function dlyClaim(){if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks)return;
  const o=dlyOf(ME.uid),t=TODAY();if(o.d===t||dlyPend===t)return;dlyPend=t;const nx={d:t,n:(+o.n||0)+1,t:(o.t!=null?+o.t||0:50*(+o.n||0))+DLY_PAY};
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{dly:nx});
  upsert('picks/'+ME.uid,{dly:nx}).then(()=>{say(`+${DLY_PAY} tokens · daily bonus`);render(true)},()=>{dlyPend='';S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{dly:o})})}
function lbtOf(u){return ((S.picks[u]||{}).lbt)||{}}
function lbtBonus(u){return Object.values(lbtOf(u)).reduce((a,v)=>a+(+v||0),0)}
function lbTokDue(u){const have=lbtOf(u),out=[],d=new Date(TODAY()+'T12:00:00Z');
  for(let i=1;i<=FG_LB_BACK;i++){d.setUTCDate(d.getUTCDate()-1);const day=d.toISOString().slice(0,10);if(day<FG_LB_START)break;if(have['fg|'+day])continue;
    const r=fgRank(day),pl=r.findIndex(x=>x.u===u);if(pl>=0&&lbHalf(pl,r.length))out.push({k:'fg|'+day,why:'top half in the daily '+(FG_SPORT==='bb'?'Hoops':'Field Goal')+' ('+fmtDay(day)+')'})}
  for(const g of DG_G){const d2=new Date(TODAY()+'T12:00:00Z');for(let i=1;i<=FG_LB_BACK;i++){d2.setUTCDate(d2.getUTCDate()-1);const day=d2.toISOString().slice(0,10);if(day<DG_START)break;if(have[g+'|'+day])continue;
    const r=dgRank(g,day),pl=r.findIndex(x=>x.u===u);if(pl>=0&&lbHalf(pl,r.length))out.push({k:g+'|'+day,why:'top half in the daily '+dgNm(g)+' ('+fmtDay(day)+')'})}}
  for(const w of fcLbWeeks()){if(have['fc|'+w])continue;const r=fcPrizeRank(w),pl=r.findIndex(x=>x.u===u);if(pl>=0&&lbTopFc(pl,r.length))out.push({k:'fc|'+w,why:(FC_DAILY?'top 25% in 5 Card Draw (':'top half in 5 Card Draw (')+fcLabel(w)+')'})}
  try{if(bkTokDue(u)&&!have['bk'])out.push({k:'bk',why:'top half in the Bracket Challenge'})}catch(_){}
  try{cupRewards(u).tok.forEach(w=>{if(!have['cup|'+w])out.push({k:'cup|'+w,amt:CUP_TOK,why:'your school won its School Cup matchup (week '+w+')'})})}catch(_){}
  return out}
let lbtPend='';
function lbTokClaim(){if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks)return;
  let due=[];try{due=lbTokDue(ME.uid)}catch(_){return}if(!due.length)return;const sig=due.map(x=>x.k).join(',');if(sig===lbtPend)return;lbtPend=sig;
  const add={};due.forEach(x=>{add[x.k]=x.amt||LB_TOK});S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{lbt:Object.assign({},lbtOf(ME.uid),add)});
  upsert('picks/'+ME.uid,{lbt:add}).then(()=>{say(`+${due.reduce((a,x)=>a+(x.amt||LB_TOK),0)} tokens · ${due.length===1?due[0].why:due.length+' rewards'}`);render(true)},()=>{lbtPend=''})}
/* ---------- School Cup (v306) ----------
   Every logged-in player with a school earns points for it from free, skill-based games only (nothing that costs tokens):
   5 Card Draw (up to 50 a week: your hand's points against the best 5 players that week), Cup Pick 'em (+2 right, -1 wrong),
   the daily Field Goal / Hoops (up to 10 a day: 1 point per 4 score) and Ring Chaser wins (+2, against the AI or another school).
   No cap on total points. A school's weekly score = average of its top 10 active members (a school needs 3 active members to score).
   Every real game is a matchup between its two schools. Stored in picks/<uid>.cup = {pk:{gameId:'h'|'a'}, rc:{'YYYY-MM-DD':wins}}.
   Rewards once a week is final: CUP_TOK tokens for every active member of a winning school (picks/<uid>.lbt['cup|w']) and a Pro pack for the
   top scorer of both schools in a matchup (inv.fr.cup[w], opened from the Shop). */
const CUP_START=13,CUP_DAY0='2026-11-09',CUP_TOK=175,CUP_TOP=10,CUP_MIN=3,CUP_FC=50,CUP_PK_OK=2,CUP_PK_BAD=-1,CUP_FG=10,CUP_FG_DIV=4,CUP_RC=2,CUP_BACK=4;
const cupDoc=u=>((S.picks[u]||{}).cup)||{};
const cupSchool=u=>{const p=S.profiles[u];return (p&&p.school)||''};
let _cgA=null,_cg=null,_cwk=null;
function cupGames(){const A=(GAMES&&GAMES.games)||[];if(_cgA!==A||!_cg){_cgA=A;_cg={};A.forEach(g=>{(_cg[g.w]=_cg[g.w]||[]).push(g)});_cwk=Object.keys(_cg).map(Number).sort((a,b)=>a-b).map(w=>{const d=_cg[w].map(g=>g.d).sort();return{w,first:d[0],last:d[d.length-1]}})}return _cg}
const cupWeeks=()=>{cupGames();return _cwk};
const cupFirst=()=>{const W=cupWeeks();return Math.max(CUP_START,W.length?W[0].w:1)};
function cupWkOfDay(day){if(!day||day<CUP_DAY0)return null;const f=cupFirst();for(const x of cupWeeks())if(x.w>=f&&day<=x.last)return x.w;return null}
const cupWeekDone=w=>w>=cupFirst()&&fcWeekDone(w);
const _cb={};
function cupBest(w,n){const k=w+'|'+n+'|'+_rev;if(_cb[k]!=null)return _cb[k];const a=[];players().forEach(p=>{const x=p.mp&&fcPts(p,w);if(x)a.push(pts(x.stat))});a.sort((x,y)=>y-x);return _cb[k]=a.slice(0,n).reduce((s,v)=>s+v,0)}
/* football: your hand vs the best 5 that week. Basketball: each day's hand vs that day's best 5, added up and divided by the week's game days (so playing every day is worth the most) */
function cupFc(u,w){const sl=fcSlotsOf(w);let r=0,any=false;for(const s of sl){const hd=fcHand(u,s);if(!hd)continue;any=true;const b=cupBest(s,(hd.h||[]).length||5);if(b>0)r+=Math.max(0,Math.min(1,fcScore(u,s)/b))}return any?Math.round(r/sl.length*CUP_FC*10)/10:0}
function cupPk(u,w){let p=0,n=0;const P=cupDoc(u).pk||{};for(const g of (cupGames()[w]||[])){const k=P[gid(g)];if(!k)continue;n++;if(!gDone(g)||g.hs===g.as)continue;p+=((k==='h')===(g.hs>g.as))?CUP_PK_OK:CUP_PK_BAD}return{p,n}}
function cupFg(u,w){const h=fgRec(u).dh||{};let p=0,n=0;for(const day in h){if(cupWkOfDay(day)!==w)continue;n++;p+=Math.min(CUP_FG,Math.floor((+h[day].b||0)/CUP_FG_DIV))}return{p,n}}
function cupRcW(u,w){const r=cupDoc(u).rc||{};let n=0;for(const day in r)if(cupWkOfDay(day)===w)n+=+r[day]||0;return{p:n*CUP_RC,n}}
function cupPts(u,w){const f=cupFc(u,w),k=cupPk(u,w),g=cupFg(u,w),r=cupRcW(u,w);return{t:Math.round((f+k.p+g.p+r.p)*10)/10,act:!!(fcSlotsOf(w).some(s=>fcHand(u,s))||k.n||g.n||r.n),f,pk:k.p,fg:g.p,rc:r.p}}
const _cm={};
function cupBoard(w){const c=_cm[w];if(c&&Date.now()-c.at<2000)return c.v;const by={};
  Object.keys(S.picks).forEach(u=>{const sc=cupSchool(u);if(!sc)return;const pt=cupPts(u,w);if(!pt.act)return;(by[sc]=by[sc]||[]).push({u,t:pt.t})});
  const v={};Object.entries(by).forEach(([s,l])=>{l.sort((a,b)=>b.t-a.t||(a.u<b.u?-1:1));const top=l.slice(0,CUP_TOP),ok=l.length>=CUP_MIN;v[s]={s,n:l.length,l,ok,score:ok?Math.round(top.reduce((a,x)=>a+x.t,0)/top.length*10)/10:0}});
  _cm[w]={at:Date.now(),v};return v}
