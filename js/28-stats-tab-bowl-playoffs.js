const t2Where=()=>UI.school!=='ALL'?'at '+UI.school:'in '+(UI.psec==='ALL'?STATES[curSt('ALL')]:SECTIONS[UI.psec]?SECTIONS[UI.psec].name:'the section');
/* v974 (owner): Players tab gets its tags back: champion ring (CHRING), Player of the Week chip, the card's overall (ovrOf; none when a player has no overall, e.g. 6/8/9-man),
   a green mark on the 5 'On the rise' players (the same 5 as the Stats tab), metal colours on ranks 1-3 */
const t2Ov=p=>{const o=UI.rank==='ovr'?0:ovrOf(p.key);return o?`<em class="t2-ov${o>=99?' club':''}" title="Overall ${o}">${o}<i>OVR</i></em>`:''};
const t2Pw=p=>{const r=potwRank(p);return r?`<em class="t2-potw${r===1?' g':''}" title="Player of the Week${r>1?' (#'+r+')':''}">POTW</em>`:''};
let _t2R=null;
const t2Up=p=>{if(UI.scope!=='season'||UI.rank==='ovr'||secTot(vsec()))return '';const D=sxData();if(!_t2R||_t2R.d!==D)_t2R={d:D,s:new Set([...D.form].sort((a,b)=>b.d-a.d).filter(x=>x.d>0).slice(0,5).map(x=>x.p.key))};
  return _t2R.s.has(p.key)?'<i class="t2-up" role="img" aria-label="On the rise" title="On the rise: last 3 games above his earlier average"><svg viewBox="0 0 12 12"><path d="M6 2.2l4.2 6.3H1.8z"/></svg></i>':''};
const t2Hero=x=>{const p=x.p;return `<button type="button" class="t2-fc" style="--pc:${t2PC(p)}" data-act="player" data-id="${esc(p.key)}">${av(p.name,p.school,52)}<span class="t2-fx"><small>#${x.rank}${UI.pos!=='ALL'?' '+esc(FLABEL[UI.pos]||UI.pos):''} ${esc(t2Where())}${t2Pw(p)}</small><b>${(()=>{const r=CHRING(p),n=String(p.name),i=n.lastIndexOf(' ');return r?esc(n.slice(0,i+1))+'<span class="t2-nw">'+esc(n.slice(i+1))+r+'</span>':esc(n)})()}</b><span>${pb(p.pos,p.sub,p.est)}${t2Ov(p)}<i>${esc(p.school||'')}</i>${injTag(p)}</span></span><span class="t2-fb">${t2V(x)}<small>${t2Lab()}</small></span></button>`};
const t2Row=x=>{const p=x.p,on=UI.cmp.includes(p.key);return `<li class="t2-r"><button type="button" class="t2-rm" data-act="player" data-id="${esc(p.key)}"><span class="t2-rk${x.rank<4?' m'+x.rank:x.rank>999?' k4':''}">${x.rank}</span>${av(p.name,p.school,32)}<span class="t2-nm"><b><span>${esc(p.name)}</span>${CHRING(p)}${t2Pw(p)}</b><small>${pb(p.pos,p.sub,p.est)}${t2Ov(p)}<i>${esc(p.school||'')}</i>${injTag(p)}</small></span><span class="t2-pt">${t2Up(p)}${t2V(x)}</span></button><button type="button" class="t2-cmp" data-act="t2cmp" data-id="${esc(p.key)}" aria-pressed="${on}" aria-label="${on?'Take '+esc(p.name)+' out of compare':'Compare '+esc(p.name)}"><i>${t2ic(on?'check':'plus',2.4)}</i></button></li>`};
const t2Sort=()=>{const o=[['total','Total pts'],...(GAME_L==='Game'?[['pg','Per game']]:[]),['prev',GAME_L==='Game'?'Last game':'Last week'],['ovr','Overall']].filter(x=>x[0]!=='prev'||!secTot(vsec()));
  return `<label class="t2-sort"><select data-act="t2rank" aria-label="Rank by">${o.map(([v,l])=>`<option value="${v}"${UI.rank===v?' selected':''}>${l}</option>`).join('')}</select>${t2ic('caret',2.4)}</label>`};
function t2CBar(){const P=UI.cmp.map(k=>k?pByKey(k):null).filter(Boolean);if(!P.length)return '';
  return `<div class="t2-cbar" role="status"><span class="tx">${P.length===2?`<b>${esc(P[0].name)} vs ${esc(P[1].name)}</b>Side by side below`:`<b>${esc(P[0].name)}</b>Tap + on one more player`}</span>${P.length===2?'<button type="button" class="btn sm" data-act="t2cmpGo">Compare</button>':''}<button type="button" class="x" data-act="cmpReset" aria-label="Clear compare">${t2ic('x',2.4)}</button></div>`}
/* Play: the Bowl season saved on this device (vs-vb-ssn5, one per team) for the hero card */
function vbSeason(){try{const raw=localStorage.getItem('vs-vb-ssn5');if(!raw)return null;const c=window.__t2vb,ck=raw.length+'|'+raw.slice(-40);if(c&&c.k===ck)return c.v;
  const all=JSON.parse(raw)||{};let cf={};try{cf=JSON.parse(localStorage.getItem('vs-vb-cfg')||'{}')||{}}catch(_){}
  const tid=cf.mode==='cards'?'cards':cf.school?'s:'+cf.school:'',open=k=>all[k]&&!all[k].done&&Array.isArray(all[k].sl),k=tid&&open(tid)?tid:Object.keys(all).find(x=>open(x)&&(all[x].res||[]).length);let v=null;
  if(k){const S0=all[k],res=(S0.res||[]).filter(r=>r&&!r.bye),nx=(S0.sl||[])[(S0.res||[]).length]||null;
    v={team:k==='cards'?'':k.slice(2),oc:nx&&nx.o&&nx.o.c1?[nx.o.c1,nx.o.c2]:null,w:res.filter(r=>r.me>r.op).length,l:res.filter(r=>r.me<r.op).length,g:res.length+1,opp:nx&&!nx.bye&&nx.o?String(nx.o.s||nx.o.n||''):'',home:!nx||!!nx.h,po:!!(nx&&nx.po),bye:!!(nx&&nx.bye)}}
  window.__t2vb={k:ck,v};return v}catch(_){return null}}
