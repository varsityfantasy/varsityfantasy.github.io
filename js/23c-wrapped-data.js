/* Season Wrapped data. wrSides(profile) finds the claimed player's box-score record (both sides of a two-way player), wrData(profile) turns it into what the
   Wrapped page renders at once (cards, season line, best game), and wrFull(profile) then loads his section's per-game file and adds the whole story (js/23d).
   Nothing is invented: every number comes from a game line, a posted score or the app's own honors (Player of the Week rule, All-Section / All-Varsity boards).
   A card shows ONLY its own side's stats. Honors with no data source (All-State, All-American) are left out. */
const WR_LAB={passYd:'PASS YDS',passTD:'PASS TD',int:'INT THROWN',rushYd:'RUSH YDS',rushTD:'RUSH TD',rec:'CATCHES',recYd:'REC YDS',recTD:'REC TD',retTD:'RET TD',
  tkl:'TACKLES',tfl:'TFL',sack:'SACKS',dInt:'INT',pbu:'PBU',ff:'FF',fr:'FR',dTD:'DEF TD',fgm:'FG',xpm:'XP',puntYd:'PUNT YDS'};
/* stat order per position group (a card shows the first 3 the player has) */
const WR_ORD={QB:['passYd','passTD','rushYd','rushTD','int'],RB:['rushYd','rushTD','recYd','rec','recTD'],WR:['recYd','recTD','rec','rushYd','rushTD'],TE:['recYd','recTD','rec','rushYd','rushTD'],
  DB:['dInt','tkl','pbu','tfl','ff','fr','dTD','sack'],DL:['sack','tkl','tfl','ff','fr','dTD','pbu'],LB:['tkl','tfl','sack','dInt','pbu','ff','fr','dTD'],K:['fgm','xpm','puntYd']};
const wrGroup=p=>p.pos==='DEF'?(/^(DL|LB|DB)$/.test(p.sub||'')?p.sub:/^(CB|S|FS|SS)$/.test(p.sub||'')?'DB':'LB'):WR_ORD[p.pos]?p.pos:'RB';
const wrNum=v=>(Math.round((+v||0)*10)/10).toLocaleString('en-US');
const wrLines=(st,g)=>WR_ORD[g].filter(k=>st[k]>0).map(k=>({label:WR_LAB[k],val:wrNum(st[k]),k}));
/* one week of a card without any game from an earlier season (a few section files still hold 2025 games, which land in Week 1) */
const wrWk=x=>{if(!x||!x.stat)return null;const L=x.gl||(x.d?[x]:null);if(!L||L.every(g=>!g.d||g.d>=WS_FROM))return x;const k=L.filter(g=>!g.d||g.d>=WS_FROM);
  return k.length?{stat:k.length>1?sum(k.map(g=>g.stat)):k[0].stat,gl:k.length>1?k:null,o:k[0].o,d:k[0].d}:null};
/* both cards of a two-way player share one id */
const wrBase=p=>p.twin?[p.key,p.twin].sort((a,b)=>a.length-b.length||(a<b?-1:1))[0]:p.key;
/* a listed kicker often plays a position too (the app keeps all his numbers on one kicker card). What he mostly did decides: {o, d} position groups */
function wrKick(p,T){const t=T||wrTot(p),v=q=>+t[q]||0,sc=ks=>ks.reduce((a,q)=>a+v(q)*(PTS[q]||0),0),k=sc(['fgm','xpm']),o=sc(OFFK),d=sc(DEFK);
  if(k>0&&k>=o&&k>=d)return {o:'K',d:''};return {o:o>0?offGuess(v):k>0&&!(d>0)?'K':'',d:d>0?defGuess(v):''}}
const wrPart=(p,pos,sub,ks)=>({...p,pos,sub,key:'',base:p,games:p.games.map(g=>g&&g.stat?{...g,stat:keepOnly(g.stat,ks)}:null)});
function wrKickCards(p){const x=wrKick(p),part=(...a)=>wrPart(p,...a);if(x.o==='K')return [p];
  return [x.o?part(x.o,x.o,OFFK):null,x.d?part('DEF',x.d,DEFK):null].filter(Boolean)}
