function viewGroups0(){
  const gs=myGroups(),g=curGroup(),gA=g?lgArea(g):HOME_SEC,gLeft=gA===HOME_SEC?0:areaLeft(gA);
  /* v971: New league is a full-screen step flow (name, then format and roster, then the invite screen). Every field stays in
     one form so the submit handler reads them as before; UI.cl keeps the answers if a background render redraws the form. */
  const cl=UI.cl||(UI.cl={step:1,name:'',mode:'draft'});
  const md=(v,t,s)=>`<label class="lg-mode"><input type="radio" name="lg-mode" value="${v}"${(cl.mode||'draft')===v?' checked':''}><span><b>${t}</b><small>${s}</small></span></label>`;
  const newForm=`<form class="lg5-flow" id="create-form" data-step="${cl.step===2?2:1}" novalidate>
      <div class="lg5-st" data-s="1"><h2>Name your league</h2><p>Your friends see this name when they join.</p>
        <input id="new-name" maxlength="32" placeholder="Friday Night Crew" autocomplete="off" aria-label="League name" enterkeyhint="next" value="${esc(cl.name||'')}">
        <button class="btn fz-go" type="button" data-act="lgStep" data-v="2">Next</button></div>
      <div class="lg5-st" data-s="2"><h2>How do you want to play?</h2><p>Pick a format. Everything else starts on the usual settings.</p>
        <div class="lg-modes" role="radiogroup" aria-label="League format">${md('draft','Snake draft','Take turns picking real players. Each player is on one team.')}${md('pk','Weekly Pick ’em','Pick the winner of every game. Best percent correct wins. No draft.')}${md('budget','Budget','Build a team under '+money(CAP_FULL)+'. Friends can pick the same players.')}</div>
        <label class="lg5-size"><span><b>Teams</b><small>The league is full once this many have joined.</small></span><select id="new-size" aria-label="Number of teams">${Array.from({length:LG_MAX-1},(_,i)=>i+2).map(n=>`<option value="${n}"${n===(+cl.size||LG_SIZE)?' selected':''}>${n}</option>`).join('')}</select></label>
        <details class="ro-wrap lg5-ro" id="ro-new-d"${cl.roOpen?' open':''}><summary><span><b>Roster spots</b><small id="ro-new-sum">${esc(rosterText(cl.ro||ROSTER_DEFAULT))}</small></span><em>Edit</em></summary><p>Bench players do not score. Swap them into a starting spot any time after the draft.</p>${rosterPickerHTML('ro-new',cl.ro||ROSTER_DEFAULT)}</details>
        ${lgBuyOk()?`<label class="lg5-size lg5-buy"><span><b>Buy-in</b><small>Optional. Tokens every team pays to join, winner takes all. Set it now: it can’t be changed later.</small></span><select id="new-buy" aria-label="Buy-in in tokens">${LG_BUYS.map(v=>`<option value="${v}"${v===(+cl.buy||0)?' selected':''}>${v?v.toLocaleString():'None'}</option>`).join('')}</select></label>`:''}
        ${areaSel('new-sec',cl.sec||secOfProfile(myProfile()))}
        <button class="btn fz-go" type="submit">Create league</button></div></form>`;
  const joinForm=`<form class="lg5-flow" id="join-form"><div class="lg5-st"><h2>Join a league</h2><p>Type the invite code a friend sent you.</p>
      <input id="join-code" maxlength="12" placeholder="FNL-7Q2K" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Invite code" value="${esc(UI.joinCode||'')}">
      <button class="btn fz-go" type="submit">Join league</button></div></form>`;
  const pks=myPKL(),pkMode=!!pks.length&&(UI.lgk==='pk'||!g),pkg=pkMode?(pks.find(x=>x.id===UI.pkli)||pks[0]):null;if(pkg)UI.pkli=pkg.id;
  const fmt=x=>x.mode==='budget'?'Budget':'Snake draft',curId=pkMode?(pkg&&pkg.id):(g&&g.id),curL=pkMode?pkg:g,tot=gs.length+pks.length;
  const rankOf=x=>{try{const st=standingsOf(x),i=st.findIndex(y=>y.uid===ME.uid);return i>=0?`You’re #${i+1} of ${st.length}`:''}catch(_){return ''}};
  /* 5B: one pill opens every league (and New league / Join with code); Mock draft is a chip beside it */
  const lp=UI.lgp||(!g&&!pkMode&&UI.joinCode?'join':null);
  const mrow=(x,kind)=>{const n=Object.keys(x.members).length,on=x.id===curId&&(kind==='pk')===!!pkMode,rk=kind==='pk'?'':rankOf(x);
    return `<button class="fz-mi${on?' on':''}" role="menuitem" data-act="${kind==='pk'?'pklSel':'group'}" ${kind==='pk'?`data-v="${esc(x.id)}"`:`data-id="${esc(x.id)}"`}><span><b>${esc(x.name)}</b><small>${kind==='pk'?'Pick ’em':fmt(x)} · ${n} ${kind==='pk'?(n===1?'player':'players'):(n===1?'team':'teams')}${rk?' · '+rk:''}</small></span>${on?FZI.check:FZI.chev}</button>`};
  const msec=(t,list,kind)=>list.length?`<div class="fz-ms"><span>${t}</span>${list.map(x=>mrow(x,kind)).join('')}</div>`:'';
  const menu=UI.lgMenu?`<div class="fz-menu" role="menu" aria-label="Your leagues">${msec('Snake draft',gs.filter(x=>x.mode!=='budget'),'')}${msec('Budget',gs.filter(x=>x.mode==='budget'),'')}${msec('Pick ’em',pks,'pk')}
      <div class="fz-mf"><button class="fz-chip" data-act="lgPanel" data-v="new">${FZI.plus}New league</button><button class="fz-chip" data-act="lgPanel" data-v="join">${FZI.key}Join with code</button></div></div>`:'';
  const topRow=`<div class="fz-bar fz-top">${tot?`<div class="fz-sww"><button class="fz-sw" data-act="lgMenu" aria-haspopup="menu" aria-expanded="${!!UI.lgMenu}"><span>${curL?esc(curL.name):'Choose a league'}</span>${tot>1?`<em aria-label="${tot} leagues">${tot}</em>`:''}${FZI.caret}</button>${menu}</div>`:''}<button class="fz-chip" data-act="ltab" data-v="mock">${FZI.mock}Mock draft</button></div>`;
  /* v971: New league, Join with code and the invite screen right after creating a league take the whole tab */
  const nwK=UI.lgNew&&UI.lgNew.k,nw=nwK?(nwK==='pk'?S.fgroups:S.groups)[UI.lgNew.id]:null;
  if(nw||lp==='new'||lp==='join'){
    const bar=`<div class="fz-bar fz-top lg5-fb">${nw?'':`<button class="fz-chip fz-bk" data-act="lgBack">${FZI.back}Back</button>`}<span class="fz-now" id="lg5-stp">${nw?'Step 3 of 3':lp==='new'?'Step '+(cl.step===2?2:1)+' of 3':''}</span></div>`;
    if(!nw)return bar+(lp==='new'?newForm:joinForm);
    return bar+`<section class="lg5-flow"><div class="lg5-st"><h2>Invite your friends</h2><p>${esc(nw.name)} is ready. Send your friends this code. They tap Join with code in Fantasy and type it in.${refQ()?` Friends new to Varsity who sign up from your text get ${refPayTxt()}, and so do you.`:''}</p>
      <div class="lg5-code"><code id="code">${esc(nw.code)}</code><button class="fz-chip" data-act="copy" data-code="${esc(nw.code)}">Copy</button></div>${nw.cb===ME.uid?`<p class="lgt-rew">+${LG_REW} tokens for each friend who joins</p>`:''}${+nw.buy?`<p class="lgt-rew lgt-mu">Buy-in ${(+nw.buy).toLocaleString()} tokens a team. The champion takes the pot.</p>`:''}
      <button class="btn fz-go" data-act="${nwK==='pk'?'pklInv':'smsInv'}" data-gid="${esc(UI.lgNew.id)}">Text invite</button>
      <button class="lg5-skip" data-act="lgNewDone">Go to league</button></div></section>`;
  }
  if(pkMode)return `<div class="head"><h2>My leagues</h2><p>Pick every winner. Best accuracy wins.</p></div>`+topRow+pklHTML(true);
  if(!g)return `<div class="head"><h2>My leagues</h2><p>Build a lineup and face a friend every week.</p></div>
    ${fzNone()}`;
  /* v978: a league's players load first (a whole state or all US is many files, fetched at once) */
  if(gLeft){const n=areaSecs(gA).length,rk=_arP[gA]&&!_arP[gA].list;return topRow+secLoad(rk?'Ranking every player':areaMulti(gA)?`Loading ${n-gLeft} of ${n} sections`:'Rounding up players',gA,gA==='us'?'the whole country':areaMulti(gA)?areaStNm(gA.slice(3)):'')}
  const ids=Object.keys(g.members),cw=CURW(),mem=UI.member&&g.members[UI.member]?UI.member:ME.uid;
  const st=standingsOf(g),myI=st.findIndex(x=>x.uid===ME.uid),me=st[myI];
  /* this week's matchup */
  const po=poBuild(g),poW=po&&cw>=PO_W0,pr=lgPairs(g,cw).find(p=>p.includes(ME.uid));
  const opp=pr?(pr[0]===ME.uid?pr[1]:pr[0]):null;
  const mySc=lineupWeek(g.id,ME.uid,cw),opSc=opp?lineupWeek(g.id,opp,cw):0;
  const poGm=poW?poGameOf(po,ME.uid,cw):null,poRd=poGm?(poGm.tb?po.tbRounds:po.rounds)[poGm.round].n:'',poIn=poW&&po.seeds.includes(ME.uid);
  const poMsg=!poW?'':poIn?(poGm&&poGm.a&&poGm.b?'':po.byes.includes(ME.uid)&&cw===PO_W0?'You have a first-round bye. Your next game is week '+(PO_W0+1)+'.':poGm?'Waiting for your opponent to be decided.':'Your season is over.'):po.tbSeeds.includes(ME.uid)?(poGm&&poGm.a&&poGm.b?'You’re in the Toilet Bowl. Win to get out; lose the final and you finish last.':'You’re out of the Toilet Bowl. You didn’t finish last.'):'Your team missed the playoffs. Follow the bracket below.';
  /* 5B scoreboard: this week's score (yours in gold), records and places, and a projected-final bar.
     Projected final = points already in plus the projection for every starter still to play. */
  const fzFin=u=>{const ro=lineupOf(g.id,u);let t=0;for(const s of slotsFor(g.id)){const p=pByKey(ro[s.k]);if(p)t+=fzWkPts(p,cw)}return Math.round(t*10)/10};
  const fzPlayed=u=>{const ro=lineupOf(g.id,u),ps=slotsFor(g.id).map(s=>pByKey(ro[s.k])).filter(Boolean);return [ps.filter(p=>p.games[cw-1]).length,ps.length]};
  const fzRec=u=>{const x=st.find(y=>y.uid===u);return x?`${x.rec.w}-${x.rec.l}${x.rec.t?'-'+x.rec.t:''}`:''};
  const fzPlc=u=>{const i=st.findIndex(y=>y.uid===u);return i>=0?ordinal(i+1)+' of '+st.length:''};
  const fzSide=(u,sc,op)=>`<div class="fz-tm${op?' op':''}"><span class="fz-n">${f1(sc)}</span><b>${crestOr(u,22)}<span>${nmC(u,esc(u===ME.uid?(nm(u)==='Former member'?'You':nm(u)):nm(u)))}</span></b><small>${[u===ME.uid?'You':'',fzRec(u),fzPlc(u)].filter(Boolean).join(' · ')}</small></div>`;
  const wkLbl=poW?'Week '+cw+' · '+esc(poRd||'Playoffs'):'Week '+cw;
  const invBtns=`<div class="fz-ib"><button class="btn fz-go" data-act="smsInv" data-gid="${esc(g.id)}">Text invite</button><button class="btn ghost" data-act="copy" data-code="${esc(g.code)}">Copy code ${esc(g.code)}</button></div>`;
  const matchup=(()=>{
    if(poW&&!(pr&&opp))return `<section class="fz-mu"><div class="fz-meta"><span>${wkLbl}</span><span>Playoffs</span></div><p class="fz-msg">${esc(poMsg)}</p></section>`;
    if(ids.length<2)return `<section class="fz-mu"><div class="fz-meta"><span>${wkLbl}</span><span>Waiting for teams</span></div><p class="fz-msg">You need at least one opponent. Send your friends the invite code <b class="lg-code">${esc(g.code)}</b> and matchups start right away.</p>${invBtns}</section>`;
    const [pl,pn]=fzPlayed(ME.uid),fin=poGm&&poGm.done;
    const right=fin?'Final':poW&&poGm&&poGm.ready===false?'Waiting for stats':`${pl} of ${pn} played`;
    if(!opp)return `<section class="fz-mu"><div class="fz-meta"><span>${wkLbl}</span><span>${right}</span></div><div class="fz-vs">${fzSide(ME.uid,mySc)}<span class="fz-v"></span><div class="fz-tm op bye"><b>Bye week</b><small>No opponent this week</small></div></div></section>`;
    const pf=fzFin(ME.uid),pa=fzFin(opp),d=Math.round((pf-pa)*10)/10,sh=pf+pa>0?Math.round(pf/(pf+pa)*100):50;
    return `<section class="fz-mu"><div class="fz-meta"><span>${wkLbl}</span><span>${right}</span></div>
      <div class="fz-vs">${fzSide(ME.uid,mySc)}<span class="fz-v">VS</span>${fzSide(opp,opSc,1)}</div>
      <div class="fz-pb" role="img" aria-label="Projected final: you ${f1(pf)}, ${esc(nm(opp))} ${f1(pa)}"><i style="width:${sh}%"></i><u></u></div>
      <div class="fz-foot"><span>Projected final ${f1(pf)} to ${f1(pa)}</span><span${d>0?' class="up"':''}>${d>0?'You by '+f1(d):d<0?esc(nm(opp).split(' ')[0])+' by '+f1(-d):'Dead even'}</span></div></section>`;
  })();
  const standings=`<section class="card"><div class="qh"><h3>Standings</h3><span class="muted">${ids.length} ${ids.length===1?'team':'teams'}</span></div>
    <div class="scroll"><table class="lg-tbl"><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>${UI.scope==='season'?'Season':'Wk '+UI.scope}</th></tr></thead><tbody>
    ${st.map((x,i)=>`<tr class="${x.uid===ME.uid?'me':''} ${po&&i===po.q-1?'po-cut':''} ${x.uid===mem?'sel':''} ${eqOf(x.uid,'banner')?'bn bn-tr '+eqOf(x.uid,'banner'):''}" style="${eqOf(x.uid,'banner')?cosStyle(eqOf(x.uid,'banner')):''}" data-act="member" data-m="${esc(x.uid)}" tabindex="0"><td class="rk">${i+1}</td><td><span class="lg-tm">${crestOr(x.uid,30)}<b>${nmC(x.uid,esc(nm(x.uid)))}</b>${x.uid===ME.uid?'<em>you</em>':''}${po&&po.seeds.includes(x.uid)?`<em class="po-tag">${po.byes.includes(x.uid)?'BYE':'PO'}</em>`:''}</span></td><td>${x.rec.w}-${x.rec.l}${x.rec.t?'-'+x.rec.t:''}</td><td>${f1(x.rec.pf)}</td><td><b>${f1(x.t)}</b></td></tr>`).join('')}
    </tbody></table></div><p class="muted">${po?`Records count the regular season (through week ${PO_W0-1}). The top ${po.q} make the playoffs.`:'Records count finished weeks since the league started.'} Tap a team to see its lineup.</p></section>`;
  const own=g.ownerId===ME.uid;
  /* 5B league home: draft entry card while the draft is on (the draft room opens from it), then the scoreboard,
     a compact lineup (Manage lineup opens the full editor: bench, swaps, past weeks), your other leagues and the standings */
  /* v999 (owner): before and during the draft the league page is a ticket to draft night (countdown, invite code) with
     Teams / Draft / League tabs; after it, Matchup / Lineup / Standings / League */
  const drH=draftRoomHTML(g),drI=draftInfo(g),drDone=drI.status==='done',pre=!drDone&&!!drH;
  const drCard=pre?pdTicket(g,drI,own):'';
  const SL0=slotsOf(g),ST0=SL0.filter(s=>!s.bench),ro0=lineupOf(g.id,ME.uid),nSet=ST0.filter(s=>pByKey(ro0[s.k])).length,hasB=SL0.some(s=>s.bench);
  const luSec=mem!==ME.uid||UI.luFull?`<section class="card fz-full"><div class="qh"><h3>${mem===ME.uid?'Your lineup':esc(nm(mem))+'’s lineup'}</h3>${mem!==ME.uid?`${own&&!pre?`<button class="btn sm ghost" data-act="cmLu" data-u="${esc(mem)}">Edit lineup</button>`:''}<button class="btn sm ghost" data-act="member" data-m="${esc(ME.uid)}">Back to mine</button>`:`<button class="btn sm ghost" data-act="lgFull">Done</button>`}</div>
        <div class="tools bare">${scopeSel('scope2')}</div>${lineupHTML(g,mem)}</section>`
    :`<div class="fz-sh"><h2>Week ${cw}</h2><span>${nSet} of ${ST0.length} set</span></div>${fzLineupHTML(g,ME.uid)}
      <button class="fz-more" data-act="lgFull"><span><b>Manage lineup</b><small>${[lgMode(g)==='budget'?'Budget':'',hasB?'Bench':'','swaps','past weeks'].filter(Boolean).join(', ').replace(/^./,c=>c.toUpperCase())}</small></span>${FZI.chev}</button>`;
  const oth=[...gs.filter(x=>x.id!==g.id).map(x=>[x,'']),...pks.map(x=>[x,'pk'])];
  const othRow=([x,k])=>{const n=Object.keys(x.members).length;let big='',sm='';
    if(k!=='pk'){const d=draftInfo(x);
      if(lgMode(x)==='draft'&&d.status!=='done'){big=d.status==='live'?'Live':'Draft';sm=d.status==='live'?'draft now':'not started'}
      else{try{const s2=standingsOf(x),i=s2.findIndex(y=>y.uid===ME.uid);if(i>=0){big=ordinal(i+1);sm='of '+s2.length}}catch(_){}}}
    return `<button class="fz-lr" data-act="${k==='pk'?'pklSel':'group'}" ${k==='pk'?`data-v="${esc(x.id)}"`:`data-id="${esc(x.id)}"`}><span class="fz-oi">${FZI.team}</span><span class="fz-ot"><b>${esc(x.name)}</b><small>${k==='pk'?'Pick ’em':fmt(x)} · ${n} ${k==='pk'?(n===1?'player':'players'):(n===1?'team':'teams')}</small></span>${big?`<span class="fz-cd${big==='Live'?' live':''}">${big}<small>${sm}</small></span>`:FZI.chev}</button>`};
  const othSec=`<div class="fz-sh"><h2>${oth.length===1?'Your other league':oth.length?'Your other leagues':'More leagues'}</h2>${oth.some(([x,k])=>k!=='pk'&&draftInfo(x).status==='live')?'<span class="live">Draft live</span>':''}</div>
    ${oth.length?`<div class="fz-ol">${oth.map(othRow).join('')}</div>`:''}
    <div class="fz-acts"><button class="fz-chip" data-act="lgPanel" data-v="new">${FZI.plus}New league</button><button class="fz-chip" data-act="lgPanel" data-v="join">${FZI.key}Join with code</button></div>`;
  /* v971 league page: a compact header (name opens the league switcher, format, teams, your place), the draft card while the
     draft is on, then segmented tabs. Matchup: scoreboard, The Weekly, all matchups. Lineup: compact lineup or the full editor,
     trades. Standings: table, playoffs, draft recap. League: invite, chat, settings, trophy, invite rewards, other leagues, leave/delete. */
  const TABS=pre?[['teams','Teams'],['draft','Draft'],['league','League']]:[['matchup','Matchup'],['lineup','Lineup'],['standings','Standings'],['league','League']];
  const tab=TABS.some(([k])=>k===UI.lgTab)?UI.lgTab:TABS[0][0];
  const played=drDone||!drH,recS=me?`${me.rec.w}-${me.rec.l}${me.rec.t?'-'+me.rec.t:''}`:'0-0';
  const meta=[lgMode(g)==='budget'?'Budget · '+money(capOf(g))+' cap':'Snake draft',gA!==HOME_SEC?areaNm(gA):'',pre?'':ids.length+' '+(ids.length===1?'team':'teams'),played&&myI>=0&&ids.length>1?`You’re ${ordinal(myI+1)}, ${recS}`:'',pre?'':'Week '+cw].filter(Boolean).join(' · ');
  const head=`<div class="lg5-hd"><div class="fz-bar fz-top"><div class="fz-sww"><button class="lg5-nm" data-act="lgMenu" aria-haspopup="menu" aria-expanded="${!!UI.lgMenu}" aria-label="${esc(g.name)}. Switch league"><span>${esc(g.name)}</span>${FZI.caret}</button>${menu}</div><button class="fz-chip" data-act="ltab" data-v="mock">${FZI.mock}Mock draft</button></div><p>${meta}</p></div>`;
  const invCard=`<section class="lg5-inv"><div class="lg5-code"><span><small>Invite code</small><code id="code">${esc(g.code)}</code></span><button class="fz-chip" data-act="copy" data-code="${esc(g.code)}">Copy</button></div>
      <p>Friends tap Join with code in Fantasy and type it in. ${ids.length} ${ids.length===1?'team':'teams'} so far, up to ${lgCap(g)}.</p>${g.cb===ME.uid?`<p class="lgt-rew">+${LG_REW} tokens for each friend who joins</p>`:''}${ids.length<lgCap(g)?`<button class="btn fz-go" data-act="smsInv" data-gid="${esc(g.id)}">Text invite</button>`:''}</section>`;
  const setRow=UI.lgSet?lgSettingsHTML(g):`<button class="fz-more" data-act="lgSet" aria-expanded="false"><span><b>League settings</b><small>Format, roster, draft, playoffs and scoring rules</small></span>${FZI.chev}</button>`;
  const rc=refCard(),foot=`<div class="lg-foot"><span class="muted">${own?'You started '+esc(g.name)+'. Deleting it removes it for every team.':'You can rejoin later with the invite code.'}</span><button class="btn sm danger" data-act="${own?'delGroup':'leaveGroup'}" data-coll="groups" data-id="${esc(g.id)}">${own?'Delete league':'Leave league'}</button></div>`;
  const tx=txLogHTML(g,pre);
  const pane=lgNoteHTML(g)+(pre?(tab==='draft'?pdDraftHTML(g,drI,own):tab==='league'?lgPotHTML(g)+chatHTML(g)+tx+setRow+(rc?`<section class="card refcard">${rc}</section>`:'')+othSec+foot:pdTeamsHTML(g,drI))
    :tab==='lineup'?luSec+tradesHTML(g)
    :tab==='standings'?standings+poHTML(g)+(drDone?drH:'')
    :tab==='league'?invCard+lgPotHTML(g)+chatHTML(g)+tx+setRow+trophyCard(g,st)+(rc?`<section class="card refcard">${rc}</section>`:'')+othSec+foot
    :lgPotHTML(g)+matchup+wgCardHTML(g)+weeklyHTML(g)+matchupsHTML(g));
  return `${head}${drCard}<div class="lg5-seg" role="tablist" aria-label="League">${TABS.map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" data-act="lgTab" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="lg5-pane" data-tab="${tab}">${pane}</div>`;
}

