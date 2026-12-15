const t2Where=()=>UI.school!=='ALL'?'at '+UI.school:'in '+(UI.psec==='ALL'?STATES[curSt('ALL')]:SECTIONS[UI.psec]?SECTIONS[UI.psec].name:'the section');
/* v974 (owner): Players tab gets its tags back: champion ring (CHRING), Player of the Week chip, the card's overall (ovrOf; none when a player has no overall, e.g. 6/8/9-man),
   a green mark on the 5 'On the rise' players (the same 5 as the Stats tab), metal colours on ranks 1-3 */
const t2Ov=p=>{const o=UI.rank==='ovr'?0:ovrOf(p.key);return o?`<em class="t2-ov${o>=99?' club':''}" title="Overall ${o}">${o}<i>OVR</i></em>`:''};
const t2Pw=p=>{const r=potwRank(p);return r?`<em class="t2-potw${r===1?' g':''}" title="Player of the Week${r>1?' (#'+r+')':''}">POTW</em>`:''};
let _t2R=null;
const t2Up=p=>{if(UI.scope!=='season'||UI.rank==='ovr'||secTot(vsec()))return '';const D=sxData();if(!_t2R||_t2R.d!==D)_t2R={d:D,s:new Set([...D.form].sort((a,b)=>b.d-a.d).filter(x=>x.d>0).slice(0,5).map(x=>x.p.key))};
  return _t2R.s.has(p.key)?'<i class="t2-up" role="img" aria-label="On the rise" title="On the rise: last 3 games above his earlier average"><svg viewBox="0 0 12 12"><path d="M6 2.2l4.2 6.3H1.8z"/></svg></i>':''};
/* Dec 13 (owner): the top 4 are signed trading cards (gold, silver, bronze frame): overall, signature, school stamp, the latest opponent, trend, fantasy pts + the 2 biggest season stats, and a POTW / found badge (card #N has N copies in packs). The list below still starts at #1. */
const T2SAB={passYd:'P YDS',passTD:'P TD',rushYd:'R YDS',rushTD:'R TD',rec:'REC',recYd:'YDS',recTD:'TD',tkl:'TKL',sack:'SACK',dInt:'INT',tfl:'TFL',pbu:'PBU',fgm:'FG',xpm:'XP',reb:'REB',ast:'AST',stl:'STL',blk:'BLK',tpm:'3PM'},T2MT=['g','s','b','p'],T2INK=['#FFC23D','#E6ECF6','#E89A5E','#9FC2FF'];
/* owner Dec 13: card #N has N copies in packs across the whole app; the badge counts how many have been pulled. Pull counts aren't tracked yet, so 0 until packs drop them. */
const t2Found=(p,i)=>Math.min(i+1,+((window.T2FOUND||{})[p.key])||0);
function t2Opp(sc){try{const gs=((GAMES&&GAMES.games)||[]).filter(g=>g.h===sc||g.a===sc).sort((a,b)=>a.d<b.d?-1:1),d=gs.filter(gDone),g=d[d.length-1]||gs[0];return g?String(g.h===sc?g.a:g.h).replace(/\s+High( School)?$/i,''):''}catch(_){return''}}
function t2Stk(im){const s=im.getAttribute('src'),d=im.nextElementSibling;if(!d)return;let R=VBCUT[s];if(R===undefined){try{R=vbCutPx(im)}catch(_){R=null}VBCUT[s]=R}
  if(R&&R.u){d.style.webkitMaskImage=d.style.maskImage='url('+R.u+')';d.classList.add('on')}else{d.style.backgroundImage='url('+s+')';d.classList.add('raw')}}