/* one entry per person: {sc, pool, off, def} where off / def are that person's card for each side (null when he has none). Kept until the player data or the profile changes. */
let _wrS=null;
/* about 1 in 20 San Diego players with a game line is missing from stats.js: when a profile matches nobody there, opening the pack also looks in San Diego's own section file */
let _wrSD=null;
const wrSD=async()=>{if(_wrSD)return;try{const r=await fetch('api/v1/sections/'+HOME_SEC+'/fb/weekly.json'),b=r.ok&&secBuild(await r.json(),HOME_SEC);_wrSD=b||{list:[],bad:1}}catch(_){_wrSD=null}};
const wrSDFind=pr=>{if(!_wrSD||!pr.school)return null;const s=nmNorm(SCH_CAN[pr.school]||pr.school);const L=_wrSD.list.filter(p=>p.mp&&nmNorm(SCH_CAN[p.school]||p.school)===s);return mpMatch(pr,L)||wrNick(pr.name,L)};
/* the same person written another way: 'III' or 'Jr' added, half of a double last name, or a short first name (Nate / Nathan, Xander / Alexander). Same school, and only when exactly one player fits */
const WR_NK=[['nate','nathan','nathaniel'],['nick','nicholas','nicolas'],['robby','robbie','rob','robert','roberto','bobby'],['mike','michael','micheal'],['will','william','billy'],['jake','jacob'],['zach','zack','zachary'],['tony','anthony'],['jim','jimmy','james'],['joe','joey','joseph'],['alex','alejandro','alexander'],['matt','matthew','mateo']];
const wrTk=x=>nmNorm(x).replace(/\b(jr|sr|ii|iii|iv)\b\.?/g,' ').split(/[\s-]+/).filter(Boolean);
function wrNick(name,L){const a=wrTk(name),f=a[0],l=a.slice(1);if(!l.length)return null;
  const hit=[...new Set(L.map(p=>p.name))].filter(nm=>{const b=wrTk(nm),g=b[0],m=b.slice(1);if(!m.length||!(l[l.length-1]===m[m.length-1]||l[0]===m[0])||Math.min(l[0].length,m[0].length)<3)return false;
    return f===g||Math.min(f.length,g.length)>=3&&(f.startsWith(g)||g.startsWith(f)||f.endsWith(g)||g.endsWith(f))||WR_NK.some(k=>k.includes(f)&&k.includes(g))});
  return hit.length===1?hit[0]:null}
function wrSides(pr){
  if(!pr||pr.role!=='player'||!pr.name||!pr.school||(pr.sport||'fb')!=='fb'||FG_SPORT!=='fb')return null;
  const sc=prSec(pr);if(sc!==HOME_SEC&&!SECP[sc])return null;
  const alt=sc===HOME_SEC&&!mpFind(pr)?wrSDFind(pr):null,src=alt?_wrSD.list:sc===HOME_SEC?players():SECP[sc].list,k=[sc,pr.name,pr.school,pr.pos||'',src.length].join('|');if(_wrS&&_wrS.k===k&&_wrS.src===src)return _wrS.v;
  const nm=alt||plFind(pr),cs=s=>nmNorm(SCH_CAN[s]||s),ky=nm?nmNorm(nm)+'|'+cs(pr.school):'',by={};let v=null;
  if(nm)src.forEach(p=>{if(!p.mp||p.sample||nmNorm(p.name)+'|'+cs(p.school)!==ky)return;const b=wrBase(p);(by[b]=by[b]||[]).push(...(p.pos==='K'?wrKickCards(p):[p]))});
  /* two players with one name at one school: the one at the profile's position, else the one with more games */
  const has=p=>p.games.map(wrWk).some(g=>g&&WR_ORD[wrGroup(p)].some(q=>g.stat[q]>0)),L=Object.entries(by).map(([id,a])=>({id,a:a.filter(has)})).filter(x=>x.a.length)
    .sort((x,y)=>(y.a.some(p=>p.pos===pr.pos)-x.a.some(p=>p.pos===pr.pos))||(Math.max(...y.a.map(p=>p.games.filter(Boolean).length))-Math.max(...x.a.map(p=>p.games.filter(Boolean).length))));
  if(L.length){const a=L[0].a;v={sc,src,ids:sc!==HOME_SEC||!!alt,id:L[0].id,name:a[0].name,school:a[0].school,off:a.find(p=>p.pos!=='DEF')||null,def:a.find(p=>p.pos==='DEF')||null}}
  _wrS={k,src,v};return v}
