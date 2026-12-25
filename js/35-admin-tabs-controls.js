document.addEventListener('click',e=>{const mm=e.target.closest&&e.target.closest('[data-admmenu]');if(mm&&ME.admin){if(mm.dataset.admmenu==='0'&&e.target.closest('.adm-sh')&&!e.target.closest('.adm-ibtn'))return;UI.admMenu=mm.dataset.admmenu==='1';render();return}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-admp]');if(!b||!ME.admin)return;UI.admMenu=false;const p=b.dataset.admp;if(p==='tools'){UI.adtab='accounts';render();window.scrollTo(0,0);return}UI.admp=p;DASH.show=20;render();const m=document.querySelector('.adm-main');if(m)m.scrollTop=0});
const TAB_NAMES={me:'Me',games:'Games','stats:players':'Stats · Players','stats:stats':'Stats · Stats',leagues:'Leagues',mock:'Mock Draft',team:'Team pages',player:'Player cards',scoring:'Scoring',account:'Account',privacy:'Privacy',simulate:'10-0',
  'mg:picks':'Pick ’em','mg:props':'Player props','mg:draw':'5 Card Draw','mg:sim':'10-0','mg:rc':'Ring Chaser','mg:fg':'FGH menu','mg:fgplay':'FGH (playing)'};
const TAB_MORE={portal:'Home',shop:'Shop',locker:'Locker',cup:'Leagues · Cup',pkl:'Leagues · Pick ’em league',groups:'Leagues',league:'Stats',minigames:'Minigames',rules:'Rules',other:'Other','mg:ats':'Spreads','mg:hb':'1-on-1','mg:gd':'1-on-1','mg:tp':'Transfer Portal','mg:arc':'Arcade','mg:adv':'Props Advisor'};
/* v556 (owner): in a person's account card, where their time went (all-time, from usage.tv = seconds per day per screen) */
function admWhere(uid){const u=(DASH.use||{})[uid],m={};if(u&&u.tv)for(const d in u.tv)for(const [k,v] of Object.entries(u.tv[d]||{}))m[k]=(m[k]||0)+(+v||0);
  const L=Object.entries(m).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),tot=L.reduce((a,x)=>a+x[1],0),mx=L.length?L[0][1]:1;
  const nm=k=>{const t=k.includes('|')?k.split('|')[1]:k;return TAB_NAMES[t]||!TAB_MORE[t]?tabName(k):tabName(k).replace(t,TAB_MORE[t])};
  return `<div class="adm-where"><h4>Where they spend their time</h4>${L.length?`<div class="adm-hb adm-sch">${L.slice(0,12).map(([k,v])=>`<div><span>${esc(nm(k))}</span><span class="adm-hbt"><i style="width:${v/mx*100}%;background:#25C26E"></i></span><b style="white-space:nowrap">${fmtExact(v)} · ${Math.round(v/tot*100)}%</b></div>`).join('')}</div>${L.length>12?`<small class="adm-mut">and ${L.length-12} more screens</small>`:''}`:'<p class="adm-mut">Nothing recorded yet. This fills in once they use the updated app (tracking was fixed on Nov 16).</p>'}</div>`}
const tabName=key=>{const [app,t]=key.includes('|')?key.split('|'):['fb',key];let n=TAB_NAMES[t]||t;return app==='bb'?n.replace('FGH','Hoops')+' · basketball':n.replace('FGH','Field Goal')};
/* ---------- extra tracking for the admin console: busy hours, sponsor starts, announcements seen, app errors ---------- */
function useAdStart(){if(!USE.doc)return;const k=useDay();USE.doc.as=USE.doc.as||{};USE.doc.as[k]=(+USE.doc.as[k]||0)+1;USE.dirty=true}
setInterval(()=>{if(!useOn()||!USE.doc)return;
  if(document.visibilityState==='visible'&&Date.now()-USE.lastAct<120000&&useTab()!=='admin'){const d=new Date(),h=d.getDay()+'-'+d.getHours();USE.doc.hr=USE.doc.hr||{};USE.doc.hr[h]=(+USE.doc.hr[h]||0)+2}
  const a=S.settings&&S.settings.ann;if(a&&a.id&&a.text){USE.doc.ann=USE.doc.ann||{};if(!USE.doc.ann[a.id]){USE.doc.ann[a.id]=1;USE.dirty=true}}},2000);
/* errors on someone's phone are kept in their private doc data/users/<uid>/errors (last 25), for the admins to read */
const ERRQ={n:0,busy:false,list:[]};
function logErr(msg,src,line){try{if(/SCDynimacBridge|webkit\.messageHandlers|Script error\.?$/i.test(String(msg)))return;   /* v547: noise from in-app browsers (code they inject, not ours) */
  if(!ME.uid||ME.mode!=='live'||ME.admin||ERRQ.n>=10)return;ERRQ.n++;
  ERRQ.list.push({t:NOW(),m:String(msg||'').slice(0,300),s:String(src||'').split('/').pop().slice(0,80),l:line||0,v:useTab(),d:matchMedia('(max-width:759px)').matches?'phone':'desktop',ua:navigator.userAgent.slice(0,120),b:typeof APP_BUILD!=='undefined'?APP_BUILD:''});
  if(ERRQ.busy)return;ERRQ.busy=true;setTimeout(async()=>{try{const ref=DB.doc('data/users/'+ME.uid+'/errors'),s=await ref.get(),old=(s.exists&&s.data().list)||[];await ref.set({list:old.concat(ERRQ.list).slice(-25)});ERRQ.list=[]}catch(_){}ERRQ.busy=false},4000)}catch(_){}}
