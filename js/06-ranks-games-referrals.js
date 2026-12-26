/* v294: more reasons to come back. Each has its own time so "Mark all as read" clears it until it is new again. */
function ptAt(h){const d=TODAY();const z=new Date(d+'T12:00:00Z');const off=new Date(z.toLocaleString('en-US',{timeZone:'America/Los_Angeles'}));const diff=z-off;return new Date(d+'T'+String(h).padStart(2,'0')+':00:00Z').getTime()+diff}
function ptHour(){return new Date(new Date().toLocaleString('en-US',{timeZone:'America/Los_Angeles'})).getHours()}
function extraNotes(at){const out=[...safeAdmNote(at),...safePhNote(at)],day0=ptAt(0),gm=FG_SPORT==='bb'?'Hoops':'Field Goal';
  /* gifts */
  for(const x of giftsIn(ME.uid).map(safeGift))if((x.at||0)>at)out.push({c:'gift',t:x.at,k:'up',text:`${nm(x.from)} sent you ${x.a?x.a+' tokens':((ITEM[x.i]||{}).n||'an item')}${x.m?`: “${x.m}”`:''}`});
  /* prizes waiting */
  const pz=(typeof fgPrizes==='function'?fgPrizes(ME.uid).length+dgPrizes(ME.uid).length:0)+(typeof fcPrizes==='function'?fcPrizes(ME.uid).length:0)+(typeof cupPrizes==='function'?cupPrizes(ME.uid).length:0)+(typeof bkPrizes==='function'?bkPrizes(ME.uid).length:0);
  if(pz&&day0>at)out.push({c:'prize',t:day0,k:'up',text:`You placed on a leaderboard. ${pz} prize ${pz===1?'pack is':'packs are'} waiting in the Shop.`});
  /* v975: a friend joined with your invite (new invites only) */
  try{for(const x of refKids(ME.uid))if(x.v&&x.at>at){const sp=refSp(S.profiles[x.u]);out.push({c:'prize',t:x.at,k:'up',text:`${nm(x.u)} joined with your invite. You got ${refPayTxt(sp)} (open it in the ${sp===FG_SPORT?'':REF_SPN[sp]+' '}Shop).`})}}catch(_){}
  /* streak about to end (after 5 PM, not played today) */
  const sk=fgStreak(ME.uid),rec=strOf(ME.uid);
  if(sk>=2&&rec.last!==TODAY()&&ptHour()>=17&&ptAt(17)>at)out.push({c:'streak',t:ptAt(17),k:'dn',text:`Play any game today to keep your ${sk}-day streak going.`});
  /* games starting today you haven't picked (Pick 'em leagues) */
  if(myPKL().length){const pk=((S.picks[ME.uid]||{}).pkl)||{},todays=((GAMES&&GAMES.games)||[]).filter(g=>g.d===TODAY()&&!gDone(g)),miss=todays.filter(g=>!pk[gid(g)]).length;
    if(miss&&day0>at)out.push({c:'lock',t:day0+1,k:'dn',text:`${miss} ${miss===1?'game':'games'} you haven’t picked start today. Picks lock at kickoff.`})}
  /* 5 Card Draw hand not dealt yet this week */
  if(typeof fcHand==='function'&&!fcHand(ME.uid,fcCur())&&(!FC_DAILY||fcOpen(fcCur()))&&ptAt(9)>at&&ptHour()>=9)out.push({c:'lock',t:ptAt(9),k:'join',text:FC_DAILY?'Your 5 Card Draw hand for today isn’t dealt yet.':`Your 5 Card Draw hand for week ${CURW()} isn’t dealt yet.`});
  /* v311: game day for your school, and the Sunday recap */
  {const sc=(myProfile()||{}).school,gs=sc?((GAMES&&GAMES.games)||[]).filter(g=>g.d===TODAY()&&!gDone(g)&&(g.h===sc||g.a===sc)):[];
    if(gs.length&&day0>at)out.push({c:'gstart',t:day0+3,k:'join',text:`${sc} plays today${gs[0].time?' at '+gs[0].time:''}.`})}
  {const dow=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Los_Angeles'})).getDay();
    if(dow===0&&ptHour()>=17&&ptAt(17)>at)out.push({c:'recap',t:ptAt(17),k:'up',text:'Your week is wrapped. Open Varsity for your Sunday recap.'})}
  /* the new daily shop */
  if(day0>at){const ids=shopToday(),best=ids[0]&&ITEM[ids[0]];if(best)out.push({c:'shop',t:day0+2,k:'join',text:`Today’s shop: ${best.n} (${RAR[best.r].n}) and ${ids.length-1} more. New items every day.`})}
  return out}
/* players whose stats you get notified about */
function meKeys(){if(!ME.uid||!myProfile())return[];const s=new Set(meSides().map(p=>p.key));const m=meP();if(m)s.add(m.key);return[...s]}
function teamKeys(){const o={};for(const g of myGroups()){const ro=lineupOf(g.id,ME.uid);for(const k of Object.values(ro))if(k&&!o[k])o[k]=g.name}return o}
function statSig(p){const o={};(p.games||[]).forEach((x,i)=>{if(x)o[i+1]=Math.round(pts(x.stat)*10)/10});return o}
function statSnap(){const o={};for(const k of new Set([...meKeys(),...Object.keys(teamKeys())])){const p=pByKey(k);if(p)o[k]=statSig(p)}return o}