/* v976 (owner): the Bowl hero is a matchup, your logo VS the next opponent. Team = open Bowl season > the Bowl's picked school (vs-vb-cfg) > profile school.
   Opponent = next game of that Bowl season; with no season, the team's real 2026 opener (Bowl year 1 plays the real schedule); no team = an open slot vs the Open Division champion. */
function vbOpener(tm){try{if(!tm||!GAMES)return'';const g=(GAMES.games||[]).filter(g=>g.k!=='P'&&(g.h===tm||g.a===tm)).sort((a,b)=>a.d<b.d?-1:1)[0];return g?(g.h===tm?g.a:g.h):''}catch(_){return''}}
function vbMono(n){const w=String(n||'').replace(/[^A-Za-z .'-]/g,'').split(/[\s-]+/).filter(x=>x&&!/^(of|the|and|high|school|academy)$/i.test(x));return (w.length>1?w[0][0]+w[1][0]:(w[0]||'?').slice(0,1)).toUpperCase()}
/* v978 (owner): Bowl matchup logos stand on their own. vbCutPx keys out the flat background baked into most logo files (flood fill from the edges, 1 or 2 edge colours, a second pass for a logo framed inside a tile), drops stray specks and frame lines at the edge, and says if the mark is dark (gets a light rim). Logos it cannot key get a feathered round crop. Cached per source. */
const VBCUT={},VBSOFT=new Set(['Julian']);/* dark mark on a black square: keying breaks it, so a round crop */
function vbKey(p,W,H){const N=W*H,B=[];for(let i=0;i<W;i++)B.push(i,(H-1)*W+i);for(let j=1;j<H-1;j++)B.push(j*W,j*W+W-1);
  const dc=(i,c)=>{const r=p[i*4]-c[0],g=p[i*4+1]-c[1],b=p[i*4+2]-c[2];return Math.sqrt(r*r+g*g+b*b)},C=[];let tr=0;
  for(const i of B){if(p[i*4+3]<40){tr++;continue}let k=C.findIndex(c=>dc(i,c)<44);if(k<0){C.push([p[i*4],p[i*4+1],p[i*4+2],0]);k=C.length-1}C[k][3]++}
  let K=C.sort((a,b)=>b[3]-a[3]).filter(c=>c[3]>=B.length*.12),cov=tr;K.forEach(c=>cov+=c[3]);if(tr>=B.length*.5)K=[];else if(!K.length||K.length>2||cov<B.length*.8)return{};
  const T1=40,T2=100,A=new Float32Array(N).fill(1),M=new Int8Array(N).fill(-1),Q=[];
  for(const i of B){const k=K.findIndex(c=>dc(i,c)<T1);if(k>=0&&M[i]<0){M[i]=k;A[i]=0;Q.push(i)}}
  for(let h=0;h<Q.length;h++){const i=Q[h],c=K[M[i]],x=i%W,y=(i/W)|0;for(const n of[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1]){if(n<0||M[n]>=0)continue;const d=dc(n,c);if(d<T1){M[n]=M[i];A[n]=0;Q.push(n)}else if(d<T2&&(d-T1)/(T2-T1)<A[n]){A[n]=(d-T1)/(T2-T1);M[n]=-2-M[i]}}}
  let gone=0,x0=W,y0=H,x1=-1,y1=-1;for(let i=0;i<N;i++){const a=A[i];if(p[i*4+3]<40||a<=0){p[i*4+3]=0;gone++;continue}
    const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(a>=1)continue;const c=K[-2-M[i]];
    for(let j=0;j<3;j++)p[i*4+j]=Math.max(0,Math.min(255,(p[i*4+j]-c[j]*(1-a))/a));p[i*4+3]=Math.round(p[i*4+3]*a)}
  return{gone:gone/N,bb:[x0,y0,x1,y1]}}
function vbCutPx(img){const W=img.naturalWidth,H=img.naturalHeight;if(!W||!H)return null;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,W,H);
  let D;try{D=x.getImageData(0,0,W,H)}catch(_){return null}
  let R=vbKey(D.data,W,H);
  if(R.bb){const[a,b,c,d]=R.bb;if(R.gone<.2&&c-a>W*.86&&d-b>H*.86){const w=c-a-1,h=d-b-1,E=x.getImageData(a+1,b+1,w,h),R2=vbKey(E.data,w,h);if(R2.bb&&R2.gone>.12&&R2.gone<.9){x.clearRect(0,0,W,H);x.putImageData(E,a+1,b+1);D=x.getImageData(0,0,W,H);R=R2}}}
  if(!R.bb||R.gone<.03||R.gone>.94)return null;
  const p=D.data,N=W*H,L=new Int32Array(N).fill(-1);
  for(let i=0;i<N;i++){if(L[i]>=0||p[i*4+3]<24)continue;const S=[i];L[i]=i;let e=0,a=W,b=H,c=0,d=0;for(let h=0;h<S.length;h++){const j=S[h],u=j%W,v=(j/W)|0;if(u<4||v<4||u>W-5||v>H-5)e=1;if(u<a)a=u;if(u>c)c=u;if(v<b)b=v;if(v>d)d=v;for(const n of[u>0?j-1:-1,u<W-1?j+1:-1,v>0?j-W:-1,v<H-1?j+W:-1])if(n>=0&&L[n]<0&&p[n*4+3]>=24){L[n]=i;S.push(n)}}
    if(e&&(c-a<4&&d-b>H*.4||d-b<4&&c-a>W*.4)||S.length<N*.0015&&(a<12||b<12||c>W-13||d>H-13))for(const j of S)p[j*4+3]=0}
  x.putImageData(D,0,0);let w=0,hi=0,lo=0;for(let i=0;i<N;i++){const a=p[i*4+3]/255;if(a<.5)continue;w+=a;const l=(.2126*p[i*4]+.7152*p[i*4+1]+.0722*p[i*4+2])/255;if(l>.4)hi+=a;if(l<.14)lo+=a}
  return{u:cv.toDataURL('image/png'),dk:!w||hi/w<.2||lo/w>.35}}
function vbCutCls(R){return R&&R.u?(R.dk?' dk':''):' soft'}
function vbCut(im){if(im.dataset.k)return;im.dataset.k=1;const s=im.getAttribute('src');let R=VBCUT[s];if(R===undefined){try{R=vbCutPx(im)}catch(_){R=null}VBCUT[s]=R}
  const l=im.parentNode;l.className=l.className.replace(' ld','')+vbCutCls(R);if(R&&R.u)im.src=R.u}
function t2VsTeam(n,cl,q){const u=n&&logoFor(n),c=n&&schCol(n)||cl,nm=String(n||'').replace(/\s+High( School)?$/i,''),R=u?(VBSOFT.has(n)?null:VBCUT[u]):undefined,k=R!==undefined;
  return `<div class="tm"><span class="lg${q?' q':u?(k?vbCutCls(R):' ld'):' nl'}"${c?` style="--m1:${esc(c[0])};--m2:${esc(c[1]||'#EEF3FB')}"`:''}>${u?`<img src="${k&&R&&R.u||u}" alt="" width="80" height="80" decoding="async"${k?' data-k="1"':' onload="vbCut(this)"'} onerror="this.parentNode.classList.add('nl');this.remove()">`:''}<i class="mn">${q?'?':esc(vbMono(n))}</i></span><b>${esc(q?'Your team':nm)}</b></div>`}
/* owner Dec 7: before your first Bowl game the card shows the game itself (a field from above with a play drawn up), not an empty "?" matchup */
function t2Field(tag){let st='',yl='';for(let x=30;x<340;x+=31)st+=`<rect x="${x}" y="0" width="31" height="132" fill="${(x-30)/31%2?'#276a2d':'#2f7a35'}"/>`;for(let x=61;x<340;x+=31)yl+=`<path d="M${x} 0v132M${x} 30v4M${x} 98v4" />`;
  const d=(x,y,c,o)=>o?`<circle cx="${x}" cy="${y}" r="5.2" fill="none" stroke="${c}" stroke-width="2.2"/>`:`<circle cx="${x}" cy="${y}" r="5.6" fill="${c}" stroke="#050C1A" stroke-width="1.4"/>`;
  return `<div class="t2-fld" role="img" aria-label="Varsity Bowl, a football field from above with a play drawn up"><span class="sb">${esc(tag)}</span><svg viewBox="0 0 400 132" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="400" height="132" fill="#276a2d"/>${st}<rect x="340" width="60" height="132" fill="#225e28"/><rect width="30" height="132" fill="#225e28"/>
    <g stroke="rgba(255,255,255,.42)" stroke-width="1.6">${yl}<path d="M30 0v132M340 0v132"/></g>
    <text x="370" y="66" transform="rotate(-90 370 66)" text-anchor="middle" dominant-baseline="central" font-family="Barlow Condensed,sans-serif" font-weight="900" font-style="italic" font-size="30" letter-spacing="2" fill="rgba(238,243,251,.82)">VARSITY</text>
    <path d="M201 4v124" stroke="#2F6BFF" stroke-width="2.4"/>
    <g fill="none" stroke="rgba(238,243,251,.78)" stroke-width="1.8" stroke-dasharray="4 3" stroke-linecap="round"><path d="M197 14h66l26 26"/><path d="M197 118h52v-30"/><path d="M193 99q30 14 78 10"/><path d="M150 66q8 28 40 30"/></g>
    <g fill="rgba(238,243,251,.78)"><path d="M292 43l-1-8-7 4z"/><path d="M249 84l4 6h-8z"/><path d="M276 109l-7-4 1 8z"/></g>
    ${[51,58.5,66,73.5,81].map(y=>d(192,y,'var(--muted)')).join('')}${d(170,66,'var(--qb)')}${d(150,66,'var(--rb)')}${d(197,14,'var(--wr)')}${d(197,118,'var(--wr)')}${d(193,92,'var(--te)')}
    ${[[210,55],[210,63],[210,71],[210,79],[232,40],[234,66],[232,94],[228,18],[228,114],[282,46],[282,88]].map(([x,y])=>d(x,y,'var(--df)',1)).join('')}
    <ellipse cx="177" cy="66" rx="3.6" ry="2.4" fill="#94633A" stroke="#050C1A" stroke-width=".8"/></svg></div>`}
function t2Bowl(){const can=!!ME.uid&&ME.mode!=='guest',r=vbRec(),s=vbSeason();let cf={};try{cf=JSON.parse(localStorage.getItem('vs-vb-cfg')||'{}')||{}}catch(_){}
  const me=(myProfile()||{}).school||'',tm=s?(s.team||cf.cardSchool||me):(cf.mode==='school'&&cf.school)||me;
  let op=s?s.opp:vbOpener(tm),oc=s&&s.oc,tag=s?(s.bye?'Bye week':s.po?'Playoffs':'Game '+s.g)+(s.opp?' · '+(s.home?'Home':'Away'):''):tm?'Opener':'Kickoff';
  if(!tm&&!op){try{const f=(GAMES.games||[]).filter(g=>g.k==='P'&&/^open/i.test(g.dv||'')&&g.hs!=null&&g.as!=null&&g.hs!==g.as).sort((a,b)=>a.d<b.d?1:-1)[0];op=f?(f.hs>f.as?f.h:f.a):'';if(op)tag='Open champs'}catch(_){}}
  const ca=tm&&schCol(tm),cb=op&&schCol(op)||oc,mx=(c,p,l)=>c?`color-mix(in srgb,color-mix(in srgb,${esc(c[0])} ${l||100}%,var(--ink)) ${p}%,transparent)`:`color-mix(in srgb,var(--tint) ${p+20}%,transparent)`;
  const rec=r.w||r.l||r.t?`Your record ${r.w||0}-${r.l||0}${r.t?'-'+r.t:''}`:'',lbl=(tm||'Your team')+(op?' vs '+op:'')+', '+tag;
  if(!s&&!(r.w||r.l||r.t))return `<section class="t2-bowl">${t2Field(tm?tag:'Kickoff')}
    <div class="bd"><small>${tm&&op?esc(tm.replace(/\s+High( School)?$/i,''))+' vs '+esc(op.replace(/\s+High( School)?$/i,''))+' to start':'Football from above. Play as any school.'}</small><h3>Varsity Bowl</h3>
    <p>Call the plays, throw and run. Your cards set how good your players are.${can?'':' Log in to play with your own cards.'}</p>
    <button type="button" class="t2-go" data-act="vbOpen">${tm?'Play':'Pick your team'}</button><button type="button" class="t2-lk" data-act="mtab" data-v="vb">How to play</button></div></section>`;
  return `<section class="t2-bowl"><div class="t2-vs" role="img" aria-label="${esc(lbl)}" style="--ca:${mx(ca,38)};--cb:${mx(cb,38)};--ga:${mx(ca,52,62)};--gb:${mx(cb,52,62)}"><span class="sb">${esc(tag)}</span>
    ${tm?t2VsTeam(tm):t2VsTeam('',null,1)}<span class="v">VS</span>${op?t2VsTeam(op,oc):t2VsTeam('',null,1).replace('Your team','Any school')}</div>
    <div class="bd"><small>${s?`Season, you’re ${s.w}-${s.l}`:rec||'Football from above. Play as any school.'}</small><h3>Varsity Bowl</h3>
    <p>${s&&s.bye?'Bye week next, then back to it. ':''}Call the plays, throw and run. Your cards set how good your players are.${can?'':' Log in to play with your own cards.'}</p>
    <button type="button" class="t2-go" data-act="vbOpen">${s?'Continue season':tm?'Play':'Pick your team'}</button><button type="button" class="t2-lk" data-act="mtab" data-v="vb">How to play</button></div></section>`}
function t2Hoops(){return `<section class="t2-bowl"><div class="t2-crt" aria-hidden="true"><i class="l"></i><i class="r"></i></div><div class="bd"><small>Hoops</small><h3>1-on-1</h3><p>One-on-one hoops against another player.</p><button type="button" class="t2-go" data-act="mtab" data-v="hb">Open 1-on-1</button></div></section>`}
function t2Minis(MGI){const bb=FG_SPORT==='bb',can=!!ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';let fg='',pk='',pp='';
  try{if(can){const d=fgDay(ME.uid);fg=d&&d.best?'Best '+d.best:fgTriesLeft()?fgTriesLeft()+(fgTriesLeft()===1?' try':' tries'):''}}catch(_){}
  try{const t=TODAY(),e=new Date(Date.parse(t+'T12:00:00Z')+7*864e5).toISOString().slice(0,10),op0=((GAMES&&GAMES.games)||[]).filter(g=>!gDone(g)&&g.d>=t&&g.d<=e&&!started(g)).sort((a,b)=>a.d<b.d?-1:1),f=op0[0],op=f?op0.filter(g=>bb?g.d===f.d:g.w===f.w):[];if(op.length){const B=can?betsOf(ME.uid):{},m=op.filter(g=>B[gid(g)]).length;pk=can?m+' of '+op.length:op.length+(op.length===1?' game':' games')}}catch(_){}
  try{const n=propCands().length;if(n)pp=n+(n===1?' line':' lines')}catch(_){}
  const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const L=[['fg',bb?'Hoops':'Field Goal',bb?MGI.hoop:MGI.fg,'Today’s course, the same for everyone',fg],
    ['picks','Pick ’em',ic('<path d="M6 21V4M6 4h12l-3 4.5 3 4.5H6"/>'),bb?'Pick the winners of the next game day':'Pick the winners of this week’s games',pk],
    ['props','Player Props',ic('<path d="M7 10l5-5 5 5M7 14l5 5 5-5"/>'),'Over or under on a stat line',pp],
    ['rc','Ring Chaser',MGI.rc,'Spin a school, pick a player. Best lineup wins.',''],
    ['draw','5 Card Draw',MGI.draw,bb?'Get dealt 5 random players each game day':'Get dealt 5 random players each week',''],
    ['sim','10-0',MGI.sim,'Draw a full team and swap players with respins','']];
  /* owner Dec 7: minigames are how you earn tokens, so each row says what it pays (rules: LB_TOK boards in js/21, odds on picks) */
  const PAY={fg:['+'+LB_TOK,'Daily'],rc:['+'+LB_TOK,'Daily'],sim:['+'+LB_TOK,'Daily'],draw:['+'+LB_TOK,bb?'Daily':'Weekly'],picks:['Odds','Per pick'],props:['Odds','Per pick']};
  const cn=can?coinIc(ME.uid):'<i class="coin-i cn_def" aria-hidden="true">V</i>';
  return `<ol class="t2-gl2 t2-earn">${L.map(([v,n,i,d,st])=>{const p=PAY[v];return `<li><button type="button" data-act="mtab" data-v="${v}" aria-label="${esc(n.replace('’',"'"))}. ${esc(d)}.${p?' Pays '+p[0]+' '+p[1].toLowerCase()+'.':''}${st?' '+esc(st)+'.':''}"><span class="t2-gi">${i}</span><span class="t2-tx"><b>${n}${st?`<em class="t2-st on">${esc(st)}</em>`:''}</b><small>${d}</small></span>${p?`<span class="t2-pay"><b>${p[0][0]==='+'?cn:''}${p[0]}</b><i>${p[1]}</i></span>`:''}${t2ic('chev',2.2).replace('<svg ','<svg class="t2-cv" ')}</button></li>`}).join('')}</ol>`}

function viewLeague(){
  /* v490: another section's weekly file is fetched the first time it is picked; once it is in, everything below runs on its players */
  const xs=UI.psec!=='ALL'&&UI.psec!==HOME_SEC&&SECTIONS[UI.psec]?UI.psec:'',xr=xs?!!secPl(xs):false,xst=xs?secState(xs):'';
  if(UI.psec==='ALL'&&UI.stab==='players')Object.keys(SECTIONS).forEach(id=>{if(id!==HOME_SEC&&secSt(id)===curSt('ALL'))secPl(id)});   /* v497: All = every section's players */
  const pl0=players();
  const schools=[...new Set((xr?vpl():UI.psec==='ALL'?allPl():pl0.filter(p=>secOfPlayer(p)===UI.psec)).map(p=>p.school))].filter(Boolean).sort();
  if(xr&&UI.grade&&!SECP[xs].hasGr)UI.grade=0;
  if(xr&&UI.pos==='TE'&&!SECP[xs].hasTE)UI.pos='ALL';
  if(xr&&secTot(xs)){UI.scope='season';if(UI.rank==='prev')UI.rank='total'}
  const fN=(UI.scope!=='season'?1:0)+(UI.school!=='ALL'?1:0)+(UI.grade?1:0);
  /* step 2: the section picker (state map, then that state's sections) opens in a sheet from the pill */
  const sheet=UI.t2a==='psec'?t2Sheet('psec',UI.stMap?'':stSecDD('psec',(()=>{const L=[['ALL','All sections']].concat(Object.values(SECTIONS).map(x=>[x.id,x.name])),m=mySec();return ME&&ME.uid&&myProfile()&&SECTIONS[m]?[L[0],L.find(x=>x[0]===m),...L.slice(1).filter(x=>x[0]!==m)]:L})(),UI.psec)):'';
  const bar=t2Bar([['players','Rankings'],['stats','Stats'],['overall','Deep Stats']],'stTab',UI.stab,t2Pill('psec'));
  const secId=UI.psec==='ALL'?(curSt('ALL')===secSt(HOME_SEC)?HOME_SEC:'*'+curSt('ALL')):UI.psec;
  if(UI.stab==='overall')return `<div class="head"><h2>Deep Stats</h2><p>${esc(secFullNm(secId))}: teams, scoring and the biggest games.</p></div>${bar}${sbOverall(secId)}${sheet}`;
  if(UI.stab==='stats')return `<div class="head"><h2>Stats</h2><p>${secId===HOME_SEC?'Leaders, hot streaks and top teams.':esc(secFullNm(secId))+': leaders by position and top teams.'}</p></div>${bar}${secId===HOME_SEC||xr?(xr?hotHTML(xs,true):'')+statsHTML():xst==='loading'?secLoad('Crunching the stats',secId):sbSecStats(secId)}${sheet}`;
  if(xs&&!xr&&xst==='loading')return `<div class="head"><h2>Players</h2><p>${esc(SECTIONS[xs].full)}, ranked by fantasy points.</p></div>${bar}${secLoad('Rounding up players',xs)}${sheet}`;
  if(xs&&!xr)return `<div class="head"><h2>Players</h2><p>${esc(SECTIONS[UI.psec].full)}, ranked by fantasy points.</p></div>${bar}${sbPlayersHTML(UI.psec)}${sheet}`;
  const sr=!!(UI.srch||UI.q.trim());
  return `<div class="head"><h2>Players</h2><p>${UI.psec==="ALL"?"Every player in "+esc(STATES[curSt('ALL')])+", ranked by fantasy points."+(allLoading()?" Loading "+allLoading()+" more "+(allLoading()===1?"section":"sections")+"…":""):esc(SECTIONS[UI.psec].full)+", ranked by fantasy points."}</p></div>
  <div class="t2 t2-pl">${bar}
  <div class="t2-flt"><div class="t2-pos" role="group" aria-label="Position">${FILTERS.filter(x=>!xr||x!=='TE'||SECP[xs].hasTE).map(x=>`<button type="button" data-act="pos" data-v="${x}" aria-pressed="${UI.pos===x}">${FLABEL[x]||x}</button>`).join('')}</div><button type="button" class="t2-ib" data-act="t2srch" aria-expanded="${sr}" aria-label="Search and filters">${t2ic('search')}${fN?`<b>${fN}</b>`:''}</button></div>
  <div class="tools lite t2-tools"${sr?'':' hidden'}>
    <div class="sb"><span class="sw"><input id="q" type="search" placeholder="Search players or schools" aria-label="Search players" value="${esc(UI.q)}"></span>
      <button type="button" class="fbtn" data-act="ftoggle" aria-expanded="${!!UI.fOpen}">Filters${fN?`<b>${fN}</b>`:''}</button></div>
    <div class="fpanel" ${UI.fOpen?'':'hidden'}>
      ${xr&&secTot(xs)?'':scopeSel('scope1',UI.rank==='prev')}
      <label class="fld"><span>School</span><select id="school" data-act="school"><option value="ALL">All schools</option>${schools.map(s=>`<option ${UI.school===s?'selected':''}>${esc(s)}</option>`).join('')}</select></label>
      <label class="fld" ${xr&&!SECP[xs].hasGr?'hidden':''}><span>Grade</span><select id="grade" data-act="grade"><option value="0">All grades</option>${[1,2,3,4].map(g=>`<option value="${g}" ${UI.grade===g?'selected':''}>${GRN[g]}</option>`).join('')}</select></label>
    </div>
  </div>
  <div class="st-grid">
    <div class="lb" id="lb-list">${listHTML()}</div>
    <aside class="st-side t2-pw" id="hot-slot" ${UI.q.trim()?'hidden':''}>${hotHTML()}</aside>
  </div></div>
  ${compareHTML()}${leadersHTML([])}${t2CBar()}${sheet}`;
}
/* ---------- compare two players side by side (bottom of Stats) ---------- */
UI.cmp=[null,null];
function cmpSearch(q){
  q=q.trim().toLowerCase();if(q.length<2)return[];
  return vpl().filter(p=>p.mp&&(p.name.toLowerCase().includes(q)||p.school.toLowerCase().includes(q))).map(p=>({p,v:agg(p,'season').v}))
    .sort((a,b)=>b.v-a.v).slice(0,8);
}
const cmpResHTML=(s,list)=>list.map(x=>`<li><button type="button" data-act="cmpPick" data-s="${s}" data-id="${esc(x.p.key)}">${av(x.p.name,x.p.school,30)}<span class="lt">${T10W(x.p,`<b>${esc(x.p.name)}</b>`)}<i>${pb(x.p.pos,x.p.sub,x.p.est)}${gtag(x.p)}<span>${esc(x.p.school)}</span></i></span><span class="pv"><b>${f1(x.v)}</b><small>pts</small></span></button></li>`).join('')||'<li class="hint">No players found</li>';
function compareHTML(){
  const P=UI.cmp.map(k=>k?pByKey(k):null),both=P[0]&&P[1];
  let lead=-1,wins=[0,0];
  const spinNow=s=>UI.cmpNew===s&&UI.cmpPh==='spin';
  const reelHTML=p=>{const items=[...(UI.cmpReel||[]).map(k=>pByKey(k)).filter(Boolean),p];
    return `<div class="cmp-reelwin"><div class="cmp-reel" style="--n:${items.length}">${items.map(q=>`<div class="cmp-ri">${av(q.name,q.school,58)}<b>${esc(q.name)}</b></div>`).join('')}</div></div>`};
  const slot=s=>{const p=P[s];return p&&spinNow(s)
    ?`<div class="cmp-pl cmp-spin" style="--ac:${s?'#FF9F1C':'#2F6BFF'}">${reelHTML(p)}<small class="muted">Picking a player…</small></div>`
    :p
    ?`<div class="cmp-pl ${both&&lead===s?'ahead':''} ${UI.cmpNew===s?'cmp-in':''}" style="--ac:${s?'#FF9F1C':'#2F6BFF'}">${both&&lead===s?'<span class="cmp-crown">Leads</span>':''}<span class="cmp-ring"></span><div class="cmp-av">${av(p.name,p.school,64)}</div>${T10W(p,`<b>${esc(p.name)}</b>`)}<div class="cmp-sub">${pb(p.pos,p.sub,p.est)}${gtag(p)}</div><small class="muted">${slogo(p.school)}${esc(p.school)}</small><button class="btn sm ghost" data-act="cmpClear" data-s="${s}">Change</button></div>`
    :`<div class="cmp-pl empty ${UI.cmpNew===s?'cmp-out':''}"><label class="fld"><span>Player ${s+1}</span><input id="cmp-q${s}" type="search" placeholder="Search a player or school" autocomplete="off"></label><ul class="cmp-res" id="cmp-r${s}"></ul></div>`};
  let body='',stage='';
  if(both){
    const all=vpl().filter(p=>p.mp).map(p=>({p,v:agg(p,'season').v})).filter(x=>agg(x.p,'season').n>0).sort((a,b)=>b.v-a.v);
    const rk=p=>{const i=all.findIndex(x=>x.p.key===p.key),pos=all.filter(x=>x.p.pos===p.pos),j=pos.findIndex(x=>x.p.key===p.key);return{all:i<0?null:i+1,pos:j<0?null:j+1,np:pos.length}};
    const A=P.map(p=>agg(p,'season')),R=P.map(rk);
    const last=P.map(p=>{const l=lastAgg(p);return l.n?{v:l.v,w:l.w}:null});
    const row=(label,a,b,fmt,low,noBar,cnt)=>{const f=fmt||(v=>v==null?'-':String(v));const win=a==null||b==null||a===b?-1:((a>b)!==!!low?0:1);
      if(cnt!==false&&win>=0)wins[win]++;
      const m=Math.max(Math.abs(a||0),Math.abs(b||0));
      const bar=noBar||!m?'':`<div class="cmp-bar"><span class="l"><i class="${win===0?'win':''}" style="width:${Math.round(Math.abs(a||0)/m*100)}%"></i></span><span class="r"><i class="${win===1?'win':''}" style="width:${Math.round(Math.abs(b||0)/m*100)}%"></i></span></div>`;
      return `<div class="cmp-row"><b class="${win===0?'win':''}">${f(a)}</b><span>${label}</span><b class="${win===1?'win':''}">${f(b)}</b>${bar}</div>`};
    const rows=[row('Fantasy points',A[0].v,A[1].v,f1),row('Games',A[0].n,A[1].n,null,false,false,false),row('Points per game',A[0].n?A[0].v/A[0].n:null,A[1].n?A[1].v/A[1].n:null,v=>v==null?'-':f1(v)),
      row('Last game',last[0]&&last[0].v,last[1]&&last[1].v,v=>v==null?'-':f1(v)),
      row('Section rank',R[0].all,R[1].all,v=>v==null?'-':'#'+v,true,true),
      row(P[0].pos===P[1].pos?'Rank at '+P[0].pos:'Rank at position',R[0].pos,R[1].pos,v=>v==null?'-':'#'+v,true,true)].join('');
    const keys=[...new Set([...FIELDS[P[0].pos],...FIELDS[P[1].pos]])].filter(k=>(A[0].s[k]||0)||(A[1].s[k]||0));
    const stats=keys.map(k=>row(LABEL[k],A[0].s[k]||0,A[1].s[k]||0,null,k==='int'||k==='fumLost')).join('');
    const wks=Array.from({length:CURW()},(_,i)=>i+1).filter(w=>P.some(p=>p.games[w-1]));
    const wk=wks.map(w=>row(WKL(w),P[0].games[w-1]?pts(P[0].games[w-1].stat):null,P[1].games[w-1]?pts(P[1].games[w-1].stat):null,v=>v==null?'-':f1(v),false,false,false)).join('');
    const tot=wins[0]+wins[1];lead=wins[0]!==wins[1]?(wins[0]>wins[1]?0:1):(A[0].v===A[1].v?-1:A[0].v>A[1].v?0:1);
    const sum=tot?`<div class="cmp-sum"><b>${wins[0]}</b><span>${wins[0]===wins[1]?'Dead even across '+tot+' categories':esc((wins[0]>wins[1]?P[0]:P[1]).name.split(' ')[0])+' wins more categories'}</span><b>${wins[1]}</b></div>`:'';
    const fighter=s=>{const p=P[s],a=A[s],g=a.n?a.v/a.n:0,sp=spinNow(s);
      return `<div class="cmp-f ${lead===s?'ahead':''} ${UI.cmpNew===s&&UI.cmpPh==='land'?'cmp-in':''} ${sp?'spinning':''}" style="--ac:${s?'#FF9F1C':'#2F6BFF'}">${lead===s&&!sp?'<span class="cmp-crown">Leads</span>':''}<span class="cmp-ring"></span>
        <div class="cmp-fav">${sp?reelHTML(p):`<div class="cmp-av">${av(p.name,p.school,76)}</div>`}</div>
        <div class="cmp-fm">${T10W(p,`<b class="cmp-fn">${esc(p.name)}</b>`)}<div class="cmp-sub">${pb(p.pos,p.sub,p.est)}${gtag(p)}</div><small class="muted cmp-fs">${slogo(p.school)}${esc(p.school)}</small></div>
        <div class="cmp-big"><div><b>${f1(a.v)}</b><small>Fantasy pts</small></div><div><b>${f1(g)}</b><small>Per game</small></div></div>
        <button class="btn sm ghost" data-act="cmpClear" data-s="${s}">Change</button></div>`};
    stage=`<div class="cmp-stage">${fighter(0)}<span class="cmp-vs live"><b>VS</b></span>${fighter(1)}</div>`;
    const wait=spinNow(0)||spinNow(1);
    body=`<div class="cmp-body ${wait?'wait':'show'}">${sum}<div class="cmp-rows">${rows}</div>${stats?`<h4 class="cmp-h">Season stats</h4><div class="cmp-rows">${stats}</div>`:''}${wk?`<h4 class="cmp-h">Points by week</h4><div class="cmp-rows">${wk}</div>`:''}</div>`;
  }
  return `<section class="card cmp-card" id="compare"><div class="qh"><h3>Compare players</h3>${P[0]||P[1]?'<button class="btn sm ghost" data-act="cmpReset">Clear</button>':''}</div>
    <p class="muted">Pick any two players to see their season side by side. The higher number in each row is highlighted.</p>
    ${both?stage:`<div class="cmp-top">${slot(0)}<span class="cmp-vs"><b>VS</b></span>${slot(1)}</div>`}${body}</section>`;
}

/* ---------- lineup groups with weekly matchups ---------- */
function standingsOf(g){
  const rec=records(g),po=poOn(g);
  return Object.keys(g.members).map(uid=>({uid,rec:rec[uid],t:slotPts(g.id,uid,UI.scope),wk:lineupWeek(g.id,uid,CURW())}))
    .sort((a,b)=>(b.rec.w-a.rec.w)||(b.rec.t-a.rec.t)||(po?(b.rec.pf-a.rec.pf):0)||(b.t-a.t)||(a.uid<b.uid?-1:1));
}
/* ---------- v322 (owner): football fantasy playoffs ----------
   Regular season = the weeks from the league's start through week 9. Then a single-elimination playoff that ends in week 12, the
   first round of the real San Diego playoffs: quarterfinals week 10, semifinals week 11, championship week 12.
   13 or fewer teams: top 6 (seeds 1-2 get a first-round bye). 14 or more: top 8, no byes. Smaller leagues: 4 teams (4-5 players) or 2 (2-3).
   A matchup is only decided once every player in both lineups has a stat line (or is known not to have played); a tie goes to the higher seed.
   Needs a league that started by week 7 (three regular-season weeks); newer leagues keep the old round-robin standings. Basketball: off. */
const LG_PO=true,PO_W0=10,PO_F=12,PO_MINSTART=7;
const poSize=m=>m>=14?8:m>=6?6:m>=4?4:m>=2?2:0;
const PO_SPEC={
  8:[[[1,8],[4,5],[2,7],[3,6]],[['W0.0','W0.1'],['W0.2','W0.3']],[['W1.0','W1.1']]],
  6:[[[3,6],[4,5]],[[1,'W0.1'],[2,'W0.0']],[['W1.0','W1.1']]],
  4:[[[1,4],[2,3]],[['W0.0','W0.1']]],
  2:[[[1,2]]]};
const poOn=g=>!!(LG_PO&&g&&g.members&&Object.keys(g.members).length>=2&&startWeek(g)<=PO_MINSTART);
/* has this player's week finished for scoring: his team's game is final and he has a line (or his team has a real box score without him = did not play); no game that week counts as in */
function lgPlIn(p,w){if(!p)return true;
  const gs=(GAMES&&GAMES.games)||[];if(!gs.some(x=>x.w===w))return false;
  const gm=gs.find(x=>x.w===w&&(x.h===p.school||x.a===p.school));if(!gm)return true;
  if(!gDone(gm))return false;
  return !!(p.games&&p.games[w-1])||(fcBox(w)[p.school]||0)>=3}
function lgReady(g,uid,w){const ro=lineupAt(g.id,uid,w);return slotsFor(g.id).every(s=>lgPlIn(pByKey(ro[s.k]),w))}
let _poC={};
function poBuild(g){if(!poOn(g))return null;
  const cw=CURW(),ck=g.id+'|'+_rev+'|'+cw+'|'+Object.keys(g.members).length;if(_poC[ck])return _poC[ck];
  if(Object.keys(_poC).length>40)_poC={};
  const ids=Object.keys(g.members),q=poSize(ids.length),rec=records(g);
  const rank=ids.slice().sort((a,b)=>(rec[b].w-rec[a].w)||(rec[b].t-rec[a].t)||(rec[b].pf-rec[a].pf)||(a<b?-1:1));
  const seeds=rank.slice(0,q),sd=u=>seeds.indexOf(u)+1;
  const locked=cw>PO_W0-1&&ids.every(u=>lgReady(g,u,PO_W0-1));
  const spec=PO_SPEC[q],R=spec.length,win={},rounds=[];
  spec.forEach((gs,ri)=>{const w=PO_F-(R-1-ri);
    const games=gs.map((pr,gi)=>{const res=x=>typeof x==='number'?seeds[x-1]:(win[x]||null),a=res(pr[0]),b=res(pr[1]);
      const gm={id:ri+'.'+gi,w,a,b,round:ri};
      if(a&&b&&locked&&w<=cw){gm.sa=lineupWeek(g.id,a,w);gm.sb=lineupWeek(g.id,b,w);gm.ready=lgReady(g,a,w)&&lgReady(g,b,w);
        if(gm.ready){gm.done=true;gm.win=gm.sa>gm.sb?a:gm.sb>gm.sa?b:(sd(a)<sd(b)?a:b);gm.tie=gm.sa===gm.sb;win['W'+gm.id]=gm.win}}
      return gm});
    rounds.push({w,n:ri===R-1?'Championship':ri===R-2?'Semifinals':'Quarterfinals',games})});
  const inR1=new Set();(spec[0]||[]).forEach(pr=>pr.forEach(x=>{if(typeof x==='number')inR1.add(x)}));
  const byes=q===6?seeds.filter((u,i)=>!inR1.has(i+1)):[];
  const fin=rounds[R-1].games[0],out={q,seeds,rounds,byes,locked,rank,rec,champion:fin&&fin.done?fin.win:null,sd};
  return _poC[ck]=out}
/* games of one week for a league: the round-robin matchups, or the playoff games from week 10 on (only pairs that are known) */
function lgPairs(g,w){const po=poBuild(g);
  if(po&&w>=PO_W0){const out=[];po.rounds.filter(r=>r.w===w).forEach(r=>r.games.forEach(x=>{if(x.a&&x.b)out.push([x.a,x.b])}));if(w===PO_W0)po.byes.forEach(u=>out.push([u,null]));return out}
  return pairings(Object.keys(g.members).sort(),w)}
/* the playoff game one member plays in a given week, or null */
const poGameOf=(po,uid,w)=>{if(!po)return null;for(const r of po.rounds)if(r.w===w)for(const x of r.games)if(x.a===uid||x.b===uid)return x;return null};
function poHTML(g){const po=poBuild(g);if(!po)return '';
  const cw=CURW(),nm2=u=>u?nmC(u,esc(u===ME.uid?'You':nm(u))):'<span class="muted">TBD</span>',tag=u=>u?`<em class="po-sd">${po.sd(u)}</em>`:'';
  const rule=`Top ${po.q} after week ${PO_W0-1}${po.byes.length?`, seeds 1-${po.byes.length} get a bye`:''}. ${po.rounds.map(r=>r.n+' week '+r.w).join(', ')}. A matchup counts once every player in both lineups has stats; a tie goes to the higher seed.`;
  const pill=po.champion?'<span class="pill final">Champion crowned</span>':cw>=PO_W0?'<span class="pill live">Live</span>':`<span class="pill">Starts week ${PO_W0}</span>`;
  const seedsRow=`<div class="po-seeds">${po.seeds.map((u,i)=>`<span class="po-s ${u===ME.uid?'me':''}"><b>${i+1}</b>${esc(u===ME.uid?'You':nm(u))}${po.byes.includes(u)?'<small>BYE</small>':''}</span>`).join('')}</div>`;
  const rnd=r=>`<div class="po-rd"><h4>${r.n} <small class="muted">Week ${r.w}</small></h4>${r.games.map(x=>{
      const st=x.done?'':x.a&&x.b&&po.locked&&r.w<=cw?'<small class="po-w">Waiting for stats</small>':x.a&&x.b&&po.locked?'<small class="po-w">Not played yet</small>':'';
      const sc=x.sa!=null?`<span class="sc">${f1(x.sa)} – ${f1(x.sb)}</span>`:'<span class="sc">vs</span>';
      return `<div class="po-g ${(x.a===ME.uid||x.b===ME.uid)?'me':''}"><span class="${x.done&&x.win===x.a?'win':''}">${tag(x.a)}${nm2(x.a)}</span>${sc}<span class="${x.done&&x.win===x.b?'win':''}">${tag(x.b)}${nm2(x.b)}</span>${st}</div>`}).join('')}</div>`;
  const byeRow=po.byes.length?`<p class="muted po-by">First-round bye: ${po.byes.map(u=>esc(u===ME.uid?'You':nm(u))).join(', ')}.</p>`:'';
  return `<section class="card po-card"><div class="qh"><h3>Playoffs</h3>${pill}</div>
    ${po.champion?`<div class="po-champ"><span class="lbl">League champion</span><b>${nmC(po.champion,esc(po.champion===ME.uid?'You':nm(po.champion)))}</b></div>`:''}
    <p class="muted">${esc(rule)}</p>
    ${po.locked?'':`<p class="po-proj muted">${cw>=PO_W0?'Seeds lock when every week '+(PO_W0-1)+' lineup has its stats.':'Projected seeds, they can still change.'}</p>`}
    ${seedsRow}${byeRow}${po.rounds.map(rnd).join('')}</section>`}