addEventListener('error',e=>logErr(e.message,e.filename,e.lineno));
addEventListener('unhandledrejection',e=>{const r=e.reason;logErr('Promise: '+((r&&(r.message||r.toString()))||'rejected'),'',0)});

/* error log and league list for the admin pages (empty in the preview files) */
async function dashLoadExtra(){if(ME.mode==='demo'){DASH.ex={err:{},leagues:[]};return}
  const PRE=['data/users/','bb_data/users/'],G=await Promise.all(PRE.map(p=>admAll('errors',p).catch(()=>[])).concat(PRE.map(p=>admAll('removal',p).catch(()=>[]))));
  const err={};try{for(let i=0;i<2;i++){const pre=PRE[i],data=G[i];for(const r of data||[]){const uid=r.coll.slice(pre.length);err[uid]=(err[uid]||[]).concat(((r.data||{}).list)||[])}}}catch(_){}
  const rem=[];try{for(let i=0;i<2;i++){const pre=PRE[i],data=G[2+i];for(const r of data||[]){const uid=r.coll.slice(pre.length);for(const q of ((r.data||{}).list)||[])rem.push(Object.assign({},q,{uid,coll:r.coll}))}}}catch(_){}
  DASH.ex={err,leagues:null,rem}}
const remList=()=>((DASH.ex&&DASH.ex.rem)||[]).slice().sort((a,b)=>b.at-a.at);
async function remDone(coll,id){try{const ref=DB.doc(coll+'/removal'),sn=await ref.get(),list=((sn.exists&&sn.data().list)||[]).map(q=>q.id===id?Object.assign({},q,{st:'done'}):q);await ref.set({list});const q=((DASH.ex&&DASH.ex.rem)||[]).find(x=>x.id===id&&x.coll===coll);if(q)q.st='done';render()}catch(_){say('Could not update that request.')}}