/* the school's real logo as a full address (San Diego: logos/, everyone else: the section's MaxPreps list) */
function wrLogoUrl(sc,s){const L=window.SCHOOL_LOGOS||{},u=sc===HOME_SEC?L[s]||L[LOGO_ALIAS[s]]||L[SCH_PL[s]]||L[SCH_CAN[s]]||'':((SECLOGO[sc]||{})[s]||'').replace('width=96&height=96','width=256&height=256');
  try{return u?new URL(u,document.baseURI).href:''}catch(_){return ''}}
const wrTil=async(f,ms)=>{const t=Date.now();for(;;){const v=f();if(v)return v;if(Date.now()-t>ms)return null;await new Promise(r=>setTimeout(r,80))}};
async function wrLogo(sc,s){if(sc!==HOME_SEC&&!SECLOGO[sc]){secLogos(sc);await wrTil(()=>SECLOGO[sc],5000)}
  const u=wrLogoUrl(sc,s);if(!u)return '';try{cutLogo(s,u);const c=await wrTil(()=>_cut[u]&&_cut[u]!==1?_cut[u]:'',2500);return c||u}catch(_){return u}}
const WR_ORDN=['First','Second','Third'];
function wrCards(W,x){   /* x = {tot:{off,def} (that side's totals), from, to, n, tags:{off,def}, line:{off,def}} */
  const secNm=(SECTIONS[W.sc]||{}).name||'the section',GM=((window.VARSITY_GAMES||{}).games||[]),sch=[W.school,SCH_PL[W.school],SCH_CAN[W.school]].filter(Boolean),two=!!(W.off&&W.def);
  const gameOf=(p,w)=>{const g=wrWk(p.games[w-1]),a=g&&g.gl&&g.gl.length?g.gl:g&&(g.o||g.d)?[g]:null;if(a)return a.length>1?{opp:'',date:''}:{opp:a[0].o||'',date:a[0].d||''};
    const m=W.sc===HOME_SEC?GM.filter(q=>q.w===w&&(sch.includes(q.h)||sch.includes(q.a))):[];return m.length===1?{opp:sch.includes(m[0].h)?m[0].a:m[0].h,date:m[0].d||''}:{opp:'',date:''}};
  const day=d=>/^\d{4}-\d\d-\d\d/.test(d||'')?wsDay(d):'',season=[],extra=[];
  for(const s of ['off','def']){const p=W[s];if(!p)continue;const g=wrGroup(p),ovr=p.key&&ovrOf(p.key)||0,st=wrLines(x.tot[s],wsEff(x.tot[s],g)).sort((a,b)=>(b.k===x.lead)-(a.k===x.lead)).slice(0,3).map(q=>({label:q.label,val:q.val})),me={side:s,ovr,pos:p.pos==='DEF'?g:p.pos,line:x.line[s]||''};
    if(!st.length)continue;
    season.push({...me,kind:'season',title:'2026 SEASON',sub:two?(s==='off'?'OFFENSE':'DEFENSE')+' · WRAPPED':'FOOTBALL · WRAPPED',week:x.n+(x.n===1?' GAME':' GAMES'),date:x.from?(x.from===x.to?day(x.from):day(x.from)+' – '+day(x.to)):'',opp:'',why:'Every '+(two?(s==='off'?'offensive':'defensive')+' ':'')+'number from the 2026 season',stats:st,tags:x.tags[s]||[]});
    /* All-Section and All-Varsity: the app's own boards (season fantasy points, best at each position). All-Varsity covers the state on screen, so it only counts when that is his state */
    const tn=T=>{const i=(T||[]).findIndex(t=>t.some(q=>q.p===(p.base||p)));return i<0?0:i+1};
    const sT=tn((avSec(W.sc)||{}).teams);if(sT)extra.push({...me,kind:'section',title:'ALL-SECTION',sub:wsUp(WR_ORDN[sT-1]+' team · '+secNm),week:'2026',date:'SEASON',opp:'',why:'Varsity’s '+WR_ORDN[sT-1].toLowerCase()+' team at '+me.pos+' by fantasy points',stats:st});
    const stt=secSt(W.sc),nT=curSt('ALL')===stt&&avReady()?tn(avNat().teams):0;if(nT)extra.push({...me,kind:'state',title:'ALL-VARSITY',sub:wsUp(WR_ORDN[nT-1]+' team · '+areaStNm(stt)),week:'2026',date:'SEASON',opp:'',why:'Varsity’s '+WR_ORDN[nT-1].toLowerCase()+' team in '+areaStNm(stt)+' at '+me.pos+' by fantasy points',stats:st});
    /* Player of the Week: the app's rule (top 3 fantasy scorers of the week in his section) */
    p.games.forEach((g0,i)=>{const gm=wrWk(g0),all=p.base?wrWk(p.base.games[i]):gm,mine=gm&&wrLines(gm.stat,g).length&&all?pts(all.stat):0;if(!(mine>0))return;let up=0;for(const q of W.src){const y=q.mp&&!q.sample&&q!==(p.base||p)&&wrWk(q.games[i]);if(y&&pts(y.stat)>mine&&++up>2)return}
      const w=i+1,go=gameOf(p,w);extra.push({...me,kind:'potw',r:up,title:up?'TOP 3 OF THE WEEK':'PLAYER OF THE WEEK',sub:wsUp(secNm)+' · 2026',week:wsUp(WKL(w)),date:day(go.date),opp:go.opp,why:'#'+(up+1)+' fantasy scorer in '+secNm+' ('+f1(mine)+' points)',stats:wrLines(gm.stat,wsEff(gm.stat,g)).slice(0,3).map(q=>({label:q.label,val:q.val}))})})}
  const K={state:0,section:1,potw:2};extra.sort((a,b)=>K[a.kind]-K[b.kind]||(a.r||0)-(b.r||0));
  return season.concat(extra.slice(0,8))}