/* one card for both player sources: o={rank,name,school,pos,ovr,val,lab,S (season totals by stat key),dl (last game vs average),opp,potw,found,attrs (tap target)} */
const t2CardH=(o,i)=>{const c=schCol(o.school)||[t2PC({pos:o.pos}),'#EEF3FB'],u=logoFor(o.school),n=String(o.name),k=n.lastIndexOf(' '),S=o.S||{},ink=T2INK[i];
  const top=Object.keys(S).filter(q=>T2SAB[q]&&S[q]>0).sort((a,b)=>Math.abs(S[b]*(PTS[b]||1))-Math.abs(S[a]*(PTS[a]||1))).slice(0,2);
  const bd=o.potw?`<em class="t2c-bd potw"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h8v3a4 4 0 0 1-8 0zM7 9.5h2v2.5H7zM5 13.5h6V15H5zM4 3H1.5a2.5 2.5 0 0 0 2.5 3M12 3h2.5A2.5 2.5 0 0 1 12 6" fill="currentColor"/></svg>POTW</em>`:`<em class="t2c-bd" title="${i+1} of this card exist in packs across Varsity">${o.found||0}/${i+1} found</em>`;
  const stamp=u?`<span class="t2c-st" aria-hidden="true" style="--ink:${ink}"><svg viewBox="0 0 100 100"><defs><path id="t2rp${i}" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0"/></defs><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="43.5" class="t"/><circle cx="50" cy="50" r="29" class="m"/><text><textPath href="#t2rp${i}">${esc(String(o.school).toUpperCase())} ★ VARSITY ★ WEEK ${CURW()} ★</textPath></text></svg><img src="${u}" alt="" hidden onload="t2Stk(this)"><i></i></span>`:'';
  return `<button type="button" class="t2c ${T2MT[i]}" style="--c1:${esc(c[0])}" ${o.attrs} aria-label="#${o.rank} ${esc(n)}, ${esc(o.school||'')}, ${o.val} ${esc(o.lab)}"><span class="t2c-in">
    <span class="t2c-jn" aria-hidden="true">${o.rank}</span>${stamp}
    <span class="t2c-ov">${o.ovr?`<b>${o.ovr}</b><small>OVR</small>`:`<b>#${o.rank}</b>`}<i>${esc(o.pos||'')}</i></span>
    <span class="t2c-sig" aria-hidden="true"${n.length>13?` style="font-size:${n.length>17?18:21}px"`:''}>${esc(n)}</span>${bd}
    <span class="t2c-pl"><b class="t2c-nm">${esc(k>0?n.slice(0,k):n)}${k>0?'<br>'+esc(n.slice(k+1)):''}</b>
      <span class="t2c-sc">${VCK(o.name,o.school)}<span class="h">${esc(o.school||'')}</span>${o.opp?`<span class="vs">vs ${esc(o.opp)}${o.dl>0.05?`<em class="up">▲ ${f1(o.dl)}</em>`:''}</span>`:''}</span>
      <span class="t2c-sr"><span><b>${o.val}</b><small>${o.short||'FPTS'}</small></span>${top.map(q=>`<span><b>${S[q]>=1000?(Math.round(S[q]/100)/10)+'K':Math.round(S[q]*10)/10}</b><small>${T2SAB[q]}</small></span>`).join('')}</span></span></span></button>`};
const t2Card=(x,i)=>{const p=x.p,G=(p.games||[]).filter(g=>g&&g.stat),S={},v=G.map(g=>pts(g.stat));
  G.forEach(g=>{for(const q in g.stat)if(T2SAB[q])S[q]=(S[q]||0)+(+g.stat[q]||0)});
  return t2CardH({rank:x.rank,name:p.name,school:p.school,pos:p.sub||p.pos,ovr:ovrOf(p.key),val:t2V(x),lab:t2Lab(),short:UI.rank==='ovr'?'OVR':'FPTS',S,
    dl:v.length>1?v[v.length-1]-v.slice(0,-1).reduce((a,b)=>a+b,0)/(v.length-1):0,opp:t2Opp(p.school),potw:i===0&&potwRank(p)===1,found:t2Found(p,i),attrs:`data-act="player" data-id="${esc(p.key)}"`},i)};
/* every other section (MaxPreps season totals): same cards, from the section's players.json row */
const t2SbCard=(x,i)=>{const r=x.r,q=secFind(sbSecNow(),r[0],r[1],r[2]);
  return t2CardH({rank:x.rank,name:r[0],school:r[1],pos:r[2],ovr:q?ovrOf(q.key):0,val:f1(r[4]),lab:'fantasy pts',S:x.s,dl:0,opp:'',potw:false,found:0,attrs:`data-act="sbplayer" data-i="${x.gi}"`},i)};
const t2Hero=L=>`<div class="t2c-row">${L.slice(0,4).map(t2Card).join('')}</div>`;
const t2Row=x=>{const p=x.p,on=UI.cmp.includes(p.key);return `<li class="t2-r"><button type="button" class="t2-rm" data-act="player" data-id="${esc(p.key)}"><span class="t2-rk${x.rank<4?' m'+x.rank:x.rank>999?' k4':''}">${x.rank}</span><span class="t2-nm"><b><span>${esc(p.name)}</span>${VCK(p.name,p.school)}${CHRING(p)}${t2Pw(p)}</b><small>${pb(p.pos,p.sub,p.est)}${t2Ov(p)}<i>${esc(p.school||'')}</i>${injTag(p)}</small></span><span class="t2-pt"><span class="v">${t2Up(p)}${t2V(x)}</span><small>${t2Lab()}</small></span></button><button type="button" class="t2-cmp" data-act="t2cmp" data-id="${esc(p.key)}" aria-pressed="${on}" aria-label="${on?'Take '+esc(p.name)+' out of compare':'Compare '+esc(p.name)}"><i>${t2ic(on?'check':'plus',2.4)}</i></button></li>`};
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
  const l=im.parentNode;if(!l)return;l.className=l.className.replace(' ld','')+vbCutCls(R);if(R&&R.u)im.src=R.u}
function t2VsTeam(n,cl,q){const u=n&&logoFor(n),c=n&&schCol(n)||cl,nm=String(n||'').replace(/\s+High( School)?$/i,''),R=u?(VBSOFT.has(n)?null:VBCUT[u]):undefined,k=R!==undefined;
  return `<div class="tm"><span class="lg${q?' q':u?(k?vbCutCls(R):' ld'):' nl'}"${c?` style="--m1:${esc(c[0])};--m2:${esc(c[1]||'#EEF3FB')}"`:''}>${u?`<img src="${k&&R&&R.u||u}" alt="" width="80" height="80" decoding="async"${k?' data-k="1"':' onload="vbCut(this)"'} onerror="this.parentNode.classList.add('nl');this.remove()">`:''}<i class="mn">${q?'?':esc(vbMono(n))}</i></span><b>${esc(q?'Your team':nm)}</b></div>`}
/* owner Dec 8: the Bowl card is the matchup on a field (your school vs the next opponent), each side's team OVR, and your record. No explanation text.
   Team = open Bowl season > the Bowl's picked school > profile school > Carlsbad (the Bowl's own default). OVR = average of the 18 best players, like the Bowl's TEAM OVR. */
const T2POS=['QB','RB','WR','TE','K','DEF'];
function t2Ovr(sc,cards){try{let a;if(cards){a=vbRoster().pool.map(r=>r.o)}else{if(!sc)return 0;a=players().filter(p=>p&&p.school===sc&&T2POS.includes(p.pos)).map(p=>ovrOf(p.key)||0).filter(Boolean)}
  if(a.length<9)return 0;a.sort((x,y)=>y-x);a=a.slice(0,18);return Math.round(a.reduce((x,y)=>x+y,0)/a.length)}catch(_){return 0}}
function t2Bowl(){const r=vbRec(),s=vbSeason();let cf={};try{cf=JSON.parse(localStorage.getItem('vs-vb-cfg')||'{}')||{}}catch(_){}
  const me=(myProfile()||{}).school||'',cards=s?s.team==='':cf.mode==='cards',tm=s?(s.team||cf.cardSchool||me):(cf.mode==='school'&&cf.school)||me||'Carlsbad';
  const op=s?s.opp:vbOpener(tm),oc=s&&s.oc,tag=s?(s.bye?'Bye week':s.po?'Playoffs':'Game '+s.g)+(s.opp?' · '+(s.home?'Home':'Away'):''):'Opener';
  const ca=tm&&schCol(tm),cb=op&&schCol(op)||oc;
  const oa=t2Ovr(tm,cards),ob=op?t2Ovr(op):0,ov=n=>`<span class="ov${n?'':' nil'}"${n?'':' aria-hidden="true"'}><small>OVR</small>${n||'—'}</span>`;
  const w=s?s.w:r.w||0,l=s?s.l:r.l||0,t=s?0:r.t||0,rec=w+'-'+l+(t?'-'+t:''),lbl=(tm||'Your team')+(op?' vs '+op:'')+', '+tag;
  return `<section class="t2-bowl" style="--ca:${ca?esc(ca[0]):'#1D9BF0'};--cb:${cb?esc(cb[0]):'var(--tint)'}"><span class="ar" aria-hidden="true"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="9.6" ry="5.4" transform="rotate(-38 12 12)"/><path d="M9.2 14.8l5.6-5.6M10.2 11.2l2.6 2.6M12 9.4l2.6 2.6"/></svg></span>
    <div class="t2-bsb"><h3>Varsity Bowl</h3><span class="ft"><span class="rc"><small>${s?'Season':'Record'}</small>${esc(rec)}</span><small>${esc(tag)}</small></span></div>
    <div class="t2-vs" role="img" aria-label="${esc(lbl)}${oa?', team overall '+oa:''}">${t2VsTeam(tm).replace('</b></div>','</b>'+ov(oa)+'</div>')}<span class="v">VS</span>${op?t2VsTeam(op,oc).replace('</b></div>','</b>'+ov(ob)+'</div>'):t2VsTeam('',null,1).replace('Your team','Any school')}</div>
    <button type="button" class="t2-go" data-act="vbOpen">${s?'Continue season':'Play'}</button></section>`}
function t2Hoops(){return `<section class="t2-bowl t2-hp" style="--ca:#E65B28;--cb:var(--tint)"><span class="ar" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.8 5.6c3.2 3.4 3.2 9.4 0 12.8M18.2 5.6c-3.2 3.4-3.2 9.4 0 12.8"/></svg></span><div class="t2-bsb"><h3>1-on-1 Hoops</h3><span class="ft"><small>One-on-one against another player</small></span></div><button type="button" class="t2-go" data-act="mtab" data-v="hb">Play</button></section>`}
/* owner Dec 8: Earn tokens is a game menu, not a list of text. Player Props leads (a real line you can pick right here), then Pick 'em, then the four daily boards as tiles. */
function t2Feat(){const bb=FG_SPORT==='bb',my=ME.uid?propsOf(ME.uid):{};let L=[];try{L=propCands().filter(x=>!started(x.game)&&!my[x.id])}catch(_){}
  if(L.length){const w0=Math.min(...L.map(x=>bb?Date.parse(x.game.d):x.w)),own=new Set(ME.uid?Object.keys(cardsOf(ME.uid)):[]);
    const c=L.filter(x=>(bb?Date.parse(x.game.d):x.w)===w0).sort((a,b)=>((potwRank(pByKey(b.k))?4-potwRank(pByKey(b.k)):0)-(potwRank(pByKey(a.k))?4-potwRank(pByKey(a.k)):0))||(own.has('pc:'+b.k)-own.has('pc:'+a.k))||((PP_MK[b.m].y||0)-(PP_MK[a.m].y||0))||b.mean/PP_MK[b.m].min-a.mean/PP_MK[a.m].min)[0];
    return c?{x:c,n:L.length}:null}
  return null}
/* no open lines (football offseason): the hero still shows a real player, his biggest stat from his latest game, and when lines come back */
/* owner Dec 14: the tile features the hottest player of the week in your section (its Player of the Week) and his last 5 games */
function t2Star(){try{const sec=mySec(),away=sec!==HOME_SEC;if(away&&!SECP[sec]){secPl(sec);return null}
  const all=away?SECP[sec].list:players(),top=weekTop(away?sec:''),sum=p=>(p.games||[]).reduce((a,g)=>a+(g&&g.stat?pts(g.stat):0),0);
  const p=top.list.length?top.list[0].p:all.slice().sort((a,b)=>sum(b)-sum(a))[0];if(!p)return null;
  const G=p.games||[];let i=(top.w||G.length)-1;while(i>=0&&!(G[i]&&G[i].stat))i--;if(i<0)return null;
  let B=null;Object.entries(PP_MK).forEach(([m,M])=>{if(!M.y||M.off||(M.pos&&!M.pos.includes(p.pos)))return;const v=+M.f(G[i].stat)||0;if(v>0&&(!B||v/M.min>B.r))B={m,v,r:v/M.min}});
  if(!B)return null;const M=PP_MK[B.m],h=[];G.forEach((g,k)=>{if(k<=i&&g&&g.stat)h.push({v:+M.f(g.stat)||0,w:k+1})});
  return {p,m:B.m,v:B.v,h:h.slice(-5)}}catch(_){return null}}
/* last games as bars; with a betting line, a dashed mark and green/dim bars show which games cleared it */
function t2Graph(h,label,line){if(!h.length)return '';const mx=Math.max(line||0,...h.map(y=>y.v))||1;
  return `<span class="t2-gr" role="img" aria-label="${esc(label)}, last ${h.length} games: ${h.map(y=>fmtN(y.v)).join(', ')}"><span class="t2-gh">${esc(label)}, last ${h.length} ${h.length===1?'game':'games'}</span><span class="bars">${h.map((y,k)=>`<span class="col${(line!=null?y.v>line:k===h.length-1)?' on':''}"><b>${fmtN(y.v)}</b><i style="height:${Math.max(4,y.v/mx*64).toFixed(0)}px"></i><small>${y.w?'Wk '+y.w:y.o?esc(ppTm(y.o)):''}</small></span>`).join('')}</span></span>`}
function t2NextDay(){try{const t=TODAY(),g=((GAMES&&GAMES.games)||[]).filter(g=>!gDone(g)&&g.d>=t).sort((a,b)=>a.d<b.d?-1:1)[0];return g?fmtDate(g.d):''}catch(_){return''}}
/* owner Dec 14: the tile shows his jersey and number, and every tap on the player goes to the Player props tab (not his profile) */
const t2Who=(school,name,pos,jn,extra,game)=>{const pc={QB:'qb',RB:'rb',WR:'wr',TE:'te'}[pos]||'df';
  return `<span class="t2-jw">${ppJerImg(school,jn,'t2-jer',game)}${jn?'':slogo(school,36)}</span><span class="nm"><b>${esc(name)}</b><small><i class="ps" style="--pc:var(--${pc})">${esc(pos)}</i>${esc(String(school).replace(/\s+High( School)?$/i,''))}${extra||''}</small></span>`};
function t2Props(can,ic){const F=t2Feat(),legs=(UI.sl&&UI.sl.legs)||{},nl=Object.keys(legs).length;
  const hd=t=>`<button type="button" class="hd" data-act="mtab" data-v="props"><b>Player Props</b><small>${t}</small></button>`;
  if(!F){const st=t2Star(),nx=t2NextDay(),chip=`Lines drop ${nx?'before '+esc(nx):'next season'}`,top=`<span class="hd"><b>Player Props</b><small>${chip}</small></span>`;
    if(!st)return `<button type="button" class="t2-pp t2-pp0" style="--tc:#2F6BFF" data-act="mtab" data-v="props">${top}</button>`;
    const {p,m}=st;
    return `<button type="button" class="t2-pp t2-pp0" style="--tc:#2F6BFF" data-act="mtab" data-v="props">${top}
    <span class="pl"><span class="who">${t2Who(p.school,p.name,posOf(p),p.jn)}</span></span>
    ${t2Graph(st.h,PP_MK[m].l)}</button>`}
  const x=F.x,M=PP_MK[x.m],sel=legs[x.id]||'',day=FG_SPORT==='bb'?dayLab(x.game.d):fmtDate(x.game.d);
  const bt=(sd,t,o)=>can?`<button type="button" class="ou ${sd}${sel===sd?' on':''}" data-act="slLeg" data-id="${esc(x.id)}" data-s="${sd}" aria-pressed="${sel===sd}"><b>${t}</b><i>${o.toFixed(2)}x</i></button>`:`<button type="button" class="ou ${sd}" data-act="mtab" data-v="props"><b>${t}</b><i>${o.toFixed(2)}x</i></button>`;
  return `<div class="t2-pp" style="--tc:#2F6BFF">${hd(`${F.n} ${F.n===1?'line':'lines'} open`)}
    <div class="pl"><button type="button" class="who" data-act="mtab" data-v="props">${t2Who(x.school,x.name,x.pos,(pByKey(x.k)||{}).jn,` vs ${esc(String(x.opp).replace(/\s+High( School)?$/i,''))} · ${esc(day)}`,x.game)}</button>
      <div class="ln"><b>${fmtN(x.line)}</b><small>${esc(M.l)}</small></div></div>
    ${t2Graph(ppHist(x),M.l,x.line)}
    <div class="bts">${bt('o','Over',x.over)}${bt('u','Under',x.under)}</div>
    ${nl?`<button type="button" class="ft" data-act="mtab" data-v="props">${nl} in your slip. Set your stake${t2ic('chev',2.4)}</button>`:''}</div>`}
function t2Minis(MGI){const bb=FG_SPORT==='bb',can=!!ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';let fg='',pk='';
  try{if(can){const d=fgDay(ME.uid);fg=d&&d.best?'Best '+d.best:fgTriesLeft()?fgTriesLeft()+(fgTriesLeft()===1?' try left':' tries left'):'Played'}}catch(_){}
  try{const t=TODAY(),e=new Date(Date.parse(t+'T12:00:00Z')+7*864e5).toISOString().slice(0,10),op0=((GAMES&&GAMES.games)||[]).filter(g=>!gDone(g)&&g.d>=t&&g.d<=e&&!started(g)).sort((a,b)=>a.d<b.d?-1:1),f=op0[0],op=f?op0.filter(g=>bb?g.d===f.d:g.w===f.w):[];if(op.length){const B=can?betsOf(ME.uid):{},m=op.filter(g=>B[gid(g)]).length;pk=can?m+' of '+op.length+' picked':op.length+(op.length===1?' game open':' games open')}}catch(_){}
  const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,cn=can?coinIc(ME.uid):'<i class="coin-i cn_def" aria-hidden="true">V</i>',pay=`<span class="pay">${cn}+${LB_TOK}</span>`;
  const T=[['fg',bb?'Hoops':'Field Goal',bb?MGI.hoop:MGI.fg,'#FF9A1F','Daily',fg],['rc','Ring Chaser',MGI.rc,'#3DDC84','Daily'],['draw','5 Card Draw',MGI.draw,'#7A4DFF',bb?'Daily':'Weekly'],['sim',bb?'82-0':'10-0',MGI.sim,'#FF4F6D','Daily']],PZ=esc(PACKS.player.n);   /* v1009 (owner): each tile shows its daily/weekly prize */
  return `${t2Props(can,ic('<path d="M7 10l5-5 5 5M7 14l5 5 5-5"/>'))}
  <button type="button" class="t2-pk" data-act="mtab" data-v="picks" style="--tc:#1D9BF0"><span class="ar">${ic('<path d="M6 21V4M6 4h12l-3 4.5 3 4.5H6"/>')}</span><b>Pick ’em</b><span class="ft"><span class="pay">${cn}Odds</span><small>${esc(pk||(bb?'Next game day':'This week’s games'))}</small></span></button>
  <div class="t2-tl">${T.map(([v,n,i,c,per,st])=>`<button type="button" data-act="mtab" data-v="${v}" style="--tc:${c}" aria-label="${esc(n)}. ${per} prize: 1st wins a ${PZ}, top half wins ${LB_TOK} tokens.${st?' '+esc(st)+'.':''}"><span class="ar">${i}</span><b>${n}</b><span class="przt"><small>${per} prize</small><em>${PZ}</em></span><span class="ft">${pay}<small>${esc(st||per)}</small></span></button>`).join('')}</div>`}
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
  if(xs&&!xr)return `<div class="head"><h2>Players</h2><p>${esc(SECTIONS[UI.psec].full)}, ranked by fantasy points.</p></div><div class="t2 t2-pl">${bar}${sbPlayersHTML(UI.psec)}</div>${sheet}`;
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
const cmpResHTML=(s,list)=>list.map(x=>`<li><button type="button" data-act="cmpPick" data-s="${s}" data-id="${esc(x.p.key)}">${av(x.p.name,x.p.school,30)}<span class="lt"><b>${esc(x.p.name)}</b><i>${pb(x.p.pos,x.p.sub,x.p.est)}<span>${esc(x.p.school)}</span></i></span><span class="pv"><b>${f1(x.v)}</b><small>pts</small></span></button></li>`).join('')||'<li class="hint">No players found</li>';
function compareHTML(){
  const P=UI.cmp.map(k=>k?pByKey(k):null),both=P[0]&&P[1];
  let lead=-1,wins=[0,0];
  const spinNow=s=>UI.cmpNew===s&&UI.cmpPh==='spin';
  const reelHTML=p=>{const items=[...(UI.cmpReel||[]).map(k=>pByKey(k)).filter(Boolean),p];
    return `<div class="cmp-reelwin"><div class="cmp-reel" style="--n:${items.length}">${items.map(q=>`<div class="cmp-ri">${av(q.name,q.school,58)}<b>${esc(q.name)}</b></div>`).join('')}</div></div>`};
  const slot=s=>{const p=P[s];return p&&spinNow(s)
    ?`<div class="cmp-pl cmp-spin" style="--ac:${s?'#FF9F1C':'#2F6BFF'}">${reelHTML(p)}<small class="muted">Picking a player…</small></div>`
    :p
    ?`<div class="cmp-sl on ${UI.cmpNew===s?'cmp-in':''}" style="--ac:${s?'#FF9F1C':'#2F6BFF'}">${av(p.name,p.school,32)}<span class="cmp-sn"><b>${esc(p.name)}</b><small><span>${esc(p.school)}</span></small></span><button type="button" class="cmp-chg" data-act="cmpClear" data-s="${s}" aria-label="Change ${esc(p.name)}">${t2ic('x',2.4)}</button></div>`
    :`<label class="cmp-sl q ${UI.cmpNew===s?'cmp-out':''}" style="--ac:${s?'#FF9F1C':'#2F6BFF'}">${t2ic('search')}<input id="cmp-q${s}" type="search" placeholder="Player ${s+1}" aria-label="Player ${s+1}: search by name or school" autocomplete="off"></label>`};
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
    <p class="muted">${both?'The better number in each row is highlighted.':'Pick two players to see their seasons side by side.'}</p>
    ${both?stage:`<div class="cmp-tape">${slot(0)}<span class="cmp-x" aria-hidden="true">VS</span>${slot(1)}</div>${P[0]?'':'<ul class="cmp-res" id="cmp-r0"></ul>'}${P[1]?'':'<ul class="cmp-res" id="cmp-r1"></ul>'}`}${body}</section>`;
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
   Needs a league that started by week 7 (three regular-season weeks); newer leagues keep the old round-robin standings.
   Basketball (Dec 9 2026, owner): on, weeks 12-14 (Jan 25 - Feb 14), league must start by week 9 (make_basketball.py). */
const LG_PO=true,PO_W0=10,PO_F=12,PO_MINSTART=7;
const PO_WHEN='';/* basketball sets the playoff dates (make_basketball.py) */
/* owner (Dec 9): about half the league or fewer make it. 2-5 teams: final only; 6-9: 4; 10-13: 6 (top 2 bye); 14+: 8 */
const poSize=m=>m>=14?8:m>=10?6:m>=6?4:m>=2?2:0;
/* owner (Dec 9): the Toilet Bowl, the same bracket upside down for the worst teams that missed: the LOSER of each game moves on, and the team that loses the final finishes last */
const tbSize=(m,q)=>{const n=m-q;return n>=4?4:n>=2?2:0};
const PO_SPEC={
  8:[[[1,8],[4,5],[2,7],[3,6]],[['W0.0','W0.1'],['W0.2','W0.3']],[['W1.0','W1.1']]],
  6:[[[3,6],[4,5]],[[1,'W0.1'],[2,'W0.0']],[['W1.0','W1.1']]],
  4:[[[1,4],[2,3]],[['W0.0','W0.1']]],
  2:[[[1,2]]]};
const poOn=g=>!!(LG_PO&&g&&g.members&&Object.keys(g.members).length>=2&&startWeek(g)<=PO_MINSTART);
/* has this player's week finished for scoring: his team's game is final and he has a line (or his team has a real box score without him = did not play); no game that week counts as in */
function lgPlIn(p,w){if(!p)return true;
  const gs=(GAMES&&GAMES.games)||[];if(!gs.some(x=>x.w===w))return false;
  const gms=gs.filter(x=>x.w===w&&(x.h===p.school||x.a===p.school));if(!gms.length)return true;
  if(!gms.every(gDone))return false;   /* basketball: every game that week (2-3) must be final */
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
  const mkBr=(seeds,spec,low,names)=>{const sd=u=>seeds.indexOf(u)+1,R=spec.length,win={},rounds=[];
    spec.forEach((gs,ri)=>{const w=PO_F-(R-1-ri);
      const games=gs.map((pr,gi)=>{const res=x=>typeof x==='number'?seeds[x-1]:(win[x]||null),a=res(pr[0]),b=res(pr[1]);
        const gm={id:ri+'.'+gi,w,a,b,round:ri,tb:low};
        if(a&&b&&locked&&w<=cw){gm.sa=lineupWeek(g.id,a,w);gm.sb=lineupWeek(g.id,b,w);gm.ready=lgReady(g,a,w)&&lgReady(g,b,w);
          if(gm.ready){gm.done=true;gm.tie=gm.sa===gm.sb;gm.win=gm.sa>gm.sb?a:gm.sb>gm.sa?b:(sd(a)<sd(b)?a:b);
            gm.adv=low?(gm.tie?gm.win:(gm.win===a?b:a)):gm.win;win['W'+gm.id]=gm.adv}}
        return gm});
      rounds.push({w,n:names(ri,R),games})});
    return rounds};
  const spec=PO_SPEC[q],R=spec.length;
  const rounds=mkBr(seeds,spec,false,(ri,R)=>ri===R-1?'Championship':ri===R-2?'Semifinals':'Quarterfinals');
  const tq=tbSize(ids.length,q),tbSeeds=tq?rank.slice(q).reverse().slice(0,tq):[];
  const tbRounds=tq?mkBr(tbSeeds,PO_SPEC[tq],true,(ri,R)=>ri===R-1?'Toilet Bowl':'Toilet Bowl semis'):[];
  const tbFin=tbRounds.length?tbRounds[tbRounds.length-1].games[0]:null;
  const inR1=new Set();(spec[0]||[]).forEach(pr=>pr.forEach(x=>{if(typeof x==='number')inR1.add(x)}));
  const byes=q===6?seeds.filter((u,i)=>!inR1.has(i+1)):[];
  const fin=rounds[R-1].games[0],out={q,seeds,rounds,byes,locked,rank,rec,champion:fin&&fin.done?fin.win:null,sd,tbSeeds,tbRounds,last:tbFin&&tbFin.done?tbFin.adv:null};
  return _poC[ck]=out}
/* games of one week for a league: the round-robin matchups, or the playoff games from week 10 on (only pairs that are known) */
function lgPairs(g,w){const po=poBuild(g);
  if(po&&w>=PO_W0){const out=[];po.rounds.concat(po.tbRounds).filter(r=>r.w===w).forEach(r=>r.games.forEach(x=>{if(x.a&&x.b)out.push([x.a,x.b])}));if(w===PO_W0)po.byes.forEach(u=>out.push([u,null]));return out}
  return pairings(Object.keys(g.members).sort(),w)}
/* the playoff game one member plays in a given week, or null */
const poGameOf=(po,uid,w)=>{if(!po)return null;for(const r of po.rounds.concat(po.tbRounds))if(r.w===w)for(const x of r.games)if(x.a===uid||x.b===uid)return x;return null};
function poHTML(g){const po=poBuild(g);if(!po)return '';
  const cw=CURW(),nm2=u=>u?nmC(u,esc(u===ME.uid?'You':nm(u))):'<span class="muted">TBD</span>',tag=u=>u?`<em class="po-sd">${po.sd(u)}</em>`:'';
  const rule=`${PO_WHEN?'Playoffs run '+PO_WHEN+'. ':''}Top ${po.q} after week ${PO_W0-1} make the playoffs${po.byes.length?`, seeds 1-${po.byes.length} get a bye`:''}. ${po.rounds.map(r=>r.n+' week '+r.w).join(', ')}. A matchup counts once every player in both lineups has stats; a tie goes to the higher seed.`;
  const pill=po.champion?'<span class="pill final">Champion crowned</span>':cw>=PO_W0?'<span class="pill live">Live</span>':`<span class="pill">Starts week ${PO_W0}${PO_WHEN?', '+PO_WHEN.split(' to ')[0]:''}</span>`;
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
    ${seedsRow}${byeRow}${po.rounds.map(rnd).join('')}
    ${po.tbRounds.length?`<div class="po-tb"><h3>Toilet Bowl</h3><p class="muted">The worst ${po.tbSeeds.length} teams that missed the playoffs. Lose and you move on; lose the final and you finish last.</p>
      ${po.last?`<div class="po-champ po-last"><span class="lbl">Last place</span><b>${nmC(po.last,esc(po.last===ME.uid?'You':nm(po.last)))}</b></div>`:''}
      ${po.tbRounds.map(r=>`<div class="po-rd"><h4>${r.n} <small class="muted">Week ${r.w}</small></h4>${r.games.map(x=>{
        const sc=x.sa!=null?`<span class="sc">${f1(x.sa)} – ${f1(x.sb)}</span>`:'<span class="sc">vs</span>',t2=u=>u?`<em class="po-sd">${po.tbSeeds.indexOf(u)+1}</em>`:'';
        return `<div class="po-g ${(x.a===ME.uid||x.b===ME.uid)?'me':''}"><span class="${x.done&&x.adv===x.a?'lose':''}">${t2(x.a)}${nm2(x.a)}</span>${sc}<span class="${x.done&&x.adv===x.b?'lose':''}">${t2(x.b)}${nm2(x.b)}</span></div>`}).join('')}</div>`).join('')}</div>`:''}</section>`}