function dashData2(D){
  const today=new Date(),dayMs=864e5,joinDay=r=>r.created_at?new Date(dKey(new Date(r.created_at))):null,actDays=r=>r.u?Object.keys(r.u.days||{}).concat(Object.keys(r.u.ses||{})):[];
  /* retention: of people who joined at least N days ago, how many came back on day N or later */
  const ret=N=>{const el=D.pool.filter(r=>{const j=joinDay(r);return j&&(today-j)/dayMs>=N});if(!el.length)return null;const back=el.filter(r=>{const j=joinDay(r);return actDays(r).some(d=>(new Date(d)-j)/dayMs>=N)}).length;return {p:back/el.length,n:el.length,b:back}};
  const wkStart=d=>{const x=new Date(d);x.setDate(x.getDate()-x.getDay());return dKey(x)};
  const weeks=[...Array(8)].map((_,i)=>wkStart(new Date(Date.now()-(7-i)*7*dayMs)));
  const wkNew=weeks.map(w=>0),wkRet=weeks.map(w=>0);
  D.pool.forEach(r=>{const j=r.created_at?wkStart(new Date(r.created_at)):null;const aw=new Set(actDays(r).map(d=>wkStart(new Date(d+'T12:00'))));weeks.forEach((w,i)=>{if(aw.has(w)||j===w){if(j===w)wkNew[i]++;else if(aw.has(w))wkRet[i]++}})});
  const cohorts=weeks.slice(2).map(w=>{const c=D.pool.filter(r=>r.created_at&&wkStart(new Date(r.created_at))===w);const cells=[1,2,3,4].map(k=>{const tw=dKey(new Date(new Date(w+'T12:00').getTime()+k*7*dayMs));if(new Date(tw)>today)return null;if(!c.length)return null;return c.filter(r=>actDays(r).some(d=>wkStart(new Date(d+'T12:00'))===tw)).length/c.length});return {w,n:c.length,cells}});
  /* funnel */
  const inLeague=u=>[...Object.values(S.groups||{}),...Object.values(S.fgroups||{})].some(g=>g&&g.members&&g.members[u]);
  const hasLineup=u=>{const l=(S.lineups[u]||{}).g;return !!(l&&Object.keys(l).length)};
  const played=u=>{const p=S.picks[u]||{};return !!(Object.keys(betsOf(u)).length||Object.keys(propsOf(u)).length||Object.keys(fcDoc(u)).length||p.sim||p.rc||p.fg)};
  const demo=ME.mode==='demo',P=D.pool,f=(fn,frac)=>demo?Math.round(P.length*frac):P.filter(r=>{try{return fn(r)}catch(_){return false}}).length;
  /* v1000: + Opened a pack, + Came back a week later (active 7+ days after joining). The sponsor video line is not a step: it stays last */
  const backWk=r=>{const j=joinDay(r);return !!j&&actDays(r).some(d=>(new Date(d)-j)/dayMs>=7)};
  const funnel=[['Created an account',P.length],['Made a profile',f(r=>!!(S.profiles[r.uid]||r.demo),.92)],['Opened a pack',f(r=>(+invOf(r.uid).n||0)>0,.8)],['Played a minigame',f(r=>played(r.uid),.71)],['Joined a league',f(r=>inLeague(r.uid),.48)],['Set a lineup',f(r=>hasLineup(r.uid),.37)],['Came back a week later',f(backWk,.3)],['Watched a sponsor video',f(r=>(+adOf(r.uid).t||0)>0||(r.u&&Object.keys(r.u.ads||{}).length),.58)]];
  /* v1000: invites shared (texted / copied / shared links), counted from this version on */
  const inRng=o=>D.days.reduce((a,d)=>a+(+(o||{})[d]||0),0);
  const invA={n:0,people:0,day:{}};P.forEach(r=>{const o=r.u&&r.u.inv;if(!o)return;const n=inRng(o);if(n){invA.n+=n;invA.people++}for(const d of D.days)if(o[d])invA.day[d]=(invA.day[d]||0)+(+o[d])});
  if(demo){invA.n=23;invA.people=9;D.days.slice(-14).forEach((d,i)=>{invA.day[d]=Math.round(rng(70+i)()*4)})}
  /* v1000: app load time, from each person's last 20 opens (ms until the page has loaded and the first data is in) */
  const ltL=[];P.forEach(r=>{for(const x of (r.u&&r.u.lt)||[])if(x&&x.ms>0&&x.ms<6e4&&dKey(new Date(x.t))>=D.days[0])ltL.push({...x,uid:r.uid})});
  if(demo){const g=rng(81);['iPhone app','iPhone','Android','Mac','iPhone app','iPhone'].forEach((dev,i)=>{for(let k=0;k<6;k++)ltL.push({t:Date.now()-k*36e5,ms:Math.round(900+g()*2600+(dev==='Android'?1500:0)),dev,uid:'d'+i})})}
  const q=(a,p)=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p*s.length))]};
  const ltBy={};ltL.forEach(x=>{(ltBy[x.dev]=ltBy[x.dev]||[]).push(x.ms)});
  const ltA={n:ltL.length,people:new Set(ltL.map(x=>x.uid)).size,med:q(ltL.map(x=>x.ms),.5),p90:q(ltL.map(x=>x.ms),.9),
    dev:Object.entries(ltBy).map(([d,a])=>({d,n:a.length,med:q(a,.5),p90:q(a,.9)})).sort((a,b)=>b.med-a.med),slow:ltL.slice().sort((a,b)=>b.ms-a.ms).slice(0,8)};
  /* v1000: Varsity Bowl: people who played (time on the Bowl tab, all history) and games finished (counted from this version on) */
  const vbT=(r,days)=>{let t=0;const tv=(r.u&&r.u.tv)||{};for(const d of days||Object.keys(tv))t+=+((tv[d]||{})['mg:vb'])||0;return t};
  const vbA={all:0,rng:0,games:0,gamesAll:0,day:{},tops:[]};
  P.forEach(r=>{const ta=vbT(r),tr=vbT(r,D.days),o=(r.u&&r.u.vb)||{},ga=Object.values(o).reduce((a,v)=>a+(+v||0),0),gr=inRng(o);
    if(ta||ga)vbA.all++;if(tr||gr)vbA.rng++;vbA.games+=gr;vbA.gamesAll+=ga;for(const d of D.days)if(o[d])vbA.day[d]=(vbA.day[d]||0)+(+o[d]);if(ga||ta)vbA.tops.push({uid:r.uid,g:ga,t:ta})});
  vbA.tops.sort((a,b)=>b.g-a.g||b.t-a.t);
  if(demo){vbA.all=31;vbA.rng=18;vbA.games=64;vbA.gamesAll=140;D.days.slice(-14).forEach((d,i)=>{vbA.day[d]=Math.round(rng(90+i)()*9)})}
  /* busy hours: seconds by weekday and hour */
  const hr={};P.forEach(r=>{const h=r.u&&r.u.hr;if(h)for(const [k,v] of Object.entries(h))hr[k]=(hr[k]||0)+(+v||0)});
  if(demo&&!Object.keys(hr).length){const g=rng(12);for(let d=0;d<7;d++)for(let h=0;h<24;h++){const base=(h>=15&&h<=22?1:h>=7&&h<=9?.45:h<6?.03:.25)*(d===5?1.7:d===6||d===0?1.2:1);hr[d+'-'+h]=Math.round(base*(400+g()*500))}}
  /* sponsor starts vs finishes */
  const as=D.days.map(d=>P.reduce((a,r)=>a+(r.u&&r.u.as?+r.u.as[d]||0:0),0)).map((v,i)=>demo?Math.round(D.ads[i]*(1.15+rng(i+3)()*.4)):v);
  /* tokens */
  const bals=P.map(r=>{try{return demo?Math.round(40+rng(r.uid.length*7+(+r.uid.slice(4)||0))()*400):bank(r.uid)}catch(_){return TOK0}}),sb=bals.slice().sort((a,b)=>a-b);
  const tok={sum:bals.reduce((a,b)=>a+b,0),avg:bals.length?bals.reduce((a,b)=>a+b,0)/bals.length:0,med:sb.length?sb[Math.floor(sb.length/2)]:0,broke:bals.filter(b=>b<5).length,fromAds:D.users.reduce((a,u)=>a+u.adsAll,0)*ADS.reward};
  if(demo)tok.fromAds=D.k.adsAll*ADS.reward;
  /* packs opened (v571): by pack, by source, by day, from each person's inv */
  const pkA={tracked:0,all:0,by:{},src:{},day:{},people:0};
  P.forEach(r=>{try{const v=invOf(r.uid);pkA.all+=+v.n||0;let t=0;for(const [k,n] of Object.entries(v.pk||{})){pkA.by[k]=(pkA.by[k]||0)+(+n||0);t+=+n||0}for(const [k,n] of Object.entries(v.ph||{}))pkA.src[k]=(pkA.src[k]||0)+(+n||0);for(const [k,n] of Object.entries(v.pd||{}))pkA.day[k]=(pkA.day[k]||0)+(+n||0);pkA.tracked+=t;if((+v.n||0)>0)pkA.people++}catch(_){}});
  if(demo){const g=rng(21);Object.keys(PACKS).filter(k=>!PACKS[k].off).forEach(k=>{pkA.by[k]=Math.round(g()*60)});pkA.tracked=Object.values(pkA.by).reduce((a,b)=>a+b,0);pkA.all=pkA.tracked+40;pkA.people=Math.round(P.length*.7);pkA.src={tok:Math.round(pkA.tracked*.5),free:Math.round(pkA.tracked*.2),ad:Math.round(pkA.tracked*.2),gift:Math.round(pkA.tracked*.1)};D.days.slice(-14).forEach((d,i)=>{pkA.day[d]=Math.round(g()*30)})}
  /* gifts sent (v600): friend gifts from every sender's gft, admin gifts from agl (plus older admin messages) */
  const gfA={fr:{n:0,tok:0,it:0,day:{},snd:new Set(),rcv:new Set(),top:{}},ad:{n:0,tok:0,by:{},day:{},old:0}};
  for(const [from,pk] of Object.entries(S.picks||{})){if(!pk)continue;
    for(const x of Object.values(pk.gft||{})){if(!x||!x.to||x.to===from)continue;const q=gfA.fr;q.n++;if(x.a)q.tok+=+x.a||0;if(x.i)q.it++;q.snd.add(from);q.rcv.add(x.to);q.top[from]=(q.top[from]||0)+1;if(+x.at)q.day[dKey(new Date(+x.at))]=(q.day[dKey(new Date(+x.at))]||0)+1}
    for(const x of Object.values(pk.agl||{})){if(!x)continue;const q=gfA.ad;q.n++;q.by[x.k]=(q.by[x.k]||0)+1;if(x.a)q.tok+=+x.a||0;if(+x.at)q.day[dKey(new Date(+x.at))]=(q.day[dKey(new Date(+x.at))]||0)+1}
    for(const x of Object.values(pk.an||{})){if(x&&+x.at<AGL_FROM&&/^You were (given|gifted)/.test(x.t||'')){gfA.ad.n++;gfA.ad.old++;const m=/(\d[\d,]*) tokens/.exec(x.t);if(m){gfA.ad.tok+=+m[1].replace(/,/g,'')||0}if(+x.at)gfA.ad.day[dKey(new Date(+x.at))]=(gfA.ad.day[dKey(new Date(+x.at))]||0)+1}}}
  if(demo){const g=rng(33);gfA.fr.n=Math.round(P.length*.4);gfA.fr.tok=gfA.fr.n*60;gfA.fr.it=Math.round(gfA.fr.n*.15);gfA.fr.snd=new Set(Array.from({length:Math.round(P.length*.2)},(_,i)=>'s'+i));gfA.fr.rcv=new Set(Array.from({length:Math.round(P.length*.25)},(_,i)=>'r'+i));gfA.ad.n=12;gfA.ad.tok=900;gfA.ad.by={tokens:7,card:3,pack:2};D.days.slice(-14).forEach(d=>{gfA.fr.day[d]=Math.round(g()*8)})}
  /* 1v1 matches (v618): Hoops Battle, basketball only. Each finished match is in both players' hb.ml; count each match id once and leave out every match the owner (Zed Hornby) played. Wagered games from before v618 only have w / l counts. */
  const hbA={n:0,free:0,wag:0,players:new Set(),day:{},old:0,oldP:0,ownN:0};
  {const own=new Set(Object.entries(S.profiles||{}).filter(([,p])=>p&&ZH.test(p.name||'')).map(([id])=>id)),ownM=new Set(),seen=new Set();
   for(const [u,pk] of Object.entries(S.picks||{})){if(pk&&pk.hb&&own.has(u))for(const x of (pk.hb.ml||[]))ownM.add(x.i)}
   for(const [u,pk] of Object.entries(S.picks||{})){const h=pk&&pk.hb;if(!h)continue;
     if(own.has(u)){hbA.ownN+=(+h.g||0);continue}
     if(Array.isArray(h.ml)&&h.ml.length){for(const x of h.ml){if(ownM.has(x.i)){continue}hbA.players.add(u);if(seen.has(x.i))continue;seen.add(x.i);hbA.n++;if(x.w>0)hbA.wag++;else hbA.free++;if(+x.t)hbA.day[dKey(new Date(+x.t))]=(hbA.day[dKey(new Date(+x.t))]||0)+1}}
     const tracked=(+h.g||0);const olds=Math.max(0,((+h.w||0)+(+h.l||0))-(Array.isArray(h.ml)?h.ml.filter(x=>x.w>0).length:0));if(olds>0){hbA.oldP+=olds;hbA.players.add(u)}}
   hbA.old=Math.round(hbA.oldP/2)}
  if(demo){hbA.n=34;hbA.free=20;hbA.wag=14;hbA.players=new Set(Array.from({length:12},(_,i)=>'h'+i));D.days.slice(-14).forEach((d,i)=>{hbA.day[d]=Math.round(rng(44+i)()*5)})}
  /* leagues */
  const L=(DASH.ex&&DASH.ex.leagues)||[...Object.entries(S.groups||{}),...Object.entries(S.fgroups||{})].filter(([,g])=>g).map(([id,g])=>({id,...g,lineups:Object.keys(g.members||{}).filter(u=>((S.lineups[u]||{}).g||{})[id]).length}));
  /* v999 (owner): two tags. Completed = drafted (the app's own draftInfo), or a Budget / Pick 'em league (no draft) with 2+ teams.
     Needs players = not drafted yet (a started draft that never finished counts here too, so nothing shows "drafting" forever). */
  const lg=L.map(g=>{const m=Object.keys(g.members||{}).filter(u=>g.members[u]).length,pk=g.kind==='pk',fmt=pk?'Pick ’em':lgMode(g)==='budget'?'Budget':'Snake draft',
      di=pk?{status:'off'}:draftInfo(g),done=di.status==='done'||(di.status==='off'&&m>=2);
    const st=di.status==='done'?'Drafted':di.status==='live'?`Started, ${di.i||0} of ${di.total} picks`:di.status==='off'?'No draft':'Not started';
    return {id:g.id,name:g.name||'League',m,fmt,st,lu:g.lineups||0,made:g.createdAt||g.at||null,own:g.ownerId,code:g.code,health:done?'Completed':'Needs players'}});
  /* errors in range */
  const errs=[];Object.entries((DASH.ex&&DASH.ex.err)||{}).forEach(([uid,list])=>list.forEach(e=>{if(e&&e.t&&dKey(new Date(e.t))>=D.days[0])errs.push({...e,uid})}));errs.sort((a,b)=>b.t<a.t?-1:1);
  const byMsg={};errs.forEach(e=>{const k=e.m.slice(0,120);(byMsg[k]=byMsg[k]||{m:k,n:0,u:new Set(),last:e.t,v:e.v}).n++;byMsg[k].u.add(e.uid)});
  /* data health (this app's own data) */
  const td=TODAY(),gs=(GAMES&&GAMES.games)||[],noScore=gs.filter(g=>g.d<td&&(g.hs==null||g.as==null)).sort((a,b)=>b.d<a.d?-1:1);
  const mp=players().filter(p=>p.mp),haveSch=new Set(mp.filter(p=>p.games.some(Boolean)).map(p=>p.school));
  const nz0=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,''),AL0={southwestsandiego:'southwestsd',armyandnavyacademy:'armynavy',mountcarmel:'mtcarmel',christianhigh:'christian',sandiegohigh:'sandiego',southwestelcentro:'southwestec',ofarrell:'ofarrellcharter',centralunion:'central'},haveN=new Set([...haveSch].map(nz0));
  const noStats=(typeof SD_SCHOOLS!=='undefined'?SD_SCHOOLS:[]).filter(sc=>!haveN.has(nz0(sc))&&!haveN.has(AL0[nz0(sc)]||'~'));
  const teamWk={};mp.forEach(p=>p.games.forEach((g,i)=>{if(g&&!g.zero)(teamWk[p.school]=teamWk[p.school]||new Set()).add(i+1)}));
  /* team games that have a final score but no player stats at all (schedule names differ a little from stat names) */
  const nz=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,''),AL={southwestsd:'southwestsandiego',armynavy:'armyandnavyacademy',mtcarmel:'mountcarmel',christian:'christianhigh',sandiego:'sandiegohigh',southwestec:'southwestelcentro',ofarrellcharter:'ofarrell',central:'centralunion'};
  const playedBy={};gs.forEach(g=>{if(g.hs==null||g.as==null||!g.w)return;[g.h,g.a].forEach(t=>{(playedBy[nz(t)]=playedBy[nz(t)]||[]).push(g)})});
  const gaps=[];Object.keys(teamWk).forEach(sc=>{const key=AL[nz(sc)]||nz(sc),list=playedBy[key]||[];const miss=list.filter(g=>!teamWk[sc].has(g.w)).map(g=>g.w).sort((a,b)=>a-b);if(miss.length)gaps.push({sc,miss,of:list.length})});
  gaps.sort((a,b)=>b.miss.length-a.miss.length);
  const pend=Object.values(S.games||{}).reduce((a,g)=>a+Object.values((g&&g.weeks)||{}).filter(x=>x&&x.ver==='self').length,0);
  return {ret:{d1:ret(1),d7:ret(7),d30:ret(30)},weeks,wkNew,wkRet,cohorts,funnel,invA,ltA,vbA,hr,as,tok,pkA,gfA,hbA,lg,errs,byMsg:Object.values(byMsg).sort((a,b)=>b.n-a.n),health:{noScore,noStats,gaps,pend,updated:MP?MP.updated:'',through:MP?MP.through:'',players:mp.length}};
}
function admStack(labels,series){const W=640,H=220,P={l:36,r:8,t:12,b:26},w=W-P.l-P.r,h=H-P.t-P.b,n=labels.length,tot=labels.map((_,i)=>series.reduce((a,s)=>a+s.v[i],0)),mx=Math.max(2,...tot),Y=x=>h*x/mx,bw=w/n;
  return `<svg viewBox="0 0 ${W} ${H}" class="adm-chart">${[0,.5,1].map(f=>`<line x1="${P.l}" x2="${W-P.r}" y1="${P.t+h-h*f}" y2="${P.t+h-h*f}" stroke="#16241D"/><text x="${P.l-8}" y="${P.t+h-h*f+4}" text-anchor="end" class="adm-ax">${Math.round(mx*f)}</text>`).join('')}
    ${labels.map((l,i)=>{let y=P.t+h;return series.map(s=>{const hh=Y(s.v[i]);y-=hh;return hh?`<rect x="${P.l+bw*i+bw*.2}" y="${y}" width="${bw*.6}" height="${hh}" fill="${s.c}" rx="3"><title>${l}: ${s.v[i]} ${s.n}</title></rect>`:''}).join('')+`<text x="${P.l+bw*i+bw/2}" y="${H-7}" text-anchor="middle" class="adm-ax">${l}</text>`}).join('')}</svg>`}