const wrTot=p=>{const t={};if(p)p.games.map(wrWk).forEach(g=>{if(g)for(const k in g.stat)t[k]=(t[k]||0)+(+g.stat[k]||0)});return t};
function wrPosTxt(W){const o=W.off&&W.off.pos,d=W.def&&wrGroup(W.def);return [o,d].filter(Boolean).join('/')}
/* what the page can show at once, before the per-game file is in */
function wrData(pr){
  try{const W=wrSides(pr);if(!W)return null;const m=W.off||W.def,g=wrGroup(m),both=[W.off,W.def].filter(Boolean),tot={off:wrTot(W.off),def:wrTot(W.def)},wk=[];both.forEach(p=>p.games.map(wrWk).forEach((x,i)=>{if(x&&!wk.includes(i))wk.push(i)}));
    const cards=wrCards(W,{tot,n:wk.length,tags:{},line:W.off&&W.def?{off:'OFFENSE',def:'DEFENSE'}:{}});if(!cards.length)return null;
    const all=[...(W.off?wrLines(tot.off,wrGroup(W.off)):[]),...(W.def?wrLines(tot.def,wrGroup(W.def)):[])],a=all[0];
    return {name:W.name,school:W.school,num:m.jn||(W.def&&W.def.jn)||'',pos:wrPosTxt(W),posGroup:g,photo:photoOk(pr.photo)?pr.photo:'',logo:wrLogoUrl(W.sc,W.school),grade:m.gr>=1&&m.gr<=4?GRL[m.gr].toUpperCase():'',classOf:gYr(m.gr)||'',cards,
      story:{season:{head:wk.length+(wk.length===1?' GAME':' GAMES'),v:+String(a.val).replace(/,/g,''),l:WS_S[a.k]?WS_S[a.k][0]:a.label,rest:all.slice(1,4).map(q=>({v:+q.val.replace(/,/g,''),l:q.label})),txt:''}}}
  }catch(e){return null}
}
/* the whole story. Loads the section's per-game file, his team's scores and the state's stat-twin lists; whatever cannot be loaded leaves its slides out */
let _wrFull=null;
async function wrFull(pr){
  const W0=wrSides(pr),B=W0&&wrData(pr);if(!B)return null;const W=Object.assign({},W0);const ph=photoOk(pr.photo)?pr.photo:'',fk=[W.sc,W.id,ph.length].join('|');if(_wrFull&&_wrFull.k===fk&&_wrFull.src===W.src)return _wrFull.v;
  const J=async(u,f)=>{for(let i=0;;i++){try{const r=await (f||fetch)(u);if(!r.ok)throw r.status;return await r.json()}catch(e){if(i||e===404)return null;await new Promise(r=>setTimeout(r,700))}}};
  const ab=secSt(W.sc),pD=J('data/players/'+W.sc+'.fb.json'),pS=J('data/wrapped/'+ab+'.json'),pL=wrLogo(W.sc,W.school),D=await pD,m=W.off||W.def;if(!(D&&D.players))throw 'load';   /* no per-game file, no story: the page says so and offers to try again, instead of passing three slides off as the whole thing */
  const roster=D&&D.players?Object.entries(D.players).map(([id,p])=>Object.assign(p,{id})):[],kOf=r=>nmKey(r.n,r.s);
  let me=null;if(W.ids)me=D&&D.players&&D.players[W.id.slice(1)]||null;
  if(!me){const k=nmKey(W.name,W.school),c=roster.filter(r=>r.n===W.name||nmNorm(r.n)===nmNorm(W.name)).filter(r=>kOf(r)===k||nmNorm(SCH_CAN[r.s]||r.s)===nmNorm(SCH_CAN[W.school]||W.school));
    me=c.length>1?c.filter(r=>m.jn&&String(r.j)===String(m.jn))[0]||c.sort((a,b)=>Object.keys(b.gl).length-Object.keys(a.gl).length)[0]:c[0]||null}
  /* stats.js can spell him differently than the per-game file: same school, then the app's own name matching or his jersey number, and only when the numbers are really his */
  if(!me){const cs=s=>nmNorm(SCH_CAN[s]||s),T=roster.filter(r=>cs(r.s)===cs(W.school)&&!/^Player #/.test(r.n)),n=mpMatch({name:pr.name,pos:pr.pos},T.map(r=>({name:r.n})))||mpMatch({name:W.name,pos:pr.pos},T.map(r=>({name:r.n}))),
      c=n?T.filter(r=>r.n===n):T.filter(r=>m.jn&&String(r.j)===String(m.jn)&&nmNorm(wsLast(r.n))===nmNorm(wsLast(W.name))),t0=Object.assign({},wrTot(W.def),wrTot(W.off)),big=Object.keys(t0).filter(q=>PTS[q]&&t0[q]>0).sort((a,b)=>t0[b]*Math.abs(PTS[b])-t0[a]*Math.abs(PTS[a]))[0];
    me=c.find(r=>{const v=wsSum(r)[big]||0;return big&&v>=t0[big]*.9})||null}
  const P=Object.assign({},B,{logo:await pL||B.logo});
  if(me){wsSum(me);const ix={},id=p=>!W.ids?nmKey(p.name,p.school):wrBase(p).slice(1);
    W.src.forEach(p=>{if(!p.mp||p.sample)return;const x=ix[id(p)]=ix[id(p)]||{n:p.name};if(p.pos==='K')x.k=1;else if(p.pos==='DEF')x.d=wrGroup(p);else x.o=p.pos});
    const posOf=r=>{const t=wsSum(r),x0=ix[!W.ids?kOf(r):r.id]||{},x=x0.k?wrKick(null,t):x0,ho=['passYd','rushYd','recYd','rec','rushTD','recTD','passTD'].some(q=>t[q]),hd=DEFK.some(q=>t[q]);
      return {o:x.o||(ho?((t.passYd||0)>(t.rushYd||0)+(t.recYd||0)?'QB':(t.rushYd||0)>=(t.recYd||0)?'RB':'WR'):''),d:x.d||(hd?'LB':'')}};
    if(W.ids)roster.forEach(r=>{const x=ix[r.id];if(x)r.n=x.n});   /* the per-game file often has only a first initial */
    const q=posOf(me),g=q.o||q.d,mb=m.base||m,any=ks=>ks.some(z=>wsSum(me)[z]>0);
    if(mb.pos==='K'){W.off=q.o==='K'?mb:q.o?wrPart(mb,q.o,q.o,OFFK):null;W.def=q.o!=='K'&&q.d?wrPart(mb,'DEF',q.d,DEFK):null}   /* the per-game file has the fuller season, so it decides which cards he gets */
    else{if(!W.off&&q.o&&any(OFFK.filter(z=>z!=='int'&&z!=='fumLost')))W.off=wrPart(mb,q.o,q.o,OFFK);if(!W.def&&q.d&&any(DEFK))W.def=wrPart(mb,'DEF',q.d,DEFK)}
    P.pos=wrPosTxt(W)||P.pos;P.posGroup=wrGroup(W.off||W.def||m);const st=await pS,nb=((st&&st.nb)||[]).slice(0,3);
    const [team,tin,...tout]=await Promise.all([J('api/v1/sections/'+W.sc+'/fb/teams/'+String(me.i).replace(':','-')+'.json',sxfetch),J('data/wrapped/'+ab+'-'+g+'.json'),...nb.map(n=>J('data/wrapped/'+n+'-'+g+'.json'))]);
    const nm=(SECTIONS[W.sc]||{}).name||'',sn=areaStNm(ab);
    if(me._g.length){const R=wrStory({me,roster,posOf,team,city:team&&team.team&&team.team.city,sec:{name:nm,label:ab==='CA'?nm+' section':nm===sn?nm:nm+', '+ab},st:st||null,tin,tout:tout.map((d,i)=>({name:areaStNm(nb[i]),d}))}),S=R.slides;
      const side=s=>{const o={};for(const k in R.t)if((s==='def')===DEFK.includes(k))o[k]=R.t[k];return o},on=(k,s)=>(s==='def')===DEFK.includes(k),two=!!(W.off&&W.def),ty=S.type?S.type.n.join(' '):'';
      const tags=s=>{const a=[S.rank&&S.rank.r<=10&&on(S.rank.k,s)?'#'+S.rank.r+' SECTION '+WS_S[S.rank.k][1]:'',s==='def'&&two?'2-WAY':'',S.type&&S.type.lead.some(l=>on(l.k,s))?'TEAM LEADER':'',ty].filter(Boolean),o=[];let n=0;for(const x of a)if((n+=x.length+3)<=42)o.push(x);return o.slice(0,3)};
      P.cards=wrCards(W,{tot:{off:side('off'),def:side('def')},from:me._g[0].d,to:me._g[me._g.length-1].d,n:me._g.length,lead:S.rank&&S.rank.k,tags:{off:tags('off'),def:tags('def')},line:{off:ty?'THE '+ty:two?'OFFENSE':'',def:two?'DEFENSE':ty?'THE '+ty:''}});
      P.story=S;P.skip=R.skip;P.num=P.num||me.j||'';P.grade=P.grade||wsGr(me.c).replace('.','');const gi={FR:1,SO:2,JR:3,SR:4}[P.grade];P.classOf=P.classOf||(gi?gYr(gi):'')}}
  /* no photo yet: his school's jersey with his number instead of a blank silhouette */
  if(!P.photo){try{P.jersey=await ppJerData(W.school,P.num,1)||''}catch(_){}}
  P.full=1;if(me)_wrFull={k:fk,src:W.src,v:P};return P}
