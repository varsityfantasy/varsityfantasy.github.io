/* v283: winning the playoffs gets a celebration: trophy drop, confetti and fireworks in gold, the school's logo. Tap to close (auto after 6 s). */
function simChamp(school,W,L,line){
  document.querySelector('.champ')&&document.querySelector('.champ').remove();
  const o=document.createElement('div');o.className='champ';o.setAttribute('role','dialog');o.setAttribute('aria-label',school+' won the championship');
  const cols=['#FFC23D','#FFE08A','#ffffff','#2F6BFF','#3DDC84','#FF4F6D'];let conf='';
  for(let i=0;i<70;i++){const x=Math.random()*100,d=(1.8+Math.random()*2.2).toFixed(2),dl=(Math.random()*1.2).toFixed(2),r=Math.round(Math.random()*720-360),w=6+Math.random()*7;
    conf+=`<i style="left:${x}%;width:${w.toFixed(0)}px;height:${(w*.45).toFixed(0)}px;background:${cols[i%cols.length]};animation-duration:${d}s;animation-delay:${dl}s;--r:${r}deg"></i>`}
  let fw='';for(let i=0;i<5;i++){const x=10+Math.random()*80,y=10+Math.random()*35,dl=(.3+i*.5).toFixed(2);fw+=`<b class="champ-fw" style="left:${x}%;top:${y}%;animation-delay:${dl}s;--c:${cols[i%cols.length]}"></b>`}
  o.innerHTML=`<div class="champ-rays"></div>${fw}<div class="champ-conf">${conf}</div><div class="champ-in"><div class="champ-tr"></div><div class="champ-logo">${slogo(school,64)}</div><h2>Champions!</h2><p>${line?esc(line):`${esc(school)} · ${W}-${L} · won the playoffs`}</p><small>Tap to close</small></div>`;
  document.body.appendChild(o);try{navigator.vibrate&&navigator.vibrate([60,40,60,40,160])}catch(_){}
  const close=()=>{o.classList.add('out');setTimeout(()=>o.remove(),350)};o.addEventListener('click',close);setTimeout(()=>{if(o.isConnected)close()},6500);
}
function simSeasonHTML(m){
  const s=m.season,sp=Math.round(s.bonus*10)/10;
  const verdict=s.title?'League champions':s.qual?'Lost in the '+s.out.toLowerCase():'Missed the playoffs';
  const row=(lab,opp,a,b,win)=>`<div class="bt-r ${win?'won':'lost'}"><b>${lab}${esc(opp)}</b><small class="muted">${win?'W':'L'} ${a}-${b}</small></div>`;
  return `<section class="card sim-season"><div class="qh"><h3>${slogo(s.school,26)} ${esc(s.school)} season</h3></div>
    <div class="btns" style="margin:4px 0 10px"><button class="btn" data-act="simStart">Build another team</button></div>   <!-- v614 (owner): at the top of the season record -->
    <div class="fc-bar"><div><small>Record</small><b>${s.W}-${s.L}</b></div><div><small>Points</small><b>${s.PF}-${s.PA}</b></div><div><small>Result</small><b style="font-size:1rem;line-height:1.2">${verdict}</b></div></div>
    <p class="muted">Your drafted team gives ${esc(s.school)} ${sp>=0?'+':''}${f1(sp)} points per game on top of their real rating. Ten regular-season games: their real schedule, with any open weeks filled by similar teams, simulated from team ratings.</p>
    ${s.games.map(g=>row(WKL(g.w,1)+' · '+(g.home?'vs ':'at '),g.opp,g.a,g.b,g.win)).join('')}
    ${s.po.length?`<div class="qh" style="margin-top:12px"><h3>Playoffs</h3></div>${s.po.map(p=>row(p.round+' · vs ',p.opp,p.a,p.b,p.win)).join('')}`:''}
</section>`;
}
function simPickHTML(m){
  const list=simSchools(),q=(UI.simQ||'').trim().toLowerCase(),sel=UI.simSel||'';   /* search text and the chosen school live in UI, so a background redraw can't wipe them */
  return `<section class="card"><div class="qh"><h3>Choose your school</h3></div><p class="muted">Pick a team to play as. Your drafted players boost that school, and then the season is simulated using their real schedule.</p>
    <input class="bt-amt" style="width:100%;border-radius:12px;margin:8px 0" id="sim-q" type="search" placeholder="Search schools" autocomplete="off" aria-label="Search schools" value="${esc(UI.simQ||'')}">
    <div class="sim-sch">${list.map((n,i)=>`<button class="sim-sc" data-act="simPick" data-s="${esc(n)}" data-n="${esc(n.toLowerCase())}" aria-pressed="${n===sel}"${q&&!n.toLowerCase().includes(q)?' hidden':''}>${slogo(n,26)}<span>${esc(n)}</span><small class="muted">#${i+1}</small></button>`).join('')}</div>
    <div class="btns sim-gobar"><button class="btn ghost" data-act="simBack">Back</button><button class="btn sim-go2" id="sim-go2" data-act="simGoPick" ${sel?`data-s="${esc(sel)}"`:'disabled'}>${sel?'▶ Play as '+esc(sel):'Tap a school to choose it'}</button></div></section>`;
}
function viewSim(){
  const m=UI.sim,my=ME.uid?simRec(ME.uid):{},can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const head=`<div class="head"><h2>10-0</h2><p>Draw a full 12-player team and swap players with ${SIM_RESPINS} respins per side.</p></div>`;
  const myBest=(my.bppg||my.best)?`<div class="fc-bar" style="grid-template-columns:repeat(2,1fr)"><div><small>Your best team</small><b>${my.bppg?f1(my.bppg)+'<u class="ppg-u">PPG</u>':'Build one to rank'}</b></div><div><small>Teams built</small><b>${my.runs||1}</b></div></div>`:'';
  const rows=Object.keys(S.picks).map(u=>({u,b:+simRec(u).bppg||0})).filter(x=>x.b>0).sort((a,b)=>b.b-a.b).map(x=>({u:x.u,v:f1(x.b)+' PPG'}));
  const board=mgBoard('Best teams · points per game',rows);
  if(!m&&dgMode('sim')==='daily')return head+dgCard('sim');
  if(!m)return head+`<section class="card fc-hero">${mgHd('sim','10-0')}${dgSeg('sim')}${myBest}${SIM_SLOTS.every(sl=>simPool(sl,new Set()).length)?'<div class="fc-deal"><button class="btn" data-act="simStart">Deal my team</button></div>':'<p class="hint sim-wait">Build your team opens once players have at least 2 games of stats.</p>'}</section>${board}`;
  const total=m.c.reduce((t,k)=>t+(pByKey(k)?simTot(pByKey(k)):0),0);
  const dealing=m.flip==='deal',busy=false;
  const HASDEF=SIM_SLOTS.some(x=>SIM_UNIT(x.k)==='def'),tab=UI.simTab==='def'&&HASDEF?'def':'off',unitTot=u=>m.c.reduce((t,k,i)=>t+(SIM_UNIT(SIM_SLOTS[i].k)===u&&pByKey(k)?simTot(pByKey(k)):0),0),unitN=u=>SIM_SLOTS.filter(x=>SIM_UNIT(x.k)===u).length;
  const card=(k,i)=>{const p=pByKey(k),sl=SIM_SLOTS[i];if(!p||SIM_UNIT(sl.k)!==tab)return '';const a=agg(p,'season'),fl=dealing?{d:.05+i*.045}:(m.fl&&m.fl[i]?{d:0}:null),pos=SIM_POS[sl.k],nmp=String(p.name).trim().split(/\s+/),sn=nmp.length>1?nmp[0][0]+'. '+nmp.slice(1).join(' '):p.name;
    return `<div class="sb-slot" style="left:${pos[0]}%;top:${pos[1]}%"><div class="fc-card sb-card ${fl?'fc-flip':''}" style="--pc:${SIM_COL[sl.label]};${fl?`animation-delay:${fl.d}s`:''}">${fl?'<div class="fc-cover">?</div>':''}${T10(p).replace(/class="top10/g,'class="top10 sm')}<span class="sim-pos">${sl.label}${sl.label==='FLEX'?`<i>${p.pos}</i>`:''}</span>${av(p.name,p.school,38)}<b class="sb-nm"><span class="n-s">${esc(sn)}</span><span class="n-l">${esc(p.name)}</span></b><small class="sb-sc">${esc(p.school)}</small>
      <div class="sb-pts"><b>${f1(a.n?a.v/a.n:0)}<u>PPG</u></b><small>${f1(a.v)} pts<em> · ${a.n} gp</em></small></div>
      ${m.done?'':`<button class="sb-rs ${m.left[SIM_UNIT(sl.k)]>0&&!busy?'':'off'}${m.fl&&m.fl[i]?' spin':''}" data-act="simRespin" data-i="${i}" ${m.left[SIM_UNIT(sl.k)]>0&&!busy?'':'disabled'} aria-label="Respin ${sl.label}"><i aria-hidden="true"><svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M20 12a8 8 0 1 1-2.34-5.66" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M20.5 3.5v5h-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>Respin</span></button>`}</div></div>`};
  const bar=`<div class="fc-bar"><div><small>Team total</small><b>${f1(total)}</b></div><div><small>Offense respins</small><b>${m.left.off}</b></div><div><small>Defense respins</small><b>${m.left.def}</b></div><div><small>Team PPG</small><b>${f1(teamPPG(m.c))}</b></div></div>`;
  let res='';
  if(m.done&&m.res){const r=m.res,pc=Math.round(r.pct*100),bt=Math.round(r.beat*100),gr=bt>=98?'S':bt>=90?'A':bt>=70?'B':bt>=40?'C':'D';
    res=`<section class="card sim-res"><div class="sim-gr">${gr}</div><div><h3>${f1(teamPPG(m.c))} PPG <small class="muted">· ${f1(r.total)} season pts</small></h3><p class="muted">Better than ${bt}% of randomly drawn teams. The best possible team scores ${f1(r.max)} points, and you got ${pc}% of that.${my.best&&my.best>=Math.round(r.total*10)/10?` Your best is ${f1(my.best)}.`:''}</p></div>
      <details class="sim-opt"><summary>See the best possible team</summary>${r.best.list.map(x=>`<div class="bt-r"><b>${x.l} · ${esc(x.p.name)}</b><small class="muted">${esc(x.p.school)}</small><b class="d">${f1(simTot(x.p))}</b></div>`).join('')}</details>
      <div class="btns">${m.season?'':'<button class="btn" data-act="simSeason">Simulate a season</button>'}<button class="btn ghost" data-act="simStart">Build another team</button></div></section>`}
  const act2=m.done?'':`<button class="btn sim-go" data-act="simGo" ${dealing?'disabled':''}><span aria-hidden="true">▶</span> Simulate season<small>Lock in this team and play a ${SIM_GAMES}-game season</small></button><div class="bt-go" style="margin-top:10px"><button class="btn ghost" data-act="simReset">Start over</button></div><p class="hint">${m.left.off+m.left.def>0?`You have ${m.left.off} offense and ${m.left.def} defense ${m.left.off+m.left.def===1?'respin':'respins'} left. You do not have to use them.`:'No respins left. Simulate your season when you are ready.'}${can?'':' Log in to save your best team.'}</p>`;
  const stage=m.done&&m.stage==='pick'?simPickHTML(m):m.done&&m.stage==='season'&&m.season?simSeasonHTML(m):'';
  return head+stage+(m.stage==='pick'?'':res)+`<section class="card fc-hero sim-hero">${bar}<div class="sim-heads" role="tablist" aria-label="Unit">${[['off','Offense'],['def','Defense']].map(([u,l])=>`<button type="button" role="tab" class="sim-ch ${u} ${u==='def'&&tab!=='def'&&!UI.simSeenDef?'nudge':''}" aria-selected="${tab===u}" data-act="simTab" data-v="${u}">${l}${u==='def'&&tab!=='def'&&!UI.simSeenDef?'<em class="tapme">Tap</em>':''}<small>${unitN(u)} spots · ${f1(unitTot(u))} pts</small></button>`).join('')}</div><div class="sim-board sim-${tab}">${simSkin(simField(tab))}${HASDEF?`<div class="sim-unit-tag ${tab}">${tab==='def'?'Defense':'Offense'}</div>`:''}${m.c.map(card).join('')}</div>${HASDEF?(tab==='off'?`<button type="button" class="btn sim-next def" data-act="simTab" data-v="def">See your defense <span aria-hidden="true">→</span><small>${unitN('def')} players · ${f1(unitTot('def'))} pts</small></button>`:`<button type="button" class="btn ghost sim-next" data-act="simTab" data-v="off"><span aria-hidden="true">←</span> Back to your offense</button>`):''}${act2}</section>${board}`;
}
/* ---------- minigames: Pick 'em and 5 Card Draw ---------- */

/* ---- Against the spread ---- */
const ATS_PAY=1.91,ATS_K=3;
const atsOf=u=>((S.picks[u]||{}).ats)||{};
function atsResult(b,g){
  if(!g||!gDone(g))return 'open';
  const d=(g.hs-g.as)+(+b.line);
  if(d===0)return 'push';
  return (b.s==='h'?d>0:d<0)?'won':'lost';
}
/* ---- Over / Under player props: lines come from each player's own weekly stats ---- */
const propsOf=u=>((S.picks[u]||{}).props)||{};
const BBPP=GAME_L==='Game';
const PP_MK=BBPP?{
  pts:{l:'Points',g:'Scoring',min:2,y:1,pi:0,f:s=>s.pts},
  reb:{l:'Rebounds',g:'Rebounds',min:2,pi:1,f:s=>s.reb},
  ast:{l:'Assists',g:'Assists',min:2,pi:2,f:s=>s.ast},
  tpm:{l:'3-pointers made',g:'3-pointers',min:1,pi:3,f:s=>s.tpm,off:1},   /* removed from the app (owner, Nov 19): kept only so an old saved pick still shows a name */
  stl:{l:'Steals',g:'Steals',min:1,pi:6,f:s=>s.stl||0},   /* v616 (owner: more basketball prop lines): steals, blocks and points + rebounds + assists; last-season averages come from BB_PST (stl at 6, blk at 7, PRA = pts + reb + ast) */
  blk:{l:'Blocks',g:'Blocks',min:.8,pi:7,f:s=>s.blk||0},
  pra:{l:'Points + rebounds + assists',g:'Pts + reb + ast',min:12,y:1,pf:q=>q[0]+q[1]+q[2],f:s=>(s.pts||0)+(s.reb||0)+(s.ast||0)}
}:{
  passYd:{l:'Passing yards',g:'Passing',pos:['QB'],min:50,y:1,f:s=>s.passYd},
  passTD:{l:'Passing TDs',g:'Touchdowns',pos:['QB'],min:.7,f:s=>s.passTD},
  int:{l:'Interceptions thrown',g:'Interceptions',pos:['QB'],min:.4,f:s=>s.int},
  rushYd:{l:'Rushing yards',g:'Rushing',pos:['QB','RB','WR'],min:30,y:1,f:s=>s.rushYd},
  rec:{l:'Receptions',g:'Receiving',pos:['RB','WR','TE'],min:2,f:s=>s.rec},
  recYd:{l:'Receiving yards',g:'Receiving',pos:['RB','WR','TE'],min:25,y:1,f:s=>s.recYd},
  td:{l:'Rushing + receiving TDs',g:'Touchdowns',pos:['QB','RB','WR','TE'],min:.4,f:s=>(s.rushTD||0)+(s.recTD||0)},
  tkl:{l:'Tackles',g:'Defense',pos:['DEF'],min:3,f:s=>s.tkl},
  sack:{l:'Sacks',g:'Defense',pos:['DEF'],min:.4,f:s=>s.sack},
  dInt:{l:'Interceptions (defense)',g:'Interceptions',pos:['DEF'],min:.25,f:s=>s.dInt},
  xpm:{l:'PATs made',g:'Kicking',pos:['K'],min:1,f:s=>s.xpm},
  fgm:{l:'Field goals made',g:'Kicking',pos:['K'],min:.4,f:s=>s.fgm}
};
const PP_ALWAYS=["JoJo Bryant|Bishop's"];   /* players who always get their lines, even outside their team's top players (owner) */
/* v394 (owner): more players get lines: up to 4 per stat per team (was 2); the per-stat minimums in PP_MK still keep out weak stat lines */
const PP_TOP=BBPP?{pts:5,reb:3,ast:3,stl:2,blk:2,pra:4}:{passYd:1,passTD:1,int:1,rushYd:4,rec:4,recYd:4,td:4,tkl:4,sack:3,dInt:3,xpm:1,fgm:1};
const _erf=x=>{const s=x<0?-1:1;x=Math.abs(x);const t=1/(1+.3275911*x);return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x))};
const _phi=z=>.5*(1+_erf(z/Math.SQRT2));
function _pOver(vals,mu,line,yards){
  let m;
  if(yards){const n=vals.length,mean=vals.reduce((a,b)=>a+b,0)/n,sd=Math.max(Math.sqrt(vals.reduce((a,b)=>a+(b-mean)*(b-mean),0)/n),.4*mu,10);m=1-_phi((line-mu)/sd)}
  else{const k=Math.floor(line);let c=Math.exp(-mu),cum=c;for(let i=1;i<=k;i++){c*=mu/i;cum+=c}m=1-cum}
  const emp=(vals.filter(v=>v>line).length+1)/(vals.length+2);
  return Math.min(.9,Math.max(.1,.65*m+.35*emp));
}
const _dec=p=>Math.round(Math.min(8,Math.max(1.05,.93/p))*100)/100;
let _ppC=null;
/* v576 (owner): basketball props and pick 'em only cover today and the next 2 days; lines are recomputed whenever stats, injuries or the schedule change */
const addDay=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const dayLab=d=>fmtDate(d);
const bbWin=g=>!BBPP||(g.d>=TODAY()&&g.d<=addDay(TODAY(),2));
const bbHist=(p,g)=>{const o=[];p.games.forEach((x,i)=>{if(!x)return;(x.gl&&x.gl.length?x.gl:[x]).forEach(y=>{const d=y.d||x.d;if(d?d<g.d:i+1<g.w)o.push(y.stat)})});return o};
function bbStat(p,M,played){   /* this season's games blended with last season's per-game average (BB_PST) while the sample is small */
  const pr=(window.BB_PST||{})[p.key],pm=pr&&pr[4]>=5?(M.pf?M.pf(pr):pr[M.pi]):null,vals=played.map(s=>+M.f(s)||0),n=vals.length,sum=vals.reduce((a,b)=>a+b,0),K=pm==null?0:6;
  if(!n&&pm==null)return null;
  const mean=(sum+(pm||0)*K)/(n+K),last=vals.slice(-3),rc=n?last.reduce((a,b)=>a+b,0)/last.length:pm,mu=Math.max(.05,.6*mean+.4*rc),pad=n<4&&pm!=null?Array(4-n).fill(Math.round(pm)):[];
  return {vals:vals.concat(pad),n,real:vals,mean,rc,mu,pr:n<3};
}
const _ppFirst={};
function propCands(){
  const gs=((GAMES&&GAMES.games)||[]).filter(g=>!gDone(g)&&bbWin(g)),
    own=new Set(ME.uid?Object.keys(cardsOf(ME.uid)).map(id=>id.startsWith('pc:')?id.slice(3):id.startsWith('ac:')||id.startsWith('sc:')?id.split(':')[2]:'').filter(Boolean):[]),
    key=gs.length+'|'+(BBPP?TODAY():'')+'|'+_rev+'|'+((window.MAXPREPS&&MAXPREPS.updated)||'')+'|'+[...own].sort().join(',');
  if(_ppC&&_ppC.k===key)return _ppC.list;
  const by={};players().forEach(p=>{if(p.mp&&p.school&&mgOk(p)){(by[p.school]=by[p.school]||[]).push(p)}});
  /* v535: the schedule says 'Mount Carmel' / 'San Diego High', the box scores say 'Mt. Carmel' / 'San Diego' (7 schools in LOGO_ALIAS), so those teams never got prop lines */
  Object.keys(LOGO_ALIAS).forEach(k=>{if(!by[k]&&by[LOGO_ALIAS[k]])by[k]=by[LOGO_ALIAS[k]]});
  const list=[];
  gs.forEach(g=>{[[g.h,g.a],[g.a,g.h]].forEach(([sc,opp])=>{
    const rows={};
    (by[sc]||[]).forEach(p=>{
      if(injOf(p,g.w))return;
      const played=BBPP?bbHist(p,g):p.games.map((x,i)=>x&&i+1<g.w?x.stat:null).filter(Boolean);
      if(!BBPP&&played.length<3)return;
      if(BBPP&&played.length<3&&!(((window.BB_PST||{})[p.key]||[])[4]>=5))return;
      Object.entries(PP_MK).forEach(([m,M])=>{if(M.off)return;
        if(M.pos&&!M.pos.includes(p.pos))return;
        if(BBPP){const b=bbStat(p,M,played);if(!b||b.mean<M.min)return;const line=Math.max(.5,Math.floor(b.mu)+.5),po=_pOver(b.vals,b.mu,line,!!M.y);
          (rows[m]=rows[m]||[]).push({id:g.d+'|'+p.key+'|'+m,k:p.key,m,w:g.w,g:gid(g),game:g,school:sc,opp,name:p.name,pos:posOf(p),line,mean:b.mean,rc:b.rc,n:b.n,hits:b.real.filter(v=>v>line).length,over:_dec(po),under:_dec(1-po),po,mu:b.mu,pr:b.pr});return}
        const vals=played.map(s=>+M.f(s)||0),n=vals.length,mean=vals.reduce((a,b)=>a+b,0)/n,last=vals.slice(-3),rc=last.reduce((a,b)=>a+b,0)/last.length;
        if(mean<M.min)return;
        const mu=.6*mean+.4*rc,line=Math.max(.5,Math.floor(mu)+.5),po=_pOver(vals,mu,line,!!M.y);
        (rows[m]=rows[m]||[]).push({id:g.w+'|'+p.key+'|'+m,k:p.key,m,w:g.w,g:gid(g),game:g,school:sc,opp,name:p.name,pos:posOf(p),line,mean,rc,n,hits:vals.filter(v=>v>line).length,over:_dec(po),under:_dec(1-po),po,mu});
      });
    });
    Object.entries(rows).forEach(([m,a])=>{a.sort((x,y)=>y.mean-x.mean);const top=a.slice(0,BBPP?a.length:(PP_TOP[m]||1));list.push(...top,...a.filter(x=>!top.includes(x)&&PP_ALWAYS.includes(x.name+'|'+x.school)))});
    /* v398 (owner): a player whose card you own always has a prop line in each of his team's games, so the card boost can be used. If the normal rules left him without one (weak stat line, under 3 games, outside the top 4), he gets his best-fitting stat with the minimums waived. */
    (by[sc]||[]).forEach(p=>{
      if(!own.has(p.key)||injOf(p,g.w))return;
      if(list.some(x=>x.w===g.w&&x.k===p.key&&x.school===sc&&gid(x.game)===gid(g)))return;
      const old=Object.values(rows).flat().filter(x=>x.k===p.key).sort((x,y)=>y.mean-x.mean)[0];
      if(old){list.push(old);return}
      const ms=Object.entries(PP_MK).filter(([m,M])=>!M.pos||M.pos.includes(p.pos));if(!ms.length)return;
      let played=BBPP?bbHist(p,g):p.games.map((x,i)=>x&&i+1<g.w?x.stat:null).filter(Boolean);
      if(BBPP){let bb=null;ms.forEach(([m,M])=>{const b=bbStat(p,M,played)||bbStat(Object.assign({},p,{key:'-'}),M,[{}]);if(!bb||b.mean/M.min>bb.b.mean/bb.M.min)bb={m,M,b}});
        const {m,M,b}=bb,line=Math.max(.5,Math.floor(b.mu)+.5),po=_pOver(b.vals,b.mu,line,!!M.y);
        list.push({id:g.d+'|'+p.key+'|'+m,k:p.key,m,w:g.w,g:gid(g),game:g,school:sc,opp,name:p.name,pos:posOf(p),line,mean:b.mean,rc:b.rc,n:b.n,hits:b.real.filter(v=>v>line).length,over:_dec(po),under:_dec(1-po),po,mu:b.mu,pr:b.pr});return}
      if(!played.length)played=[{}];
      let bm=null;
      ms.forEach(([m,M])=>{const vals=played.map(s=>+M.f(s)||0),mean=vals.reduce((a,b)=>a+b,0)/vals.length;if(!bm||mean/M.min>bm.r)bm={m,M,vals,mean,r:mean/M.min}});
      const {m,M,vals,mean}=bm,n=vals.length,last=vals.slice(-3),rc=last.reduce((a,b)=>a+b,0)/last.length,mu=Math.max(.05,.6*mean+.4*rc),line=Math.max(.5,Math.floor(mu)+.5),po=_pOver(vals,mu,line,!!M.y);
      list.push({id:g.w+'|'+p.key+'|'+m,k:p.key,m,w:g.w,g:gid(g),game:g,school:sc,opp,name:p.name,pos:posOf(p),line,mean,rc,n,hits:vals.filter(v=>v>line).length,over:_dec(po),under:_dec(1-po),po,mu});
    });
  })});
  const mo=Object.keys(PP_MK);
  if(BBPP)list.forEach(x=>{if(_ppFirst[x.id]==null)_ppFirst[x.id]=x.line;if(_ppFirst[x.id]!==x.line)x.mv=_ppFirst[x.id]});
  list.sort((a,b)=>a.w-b.w||(a.game.d<b.game.d?-1:a.game.d>b.game.d?1:0)||a.game.h.localeCompare(b.game.h)||a.school.localeCompare(b.school)||mo.indexOf(a.m)-mo.indexOf(b.m)||b.mean-a.mean);
  /* owner Dec 18: a team that plays twice in one day (tournaments) gave each player the same line twice (prop ids are day|player|stat). Keep one: the earlier game. */
  {const keep={},tk=y=>String(y.game.t||y.game.time||'99');list.forEach(x=>{const o=keep[x.id];if(!o||tk(x)<tk(o))keep[x.id]=x});for(let i=list.length-1;i>=0;i--)if(keep[list[i].id]!==list[i])list.splice(i,1)}
  _ppC={k:key,t:Date.now(),list,map:Object.fromEntries(list.map(x=>[x.id,x]))};
  return list;
}
const propMap=()=>{propCands();return _ppC.map};
const _mpThrough=()=>{const m=/Week\s+(\d+)/.exec((window.MAXPREPS&&MAXPREPS.through)||'');return Math.max(m?+m[1]:0,window.MAXPREPS?MPDW:0)};
function propActual(b){const p=pByKey(b.k),x=p&&p.games[b.w-1],M=PP_MK[b.m];
  if(BBPP&&x&&M){const g=gameMap()[b.g],d=g&&g.d,L=x.gl&&x.gl.length?x.gl:[x],y=d?L.find(y=>(y.d||x.d)===d)||(L.length===1&&!(L[0].d||x.d)?L[0]:null):(L.length===1?L[0]:null);return y?+M.f(y.stat)||0:null}
  return x&&M?+M.f(x.stat)||0:null}
function propResult(b,gm){
  const a=propActual(b);
  if(a!==null)return a>+b.line?(b.s==='o'?'won':'lost'):(b.s==='o'?'lost':'won');
  const g=(gm||gameMap())[b.g];
  return g&&gDone(g)&&(BBPP?TODAY()>addDay(g.d,2):_mpThrough()>=b.w)?'push':'open';
}
const fmtN=v=>Math.abs(v-Math.round(v))<.05?String(Math.round(v)):(Math.round(v*10)/10).toFixed(1);
/* filters shared by Pick ’em and Over / Under */
UI.bf={dv:'',w:'',sc:'',d:''};UI.pp={};UI.ppN=24;UI.sl={legs:{},stake:10};   /* v405: the prop slip: legs {lineId:'o'|'u'} and ONE stake for the whole parlay */
const bfOK=g=>{const f=UI.bf;return(!f.dv||(g.dv||'')===f.dv)&&(!f.w||g.w===+f.w)&&(!f.d||g.d===f.d)&&(!f.sc||g.h===f.sc||g.a===f.sc)};
/* football props/picks are paused when no games are set: say so, and offer basketball (same link as the header sport switcher) */
function pausedHTML(bbMsg){const bb=FG_SPORT==='bb';return `<section class="card bt-paused"><p class="empty">${bb?bbMsg:'Football picks are paused until next season, or until new games are set.'}</p>${bb?'':'<a class="btn" href="basketball.html#props">Switch to Basketball</a>'}</section>`}
const ppDvOK=g=>BBPP||!UI.bf.dv||(g.dv||'')===UI.bf.dv;   /* Player Props filter by division only */
function bfBar(extra,o){o=o||{};
  const gs=((GAMES&&GAMES.games)||[]).filter(g=>!gDone(g)&&bbWin(g)),f=UI.bf;
  const dvs=[...new Set(gs.map(g=>g.dv).filter(Boolean))].sort(),ws=[...new Set(gs.map(g=>g.w))].sort((a,b)=>a-b),scs=[...new Set(gs.flatMap(g=>[g.h,g.a]))].sort();
  const sel=(k,lab,all,opts)=>`<label class="fld"><span>${lab}</span><select data-act="bf" data-f="${k}"><option value="">${all}</option>${opts.map(([v,t])=>`<option value="${esc(String(v))}" ${String(f[k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const any=f.dv||f.w||f.sc||f.d;
  if(o.dvOnly)return `<section class="card bf-bar">${sel('dv','Division','All divisions',dvs.map(d=>[d,d]))}${f.dv?'<button class="btn sm ghost" data-act="bfClear">Clear filter</button>':''}</section>`;
  return `<section class="card bf-bar">${sel('dv','Division','All divisions',dvs.map(d=>[d,d]))}${BBPP?sel('d','Day','All days',[...new Set(gs.map(g=>g.d))].sort().map(d=>[d,fmtDate(d)])):sel('w','Week','All weeks',ws.map(w=>['' +w,WKL(w)]))}${sel('sc','School','All schools',scs.map(s=>[s,s]))}${any?'<button class="btn sm ghost" data-act="bfClear">Clear filters</button>':''}${extra||''}</section>`;
}
const abbr=n=>!n?'TBD':n.length<=11?n:n.split(/\s+/).map(w=>w[0]).join('').slice(0,4).toUpperCase();
/* v405 (owner): player props are parlays only. Tap Over/Under on 2-8 different players (any games), then ONE wager on the whole parlay. Saved in picks/<uid>.parl under key 'p|<time>|<rand>' (same record as duo parlays, but each leg carries its own w and g); bank(), earned(), parlResult() and fcKeep() already handle it. Boost = sum of the legs' card percents (cap 500). Older single prop picks still settle. */
const SL_MAX=8;   /* owner Dec 8: up to 8 picks in one parlay (was 6) */
function slipLegs(){
  const pm=propMap(),L=UI.sl.legs,out=[];
  Object.keys(L).forEach(id=>{const x=pm[id];if(!x||started(x.game)){delete L[id];return}out.push({x,s:L[id]})});
  return out;
}
const SL_BONUS=.05;   /* v407: each extra pick in a parlay adds 5% to the combined odds (2 picks +5%, 8 picks +35%) */
function slipCalc(legs){
  const raw=legs.reduce((o,l)=>o*(l.s==='o'?l.x.over:l.x.under),1),pb=1+SL_BONUS*(legs.length-1),odds=Math.round(raw*pb*100)/100;
  /* v408 (owner): a Duo card you own boosts any parlay that has both of its players */
  const ks=new Set(legs.map(l=>l.x.k)),duos=ME.uid&&legs.length>1?Object.keys(cardsOf(ME.uid)).filter(id=>id.startsWith('dc:')&&duoKeys(id).every(k=>ks.has(k))&&cardR(ME.uid,id)):[];
  const dp=duos.reduce((t,id)=>t+duoPct(ME.uid,id),0);
  const pct=Math.min(500,legs.reduce((t,l)=>t+(ME.uid?cardPct(ME.uid,'pc:'+l.x.k,{s:l.s,game:l.x.game,parl:1}):0),0)+dp);
  return {odds,pct,pb,duos,dp,bonus:Math.round(SL_BONUS*(legs.length-1)*100),win:st=>st+(st*odds-st)*(1+pct/100)};
}
const slMoved=l=>BBPP&&UI.sl.ln&&UI.sl.ln[l.x.id]!=null&&UI.sl.ln[l.x.id]!==l.x.line;
/* owner Dec 13: the slip is a small bar at the bottom while you build it; tap it and it takes the whole screen:
   each pick with Over / Under arrows, the wager, what it pays, and the lock-in button (Sleeper/PrizePicks-style entry screen, in tokens) */
const SL_SHORT={Points:'PTS',Rebounds:'REB',Assists:'AST',Steals:'STL',Blocks:'BLK','Points + rebounds + assists':'P+R+A','3-pointers made':'3PM','Passing yards':'PASS YDS','Passing TDs':'PASS TD','Interceptions thrown':'INT','Rushing yards':'RUSH YDS',Receptions:'REC','Receiving yards':'REC YDS','Rushing + receiving TDs':'RUSH+REC TD'};
const slShort=m=>{const l=(PP_MK[m]||{l:m}).l;return SL_SHORT[l]||String(l).toUpperCase()};
const slNm=n=>{const w=String(n||'').trim().split(/\s+/);return w.length>1?w[0][0]+'. '+w.slice(1).join(' '):w[0]||''};
/* the phone app: every pick on the slip is its own free pick for points; a card boost adds points (a Duo card counts for either of its players) */
const frCb=l=>{if(!ME.uid)return 0;let d=0;for(const id of Object.keys(cardsOf(ME.uid)))if(id.startsWith('dc:')&&duoKeys(id).includes(l.x.k)&&cardR(ME.uid,id))d=Math.max(d,duoPct(ME.uid,id));
  return Math.min(500,cardPct(ME.uid,'pc:'+l.x.k,{s:l.s,game:l.x.game,parl:1})+d)};
function slipFreeHTML(legs){
  const n=legs.length,N=n+(n===1?' pick':' picks'),pts=l=>frPts({cb:frCb(l)}),tot=legs.reduce((t,l)=>t+pts(l),0),jer=(l,cls)=>ppJerImg(l.x.school,(pByKey(l.x.k)||{}).jn,cls,l.x.game);
  if(!UI.slOpen)return `<button type="button" class="slb" data-act="slOpen" aria-label="Open your picks: ${N}"><span class="slb-av">${legs.slice(0,3).map(l=>`<i>${jer(l,'slb-j')}</i>`).join('')}</span><span class="slb-t"><b>${N}</b><small>Up to <em>${tot} points</em></small></span><span class="slb-v">View</span></button>`;
  const seg=(l,sd)=>`<button class="slf-o${l.s===sd?' on':''}" data-act="slLeg" data-id="${esc(l.x.id)}" data-s="${sd}" aria-pressed="${l.s===sd}" aria-label="${sd==='o'?'Over':'Under'} ${fmtN(l.x.line)}${l.s===sd?' (tap to remove)':''}">${ppArr(sd==='o'?PP_UP:PP_DN)}${sd==='o'?'Over':'Under'}</button>`;
  const row=l=>`<div class="slf-leg"><span class="slf-av">${jer(l,'slf-j')}</span><div class="slf-nm"><b>${esc(slNm(l.x.name))}</b><small><em>${esc(l.x.pos)}</em> · ${ppMu(l.x)} · ${pts(l)} pts</small>${slMoved(l)?`<small class="pp-mv">Line moved from ${fmtN(UI.sl.ln[l.x.id])} to ${fmtN(l.x.line)}</small>`:''}</div><div class="slf-r"><div class="slf-ln"><b>${fmtN(l.x.line)}</b> ${esc(slShort(l.x.m))}</div><div class="slf-seg">${seg(l,'o')}${seg(l,'u')}</div></div></div>`;
  return `<div class="slf sl-bar" role="dialog" aria-modal="true" aria-label="Your picks"><div class="slf-c">
   <button type="button" class="slf-grab" data-act="slOpen" aria-label="Close"><i></i></button>
   <div class="slf-h"><h3>Your picks</h3><button type="button" class="slf-clr" data-act="slClear">Clear</button></div>
   <div class="slf-s">Picks <span>each one scores by itself</span></div>${legs.map(row).join('')}
   <p class="slf-tip">A right pick scores ${PICK_PTS} points, plus any card boost. A pick is final once you lock it in.</p>
   <div class="slf-go"><button class="btn slf-lock" data-act="slGo">Lock in ${n===1?'pick':n+' picks'}</button></div></div></div>`;
}
async function slipFreeGo(legs){
  const cur=propsOf(ME.uid),nw={};for(const l of legs){if(cur[l.x.id])continue;const cb=frCb(l);nw[l.x.id]={k:l.x.k,m:l.x.m,w:l.x.w,g:l.x.g,s:l.s,stake:0,fr:1,line:l.x.line,odds:1,at:NOW(),...(cb?{cb}:{})}}
  const n=Object.keys(nw).length;if(!n){say('You already picked that line.');return}
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{props:Object.assign({},cur,nw)});
  if(await act(()=>upsert('picks/'+ME.uid,{props:nw}),n===1?'Pick locked in':n+' picks locked in')){UI.sl={legs:{},stake:UI.sl.stake};UI.slOpen=false}else S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{props:cur});
  render()}
function slipHTML(bal){
  const legs=slipLegs();if(!legs.length){UI.slOpen=false;return ''}
  if(NOBET)return slipFreeHTML(legs);
  const c=slipCalc(legs),max=Math.floor(bal),stake=Math.max(0,Math.min(Math.floor(UI.sl.stake||0),max)),ok=stake>=1,one=legs.length===1,N=legs.length+(one?' pick':' picks');
  const jer=(l,cls)=>ppJerImg(l.x.school,(pByKey(l.x.k)||{}).jn,cls,l.x.game);
  if(!UI.slOpen)return `<button type="button" class="slb" data-act="slOpen" aria-label="Open your ${one?'pick':'parlay'}: ${N}"><span class="slb-av">${legs.slice(0,3).map(l=>`<i>${jer(l,'slb-j')}</i>`).join('')}</span><span class="slb-t"><b>${N}</b><small>${ok?`${stake.toLocaleString()} tokens to win <em>${Math.round(c.win(stake)).toLocaleString()}</em>`:`${c.odds.toFixed(2)}x payout`}</small></span><span class="slb-v">View</span></button>`;
  const seg=(l,sd)=>`<button class="slf-o${l.s===sd?' on':''}" data-act="slLeg" data-id="${esc(l.x.id)}" data-s="${sd}" aria-pressed="${l.s===sd}" aria-label="${sd==='o'?'Over':'Under'} ${fmtN(l.x.line)}${l.s===sd?' (tap to remove)':''}">${ppArr(sd==='o'?PP_UP:PP_DN)}${sd==='o'?'Over':'Under'}</button>`;
  const row=l=>`<div class="slf-leg"><span class="slf-av">${jer(l,'slf-j')}</span><div class="slf-nm"><b>${esc(slNm(l.x.name))}</b><small><em>${esc(l.x.pos)}</em> · ${ppMu(l.x)}</small>${slMoved(l)?`<small class="pp-mv">Line moved from ${fmtN(UI.sl.ln[l.x.id])} to ${fmtN(l.x.line)}</small>`:''}</div><div class="slf-r"><div class="slf-ln"><b>${fmtN(l.x.line)}</b> ${esc(slShort(l.x.m))}</div><div class="slf-seg">${seg(l,'o')}${seg(l,'u')}</div></div></div>`;
  const chips=[5,10,25,100].filter(v=>v<=max);
  return `<div class="slf sl-bar" role="dialog" aria-modal="true" aria-label="Your ${one?'pick':'parlay'}"><div class="slf-c">
   <button type="button" class="slf-grab" data-act="slOpen" aria-label="Close"><i></i></button>
   <div class="slf-h"><h3>${one?'Your pick':'Your parlay'}</h3><button type="button" class="slf-clr" data-act="slClear">Clear</button></div>
   <div class="slf-s">Picks <span>${one?'single pick':'all must hit'}</span></div>${legs.map(row).join('')}
   ${c.duos&&c.duos.length?`<p class="sl-duo">${c.duos.map(id=>duoArt(id,cardR(ME.uid,id),40)).join('')}<span><b>Duo boost +${c.dp}%</b><small class="muted">${c.duos.map(id=>esc(duoInfo(id).name)).join(', ')}</small></span></p>`:''}
   ${one?`<p class="slf-tip">Add another player to make it a parlay: ${Math.round(SL_BONUS*100)}% better odds for each extra pick.</p>`:legs.length>=SL_MAX?`<p class="slf-tip">That is the most picks in one parlay (${SL_MAX}).</p>`:''}
   <div class="slf-s">Wager <span>you have <b>${max.toLocaleString()}</b> tokens</span></div>
   <div class="slf-w">${chips.map(v=>`<button class="slf-chip chip" data-act="slStake" data-v="${v}" aria-pressed="${stake===v}">${v}</button>`).join('')}<label class="slf-amt"><input class="sl-amt" type="number" min="1" max="${max}" step="1" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" placeholder="0" value="${stake||''}" data-room="${max}" aria-label="Wager in tokens"><span>tokens</span></label>${max>=1?`<button class="slf-chip chip allin" data-act="slStake" data-v="${max}" aria-pressed="${stake===max}">All in</button>`:''}</div>
   <div class="slf-p"><span class="slf-pl">To win<small>${c.odds.toFixed(2)}x payout</small></span><b id="sl-win">${tk(c.win(stake))}</b></div>
   ${c.bonus||c.pct?`<p class="slf-tip">${c.bonus?`Includes a +${c.bonus}% parlay bonus. `:''}${c.pct?`Your cards add +${c.pct}% to the winnings.`:''}</p>`:''}
   <div class="slf-go"><button class="btn slf-lock" data-act="slGo"${ok?'':' disabled'}>${one?'Lock in pick':'Lock in parlay'}</button></div></div></div>`;
}
async function slipGo(){
  const legs=slipLegs();
  if(!legs.length){say('Pick Over or Under first.');return}
  if(NOBET){await slipFreeGo(legs);return}
  if(legs.length>SL_MAX){say('A parlay can have up to '+SL_MAX+' picks.');return}
  if(new Set(legs.map(l=>l.x.k)).size!==legs.length){say('Pick each player only once.');return}
  const bal=bank(ME.uid),stake=Math.floor(Math.min(UI.sl.stake||0,bal));
  if(stake<1){say('Pick a wager first.');return}
  if(!await stakeOk(stake,bal))return;
  if(legs.length===1){const x=legs[0].x,sd=legs[0].s,cur1=propsOf(ME.uid);
    if(cur1[x.id]){say('You already picked that line.');return}
    const cb=ME.uid?cardPct(ME.uid,'pc:'+x.k,{s:sd,game:x.game}):0,r1={k:x.k,m:x.m,w:x.w,g:x.g,s:sd,stake,line:x.line,odds:sd==='o'?x.over:x.under,at:NOW(),...(cb?{cb}:{})};
    if(await act(()=>setDoc('picks/'+ME.uid,{bets:betsOf(ME.uid),...fcKeep(),props:{...cur1,[x.id]:r1}}),'Pick locked in')){UI.sl={legs:{},stake:UI.sl.stake}}
    render();return}
  const c=slipCalc(legs),rec={d:'',pb:c.pb,legs:legs.map(l=>({k:l.x.k,m:l.x.m,w:l.x.w,g:l.x.g,line:l.x.line,s:l.s,odds:l.s==='o'?l.x.over:l.x.under})),stake,odds:c.odds,cb:c.pct,at:NOW()},key='p|'+NOW()+'|'+Math.random().toString(36).slice(2,6),cur=parlOf(ME.uid);
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{parl:Object.assign({},cur,{[key]:rec})});
  if(await act(()=>upsert('picks/'+ME.uid,{parl:{[key]:rec}}),'Parlay locked in')){UI.sl={legs:{},stake:UI.sl.stake}}else S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{parl:cur});
  render()}
/* v445 (owner): Top Cards on the Props tab: your cards ranked by the advantage they give on bets (no bet suggestions, just what each card adds). */
function topCardsList(){const u=ME.uid,m=cardsOf(u),out=[],ro={x:-1,m:0,l:1,e:2,r:3,u:4,c:5};
  Object.keys(m).forEach(id=>{
    if(id.startsWith('ac:')){return;if(!m[id].x)return;const a=achParse(id);if(!a)return;out.push({id,r:'x',v:ACH[a.t].pct,t:'+'+ACH[a.t].pct+'%',w:'on his props · '+ACH[a.t].n+' Immortal'});return}
    const r=cardR(u,id);if(!r)return;
    if(id.startsWith('sc:')){const st=id.split(':')[1],S=SPEC[st];if(!S)return;out.push({id,r,v:S.pc[r]||0,t:spcLine(st,r),w:S.n+' · '+S.w.charAt(0).toLowerCase()+S.w.slice(1)})}
    else if(id.startsWith('dc:'))out.push({id,r,v:(cardRoll(id,r)||0)+DUO_BOOST,t:'+'+((cardRoll(id,r)||0)+DUO_BOOST)+'%',w:NOBET?'on picks on either player (incl. +'+DUO_BOOST+'% duo booster)':'on parlays with both players (incl. +'+DUO_BOOST+'% duo booster)'});
    else if(id.startsWith('tc:'))out.push({id,r,v:cardRoll(id,r,u)||0,t:'+'+(cardRoll(id,r,u)||0)+'%',w:'on Pick ’em picks on his team'});
    else if(id.startsWith('pc:'))out.push({id,r,v:cardRoll(id,r,u)||0,t:'+'+(cardRoll(id,r,u)||0)+'%',w:'on his props'})});
  return out.sort((a,b)=>b.v-a.v||(ro[a.r]??-1)-(ro[b.r]??-1)||cardInfo(a.id).name.localeCompare(cardInfo(b.id).name))}
