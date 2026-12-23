/* Season Wrapped story: turns one player's real games into the 14 slides of the design. wrStory() is a pure function (no app state), so it can be run over every player in the country (tools/wrapped/check_story.js).
   In: o = {me, roster (every player of the section file, id added), posOf(rec) -> {o,d} position groups, team (api .../teams/<id>.json), sec {name,label}, st (data/wrapped/<ST>.json), tin, tout:[{name,d}] (data/wrapped/<ST>-<GROUP>.json)}
   Out: {slides:{...}, skip:[[slide, why], ...]}. A slide with no real data behind it is left out, never filled with a guess. */
const WS_FROM='2026-07';   /* lines dated before this belong to last season */
const WS_S={   /* stat: long title, short label, one, many, "N players ...", quiz question */
  passYd:['PASSING YARDS','PASS YDS','passing yard','passing yards','threw for yards'],passTD:['TD PASSES','PASS TD','TD pass','TD passes','threw a touchdown','How many touchdown passes did you throw?'],
  rushYd:['RUSHING YARDS','RUSH YDS','rushing yard','rushing yards','ran for yards'],rushTD:['RUSHING TDS','RUSH TD','rushing TD','rushing TDs','ran one in','How many rushing touchdowns did you have?'],
  rec:['CATCHES','CATCHES','catch','catches','caught a pass','How many catches did you have?'],recYd:['RECEIVING YARDS','REC YDS','receiving yard','receiving yards','had receiving yards'],recTD:['TD CATCHES','REC TD','TD catch','TD catches','caught a touchdown','How many touchdown catches did you have?'],
  tkl:['TACKLES','TACKLES','tackle','tackles','made a tackle','How many tackles did you have?'],tfl:['TACKLES FOR LOSS','TFL','tackle for loss','tackles for loss','made a tackle for loss','How many tackles for loss did you have?'],
  sack:['SACKS','SACKS','sack','sacks','got a sack','How many sacks did you have?'],dInt:['INTERCEPTIONS','INT','interception','interceptions','picked one off','How many interceptions did you have?'],
  pbu:['PASS BREAKUPS','PBU','pass breakup','pass breakups','broke up a pass','How many passes did you break up?'],ff:['FORCED FUMBLES','FF','forced fumble','forced fumbles','forced a fumble','How many fumbles did you force?'],
  fr:['FUMBLE RECOVERIES','FR','fumble recovery','fumble recoveries','recovered a fumble','How many fumbles did you recover?'],dTD:['DEFENSIVE TDS','DEF TD','defensive TD','defensive TDs','scored on defense','How many times did you score on defense?'],
  fgm:['FIELD GOALS','FG','field goal','field goals','made a field goal','How many field goals did you make?'],xpm:['EXTRA POINTS','XP','extra point','extra points','made an extra point','How many extra points did you make?'],retTD:['RETURN TDS','RET TD','return TD','return TDs','took a kick back']};
