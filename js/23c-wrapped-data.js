/* Season Wrapped data: wrData(profile) turns a claimed player's real box-score lines into what the Wrapped page renders. Nothing is invented:
   every card comes from a week in p.games (stats.js / section weekly files) or from the app's own honors (Player of the Week rule, All-Section / All-Varsity teams).
   Honors with no data source (All-State) are left out. Returns null when the profile matches no player with a game line. */
const WR_LAB={passYd:'PASS YDS',passTD:'PASS TD',int:'INT THROWN',rushYd:'RUSH YDS',rushTD:'RUSH TD',rec:'REC',recYd:'REC YDS',recTD:'REC TD',fumLost:'FUM LOST',retTD:'RET TD',
  tkl:'TKL',tfl:'TFL',sack:'SACK',dInt:'INT',pbu:'PBU',ff:'FF',fr:'FR',dTD:'DEF TD',fgm:'FG',xpm:'XP',puntYd:'PUNT YDS'};
/* stat order per position group (headline stats take the first 3 that the player has; a week or honor card shows the ones he has, in this order) */
const WR_ORD={QB:['passYd','passTD','rushYd','int','rushTD'],RB:['rushYd','rushTD','recYd','rec','recTD'],WR:['rec','recYd','recTD','rushYd','rushTD'],TE:['rec','recYd','recTD','rushYd','rushTD'],
  DB:['tkl','dInt','pbu','tfl','ff','fr','dTD'],DL:['tkl','sack','tfl','ff','fr','dTD','pbu'],LB:['tkl','tfl','sack','dInt','pbu','ff','fr','dTD'],K:['fgm','xpm','puntYd'],ATH:['rushYd','recYd','tkl']};
const wrGroup=p=>{const s=p.pos==='DEF'?(p.sub||''):p.pos;return ['QB','RB','WR','TE','K','DL','LB','DB'].includes(s)?s:s==='OL'?'OL':'ATH'};
const wrLines=(st,g,all)=>(WR_ORD[g]||WR_ORD.ATH).filter(k=>st[k]).map(k=>({label:WR_LAB[k],val:st[k],k}));
function wrData(pr){
  try{
    if(!pr||pr.role!=='player'||!pr.name||!pr.school||(pr.sport||'fb')!=='fb'||typeof mpFind!=='function')return null;
    const nm=mpFind(pr),k=nmKey(nm||pr.name,pr.school),sc=pr.sec&&SECTIONS[pr.sec]?pr.sec:HOME_SEC;
    let pool=players().filter(p=>p.mp),X=null;
    if(sc!==HOME_SEC){X=secPl(sc);if(X)pool=X.list.filter(p=>p.mp)}
    const sides=pool.filter(p=>nmKey(p.name,p.school)===k);if(!sides.length)return null;
    const p=sides.find(x=>x.pos===pr.pos)||sides[0],g=wrGroup(p),ws=[];
    p.games.forEach((x,i)=>{if(x&&x.stat)ws.push(i+1)});if(!ws.length)return null;
    const tot={},add=(o,st)=>Object.keys(st).forEach(q=>o[q]=(o[q]||0)+(+st[q]||0));ws.forEach(w=>add(tot,p.games[w-1].stat));
    if(!KEYS.some(q=>tot[q]))return null;
    const GM=((window.VARSITY_GAMES||{}).games||[]),sch=[p.school,SCH_PL[p.school],SCH_CAN[p.school]].filter(Boolean);
    const gameOf=w=>{const gl=p.games[w-1],d0=gl&&gl.gl&&gl.gl[0];if(d0&&(d0.o||d0.d))return{opp:d0.o||'',date:d0.d||''};
      const m=GM.find(q=>q.w===w&&(sch.includes(q.h)||sch.includes(q.a)));return m?{opp:sch.includes(m.h)?m.a:m.h,date:m.d}:{opp:'',date:''}};
    const sOf=w=>p.games[w-1].stat,top=(st,n)=>wrLines(st,g).slice(0,n).map(x=>({label:x.label,val:x.val}));
    const head=top(tot,3);
    let bw=ws[0];ws.forEach(w=>{if(pts(sOf(w))>pts(sOf(bw)))bw=w});
    const bg=gameOf(bw),big={week:bw,weekLabel:WKL(bw),opp:bg.opp,lines:wrLines(sOf(bw),g).map(x=>x.val+' '+x.label)};
    const secName=SECTIONS[sc]&&SECTIONS[sc].name||'';
    const cards=[{kind:'season',title:'Season Wrapped',week:null,date:'',opp:'',why:`${ws.length} ${ws.length===1?'game':'games'}, Week ${ws[0]} to Week ${ws[ws.length-1]}.`,stats:head}];
    /* Player of the Week: the app's rule (top 3 fantasy scorers of the week in his section), checked for every week he played */
    const potw=[];ws.forEach(w=>{const L=pool.map(q=>{const x=q.games[w-1];return x&&x.stat?{q,v:pts(x.stat)}:null}).filter(Boolean).sort((a,b)=>b.v-a.v).slice(0,3),i=L.findIndex(x=>x.q===p);
      if(i<0||L[i].v<=0)return;const gm=gameOf(w);
      potw.push({kind:'potw',title:i===0?'Player of the Week':'Top 3 Player of the Week',week:w,weekLabel:WKL(w),date:gm.date,opp:gm.opp,why:`#${i+1} fantasy scorer in ${secName||'the section'} in ${WKL(w)} (${L[i].v} points).`,stats:top(sOf(w),3)})});
    /* All-Section and All-Varsity (the All-Team board): season fantasy points, best at each position; a team number 1 to 3 */
    const tn=T=>{const i=(T||[]).findIndex(t=>t.some(x=>x.p===p));return i<0?0:i+1},ORD=['First','Second','Third'];
    const sT=tn((avSec(sc)||{}).teams);if(sT)cards.push({kind:'section',title:ORD[sT-1]+' Team All-Section',week:null,date:'',opp:'',why:`Ranked among the best ${g} in ${secName||'his section'} by season fantasy points.`,stats:head});
    const nT=avReady()?tn(avNat().teams):0;if(nT)cards.push({kind:'american',title:ORD[nT-1]+' Team All-Varsity',week:null,date:'',opp:'',why:`Ranked among the best ${g} in the country by season fantasy points.`,stats:head});
    return{name:p.name,school:p.school,num:p.jn||'',pos:p.pos==='DEF'?g:p.pos,posGroup:g,photo:photoOk(pr.photo)?pr.photo:'',
      season:{games:ws.length,weeks:[ws[0],ws[ws.length-1]],stats:head,biggest:big},cards:cards.concat(potw)}
  }catch(e){return null}
}
