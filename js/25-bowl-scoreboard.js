function vbTeams(){
  const pr=myProfile()||{},sc=pr.school||'',nm=x=>String(x||'').toUpperCase().replace(/[^A-Z0-9' ]/g,'').replace(/\b(HIGH SCHOOL|HIGH|ACADEMY|CHARTER|SCHOOL)\b/g,'').trim().slice(0,9)||'VARSITY';
  const col=x=>{const c=schCol(x);return c?{c1:c[0],c2:c[1]}:{c1:'#1d4ed8',c2:'#ffffff'}};
  const team=Object.assign({n:nm(sc)},col(sc)),opps=SD_SCHOOLS.filter(x=>x!==sc&&schCol(x)).map(x=>Object.assign({n:nm(x)},col(x)));
  return {team,opps,school:sc}}
function vbHTML(){const r=vbRec(),can=!!ME.uid&&ME.mode!=='guest';
  return `<section class="card rc-card"><div class="qh"><h3>Varsity Bowl</h3>${r.w||r.l||r.t?`<span class="muted">${r.w||0}-${r.l||0}${r.t?'-'+r.t:''}</span>`:''}</div>
  <p class="muted" style="text-align:center">A football game from above. Play as any school, or build a team from your own cards and train their attributes. Every play is a random pass concept. Pull back like a slingshot to snap and throw (or tap your running back for a handoff): the farther you pull, the farther it goes, and you aim by direction. After a catch, drag to run, flick to juke, tap to dive. Kick the extra point or go for 2. Play a quick game, or a season with playoffs. The better your cards, the faster, surer and tougher your players are.</p>
  ${can?'':'<p class="hint" style="text-align:center">Log in to play with your own cards. You will play with a demo team.</p>'}
  <div class="rco-modes" style="margin-top:10px"><button class="btn" data-act="vbOpen">Play</button></div>
  <p class="hint" style="text-align:center;margin-top:8px">Best played with your phone turned sideways.</p></section>`}
/* v820 (owner Nov 29): Varsity Bowl saves follow the account. Everything the game keeps in localStorage (playbook, career, training, seasons, lineups, builds, drills, film, win record) is
   merged with a private cloud copy (doc data/users/<uid>/vb, only you can read it) when the app opens and when you open the game, and pushed back while you play and when you close it.
   Merging only ever ADDS: plays are joined by id (newer edit wins, deleted plays stay deleted via PB.del), numbers keep the higher value, longer lists win, objects join key by key.
   Not synced: Settings and difficulty (they stay per device), the one-off fix marks. A reset (vs-vb-wipe) replaces the cloud copy instead of merging, so a reset sticks.
   If another account's save is on this device (vs-vb-sync = a different uid) it is NOT merged into this account: it is parked in vs-vb-bak and this account's cloud save is loaded. */
const VBS={busy:null,did:0};
const vbSkip=k=>!/^vs-vb(-|$)/.test(k)||/^vs-vb-(fix|settings|wipe|sync|bak|cfg)$/.test(k);
const vbKeys=()=>{const o=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&!vbSkip(k))o.push(k)}}catch(_){}return o};
function vbDeep(a,b){if(a==null)return b;if(b==null)return a;
  if(Array.isArray(a)&&Array.isArray(b))return b.length>a.length?b:a;
  if(typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=vbDeep(a[k],b[k]);return o}
  if(typeof a==='number'&&typeof b==='number')return Math.max(a,b);
  return a}
function vbMgPb(a,b){a=a||{};b=b||{};const del=vbDeep(a.del,b.del)||{},m=new Map();
  (b.plays||[]).forEach(p=>p&&p.id&&m.set(p.id,p));
  (a.plays||[]).forEach(p=>{if(!p||!p.id)return;const q=m.get(p.id);m.set(p.id,!q||(p.mt||0)>=(q.mt||0)?p:q)});
  const plays=[...m.values()].filter(p=>!(del[p.id]>(p.mt||0)));
  return Object.assign({},b,a,{plays,del,auto:a.auto||b.auto})}