/* ---------- draft room ----------
   Pick clock, best available, a big board, team needs, autopick, and a broadcast-style "the pick is in" moment. */
const DCLOCK=[[60,'1 min'],[90,'90 sec'],[120,'2 min'],[0,'No clock']];
const ordinal=n=>n+(['th','st','nd','rd'][(n%100>10&&n%100<14)?0:(n%10<4?n%10:0)]);
/* the commissioner can pause a live draft (draft.paused = when). No clock, no picks, no autopick while paused; resuming gives the team on the clock a fresh clock (draft.resumedAt) */
const dPaused=g=>!!(g&&g.draft&&g.draft.paused);
function pickStart(g,di){const last=di.picks[di.picks.length-1],b=last?last.at:(g.draft&&g.draft.startedAt)||NOW();return Math.max(b,(g.draft&&g.draft.resumedAt)||0)}
function clockLeft(g,di){const c=(g.draft&&g.draft.clock)||0;if(!c||di.status!=='live'||dPaused(g))return null;return Math.max(0,c-Math.floor((NOW()-pickStart(g,di))/1000))}
function openSlots(g,uid){const ro=lineupOf(g.id,uid);return slotsOf(g).filter(s=>!pByKey(ro[s.k]))}
function draftedSet(g){const s=new Set();Object.keys(g.members).forEach(m=>Object.values(lineupOf(g.id,m)).forEach(k=>k&&s.add(k)));return s}
/* the best player who fits one of this team's open spots (its ranking, autoVal, is also the v981 bench fill's) */
function autoChoice(g,uid){
  const all=openSlots(g,uid);if(!all.length)return null;
  const open=all.some(s=>!s.bench)?all.filter(s=>!s.bench):all;   /* fill the starting spots first, bench last */
  const taken=draftedSet(g);
  let best=null;
  for(const p of lgPool(g)){if(taken.has(p.key))continue;const s=open.find(x=>slotOk(x,p));if(!s)continue;
    const v=autoVal(proj(p).pts||0,agg(p,'season').v);if(!best||v>best.v)best={p,s,v}}
  return best;
}
function picksUntil(di,uid){if(di.status!=='live')return null;const n=di.order.length;for(let k=0;k<n*2+2;k++){const i=di.i+k;if(i>=di.total)return null;const r=Math.floor(i/n),j=i%n,u=r%2===0?di.order[j]:di.order[n-1-j];if(u===uid)return k}return null}
function gradeOf(g){
  const ids=Object.keys(g.members),sc=ids.map(u=>({u,v:lineupProj(g.id,u)})).sort((a,b)=>b.v-a.v);
  const G=['A+','A','A-','B+','B','B-','C+','C'];
  return Object.fromEntries(sc.map((x,i)=>[x.u,{g:G[Math.min(G.length-1,Math.round(i/(Math.max(1,sc.length-1))*(sc.length>2?5:3)))],v:x.v,rank:i+1}]));
}
function boardHTML(g,di){
  const n=di.order.length,R=draftRounds(g);
  let rows='';for(let r=0;r<R;r++){let cells='';for(let j=0;j<n;j++){const i=r*n+(r%2===0?j:n-1-j),x=di.picks[i],pl=x&&pByKey(x.key);
      cells+=`<td class="${i===di.i&&di.status==='live'?'now':''} ${x&&x.uid===ME.uid?'me':''}">${pl?`<span class="pos ${pl.pos}">${pl.sub&&pl.pos==='DEF'?pl.sub:pl.pos}</span>${T10W(pl,`<b>${esc(pl.name)}</b>`)}<small>${esc(pl.school)}</small>`:i===di.i&&di.status==='live'?'<em>On the clock</em>':''}</td>`}
    rows+=`<tr><th>Rd ${r+1}</th>${cells}</tr>`}
  return `<div class="scroll"><table class="dboard"><thead><tr><th></th>${di.order.map(u=>`<th>${esc(u===ME.uid?'You':nm(u))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
/* draft slots: before the draft, each member can claim a pick number (1..teams). Earliest claim wins a tie; open
   spots are filled at random when the owner starts the draft. Leagues hold up to LG_MAX teams.
   v997 (owner): the creator picks the league size (2 to LG_MAX, default LG_SIZE), saved as g.size; leagues made before hold LG_MAX. */
const LG_MAX=32,LG_SIZE=12,lgCap=g=>Math.min(LG_MAX,Math.max(2,Math.floor(+(g&&g.size))||LG_MAX));
function slotClaims(g,ids){const N=ids.length,sl=(g.draft&&g.draft.slots)||{},by={};
  Object.entries(sl).filter(([u,x])=>x&&g.members[u]&&x.n>=1&&x.n<=N).sort((a,b)=>(a[1].at||0)-(b[1].at||0))
    .forEach(([u,x])=>{if(!by[x.n]&&!Object.values(by).includes(u))by[x.n]=u});return by}
function slotGridHTML(g,ids){const N=ids.length,by=slotClaims(g,ids),mine=Object.keys(by).find(k=>by[k]===ME.uid);
  const lk=g.draft&&g.draft.olock;
  return `<div class="dslot-h"><b>Draft order</b><span>${lk?(mine?'You pick '+ordinal(+mine)+'.':''):mine?'You pick '+ordinal(+mine)+'. Tap to give it up.':'Tap a spot to claim it.'}</span></div>
    <div class="dslots">${Array.from({length:N},(_,i)=>{const n=i+1,u=by[n];
      return u?`<button class="dslot ${u===ME.uid?'me':'taken'}" data-act="drSlot" data-n="${n}" ${u===ME.uid?'':'disabled'} aria-label="Pick ${n}: ${esc(u===ME.uid?'you':nm(u))}"><i>${n}</i>${av(nm(u),u,24)}<span>${esc(u===ME.uid?'You':nm(u))}</span></button>`
        :`<button class="dslot open" data-act="drSlot" data-n="${n}" aria-label="Take pick ${n}"><i>${n}</i><span>Open</span></button>`}).join('')}</div>
    ${(()=>{const left=ids.filter(u=>!Object.values(by).includes(u));return left.length?`<p class="dslot-left"><span>Still choosing:</span> ${left.map(u=>esc(u===ME.uid?'You':nm(u))).join(', ')}</p>`:''})()}
    <p class="pd-note">Open spots are filled at random when the draft starts.</p>`}
const R_TXT=g=>`${draftRounds(g)} rounds in snake order: the last pick of a round picks first in the next.`;
function draftRoomHTML(g){
  const di=draftInfo(g);if(di.status==='off')return '';
  const ids=Object.keys(g.members),own=g.ownerId===ME.uid,R=draftRounds(g);
  if(di.status==='done'){
    if(!g.draft||!g.draft.order)return '';
    const gr=gradeOf(g),mine=gr[ME.uid];
    return `<section class="card lg-draft done"><div class="qh"><h3>Draft recap</h3><span class="pill approved">Complete</span></div>
      ${mine?`<div class="dr-grade"><b>${mine.g}</b><div><small>Your draft grade</small><span>${ordinal(mine.rank)} of ${ids.length} by projected points (${f1(mine.v)})</span></div></div>`:''}
      <div class="lg-order">${Object.entries(gr).sort((a,b)=>a[1].rank-b[1].rank).map(([u,x])=>`<span class="lg-ch">${esc(u===ME.uid?'You':nm(u))} <b>${x.g}</b></span>`).join('')}</div>
      <details><summary>See the full draft board</summary>${boardHTML(g,di)}</details></section>`;
  }
  return pdDraftHTML(g,di,own);
}
/* ---------- before the draft (v999) ---------- */
const pdWhen=t=>{try{return new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}catch(_){return ''}};
const pdCount=ms=>{const m=Math.max(0,Math.ceil(ms/6e4)),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mm=m%60;return d?`${d}d ${h}h`:h?`${h}h ${String(mm).padStart(2,'0')}m`:`${mm}m`};
/* the one loud thing: a ticket to draft night. Countdown (or the live draft) on top, the invite code on the stub while spots are open */
function pdTicket(g,di,own){
  const n=Object.keys(g.members).length,cap=lgCap(g),open=Math.max(0,cap-n),live=di.status==='live',pz=dPaused(g),myT=live&&!pz&&di.uid===ME.uid,at=+(g.draft&&g.draft.sched)||0,left=at-NOW();
  let big,sub,btn;
  if(live){const pu=picksUntil(di,ME.uid);
    big=pz?'Paused':myT?'You’re up':'Live';
    sub=pz?`${own?'You':esc(nm(g.ownerId))} paused the draft at pick ${di.i+1} of ${di.total}.`:myT?`Pick ${di.i+1} of ${di.total}. Make your pick before the clock runs out.`:`${esc(nm(di.uid))} is picking.${pu===1?' You’re next.':pu?` You pick in ${pu}.`:''}`;
    btn=g.members[ME.uid]?`<button class="btn fz-go" data-act="dxOpen" data-k="lg" data-id="${esc(g.id)}">${myT?'Pick now':'Open draft room'}</button>`:''}
  else{
    big=at?(left>0?`<span data-pdat="${at}">${pdCount(left)}</span>`:'Draft time'):'No date yet';
    sub=at?pdWhen(at)+(left>0?'':own?'. Start it from the Draft tab.':`. Waiting for ${esc(nm(g.ownerId))} to start.`):own?'Pick a draft time so everyone shows up.':`${esc(nm(g.ownerId))} hasn’t set a draft time.`;
    btn=`<button class="btn fz-go${open?' ghost':''}" data-act="lgTab" data-v="draft">${own&&!at?'Set draft time':'Draft lobby'}</button>`}
  const seats=live?'':`<div class="pd-seats" role="img" aria-label="${n} of ${cap} teams in">${Array.from({length:cap},(_,i)=>`<i${i<n?' class="on"':''}></i>`).join('')}</div>`;
  const stub=live||!open?'':`<div class="pd-stub"><div class="pd-cd"><span><small>Invite code</small><code id="code">${esc(g.code)}</code></span><button class="fz-chip" data-act="copy" data-code="${esc(g.code)}">Copy</button></div>
      <p>${open} ${open===1?'spot':'spots'} open. Friends tap Join with code in Fantasy.${g.cb===ME.uid?` You get +${LG_REW} tokens for each one.`:''}</p>
      <button class="btn fz-go" data-act="smsInv" data-gid="${esc(g.id)}">Text invite</button></div>`;
  return `<section class="pd-tk${myT?' turn':''}${live?' live':''}${stub?' has-stub':''}"><div class="pd-top"><div class="fz-meta"><span>${live?`Draft · Round ${di.round} of ${draftRounds(g)}`:'Draft night'}</span><span>${n} of ${cap} teams</span></div>
    <b class="pd-big${at||live?'':' sm'}">${big}</b><p>${sub}</p>${seats}${btn}</div>${stub}</section>`;
}
/* Teams tab: who is in, open spots, and the draft slot each team holds */
function pdTeamsHTML(g,di){
  const ids=Object.keys(g.members).sort((a,b)=>(g.members[a]||0)-(g.members[b]||0)),cap=lgCap(g),live=di.status==='live',by=live?{}:slotClaims(g,ids);
  const pickOf=u=>{if(live){const i=di.order.indexOf(u);return i+1}const k=Object.keys(by).find(k=>by[k]===u);return k?+k:0};
  const day=t=>{try{return t?new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'}):''}catch(_){return ''}};
  const row=u=>{const pk=pickOf(u);return `<li class="pd-tm${u===ME.uid?' me':''}">${crestOr(u,34)}<span class="pd-tn"><b>${nmC(u,esc(nm(u)))}</b><small>${[u===ME.uid?'You':'',u===g.ownerId?'Commissioner':'',g.members[u]?'Joined '+day(g.members[u]):''].filter(Boolean).join(' · ')}</small></span>${pk?`<span class="pd-pk"><small>Pick</small>${pk}</span>`:''}</li>`};
  const open=live?0:Math.max(0,cap-ids.length),show=Math.min(open,3);
  const opens=Array.from({length:show},()=>`<li class="pd-tm pd-open"><span class="pd-oc"></span><span class="pd-tn"><b>Open spot</b><small>Waiting for a friend</small></span></li>`).join('')+(open>show?`<li class="pd-more">${open-show} more open ${open-show===1?'spot':'spots'}</li>`:'');
  const sorted=live?ids.slice().sort((a,b)=>pickOf(a)-pickOf(b)):ids;
  return `<div class="fz-sh"><h2>${live?'Draft order':'Teams'}</h2><span>${ids.length} of ${cap}</span></div><ul class="pd-tms">${sorted.map(row).join('')}${opens}</ul>
    <p class="pd-note">${live?'Snake order: the last pick of a round picks first in the next.':Object.keys(by).length?'Pick numbers are draft slots teams have claimed. Open slots are filled at random when the draft starts.':'Claim your draft slot in the Draft tab. Open slots are filled at random when the draft starts.'}</p>`;
}
/* Draft tab: time, how it works, draft slots, start (commissioner), mock draft. While live: back to the room, pause, the board */
function pdDraftHTML(g,di,own){
  const ids=Object.keys(g.members),R=draftRounds(g),at=+(g.draft&&g.draft.sched)||0;
  const row=(k,v)=>`<div class="pd-row"><span>${k}</span><b>${v}</b></div>`;
  const mock=`<button class="fz-more" data-act="ltab" data-v="mock"><span><b>Practice in a mock draft</b><small>Draft against AI teams. Nothing counts.</small></span>${FZI.chev}</button>`;
  if(di.status==='live'){const me=di.uid===ME.uid,pz=dPaused(g),inL=!!g.members[ME.uid];
    return `<section class="pd-dr"><div class="pd-dh"><h3>Pick ${di.i+1} of ${di.total}</h3><span>${pz?'Paused':'Round '+di.round+' of '+R}</span></div>
      <p class="pd-wv">${pz?'The draft is paused. No clock runs and nobody can pick until it resumes.':me?'You’re on the clock.':'On the clock: '+esc(nm(di.uid))+'.'}</p>
      <div class="pd-acts">${inL?`<button class="btn" data-act="dxOpen" data-k="lg" data-id="${esc(g.id)}">${me&&!pz?'Make your pick':'Open the draft room'}</button>`:''}${own?`<button class="btn ghost" data-act="${pz?'cmResume':'cmPause'}">${pz?'Resume draft':'Pause draft'}</button>`:''}</div>${soundToggle()}</section>
      <details class="pd-dr pd-bd"><summary>Draft board</summary>${boardHTML(g,di)}</details>${mock}`}
  const c=(g.draft&&g.draft.clock)!=null?g.draft.clock:90,cl=(DCLOCK.find(x=>x[0]===c)||DCLOCK[1])[1];
  const iso=t=>new Date(t-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,16);
  const full=ids.length>=lgCap(g);
  /* v1039 (owner): one loud countdown, one row of facts, the draft order; settings tucked in one drawer for the commissioner */
  const cd=t=>{const m=Math.round((t-NOW())/6e4);if(m<=0)return 'Any minute';const d=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;return d?`${d}d ${h}h`:h?`${h}h ${mi}m`:`${mi}m`};
  const fact=(v,k)=>`<div><b>${v}</b><span>${k}</span></div>`;
  return `<section class="pdx">
      <div class="pdx-hero"><b class="pdx-big${at?'':' off'}">${at?cd(at):'Not set'}</b><span>${at?'Draft '+pdWhen(at):own?'Set a time so everyone gets the countdown.':esc(nm(g.ownerId))+' picks the time.'}</span></div>
      <div class="pdx-facts">${fact('Snake','draft')}${fact(R,'rounds')}${fact(esc(cl),'per pick')}${fact(ids.length+'/'+lgCap(g),'teams')}</div>
      <p class="pdx-ros">${esc(rosterText(g.roster||ROSTER_DEFAULT))}</p></section>
    <section class="pdx-ord">${slotGridHTML(g,ids)}${g.draft&&g.draft.olock?`<p class="pd-note">${g.draft.olock==='random'?'The commissioner randomized the order.':'The commissioner set the order.'}</p>`:''}${own&&ids.length>1?`<div class="pdx-ob"><button class="fz-chip" data-act="cmOrdRand">Randomize</button><button class="fz-chip" data-act="cmOrdSet">Set order</button>${g.draft&&g.draft.olock?'<button class="fz-chip" data-act="cmOrdOpen">Let teams pick</button>':''}</div>`:''}</section>
    ${own?(ids.length<2?'<p class="pd-note">Invite at least one friend, then start the draft here.</p>':`<button class="btn fz-go pdx-go${full?'':' ghost'}" data-act="lgDraftStart">Start the draft</button>${full?'':`<p class="pd-note">${lgCap(g)-ids.length} open spots. Late joiners pick from free agents.</p>`}`)
      +`<details class="pdx-set"><summary>Draft settings</summary>
        <label class="fld"><span>Draft time</span><div class="pd-when"><input type="datetime-local" id="pd-at" value="${at?iso(at):''}" aria-label="Draft date and time"><button class="btn sm" data-act="pdSched">Save</button>${at?'<button class="btn sm ghost" data-act="pdSched" data-v="clear">Clear</button>':''}</div></label>
        <label class="fld"><span>Pick clock</span><select id="dclock">${DCLOCK.map(([v,l])=>`<option value="${v}" ${v===c?'selected':''}>${l}</option>`).join('')}</select></label>
        <div class="ro-edit"><span class="pdx-lb">Roster spots</span>${rosterPickerHTML('ro-edit',g.roster||ROSTER_DEFAULT)}<button class="btn ghost" data-act="lgRoster">Save roster</button></div></details>`
      :`<p class="pd-note">${esc(nm(g.ownerId))} starts the draft. You’ll hear a sound when you’re up. If your clock runs out, Varsity picks for you.</p>`}
    ${mock}<div class="pd-snd">${soundToggle()}</div>`;
}
/* ---------- transaction log (v999) ----------
   lgLog(g, e): records one move in groups/<id>.tx and, for adds, drops, waiver claims and trades, posts a one-line note in league chat.
   e = {k:'add'|'drop'|'waiver'|'trade'|'commish', u: the team (default you), add:[player keys], drop:[player keys],
        a: commissioner action ('remove'|'lineup'|'pause'|'resume'|'handoff'|'reverse'), n: the team's name, t: the trade (k 'trade': chat only,
        trades themselves are read from g.trades)}. Never throws; the move itself is already saved when it is called. */
async function lgLog(g,e){
  try{if(!g||!g.id||ME.mode==='guest'||ME.mode==='readonly')return;
    const at=NOW(),id='x'+at+Math.random().toString(36).slice(2,5),x=Object.assign({u:ME.uid},e,{by:ME.uid,at});
    ['add','drop'].forEach(k=>{x[k]=trArr(x[k]).filter(Boolean);if(!x[k].length)delete x[k]});
    const t=x.k==='commish'?'':txLine(g,x.k==='trade'?{k:x.t&&x.t.rv?'reverse':'trade',by:x.by,t:x.t}:x,1),doc={};
    if(x.k!=='trade'){delete x.t;doc.tx={[id]:x}}
    if(t)doc.chat={['m'+at+id.slice(-3)]:{u:ME.uid,t:t.slice(0,CHAT_MAX),at,k:'tx'}};
    if(Object.keys(doc).length)await upsert('groups/'+g.id,doc);
  }catch(_){}
}
const txP=(ks,txt)=>trArr(ks).map(k=>{const p=pByKey(k),ps=p&&(p.pos==='DEF'?(p.sub||'DEF'):p.pos);return p?(txt?`${p.name} (${ps})`:`<b>${esc(p.name)}</b> <small>${esc(ps)}</small>`):'a player'}).join(', ');
/* one line for an entry; txt = plain text for chat */
function txLine(g,e,txt){
  const W=u=>{const n=u===ME.uid&&!txt?'You':(nm(u)==='Former member'&&e.n?e.n:nm(u));return txt?n:esc(n)},P=ks=>txP(ks,txt);
  const by=e.by&&e.by!==e.u&&e.k!=='commish'?' (by the commissioner)':'';
  if(e.k==='trade'||e.k==='reverse'){const t=e.t||{};
    const gb=u=>`${W(u)} ${u===ME.uid&&!txt?'get':'gets'} back`;
    return e.k==='reverse'?`${W(e.by)} reversed a trade: ${gb(t.from)} ${P(t.want)}, ${gb(t.to)} ${P(t.give)}.`
      :`${W(t.from)} traded ${P(t.give)} to ${W(t.to)} for ${P(t.want)}.${trArr(t.fdrop).length?` ${W(t.from)} dropped ${P(t.fdrop)}.`:''}${trArr(t.td).length?` ${W(t.to)} dropped ${P(t.td)}.`:''}`}
  if(e.k==='commish'){const tg=W(e.u),A={remove:`removed ${tg} from the league`,lineup:`set ${tg}’s lineup`,pause:'paused the draft',resume:'resumed the draft',score:'changed the league scoring',order:e.how==='random'?'randomized the draft order':'set the draft order',tdl:e.w?'set the trade deadline to after week '+e.w:'removed the trade deadline',rename:'renamed the league to '+esc(e.n||''),handoff:`made ${tg} the commissioner`};return `${W(e.by)} ${A[e.a]||'changed a league setting'}.`}
  const add=trArr(e.add),drop=trArr(e.drop);
  if(e.k==='waiver')return `${W(e.u)} claimed ${P(add)} off waivers${drop.length?`, dropped ${P(drop)}`:''}${by}.`;
  if(add.length)return `${W(e.u)} added ${P(add)}${drop.length?`, dropped ${P(drop)}`:''}${by}.`;
  return `${W(e.u)} dropped ${P(drop)}${by}.`;
}
function txRows(g){
  const out=[];
  for(const [id,e] of Object.entries(g.tx||{}))if(e&&e.at)out.push(e);
  for(const t of Object.values(g.trades||{}))if(t&&t.status==='accepted'&&t.at)out.push({k:t.rv?'reverse':'trade',at:t.at,by:t.rv?t.by:t.to,t});
  return out.sort((a,b)=>b.at-a.at);
}
const TX_L={add:'Add',drop:'Drop',waiver:'Waiver',trade:'Trade',reverse:'Undo',commish:'Commish'};
function txLogHTML(g,pre){
  const R=txRows(g);if(pre&&!R.length)return '';
  const N=UI.txAll===g.id?R.length:8,day=t=>{try{return new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'})}catch(_){return ''}};
  return `<section class="tx-card"><div class="fz-sh"><h2>Transactions</h2><span>${R.length||''}</span></div>${R.length?`<ol class="tx-l">${R.slice(0,N).map(e=>`<li class="tx-${e.k}"><span class="tx-k">${TX_L[e.k]||'Move'}</span><p>${txLine(g,e)}${e.k==='trade'&&e.t.rvId?' <em class="tx-rv">Reversed</em>':''}</p><time>${day(e.at)}</time></li>`).join('')}</ol>
    ${R.length>N?`<button class="tx-more" data-act="txAll" data-v="${esc(g.id)}">Show all ${R.length}</button>`:''}`:'<p class="pd-note">No moves yet. Adds, drops, trades and commissioner changes show up here.</p>'}</section>`;
}
function soundToggle(){const on=sndOn();return `<button class="dr-snd" data-act="dSound" aria-pressed="${on}" title="Draft sounds">${on?'🔊 Sound on':'🔇 Sound off'}</button>`}
/* ---------- draft room, full screen (step 2): one room for league drafts and mock drafts ----------
   Own bottom tabs (Players, Queue, Board, Rosters), a pick strip, "your pick" markers down the list, and a queue
   that autopick uses. The queue lives on this device (localStorage), per person and per draft. */
const DX_POSF=['ALL','QB','RB','WR','TE','FLEX','DL','LB','DB','K'];
const DX_FLEX=['RB','WR','TE'];
UI.dx={id:null};UI.dxHide={};
const dxPosOk=(p,f)=>f==='ALL'||(f==='FLEX'?DX_FLEX.includes(p.pos):posMatch(p,f));
const dxPosL=p=>p.pos==='DEF'?(['CB','S','DB'].includes(p.sub)?'DB':p.sub==='DL'||p.sub==='LB'?p.sub:'DEF'):p.pos;
const dxChip=p=>`<span class="dxp ${p.pos==='DEF'?'DF':esc(p.pos)}">${esc(dxPosL(p))}</span>${p.est?'<small class="pos-est" title="Position estimated from stats (none listed on his roster)">est.</small>':''}`;   /* same quiet 'est.' as pb() */
const dxLogo=p=>{const u=logoFor(p.school);return u?`<img class="dx-lg" src="${u}" alt="" width="28" height="28" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`:`<span class="dx-lg dx-lgi">${esc(String(p.school||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</span>`};
const dxLast=p=>{const w=String(p.name||'').trim().split(/\s+/);let k=w.length-1;if(k>0&&/^(jr|sr|ii|iii|iv)\.?$/i.test(w[k]))k--;return w[Math.max(0,k)]};
const dxClk=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const DXI={back:'<path d="M15 5l-7 7 7 7"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',drag:'<path d="M6 9h12M6 15h12"/>',
  pl:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M18.5 8v6M15.5 11h6"/>',q:'<path d="M4 6h16M4 12h16M4 18h10"/>',
  bd:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  ro:'<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3.5h6v3H9zM8.5 11h7M8.5 15h5"/>'};
const dxIc=k=>`<svg class="dx-ic" viewBox="0 0 24 24" aria-hidden="true">${DXI[k]}</svg>`;

/* v1012 (owner: "make this look nicer"): no-league Fantasy screen. One loud thing (Start a league on a field), the real top players you could
   draft, the invite reward as a number, and Join / Mock as two small tiles. */
function fzNone(){let top=[];
  try{top=players().map(p=>({p,o:ovrOf(p.key)||0})).filter(x=>x.o).sort((a,b)=>b.o-a.o).slice(0,8)}catch(_){}
  const pc=x=>{const ps=x.p.sub||x.p.pos||'';return `<li style="--pc:var(--${({QB:'qb',RB:'rb',WR:'wr',TE:'te'})[x.p.pos]||'df'})"><b class="fzp-o">${x.o}</b><span class="fzp-l">${slogo(x.p.school,22)}</span><span class="fzp-n">${esc(lastN(x.p.name))}</span><small>${esc(ps)}</small></li>`};
  const ref=refQ();
  return `<section class="fz-hero${FG_SPORT==='bb'?' bb':''}"><h2>Start your league</h2><p>Draft real players with your friends. Set a lineup and play one of them every week.</p>
    ${top.length?`<div class="fzp"><span class="fzp-h">Top of the draft board</span><ul class="fzp-r" aria-label="Top players by overall">${top.map(pc).join('')}</ul></div>`:''}
    <button class="btn fz-go" data-act="lgPanel" data-v="new">Start a league</button></section>
  ${ref?`<button type="button" class="fz-ref" data-act="refShare"><span class="fzr-n"><b>+${REF_PAY2.toLocaleString()}</b><small>tokens each</small></span><span class="fzr-t"><b>Invite friends</b><small>Leagues need friends. You both get the tokens and a ${esc(PACKS[REF_PK].n)}.</small></span>${FZI.chev}</button>`:''}
  <div class="fz-2t"><button type="button" data-act="lgPanel" data-v="join"><span class="fz-oi">${FZI.key}</span><b>Join with code</b><small>A friend sent you one</small></button><button type="button" data-act="ltab" data-v="mock"><span class="fz-oi">${FZI.mock}</span><b>Mock draft</b><small>Practice vs AI, never counts</small></button></div>`}