/* ---------- ranking summary for the logged-in player ---------- */
const rkNone=()=>UI.rank==='ovr'?'No overall yet':GAME_L==='Game'?'No game yet':'No game last week';
const rkBy=()=>UI.rank==='ovr'?'by overall':UI.rank==='prev'?(GAME_L==='Game'?'by last game':'by last week'):UI.rank==='pg'&&GAME_L==='Game'?'by points per game':'';
const rkLine=(info,me)=>{const c=info.section.pos;return c.rank?`#${fmtK(c.rank)} of ${fmtK(c.of)} ${posNm(me)}s in the section${rkBy()?' '+rkBy():''}`:rkNone()};
function myRanks(me){
  const a=agg(me,UI.scope);
  if(!a.n)return null;
  /* v974 (owner): Rating (OVR) ranks by the overall (only players who have one), and a player with no game last week (or no overall) gets rank 0 = 'No game' / 'No overall', not '#1 of 0' */
  const byO=UI.rank==='ovr',mv=x=>byO?ovrOf(x.p.key):metric(x.a),ra=aggR(me);
  const val=byO?ovrOf(me.key):metric(ra),has=byO?val>0:ra.n>0;
  const pool=(me.ext&&SECP[me.sec]?SECP[me.sec].list:players()).map(p=>({p,a:aggR(p)})).filter(x=>x.a.n>0&&(!byO||ovrOf(x.p.key)>0));
  const calc=l=>({rank:has?1+l.filter(x=>x.p.key!==me.key&&mv(x)>val).length:0,of:l.length});
  return{a,val,pool,mv,has,
    school:{all:calc(pool.filter(x=>x.p.school===me.school)),pos:calc(pool.filter(x=>x.p.school===me.school&&posK(x.p)===posK(me)))},
    section:{all:calc(pool),pos:calc(pool.filter(x=>posK(x.p)===posK(me)))},
    nat:natRanks(me,val,calc)};
}
/* v674 (owner): rank among every player in every section we have, not just the home section. null until all sections are loaded. */
let _nrk=null;
/* Dec 8 (owner: slow): the last result is kept in localStorage and shown at once while the sections load, then replaced by the fresh count */
const NRK_LS=()=>'vs-nrk-'+FG_SPORT;
function natRanks(me,val,calc){
  const ck=curSt('ALL')+'|'+me.key+'|'+UI.scope+'|'+UI.rank+'|'+val;
  if(!avReady()){try{const c=JSON.parse(localStorage.getItem(NRK_LS())||'{}')[ck];if(c&&Date.now()-c.t<7*864e5)return c.v}catch(_){}return null}
  const k=_apl_k()+'|'+ck;
  if(_nrk&&_nrk.k===k)return _nrk.v;
  const pool=allPl().map(p=>({p,a:aggR(p)})).filter(x=>x.a.n>0&&(UI.rank!=='ovr'||ovrOf(x.p.key)>0));
  const v={all:calc(pool),pos:calc(pool.filter(x=>posK(x.p)===posK(me)))};
  _nrk={k,v};
  try{const o=JSON.parse(localStorage.getItem(NRK_LS())||'{}');delete o[ck];const e=Object.entries(o).slice(-11);e.push([ck,{v,t:Date.now()}]);localStorage.setItem(NRK_LS(),JSON.stringify(Object.fromEntries(e)))}catch(_){}
  return v}


/* ---------- ui helpers ---------- */
let tt;
/* the pop-up (owner Dec 24: the white pill had to go): a scoreboard strip that drops in under the clock. A slanted end says what kind it is: gold = something you got or saved,
   red = it did not work, plain = a note. The first sentence is the headline, the rest sits under it. Tap or swipe up to clear it. In the draft room it stays above the Draft button (html.dx-on). */
const SAY_IC={win:'<path d="M4 12.5l5 5L20 6.5"/>',bad:'<path d="M12 4v10M12 19v.5"/>',note:'<path d="M12 10.5V20M12 4.5V5"/>',fire:'<path d="M12 21c-4 0-6.500-2.600-6.500-6.200C5.500 10.500 10 9 10 3c4 1.800 8.500 6.500 8.500 11.600C18.500 18.400 16 21 12 21z"/>'};
const sayKind=m=>/^loading|still loading|yet\. |view.only/i.test(m)?'note':/streak/i.test(m)&&!/lost|ended|broke/i.test(m)?'fire':/^(that|could|can.t|something)\b.*\b(not|didn.t|can.t|could|wrong|try again)\b|try again|went wrong|did not (save|send|work)|no longer|expired|error/i.test(m)?'bad':/^(\+\d|you got|welcome|opened|saved|sent|joined|copied|pick(s)? locked|parlay locked)|\b(locked in|is yours|it’s yours|unlocked|created|placed|listed|merged|posted|added|saved|copied|joined|sent|are on|you won)\b/i.test(m)&&!/^(you already|no |not )/i.test(m)?'win':'note';
function say(m,pos){const t=$('#toast');if(!t)return;m=String(m==null?'':m).trim();const k=sayKind(m),c=/^(.{3,70}?[.!?])\s+(\S.*)$/.exec(m)||/^(.{3,40}?) · (\S.*)$/.exec(m),a=c?c[1].replace(/\.$/,''):m.replace(/([^.])\.$/,'$1');
  t.className='k-'+k;t.innerHTML=`<i><svg viewBox="0 0 24 24" aria-hidden="true">${SAY_IC[k]}</svg></i><div><b>${esc(a)}</b>${c?`<span>${esc(c[2])}</span>`:''}</div>`;
  t.style.top='';if(pos==='top'){const h=document.querySelector('header.mast'),b=h?h.getBoundingClientRect().bottom:0;t.style.top=Math.max(12,Math.min(220,Math.round(b)+8))+'px'}
  t.hidden=false;void t.offsetWidth;t.classList.add('in');clearTimeout(tt);tt=setTimeout(sayOff,Math.min(5200,1900+m.length*38))}