const vbMerge=(k,a,b)=>k==='vs-vb-pbook'?vbMgPb(a,b):vbDeep(a,b);
const vbLoc=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}};
/* write=false while the game is open: the game owns localStorage then, so only the cloud copy is updated */
function vbSync(write){
  if(VBS.busy)return VBS.busy;
  if(ME.mode!=='live'||!ME.uid)return Promise.resolve(false);
  const uid=ME.uid,ref=DB.doc('data/users/'+uid+'/vb');
  return VBS.busy=(async()=>{try{
    const snap=await ref.get(),cd=(snap.exists&&snap.data())||{},ck=cd.k||{};
    let mark=null,wipe=null;try{mark=localStorage.getItem('vs-vb-sync');wipe=localStorage.getItem('vs-vb-wipe')}catch(_){}
    const out={},loc={};vbKeys().forEach(k=>{const v=vbLoc(k);if(v!=null)loc[k]=v});
    if(mark&&mark!==uid&&write!==false){
      /* someone else's save is on this device: park it, load this account's cloud save */
      try{localStorage.setItem('vs-vb-bak',JSON.stringify({uid:mark,at:Date.now(),k:loc}))}catch(_){}
      vbKeys().forEach(k=>localStorage.removeItem(k));try{localStorage.removeItem('vs-vb-wipe')}catch(_){}
      for(const k in ck)if(!vbSkip(k))localStorage.setItem(k,JSON.stringify(ck[k]));
      try{localStorage.setItem('vs-vb-sync',uid)}catch(_){}VBS.did=1;return true}
    if(mark&&mark!==uid)return false;
    if(wipe){Object.assign(out,loc);try{localStorage.removeItem('vs-vb-wipe')}catch(_){}}
    else for(const k of new Set([...Object.keys(loc),...Object.keys(ck)])){if(vbSkip(k))continue;const m=vbMerge(k,loc[k],ck[k]);if(m!=null)out[k]=m;
      if(write!==false&&m!=null){const t=JSON.stringify(m);if(t!==localStorage.getItem(k))localStorage.setItem(k,t)}}
    const pj=JSON.stringify(out);if(pj.length>900000){console.warn('vb sync: too big, skipped');return false}
    if(pj!==JSON.stringify(ck))await ref.set({k:out,at:Date.now(),v:1});
    if(write!==false)try{localStorage.setItem('vs-vb-sync',uid)}catch(_){}
    VBS.did=1;return true}catch(e){return false}finally{VBS.busy=null}})()}
/* when the app opens and you are logged in: join this device's save with your account's save (once per page load), and push when the page is hidden */
setInterval(()=>{if(document.hidden)return;if(!VBS.did&&!VBS.busy&&ME.mode==='live'&&ME.uid&&!document.querySelector('.vbx'))vbSync(true)},4000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&VBS.did&&!VBS.busy)vbSync(!document.querySelector('.vbx'))});
setInterval(()=>{if(document.querySelector('.vbx')&&VBS.did&&!VBS.busy)vbSync(false)},30000);
let vbOp=0;
function vbOpen(){
  if(FG_SPORT==='bb'||document.querySelector('.vbx')||vbOp)return;
  vbOp=1;Promise.race([vbSync(true).catch(()=>0),new Promise(r=>setTimeout(r,3000))]).then(()=>{vbOp=0;vbOpen2()},()=>{vbOp=0;vbOpen2()})}
function vbOpen2(){
  if(FG_SPORT==='bb'||document.querySelector('.vbx'))return;   /* v762 (owner): open to everyone (was admin only since v721) */
  const el=document.createElement('div');el.className='fgx vbx';el.setAttribute('role','dialog');el.setAttribute('aria-label','Varsity Bowl');
  el.innerHTML=`<iframe class="vbf" title="Varsity Bowl" allow="autoplay" style="position:absolute;border:0;background:#000" src="tools/gridiron/varsity-bowl.html?embed=1&b=${encodeURIComponent(APP_BUILD)}"></iframe><button class="fgx-x" aria-label="Close game" style="width:36px;height:36px;font-size:16px">✕</button>`;{const fr=el.querySelector('iframe.vbf'),oh=window.VS_OTA&&VS_OTA.bowl&&VS_OTA.bowl();if(fr&&oh){fr.removeAttribute('src');fr.srcdoc=oh}}
  document.body.appendChild(el);document.body.classList.add('fg-on');
  const fr=el.querySelector('iframe');
  /* v688: arrow keys pressed while the parent page has focus are passed into the game (jukes) */
  const kf=e=>{if(!document.querySelector('.vbx')){removeEventListener('keydown',kf);return}if(/^(Arrow(Up|Down|Left|Right)|[wasdWASDfFqQpPeEtT ]|Enter|Shift)$/.test(e.key)&&document.activeElement!==fr){e.preventDefault();try{fr.contentWindow.postMessage({vb:'key',k:e.key},'*')}catch(_){}}};addEventListener('keydown',kf);
  const send=()=>{try{const r=vbRoster(),t=vbTeams();fr.contentWindow.postMessage({vb:'init',team:t.team,opps:t.opps,school:t.school,pool:r.pool,real:r.real,admin:!!ME.admin,who:String((myProfile()||{}).name||'')},'*')}catch(_){}};
  const done=()=>{removeEventListener('message',on);el.remove();document.body.classList.remove('fg-on');setTimeout(()=>{try{vbSync(false)}catch(_){}},400);if(dirty&&!typing()){dirty=false;try{render(true)}catch(_){}}},
  on=e=>{const d=e.data;if(!d||!d.vb||e.source!==fr.contentWindow)return;
    if(d.vb==='ready')send();
    else if(d.vb==='close')done();
    else if(d.vb==='result'){try{useBump('vb')}catch(_){}try{const r=vbRec();if(d.tie)r.t=(r.t||0)+1;else if(d.win)r.w=(r.w||0)+1;else r.l=(r.l||0)+1;localStorage.setItem('vs-vb',JSON.stringify(r))}catch(_){}}};
  addEventListener('message',on);fr.addEventListener('load',send);setTimeout(send,600);
  el.querySelector('.fgx-x').addEventListener('click',done)}