function admHeat(hr){const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],mx=Math.max(1,...Object.values(hr)),c=(d,h)=>(hr[d+'-'+h]||0)/mx,lab=h=>h===0?'12a':h<12?h+'a':h===12?'12p':(h-12)+'p';
  let best=null;Object.entries(hr).forEach(([k,v])=>{if(!best||v>best[1])best=[k,v]});
  return `<div class="adm-heat"><div class="adm-hrow adm-hh"><span></span>${[...Array(24)].map((_,h)=>`<i>${h%3===0?lab(h):''}</i>`).join('')}</div>${days.map((dn,d)=>`<div class="adm-hrow"><span>${dn}</span>${[...Array(24)].map((_,h)=>`<b title="${dn} ${lab(h)}: ${fmtDur(hr[d+'-'+h]||0)}" style="background:rgba(91,95,239,${(.06+c(d,h)*.94).toFixed(2)})"></b>`).join('')}</div>`).join('')}</div>
    ${best?`<p class="adm-mut" style="margin:10px 0 0">Busiest: <b style="color:#E6EDE9">${days[+best[0].split('-')[0]]} around ${lab(+best[0].split('-')[1])}</b>. Times are in each person's own time zone.</p>`:''}`}
function admAlerts(X){const a=[],pq=(SAFE.queue||[]).length,rq=(SAFE.reports||[]).length;if(pq)a.push(['o',`${pq} ${pq===1?'photo is':'photos are'} waiting for you to approve`,'review']);if(rq)a.push(['r',`${rq} ${rq===1?'report needs':'reports need'} an answer`,'review']);if(X.health.noScore.length)a.push(['r',`${X.health.noScore.length} played games have no score`,'health']);if(X.health.gaps.length)a.push(['o',`${X.health.gaps.reduce((t,x)=>t+x.miss.length,0)} scored games have no player stats yet`,'health']);
  const e7=X.errs.filter(e=>Date.now()-new Date(e.t)<7*864e5).length;if(e7)a.push(['r',`${e7} app errors in the last week`,'errors']);const st=X.lg.filter(x=>x.health==='Needs players').length;if(st)a.push(['o',`${st} ${st===1?'league needs':'leagues need'} players (not drafted yet)`,'leagues']);
  return a.length?`<div class="adm-alerts">${a.map(([c,t,p])=>`<button class="adm-alert ${c}" data-admp="${p}">${admIco('M12 8v4M12 16h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z')}<span>${t}</span><b>View →</b></button>`).join('')}</div>`:''}