function sayOff(){const t=$('#toast');clearTimeout(tt);if(!t||t.hidden)return;t.classList.remove('in');t.classList.add('out');tt=setTimeout(()=>{t.hidden=true},190)}
{const t=$('#toast');let y=null;if(t){t.addEventListener('click',sayOff);t.addEventListener('touchstart',e=>{y=e.touches[0].clientY},{passive:true});t.addEventListener('touchmove',e=>{if(y!=null&&y-e.touches[0].clientY>14){y=null;sayOff()}},{passive:true})}}
async function act(fn,ok){
  if(ME.mode==='offline'){libRetry();return false}
  if(ME.mode==='readonly'){say('You have view-only access. Ask the owner for contributor access.');return false}
  try{await fn();if(ok)say(ok);return true}
  catch(e){say(e&&e.code==='invalid_argument'?'You do not have permission to do that.':'That did not save. Try again.');return false}
}
const bigV=a=>f1(a.v);
const subV=a=>UI.rank==='prev'?(a.w?(GAME_L==='Game'?'last game':`week ${a.w} game`):'no games'):a.pg?`${a.n} ${a.n===1?'game':'games'}`:UI.scope!=='season'?(GAME_L==='Game'?'this game':'this week'):`${f1(a.n?a.v/a.n:0)} per game`;
const scopeSel=(id,off)=>`<label class="fld"><span>Scoring period</span><select id="${id}" data-act="scope" ${off?'disabled title="'+(GAME_L==='Game'?'Last game':'Last week')+' ranks by each player’s most recent game"':''}>${['season',...Array.from({length:MPW},(_,i)=>i+1)].map(v=>`<option value="${v}" ${String(UI.scope)===String(v)?'selected':''}>${v==='season'?'Season total':WKL(v)+(v===CURW()?' (current)':'')}</option>`).join('')}</select></label>`;
const rankSw=()=>`<div class="fld"><span>Rank by</span><div class="chips" role="group" aria-label="Rank by">${[['total','Total points'],...(GAME_L==='Game'?[['pg','Per game']]:[]),['prev',GAME_L==='Game'?'Last game':'Last week'],['ovr','Rating (OVR)']].filter(x=>x[0]!=='prev'||!secTot(vsec())).map(([v,l])=>`<button class="chip" data-act="rank" data-v="${v}" aria-pressed="${UI.rank===v}">${l}</button>`).join('')}</div></div>`;
/* v274 injuries (owner): name|school -> {until: last week he misses, or 99 for the season}. Shown as an OUT tag; no props while out. */
const INJ={"Khai Agbayani|Bishop's":{until:99,note:'Out for the season'},"Jackson Binn|Bishop's":{until:13,note:'Out for week 13'},"Ryan O'Donovan|Bishop's":{until:13,note:'Out for week 13'},"Cooper Armstrong|Bishop's":{until:13,note:'Out for week 13'}};
const injOf=(p,w)=>{const x=p&&INJ[p.name+'|'+p.school];return x&&(w==null?CURW()+1:w)<=x.until?x:null};
const injTag=p=>{const x=injOf(p,Math.max(CURW(),CURW()+1));return x?`<span class="vt inj" title="${esc(x.note)}">OUT</span>`:''};
const vtag=(p,a)=>injTag(p)+(p.mp?(p.tw?'<span class="vt tw">'+(p.pos==='DEF'?'2-way · D':'2-way · O')+'</span>':''):p.sample?'':(a.unv?'<span class="vt un">unverified</span>':''));
const trTag=p=>{if(UI.scope!=='season')return'';const t=trend(p);return t&&f1(Math.abs(t.d))!=='0.0'?`<em class="tr ${t.d>=0?'up':'dn'}" title="Last game compared with the earlier average">${t.d>=0?'▲':'▼'} ${f1(Math.abs(t.d))}</em>`:''};



/* ---------- projections ----------
   Next game projection for every player: a recency-weighted average of each stat (recent games count more),
   adjusted for the opponent. Opponent strength comes from window.VARSITY_OPP when it has been imported:
   points allowed per game (offense, kickers) or points scored per game (defense) against the section average. */