const WS_OFF={QB:['passYd','passTD','rushYd','rushTD'],RB:['rushYd','rushTD','rec','recYd','recTD'],WR:['recYd','rec','recTD','rushYd','rushTD'],TE:['recYd','rec','recTD','rushYd','rushTD'],K:['fgm','xpm']},WS_DEF=['tkl','dInt','sack','tfl','pbu','ff','fr','dTD'];
const WS_MO=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const wsN=v=>Math.round((+v||0)*10)/10,wsF=v=>wsN(v).toLocaleString('en-US'),wsUp=s=>String(s==null?'':s).toUpperCase();
const wsDay=(d,t)=>{const m=WS_MO[+d.slice(5,7)-1]||'';return (t?m[0]+m.slice(1).toLowerCase():m)+' '+(+d.slice(8,10))};
const wsOf=(k,v)=>`${wsF(v)} ${WS_S[k][wsN(v)===1?2:3]}`;   /* "7 interceptions" */
const wsHash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const wsSum=r=>{if(r._t)return r._t;const t={},L=[];for(const id in r.gl){const [d,o,s]=r.gl[id];if(d<WS_FROM)continue;L.push({id,d,o,s});for(const k in s)t[k]=(t[k]||0)+(+s[k]||0)}L.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);for(const k in t)t[k]=wsN(t[k]);r._t=t;r._g=L;return t};
const wsLast=n=>{const w=String(n||'').trim().split(/\s+/).filter(x=>!/^(jr|sr|ii|iii|iv|v)\.?$/i.test(x));return w[w.length-1]||''},wsFirst=n=>String(n||'').trim().split(/\s+/)[0]||'';
/* two or three letters for a bar label: Valley Center -> VC, Coronado -> COR */
const wsAbb=o=>{const w=String(o||'').replace(/[.'()]/g,'').split(/[\s\/-]+/).filter(x=>/[a-z0-9]/i.test(x)&&!/^(high|school|of|the|and)$/i.test(x));return wsUp(w.length>1?w.map(x=>x[0]).join('').slice(0,3):(w[0]||'').slice(0,3))};
const wsGr=c=>({'Fr.':'FR.','So.':'SO.','Jr.':'JR.','Sr.':'SR.',1:'FR.',2:'SO.',3:'JR.',4:'SR.'}[c]||'');
const wsPts=s=>['passYd',.04,'passTD',4,'int',-2,'rushYd',.1,'rushTD',6,'rec',1,'recYd',.1,'recTD',6,'fumLost',-2,'tkl',1.25,'sack',3,'dInt',5.5,'ff',4,'fr',3,'dTD',6,'retTD',6,'xpm',1,'xpMiss',-1,'fgm',3,'fgMiss',-1,'tfl',2,'pbu',2].reduce((a,x,i,A)=>i%2?a:a+(+s[x]||0)*A[i+1],0);   /* the app's fantasy points (PTS, js/01) */
const wsRow=(k,a,b)=>({l:WS_S[k][1],a:wsF(a),b:wsF(b),x:wsN(a),y:wsN(b)});

/* which numbers lead: a listed receiver who mostly ran the ball (or a back who mostly caught it) leads with what he did */
const wsEff=(t,g)=>{const r=+t.rushYd||0,c=+t.recYd||0;return (g==='WR'||g==='TE')&&r>=20&&r>2*c?'RB':g==='RB'&&c>=20&&c>2*r?'WR':g};
/* result of the player's team in one game: {r:'W'|'L'|'T', f, a} or null when the score is not in */
function wsRes(team,id,tid){const g=team&&(team.games||[]).find(x=>x.id===id);if(!g||g.hs==null||g.as==null)return null;const home=g.home_id===tid;if(!home&&g.away_id!==tid)return null;
  const f=home?g.hs:g.as,a=home?g.as:g.hs;return {r:f>a?'W':f<a?'L':'T',f,a}}

/* the player type on slide 5, only from what the numbers say */
function wsType(t,g,o,d,two){const v=k=>t[k]||0,pg=k=>wsN(v(k)/g),all=wsPts(t);
  const top=[...(WS_OFF[o]||[]),...(d?WS_DEF:[])].filter(k=>v(k)>0).slice(0,2).map(k=>wsOf(k,v(k))).join(' and ');
  if(g<2||all<12)return [['SPARK','PLUG'],top?`${g===1?'One game':g+' games'}: ${top}. You made it count.`:''];
  if(two&&v('dInt')>=3)return [['BALL','HAWK'],o==='QB'?'Throws it on offense. Takes it away on defense. Kinda unfair, honestly.':o==='RB'?'Runs it on offense. Takes it away on defense. Kinda unfair, honestly.':'Catches it on offense. Takes it away on defense. Kinda unfair, honestly.'];
  if(two)return [['TWO-WAY','THREAT'],'Offense. Defense. Same jersey, twice the work.'];
  if(o==='QB'){if(pg('rushYd')>=40&&v('passYd')>=200)return [['DUAL','THREAT'],`${wsF(v('passYd'))} yards through the air, ${wsF(v('rushYd'))} on the ground. Pick your poison.`];
    if(v('passTD')>=8&&v('passTD')>=3*Math.max(1,v('int')))return [['FIELD','GENERAL'],`${wsOf('passTD',v('passTD'))}, ${v('int')?wsF(v('int'))+(v('int')===1?' pick':' picks'):'zero picks'}. That's control.`];
    if(pg('passYd')>=180)return [['GUN','SLINGER'],`${wsF(pg('passYd'))} passing yards a game. The ball was always coming.`];
    if(v('passYd'))return [['SIGNAL','CALLER'],`${wsOf('passYd',v('passYd'))} in ${g} games. Your huddle, your call.`]}
  if(o==='RB'){if(v('rushTD')>=6&&v('rushTD')/g>=1)return [['TOUCHDOWN','MACHINE'],`${wsOf('rushTD',v('rushTD'))} in ${g} games. The end zone knows you by name.`];
    if(pg('rushYd')>=90)return [['WORK','HORSE'],`${wsF(pg('rushYd'))} rushing yards a game. The offense ran through you.`];
    if(v('recYd')>=100&&v('recYd')>=.3*v('rushYd'))return [['SWISS ARMY','KNIFE'],`${wsF(v('rushYd'))} yards running, ${wsF(v('recYd'))} catching. Any way you want it.`];
    if(v('rushYd')>0)return [['CHAIN','MOVER'],`${wsOf('rushYd',v('rushYd'))}. Every one of them earned.`]}
  if(o==='WR'||o==='TE'){if(v('rec')>=8&&v('recYd')/v('rec')>=18)return [['DEEP','THREAT'],`${wsF(v('recYd')/v('rec'))} yards a catch. Blink and you're gone.`];
    if(v('recTD')>=6)return [['TOUCHDOWN','MAGNET'],`${wsOf('recTD',v('recTD'))} on ${wsOf('rec',v('rec'))}. They knew. Didn't matter.`];
    if(pg('rec')>=4)return [['GO-TO','TARGET'],`${wsF(pg('rec'))} catches a game. When in doubt, throw it to you.`];
    if(v('rec')>0)return [['PASS','CATCHER'],`${wsOf('rec',v('rec'))} for ${wsF(v('recYd'))} yards. Somebody had to go get it.`]}
  if(o==='K')return v('fgm')>=5?[['GOLDEN','LEG'],`${wsOf('fgm',v('fgm'))} and ${wsOf('xpm',v('xpm'))}. Free points add up.`]:[['POINT','MAKER'],top?`${top}. Free points add up.`:''];
  if(d==='DB'){if(v('dInt')>=3)return [['BALL','HAWK'],`${wsOf('dInt',v('dInt'))}. Throwing your way was a mistake.`];if(v('pbu')>=6)return [['NO-FLY','ZONE'],`${wsOf('pbu',v('pbu'))}. Incomplete. Again.`]}
  if(d){if(v('sack')>=5)return d==='DL'?[['SACK','ARTIST'],`${wsOf('sack',v('sack'))}. QBs heard you coming.`]:[['QB','HUNTER'],`${wsOf('sack',v('sack'))}. QBs heard you coming.`];
    if(v('tfl')>=8)return [['BACKFIELD','WRECKER'],`${wsOf('tfl',v('tfl'))}. You kept beating the ball there.`];
    if(pg('tkl')>=7)return [['TACKLE','MACHINE'],`${wsF(pg('tkl'))} tackles a game. Nobody got by for free.`];
    return d==='DB'?[['LAST','LINE'],`${top}. Nobody behind you, no problem.`]:d==='DL'?[['TRENCH','WARRIOR'],`${top}. All of it in traffic.`]:[['FIRST','RESPONDER'],`${top}. First one to the scene.`]}
  return [['PLAY','MAKER'],top?`${top}. You found a way.`:'']}

function wrStory(o){
  const me=o.me,t=wsSum(me),G=me._g,g=G.length,S={},skip=[],no=(k,w)=>skip.push([k,w]);if(!g)return {slides:S,skip:[['all','no games this season']]};
  const P=o.posOf(me)||{},off=wsEff(t,P.o||''),def=P.d||'',v=k=>t[k]||0;
  const offK=(WS_OFF[off]||[]),hasO=offK.some(k=>v(k)>0),hasD=!!def&&WS_DEF.some(k=>v(k)>0),two=!!off&&off!=='K'&&hasO&&hasD;
  const mineK=[...(hasO?offK:[]),...(hasD?WS_DEF:[])].filter(k=>v(k)>0),sch=me.s,schU=wsUp(sch);
  const poss=sch+(/s$/i.test(sch)&&!/'s$/i.test(sch)?"'":/'s$/i.test(sch)?'':"'s");   /* Bishop's stays Bishop's, Helix -> Helix's */
  const T=o.roster.filter(r=>r.i===me.i);T.forEach(wsSum);
  const res={};G.forEach(x=>res[x.id]=wsRes(o.team,x.id,me.i));
  /* ---- section rank (slide 3), and the quiz about the same stat when it is a count (slide 2) ---- */
  const cnt={};for(const k of mineK)if(WS_S[k]&&k!=='retTD')cnt[k]={n:0,up:0};
  for(const r of o.roster){const q=wsSum(r);for(const k in cnt){const x=q[k]||0;if(x>0){cnt[k].n++;if(x>t[k])cnt[k].up++}}}
  let best=null;for(const k in cnt){const c=cnt[k];if(c.n<10)continue;const pc=c.up/c.n,sc=(c.up?pc:0)-(WS_S[k][5]?.0005:0)-(k==='tkl'||k==='rec'?0:.0002);if(!best||sc<best.sc)best={k,r:c.up+1,n:c.n,sc,pc:(c.up+1)/c.n}}
  if(best&&best.pc<=.5){const k=best.k,W=WS_S[k],r=best.r,sn=o.sec.name,jk=r>10?'':k==='dInt'||k==='pbu'?` ${sn} QBs: maybe stop throwing your way.`:k==='sack'||k==='tfl'?` ${sn} QBs still check where you are.`:k==='tkl'?` Ball carriers in ${sn} know the feeling.`:/^pass|^rec/.test(k)?` ${sn} corners want a word.`:/^rush/.test(k)?` ${sn} defenses are still chasing.`:'';
    let pill='';const H=o.st&&!o.st.one&&o.st.rk[k];if(H){let up=0,n=0;for(const [x,c] of H){n+=c;if(x>v(k))up+=c}const sr=up+1;if(sr<=100)pill=`#${sr} IN ALL OF ${wsUp(o.st.name)}`;else if(sr/n<=.3)pill=`TOP ${Math.max(1,Math.ceil(sr/n*100))}% IN ALL OF ${wsUp(o.st.name)}`}
    S.rank={k,head:`${W[0]} · ${wsUp(o.sec.label)}`,big:'#'+wsF(r),line:r===1?'NOBODY HAD MORE.':r<=50?`ONLY ${r-1} HAD MORE.`:`TOP ${Math.ceil(best.pc*100)}% OF EVERYONE.`,txt:`${wsF(best.n)} players ${W[4]} this year. You had ${wsF(v(k))}.${jk}`,pill,r,n:best.n}}
  else no('Section rank',best?'not in the top half of the section in any stat':'too few players in the section to rank');
  {const C=mineK.filter(k=>WS_S[k][5]&&v(k)>=1&&v(k)%1===0),rk=k=>cnt[k]&&cnt[k].n?cnt[k].up/cnt[k].n:1,k=S.rank&&C.includes(S.rank.k)?S.rank.k:C.sort((a,b)=>rk(a)-rk(b))[0];
    if(k){const a=v(k),d=Math.max(1,Math.round(a*.18)),h=wsHash(me.n+me.s)%3;let w=[[a-2*d,a-d,a],[a-d,a,a+d],[a,a+d,a+2*d]][h];if(w[0]<0||(w[0]===0&&h===0))w=[a,a+d,a+2*d];const m=WS_S[k];
      S.quiz={k,w:m[1],q:m[5],o:w,a,ok:S.rank&&S.rank.k===k&&S.rank.r===1?`Correct. Obviously. Nobody in ${o.sec.name} had more.`:`Correct. ${wsOf(k,a)}. Obviously.`,no:`It was ${wsF(a)}. How do you forget your own ${m[3]}?`}}
    else no('Pop quiz','no countable stat to ask about')}
  /* ---- season numbers (slide 4) ---- */
  {const L=mineK.filter(k=>!/^(ff|fr|dTD|pbu)$/.test(k)||!hasO),a=off==='K'&&!two&&v('xpm')>3*v('fgm')?'xpm':L[0]||mineK[0];if(a){let r=L.filter(k=>k!==a);if(two)r=r.filter(k=>offK.includes(k)).slice(0,2).concat(r.filter(k=>!offK.includes(k)).slice(0,1));
    S.season={head:`${g} ${g===1?'GAME':'GAMES'}`,k:a,v:v(a),l:v(a)===1?wsUp(WS_S[a][2]):WS_S[a][0],rest:r.slice(0,3).map(k=>({v:v(k),l:WS_S[k][1]})),txt:two?'Offense. Defense. Did you ever actually sit down?':g===1?'One game. It still counts.':off==='QB'?'Every snap started in your hands.':off==='K'?'All leg.':hasO?'Every yard had somebody trying to stop it.':'Ask the other offense about it.'}}
    else no('Season numbers','no stats')}
  /* ---- player type + team leader (slide 5) ---- */
  {const [nm,tx]=wsType(t,g,hasO?off:'',hasD?def:'',two),lead=T.length>=5?mineK.filter(k=>k!=='retTD'&&v(k)>=2&&!T.some(r=>r!==me&&(r._t[k]||0)>=v(k))).slice(0,4):[];
    if(tx)S.type={n:nm,txt:tx,lh:lead.length?`${schU} TEAM LEADER IN`:'',lead:lead.map(k=>({k,l:k==='recYd'?'REC YARDS':k==='passYd'?'PASS YARDS':k==='rushYd'?'RUSH YARDS':k==='recTD'?'REC TD':k==='dInt'?'INTERCEPTIONS':WS_S[k][0]}))};else no('Player type','no stats to base it on')}
  /* ---- every TD, every pick... (slide 6) ---- */
  {const td=s=>(off==='QB'?+s.passTD||0:0)+(+s.rushTD||0)+(+s.recTD||0)+(+s.retTD||0)+(+s.dTD||0),C=[['TD','EVERY TD.','g',td],['INT','EVERY PICK.','b',s=>+s.dInt||0],['SACK','EVERY SACK.','b',s=>+s.sack||0],['FG','EVERY FIELD GOAL.','g',s=>+s.fgm||0],['FUM','EVERY FUMBLE RECOVERED.','b',s=>+s.fr||0]].map(c=>[...c,G.reduce((a,x)=>a+c[3](x.s),0)]).filter(c=>c[4]>0),U=C.slice(0,2);
    if(U.length===1&&U[0][0]==='FG'&&U[0][4]<2)no('Biggest moments','only one field goal');else if(U.length)S.moments={h:U.map(c=>c[1]),rows:G.map(x=>({d:wsDay(x.d),o:wsUp(x.o)||'OPPONENT',r:(res[x.id]||{}).r||'',c:U.flatMap(c=>{const n=wsN(c[3](x.s));return !n?[]:n%1||n>2?[{t:`${c[0]} ×${n}`,k:c[2],w:1}]:Array(n).fill({t:c[0],k:c[2],w:c[0].length>3?1:0})})}))};
    else no('Biggest moments','no touchdown, pick, sack, field goal or recovery')}
  /* ---- best game (slide 7) ---- */
  {let b=G[0];for(const x of G)if(wsPts(x.s)>wsPts(b.s))b=x;const K=[...offK,...WS_DEF].filter(k=>(b.s[k]||0)>0&&(mineK.includes(k))),r=res[b.id];
    if(K.length&&wsPts(b.s)>0){const m=r?Math.abs(r.f-r.a):0,say=[K[0],K.slice(1).find(k=>/TD$/.test(k))||K[1]].filter(Boolean).map(k=>wsOf(k,b.s[k])).join(' and '),st=(two?[...K.filter(k=>offK.includes(k)).slice(0,3),...K.filter(k=>!offK.includes(k))]:K).slice(0,4);
      S.best={head:`${wsDay(b.d)}${b.o?' · VS '+wsUp(b.o):''}`,big:r?`${r.r} ${r.f}–${r.a}`:wsF(b.s[K[0]]),txt:(r?(r.r==='T'?'Dead even.':`${r.r==='W'?'Won':'Lost'} by ${m===1?'ONE':m}.`):WS_S[K[0]][3][0].toUpperCase()+WS_S[K[0]][3].slice(1)+'.')+` You had ${say}. `+(r&&r.r==='W'?`So… you're welcome, ${sch}.`:'You still showed up.'),rest:st.map(k=>({v:wsF(b.s[k]),l:WS_S[k][1]}))}}
    else no('Best game','no scoring line in any game')}
  /* ---- game by game (slide 8) ---- */
  {const k=(hasO&&off!=='K'?offK:hasD?['tkl']:off==='K'?['xpm','fgm']:[]).find(k=>/Yd$|^tkl$|^xpm$|^fgm$/.test(k)&&v(k)>0),n=k?G.filter(x=>x.s[k]).length:0;
    if(k&&n>=2){const mx=Math.max(...G.map(x=>+x.s[k]||0)),hi=G.find(x=>(+x.s[k]||0)===mx),td=s=>(off==='QB'?+s.passTD||0:0)+(+s.rushTD||0)+(+s.recTD||0)+(+s.retTD||0)+(+s.dTD||0),D=[['PICK',s=>+s.dInt||0],['TD',td],['SACK',s=>+s.sack||0]].filter(c=>G.some(x=>c[1](x.s)>0)),dot=(two||!hasO?D:D.filter(c=>c[0]==='TD'))[0];
      S.bars={h:WS_S[k][0],b:G.map(x=>({v:wsN(x.s[k]),o:wsAbb(x.o),p:dot&&dot[1](x.s)>0?1:0,m:x===hi?1:0})),mx,dot:dot?`GAMES WITH A ${dot[0]}`:'',txt:hi.o?`${hi.o} is still thinking about ${wsDay(hi.d,1)}.`:''}}
    else no('Game by game',g<2?'only one game':'stats in fewer than two games')}
  /* ---- the connection (slide 9). The data never says who threw each TD, so only games where it is certain count: one passer on the team, and the catches add up to exactly his yards and TDs ---- */
  {const by={};T.forEach(r=>r._g.forEach(x=>{const q=by[x.id]||(by[x.id]={p:[],r:[],y:0,t:0});if(x.s.passYd||x.s.passTD||x.s.int)q.p.push([r,x.s]);if(x.s.rec||x.s.recYd||x.s.recTD){q.r.push([r,x.s]);q.y+=+x.s.recYd||0;q.t+=+x.s.recTD||0}}));
    const pair=new Map();for(const x of G){const q=by[x.id];if(!q||q.p.length!==1)continue;const [p,ps]=q.p[0];if(q.t!==(+ps.passTD||0)||Math.abs(q.y-(+ps.passYd||0))>1)continue;
      for(const [r,rs] of q.r){if(r===p||(off==='QB'?p!==me:r!==me))continue;const k=p===me?r:p,z=pair.get(k)||{k,t:0,y:0,c:0,n:0,pt:0};z.t+=+rs.recTD||0;z.y+=+rs.recYd||0;z.c+=+rs.rec||0;z.n++;z.pt+=+ps.passTD||0;pair.set(k,z)}}
    const z=[...pair.values()].filter(a=>a.t>=1||a.y>=100).sort((a,b)=>b.t-a.t||b.y-a.y)[0];
    if(z){const up=!!(by[G[0].id]&&(t.passTD||t.passYd)&&off==='QB'),ln=wsLast(z.k.n),gm=z.n===1?'one game':`${z.n} of your games`,tds=z.pt===1?'1 TD':`${wsF(z.pt)} TDs`;
      S.link={a:wsUp(up?me.n:z.k.n),b:wsUp(up?z.k.n:me.n),v:[{v:wsF(z.t),l:z.t===1?'TD CATCH':'TD CATCHES'},{v:wsF(z.y),l:'YARDS'}],txt:(up?`You threw every pass in ${gm} together: ${tds}. ${ln} caught ${z.t===z.pt&&z.t?'all of them':wsF(z.t)}.`:`${ln} threw every pass in ${gm}: ${tds}. You caught ${z.t===z.pt&&z.t?(z.t===1?'it':'all of them'):wsF(z.t)}.`)+' Group chat MVPs.'};if(!z.t)S.link.txt=(up?`You threw every pass in ${gm} together. ${ln} caught ${wsF(z.c)} for ${wsF(z.y)} yards.`:`${ln} threw every pass in ${gm}. You caught ${wsF(z.c)} for ${wsF(z.y)} yards.`)+' Group chat MVPs.';if(!z.t)S.link.v[0]={v:wsF(z.c),l:'CATCHES'}}
    else no('The connection',!hasO||off==='K'?'not a passer or receiver':'the data cannot prove who threw to whom')}
  /* ---- team record + share of the team's stat (slide 10) ---- */
  {const L=G.map(x=>(res[x.id]||{}).r||''),kn=L.filter(Boolean),c=r=>kn.filter(x=>x===r).length;let sh=null;const k=mineK.find(k=>/Yd$|^tkl$/.test(k));
    for(const q of [...new Set([k,...mineK.filter(k=>/Yd$|^tkl$|^sack$|^dInt$/.test(k))])]){if(!q)continue;const all=wsN(T.reduce((a,r)=>a+(r._t[q]||0),0)),pc=all?v(q)/all:0;if(all>=(/Yd$/.test(q)?100:/tkl/.test(q)?50:5)&&T.filter(r=>(r._t[q]||0)>0).length>=2&&pc>=.1&&pc<=1&&(!sh||(sh.q!==k&&pc>sh.pc)))sh={q,pc,all};if(sh&&sh.q===k)break}
    if(kn.length||sh)S.team={h:schU,rec:kn.length?`${c('W')}–${c('L')}${c('T')?'–'+c('T'):''}`:'',sub:kn.length===g?(g===1?'IN YOUR 1 GAME':`IN YOUR ${g} GAMES`):`IN ${kn.length} OF YOUR ${g} GAMES`,wl:kn.length?L.map(r=>r||'?'):[],pc:sh?Math.round(sh.pc*100)+'%':'',txt:sh?`of ${poss} ${WS_S[sh.q][3]} were yours. ${wsF(v(sh.q))} of ${wsF(sh.all)}. ${sh.pc>=.35?(/tkl|sack|dInt/.test(sh.q)?'The defense':'The offense')+' basically had your name on it.':sh.pc>=.2?'That is a lot of one team.':'Somebody had to do it.'}`:''};
    else no('Team record','no scores in for these games')}
  /* ---- teammate check and stat twins (slides 11 to 13) ---- */
  const oR=/^(WR|TE)$/.test(off)?['rec','recYd','recTD','rushYd','rushTD']:offK;
  const R=(two?[...oR.filter(k=>v(k)>0).slice(0,3),...['dInt','sack','pbu','tfl'].filter(k=>v(k)>0).sort((a,b)=>(cnt[a]?cnt[a].up/cnt[a].n:1)-(cnt[b]?cnt[b].up/cnt[b].n:1)).slice(0,1),'tkl']:[...(hasO?oR:[]),...(hasD?WS_DEF:[])].filter(k=>v(k)>0&&!/^(ff|fr|dTD)$/.test(k)).slice(0,5)).filter(k=>v(k)>0);
  const FL={passYd:60,rushYd:40,recYd:40,rec:5,tkl:8,passTD:3,rushTD:2,recTD:2,sack:2,tfl:3,dInt:2,pbu:3,fgm:3,xpm:8};   /* small totals: a gap of 1 is not a big difference */
  const dist=f=>R.reduce((a,k)=>{const x=v(k),y=+f(k)||0;return a+Math.abs(x-y)/Math.max(x,y,FL[k]||1)},0)/R.length,near=f=>R.every(k=>{const x=v(k),y=+f(k)||0,m=Math.max(x,y,FL[k]||1);return Math.abs(x-y)/m<=(x>=3*(FL[k]||1)?.33:.5)}),   /* a twin has to be close on every line, not just on average */
    ok=n=>/\s/.test(String(n).trim())&&!(typeof isFakeName==='function'&&isFakeName(n,''));
  {let b=null;const same=q=>two?q.o&&q.o===P.o||q.d===def:hasO?q.o===P.o:q.d===def;for(const r of T){if(r===me||!ok(r.n)||R.filter(k=>(r._t[k]||0)>0).length<Math.min(2,R.length)||!r._g.length)continue;const q=o.posOf(r)||{};if(!same(q))continue;const x=dist(k=>r._t[k])-(two&&q.o===P.o?.15:0);if(x<=.65&&(!b||x<b.x))b={x,r,q}}   /* a starter against a backup is no contest, so it is left out */
    if(b&&R.length>=2)S.mate={h:'TEAMMATE CHECK',a:wsUp(wsFirst(me.n)),b:wsUp(b.r.n),sub:[b.r.j?'#'+b.r.j:'',[b.q.o,b.q.d].filter(Boolean).join(' / '),wsGr(b.r.c)].filter(Boolean).join(' · '),txt:'Friendly competition. Emphasis on competition.',rows:R.map(k=>wsRow(k,v(k),b.r._t[k]))};else no('Teammate check',R.length<2?'only one stat to compare':'no teammate at the same position with close numbers')}
  const twin=(d,max)=>{if(!d||R.length<2||g<3)return null;const ix=Object.fromEntries(d.k.map((k,i)=>[k,i]));let b=null;for(const r of d.p){const L=r[5],f=k=>{for(let i=0;i<L.length;i+=2)if(L[i]===ix[k])return L[i+1];return 0};const s=d.s[r[1]];if((s[0]===me.s&&(!o.city||!s[1]||s[1]===o.city))||r[0]===me.n||!ok(r[0])||/^\w\.?\s/.test(r[0]))continue;const x=dist(f);if(x<=max&&near(f)&&(!b||x<b.x))b={x,r,f,s}}return b};
  const show=(b,h,txt)=>({h,a:wsUp(wsFirst(me.n)),b:wsUp(b.r[0]),sub:[b.r[2]?'#'+b.r[2]:'',wsUp(b.s[0]),wsGr(b.r[3])].filter(Boolean).join(' · '),txt,rows:R.map(k=>wsRow(k,v(k),b.f(k))),x:b.x});
  {const b=twin(o.tin,.25);if(b)S.twinIn=show(b,`YOUR STAT TWIN · ${wsUp(o.st&&o.st.name)}`,b.s[1]?`Somewhere in ${b.s[1]}, there's another you.`:`Over at ${b.s[0]}, there's another you.`);else no('In-state stat twin',g<3||R.length<2?'season too short to match':'nobody in the state is close enough')}
  {let b=null,w=null;for(const x of o.tout||[]){const q=twin(x.d,.25);if(q&&(!b||q.x<b.x-.03)){b=q;w=x}}if(b)S.twinOut=show(b,`YOUR STAT TWIN · ${wsUp(w.name)}`,'Same energy. Different state.');else no('Out-of-state stat twin',g<3||R.length<2?'season too short to match':'nobody nearby is close enough')}
  return {slides:S,skip,two,t,g}}
if(typeof module!=='undefined')module.exports={wrStory,wsSum,wsEff};
