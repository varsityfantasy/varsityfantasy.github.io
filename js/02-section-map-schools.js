/* the picked state split into its sections (secmap.js: SEC_MAP[state][section] = {d: path, c: label point} or {pin: [x,y]} for city sections); tap a region to pick it. A state with no entry in SEC_MAP keeps the Section dropdown. */
const secMapHTML=(act,st,L,cur)=>{secMapLoad();const SM=window.SEC_MAP&&SEC_MAP[st],M=window.US_MAP&&US_MAP[st];if(!M||!window.SEC_MAP)return '';if(!SM||!L.some(x=>SM[x[0]]))return stWholeHTML(act,st,L,cur,M);
  const bb=M[2],pad=Math.max(bb[2],bb[3])*.05,vb=(SM._v||[bb[0]-pad,bb[1]-pad,bb[2]+2*pad,bb[3]+2*pad]).map(v=>+v.toFixed(1)).join(' '),anim=window.__smSt!==st;window.__smSt=st;
  const ids=L.map(x=>x[0]).filter(v=>SM[v]),tt=id=>esc(SECTIONS[id].full)+(secLive(id)?'':' · not in Varsity yet'),cls=id=>(secLive(id)?' live':'')+(cur===id?' sel':'');let n=0;
  const regs=ids.filter(id=>SM[id].d).map(id=>`<path d="${SM[id].d}" style="--i:${n++}" class="${cls(id).trim()}" data-secpick="${id}" data-sa="${act}" role="button" tabindex="0" aria-label="${esc(SECTIONS[id].name)}"><title>${tt(id)}</title></path>`).join('');
  const labs=ids.filter(id=>SM[id].d&&SM[id].c&&!SM[id].co).map(id=>`<text x="${SM[id].c[0]}" y="${SM[id].c[1]}"${SM[id].f||SM._f?` style="font-size:${SM[id].f||SM._f}px"`:''}>${esc(SECTIONS[id].name)}</text>`).join('');
  /* small or narrow sections (city sections, coastal strips) get a big tappable label in the open space beside the state, joined to their spot by a thin line */
  const cos=ids.filter(id=>SM[id].co&&(SM[id].a||SM[id].pin||SM[id].c)).map(id=>{const o=SM[id],nm=SECTIONS[id].name,w=Math.round(nm.length*4.8+14),x=o.co[0]-w,y=o.co[1],a=o.a||o.pin||o.c;return `<g class="co${cls(id)}" style="--i:${n++}" data-secpick="${id}" data-sa="${act}" role="button" tabindex="0" aria-label="${esc(nm)}"><title>${tt(id)}</title><line x1="${o.co[0]}" y1="${y}" x2="${a[0]}" y2="${a[1]}"/><circle class="ring" cx="${a[0]}" cy="${a[1]}" r="${o.d?2.4:(o.r||(id==='la-city'?7:3.2))}"/><circle class="dot${o.d?'':' zone'}" cx="${a[0]}" cy="${a[1]}" r="${o.d?2.3:(o.r||(id==='la-city'?7:3.2))}"/><rect x="${x}" y="${y-8}" width="${w}" height="16" rx="8"/><text x="${x+w/2}" y="${y+2.6}">${esc(nm)}</text></g>`}).join('');
  const all=L.filter(x=>x[0]==='ALL').map(([v,l])=>`<button class="btn sm${cur===v?'':' ghost'}" data-secpick="${v}" data-sa="${act}">${esc(l)}</button>`).join('');
  return `<div class="sm"><svg class="sm-svg${anim?' in':''}" viewBox="${vb}" aria-label="Sections of ${esc(STATES[st])}">${regs}${labs}${cos}</svg>${all?`<div class="usm-keys">${all}</div>`:''}</div>`};
/* v952: any state without a county split in secmap.js (new states from the crawler included) gets its whole outline as one tap target:
   one section = that section, several = 'All of <state>' (its sections stay listed as buttons below). */