const GAMES=window.VARSITY_GAMES||null;
/* opponent strength and each team's next game, worked out from the game list */
const OPP=(()=>{
  if(!GAMES||!GAMES.games)return null;
  const teams={},today=TODAY(),next={};
  const add=(n,pf,pa)=>{const x=teams[n]||(teams[n]={pf:0,pa:0,g:0});x.pf+=pf;x.pa+=pa;x.g++};
  GAMES.games.forEach(g=>{if(g.hs!=null&&g.as!=null){add(g.h,g.hs,g.as);add(g.a,g.as,g.hs)}});
  let tp=0,tg=0;Object.values(teams).forEach(x=>{tp+=x.pf;tg+=x.g});
  const avg=tg?tp/tg:21;
  Object.values(teams).forEach(x=>{x.pf=x.g?x.pf/x.g:avg;x.pa=x.g?x.pa/x.g:avg});
  GAMES.games.filter(g=>g.hs==null&&g.d>=today).sort((a,b)=>a.d<b.d?-1:1).forEach(g=>{
    if(!next[g.h])next[g.h]={opp:g.a,date:fmtDate(g.d),home:true,w:g.w};
    if(!next[g.a])next[g.a]={opp:g.h,date:fmtDate(g.d),home:false,w:g.w};
  });
  /* a team with no game left this season is out: no projection */
  if(Object.keys(next).length)Object.keys(teams).forEach(n=>{if(!next[n])next[n]=null});   /* only once upcoming games are listed */
  return{teams,avg,next:new Proxy(next,{get:(o,k)=>k in o?o[k]:undefined})};
})();
function fmtDate(d,raw){if(!d)return'';if(!raw){try{const t=TODAY();if(d===t)return'Today';if(d===addDay(t,1))return'Tomorrow';if(d===addDay(t,-1))return'Yesterday'}catch(e){}}const x=new Date(d+'T12:00:00');return x.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
const nextWeek=()=>Math.min(WEEKS,CURW());
let _pj={},_pjK='';
function oppInfo(school){
  if(!OPP||!OPP.next)return null;
  const n=OPP.next[school];if(n===undefined)return null;if(!n)return {bye:true};
  const d=(OPP.teams||{})[n.opp]||null;
  return {opp:n.opp,date:n.date,home:n.home,w:n.w,def:d};
}
/* aw (v981): the projection as it stood at the start of week aw (games before it only, no opponent or bye), so it never changes later (bench fill, afVal) */
function proj(p,aw){
  const k=nextWeek()+'|'+UI.scope;if(_pjK!==k){_pj={};_pjK=k}
  const ck=aw?aw+'|'+p.key:p.key;if(_pj[ck])return _pj[ck];
  const cw=aw||nextWeek(),gs=p.games.map((g,i)=>g&&i+1<cw?{w:i+1,s:g.stat}:null).filter(Boolean);
  if(!gs.length)return _pj[ck]={pts:0,n:0,stat:null,f:1,info:aw||p.ext?null:oppInfo(p.school)};
  let wsum=0;const st=blank();
  gs.forEach(g=>{const w=Math.pow(.82,cw-1-g.w);wsum+=w;KEYS.forEach(k=>{st[k]+=(g.s[k]||0)*w})});
  KEYS.forEach(k=>{st[k]=st[k]/wsum});
  /* a small pull toward the season average keeps one huge game from taking over */
  const base=pts(st);
  const info=aw||p.ext?null:oppInfo(p.school);let f=1;
  if(info&&info.def&&OPP.avg){
    if(p.pos==='DEF'){f=Math.pow((info.def.pf||OPP.avg)/OPP.avg,.35)}
    else{f=Math.pow((info.def.pa||OPP.avg)/OPP.avg,.6)}
    f=Math.max(.72,Math.min(1.32,f));
  }
  const ps={};KEYS.forEach(k=>{ps[k]=st[k]*(p.pos==='DEF'||k.startsWith('x')||k.startsWith('fg')?Math.sqrt(f):f)});
  const shrink=Math.sqrt(Math.min(1,gs.length/4));   /* one or two big games shouldn't make someone a top projection */
  const out={pts:info&&info.bye?0:Math.round(base*f*shrink*10)/10,n:gs.length,stat:ps,f,info,base:Math.round(base*10)/10};
  return _pj[ck]=out;
}
function projLine(p){
  const j=proj(p);if(!j.n)return 'No games yet';
  if(j.info&&j.info.bye)return 'No game this week';
  const r=v=>Math.round(v);const s=j.stat;
  if(p.pos==='QB')return `${fmtK(r(s.passYd))} pass yds · ${(s.passTD).toFixed(1)} TD · ${fmtK(r(s.rushYd))} rush yds`;
  if(p.pos==='RB')return `${fmtK(r(s.rushYd))} rush yds · ${(s.rushTD+s.recTD).toFixed(1)} TD · ${s.rec.toFixed(1)} rec`;
  if(p.pos==='WR'||p.pos==='TE')return `${s.rec.toFixed(1)} rec · ${fmtK(r(s.recYd))} yds · ${s.recTD.toFixed(1)} TD`;
  if(p.pos==='K')return `${s.xpm.toFixed(1)} PAT · ${s.fgm.toFixed(1)} FG`;
  return `${s.tkl.toFixed(1)} tkl · ${s.sack.toFixed(1)} sack`;
}
function projTag(p){
  const j=proj(p);if(!j.info||j.info.bye||!j.info.opp)return '';
  const g=j.f>=1.05?'up':j.f<=.95?'dn':'';
  return `<span class="pj-vs ${g}" title="Opponent adjustment ×${j.f.toFixed(2)}">vs ${esc(j.info.opp)}${g==='up'?' ▲':g==='dn'?' ▼':''}</span>`;
}


/* ---------- games: weekly matchups, past weeks and playoff brackets ---------- */
UI.gw=null;UI.gschool='ALL';UI.gdiv=null;UI.gtab='sched';UI.pk={};UI.at={};
const tlk=n=>n&&SD_SCHOOLS.includes(n)?`<button class="tlk${CH(n)}" data-act="team" data-t="${esc(n)}">${esc(n)}</button>`:esc(n||'TBD');
function gameCard(g,opts={}){
  const done=g.hs!=null&&g.as!=null,hw=done&&(g.fw?g.fw==='h':g.hs>g.as),aw=done&&(g.fw?g.fw==='a':g.as>g.hs);
  const side=(n,s,win,seed)=>`<div class="gm-t${CH(n)} ${win?'win':''} ${done&&!win?'lose':''}">${slogo(n,26)}<b>${seed?`<small class="gm-seed">${seed}</small>`:''}${tlk(n)}</b><span class="gm-s">${done?s:''}</span></div>`;
  const tag=g.k==='P'?'<span class="gm-k p">Playoffs</span>':g.k==='L'?'<span class="gm-k">League</span>':'';
  return `<article class="gm ${opts.mine?'mine':''}">
    <div class="gm-h"><span>${done?'Final':esc(fmtDate(g.d)+(g.time?' · '+g.time:''))}</span>${tag}</div>
    ${side(g.a,g.as,aw,g.sa)}${side(g.h,g.hs,hw,g.sh)}
    ${g.r?`<div class="gm-f">${esc(g.r)}</div>`:''}
  </article>`;
}
/* the round being played now: the first round whose games are today or later (v259). The bracket opens scrolled to it. */
function brCur(b){const t=TODAY(),i=b.rounds.findIndex(r=>r.games.some(g=>g.d&&g.d>=t));return i<0?b.rounds.length-1:i}
function bracketHTML(b){const cur=brCur(b),d0=((b.rounds[cur]||{}).games||[{}])[0].d,soon=d0&&(new Date(d0+'T12:00:00Z')-new Date(TODAY()+'T12:00:00Z'))<=7*864e5&&d0>=TODAY();
  return `<div class="br" style="--cols:${b.rounds.length}">${b.rounds.map((r,ri)=>`<div class="br-col${ri===cur?' cur'+(soon?' now':''):''}"><h4>${esc(r.name)}</h4><div class="br-games" style="--gap:${Math.pow(2,ri)*10}px">${r.games.map(g=>gameCard(g)).join('')}</div></div>`).join('')}</div>`;
}
/* v568 (owner): basketball's Games tab goes by DAY, newest scores first. Chips: Upcoming, then every day with games up to today, latest first;
   it opens on the most recent day that has final scores. */
UI.gday=null;
function viewSchedDays(head){
  const gs=(GAMES&&GAMES.games)||[];if(!gs.length)return head+`<p class="empty">${esc(cfgTxt('empty_games','The schedule and scores are being loaded. Check back soon.'))}</p>`;
  const today=TODAY(),mine=(myProfile()||{}).school,schools=[...new Set(gs.flatMap(g=>[g.h,g.a]))].filter(n=>SD_SCHOOLS.includes(n)).sort();
  const fl=UI.gschool!=='ALL'?gs.filter(g=>g.h===UI.gschool||g.a===UI.gschool):gs;
  const past=[...new Set(fl.filter(g=>g.d<=today).map(g=>g.d))].sort().reverse(),lastScored=[...past].find(d=>fl.some(g=>g.d===d&&gDone(g)));
  if(UI.gdayAt!==today){UI.gdayAt=today;UI.gday=null}   /* v581 (owner): the Games tab opens on TODAY, never yesterday's games */
  const sel=UI.gday==='up'||past.includes(UI.gday)?UI.gday:(past.includes(today)?today:'up');
  const dl=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
  const tabs=`<div class="t2-wks gm-wks" role="group" aria-label="Day"><button type="button" data-act="gday" data-v="up" aria-pressed="${sel==='up'}">Upcoming</button>${past.map(d=>`<button type="button" data-act="gday" data-v="${d}" aria-pressed="${sel===d}">${esc(dl(d))}</button>`).join('')}</div>`,st=t2Starters();
  const srt=(a,b)=>{const m=(b.h===mine||b.a===mine)-(a.h===mine||a.a===mine);if(m)return m;const x=a.t||'',y=b.t||'';return x<y?-1:x>y?1:a.h.localeCompare(b.h)};
  const card=g=>t2SD(g,st,mine);
  let body;
  if(sel==='up'){const up=fl.filter(g=>g.d>today),days=[...new Set(up.map(g=>g.d))].sort().slice(0,7),l=up.filter(g=>days.includes(g.d)).sort(srt);
    body=days.length?t2Days(l,g=>g.d,card,st)+(new Set(up.map(g=>g.d)).size>7?'<p class="t2-note">Showing the next 7 days with games.</p>':''):'<p class="empty">No upcoming games.</p>';
    body=`<div class="t2-row2">${t2Sel('gschool',schools,UI.gschool,'All schools','School')}${t2Leg(l,st)}</div>`+body}
  else{const l=fl.filter(g=>g.d===sel).sort((a,b)=>(gDone(b)-gDone(a))||srt(a,b));
    body=`<div class="t2-row2">${t2Sel('gschool',schools,UI.gschool,'All schools','School')}${t2Leg(l,st)}</div>`+t2Days(l,g=>g.d,card,st)}
  return head+tabs+body;
}
function viewSched(head){
  if(GAME_L==='Game')return viewSchedDays(head);
  if(!GAMES||!GAMES.games||!GAMES.games.length)return head+`<p class="empty">${esc(cfgTxt('empty_games','The schedule and scores are being loaded. Check back soon.'))}</p>`;
  const gs=GAMES.games,weeks=[...new Set(gs.map(g=>g.w))].sort((a,b)=>a-b);
  const today=TODAY();
  const cur=(gs.filter(g=>g.d>=today).sort((a,b)=>a.d<b.d?-1:1)[0]||{}).w||weeks[weeks.length-1];
  const w=UI.gw===null?cur:UI.gw;
  const brs=GAMES.brackets||[];
  const schools=[...new Set(gs.flatMap(g=>[g.h,g.a]))].filter(n=>SD_SCHOOLS.includes(n)).sort();
  const pr=myProfile(),mine=pr&&pr.school,st=t2Starters();
  const tabs=`<div class="chips gm-wks" role="group" aria-label="Week">${weeks.map(x=>`<button class="chip" data-act="gweek" data-w="${x}" aria-pressed="${x===w&&UI.gw!=='P'}">${WKL(x,1)}${x===cur?' •':''}</button>`).join('')}${brs.length?`<button class="chip" data-act="gweek" data-w="P" aria-pressed="${UI.gw==='P'}">Playoffs</button>`:''}</div>`;
  if(UI.gw==='P'){
    const d=brs.find(b=>b.div===UI.gdiv)||brs[0];
    return head+`<div class="tools">${tabs}</div>
      <div class="chips gm-divs gpl" role="group" aria-label="Division">${brs.map(b=>`<button class="chip" data-act="gdiv" data-v="${esc(b.div)}" aria-pressed="${b===d}">${esc(b.div)}</button>`).join('')}</div>
      <section class="card"><div class="qh"><h3>${esc(d.div)}</h3><span class="muted">${esc(GAMES.bracketName||'Playoffs')}</span></div>${bracketHTML(d)}</section>`;
  }
  let list=gs.filter(g=>g.w===w);
  if(UI.gschool!=='ALL')list=list.filter(g=>g.h===UI.gschool||g.a===UI.gschool);
  list.sort((a,b)=>((b.h===mine||b.a===mine)-(a.h===mine||a.a===mine))||(a.d<b.d?-1:a.d>b.d?1:0)||a.h.localeCompare(b.h));
  /* step 2: week strip newest first, then the week's games grouped by day */
  const wk=`<div class="t2-wks gm-wks" role="group" aria-label="Week">${brs.length?`<button type="button" data-act="gweek" data-w="P" aria-pressed="${UI.gw==='P'}">Playoffs</button>`:''}${[...weeks].reverse().map(x=>`<button type="button" data-act="gweek" data-w="${x}" aria-pressed="${x===w&&UI.gw!=='P'}">${WKL(x)}</button>`).join('')}</div>`;
  return head+wk+`<div class="t2-row2">${t2Sel('gschool',schools,UI.gschool,'All schools','School')}${t2Leg(list,st)}</div>`+(list.length?t2Days(list,g=>g.d,g=>t2SD(g,st,mine),st):'<p class="empty">No games this week.</p>');
}


/* ---------- games: schedule and standings, and picks ---------- */
const gid=g=>g.w+'|'+g.h+'|'+g.a;
const gDone=g=>g.hs!=null&&g.as!=null;
/* v713 (owner): a forfeit keeps the on-field score (player stats still count) but the record goes to the forfeit winner: g.fw='h'|'a'. fRes = 1 win / -1 loss / 0 = use the score. */
const fRes=(g,home)=>g.fw?((g.fw==='h')===home?1:-1):0;
const TOK0=200;   /* v358 (owner): everyone starts with 200 (was 100). Balances are worked out from this, so existing accounts got the extra 100 too */
/* v558 (owner): invite link. Everyone has a link <site>/?ref=<8 letters of their id>. A new account that signs up through it and finishes its profile gets
   REF_PAY tokens, and so does the person who invited them. It is stored on the new person's PROFILE (profiles/<uid>.ref={by,at}), which both apps share, so
   the tokens show in football and basketball. Balances are worked out from the profiles (like gifts): bank() and earned() add refBonus(). Only the first REF_MAX
   friends pay out, so a pile of fake accounts can't run up the token leaderboard.
   v975 (owner): NEW invites (ref.v=2, written from v975 on) pay REF_PAY2 tokens to both people and give each one a Player + Team pack (REF_PK), with no
   friend limit. Old refs (no v) keep exactly REF_PAY with the old first-REF_MAX rule (counted among old refs only, so nobody already paid changes).
   The packs are worked out like prize packs: refPacks(u) lists them, inv.fr.ref={<id>:1} marks opened ones, so each app (football / basketball keep
   their own picks) gives one pack per invite side, once. Only brand-new accounts (REF_NEW_MS) can be referred, never yourself.
   v980 (owner): the pack is paid ONLY in the sport the invite was shared from. The link carries sp=fb|bb, refClaim saves it as ref.sp, and both people's
   packs show only in that sport's app (tokens are unchanged: 1,000 each, in both apps). v2 invites saved before v980 have no sp: they belong to the sport
   the new person signed up in (profiles.joined, football if unknown), and a pack already opened in the OTHER sport counts as that person's pack, so it is
   never paid twice (refOther reads your own other-sport doc; until it has loaded, those older packs stay hidden). Nothing is taken back. */
const REF_PAY=500,REF_MAX=25,REF_NEW_MS=3*864e5,REF_PAY2=1000,REF_PK='cards';
const refCode=u=>String(u||'').replace(/-/g,'').slice(0,8).toLowerCase();
const refLink=()=>(FG_SPORT==='bb'?SITE_URL:WEB_HOME)+'?ref='+refCode(ME.uid)+'&sp='+FG_SPORT;   /* v980: the sport rides along (sp), and a basketball invite opens the basketball app */
/* v975: league and Pick 'em invite texts carry your invite code too, so a friend new to Varsity who signs up from them counts as your invite */
const refOn=()=>!!ME.uid&&!['guest','readonly','offline'].includes(ME.mode)&&!VA;
const refQ=()=>refOn()?'?ref='+refCode(ME.uid)+'&sp='+FG_SPORT:'';
const refTail=()=>refQ()?`\n\nNew to Varsity? Sign up from this link and we both get ${refPayTxt()}.`:'';
function refFind(code){code=String(code||'').toLowerCase();if(!/^[0-9a-f]{8}$/.test(code))return null;for(const u of Object.keys(S.profiles||{}))if(refCode(u)===code)return u;return null}
const refOk=(f,p)=>!!(p&&p.ref&&p.ref.by&&p.ref.by!==f&&S.profiles[p.ref.by]);
const refV2=p=>+((p&&p.ref)||{}).v===2;
var _rf={at:0,m:{}};
function refBuild(){if(Date.now()-_rf.at<1500)return;const m={};for(const [f,p] of Object.entries(S.profiles||{}))if(refOk(f,p))(m[p.ref.by]=m[p.ref.by]||[]).push({u:f,at:+p.ref.at||0,v:refV2(p)?2:0});for(const k in m)m[k].sort((a,b)=>a.at-b.at||(a.u<b.u?-1:1));_rf={at:Date.now(),m}}
/* the friends that pay out: the first REF_MAX old invites, plus every new (v2) invite */
const refKids=u=>{refBuild();const l=_rf.m[u]||[];return l.filter(x=>!x.v).slice(0,REF_MAX).concat(l.filter(x=>x.v))};
const refAmt=x=>x.v?REF_PAY2:REF_PAY;
function refBonus(u){const p=S.profiles[u];let t=0;for(const x of refKids(u))t+=refAmt(x);if(refOk(u,p)){const me=refKids(p.ref.by).find(x=>x.u===u);if(me)t+=refAmt(me)}return t}
/* Player + Team packs owed for new invites: 'k:<friend uid>' per friend you invited, 'me' if you joined with a new invite */
const REF_SPN={fb:'football',bb:'basketball'};
const refHasSp=p=>{const s=((p&&p.ref)||{}).sp;return s==='fb'||s==='bb'};
/* the sport whose app pays this invite's packs; p = the NEW person's profile */
const refSp=p=>refHasSp(p)?p.ref.sp:(p&&p.joined==='bb')?'bb':'fb';
/* your own invite packs already opened in the other sport (pre-v980 invites only); st: 0 not asked, 1 loading, 2 loaded, 3 failed (retry after a minute) */
var _rfo={u:'',st:0,at:0,cl:{}};
function refOther(){const u=ME.uid;if(!u||!SB)return;if(_rfo.u===u&&(_rfo.st===1||_rfo.st===2||_rfo.st===3&&Date.now()-_rfo.at<6e4))return;
  _rfo={u,st:1,at:Date.now(),cl:{}};
  Promise.resolve(SB.from('docs').select('data').eq('coll',FG_SPORT==='bb'?'picks':'bb_picks').eq('id',u).maybeSingle()).then(r=>{if(_rfo.u!==u)return;
    if(!r||r.error){_rfo={u,st:3,at:Date.now(),cl:{}};return}
    const d=r.data&&r.data.data,cl=Object.assign({},(((d&&d.inv)||{}).fr||{}).ref);_rfo={u,st:2,at:Date.now(),cl};if(refPacks(u).length)render(true)},()=>{if(_rfo.u===u)_rfo={u,st:3,at:Date.now(),cl:{}}})}
const refOtherOk=(u,id)=>{if(u!==ME.uid)return false;refOther();return _rfo.u===u&&_rfo.st===2&&!_rfo.cl[id]};
function refPacks(u){if(!u)return[];try{const cl=((invOf(u).fr||{}).ref)||{},p=S.profiles[u],out=refKids(u).filter(x=>x.v).map(x=>({id:'k:'+x.u,u:x.u,type:REF_PK,rp:S.profiles[x.u]}));
  if(refOk(u,p)&&refV2(p))out.unshift({id:'me',u:p.ref.by,type:REF_PK,rp:p});
  return out.filter(x=>!cl[x.id]&&PACKS[x.type]&&refSp(x.rp)===FG_SPORT&&(refHasSp(x.rp)||refOtherOk(u,x.id))).map(({rp,...x})=>x)}catch(_){return[]}}
const refPayTxt=(sp=FG_SPORT)=>`${REF_PAY2.toLocaleString()} tokens and a ${PACKS[REF_PK].n} (${REF_SPN[sp]||REF_SPN.fb})`;
let refPend=false;
function refClaim(){
  if(refPend||!ME.uid||ME.mode!=='live'||VA||!S.loaded.profiles)return;let c='';try{c=localStorage.getItem('vs-ref')||''}catch(_){}if(!c)return;
  const p=myProfile();if(!p||typeof mustSetup==='function'&&mustSetup())return;   /* wait until the profile step is done */
  const done=()=>{try{localStorage.removeItem('vs-ref');localStorage.removeItem('vs-ref-sp')}catch(_){}};
  if(p.ref){done();return}
  const by=refFind(c);if(!by||by===ME.uid||!(ME.created&&Date.now()-ME.created<REF_NEW_MS)){done();return}   /* only brand-new accounts, only real inviters (v975: no friend limit for new invites) */
  let sp='';try{sp=localStorage.getItem('vs-ref-sp')||''}catch(_){}if(sp!=='fb'&&sp!=='bb')sp=FG_SPORT;   /* v980: the sport the invite was shared from */
  refPend=true;const r={by,at:NOW(),v:2,sp};
  S.profiles[ME.uid]=Object.assign({},p,{ref:r});_rf.at=0;
  upsert('profiles/'+ME.uid,{ref:r}).then(()=>{done();say(`${nm(by)} invited you: +${REF_PAY2.toLocaleString()} tokens and a ${PACKS[REF_PK].n} (in the ${sp===FG_SPORT?'':REF_SPN[sp]+' '}Shop)`);render(true)},()=>{refPend=false;S.profiles[ME.uid]=p;_rf.at=0})}
function refShare(){const m=`Join me on Varsity, the free fantasy game for high school sports. Sign up with my link and we both get ${refPayTxt()}: ${refLink()}`;
  if(navigator.share){navigator.share({title:'Varsity',text:m}).catch(()=>{});return}
  if(/iPhone|iPad|iPod|Android|Macintosh|Mac OS X/i.test(navigator.userAgent)){location.href='sms:?&body='+encodeURIComponent(m);return}
  copyText(m,'Invite message copied. Paste it into a text.')}
function refCard(){if(!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline')return '';const k=refKids(ME.uid),got=k.reduce((a,x)=>a+refAmt(x),0);
  return `<div class="refc"><div class="refc-h"><b>Invite friends</b><em>+${REF_PAY2.toLocaleString()} and a pack</em></div><p>Every friend who signs up with your link gets <b>${refPayTxt()}</b>, and so do you. Invite as many as you want.${k.length?` ${k.length} ${k.length===1?'friend has':'friends have'} joined (+${got.toLocaleString()} tokens).`:''}</p>
    <div class="refc-l"><code id="ref-link">${esc(refLink().replace(/^https?:\/\//,''))}</code><button type="button" class="btn sm" data-act="refCopy">Copy</button></div>
    <button type="button" class="btn refc-s" data-act="refShare">Share my invite link</button></div>`}
/* Invite card right under the profile on Me (owner, Dec 8: "invite players for rewards need to be louder"): what you have earned so far, what each
   friend is worth, and Share as the screen's one gold button. */
function refBanner(){if(!refOn()||!cfgOn('invite_card'))return '';const k=refKids(ME.uid),got=k.reduce((a,x)=>a+refAmt(x),0),n=k.length;
  return `<section class="inv6" aria-label="Invite friends"><div class="inv6-art" aria-hidden="true">${lkArt(REF_PK,PACKS[REF_PK].c,'cards')}</div><div class="inv6-tx">${n?`<b>You've earned ${got.toLocaleString()} tokens</b><small>from ${n} ${n===1?'friend':'friends'} so far. Every new friend gets you both ${refPayTxt()}.</small>`:`<b>${REF_PAY2.toLocaleString()} tokens per friend</b><small>${esc(cfgTxt('invite_line','Invite friends. When one signs up with your link, you both get '+refPayTxt()+'.'))}</small>`}</div>
    <div class="inv6-acts"><button type="button" class="inv6-go" data-act="refShare">Share invite link</button><button type="button" class="inv6-cp" data-act="refCopy">Copy link</button></div></section>`}
/* Rewarded sponsor spots: watch a short sponsor message, earn tokens. Sponsors are plain data below (no ad network, no tracking).
   Swap the placeholder for a real sponsor: name, a line, an optional image and an optional link. */
const ADS={reward:20,perDay:5,secs:10,sponsors:[{name:'FOGO',line:'Face-off timing and leaderboards.',video:'ads/fogo.mp4',img:'',url:''}]};   /* video: a short mp4 in ads/; the Collect button unlocks when it ends */
const adDay=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const adOf=u=>((S.picks[u]||{}).ad)||{};
const adLeft=u=>Math.max(0,ADS.perDay-(adOf(u).d===adDay()?+adOf(u).n||0:0));
const adBonus=u=>+adOf(u).t||0;
/* odds: an Elo rating for every team from this season's finals, no home-field edge (v536, owner), and a 7% house cut */
let _rt=null,_rtN=-1;
function ratings(){
  const gs=(GAMES&&GAMES.games)||[];if(_rt&&_rtN===gs.length)return _rt;
  const r={},R=n=>r[n]===undefined?1500:r[n];
  gs.filter(gDone).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0).forEach(g=>{
    const rh=R(g.h),ra=R(g.a),e=1/(1+Math.pow(10,(ra-rh)/400)),sc=g.hs>g.as?1:g.hs<g.as?0:.5,m=Math.abs(g.hs-g.as),k=26*Math.min(2.6,1+Math.log(m+1)/2.2);
    r[g.h]=rh+k*(sc-e);r[g.a]=ra+k*((1-sc)-(1-e))});
  _rt=r;_rtN=gs.length;return r;
}