function viewMini(){
  if(UI.mtab==='pkl'){UI.mtab='picks';UI.ltab='leagues';UI.lgk='pk';setTimeout(()=>{location.hash='#groups'},0)}
  if(!UI.mtab)UI.mtab='home';   /* step 2: the Play tab opens on its hub (the Bowl, then every minigame) */
  if(UI.mtab==='predict')UI.mtab=propCands().length?'props':'picks';   /* v287: Predict opens on Player props (Pick 'em when there are no lines yet) */
  const T0=UI.mtab==='spread'?'props':['picks','draw','props','sim','rc','fg',...(FG_SPORT==='bb'?['hb']:[]),...(FG_SPORT!=='bb'?['vb']:[])].includes(UI.mtab)?UI.mtab:'picks',T=T0==='props'||T0==='picks'||T0==='pkl'?'predict':T0,PT=T0==='props'?'props':T0==='pkl'?'pkl':'picks';
  const tkn=ME.uid&&ME.mode!=='guest'?`<div class="tok-wrap"><a class="tok-box shop-box" href="#shop" aria-label="Shop: open packs"><small>Shop</small><b><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9h16l-1 11H5zM8 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg></b></a><button type="button" class="tok-box" data-act="tokOpen" aria-label="Your tokens. Get more"><small>Your tokens</small><b>${coinIc(ME.uid)}${Math.round(bank(ME.uid))}<span class="tok-plus" aria-hidden="true">+</span></b></button></div>`:'';
  const inf=k=>typeof INFO[k][1]==='function'?INFO[k][1]():INFO[k][1];
  const head=`<div class="head mg-head"><div><h2>Minigames</h2><p>${T==='hb'?'One-on-one hoops against another player.':T==='vb'?'Pick a play, throw, run. Your cards set how good your players are.':T==='rc'?'Spin a school, pick a player. Best lineup wins.':T==='fg'?'Tap to keep the ball up and fly through the goals.':T==='sim'?'Draw a full 12-player team and swap players with respins. '+inf('sim'):T==='mock'?'Practice drafting. It never touches your leagues or tokens.':PT==='props'&&T==='predict'?'Over or under on a player’s stats. '+inf('ou'):T==='draw'?'Get dealt 5 random players each week and respin up to '+FC_REDRAWS+'. '+inf('redraw'):PT==='pkl'?'Pick every winner. Best accuracy wins.':'Pick the winners of upcoming games. '+inf('pickem')}</p></div>${tkn}</div>`;
  /* v289: game tiles with an icon and a colour each (gold glow on the one you're in) */
const MGI=(()=>{const w=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;return {
  vb:w('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M12 6v12M7 6v12M17 6v12M9 12h.01M15 12h.01"/>'),
  predict:w('<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 12.3l2.5 2.5 4.8-5.3"/>'),
  draw:w('<rect x="3.5" y="6.5" width="10" height="14" rx="2" transform="rotate(-12 8.5 13.5)"/><rect x="10.5" y="3.5" width="10" height="14" rx="2" transform="rotate(12 15.5 10.5)"/>'),
  sim:w('<path d="M7.5 4h9v5.2a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5v1.2A3 3 0 0 0 7.8 10M16.5 6h3v1.2a3 3 0 0 1-3.3 2.8M12 13.7V17M8.5 20h7M9.8 17h4.4"/>'),
  rc:w('<circle cx="12" cy="15" r="5.8"/><path d="M9 6.3L10.4 4h3.2L15 6.3 12 9.2z"/>'),
  fg:w('<path d="M12 20.5v-8M6 3.5V9a6 6 0 0 0 12 0V3.5"/>'),
  hoop:w('<circle cx="12" cy="4.6" r="2.6"/><ellipse cx="12" cy="11" rx="7" ry="2"/><path d="M5.4 12l2.6 7M18.6 12l-2.6 7M10 13l.8 6.4M14 13l-.8 6.4"/>')}})();
  const tabs=`<div class="mg-tiles mg-six" role="group" aria-label="Minigames">${[['predict','Predict',MGI.predict,'#2F6BFF'],['draw','5 Card Draw',MGI.draw,'#7A4DFF'],['sim','10-0',MGI.sim,'#FF4F6D'],['rc','Ring Chaser',MGI.rc,'#3DDC84'],['fg',FG_SPORT==='bb'?'Hoops':'Field Goal',FG_SPORT==='bb'?MGI.hoop:MGI.fg,'#FF9A1F'],...(FG_SPORT==='bb'?[['hb','1-on-1',MGI.rc,'#E65B28']]:[]),...(FG_SPORT!=='bb'?[['vb','Varsity Bowl',MGI.vb,'#1D9BF0']]:[])].map(([v,l,ic,c])=>`<button class="mg-tile" style="--tc:${c}" data-act="mtab" data-v="${v}" aria-pressed="${v===T}"><span class="mg-ti" aria-hidden="true">${ic}</span><b>${l}</b></button>`).join('')}</div>`;
  if(UI.mtab==='home')return `<div class="head mg-head"><div><h2>Play</h2><p>Minigames earn the tokens that open packs.</p></div>${tkn}</div><div class="t2 t2-play">${FG_SPORT==='bb'?t2Hoops():t2Bowl()}<section class="t2-ern" aria-labelledby="t2-ern-h"><div class="t2-ern-hd"><h2 id="t2-ern-h">Earn tokens</h2><p>Win a board, win a ${esc(PACKS.player.n)}.</p></div>${t2Minis(MGI)}</section></div>${tokBoardHub()}${activeCard()}`;
  const back=`<div class="t2-back"><button type="button" data-act="mtab" data-v="home">${t2ic('back',2.4)}<span>All games</span></button></div>`;
  /* v1014 (owner: make the Props / Pick 'em screen nicer): a slim switch, then the game's name big with one plain line; filters sit in one row of pills */
  const sub=T==='predict'?`<div class="pr-hd pr-${PT}"><div class="pr-sw" role="group" aria-label="Predict">${[['props','Player props','<path d="M7 10l5-5 5 5M7 14l5 5 5-5"/>'],['picks','Pick ’em','<path d="M6 21V4M6 4h12l-3 4.5 3 4.5H6"/>']].map(([v,l,ic])=>`<button type="button" data-act="mtab" data-v="${v}" aria-pressed="${PT===v}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>${l}</button>`).join('')}</div><h2>${PT==='props'?'Player props':'Pick ’em'}</h2><p>${PT==='props'?'Pick over or under on 2 to 8 players, then wager on the whole slip.':'Pick the winner of each game. Underdogs pay more.'}</p></div>`:'';
  const simBody=()=>viewSim().replace(/^<div class="head"><h2>[^<]*<\/h2><p>[\s\S]*?<\/p><\/div>/,'');
  return head+back+'<div class="mg-v2">'+sub+(T==='vb'?vbHTML():T==='hb'?hbHTML():T==='rc'?rcHTML():T==='fg'?fgHTML():T==='draw'?fcHTML():T==='mock'?mockHTML():T==='sim'?simBody():PT==='props'?propsHTML():PT==='pkl'?pklHTML():picksHTML())+'</div>';
}
/* ---------- v481 section browser: every other California section, read-only (schedule, scores, standings, teams) ----------
   Data is the JSON the collector commits to data/sections/ (index.json + one file per section). It is loaded only when you open a section, never at start-up, and it never touches GAMES, picks, wagers or leagues. San Diego keeps its full app. */