/* ---------- Admin controls (v382, owner): ban with a message, appeals, and gift / add / remove cards, packs, items and tokens on any account ----------
   Admins can write every picks doc (is_admin() policy). Cards are removed by setting that rarity to 0 (merges can't delete keys); tokens are
   given or taken through inv.dup (it counts into the balance and the earned total); gift packs go in inv.fr.gp (opened ones in inv.fr.gpo).
   Applies to the app you are in (football or basketball); the other app has its own data. */
const CTL={q:'',uid:'',cq:'',card:'',cr:'e',lsort:'name',lrar:'',ltype:'',lq:'',pk:'player',it:'',tk:'',msg:'',sel:{}};
const ctlNote=t=>{const m=(CTL.msg||'').trim().slice(0,200);return m?{id:'n'+Date.now().toString(36),v:{m,t,at:NOW()}}:null};
const ctlName=u=>{const r=(AD.rows||[]).find(x=>x.uid===u),p=S.profiles[u]||(r&&r.p)||{};return p.name||(r&&r.email)||'Account'};
const ctlCardRes=q=>{q=nmNorm(q);if(q.length<2)return[];const out=[];
  for(const p of players()){if(p.sample||/x$/.test(p.key))continue;if(nmNorm(p.name+' '+p.school).includes(q)){out.push({id:'pc:'+p.key,n:p.name,s:posOf(p)+' · '+p.school});if(out.length>=8)return out}}
  for(const t of Object.keys(wpTeams())){if(nmNorm(t).includes(q)){out.push({id:'tc:'+t,n:t,s:'Team card'});if(out.length>=10)break}}return out};
