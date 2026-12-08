function sbStand(D){
  const divs=[...new Set(Object.values(D.teams).map(t=>t.division).filter(Boolean))].sort();
  return `<div class="tools lite"><div class="sb"><span class="sw"><input id="sbstq" type="search" placeholder="Search a team" aria-label="Search a team" value="${esc(UI.sbstq)}"></span></div>
    ${divs.length>1?`<div class="chips gm-divs gpl" role="group" aria-label="Division">${['ALL',...divs].map(d=>`<button class="chip" data-act="sbdv" data-v="${esc(d)}" aria-pressed="${UI.sbdv===d}">${d==='ALL'?'All divisions':esc(d)}</button>`).join('')}</div>`:''}</div>
    <div id="sb-slist">${sbStandBody(D)}</div>`;
}
const SB_SORTS=[['az','A to Z'],['rec','Best record'],['off','Offense'],['def','Defense']];
function sbTeamsBody(D){
  const q=UI.sbtq.trim().toLowerCase();
  const leagues=[...new Set(Object.values(D.teams).map(t=>t.league).filter(Boolean))].sort();
  const lg=UI.sbl!=='ALL'&&leagues.includes(UI.sbl)?UI.sbl:'ALL',dv=UI.sbdv;
  let l=Object.values(D.teams).filter(t=>(lg==='ALL'||t.league===lg)&&(dv==='ALL'||t.division===dv)&&(!q||(t.name+' '+t.city+' '+t.league).toLowerCase().includes(q)));
  const gp=t=>t.w+t.l+t.t,pg=(t,k)=>gp(t)?t[k]/gp(t):0,so=UI.sbsort;
  l.sort(so==='rec'?(a,b)=>(gp(b)>0)-(gp(a)>0)||sbPct(b)-sbPct(a)||(b.pf-b.pa)-(a.pf-a.pa)||a.name.localeCompare(b.name):so==='off'?(a,b)=>pg(b,'pf')-pg(a,'pf')||a.name.localeCompare(b.name):so==='def'?(a,b)=>(gp(b)>0)-(gp(a)>0)||pg(a,'pa')-pg(b,'pa')||a.name.localeCompare(b.name):(a,b)=>a.name.localeCompare(b.name));
  const shown=l.slice(0,UI.sbtn),left=l.length-shown.length;
  return `<div class="qh"><h3>Teams</h3><span class="muted">${l.length}</span></div>
    <section class="card sbr-gl">${shown.map(t=>`<button class="sbr-tm" data-act="sbteam" data-id="${esc(t.id)}"><span class="sbr-tn">${sbLogo(t.name,24)} ${esc(t.name)}</span><span class="muted">${esc([t.city,t.league].filter(Boolean).join(' · '))}${gp(t)?`${t.city||t.league?' · ':''}${f1(pg(t,'pf'))} PF · ${f1(pg(t,'pa'))} PA per game`:''}</span><b>${gp(t)?sbRec(t):'-'}</b></button>`).join('')||'<p class="empty">No teams match.</p>'}</section>
    ${left>0?`<div class="btns" style="justify-content:center"><button class="btn ghost" data-act="sbtmore">Show ${Math.min(60,left)} more (${left} left)</button></div>`:''}`;
}
function sbTeams(D){
  const leagues=[...new Set(Object.values(D.teams).map(t=>t.league).filter(Boolean))].sort();
  const divs=[...new Set(Object.values(D.teams).map(t=>t.division).filter(Boolean))].sort();
  return `<div class="tools lite"><div class="sb"><span class="sw"><input id="sbtq" type="search" placeholder="Search teams, cities or leagues" aria-label="Search teams" value="${esc(UI.sbtq)}"></span></div>
    <div class="chips" role="group" aria-label="Sort">${SB_SORTS.map(([v,l])=>`<button class="chip" data-act="sbsort" data-v="${v}" aria-pressed="${UI.sbsort===v}">${l}</button>`).join('')}</div>
    ${leagues.length?`<label class="fld"><span>League</span><select data-act="sbl"><option value="ALL">All leagues</option>${leagues.map(x=>`<option ${UI.sbl===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`:''}
    ${divs.length>1?`<label class="fld"><span>Division</span><select data-act="sbdvs"><option value="ALL">All divisions</option>${divs.map(x=>`<option ${UI.sbdv===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`:''}</div>
    <div id="sb-tlist">${sbTeamsBody(D)}</div>`;
}
/* Stats tab for a section: built from its players.json, same cards as the San Diego Stats tab (no weekly trends: the API has season totals) */
function sbSecStats(id){
  const P=sbPlayers(id),sec=SECTIONS[id];
  if(!P)return SBR.err['pl:'+id]?`<p class="empty">Stats for the ${esc(secFullNm(id))} are coming soon.</p>`:secLoad('Crunching the stats',id);
  if(!P.players.length)return `<p class="empty">Stats for the ${esc(secFullNm(id))} are coming soon.</p>`;
  const keys=P.columns.slice(5),rows=P.players.map(r=>({r,s:Object.fromEntries(keys.map((k,j)=>[k,r[5+j]||0])),fp:r[4],n:r[3]||1}));
  const POS=['QB','RB','WR','K','DEF'],pos=POS.includes(UI.sbx.pos)?UI.sbx.pos:'QB',per=UI.sbx.per;
  const tile=(v,l)=>`<div class="sx-tile"><div class="sx-tb"><b>${v}</b><small>${l}</small></div></div>`;
  const lines=rows.reduce((a,x)=>a+x.n,0),pts=rows.reduce((a,x)=>a+x.fp,0),best=rows[0];
  const tiles=`<div class="sx-tiles">${tile(P.total.toLocaleString(),'players with stats')}${tile(lines.toLocaleString(),'box score lines')}${tile(f1(pts/(lines||1)),'avg pts per game')}${tile(f1(best.fp),'best season · '+esc(best.r[0]))}</div>`;
  const ft=POS.map(ps=>{const x=rows.find(y=>y.r[2]===ps);return x?{ps,x}:null}).filter(Boolean);
  const first=`<section class="card sx-card sx-av"><div class="qh"><h3>First Team All-Varsity</h3><span class="muted">best at each position, fantasy pts</span></div><div class="sx-avr">${ft.map(({ps,x})=>`<div class="sx-avc"><small>${ps}</small>${av(x.r[0],x.r[1],40)}<b>${esc(x.r[0])}</b><small class="muted">${esc(x.r[1])}</small><em>${f1(x.fp)}</em></div>`).join('')}</div></section>`;
  const fl=sxFields(pos).filter(k=>rows.some(x=>x.r[2]===pos&&x.s[k]>0));
  const k=UI.sbx.k==='fp'||fl.includes(UI.sbx.k)?UI.sbx.k:(fl.includes(SX_DEF[pos])?SX_DEF[pos]:fl[0]||'fp');
  const val=x=>{const t=k==='fp'?x.fp:(x.s[k]||0);return per?t/x.n:t};
  const L=rows.filter(x=>x.r[2]===pos&&(!per||x.n>=3)).map(x=>({x,v:val(x)})).filter(y=>y.v>0).sort((a,b)=>b.v-a.v).slice(0,10),mx=L.length?L[0].v:1,dec=per||k==='fp';
  const lead=`<section class="card sx-card"><div class="qh"><h3>Position leaders</h3><span class="muted">${per?'per game, 3+ games':'season totals'}</span></div>
    <div class="chips sx-chips" role="group" aria-label="Position">${POS.map(x=>`<button class="chip" data-act="sbxPos" data-v="${x}" aria-pressed="${x===pos}">${x}</button>`).join('')}</div>
    <div class="sx-row2"><div class="chips sx-chips sx-stat" role="group" aria-label="Stat">${['fp',...fl].map(x=>`<button class="chip" data-act="sbxK" data-v="${x}" aria-pressed="${x===k}">${x==='fp'?'Fantasy pts':esc(LABEL[x]||x)}</button>`).join('')}</div>
      <div class="pr-seg sx-per" role="group" aria-label="Totals or per game"><button data-act="sbxPer" data-v="0" aria-pressed="${!per}">Total</button><button data-act="sbxPer" data-v="1" aria-pressed="${per}">Per game</button></div></div>
    ${L.length?`<ol class="sx-list">${L.map((y,i)=>`<li><div class="sx-li ${i===0?'sx-top':''}"><span class="sx-rk">${i+1}</span>${av(y.x.r[0],y.x.r[1],34)}<span class="sx-who"><b>${esc(y.x.r[0])}</b><small>${pb(pos)}<span>${esc(y.x.r[1])}</span><span>· ${y.x.n} gp</span></small></span><span class="sx-val"><b>${sxFmt(y.v,dec)}</b><i class="sx-bar"><i style="width:${(y.v/mx*100).toFixed(1)}%"></i></i></span></div></li>`).join('')}</ol>`:'<p class="empty">No leaders for this stat yet.</p>'}</section>`;
  const sch={};rows.forEach(x=>{const o=sch[x.r[1]]=sch[x.r[1]]||{s:x.r[1],v:0,n:0,top:x};o.v+=x.fp;o.n=Math.max(o.n,x.n)});
  const T=Object.values(sch).filter(t=>t.n>=3).map(t=>({...t,pg:t.v/t.n})).sort((a,b)=>b.pg-a.pg).slice(0,8),tm=T.length?T[0].pg:1;
  const teams=`<section class="card sx-card"><div class="qh"><h3>Top teams</h3><span class="muted">fantasy pts per game</span></div><ol class="sx-list">${T.map((t,i)=>`<li><div class="sx-li sx-team"><span class="sx-rk">${i+1}</span><span class="sx-tl">${sbLogo(t.s,30)}</span><span class="sx-who"><b>${esc(t.s)}</b><small>Top player: ${esc(t.top.r[0])}</small></span><span class="sx-val"><b>${f1(t.pg)}</b><i class="sx-bar"><i style="width:${(t.pg/tm*100).toFixed(1)}%"></i></i></span></div></li>`).join('')}</ol></section>`;
  return tiles+first+lead+teams;
}
/* Overall tab: the whole section at a glance, from its schedule and scores */
function sbOverall(id){
  const sec=SECTIONS[id],ix=sbIdx();
  if(!ix)return secLoad('Tallying the numbers',id);
  if(id[0]!=='*'&&!(ix.sections[id]||{}).games&&!SBR.data[id]&&id!==HOME_SEC)return `<p class="empty">Overall numbers for the ${esc(secFullNm(id))} are coming soon.</p>`;
  const D=sbData(id);
  if(!D)return SBR.err[id]?`<p class="empty">Overall numbers for the ${esc(secFullNm(id))} are coming soon.</p>`:secLoad('Tallying the numbers',id);
  const fin=D.games.filter(g=>g.hs!=null&&g.as!=null);
  if(!fin.length)return `<section class="card sx-empty"><b>Overall numbers start after the first games.</b><span>Top teams, best offense and defense and the biggest games fill in here as scores come in.</span></section>`;
  const gp=t=>t.w+t.l+t.t,min=Object.values(D.teams).filter(t=>!t.eight&&gp(t)>=3).length>=8?3:1;
  const T=Object.values(D.teams).filter(t=>!t.eight&&gp(t)>=min),e8=g=>(D.teams[g.home_id||'n:'+g.home]||{}).eight||(D.teams[g.away_id||'n:'+g.away]||{}).eight;   /* 8-man teams stay out of the team lists and big games */
  const tile=(v,l)=>`<div class="sx-tile"><div class="sx-tb"><b>${v}</b><small>${l}</small></div></div>`;
  const pts=fin.reduce((a,g)=>a+g.hs+g.as,0),hw=fin.filter(g=>g.hs>g.as).length;
  const tiles=`<div class="sx-tiles">${tile(D.nSchools.toLocaleString(),'teams')}${tile(fin.length.toLocaleString()+' of '+D.games.length.toLocaleString(),'games final')}${tile(f1(pts/fin.length),'points per game')}${tile(Math.round(hw/fin.length*100)+'%','home team wins')}</div>`;
  const li=(i,t,sub,val,w)=>`<li><div class="sx-li sx-team"><span class="sx-rk">${i+1}</span><span class="sx-tl">${sbLogo(t.name,30)}</span><span class="sx-who"><b>${sbTeamLink(t)}</b><small>${sub}</small></span><span class="sx-val"><b>${val}</b>${w!=null?`<i class="sx-bar"><i style="width:${w.toFixed(1)}%"></i></i>`:''}</span></div></li>`;
  const pg=(t,k)=>t[k]/gp(t);
  const top=[...T].sort((a,b)=>sbPct(b)-sbPct(a)||(b.pf-b.pa)-(a.pf-a.pa)).slice(0,10);
  const off=[...T].sort((a,b)=>pg(b,'pf')-pg(a,'pf')).slice(0,5),def=[...T].sort((a,b)=>pg(a,'pa')-pg(b,'pa')).slice(0,5);
  const card=(title,sub,body)=>`<section class="card sx-card"><div class="qh"><h3>${title}</h3><span class="muted">${sub}</span></div><ol class="sx-list">${body}</ol></section>`;
  const gl=(g,val,sub)=>{const A=sbTD(D,g.away_id,g.away),H=sbTD(D,g.home_id,g.home);return `<li><div class="sx-li"><span class="sx-who"><b>${esc(g.away)} ${g.as}, ${esc(g.home)} ${g.hs}</b><small>${esc(sbDay(g.date))}${A&&A.league?' · '+esc(A.league):H&&H.league?' · '+esc(H.league):''}</small></span><span class="sx-val"><b>${val}</b><small>${sub}</small></span></div></li>`};
  const hi=fin.filter(g=>!e8(g)).sort((a,b)=>(b.hs+b.as)-(a.hs+a.as)).slice(0,5),bw=fin.filter(g=>!g.forfeit&&!e8(g)).sort((a,b)=>Math.abs(b.hs-b.as)-Math.abs(a.hs-a.as)).slice(0,5);
  const P=sbPlayers(id),tp=P&&P.players.length?card('Top players','fantasy pts',P.players.slice(0,5).map((r,i)=>`<li><div class="sx-li ${i===0?'sx-top':''}"><span class="sx-rk">${i+1}</span>${av(r[0],r[1],34)}<span class="sx-who"><b>${esc(r[0])}</b><small>${r[2]?pb(r[2]):''}<span>${esc(r[1])}</span></small></span><span class="sx-val"><b>${f1(r[4])}</b></span></div></li>`).join('')):'';
  return tiles+card('Top teams','best record, '+T.length+' teams with '+min+'+ games',top.map((t,i)=>li(i,t,`${sbRec(t)} · ${f1(pg(t,'pf'))} PF · ${f1(pg(t,'pa'))} PA per game`,sbRec(t),null)).join(''))
    +`<div class="sx-two">${card('Best offense','points per game',off.map((t,i)=>li(i,t,sbRec(t),f1(pg(t,'pf')),pg(t,'pf')/pg(off[0],'pf')*100)).join(''))}${card('Best defense','points allowed per game',def.map((t,i)=>li(i,t,sbRec(t),f1(pg(t,'pa')),(pg(def[def.length-1],'pa')+1)/(pg(t,'pa')+1)*100)).join(''))}</div>`
    +`<div class="sx-two">${card('Highest-scoring games','combined points',hi.map(g=>gl(g,g.hs+g.as,'points')).join(''))}${card('Biggest wins','margin',bw.map(g=>gl(g,Math.abs(g.hs-g.as),'points')).join(''))}</div>`;   /* v493: no extra Top players card, San Diego's Overall has none */
}
/* v503 team page: Roster / Schedule / Team stats / Injuries tabs (UI.ttab), shared by San Diego (viewTeam) and section teams (sbTeamPage) */
const TM_TABS=[['ov','Overview'],['roster','Roster'],['sched','Schedule'],['stats','Team stats'],['inj','Injuries']];
const tmTab=()=>TM_TABS.some(x=>x[0]===UI.ttab)?UI.ttab:'ov';
const tmTabs=(T,nInj)=>`<div class="t2 tm-t2">${t2Bar(TM_TABS.map(([v,l])=>[v,v==='inj'&&nInj?l+' ('+nInj+')':l]),'ttab',T,'')}</div>`;   /* v991: 5B tab bar */
/* v991: 5B player row for the team page (Overview top players, Roster) */
const tmPRow=(x,i)=>{const p=x.p;return `<li class="t2-r"><button type="button" class="t2-rm" data-act="player" data-id="${esc(p.key)}"><span class="t2-rk">${i+1}</span>${av(p.name,p.school,32)}<span class="t2-nm"><b><span>${esc(p.name)}</span>${t2Pw(p)}</b><small>${pb(p.pos,p.sub,p.est)}${t2Ov(p)}${gtag(p)}${injTag(p)}</small></span><span class="t2-pt">${x.a.n?f1(x.a.v):'–'}<small>${x.a.n?f1(x.a.v/x.a.n)+' per game':'No stats yet'}</small></span></button></li>`};
const tmSh=(h,r)=>`<div class="t2-sh"><h2>${h}</h2>${r?`<span>${r}</span>`:''}</div>`;
/* schedule strength: the combined record of a team's opponents in their other games (games against this team left out).
   G = [{h,a,hs,as}] with team names or ids, pool = the teams it is ranked among. Cached per game list until a score changes. */
const _sos=new WeakMap();
function tmSos(G,k,pool,pl){
  const sig=G.length+':'+G.reduce((n,g)=>n+(g.hs!=null&&g.as!=null?1:0),0);let M=_sos.get(G);
  if(!M||M.sig!==sig){M={sig,by:{},sos:{},sosP:{},rk:null,rkP:null};G.forEach(g=>{(M.by[g.h]=M.by[g.h]||[]).push(g);(M.by[g.a]=M.by[g.a]||[]).push(g)});_sos.set(G,M)}
  const C=pl?M.sosP:M.sos,RK=pl?'rkP':'rk',one=t=>{if(C[t])return C[t];let w=0,l=0,x=0;
    (M.by[t]||[]).forEach(g=>{if(pl&&(g.hs==null||g.as==null))return;const o=g.h===t?g.a:g.h;(M.by[o]||[]).forEach(q=>{if(q.h===t||q.a===t||q.hs==null||q.as==null)return;const d=q.h===o?q.hs-q.as:q.as-q.hs;if(d>0)w++;else if(d<0)l++;else x++})});
    const n=w+l+x;return C[t]={w,l,t:x,n,pct:n?(w+x/2)/n:0}};
  const me=one(k);if(!me.n)return null;
  if(!M[RK])M[RK]=pool.map(t=>({t,s:one(t)})).filter(z=>z.s.n).sort((a,b)=>b.s.pct-a.s.pct).map(z=>z.t);
  const rank=M[RK].indexOf(k)+1,of=M[RK].length,q=rank?rank/of:.5;
  return{...me,rank,of,lv:q<=.15?1:q<=.4?2:q<=.65?3:q<=.85?4:5,label:q<=.15?'Very tough':q<=.4?'Tough':q<=.65?'Average':q<=.85?'Light':'Very light'};
}
const tmTile=(v,l)=>`<div class="tm-tile"><b>${v}</b><small>${l}</small></div>`;
const tmSosCard=s=>`<section class="card"><div class="qh"><h3>Schedule strength</h3>${s?`<span class="tm-sl l${s.lv}">${s.label}</span>`:''}</div>${s?`<div class="tm-tiles">${tmTile(`${s.w}-${s.l}${s.t?'-'+s.t:''}`,'Opponents’ record')}${tmTile((s.pct*100).toFixed(0)+'%','Opponents’ win rate')}${s.rank?tmTile(`#${fmtK(s.rank)}<i> of ${fmtK(s.of)}</i>`,'Toughest schedule'):''}</div><p class="muted tm-fine">How this team’s opponents did in their other games.</p>`:'<p class="empty">Not enough finished games yet to rate this schedule.</p>'}</section>`;
/* v989 team Overview tab (default): record and win rate, last 5 and next game, top players, schedule strength (played vs full), splits.
   o={w,l,t,pf,pa,gl:[{ok,on,home,f,a,res,ds,time,logo,link}],ps:[{p,a}] best first,G:[{h,a,hs,as}],k,pool,wait} */
function tmOverview(o){
  const {w,l,t,pf,pa,gl,ps,G,k}=o,n=w+l+t,pct=n?(w+t/2)/n:0,done=gl.filter(g=>g.res),rc=(a,b,c)=>a+'-'+b+(c?'-'+c:'');
  let st='';if(done.length){const r=done[done.length-1].res;let c=0;for(let i=done.length-1;i>=0&&done[i].res===r;i--)c++;st=r+c}
  const nb=(v,l)=>`<div><b>${v}</b><small>${l}</small></div>`,bar=x=>`<span class="tm-bar"><i style="width:${(x*100).toFixed(1)}%"></i></span>`;
  const sb=`<section class="card tm-sb"><div class="tm-sbr"><div><span class="tm-big">${rc(w,l,t)}</span><small>Record</small></div><div class="tm-wp"><div><b>${n?Math.round(pct*100)+'%':'—'}</b><small>Win rate</small></div>${bar(pct)}</div></div>
    <div class="tm-nums">${nb(n?f1(pf/n):'—','Points per game')}${nb(n?f1(pa/n):'—','Allowed per game')}${nb(n?(pf-pa>0?'+':'')+(pf-pa):'—','Point margin')}${nb(st||'—','Streak')}</div></section>`;
  const l5=done.slice(-5),td=TODAY(),nx=gl.find(g=>!g.res&&(!g.d||g.d>=td));   /* a past game with no score is not 'next' */
  const fn=tmSh('Form')+`<div class="tm-fn"><div><h4>Last ${l5.length||5}</h4><div class="tm-form">${l5.length?l5.map(g=>`<b class="${g.res}" title="${esc((g.home?'vs ':'at ')+g.on)} ${g.f}-${g.a}">${g.res}</b>`).join(''):'<span class="muted">No games played yet</span>'}</div></div>
    <div><h4>Next up</h4>${nx?`<span class="tm-nx">${nx.logo}<span><b>${nx.home?'vs':'at'} ${nx.link}</b><small class="muted">${esc(nx.ds)}${nx.time?' · '+esc(nx.time):''}</small></span></span>`:`<span class="muted">${gl.length?'Season finished':'Nothing scheduled'}</span>`}</div></div>`;
  const pl=ps.filter(x=>x.a.n>0),top=pl.length?pl.slice(0,5):ps.slice().sort((x,y)=>((ovrOf(y.p.key)||0)-(ovrOf(x.p.key)||0))).slice(0,5);   /* no games in the stats yet: best overalls */
  const tp=tmSh('Top players',pl.length?'Season fantasy points':top.some(x=>ovrOf(x.p.key))?'By overall':'No games in the stats yet')+(o.wait||(top.length?`<ol class="t2-pr">${top.map(tmPRow).join('')}</ol>`+(ps.length>top.length?`<div class="t2-more"><button class="btn sm ghost" data-act="ttab" data-v="roster">Full roster (${ps.length})</button></div>`:''):'<p class="empty">No players listed for this team yet.</p>'));
  const sP=tmSos(G,k,o.pool,1),sA=tmSos(G,k,o.pool);
  const col=(s,h)=>`<div class="tm-sc"><h4>${h}</h4>${s?`<b class="tm-sp">${Math.round(s.pct*100)}%</b><small class="muted">Opponents ${rc(s.w,s.l,s.t)} in their other games</small><span class="tm-sk"><span class="tm-sl l${s.lv}">${s.label}</span><small class="muted">#${fmtK(s.rank)} of ${fmtK(s.of)}</small></span>`:'<small class="muted">Not enough finished games yet.</small>'}</div>`;
  const ss=tmSh('Schedule strength','Opponents’ win rate')+`<div class="tm-sos2">${col(sP,'Played so far')}${col(sA,'Full schedule')}</div>`;
  /* splits: opponents' overall record decides "winning team" */
  const or={};const oR=x=>{if(x in or)return or[x];let a=0,b=0;G.forEach(g=>{if(g.hs==null||g.as==null||g.hs===g.as)return;if(g.h===x)g.hs>g.as?a++:b++;else if(g.a===x)g.as>g.hs?a++:b++});return or[x]=a+b?a/(a+b):0};
  const cl=FG_SPORT==='bb'?5:8,sp=(lab,f)=>{const L=done.filter(f),a=L.filter(g=>g.res==='W').length,b=L.filter(g=>g.res==='L').length,c=L.length-a-b;return `<div class="tm-spr"><span>${lab}</span><b>${L.length?rc(a,b,c):'—'}</b>${bar(L.length?(a+c/2)/L.length:0)}</div>`};
  const bw=done.filter(g=>g.res==='W').sort((x,y)=>oR(y.ok)-oR(x.ok)||(y.f-y.a)-(x.f-x.a))[0];
  const spl=tmSh('Splits','Record and win rate')+`<div class="tm-spl">${sp('Home',g=>g.home)}${sp('Away',g=>!g.home)}${sp(`Close games (${cl} or less)`,g=>Math.abs(g.f-g.a)<=cl)}${sp('Vs. winning teams',g=>oR(g.ok)>.5)}</div>${bw?`<p class="tm-bw"><span class="muted">Best win</span> ${bw.home?'vs':'at'} ${bw.link} <b>${bw.f}-${bw.a}</b></p>`:''}`;
  return `<div class="t2 tm-ov">${(o.sheet?'':sb)+fn+(o.sheet?tmGbg(done):'')+tp+(o.sheet?tmLeaders(ps,o.tx)+tmMakeup(ps):'')+ss+(done.length?spl:'')}</div>`;
}
/* v992 team sheet: a team opens like a player card (slide-up sheet in #drawer) on the black Players-page background.
   UI.tmS = {k:'sd',name} | {k:'sec',sec,id}; viewTeam / sbTeamPage return tmSheet() while UI.tmSheet is set. */
UI.tmS=null;UI.tmSheet=0;
const _tmr=new WeakMap();
function tmRanks(G,pool,k){   /* win %, points per game and allowed per game ranks among the pool (finished games only) */
  const sig=G.length+':'+G.reduce((n,g)=>n+(g.hs!=null&&g.as!=null?1:0),0);let M=_tmr.get(G);
  if(!M||M.sig!==sig){const R={};const add=(t,f,a)=>{const r=R[t]=R[t]||{w:0,l:0,t:0,pf:0,pa:0,n:0};r.n++;r.pf+=f;r.pa+=a;f>a?r.w++:f<a?r.l++:r.t++};
    G.forEach(g=>{if(g.hs==null||g.as==null)return;add(g.h,g.hs,g.as);add(g.a,g.as,g.hs)});M={sig,R,c:{}};_tmr.set(G,M)}
  const ck=pool.length;if(!M.c[ck]){const L=pool.filter(t=>M.R[t]&&M.R[t].n);const by=f=>L.slice().sort((a,b)=>f(M.R[b])-f(M.R[a]));
    M.c[ck]={win:by(r=>(r.w+r.t/2)/r.n+r.n*1e-4),off:by(r=>r.pf/r.n),def:by(r=>-r.pa/r.n),of:L.length}}
  const C=M.c[ck],i=a=>a.indexOf(k)+1;return{win:i(C.win),off:i(C.off),def:i(C.def),of:C.of}
}
function tmSheet(o){
  const {w,l,t,pf,pa,gl}=o,n=w+l+t,pct=n?(w+t/2)/n:0,done=gl.filter(g=>g.res),rc=(a,b,c)=>a+'-'+b+(c?'-'+c:'');
  let st='—';if(done.length){const r=done[done.length-1].res;let c=0;for(let i=done.length-1;i>=0&&done[i].res===r;i--)c++;st=r+c}
  const rk=n?tmRanks(o.G,o.pool,o.k):null,sos=tmSos(o.G,o.k,o.pool),ord=x=>x?'#'+fmtK(x):'—';
  const bx=(l,v,s,c)=>`<div class="tm-bx${c?' '+c:''}"><span class="lbl">${l}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
  const boxes=bx('Record',rc(w,l,t),n?`${Math.round(pct*100)}% wins`:'No games yet','gold')
    +bx('Section rank',rk&&rk.win?ord(rk.win):'—',rk?'of '+fmtK(rk.of)+' by win %':'')
    +(o.seed?bx('Playoff seed','#'+o.seed,''):'')
    +bx('Scored',n?f1(pf/n):'—',rk&&rk.off?ord(rk.off)+' in offense':'per game')
    +bx('Allowed',n?f1(pa/n):'—',rk&&rk.def?ord(rk.def)+' in defense':'per game')
    +bx('Margin',n?(pf-pa>0?'+':'')+f1((pf-pa)/n):'—','per game',n?(pf>pa?'up':pf<pa?'dn':''):'')
    +bx('Streak',st,done.length?'current':'')
    +bx('Schedule',sos?Math.round(sos.pct*100)+'%':'—',sos?sos.label+' · #'+fmtK(sos.rank):'opponents’ win %')
    +bx('Last 5',done.length?`<span class="tm-form">${done.slice(-5).map(g=>`<i class="${g.res}">${g.res}</i>`).join('')}</span>`:'—','');
  return `<aside class="dp tm-dp" role="dialog" aria-modal="true" aria-label="${esc(o.name)}"><div class="t2-back dp-back"><button type="button" data-act="close" id="dclose">${t2ic('back',2.4)}<span>Back</span></button></div>
    <div class="dh"><div class="dhl">${o.logo}<div><h2>${esc(o.name)}</h2><div class="sub"><span>${esc(o.sub||'')}</span></div></div></div></div>
    <div class="tm-bxs">${boxes}</div>${tmTabs(o.T,o.nInj)}${o.body}</aside>`;
}
/* game by game: one bar per finished game, up for a win, down for a loss, height = margin */
function tmGbg(done){
  if(done.length<2)return '';const mx=Math.max(...done.map(g=>Math.abs(g.f-g.a)),1);
  return tmSh('Game by game','Point margin')+`<div class="tm-gbg">${done.map(g=>{const m=g.f-g.a,h=Math.max(4,Math.round(Math.abs(m)/mx*46));const bar=`<i style="height:${h}px"></i>`;return `<span class="tm-gb ${g.res}" title="${esc((g.home?'vs ':'at ')+g.on)} ${g.f}-${g.a}"><span class="u">${m>=0?bar:''}</span><span class="d">${m<0?bar:''}</span><small>${m>0?'+':''}${m}</small></span>`}).join('')}</div>`;
}
/* team leaders: the top player in the biggest stats */
function tmLeaders(ps,ex){
  const pl=ps.filter(x=>x.a.n>0);if(!pl.length)return '';
  const tot=sum(pl.map(x=>x.a.s));const ks=KEYS.filter(k=>tot[k]>0&&!/fum|int$|lost|sackd|^to$/i.test(k)).sort((a,b)=>(PTS[b]||0)*tot[b]-(PTS[a]||0)*tot[a]).slice(0,6);
  const rows=ks.map(k=>{const x=pl.filter(y=>y.a.s[k]>0).sort((y,z)=>z.a.s[k]-y.a.s[k])[0];if(!x)return '';const v=x.a.s[k],sh=tot[k]?Math.round(v/tot[k]*100):0;
    return `<button type="button" class="tm-ld2" data-act="player" data-id="${esc(x.p.key)}">${av(x.p.name,x.p.school,30)}<span class="nm"><b>${esc(x.p.name)}</b><small>${esc(LABEL[k]||k)}${sh&&sh<100?' · '+sh+'% of team':''}</small></span><b class="v">${(Math.round(v*10)/10).toLocaleString('en-US')}</b></button>`}).join('');
  return rows?tmSh('Team leaders','Season')+`<div class="tm-lds">${rows}</div>`:'';
}
/* roster makeup: classes and positions */
function tmMakeup(ps){
  if(!ps.length)return '';const seen={},P=ps.map(x=>x.p).filter(p=>!seen[p.name]&&(seen[p.name]=1));
  const cl={};[4,3,2,1].forEach(g=>cl[GRL[g]]=0);P.forEach(p=>{if(p.gr>=1&&p.gr<=4)cl[GRL[p.gr]]++});
  const pos={};P.forEach(p=>{pos[p.pos]=(pos[p.pos]||0)+1});const cn=Object.values(cl).reduce((a,b)=>a+b,0);
  const seg=(o,tot)=>Object.entries(o).filter(x=>x[1]).map(([k,v])=>`<span class="tm-mk" style="flex:${v}"><b>${v}</b><small>${esc(k)}</small></span>`).join('');
  return tmSh('Roster makeup',P.length+' players')+(cn?`<div class="tm-mkr">${seg(cl,cn)}</div>`:'')+`<div class="tm-mkr tm-mkp">${seg(Object.fromEntries(Object.entries(pos).sort((a,b)=>b[1]-a[1])),P.length)}</div>`;
}
function openTeam(st){
  UI.tmS=st;UI.tmBack=null;if(!UI.ttab)UI.ttab='ov';const d=$('#drawer');if(!d)return;
  drawTeam(true);sheetPush();
}
function drawTeam(fresh){
  const d=$('#drawer'),st=UI.tmS;if(!d||!st)return;let h='';UI.tmSheet=1;
  try{if(st.k==='sd'){const o=UI.team;UI.team=st.name;h=viewTeam();UI.team=o}
    else{if(!SECTIONS[st.sec])sbIdx();   /* v995: section list (needed for its players) may not be loaded yet when a team is opened from anywhere */
      const D=sbData(st.sec),bk=`<div class="t2-back dp-back"><button type="button" data-act="close" id="dclose">${t2ic('back',2.4)}<span>Back</span></button></div>`;
      if(D&&!st.id&&st.name)st.id=secTeamId(st.sec,st.name)||(Object.values(D.teams).find(x=>x.name.toLowerCase()===st.name.toLowerCase())||{}).id||'';
      if(D&&st.id&&D.teams[st.id]){const o=UI.sb;UI.sb=st.sec;h=sbTeamPage(D,st.id);UI.sb=o}
      else if(D||SBR.err[st.sec])h=`<aside class="dp tm-dp">${bk}<p class="empty">${esc(st.name||'This team')} has no schedule in the ${esc((SECTIONS[st.sec]||{}).name||'section')} data yet.</p></aside>`;
      else h=`<aside class="dp tm-dp">${bk}${secLoad('Loading the team',st.sec,st.name)}</aside>`}}finally{UI.tmSheet=0}
  if(!fresh&&h===d.__html)return;const sp=d.querySelector('.dp'),y=sp&&!fresh?sp.scrollTop:0;
  delete d.dataset.id;d.dataset.tm='1';d.innerHTML=h;d.__html=h;d.hidden=false;const np=d.querySelector('.dp');if(np&&!fresh){np.style.animation='none';np.scrollTop=y}
  if(fresh){const c=$('#dclose');if(c)c.focus()}
}
/* total team stats: every rostered player's season line added up, with the team leader in each stat. ps = [{p,a}] */
function tmStatsCard(ps,ng,pf,pa,ex){
  const tot=sum(ps.map(x=>x.a.s));for(const k in ex||{})tot[k]=(tot[k]||0)+ex[k];const num=v=>(Math.round(v*10)/10).toLocaleString('en-US'),fb=KEYS.includes('passYd');
  const rows=KEYS.filter(k=>tot[k]>0).map(k=>{const top=ps.filter(x=>x.a.s[k]>0).sort((x,y)=>y.a.s[k]-x.a.s[k])[0];
    return `<tr><td><b>${esc(LABEL[k]||k)}</b>${top?`<button class="tm-ld" data-act="player" data-id="${esc(top.p.key)}">${esc(top.p.name)} · ${num(top.a.s[k])}</button>`:''}</td><td class="n">${num(tot[k])}</td><td class="n">${ng?f1(tot[k]/ng):'—'}</td></tr>`}).join('');
  const tiles=(ng?tmTile(f1(pf/ng),'Points per game')+tmTile(f1(pa/ng),'Points allowed')+tmTile((pf-pa>0?'+':'')+(pf-pa),'Point margin'):'')
    +(fb&&ng&&(tot.passYd||tot.rushYd)?tmTile(f1((tot.passYd+tot.rushYd)/ng),'Yards per game'):'')
    +(fb&&(tot.passTD||tot.rushTD||tot.dTD||tot.retTD)?tmTile(tot.passTD+tot.rushTD+(tot.dTD||0)+(tot.retTD||0),'Touchdowns'):'');
  return `<section class="card"><div class="qh"><h3>Team stats</h3><span class="muted">${ng?ng+' '+(ng===1?'game':'games')+' played':'Season'}</span></div>${tiles?`<div class="tm-tiles">${tiles}</div>`:''}${rows?`<div class="scroll"><table class="tm-st"><thead><tr><th>Stat · team leader</th><th class="n">Total</th><th class="n">Per game</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="empty">No player stats reported for this team yet.</p>'}</section>`;
}
/* injuries: rostered players currently listed as out (a two-way player's two cards count once) */
const tmInjList=ps=>{const seen={};return ps.map(x=>({p:x.p,i:injOf(x.p)})).filter(x=>x.i&&!seen[x.p.name]&&(seen[x.p.name]=1))};
const tmInjCard=L=>`<section class="card"><div class="qh"><h3>Injuries</h3><span class="muted">${L.length?L.length+' out':'None listed'}</span></div>${L.length?L.map(({p,i})=>`<button class="tm-row" data-act="player" data-id="${esc(p.key)}"><span class="tm-n">+</span><span class="lt"><b>${esc(p.name)}</b><i>${pb(p.pos,p.sub,p.est)}${gtag(p)}<span class="muted">${esc(i.note||'Out')}</span></i></span><span class="tm-pts"><span class="vt inj">OUT</span></span></button>`).join(''):'<p class="empty">No injuries reported for this team.</p>'}</section>`;
/* a section team by school name (when that section's games are loaded): lets a player sheet link to the team page */
const secTeamId=(sec,name)=>{const D=sec&&SBR.data[sec];if(!D)return'';if(!D._byName){D._byName={};Object.values(D.teams).forEach(t=>{if(!(t.name in D._byName))D._byName[t.name]=t.id})}return D._byName[name]||''};
const secTlk=(sec,name)=>sec&&name?`<button class="tlk" data-act="secteam" data-sec="${esc(sec)}" data-id="${esc(secTeamId(sec,name))}" data-n="${esc(name)}">${esc(name)}</button>`:esc(name||'');   /* v995: always a link, even before the section has loaded (the team page loads it and finds the team by name) */
function sbTeamPage(D,id){
  /* v492: the same page as a San Diego team (viewTeam): hero, games with W / L and the running record, roster best to worst */
  const t=D.teams[id],back=`<button class="btn sm ghost" data-act="sbteam" data-id="">← Back</button>`;
  if(!t)return `<div class="head"><h2>Team</h2></div><p class="empty">We could not find that team.</p>${back}`;
  const mine=g=>(g.home_id||'n:'+g.home)===id,gs=D.games.filter(g=>mine(g)||(g.away_id||'n:'+g.away)===id).sort((a,b)=>a.date<b.date?-1:1);
  const n=t.w+t.l+t.t,rec=sbRec(t);
  const hero=`<section class="card tm-hero"><span class="tm-logo">${sbLogo(t.name,64)}</span><div><h2>${esc(t.name)}</h2><p class="muted">${n?`<b>${rec}</b> · ${t.pf} points for, ${t.pa} against`:'No games played yet'}${t.league?' · '+esc(t.league):''}${t.city?' · '+esc(t.city):''}</p></div></section>`;
  let rw=0,rl=0,rt=0;
  const grows=gs.map(g=>{const home=mine(g),opp=home?g.away:g.home,oT=sbTD(D,home?g.away_id:g.home_id,opp),f=home?g.hs:g.as,a=home?g.as:g.hs,done=g.hs!=null&&g.as!=null;let res='';
    if(done){const fr=fRes(g,home);if(fr?fr>0:f>a){rw++;res='W'}else if(fr?fr<0:f<a){rl++;res='L'}else{rt++;res='T'}}
    return `<div class="tm-g ${res}"><span class="tm-gd">${esc(sbDay(g.date))}</span><span class="tm-go"><span class="tm-lg">${sbLogo(opp,22)}</span><span>${sbTeamLink(oT,opp)}</span></span>${done?`<span class="tm-gs"><b class="tm-r">${res}</b> ${f}-${a}</span><span class="tm-rec">${rw}-${rl}${rt?'-'+rt:''}</span>`:`<span class="tm-gs muted">${g.time?esc(g.time):'Upcoming'}</span><span class="tm-rec"></span>`}</div>`}).join('');
  const games=`<section class="card"><div class="qh"><h3>Games</h3><span class="muted">${n?'Record '+rec:gs.length+' scheduled'}</span></div>${gs.length?`<div class="tm-gl">${grows}</div>`:'<p class="empty">No games on the schedule.</p>'}</section>`;
  const X=secPl(UI.sb),ps=X?X.list.filter(q=>q.school===t.name).map(q=>({p:q,a:agg(q,'season')})).filter(x=>x.a.n>0||!x.p.games.some(Boolean)).sort((x,y)=>y.a.v-x.a.v||(y.p.gr||0)-(x.p.gr||0)||x.p.name.localeCompare(y.p.name)):[];   /* v499: the whole roster, also players with no game yet (basketball's first weeks) */
  const TG=D._tg||(D._tg=D.games.map(g=>({h:g.home_id||'n:'+g.home,a:g.away_id||'n:'+g.away,hs:g.hs,as:g.as}))),T=tmTab(),IL=tmInjList(ps);
  const roster=`<div class="t2 tm-ov">${tmSh('Roster',`${X?ps.length+' '+(ps.length===1?'player':'players')+' · best to worst':''}`)}${!X?(secState(UI.sb)==='loading'?secLoad('Loading the roster',UI.sb):'<p class="empty">No players listed for this team yet.</p>'):ps.length?`<ol class="t2-pr">${ps.map(tmPRow).join('')}</ol>`:'<p class="empty">No players listed for this team yet.</p>'}</div>`;
  const wait=secState(UI.sb)==='loading'&&!X;
  const gl=T!=='ov'&&!UI.tmSheet?[]:gs.map(g=>{const home=mine(g),opp=home?g.away:g.home,ok=home?(g.away_id||'n:'+g.away):(g.home_id||'n:'+g.home),f=home?g.hs:g.as,a=home?g.as:g.hs,done=g.hs!=null&&g.as!=null,fr=done?fRes(g,home):0;return{d:g.date||'',ok,on:opp,home,f,a,res:!done?'':(fr?fr>0:f>a)?'W':(fr?fr<0:f<a)?'L':'T',ds:sbDay(g.date),time:g.time||'',logo:sbLogo(opp,28),link:sbTeamLink(sbTD(D,home?g.away_id:g.home_id,opp),opp)}});
  const OV={w:t.w,l:t.l,t:t.t,pf:t.pf,pa:t.pa,gl,ps,G:TG,k:id,pool:Object.keys(D.teams),wait:wait?secLoad('Loading the roster',UI.sb):'',sheet:UI.tmSheet,tx:X&&X.teamx&&X.teamx[t.name]};
  const body=(T==='ov'?tmOverview(OV):T==='sched'?tmSosCard(tmSos(TG,id,Object.keys(D.teams)))+games:T==='stats'?(wait?secLoad('Adding up team stats',UI.sb):tmStatsCard(ps,n,t.pf,t.pa,X&&X.teamx&&X.teamx[t.name])):T==='inj'?(wait?secLoad('Loading the roster',UI.sb):tmInjCard(IL)):roster);
  if(UI.tmSheet)return tmSheet({...OV,name:t.name,logo:sbLogo(t.name,56),sub:[t.league,t.city].filter(Boolean).join(' · '),T,nInj:IL.length,body});
  return `<div class="t2-back"><button type="button" data-act="tback">${t2ic('back',2.4)}<span>Back</span></button></div>`+hero+tmTabs(T,IL.length)+body;
}
/* v490: the Games tab's Players chip for a section with weekly data: Players of the Week, then the top 25 as real cards, then a way into the full Players tab */
function sbRealPlayers(id){
  const X=SECP[id],rk=secRank(id),top=X.list.map(p=>({p,a:agg(p,'season')})).filter(x=>x.a.n>0).sort((x,y)=>y.a.v-x.a.v).slice(0,25);
  return hotHTML(id,true)+`<div class="qh"><h3>Top players</h3><span class="muted">${Object.keys(rk).length.toLocaleString()} in the section</span></div>
    <div class="board"><div class="row hd"><span class="rk">#</span><span></span><span class="who">Player</span><span class="ln">Stat line</span><span class="pt">Fantasy pts</span></div>${top.map(x=>rowHTML(x,rk[x.p.key])).join('')}</div>
    <div class="btns" style="justify-content:center"><button class="btn" data-act="sbAllPl" data-v="${id}">All players, search and filters</button></div>`;
}
/* playoff brackets of a section: games that carry a MaxPreps bracket id, grouped by bracket (division), one column per playoff week.
   Each column is ordered so a game sits next to the game its winner plays next. Later rounds appear when MaxPreps schedules them. */
UI.sbbr='';
function sbBrackets(D){
  const by={};D.games.forEach(g=>{if(g.bracket)(by[g.bracket]=by[g.bracket]||[]).push(g)});
  const nat=x=>x.replace(/\d+/g,n=>n.padStart(4,'0'));
  return Object.entries(by).map(([id,gs])=>{
    const info=D.brackets[id]||{},wks=[...new Set(gs.map(g=>g.wk))].sort(),cols=wks.map(w=>gs.filter(g=>g.wk===w).sort((a,b)=>a.home.localeCompare(b.home)));
    for(let r=cols.length-1;r>0;r--){const prev=cols[r-1],ord=[];
      cols[r].forEach(g=>[g.away_id||g.away,g.home_id||g.home].forEach(t=>{const f=prev.find(x=>!ord.includes(x)&&[x.away_id||x.away,x.home_id||x.home].includes(t));if(f)ord.push(f)}));
      cols[r-1]=ord.concat(prev.filter(x=>!ord.includes(x)))}
    const slots=Math.max(...cols.map((c,i)=>c.length*Math.pow(2,i)));
    const rounds=cols.map((c,i)=>{const n=slots/Math.pow(2,i);return{name:n<=1?'Championship':n<=2?'Semifinals':n<=4?'Quarterfinals':'Round '+(i+1),games:c}});
    return{id,name:info.name||'Playoffs',tournament:info.tournament||'',rounds,n:gs.length};
  }).sort((a,b)=>nat(a.name).localeCompare(nat(b.name)));
}
function sbPlayoffs(D){
  const brs=sbBrackets(D);
  if(!brs.length)return `<section class="card sx-empty"><b>No playoff games yet.</b><span>Brackets show up here when this section's playoffs are scheduled.</span></section>`;
  const b=brs.find(x=>x.id===UI.sbbr)||brs[0],t=TODAY(),ci=b.rounds.findIndex(r=>r.games.some(g=>g.date>=t)),cur=ci<0?b.rounds.length-1:ci;
  return `<div class="chips gm-divs" role="group" aria-label="Bracket">${brs.map(x=>`<button class="chip" data-act="sbbr" data-v="${esc(x.id)}" aria-pressed="${x===b}">${esc(x.name)}</button>`).join('')}</div>
    <section class="card"><div class="qh"><h3>${esc(b.name)}</h3><span class="muted">${esc(b.tournament||SECTIONS[D.section]&&SECTIONS[D.section].full||'Playoffs')}</span></div>
    <div class="br" style="--cols:${b.rounds.length}">${b.rounds.map((r,ri)=>`<div class="br-col${ri===cur?' cur':''}"><h4>${esc(r.name)}</h4><div class="br-games" style="--gap:${Math.pow(2,ri)*10}px">${r.games.map(g=>sbCard(g,D)).join('')}</div></div>`).join('')}</div></section>`;
}
function viewSection(id,pill){
  const s=SECTIONS[id],ix=sbIdx(),b0=t2Bar([],'',null,pill||'');
  const soon=`<section class="card"><div class="qh"><h3>${esc(s.full)}</h3></div><p class="muted">${ix?'Games and scores for this section are coming soon.':'Loading...'}</p></section>`;
  if(!ix)return b0+secLoad('Loading games and scores',id);
  if(!(ix.sections[id]||{}).games&&!SBR.data[id])return b0+soon;
  const D=sbData(id);
  if(!D)return b0+(SBR.err[id]?soon:secLoad('Loading games and scores',id));
  if(UI.sbtm)return b0+sbTeamPage(D,UI.sbtm);
  const hasPO=D.games.some(g=>g.bracket),T=['sched','stand','teams','players'].concat(hasPO?['po']:[]).includes(UI.sbt)?UI.sbt:'sched';
  const sub=t2Bar([['sched','Scores']].concat(hasPO?[['po','Bracket']]:[],[['stand','Standings'],['teams','Teams'],['players','Players']]),'sbt',T,pill||'');
  const note=D.partial?`<p class="muted sbr-note">Still being collected: some teams may be missing.</p>`:'';
  const pl=()=>secPl(id)?sbRealPlayers(id):secState(id)==='loading'?secLoad('Rounding up players',id):sbPlayersHTML(id);
  return sub+note+(T==='players'?pl():T==='po'?sbPlayoffs(D):T==='stand'?sbStand(D):T==='teams'?sbTeams(D)
    :sbSched(D));
}

function viewGames(){
  sbIdx();
  const sheet=UI.t2a==='sb'?t2Sheet('sb',UI.stMap?'':sbChips()):'',pill=t2Pill('sb');
  if(UI.sb!==HOME_SEC&&SECTIONS[UI.sb])return `<div class="head"><h2>Scores</h2><p>${esc(SECTIONS[UI.sb].full)}: schedule, scores and standings.</p></div><div class="t2 t2-sc">`+viewSection(UI.sb,pill)+'</div>'+sheet;
  const bbG=GAME_L==='Game',T=['sched','stand','po'].includes(UI.gtab)?UI.gtab:'sched';
  const head=`<div class="head"><h2>Scores</h2><p>${({stand:'Records and playoff seeds.',po:bbG?'The projected playoff bracket.':'The playoff bracket.'})[T]||'This week’s games and final scores.'}</p></div>`;
  const bar=t2Bar([['sched','Scores'],['po','Bracket'],['stand','Standings']],'gtab',T,pill);
  const gs=(GAMES&&GAMES.games)||[];
  if(T==='stand')return head+`<div class="t2 t2-sc">${bar}</div>`+standingsHTML(gs,UI.gschool)+sheet;
  if(T==='po')return head+`<div class="t2 t2-sc">${bar}<div class="t2-sh"><h2>${bbG?'Projected playoff bracket':'Playoff bracket'}</h2></div></div>`+playoffsHTML()+sheet;
  let ga='';try{ga=anticipated().length?anticipatedHTML():''}catch(_){}
  return head+`<div class="t2 t2-sc">${bar}${viewSched('')}</div>`+ga+sheet;
}

/* ---------- a team's page: schedule and roster ---------- */
UI.ttab='ov';
function viewTeam(){
  const name=UI.team,gs=((GAMES&&GAMES.games)||[]).filter(g=>g.h===name||g.a===name).sort((a,b)=>a.w-b.w||(a.d<b.d?-1:1));
  const back=`<button class="btn sm ghost" data-act="tback">← Back</button>`;
  if(!name||!SD_SCHOOLS.includes(name)&&!gs.length)return `<div class="head"><h2>Team</h2></div><p class="empty">We could not find that team.</p>${back}`;
  let w=0,l=0,t=0,pf=0,pa=0;
  gs.filter(gDone).forEach(g=>{const f=g.h===name?g.hs:g.as,a=g.h===name?g.as:g.hs,fr=fRes(g,g.h===name);pf+=f;pa+=a;if(fr?fr>0:f>a)w++;else if(fr?fr<0:f<a)l++;else t++});
  let div='',seed='';PO_DEFS.forEach(d=>d.rounds.forEach(r=>r.games.forEach(([p,q])=>[p,q].forEach(z=>{if(z.n===name&&!z.from){div=d.div;seed=z.s}}))));
  const rec=`${w}-${l}${t?'-'+t:''}`;
  const hero=`<section class="card tm-hero"><span class="tm-logo">${slogo(name,64)||av(name,name,64)}</span><div><h2>${esc(name)}</h2><p class="muted">${gs.some(gDone)?`<b>${rec}</b> · ${pf} points for, ${pa} against`:'No games played yet'}${div?` · ${esc(div)}${seed?' · seed '+seed:''}`:''}</p></div></section>`;
  /* games: opponent, score, W / L and the record after each game */
  let rw=0,rl=0,rt=0;
  const dt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
  const grows=gs.map(g=>{const home=g.h===name,opp=home?g.a:g.h,f=home?g.hs:g.as,a=home?g.as:g.hs,done=gDone(g);let res='';
    if(done){const fr=fRes(g,home);if(fr?fr>0:f>a){rw++;res='W'}else if(fr?fr<0:f<a){rl++;res='L'}else{rt++;res='T'}}
    return `<div class="tm-g ${res}"><span class="tm-gd">${esc(dt(g.d)||'Wk '+g.w)}</span><span class="tm-go"><span class="tm-lg">${slogo(opp,22)}</span><span>${tlk(opp)}${g.k==='P'?'<i class="tm-po">Playoffs</i>':''}</span></span>${done?`<span class="tm-gs"><b class="tm-r">${res}</b> ${f}-${a}</span><span class="tm-rec">${rw}-${rl}${rt?'-'+rt:''}</span>`:`<span class="tm-gs muted">${g.time?esc(g.time):'Upcoming'}</span><span class="tm-rec"></span>`}</div>`}).join('');
  const games=`<section class="card"><div class="qh"><h3>Games</h3><span class="muted">${gs.some(gDone)?'Record '+rec:gs.length+' scheduled'}</span></div>${gs.length?`<div class="tm-gl">${grows}</div>`:'<p class="empty">No games on the schedule.</p>'}</section>`;
  /* roster: every player, best to worst by season fantasy points */
  const rk=k=>((window.BB_RANK||{})[k])||0;
  const ps=players().filter(p=>p.school===name&&!p.sample).map(p=>({p,a:agg(p,'season')})).sort((x,y)=>y.a.v-x.a.v||rk(y.p.key)-rk(x.p.key)||x.p.name.localeCompare(y.p.name));
  const roster=`<div class="t2 tm-ov">${tmSh('Roster',`${ps.length} ${ps.length===1?'player':'players'} · best to worst`)}${ps.length?`<ol class="t2-pr">${ps.map(tmPRow).join('')}</ol>`:'<p class="empty">No players listed for this team yet.</p>'}</div>`;
  const T=tmTab(),IL=tmInjList(ps),G=(GAMES&&GAMES.games)||[];
  const gl=T!=='ov'&&!UI.tmSheet?[]:gs.map(g=>{const home=g.h===name,opp=home?g.a:g.h,f=home?g.hs:g.as,a=home?g.as:g.hs,done=gDone(g),fr=done?fRes(g,home):0;return{d:g.d||'',ok:opp,on:opp,home,f,a,res:!done?'':(fr?fr>0:f>a)?'W':(fr?fr<0:f<a)?'L':'T',ds:dt(g.d)||'Wk '+g.w,time:g.time||'',logo:slogo(opp,28)||av(opp,opp,28),link:tlk(opp)}});
  const OV={w,l,t,pf,pa,gl,ps,G,k:name,pool:SD_SCHOOLS,sheet:UI.tmSheet,tx:tmXsd(name)};
  const body=T==='ov'?tmOverview(OV):T==='sched'?tmSosCard(tmSos(G,name,SD_SCHOOLS))+games:T==='stats'?tmStatsCard(ps,w+l+t,pf,pa,tmXsd(name)):T==='inj'?tmInjCard(IL):roster;
  if(UI.tmSheet)return tmSheet({...OV,name,logo:slogo(name,56)||av(name,name,56),sub:div?div+(seed?' · seed '+seed:''):'San Diego Section',seed,T,nInj:IL.length,body});
  return `<div class="t2-back"><button type="button" data-act="tback">${t2ic('back',2.4)}<span>Back</span></button></div>`+hero+tmTabs(T,IL.length)+body;
}

/* ---------- player hub ---------- */
function viewHub(){
  const pr=myProfile();
  const kind={player:'Athlete and fantasy manager',coach:'Coach or scorekeeper',fan:'Fantasy manager'};
  const head=`<div class="head"><h2>Account information</h2><p>Your Varsity profile and account.</p></div>`;
  const acct=pr?`<section class="card"><div class="qh"><h3>Your Varsity profile</h3></div>
      <div class="two"><div><span class="lbl">Name</span><h3>${esc(pr.name)}</h3><p class="muted">${kind[pr.role]||''}</p></div>
      <div><span class="lbl">School</span>${pr.school?`<p class="sch">${slogo(pr.school,28)}<b>${esc(pr.school)}</b></p><p class="muted">${esc((POS_ALL.find(x=>x[0]===(pr.posLabel||pr.pos))||[0,pr.posLabel||pr.pos||''])[1])}</p>`:'<p class="muted">Not set. Add your school to see your own stats on Me.</p>'}</div></div>
      <div class="btns"><button class="btn ghost" data-act="toGroups">Go to my leagues</button><button class="btn ghost" data-act="consent">Edit profile</button></div>
      <div class="danger-row"><div><b>Delete my profile</b><p class="muted">Removes your profile, your lineups and you from every league. This cannot be undone.</p></div><button class="btn danger" data-act="delProfile">Delete my profile</button></div></section>`
    :`<section class="card"><h3>${ME.mode==='guest'?'Make an account to play':'Pick your name'}</h3><p>${ME.mode==='guest'?'Anyone can browse stats. To build lineups and play in leagues, log in or create a free account.':'Last step: choose the name your leagues will see.'}</p><div class="btns"><button class="btn" data-act="consent">${ME.mode==='guest'?'Log in or create account':'Pick a name'}</button></div></section>`;
  return meBack()+head+acct;
}