const SEC_URL='data/sections/';
/* v959: non-California section files (api/v1/sections/<id>/..., ovr/<id>.json, data/sections/<id>.json, plus index.json) live in Supabase Storage, refreshed every few minutes by the states job; if Storage fails the same path on this site is tried */
const SX_BASE='https://urdkamhsdjhzhrjwzyoq.supabase.co/storage/v1/object/public/sections/';
const sxu=u=>{const m=/^(?:api\/v1\/sections\/|ovr\/(?:bb-)?|data\/sections\/)([a-z]{2}-[a-z0-9-]+?)(?:\/|\.json)/.exec(u),c=m&&SECTIONS[m[1]];return c&&c.state&&c.state!=='CA'?SX_BASE+u:u};
const sxfetch=(u,o)=>{const x=sxu(u);return x===u?fetch(u,o):fetch(x,o).then(r=>r.ok?r:fetch(u,o),()=>fetch(u,o))};
const SBR={idx:null,data:{},busy:{},err:{}};
UI.sb=HOME_SEC;UI.psec=HOME_SEC;try{UI.pst=localStorage.getItem('vs-st')||''}catch(_){}if(UI.pst&&UI.pst!==secSt(HOME_SEC))UI.psec='ALL';
/* v613 (owner: the app showed every section for ~10 s after opening): a logged-in device starts on the section it landed on last time, so nothing heavy loads for All sections first */
try{const c=localStorage.getItem('vs-sec');if(c&&SECTIONS[c]&&localStorage.getItem('varsity-auth')){UI.psec=c;UI.sb=c}}catch(_){}
UI.sbt='sched';UI.sbw=null;UI.sbl='ALL';UI.sbtm=null;
function sbFetch(key,url,done,id){if(SBR.busy[key]||SBR.err[key])return;SBR.busy[key]=1;
  sxfetch(url,{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(done).catch(()=>{SBR.err[key]=1}).finally(()=>{delete SBR.busy[key];if(!id||UI.sb===id)render();else if(UI.tmS&&UI.tmS.sec===id)drawTeam(false)})}
function sbIdx(){if(!SBR.idx)sbFetch('idx',SEC_URL+'index.json',j=>{SBR.idx=j&&j.sections?j:{sections:{}};secAdd(SBR.idx);fetch(SX_BASE+'index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(x=>{if(x&&x.sections){Object.assign(SBR.idx.sections,x.sections);secAdd(SBR.idx);render()}}).catch(()=>{})});return SBR.idx}
function sbData(id){if(id&&id[0]==='*')return stMerge(id,'d');const d=SBR.data[id];if(!d)sbFetch(id,SEC_URL+id+'.json',j=>{SBR.data[id]=sbPrep(j)},id);return d}
/* one pass over a section's games for this sport: per-team records, the schools that play this sport, the Monday of each game's week */
function sbPrep(j){
  const games=(j.games||[]).filter(g=>g.sport===FG_SPORT).map(g=>Object.assign({wk:g.date?sbMon(g.date):''},g));
  const sch={};(j.schools||[]).forEach(s=>{sch[s.id]=s});
  const T={};const team=(id,name)=>{const k=id||'n:'+name;if(!T[k]){const s=sch[id]||{};T[k]=Object.assign({id:k,name:s.name||name,city:s.city||'',league:s.league||'',division:s.division||''},{w:0,l:0,t:0,pf:0,pa:0})}return T[k]};
  games.forEach(g=>{const h=team(g.home_id,g.home),a=team(g.away_id,g.away);if(g.hs==null||g.as==null)return;
    [[h,g.hs,g.as],[a,g.as,g.hs]].forEach(([x,f,o])=>{x.pf+=f;x.pa+=o;if(f>o)x.w++;else if(f<o)x.l++;else x.t++})});
  if(FG_SPORT==='fb')sb8Mark(j.brackets,games,T);
  return {section:j.section,synced:j.synced,partial:!!j.partial,brackets:j.brackets||{},games,teams:T,nSchools:Object.keys(T).length,played:games.filter(g=>g.hs!=null).length};
}
/* 8-man football: owner wants 8-man teams out of the Stats pages (their scores swamp Best offense). A team is 8-man if it played in an
   8-man/8-person/8-player playoff bracket, or if over half its games (3+) are against 8-man teams. SB8 = their names, for the Stats tab.
   Seeded with San Diego's four, since the home Stats tab can render before san-diego.json loads. */
const SB8=new Set(['Francis Parker','St. Joseph Academy','Julian','Borrego Springs']),sb8=s=>FG_SPORT==='fb'&&SB8.has(s);
function sb8Mark(br,games,T){const b8=new Set(Object.keys(br||{}).filter(k=>/\b8[- ]?(man|person|player)\b/i.test((br[k]||{}).name||''))),k=(id,n)=>id||'n:'+n,E=new Set();
  games.forEach(g=>{if(b8.has(g.bracket)){E.add(k(g.home_id,g.home));E.add(k(g.away_id,g.away))}});
  const opp={};games.forEach(g=>{const h=k(g.home_id,g.home),a=k(g.away_id,g.away);(opp[h]=opp[h]||[]).push(a);(opp[a]=opp[a]||[]).push(h)});
  for(let i=0;i<3;i++)for(const t in opp){const o=opp[t];if(!E.has(t)&&o.length>=3&&o.filter(x=>E.has(x)).length/o.length>.5)E.add(t)}
  E.forEach(t=>{if(T[t]){T[t].eight=1;SB8.add(T[t].name)}})}
function sbMon(d){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);return x.toISOString().slice(0,10)}
const sbDay=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';
const sbRec=x=>x.w+'-'+x.l+(x.t?'-'+x.t:'');
const sbPct=x=>x.w/((x.w+x.l+x.t)||1);
function sbChips(){
  const ix=(sbIdx()||{sections:{}}).sections;
  return stSecDD('sb',secFirst(Object.keys(SECTIONS)).map(k=>[k,SECTIONS[k].name]),UI.sb);
}
/* players of one section: every player in the API file (api/v1/sections/<id>/<sport>/players.json), loaded when you open it. Same layout as the San Diego Players tab: search, position chips, school filter, podium, ranked rows, Show more. */
SBR.pl={};SBR.pn=10;UI.sbq='';UI.sbpos='ALL';UI.sbsch='ALL';
/* v953: '*TX' = every section of a state merged into one, for the Stats and Deep Stats of "All of <state>". undefined while any section is still loading */
const secFullNm=id=>id&&id[0]==='*'?'All of '+(STATES[id.slice(1)]||id.slice(1)):SECTIONS[id].full;
function stMerge(id,k){const ids=stSecs(id.slice(1)),ps=ids.map(x=>k==='d'?sbData(x):sbPlayers(x)),ek=x=>k==='d'?x:'pl:'+x;
  if(ids.some((x,i)=>!ps[i]&&!SBR.err[ek(x)]))return undefined;const ok=ps.filter(Boolean),C=SBR.agg=SBR.agg||{},c=C[id+k];
  if(c&&c.ps.length===ok.length&&c.ps.every((p,i)=>p===ok[i]))return c.v;if(!ok.length){SBR.err[ek(id)]=1;return undefined}
  const sum=f=>ok.reduce((a,x)=>a+(x[f]||0),0);
  const v=k==='d'?(()=>{/* a game between two of the state's sections is in both files: count it once and rebuild the records */
      const seen=new Set(),games=[];ok.forEach(d=>d.games.forEach(g=>{const q=g.date+'|'+[g.home_id||g.home,g.away_id||g.away].sort().join('|');if(!seen.has(q)){seen.add(q);games.push(g)}}));
      const T={};ok.forEach(d=>{for(const t in d.teams)if(!T[t])T[t]=Object.assign({},d.teams[t],{w:0,l:0,t:0,pf:0,pa:0})});
      games.forEach(g=>{const h=T[g.home_id||'n:'+g.home],a=T[g.away_id||'n:'+g.away];if(!h||!a||g.hs==null||g.as==null)return;[[h,g.hs,g.as],[a,g.as,g.hs]].forEach(([x,f,o])=>{x.pf+=f;x.pa+=o;if(f>o)x.w++;else if(f<o)x.l++;else x.t++})});
      return {section:id,synced:ok[0].synced,partial:ok.some(d=>d.partial),brackets:{},games,teams:T,nSchools:Object.keys(T).length,played:games.filter(g=>g.hs!=null).length}})()
    :{columns:ok[0].columns,players:[].concat(...ok.map(p=>p.players)).sort((a,b)=>(b[4]||0)-(a[4]||0)),total:sum('total')};
  C[id+k]={ps:ok,v};return v}
function sbPlayers(id){if(id&&id[0]==='*')return stMerge(id,'p');const d=SBR.pl[id];if(!d)sbFetch('pl:'+id,'api/v1/sections/'+id+'/'+FG_SPORT+'/players.json',j=>{SBR.pl[id]=j&&j.players?Object.assign(j,{players:j.players.filter(r=>!isFakeName(r[0],r[1]))}):{players:[],columns:[],total:0}});return d}
const SB_POS=['ALL','QB','RB','WR','K','DEF'];
function sbPlList(D){
  const q=UI.sbq.trim().toLowerCase(),keys=D.columns.slice(5);
  const all=D.players.map((r,gi)=>({r,gi,fp:r[4],s:Object.fromEntries(keys.map((k,j)=>[k,r[5+j]||0]))}))
    .filter(x=>(UI.sbpos==='ALL'||x.r[2]===UI.sbpos)&&(UI.sbsch==='ALL'||x.r[1]===UI.sbsch));
  all.forEach((x,i)=>x.rank=i+1);
  return q?all.filter(x=>x.r[0].toLowerCase().includes(q)):all;
}
function sbPlRow(x){
  const r=x.r,pos=r[2]||'RB',per=r[3]?Math.round(r[4]/r[3]*10)/10:0;
  return `<button class="row" data-act="sbplayer" data-i="${x.gi}" role="listitem"><span class="rk">${x.rank}</span>${av(r[0],r[1],40)}
    <span class="who"><span class="nm"><b>${esc(r[0])}</b>${VCK(r[0],r[1])}${(q=>q?T10(q):x.gi<10?'<em class="top10">TOP 10</em>':'')(secFind(sbSecNow(),r[0],r[1],r[2]))}</span><i>${r[2]?pb(r[2]):''}<span>${slogo(r[1])}${esc(r[1])}</span></i></span>
    <span class="ln">${esc(line(pos,x.s))}</span>
    <span class="pt"><b>${f1(r[4])}</b><small>${per} per game</small></span></button>`;
}
function sbPlPodium(v){
  return `<div class="podium">${[1,0,2].map(i=>{const x=v[i],r=x.r;return `<button class="pod p${i+1}" data-act="sbplayer" data-i="${x.gi}"><span class="medal">${i+1}</span>${x.gi<10?'<em class="top10">TOP 10</em>':''}${av(r[0],r[1],i===0?64:52)}<b class="pn">${esc(r[0])}</b><span class="ps">${r[2]?pb(r[2]):''}<span>${slogo(r[1])}${esc(r[1])}</span></span><span class="pv">${f1(r[4])}</span><small>${r[3]?Math.round(r[4]/r[3]*10)/10:0} per game</small></button>`}).join('')}</div>`;
}
function sbLeads(D){
  if(UI.sbpos!=='ALL'||UI.sbq.trim()||UI.sbsch!=='ALL')return '';
  const out=SB_POS.filter(x=>x!=='ALL').map(ps=>{const r=D.players.find(y=>y[2]===ps);return r?`<button class="lead" data-act="sbpos" data-v="${ps}">${pb(ps)}<b>${esc(r[0])}</b><span class="pv2">${f1(r[4])}</span></button>`:''}).join('');
  return out?`<div class="leads-t">First Team All-Varsity</div><div class="leads" aria-label="Leader at each position">${out}</div>`:'';
}
/* a section player's card: season totals from the API (no weekly log, projections or lineups) in the same sheet as the San Diego cards */
function sbPlayerSheet(id,gi){
  const D=SBR.pl[id],r=D&&D.players[gi];if(!r)return '';
  const keys=D.columns.slice(5),st=Object.fromEntries(keys.map((k,j)=>[k,r[5+j]||0])),pos=r[2]||'RB',per=r[3]?r[4]/r[3]:0;
  const same=D.players.map((y,i)=>({y,i})).filter(o=>o.y[2]===r[2]),prk=same.findIndex(o=>o.i===gi)+1;
  const rows=keys.filter(k=>st[k]).map(k=>[k,st[k]]);
  const tr=rows.map(([k,v])=>`<tr><td>${esc(LABEL[k]||k)}</td><td class="n">${Math.round(v*10)/10}</td><td class="n">${(PTS[k]||0)?f1(v*PTS[k]):'—'}</td></tr>`).join('');
  return `<aside class="dp" role="dialog" aria-modal="true" aria-label="${esc(r[0])}"><div class="t2-back dp-back"><button type="button" data-act="close" id="dclose">${t2ic('back',2.4)}<span>Back</span></button></div>
    <div class="dh"><div class="dhl">${av(r[0],r[1],56)}<div><h2>${gi<10?`<span class="nmt">${esc(r[0])}<em class="top10">TOP 10</em></span>`:esc(r[0])}</h2><div class="sub">${r[2]?pb(r[2]):''}<span>${slogo(r[1])}${esc(r[1])}, ${r[3]} game${r[3]===1?'':'s'}</span></div></div></div></div>
    <div class="big"><div><span class="lbl">Season pts</span><b>${f1(r[4])}</b></div><div><span class="lbl">Per game</span><b>${f1(per)}</b></div><div><span class="lbl">${r[2]?esc(r[2])+' rank':'Rank'}</span><b>#${r[2]?prk:gi+1}</b></div></div>
    <div class="sx-tiles" style="margin:10px 0"><div class="sx-tile"><div class="sx-tb"><b>#${gi+1}</b><small>in ${esc(SECTIONS[id].name)}</small></div></div><div class="sx-tile"><div class="sx-tb"><b>${esc(line(pos,st))}</b><small>season line</small></div></div></div>
    <div class="scroll"><table><thead><tr><th>Stat</th><th class="n">Total</th><th class="n">Pts</th></tr></thead><tbody>${tr}</tbody></table></div>
    <p class="muted" style="font-size:.78rem;margin-top:8px">Season totals from box scores. Weekly logs and projections are only in San Diego for now.</p>
  </aside>`;
}
function openSbPlayer(gi){
  const id=sbSecNow();
  {const D=SBR.pl[id],r=D&&D.players[gi],q=r&&secFind(id,r[0],r[1],r[2]);if(q){openPlayer(q.key);return}}
  const h=sbPlayerSheet(id,gi);if(!h)return;
  const d=$('#drawer');d.dataset.id='';d.innerHTML=h;d.__html=h;d.hidden=false;const c=$('#dclose');if(c)c.focus();sheetPush();
}
function sbPlBody(id){
  const D=SBR.pl[id],rows=sbPlList(D),shown=Math.max(10,SBR.pn),vis=rows.slice(0,shown);
  if(!rows.length)return '<p class="empty">No players match these filters.</p>';
  const top=!UI.sbq.trim()&&vis.length>=3,rest=top?vis.slice(3):vis,left=rows.length-shown;
  const more=rows.length>10?`<div class="btns" style="justify-content:center">${left>0?`<button class="btn ghost" data-act="sbpmore">Show ${Math.min(10,left)} more (${fmtK(left)} left)</button>`:''}${shown>10?`<button class="btn ghost" data-act="sbpless">Show less</button>`:''}</div>`:'';
  return sbLeads(D)+(top?sbPlPodium(vis):'')+(rest.length?`<div class="board" role="list"><div class="row hd"><span class="rk">#</span><span></span><span class="who">Player</span><span class="ln">Stat line</span><span class="pt">Fantasy pts</span></div>${rest.map(sbPlRow).join('')}</div>`:'')+more;
}
function sbPlayersHTML(id){
  const D=sbPlayers(id),sec=SECTIONS[id];
  if(!D)return SBR.err['pl:'+id]?`<p class="empty">Player stats for the ${esc(sec.full)} are coming soon.</p>`:secLoad('Rounding up players',id);
  if(!D.players.length)return `<p class="empty">Player stats for the ${esc(sec.full)} are coming soon.</p>`;
  const schools=[...new Set(D.players.map(r=>r[1]))].sort((a,b)=>a.localeCompare(b));
  return `<div class="tools lite"><div class="sb"><span class="sw"><input id="sbq" type="search" placeholder="Search players" aria-label="Search players" value="${esc(UI.sbq)}"></span></div>
    <div class="chips" role="group" aria-label="Position">${SB_POS.map(x=>`<button class="chip" data-act="sbpos" data-v="${x}" aria-pressed="${UI.sbpos===x}">${x==='ALL'?'All':x}</button>`).join('')}</div>
    <label class="fld"><span>School</span><select data-act="sbsch"><option value="ALL">All schools</option>${schools.map(x=>`<option ${UI.sbsch===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label></div>
    <div class="qh"><h3>Players</h3><span class="muted">${D.total.toLocaleString()} in the section</span></div><div id="sb-list">${sbPlBody(id)}</div>`;
}
function sbTeamLink(t,fallback){return t?`<button class="tlk" data-act="sbteam" data-id="${esc(t.id)}">${esc(t.name)}</button>`:esc(fallback)}
/* ---- section views: same look as the San Diego Games and Stats pages ---- */
UI.sbgq='';UI.sbstq='';UI.sbtq='';UI.sbdv='ALL';UI.sbsort='az';UI.sbtn=60;UI.sbx={pos:'QB',k:'',per:false};
const sbLogo=(n,sz)=>slogo(n,sz)||av(n,n,sz);
const sbTD=(D,id,name)=>D.teams[id||'n:'+name];
function sbCard(g,D){
  const done=g.hs!=null&&g.as!=null,hw=done&&g.hs>g.as,aw=done&&g.as>g.hs;
  const side=(n,sc,win,t)=>`<div class="gm-t ${win?'win':''} ${done&&!win?'lose':''}">${sbLogo(n,26)}<b>${sbTeamLink(t,n)}</b><span class="gm-s">${done?sc:''}</span></div>`;
  return `<article class="gm"><div class="gm-h"><span>${done?'Final':esc(sbDay(g.date)+(g.time?' · '+g.time:''))}</span>${g.forfeit?'<span class="gm-k">Forfeit</span>':''}</div>${side(g.away,g.as,aw,sbTD(D,g.away_id,g.away))}${side(g.home,g.hs,hw,sbTD(D,g.home_id,g.home))}</article>`;
}
const sbWkN=m=>Math.floor((new Date(m+'T12:00:00Z').getTime()-SEC_W1)/(7*864e5))+1;
function sbWeeks(D){const weeks=[...new Set(D.games.map(g=>g.wk).filter(w=>w&&w>'2026-06'))].sort(),cur=weeks.find(w=>w>=sbMon(TODAY()))||weeks[weeks.length-1];return{weeks,cur}}
function sbSchedBody(D){
  const {weeks,cur}=sbWeeks(D),w=UI.sbw&&weeks.includes(UI.sbw)?UI.sbw:cur,q=UI.sbgq.trim().toLowerCase();
  const leagues=[...new Set(Object.values(D.teams).map(t=>t.league).filter(Boolean))].sort();
  const lg=UI.sbl!=='ALL'&&leagues.includes(UI.sbl)?UI.sbl:'ALL';
  let list=q?D.games:D.games.filter(g=>g.wk===w);
  if(q)list=list.filter(g=>(g.home+' '+g.away).toLowerCase().includes(q));
  if(lg!=='ALL')list=list.filter(g=>[sbTD(D,g.home_id,g.home),sbTD(D,g.away_id,g.away)].some(t=>t&&t.league===lg));
  list=list.slice().sort((a,b)=>(a.date<b.date?-1:a.date>b.date?1:0)||a.home.localeCompare(b.home));
  const total=list.length,st=t2Starters();
  return `${q?`<div class="t2-sh"><h2>Games for “${esc(UI.sbgq.trim())}”</h2><span>${total} ${total===1?'game':'games'}</span></div>`:''}
    ${total?t2Days(list.slice(0,240),g=>g.date,g=>t2SB(g,D,st),st)+(total>240?'<p class="t2-note">Showing the first 240. Search a team to narrow it down.</p>':''):'<p class="empty">No games '+(q?'match.':'this week.')+'</p>'}`;
}
function sbSched(D){
  const {weeks,cur}=sbWeeks(D);
  if(!weeks.length)return `<p class="empty">No ${FG_SPORT==='bb'?'basketball':'football'} games in this section yet.</p>`;
  const w=UI.sbw&&weeks.includes(UI.sbw)?UI.sbw:cur;
  const leagues=[...new Set(Object.values(D.teams).map(t=>t.league).filter(Boolean))].sort();
  const lim=new Date(Date.parse(TODAY()+'T12:00:00Z')+60*864e5).toISOString().slice(0,10);   /* next season's early games stay out of the strip (search still finds them) */
  return `<div class="t2-wks gm-wks" role="group" aria-label="Week">${[...weeks].filter(x=>x<=lim||x===w).reverse().map(x=>`<button type="button" data-act="sbw" data-v="${x}" aria-pressed="${x===w}">${WKL(sbWkN(x))}</button>`).join('')}</div>
    <div class="t2-row2"><input id="sbgq" class="t2-q" type="search" placeholder="Search a team" aria-label="Search a team" value="${esc(UI.sbgq)}">${leagues.length?t2Sel('sbl',leagues,UI.sbl,'All leagues','League'):''}</div>
    <div id="sb-glist">${sbSchedBody(D)}</div>`;
}
function sbStandBody(D){
  const q=UI.sbstq.trim().toLowerCase(),dv=UI.sbdv,by={};
  Object.values(D.teams).filter(t=>t.w+t.l+t.t>0&&(dv==='ALL'||t.division===dv)&&(!q||t.name.toLowerCase().includes(q))).forEach(t=>{const k=t.league||t.division||'Other';(by[k]=by[k]||[]).push(t)});
  const keys=Object.keys(by).sort((a,b)=>a.localeCompare(b));
  if(!keys.length)return '<p class="empty">No results yet.</p>';
  return keys.map(k=>{const l=by[k].sort((a,b)=>sbPct(b)-sbPct(a)||(b.pf-b.pa)-(a.pf-a.pa)||a.name.localeCompare(b.name));
    return `<section class="card"><div class="qh"><h3>${esc(k)}</h3><span class="muted">${l.length} ${l.length===1?'team':'teams'}</span></div><div class="scroll"><table><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th></tr></thead><tbody>${l.map((t,i)=>`<tr><td class="rk">${i+1}</td><td><span class="sch">${sbLogo(t.name,22)}<b>${sbTeamLink(t)}</b></span></td><td>${sbRec(t)}</td><td>${t.pf}</td><td>${t.pa}</td></tr>`).join('')}</tbody></table></div></section>`}).join('');
}