const ctlResHTML=()=>ctlCardRes(CTL.cq).map(x=>`<button type="button" class="adm-btn" style="justify-content:flex-start;text-align:left" data-ctl="pick" data-id="${esc(x.id)}"><b>${esc(x.n)}</b>&nbsp;<span class="adm-mut">${esc(x.s)}</span></button>`).join('')||(CTL.cq.length>1?'<p class="adm-mut">No matches.</p>':'');
function viewControls(){
  if(AD.rows===null&&ME.mode==='demo')AD.rows=[];
  if(AD.rows===null){if(!AD.loading)try{adLoad()}catch(_){}
    return `<div class="head"><h2>Admin controls</h2></div><div class="ctl-ld" role="status" aria-live="polite"><i class="ctl-sp" aria-hidden="true"></i><b>Loading admin controls…</b><small>Getting every account</small></div>`}
  return (AD.err?`<section class="card"><p class="au-err">${esc(AD.err)}</p><div class="btns"><button class="btn sm" data-ad="reload">Try again</button></div></section>`:'')+ctlHTML()}
function ctlHTML(){
  const rows=AD.rows;if(rows===null)return '<div class="head"><h2>Admin controls</h2><p>Loading accounts…</p></div>';
  const inp='class="ctl-i"';
  const banned=Object.entries(S.picks||{}).filter(([u,p])=>p&&p.ban).map(([u,p])=>({u,b:p.ban,a:p.appeal}));
  const appeals=banned.filter(x=>x.a&&x.a.st==='open');
  const bn=banned.length?banned.map(x=>`<tr><td><b>${esc(ctlName(x.u))}</b></td><td class="muted">${esc(x.b.m||'No message')}</td><td>${x.a?(x.a.st==='open'?'<span class="ad-tag">Appeal waiting</span>':'<span class="ad-tag">Appeal denied</span>'):'<span class="muted">No appeal</span>'}</td><td class="n"><button class="btn sm" data-ctl="unban" data-id="${esc(x.u)}">Lift ban</button></td></tr>
      ${x.a&&x.a.st==='open'?`<tr><td colspan="4"><div class="muted" style="margin-bottom:6px">Appeal ${admAgo(x.a.at)}:</div><div style="margin-bottom:8px;overflow-wrap:anywhere">${esc(x.a.t||'')}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="ctl-r-${esc(x.u)}" class="ctl-i" placeholder="Reply (shown to them if denied)" maxlength="200"><button class="btn sm" data-ctl="approve" data-id="${esc(x.u)}">Approve and lift ban</button><button class="btn sm" data-ctl="deny" data-id="${esc(x.u)}">Deny</button></div></td></tr>`:''}`).join('')
    :'<tr><td colspan="4" class="muted">Nobody is banned.</td></tr>';
  const q=nmNorm(CTL.q),list=rows.filter(r=>!q||nmNorm(((r.p&&r.p.name)||'')+' '+(r.email||'')+' '+((r.p&&r.p.school)||'')).includes(q)).slice(0,8);
  const sel=CTL.uid&&rows.find(r=>r.uid===CTL.uid);
  let acct='';
  if(sel){const u=sel.uid,v=invOf(u),own=cardsOf(u),isB=!!((S.picks[u]||{}).ban),b=(S.picks[u]||{}).ban||{};
    const cardAll=Object.keys(own).map(id=>({id,rs:RAR_ORD.concat(['x']).filter((r,i,a)=>a.indexOf(r)===i&&own[id][r])})).filter(x=>x.rs.length);
    const ctlKind=id=>id.startsWith('tc:')?'team':id.startsWith('dc:')?'duo':id.startsWith('sc:')?'special':id.startsWith('ac:')?'ach':'player';
    const rk=x=>Math.max(...x.rs.map(r=>RAR_ORD.concat(['x']).indexOf(r)));
    const lq=nmNorm(CTL.lq||'');
    const cardRows=cardAll.filter(x=>(!CTL.lrar||x.rs.includes(CTL.lrar))&&(!CTL.ltype||ctlKind(x.id)===CTL.ltype)&&(!lq||nmNorm(cardInfo(x.id).name+' '+(cardInfo(x.id).sub||'')).includes(lq))).sort((a,b)=>{const na=cardInfo(a.id),nb=cardInfo(b.id);
      if(CTL.lsort==='rhi'){const d=rk(b)-rk(a);if(d)return d}else if(CTL.lsort==='rlo'){const d=rk(a)-rk(b);if(d)return d}
      else if(CTL.lsort==='school'){const d=String(na.school||'').localeCompare(String(nb.school||''));if(d)return d}
      else if(CTL.lsort==='type'){const d=ctlKind(a.id).localeCompare(ctlKind(b.id));if(d)return d}
      else if(CTL.lsort==='copies'){const d=b.rs.length-a.rs.length;if(d)return d}
      return na.name.localeCompare(nb.name)});
    const gp=giftPacks(u),pkOpts=Object.keys(PACKS).map(k=>`<option value="${k}" ${CTL.pk===k?'selected':''}>${esc(PACKS[k].n)} (${PACKS[k].c})</option>`).join('');
    const itOpts=ITEMS.filter(x=>!x.ex).map(x=>`<option value="${esc(x.id)}" ${CTL.it===x.id?'selected':''}>${esc(x.n)} · ${RAR[x.r].n}</option>`).join('');
    const it=v.it||{},myIt=Object.keys(it).filter(k=>+it[k]>0&&ITEM[k]);
    acct=`<div class="card" style="margin-top:14px"><div class="qh"><h3>${esc(ctlName(u))}${sel.is_admin?' <span class="ad-tag">Admin</span>':''}</h3><span class="muted">${esc(sel.email||'')} · ${bank(u).toLocaleString()} tokens</span></div>
      <label class="fld" style="margin:0 0 10px"><span>Message to the player (optional)</span><input id="ctl-msg" class="ctl-i" maxlength="200" placeholder="Used as the ban reason, or sent with a gift or removal" value="${esc(CTL.msg)}"></label>
      <h4 style="margin:6px 0">Ban</h4>
      ${isB?`<p><span class="ad-tag">Banned</span> <span class="muted">${esc(b.m||'No message')}</span></p><button class="btn sm" data-ctl="unban" data-id="${esc(u)}">Lift ban</button>`
        :sel.is_admin||u===ME.uid?'<p class="muted">Admin accounts can’t be banned here.</p>'
        :`<button class="btn sm danger solid" style="min-height:26px;padding:3px 10px;font-size:.74rem" data-ctl="ban" data-id="${esc(u)}">Ban account</button><p class="muted" style="font-size:12px;margin:6px 0 0">They get a full-screen ban notice with your message above and can send one appeal.</p>`}
      <h4 style="margin:16px 0 6px">Tokens</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><input id="ctl-tk" type="number" min="1" class="ctl-i" placeholder="Amount" value="${esc(CTL.tk)}"><button class="btn sm" data-ctl="tok" data-d="1" data-id="${esc(u)}">Give tokens</button><button class="btn sm" data-ctl="tok" data-d="-1" data-id="${esc(u)}">Take tokens</button></div>
      <h4 style="margin:16px 0 6px">Cards in their locker (${cardRows.length}${cardRows.length!==cardAll.length?' of '+cardAll.length:''})</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px"><select id="ctl-lsort" class="ctl-i" aria-label="Sort cards">${[['name','Sort: Name A-Z'],['rhi','Sort: Rarity high to low'],['rlo','Sort: Rarity low to high'],['school','Sort: School'],['type','Sort: Card type'],['copies','Sort: Most versions']].map(o=>`<option value="${o[0]}" ${CTL.lsort===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select><select id="ctl-lrar" class="ctl-i" aria-label="Filter by rarity"><option value="">All rarities</option>${RAR_ORD.concat(['x']).filter(r=>RAR[r]).map(r=>`<option value="${r}" ${CTL.lrar===r?'selected':''}>${RAR[r].n}</option>`).join('')}</select><select id="ctl-ltype" class="ctl-i" aria-label="Filter by card type">${[['','All card types'],['player','Player'],['team','Team'],['duo','Duo'],['special','Special Edition'],['ach','Achievement']].map(o=>`<option value="${o[0]}" ${CTL.ltype===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select><input id="ctl-lq" type="search" class="ctl-i" placeholder="Filter by name or school" value="${esc(CTL.lq||'')}"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px"><button class="btn sm ghost" data-ctl="ckall" data-id="${esc(u)}">Select all</button><button class="btn sm ghost" data-ctl="ckclr" data-id="${esc(u)}">Clear</button><button class="btn sm" id="ctl-rmbtn" data-ctl="ckrm" data-id="${esc(u)}">Remove selected (${Object.keys(CTL.sel).length})</button></div>
      <div style="max-height:260px;overflow:auto;border:1px solid #16241D;border-radius:10px"><table class="ctl-t"><tbody>${cardRows.map(x=>`<tr><td><b>${esc(cardInfo(x.id).name)}</b> <span class="muted">${esc(cardInfo(x.id).sub||'')}</span></td><td class="n">${x.rs.map(r=>`<label style="display:inline-flex;align-items:center;gap:5px;margin-left:8px;white-space:nowrap;color:${RAR[r].c};font-weight:700"><input type="checkbox" data-ctl="ck" data-c="${esc(x.id)}" data-r="${r}" ${CTL.sel[x.id+'|'+r]?'checked':''}>${RAR[r].n}</label>`).join('')}</td></tr>`).join('')||'<tr><td class="muted">No cards.</td></tr>'}</tbody></table></div>
      <h4 style="margin:16px 0 6px">Give a card</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><input id="ctl-cq" type="search" class="ctl-i" placeholder="Search a player or school" value="${esc(CTL.cq)}"><select id="ctl-cr" class="ctl-i">${['c','u','r','e','l','m'].map(r=>`<option value="${r}" ${CTL.cr===r?'selected':''}>${RAR[r].n}</option>`).join('')}</select></div>
      <div id="ctl-res" style="display:flex;flex-direction:column;gap:6px;margin:8px 0">${ctlResHTML()}</div>
      ${CTL.card?`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>Selected: <b>${esc(cardInfo(CTL.card).name)}</b> · ${RAR[CTL.cr].n}</span><button class="btn sm" data-ctl="cardadd" data-id="${esc(u)}">Give this card</button></div>`:''}
      <h4 style="margin:16px 0 6px">Packs</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><select id="ctl-pk" class="ctl-i">${pkOpts}</select><button class="btn sm" data-ctl="pack" data-id="${esc(u)}">Gift this pack</button>${v.sp2?`<button class="btn sm" data-ctl="wpreset" data-id="${esc(u)}">Let them open the Welcome pack again</button>`:''}</div>
      ${gp.length?`<p class="muted" style="margin:8px 0 4px">Unopened gift packs:</p>${gp.map(g=>`<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span>${esc(PACKS[g.type].n)}</span><button class="btn sm" data-ctl="packrm" data-id="${esc(u)}" data-g="${esc(g.id)}">Take back</button></div>`).join('')}`:''}
      <h4 style="margin:16px 0 6px">Items</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><select id="ctl-it" class="ctl-i" style="max-width:260px">${itOpts}</select><button class="btn sm" data-ctl="item" data-d="1" data-id="${esc(u)}">Give item</button><button class="btn sm" data-ctl="item" data-d="-1" data-id="${esc(u)}">Take one</button></div>
      ${myIt.length?`<p class="muted" style="margin:8px 0 0;font-size:12px">Has: ${myIt.map(k=>esc(ITEM[k].n)+' ×'+it[k]).join(', ')}</p>`:''}</div>`}
  return `<div class="head"><h2>Admin controls</h2><p>Ban accounts, answer appeals, and gift or take back cards, packs, items and tokens. Works on this app’s data (${FG_SPORT==='bb'?'basketball':'football'}). Only admins can see this page.</p></div><div class="btns"><a class="btn sm ghost" href="#me">← Back</a><a class="btn sm ghost" href="#admin">Admin systems</a></div>
    <div class="card"><div class="qh"><h3>Banned accounts (${banned.length})</h3>${appeals.length?`<span class="ad-tag">${appeals.length} appeal${appeals.length>1?'s':''}</span>`:''}</div><div class="ctl-tw"><table class="ctl-t"><tbody>${bn}</tbody></table></div></div>
    <div class="card" style="margin-top:14px"><div class="qh"><h3>Pick an account</h3></div><input id="ctl-q" type="search" class="ctl-i" placeholder="Search name, email or school" value="${esc(CTL.q)}">
      <div id="ctl-acc" style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${list.map(r=>`<button class="btn sm ghost" style="justify-content:flex-start;text-align:left;width:100%" data-ctl="sel" data-id="${esc(r.uid)}"><b>${esc((r.p&&r.p.name)||r.email||'Account')}</b>&nbsp;<span class="muted">${esc(r.email||'')}${r.p&&r.p.school?' · '+esc(r.p.school):''}</span></button>`).join('')||'<p class="muted">No matches.</p>'}</div></div>${acct}`}