const stWhole=(st,L)=>{const ids=L.map(x=>x[0]).filter(v=>v!=='ALL');return ids.length===1?ids[0]:L.some(x=>x[0]==='ALL')?'ALL':''};
function stWholeHTML(act,st,L,cur,M){const v=stWhole(st,L);if(!v)return '';const bb=M[2],pad=Math.max(bb[2],bb[3])*.05,vb=[bb[0]-pad,bb[1]-pad,bb[2]+2*pad,bb[3]+2*pad].map(x=>+x.toFixed(1)).join(' '),anim=window.__smSt!==st;window.__smSt=st;
  const nm=v==='ALL'?'All of '+STATES[st]:SECTIONS[v].name,fs=(Math.max(bb[2],bb[3])/16).toFixed(1),live=v==='ALL'||secLive(v);
  return `<div class="sm"><svg class="sm-svg whole${anim?' in':''}" viewBox="${vb}" aria-label="${esc(STATES[st])}"><path d="${M[1]}" style="--i:0" class="${(live?'live':'')+(cur===v?' sel':'')}" data-secpick="${v}" data-sa="${act}" role="button" tabindex="0" aria-label="${esc(nm)}"><title>${esc(nm)}${live?'':' · not in Varsity yet'}</title></path><text x="${(bb[0]+bb[2]/2).toFixed(1)}" y="${(bb[1]+bb[3]/2).toFixed(1)}" style="font-size:${fs}px">${esc(nm)}</text></svg></div>`}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-secpick]');if(!t)return;const act=t.dataset.sa,v=t.dataset.secpick,svg=t.closest('svg');
  const go=()=>{UI.rv=1;const b=document.createElement('button');b.hidden=true;b.dataset.act=act;b.dataset.v=v;document.body.appendChild(b);b.click();b.remove()};
  if(v!=='ALL'&&SECTIONS[v])UI.pst=secSt(v);
  if(!svg||!svg.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return go();
  svg.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));t.classList.add('sel');
  let x,y;try{const q=svg.createSVGPoint();if(e.clientX||e.clientY){q.x=e.clientX;q.y=e.clientY}else{const r=t.getBoundingClientRect();q.x=r.left+r.width/2;q.y=r.top+r.height/2}const p=q.matrixTransform(svg.getScreenCTM().inverse());x=p.x;y=p.y}catch(_){}
  if(x!=null){const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('class','rip');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',6);svg.appendChild(c)}
  setTimeout(go,110)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.dataset&&e.target.dataset.secpick&&e.target.tagName.toLowerCase()!=='button'){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
const secList=(act,L,cur)=>`<div class="secl" role="group" aria-label="Section">${L.map(([v,l],i)=>`<button type="button" class="secl-b${v==='ALL'?' all':''}${v!=='ALL'&&secLive(v)?' live':''}${cur===v?' sel':''}" style="--i:${i}" data-secpick="${v}" data-sa="${act}"${cur===v?' aria-pressed="true"':''}><span>${esc(l)}</span>${v==='ALL'?'<small>Every section</small>':`<small>${secLive(v)?'Live':'Coming soon'}</small>`}</button>`).join('')}</div>`;
const stSecDD=(act,list,cur)=>{if(cur==='ALL'&&act==='psec'&&UI.pst&&!stHas().includes(UI.pst))return '';const st=curSt(cur),L=list.filter(([v])=>v==='ALL'?(st===secSt(HOME_SEC)||stSecs(st).length>1):secSt(v)===st).map(([v,l])=>[v,v==='ALL'?'All of '+STATES[st]:l]),rv=UI.rv;UI.rv=0;return `<div class="st-row${rv?' rv':''}">${stBadge(st)}${secMapHTML(act,st,L,cur)||''}${(()=>{const SM0=window.SEC_MAP&&SEC_MAP[st],SM=SM0&&L.some(x=>SM0[x[0]])?SM0:null,W=!SM&&window.SEC_MAP&&window.US_MAP&&US_MAP[st]?stWhole(st,L):'',R=L.filter(([v])=>!(SM&&SM[v])&&v!==W&&(v!=='ALL'||!SM));return R.length?secList(act,R,cur):''})()}</div>`};/* v943 (owner): sections are picked from a list of tap buttons (no dropdown, no map); every section of the state is listed. secMapHTML (map split into sections) is kept but not used */
/* every player in the country: San Diego plus each section loaded so far */
let _apl=null,_t10A=null;const _apl_k=()=>{allPl();return _apl.k};
function allPl(){const st=curSt('ALL'),ids=Object.keys(SECTIONS).filter(id=>id!==HOME_SEC&&SECP[id]&&secSt(id)===st),k=_rev+'|'+st+'|'+ids.join(',');
  if(_apl&&_apl.k===k)return _apl.list;const list=secSt(HOME_SEC)===st?[...players()]:[];ids.forEach(id=>SECP[id].list.forEach(p=>list.push(p)));_apl={k,list};return list}
const allLoading=()=>Object.keys(SECTIONS).filter(id=>id!==HOME_SEC&&secSt(id)===curSt('ALL')&&!SECP[id]&&secState(id)==='loading').length;
/* sign-up school list = the team list plus every school name the box-score data uses (v412: 11 schools such as Mt. Carmel, Central and San Diego were missing, so their players and fans could not pick them) */
/* v497: sign-up school picker grouped by section (San Diego first); each option carries its section */
/* the sign-up form's school list, refilled in place as section files arrive (161 of them): only the hidden select changes, so typing is never interrupted */
let _nmFT=0;function nmSchFill(){if(_nmFT)return;_nmFT=setTimeout(()=>{_nmFT=0;try{const s=$('#nm-school');if($('#gate').hidden||!s)return;nmKeep();const o=s.options[0],h=o&&o.value===''?o.outerHTML:'';const p=myProfile()||{};s.innerHTML=h+nmSchoolOpts(NM.school!=null?NM.school:p.school||'',NM.sec!=null?NM.sec:p.sec||'');s.dispatchEvent(new Event('refill'));nmSync()}catch(_){}},250)}
function nmSchoolOpts(sel,selSec){sbIdx();secSchools();sel=SCH_CAN[sel]||sel;const grp=[[HOME_SEC,nmSchools()]];for(const id in SECTIONS)if(id!==HOME_SEC&&(SEC_SCH[id]||[]).length)grp.push([id,SEC_SCH[id]]);
  const pickSec=grp.some(g=>g[0]===selSec&&g[1].includes(sel))?selSec:(grp.find(g=>g[1].includes(sel))||[HOME_SEC])[0];
  /* owner (Dec 9): two different schools with the same name show their state, "Mandarin (FL)"; same name in the same state adds the city */
  const cnt={},cst={};grp.forEach(([id,l])=>l.forEach(x=>{cnt[x]=(cnt[x]||0)+1;const k=x+'|'+secSt(id);cst[k]=(cst[k]||0)+1}));
  const lab=(x,id)=>{if(cnt[x]<2)return x;const st=secSt(id);if(cst[x+'|'+st]<2)return x+' ('+st+')';const c=SEC_CITY[id+'|'+x]||(SECTIONS[id]&&SECTIONS[id].name)||'';return x+' ('+(c?c+', ':'')+st+')'};
  return grp.map(([id,l])=>`<optgroup label="${esc(STATES[secSt(id)]+' · '+SECTIONS[id].full)}">${l.map(x=>`<option value="${esc(x)}" data-sec="${id}" ${x===sel&&id===pickSec?'selected':''}>${esc(lab(x,id))}</option>`).join('')}</optgroup>`).join('')}
let _nmSch=null;function nmSchools(){if(!_nmSch||_nmSch.n!==SD_SCHOOLS.length+':'+_rev){try{const s=new Set(SD_SCHOOLS);players().forEach(p=>{if(p.school&&p.key!=='me')s.add(SCH_CAN[p.school]||p.school)});_nmSch={n:SD_SCHOOLS.length+':'+_rev,l:[...s].filter(x=>!(SCH_CAN[x]&&s.has(SCH_CAN[x]))).sort((a,b)=>a.localeCompare(b))}}catch(_){return SD_SCHOOLS}}return _nmSch.l}

/* sample players (placeholders so the boards are never empty) */
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pois=(r,l)=>{const L=Math.exp(-l);let k=0,p=1;do{k++;p*=r()}while(p>L);return k-1};
const RAW=[['Mateo Reyes','Helix','QB'],['Jaxon Pruitt','Torrey Pines','QB'],['Cole Hendrickson','Cathedral Catholic','QB'],['Brandon Okafor','Mission Hills','QB'],['Eli Tran','Rancho Bernardo','QB'],
['Darius Coleman','Lincoln','RB'],['Anthony Vega','Oceanside','RB'],['Kai Nakamura','Carlsbad','RB'],['Jordan Pierce','Madison','RB'],['Luis Ortega','Granite Hills','RB'],['Terrell Brooks','Morse','RB'],['Rey Castillo','Mission Hills','RB'],['Tyson Grant','Rancho Bernardo','RB'],
['Malik Dawson','Lincoln','WR'],['Chase Whitfield','Torrey Pines','WR'],['Isaiah Moreno','Cathedral Catholic','WR'],['Devin Park','Rancho Bernardo','WR'],['Cameron Doyle','Carlsbad','WR'],['Rafael Soto','Oceanside','WR'],['Tre Walker','Mission Hills','WR'],['Elijah Ross','Madison','WR'],['Ben Aoki','Granite Hills','WR'],
['Owen Lindqvist','Torrey Pines','TE'],['Gabe Santos','Helix','TE'],['Noah Kealoha','Madison','TE'],['Ty Brannigan','Carlsbad','TE'],['Sam Ibarra','Granite Hills','TE'],
['Xavier Mitchell','Lincoln','DEF','LB'],['Diego Alvarado','Oceanside','DEF','LB'],['Brody Sandoval','Granite Hills','DEF','DL'],['Jalen Foster','Cathedral Catholic','DEF','DB'],['Mason Yee','Rancho Bernardo','DEF','LB'],['Ezra Holloway','Mission Hills','DEF','DB'],['Colby Tate','Helix','DEF','DL'],['Andre Whitaker','Morse','DEF','DB']];
function gen(pos,r,t){
  const s=blank();
  if(pos==='QB'){s.passYd=Math.round((110+r()*140)*t);s.passTD=pois(r,1.5*t);s.int=pois(r,.7);s.rushYd=Math.round(r()*60);s.rushTD=pois(r,.3)}
  else if(pos==='RB'){s.rushYd=Math.round((55+r()*130)*t);s.rushTD=pois(r,.9*t);s.rec=pois(r,1.6);s.recYd=Math.round(s.rec*(5+r()*6));s.recTD=pois(r,.12);s.fumLost=pois(r,.1)}
  else if(pos==='WR'){s.rec=pois(r,4.2*t);s.recYd=Math.round(s.rec*(9+r()*9));s.recTD=pois(r,.55*t);s.fumLost=pois(r,.05)}
  else if(pos==='TE'){s.rec=pois(r,3*t);s.recYd=Math.round(s.rec*(8+r()*6));s.recTD=pois(r,.4*t)}
  else{s.tkl=Math.round((4+r()*7)*t);s.sack=pois(r,.5*t);s.dInt=pois(r,.25);s.ff=pois(r,.2);s.fr=pois(r,.15);s.dTD=pois(r,.06)}
  return s;
}
/* Box-score players: real box-score lines from maxpreps.js, one entry per player, stats by week */
/* owner Dec 7: fake rows (MaxPreps team-total lines '_ TEAM', jersey placeholders 'null Player #0', '? ?') are not players. Same rule as
   tools/fake_players.py (the pipelines drop them at import, tools/ovr/health.py blocks publishing them); this is the app's belt and braces. */
function isFakeName(n,s){if(n==null)return true;n=String(n).trim();if(!n)return true;
  if(/(^|[^A-Za-z])team(?![A-Za-z])/i.test(n)||/(^|[^A-Za-z])player\s*#/i.test(n)||/^\W*player(?![A-Za-z])/i.test(n)||/^\W*(totals?|team totals?|opponents?|unknown(\s+player)?|tba|tbd|n\/?a)\W*$/i.test(n))return true;
  const t=n.split(/\s+/),w=t.map(x=>x.replace(/[^A-Za-z]/g,'').toLowerCase()),J=['null','undefined','none','nan','unknown','player','team','tba','tbd','na'];
  if(w[0]==='null'||w[0]==='undefined'||!w.some(x=>x&&!J.includes(x))||t.some(x=>/^[?.]+$/.test(x)&&x.includes('?')))return true;
  if(s&&t.length===2&&w[1]==='player'){const sw=(String(s).trim().split(/\s+/)[0]||'').replace(/[^A-Za-z]/g,'').toLowerCase();if(sw&&w[0]===sw)return true}
  return false}
const MP=window.MAXPREPS||null,MP_FAKE=MP&&MP.players?MP.players.filter(p=>isFakeName(p.n,p.s)):[];if(MP_FAKE.length)MP.players=MP.players.filter(p=>!isFakeName(p.n,p.s));
/* their numbers are real TEAM numbers (team rushing, a forced fumble by an unnamed player): MAXPREPS.teamx = {school:{week:line}} (+ any row dropped
   here) and a section file's teamx = {school:{stat:total}} count in that team's Team stats tab only, never for a player */
function txAdd(o,k,v){v=+v||0;if(v&&KEYS.includes(k))o[k]=(o[k]||0)+v}
function tmXsd(school){const o={},line=l=>(l||[]).forEach((v,j)=>{if(j<MPK.length)txAdd(o,MPK[j],v)});
  Object.values((MP&&MP.teamx&&MP.teamx[school])||{}).forEach(line);MP_FAKE.forEach(p=>{if(p.s===school)Object.values(p.w||{}).forEach(line)});return o}
function secTx(j,fk,tot){const T={},add=(sc,k,v)=>txAdd(T[sc]||(T[sc]={}),k,v);
  for(const sc in (j.teamx||{}))for(const k in j.teamx[sc])add(sc,k,j.teamx[sc][k]);fk.forEach(r=>tot(r,add));return T}
/* class year (1 Fr, 2 So, 3 Jr, 4 Sr) from each team's MaxPreps roster; a signed-up player picks up the grade of the matching roster entry */
const GRL=['','Fr','So','Jr','Sr'],GRN=['','Freshmen','Sophomores','Juniors','Seniors'];
const _gk=(n,s)=>String(n||'').trim().toLowerCase()+'|'+String(s||'').trim().toLowerCase();
const _gm={};if(MP)MP.players.forEach(p=>{if(p.g)_gm[_gk(p.n,p.s)]=p.g});
const classOf=(n,s)=>_gm[_gk(n,s)]||0;
/* TOP 10: the ten highest season fantasy scorers in the app. The tag follows each of them wherever their name appears. */
let T10S=null;
const isT10=p=>{if(!p||!p.key)return false;if(UI.view==='league'&&UI.psec==='ALL'&&UI.stab==='players'&&allLoading()===0){if(!_t10A||_t10A.k!==_apl_k()){_t10A={k:_apl_k(),s:new Set(allPl().filter(x=>x.mp).map(x=>({k:x.key,v:agg(x,'season')})).filter(x=>x.v.n>0).sort((a,b)=>b.v.v-a.v.v).slice(0,10).map(x=>x.k))}}return _t10A.s.has(p.key)}if(p.ext)return secT10(p.sec).has(p.key);if(!T10S){try{T10S=new Set(players().filter(x=>x.mp).map(x=>({k:x.key,v:agg(x,'season')})).filter(x=>x.v.n>0).sort((a,b)=>b.v.v-a.v.v).slice(0,10).map(x=>x.k))}catch(_){T10S=new Set()}}return T10S.has(p.key)};
/* Player of the Week: the top 3 fantasy scorers of the latest COMPLETED week (Monday to Sunday) that has box scores. v569 (owner): it changes on Monday morning
   (Pacific), not as games come in during the week; before any week has finished it uses the week in progress. Gets his own tag, like TOP 10. */
const potwLim=()=>{try{const t=TODAY();return wkOf(t)-(new Date(t+'T12:00:00Z').getUTCDay()===0?0:1)}catch(_){return 99}}; /* v705 (owner, Nov 22): Sunday already counts as the end of the week, so the new Players of the Week show from Sunday (was Monday) */
let POTW_C=null;
function weekTop(sc){if(sc&&SECP[sc])return secPOTW(sc);if(POTW_C&&POTW_C.d===TODAY())return POTW_C;POTW_C={w:0,list:[],d:TODAY()};try{const ps=players().filter(x=>x.mp),lim=potwLim();let w=0,w2=0;ps.forEach(p=>p.games.forEach((g,i)=>{if(g&&g.stat){if(i+1>w2)w2=i+1;if(i+1<=lim&&i+1>w)w=i+1}}));if(!w)w=w2;
  if(w){POTW_C={d:TODAY(),w,list:ps.map(p=>{const g=p.games[w-1];return g&&g.stat?{p,v:pts(g.stat)}:null}).filter(Boolean).sort((a,b)=>b.v-a.v).slice(0,3)}}}catch(_){}return POTW_C}
const potwRank=p=>{if(!p)return 0;const i=weekTop(p.ext?p.sec:'').list.findIndex(x=>x.p.key===p.key);return i+1};
const isPOTW=p=>potwRank(p)>0;
const POTWT=p=>{const r=potwRank(p);return r===1?'<em class="top10 potw">POTW</em>':r?'<em class="top10 potw s">POTW</em>':''};
/* v503 (owner): All-Varsity. ONE national First Team All-Varsity (the best player in the country at each position) plus a First Team in every section.
   Both give a gold/blue tag that follows the player. A national pick gets ALL-VARSITY only, never the section tag as well. National picks and tags wait until
   every section's players are in (avReady), so nobody is tagged and un-tagged while files load. */
const AV_POS=['QB','RB','WR','TE','K','DL','LB','DB'],AV_N={WR:3,DL:4,LB:3,DB:4};   /* Dec 18 (owner): a real lineup, 11 on defense, QB, RB, TE, 3 WR and the kicker (no linemen) */
let _avC=null;
/* Dec 8 (owner: national rank slow): allPl() and avNat() only use the current state's sections, so only wait for (and load) those, not every state's files */
const avIds=()=>{const st=curSt('ALL');return Object.keys(SECTIONS).filter(id=>id!==HOME_SEC&&secSt(id)===st)};
const avReady=()=>avIds().every(id=>SECP[id]||SBR.err['wk:'+id]);
const avLoad=()=>avIds().forEach(secPl);
function avBest(list){const cand={};list.forEach(p=>{if(!p.mp||p.sample||!p.key)return;const P=AV_POS.filter(f=>posMatch(p,f));if(!P.length)return;const a=agg(p,'season');if(!(a.n>0&&a.v>0))return;P.forEach(f=>(cand[f]=cand[f]||[]).push({pos:f,p,v:a.v}))});
  AV_POS.forEach(f=>cand[f]&&cand[f].sort((a,b)=>b.v-a.v));
  /* v512 (owner): 1st team = best at each spot (tags use only this); 2nd and 3rd team = next best, nobody on two teams or in two spots */
  const nk=x=>x.p.name+'|'+x.p.school,used=new Set(),teams=[];
  for(let t=0;t<3;t++){const T=[],here=new Set();AV_POS.forEach(f=>{let s=0;for(const y of cand[f]||[]){if(s>=(AV_N[f]||1))break;if(used.has(nk(y))||here.has(nk(y)))continue;T.push(Object.assign({s},y));here.add(nk(y));s++}});T.forEach(x=>used.add(nk(x)));teams.push(T)}
  const L=teams[0];
  return{list:L,set:new Set(L.map(x=>x.p.key)),teams}}
function avCalc(){const k=_rev+'|'+_apl_k()+'|'+(typeof PRE==='function'&&PRE()?1:0);if(_avC&&_avC.k===k)return _avC;_avC={k,nat:null,sec:{}};return _avC}
const avNat=()=>{const c=avCalc();if(!c.nat)c.nat=avBest(allPl());return c.nat};
const avSecList=id=>id===HOME_SEC?players():(SECP[id]?SECP[id].list:null);
const avSec=id=>{const c=avCalc();if(!c.sec[id]){const l=avSecList(id);if(!l)return{list:[],set:new Set()};c.sec[id]=avBest(l)}return c.sec[id]};
const avKind=p=>{if(!p||!p.key||p.sample)return '';if(avReady()&&avNat().set.has(p.key))return 'nat';return avSec(p.ext&&p.sec?p.sec:HOME_SEC).set.has(p.key)?'sec':''};
const AVT=p=>{const k=avKind(p);return k==='nat'?'<em class="avt">ALL-VARSITY</em>':k==='sec'?'<em class="avt s">ALL-SECTION</em>':''};
/* v790 (owner): a championship ring beside a champion player's name (replaces the gold outline round his picture) */
const CHRING=p=>{const dv=p&&!p.ext&&FG_SPORT==='fb'&&champOf(p.school);return dv?'<em class="chring" role="img" aria-label="Champion" title="'+esc(dv)+' champion"><svg viewBox="0 0 24 24"><circle cx="12" cy="15" r="6.5" fill="none" stroke="#FFC23D" stroke-width="3"/><path d="M12 1.5l4.5 4.2L12 10.5 7.5 5.7z" fill="#FFF3C4" stroke="#FFC23D" stroke-width="1.2"/></svg></em>':''};
const T10b=p=>(p?VCK(p.name,p.school,p.sec):'')+CHRING(p)+(isT10(p)?'<em class="top10">TOP 10</em>':'')+POTWT(p);
const T10=p=>T10b(p)+AVT(p);
const T10W=(p,h)=>{const a=T10(p);return a?`<span class="nmt">${h}${a}</span>`:h};
/* v494: grad year next to the grade (a Sr in the 2026-27 season graduates in 2027) */
const gYr=g=>g>=1&&g<=4?2031-g:0,gLbl=g=>g>=1&&g<=4?`${GRL[g]} \u2019${String(gYr(g)).slice(2)}`:'';
const gtag=p=>p&&p.gr?`<span class="gr" title="Class of ${gYr(p.gr)}">${gLbl(p.gr)}</span>`:'';
/* v889 (owner Dec 2): the 'through' label in stats.js said Week 14 while it already held week 15 stat lines, so week-15 hands never saw their stats and 5 Card Draw / props waited. The newest week that has data now counts, whatever the label says. */
const MPDW=MP?(()=>{let m=0;for(const p of MP.players)for(const k in p.w){if(+k>m)m=+k}return m})():0;
const MPW=MP?Math.max(WEEKS,+((/Week\s+(\d+)/.exec(MP.through||'')||[])[1])||0,MPDW):WEEKS; /* v511: stats can run past WEEKS (week 13 playoffs) */
/* v512 (owner): football weeks PO_FROM+ are called Playoffs (1, 2); basketball sets PO_FROM=99 */
const PO_FROM=12;
const WKL=(w,short)=>w>=PO_FROM?'Playoffs '+(w-PO_FROM+1):(short?'Wk ':'Week ')+w;
const mpP=MP?MP.players.map(p=>({key:'mp'+p.id,gr:p.g||0,name:p.n,school:p.s,pos:p.p,sub:['CB','S'].includes(p.u)?'DB':(p.u||p.p),mp:true,tw:!!p.tw,sample:false,
  games:Array.from({length:MPW},(_,i)=>{const gl=p.gm&&p.gm[i+1]&&p.gm[i+1].length?p.gm[i+1]:null;let l=p.w[i+1];if(gl)l=MPK.map((k,j)=>gl.reduce((a,r)=>a+(+r.s[j]||0),0));
  /* a week holds the SUM of the player's games that week; n = how many games (basketball can play twice a week), gl = each game's own line */
  return l?{stat:Object.fromEntries(KEYS.map(k=>[k,0]).concat(MPK.map((k,j)=>[k,l[j]||0]))),ver:'maxpreps',n:gl?gl.length:(l[MPK.length]||1),gl:gl?gl.map(r=>({d:r.d,o:r.o,stat:Object.fromEntries(KEYS.map(k=>[k,0]).concat(MPK.map((k,j)=>[k,+r.s[j]||0])))})):null}:null})})):[];
/* two-way players: if he was on the field at all (offense or defense), the game counts for both of his cards.
   A side with no stats that week gets a 0 line, so it counts as a game played worth 0 points. */
/* No cross-crediting: an offense card scores only offense, a defense card only defense.
   A one-card player who also has stats on the other side of the ball gets a second card (key + 'x') for that side,
   and his original card keeps only its own side. Kick return TDs stay with the offense card. */
const OFFK=['passYd','passTD','int','rushYd','rushTD','rec','recYd','recTD','fumLost','retTD','rushAtt'],DEFK=['tkl','tfl','sack','dInt','pbu','ff','fr','dTD'];
let _z0=null,_z0k=null;const zeroStat=()=>{if(_z0k!==KEYS||!_z0){_z0k=KEYS;_z0=Object.fromEntries(KEYS.map(k=>[k,0]))}return Object.assign({},_z0)};   /* cached template: a fresh copy each call, built once */
const keepOnly=(st,ks)=>{const o=zeroStat();ks.forEach(k=>o[k]=st[k]||0);return o};
/* owner Dec 6: position estimates from the DOMINANT stat profile (same rules as tools/sections/rosters.py fb_guess_off / fb_guess_def):
   QB only when passing is most of his yards (100+ yds or 2+ TD), else RB or WR by rushing vs receiving; defense: pass rush (sacks + half TFL)
   vs coverage (INT + half PBU) per tackle, mostly tackles = LB. Used only when his roster lists no position for that side. */
const offGuess=tot=>tot('passYd')>tot('rushYd')+tot('recYd')&&(tot('passYd')>=100||tot('passTD')>=2)?'QB':tot('rushYd')||tot('recYd')?(tot('rushYd')>=tot('recYd')?'RB':'WR'):(tot('rushTD')>tot('recTD')+tot('rec')?'RB':'WR');
const defGuess=tot=>{const n=Math.max(tot('tkl'),1),ru=(tot('sack')+.5*tot('tfl'))/n,cv=(tot('dInt')+.5*tot('pbu'))/n;return ru>=.15&&ru>=cv?'DL':cv>=.1?'DB':'LB'};
function mpSplit(mpP){const add=[];for(const p of mpP){if(p.tw||p.pos==='K')continue;const isD=p.pos==='DEF',mine=isD?DEFK:OFFK,theirs=isD?OFFK:DEFK;
  if(!p.games.some(g=>g&&theirs.some(k=>g.stat[k])))continue;
  const t={...p,key:p.key+'x',tw:true,games:p.games.map(g=>g&&theirs.some(k=>g.stat[k])?{...g,stat:keepOnly(g.stat,theirs)}:null)};
  const tot=k=>t.games.reduce((a,g)=>a+(g?g.stat[k]:0),0);
  if(isD){t.pos=offGuess(tot);t.sub=t.pos}
  else{t.pos='DEF';t.sub=defGuess(tot)}
  t.est=1;   /* owner Dec 6: the second side's position is an estimate unless his roster lists one (next line) */
  if(p.alt){if(isD){if(/^(QB|RB|WR|TE)$/.test(p.alt)){t.pos=t.sub=p.alt;t.est=0}}else if(/^(DL|LB|DB)$/.test(p.alt)){t.sub=p.alt;t.est=0}t.alt=''}   /* v493: the roster says what he plays on the other side */
  p.games=p.games.map(g=>g&&{...g,stat:keepOnly(g.stat,mine)});p.tw=true;p.twin=t.key;t.twin=p.key;add.push(t)}
  mpP.push(...add)}mpSplit(mpP);
/* two-way players: if he was on the field at all (offense or defense), the game counts for both of his cards.
   A side with no stats that week gets a 0 line, so it counts as a game played worth 0 points. */
function mpTwoWay(mpP){const by=new Map(mpP.map(p=>[p.key,p])),done=new Set();
  /* v274: which side (offense/defense) each school has box-score stats for, per week. If MaxPreps has no offensive stats for a school that
     week (Bishop's weeks 10-11), its two-way players' offense cards get no game there instead of a 0 line. */
  const side={};for(const q of mpP)q.games.forEach((g,i)=>{if(!g)return;const k=q.school+'|'+i,o=side[k]||(side[k]={o:0,d:0,no:0,nd:0});if(OFFK.some(x=>g.stat[x]))o.no++;if(DEFK.some(x=>g.stat[x]))o.nd++;o.o=o.no>=3;o.d=o.nd>=3});   /* 3+ players = a real box score (one hand-entered line doesn't count) */
  for(const p of mpP){if(!p.tw||done.has(p.key))continue;const d=by.get(p.twin||(/[od]$/.test(p.key)?p.key.slice(0,-1)+(p.key.endsWith('o')?'d':'o'):''));if(!d)continue;
  p.twin=d.key;d.twin=p.key;done.add(p.key);done.add(d.key);
  for(const x of [p,d]){const ks=x.pos==='DEF'?DEFK:OFFK;x.games=x.games.map(g=>g&&{...g,stat:keepOnly(g.stat,ks)})}
  for(let i=0;i<p.games.length;i++){const a=p.games[i],b=d.games[i],sd=side[p.school+'|'+i]||{},need=x=>x.pos==='DEF'?sd.d:sd.o;if(a&&!b&&need(d))d.games[i]={stat:zeroStat(),ver:'maxpreps',zero:1};else if(b&&!a&&need(p))p.games[i]={stat:zeroStat(),ver:'maxpreps',zero:1}}}}mpTwoWay(mpP);
/* jersey numbers (props cards print them): jerseys.js = {fb|bb: {'name|school' lower-case: '8'}} from the San Diego MaxPreps rosters (tools/sections/sd_jerseys.py) */
(()=>{const J=window.JERSEYS&&JERSEYS[FIELDS.QB?'fb':'bb'];if(!J)return;const nk=x=>String(x||'').trim().toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ');
  for(const p of mpP){const j=J[nk(p.name)+'|'+nk(p.school)];if(j)p.jn=j}})();
/* ---------- v490 section players: every other section gets the SAME pages San Diego has ----------
   api/v1/sections/<id>/<sport>/weekly.json holds each player's line for every game. It is loaded when you pick that section and turned into
   the same player objects the San Diego code uses (weeks, two-way cards, TOP 10, Players of the Week), so the Players and Stats tabs, the
   player card, trends and best games all run on the one set of code. These players are view only: `ext` keeps them out of leagues, lineups,
   packs and picks (players() never returns them). Keys are 'x' + the box-score id. */
const SECP={};
const SEC_W1=(()=>{try{const g=(window.VARSITY_GAMES.games||[]).find(x=>x.w&&x.d),m=new Date(g.d+'T12:00:00Z');m.setUTCDate(m.getUTCDate()-(m.getUTCDay()+6)%7);return m.getTime()-(g.w-1)*7*864e5}catch(_){return Date.UTC(2026,7,17,12)}})();
const wkOf=d=>Math.max(1,Math.floor((new Date(d+'T12:00:00Z').getTime()-SEC_W1)/(7*864e5))+1);
function secBuild(j,sec){
  const K=j.keys||[],P=(j.players||[]).filter(r=>!isFakeName(r[1],r[2])),FB=!!FIELDS.QB,TX=secTx(j,(j.players||[]).filter(r=>isFakeName(r[1],r[2])),(r,add)=>(r[4]||[]).forEach(g=>{const f=g[2]||[];for(let i=0;i<f.length;i+=2)add(r[2],K[f[i]],f[i+1])}));if(!P.length||(!FB&&P.some(r=>!r[3]||!FIELDS[r[3]])))return null;   /* football guesses a missing position below; other sports need one */
  let W=WEEKS;P.forEach(r=>(r[4]||[]).forEach(g=>{if(g[0])W=Math.max(W,wkOf(g[0]))}));
  const list=P.map(r=>{
    const by={};(r[4]||[]).forEach(g=>{if(!g[0])return;const st=zeroStat(),f=g[2]||[];for(let i=0;i<f.length;i+=2){const k=K[f[i]];if(k in st)st[k]=+f[i+1]||0}const w=wkOf(g[0]);(by[w]=by[w]||[]).push({d:g[0],o:g[1]||'',stat:st})});
    const games=Array.from({length:W},(_,i)=>{const gl=by[i+1];return gl?{stat:gl.length>1?sum(gl.map(x=>x.stat)):gl[0].stat,ver:'maxpreps',n:gl.length,gl:gl.length>1?gl:null,o:gl[0].o,d:gl[0].d}:null});
    const tot=k=>games.reduce((a,g)=>a+(g?g.stat[k]||0:0),0);
    /* v493: r[5] defensive group, r[6] grade, r[7] other-side position come from the team's roster (blank until rosters are in: guessed from stats) */
    const pos=r[3]&&FIELDS[r[3]]?r[3]:DEFK.some(k=>tot(k))?'DEF':'RB',sub=pos!=='DEF'?pos:/^(DL|LB|DB)$/.test(r[5]||'')?r[5]:defGuess(tot);
    /* r[8] (owner Dec 6): 1 = no listed position for this side, so pos/sub is an estimate from his dominant stats (tools/sections/rosters.py) */
    const est=+r[8]||(r[3]&&FIELDS[r[3]]&&(pos!=='DEF'||/^(DL|LB|DB)$/.test(r[5]||''))?0:1);
    const o={key:'x'+r[0],sec,ext:true,gr:+r[6]||0,alt:r[7]||'',name:r[1],school:r[2],pos,sub,est,mp:true,tw:false,sample:false,games};if(r[9])o.jn=String(r[9]);return o});   /* r[9]: jersey number */
  mpSplit(list);mpTwoWay(list);
  const map=Object.fromEntries(list.map(p=>[p.key,p]));for(const o in j.alias||{}){const p=map['x'+j.alias[o]];if(p)map['x'+o]=map['x'+o+'x']=p}   /* merged duplicate ids: saved cards still open */
  return{list,map,W,hasTE:list.some(p=>p.pos==='TE'),hasGr:list.some(p=>p.gr>0),teamx:TX};
}
/* v491: until a section's weekly file exists, build the SAME player objects from players.json (season totals): one entry holding the whole
   season (n = games played), flagged totN. Every page then uses the San Diego layout; only the week-by-week parts (Players of the Week,
   trends, best single games, weekly chart, week filter) wait for the weekly file. */
function secBuildTot(j,sec){
  const C=j.columns||[],K=C.slice(5),P=(j.players||[]).filter(r=>!isFakeName(r[0],r[1])),TX=secTx(j,(j.players||[]).filter(r=>isFakeName(r[0],r[1])),(r,add)=>K.forEach((k,x)=>add(r[1],k,r[5+x])));if(!P.length||!FIELDS.QB)return null;
  const list=P.map((r,i)=>{const st=zeroStat();K.forEach((k,x)=>{if(k in st)st[k]=+r[5+x]||0});
    const pos=r[2]&&FIELDS[r[2]]?r[2]:DEFK.some(k=>st[k])?'DEF':'RB',sub=pos!=='DEF'?pos:st.sack>=2&&st.sack>=st.dInt+st.pbu/2?'DL':st.dInt+st.pbu>=3?'DB':'LB',n=Math.max(1,+r[3]||1);
    return{key:'x'+sec+i,sec,ext:true,totN:n,gr:0,name:r[0],school:r[1],pos,sub,mp:true,tw:false,sample:false,games:[{stat:st,ver:'maxpreps',n,tot:1}]}});
  mpSplit(list);
  return{list,map:Object.fromEntries(list.map(p=>[p.key,p])),W:1,tot:true,teamx:TX};
}
/* the section's players, or null while loading / when its weekly file is not there yet (secState tells which) */
function secPl(id){if(!id||id===HOME_SEC||!SECTIONS[id])return null;if(SECP[id])return SECP[id];
  const k='wk:'+id;if(SBR.busy[k]||SBR.err[k])return null;SBR.busy[k]=1;
  const get=u=>sxfetch(u,{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status)),base='api/v1/sections/'+id+'/'+FG_SPORT+'/';
  const ov=get('ovr/'+(FG_SPORT==='fb'?'':'bb-')+id+'.json').catch(()=>null);   /* overalls load alongside the weekly file, not after it */
  get(base+'weekly.json').then(j=>{const b=secBuild(j,id);if(!b)throw 0;return ov.then(o=>{if(o){b.ov=o.ovr;b.end=o.end}return b})}).catch(()=>get(base+'players.json').then(j=>{const b=secBuildTot(j,id);if(!b)throw 0;return b}))
    .then(b=>{SECP[id]=b;b.list.forEach(p=>{if(p.school&&!SCH_SEC[p.school])SCH_SEC[p.school]=id})}).catch(()=>{SBR.err[k]=1}).finally(()=>{delete SBR.busy[k];secRender()});return null}
/* several sections can finish within a moment of each other (the national rank loads all of them): one redraw for the lot */
let _srT=0;const secRender=()=>{if(_srT)return;_srT=setTimeout(()=>{_srT=0;render()},60)};
const secTot=sc=>!!(sc&&SECP[sc]&&SECP[sc].tot);
/* v497: section loading screen: a field being "scouted" instead of plain Loading text */
const secLoad=(what,id,nm0)=>{const sc=(typeof SECTIONS!=='undefined'&&SECTIONS[id])||null,nm=nm0||(sc?sc.name:''),w=['Scouting','Pulling film on','Warming up','Lining up'][(nm.length+String(what).length)%4];
  return `<div class="sl${typeof FG_SPORT!=='undefined'&&FG_SPORT==='bb'?' bb':''}" role="status" aria-live="polite"><div class="sl-fld" aria-hidden="true"><i class="sl-yd"></i><i class="sl-yd"></i><i class="sl-yd"></i><i class="sl-yd"></i><i class="sl-yd"></i><i class="sl-scan"></i><i class="sl-ball"></i><i class="sl-shadow"></i></div><b class="sl-t">${w} ${nm?esc(nm):'the section'}</b><span class="sl-s">${esc(what)}<em class="sl-dots"><u>.</u><u>.</u><u>.</u></em></span><div class="sl-load" aria-hidden="true"><i></i></div></div>`};
/* draft pools for a whole state or the whole US: a state-by-state tile map that fills in as real sections land. States and sections are counted from what has actually loaded; the last step (ranking every player) is one more unit of the bar */
const AL_TILES='AK:0:0 ME:10:0 WI:5:1 VT:9:1 NH:10:1 WA:1:2 ID:2:2 MT:3:2 ND:4:2 MN:5:2 IL:6:2 MI:7:2 NY:8:2 MA:9:2 OR:1:3 NV:2:3 WY:3:3 SD:4:3 IA:5:3 IN:6:3 OH:7:3 PA:8:3 NJ:9:3 CT:10:3 CA:1:4 UT:2:4 CO:3:4 NE:4:4 MO:5:4 KY:6:4 WV:7:4 VA:8:4 MD:9:4 RI:10:4 AZ:2:5 NM:3:5 KS:4:5 AR:5:5 TN:6:5 NC:7:5 SC:8:5 DC:9:5 DE:10:5 OK:4:6 LA:5:6 MS:6:6 AL:7:6 GA:8:6 HI:0:7 TX:4:7 FL:9:7'.split(' ').map(x=>x.split(':'));
function areaLoad(a){
  const ids=areaSecs(a),by={},isIn=id=>id===HOME_SEC||SECP[id]||SBR.err['wk:'+id];let done=0,np=0;
  ids.forEach(id=>{const st=secSt(id),o=by[st]||(by[st]={t:0,d:0});o.t++;if(isIn(id)){o.d++;done++}np+=id===HOME_SEC?players().length:SECP[id]?SECP[id].list.length:0});
  const W=_arP[a],rank=!!(W&&!W.list),fr=Math.min(1,(done+(rank&&W.n?W.i/W.n:0))/(ids.length+1)),sts=Object.keys(by).filter(k=>k!=='DC'),stIn=sts.filter(k=>by[k].d>=by[k].t).length;   /* the DC tile fills in, but the count is the 50 states */
  const tiles=AL_TILES.map(([k,c,r])=>{const o=by[k],cl=!o?'off':o.d>=o.t?'on':o.d?'hot':'';return `<i class="al-t ${cl}" style="grid-column:${+c+1};grid-row:${+r+1}">${k}</i>`}).join('');
  const nm=a==='us'?'the whole nation':areaMulti(a)?areaStNm(a.slice(3)):(SECTIONS[a]||{}).full||(SECTIONS[a]||{}).name||'the section';
  return `<div class="al" role="status" aria-live="polite"><h3 class="al-h">Scouting ${esc(nm)}</h3><p class="al-p">${rank?'Ranking every player, best total points first.':'Every state loads once, then the draft board is yours.'}</p><div class="al-n"><b>${np.toLocaleString('en-US')}</b><span>players in</span></div><div class="al-g" aria-hidden="true">${tiles}</div><div class="al-f"><span>${stIn} of ${sts.length} ${sts.length===1?'state':'states'}</span><span>${done} of ${ids.length} sections</span></div><div class="al-b" aria-hidden="true"><i style="width:${Math.round(fr*100)}%"></i></div><p class="al-c">${rank?'Almost there: the draft room opens on its own.':'Pulling every section once so the whole board can be ranked.'}</p></div>`}
