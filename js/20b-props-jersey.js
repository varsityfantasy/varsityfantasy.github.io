/* owner Dec 13: player props show the player's school jersey with his number printed into the fabric.
   One rendered blank jersey per sport (art/jersey-fb.webp, art/jersey-bb.webp: grey body, pure-green trim) is recoloured per school
   (body = school colour, collar/stripes = second colour) and the number is drawn flat, then bent through the shirt's folds and lit like it.
   Drawn off the main path: ppJerImg() returns an <img> at once and fills it in when the drawing is done (cached per school + number). */
const PPJ={},PPJ_Q=[],PPJ_BASE={},PPJ_W=360;
const ppJerKey=(sp,c,c2,num)=>[sp,c,c2,num].join('|');
function ppJerImg(school,num,cls){
  const col=schCol(school)||['#2a3550','#c9d2e6'],sp=BBPP?'bb':'fb',n=String(num==null?'':num).replace(/[^0-9]/g,'').slice(0,2),k=ppJerKey(sp,col[0],col[1],n);
  if(!PPJ[k]&&!PPJ_Q.includes(k)){PPJ_Q.push(k);ppJerRun()}
  return `<img class="${cls||'ppj'}" data-jk="${esc(k)}" alt="" aria-hidden="true"${PPJ[k]?` src="${PPJ[k]}"`:''}>`}
function ppJerBase(sp){if(PPJ_BASE[sp])return PPJ_BASE[sp];
  return PPJ_BASE[sp]=new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src='art/jersey-'+sp+'.webp'})}
let _ppjBusy=0;
function ppJerRun(){if(_ppjBusy||!PPJ_Q.length)return;_ppjBusy=1;
  const k=PPJ_Q[0],[sp]=k.split('|');
  Promise.all([ppJerBase(sp),document.fonts?document.fonts.load('40px Anton').catch(()=>0):0]).then(([im])=>{
    const go=()=>{try{if(im)PPJ[k]=ppJerDraw(im,k)}catch(_){}PPJ_Q.shift();_ppjBusy=0;
      if(PPJ[k])document.querySelectorAll('img[data-jk]').forEach(e=>{if(e.dataset.jk===k)e.src=PPJ[k]});ppJerRun()};
    (window.requestIdleCallback||setTimeout)(go)})}
function ppJerDraw(BASE,key){
  const [sp,c,c2,num]=key.split('|'),W=PPJ_W,s=W/1024,hx=h=>{h=String(h||'#888').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)||0)};
  const cv=document.createElement('canvas');cv.width=cv.height=W;const x=cv.getContext('2d');x.drawImage(BASE,0,0,W,W);
  const im=x.getImageData(0,0,W,W),d=im.data,C=hx(c),C2=hx(c2),L=new Float32Array(W*W),TR=new Float32Array(W*W);
  const BL=sp==='bb'?172:171,TG=sp==='bb'?157:154;
  for(let i=0,p=0;i<d.length;i+=4,p++){const r=d[i],g=d[i+1],b=d[i+2],t=g>r*1.25&&g>b*1.25?Math.min(1,(g-Math.max(r,b))/(g*.55)):0;TR[p]=t;L[p]=t?(g/BL)*(1-t)+(g/TG)*t:(r*.3+g*.59+b*.11)/BL}
  /* the number, flat */
  const nc=document.createElement('canvas');nc.width=nc.height=W;const nx=nc.getContext('2d');
  if(num){const two=num.length>1;
    nx.translate((sp==='bb'?512:508)*s,(sp==='bb'?(two?505:498):two?500:482)*s);nx.scale(.86,1);
    nx.font=((sp==='bb'?(two?290:340):(two?270:330))*s)+'px Anton';nx.textAlign='center';nx.textBaseline='middle';nx.lineJoin='miter';nx.miterLimit=2;
    nx.lineWidth=30*s;nx.strokeStyle=`rgb(${C.map(v=>v*.45|0)})`;nx.strokeText(num,0,0);
    nx.lineWidth=19*s;nx.strokeStyle=c2;nx.strokeText(num,0,0);nx.fillStyle='#F1F0EA';nx.fillText(num,0,0)}
  const nd=nx.getImageData(0,0,W,W).data,tint=(v,z)=>z<=1?v*z:v+(255-v)*Math.min(1,(z-1)*1.4);
  /* owner Dec 13 ("colours look shitty"): basketball: light the cloth in linear light so school colours keep their saturation in the folds,
     soft occlusion toward the edges for a rounder body, a faint sheen on the high folds; the number takes the same light */
  const LIN=new Float32Array(256);for(let v=0;v<256;v++)LIN[v]=Math.pow(v/255,2.2);
  const out=v=>255*Math.pow(Math.max(0,Math.min(1,v)),1/2.2);
  const blur=(src,r)=>{const t=new Float32Array(W*W),o=new Float32Array(W*W),q=2*r+1;
    for(let y=0;y<W;y++){let a=0;for(let j=-r;j<=r;j++)a+=src[y*W+Math.min(W-1,Math.max(0,j))];for(let xx=0;xx<W;xx++){t[y*W+xx]=a/q;a+=src[y*W+Math.min(W-1,xx+r+1)]-src[y*W+Math.max(0,xx-r)]}}
    for(let xx=0;xx<W;xx++){let a=0;for(let j=-r;j<=r;j++)a+=t[Math.min(W-1,Math.max(0,j))*W+xx];for(let y=0;y<W;y++){o[y*W+xx]=a/q;a+=t[Math.min(W-1,y+r+1)*W+xx]-t[Math.max(0,y-r)*W+xx]}}return o};
  const AL=new Float32Array(W*W);for(let p=0;p<W*W;p++)AL[p]=d[p*4+3]>8?1:0;
  const LB=blur(L,2),LBB=blur(L,6),AO=blur(AL,9),NA=new Float32Array(W*W);for(let p=0;p<W*W;p++)NA[p]=nd[p*4+3]/255;const NS=blur(NA,2),so=2*W+2;
  const lit=(cl,z,sp2)=>[0,1,2].map(j=>out(LIN[cl[j]|0]*z+sp2));
  for(let y=2;y<W-2;y++)for(let xx=2;xx<W-2;xx++){const p=y*W+xx,i=p*4;if(d[i+3]<8)continue;const l=L[p],det=l-LB[p];
    let r=C[0],g=C[1],b=C[2];const k=TR[p];if(k>0){r=r*(1-k)+C2[0]*k;g=g*(1-k)+C2[1]*k;b=b*(1-k)+C2[2]*k}
    const sx=Math.round(xx+(LBB[p+2]-LBB[p-2])*40),sy=Math.round(y+(LBB[p+2*W]-LBB[p-2*W])*40);
    let a=0,nr=0,ng=0,nb=0;if(sx>=0&&sy>=0&&sx<W&&sy<W){const q=(sy*W+sx)*4;a=nd[q+3]/255;nr=nd[q];ng=nd[q+1];nb=nd[q+2]}
    if(sp==='fb'){/* football keeps its original lighting (owner: change basketball only) */
      const sh=NS[Math.max(0,p-so)]*(1-a),z=(1+(l-1)*.7)*.86*(1-sh*.35);let R=tint(r,z),G=tint(g,z),B=tint(b,z);
      if(a>0){const zn=(1+(LB[p]-1)*.9)*(1+det*1.6)*.97;R=R*(1-a)+tint(nr,zn)*a;G=G*(1-a)+tint(ng,zn)*a;B=B*(1-a)+tint(nb,zn)*a}
      d[i]=R;d[i+1]=G;d[i+2]=B;continue}
    const ao=.72+.28*Math.min(1,AO[p]*1.15),sh=NS[Math.max(0,p-so)]*(1-a);
    const z=Math.pow(Math.max(.05,l),2.1)*1.08*ao*(1-sh*.45),spec=Math.max(0,l-1.04)*.22;
    let [R,G,B]=lit([r,g,b],z,spec);
    if(a>0){const zn=Math.pow(Math.max(.05,LB[p]),1.8)*(1+det*1.4)*ao,[nR,nG,nB]=lit([nr,ng,nb],zn*.95,spec*.6);R=R*(1-a)+nR*a;G=G*(1-a)+nG*a;B=B*(1-a)+nB*a}
    d[i]=R;d[i+1]=G;d[i+2]=B}
  x.putImageData(im,0,0);return cv.toDataURL('image/webp',.9)}

/* ---- the prop tiles and the full-screen player view (owner Dec 13 mockup; Over / Under wording kept) ---- */
const ppArr=d=>`<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const PP_UP='M6 10V2M2.5 5.5L6 2l3.5 3.5',PP_DN='M6 2v8M2.5 6.5L6 10l3.5-3.5';
const ppGT=g=>(BBPP?dayLab(g.d):fmtDate(g.d))+(g.time?' · '+g.time:'');
/* the player's games before this one, newest last: value, date, opponent */
function ppHist(x){const p=pByKey(x.k),M=PP_MK[x.m],g=x.game,o=[];if(!p||!M)return o;
  if(BBPP)p.games.forEach((w,i)=>{if(!w)return;(w.gl&&w.gl.length?w.gl:[w]).forEach(y=>{const d=y.d||w.d;if(d&&d<g.d)o.push({v:+M.f(y.stat)||0,d,o:y.o||''})})});
  else{const gs=(GAMES&&GAMES.games)||[];p.games.forEach((w,i)=>{if(!w||i+1>=g.w)return;const G=gs.find(q=>q.w===i+1&&(q.h===x.school||q.a===x.school));o.push({v:+M.f(w.stat)||0,d:G?G.d:'',o:G?(G.h===x.school?G.a:G.h):'',w:i+1})})}
  o.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.w||0)-(b.w||0));return o.slice(-5)}
function ppSpark(h,line){const mx=Math.max(line,...h.map(y=>y.v))||1;
  return `<div class="pp-sk" aria-hidden="true"><i class="pp-sl" style="bottom:${(line/mx*34).toFixed(1)}px"></i>${h.map(y=>`<b class="${y.v>line?'':'lo'}" style="height:${Math.max(3,y.v/mx*34).toFixed(1)}px"></b>`).join('')}</div>`}
const ppAvg=h=>h.length?fmtN(h.reduce((a,y)=>a+y.v,0)/h.length):'–';
function ppOU(x,big){const b=propsOf(ME.uid||'')[x.id],side=UI.sl.legs[x.id]||(b&&b.s)||'',can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly',off=started(x.game)||!!b||!can;
  const bt=(sd,t,od)=>`<button class="pp-ou${side===sd?' on':''}${b&&b.s===sd?' saved':''}" data-act="slLeg" data-id="${esc(x.id)}" data-s="${sd}"${off?' disabled':''} aria-label="${t} ${fmtN(x.line)}, ${od.toFixed(2)} times"><i>${ppArr(sd==='o'?PP_UP:PP_DN)}</i><b>${t}</b><span>${od.toFixed(2)}x</span></button>`;
  return `<div class="pp-ous${big?' big':''}">${bt('o','Over',x.over)}${bt('u','Under',x.under)}</div>`}
function ppNote(x){const b=propsOf(ME.uid||'')[x.id],side=UI.sl.legs[x.id];
  if(!ME.uid||ME.mode==='guest')return'';if(b)return`<p class="pp-nt">${started(x.game)?'Locked in':'Your pick'}: ${b.s==='o'?'Over':'Under'} ${fmtN(b.line)} for ${tk(b.stake)}</p>`;
  if(started(x.game))return'<p class="pp-nt">Closed for this game</p>';if(side)return'<p class="pp-nt on">In your slip</p>';return''}
/* faint team letters behind the name: initials of a two-word school (LC), else its first three letters (BIS) */
/* owner Dec 13: show both teams like 'CHS @ HHS' (away @ home), the player's own team brighter */
const ppTm=n=>{const w=String(n||'').replace(/['’.]/g,'').replace(/[^A-Za-z ]/g,' ').split(/\s+/).filter(v=>v&&!/^(high|school|hs|the|of|senior|sr)$/i.test(v));if(!w.length)return 'TBD';const i=w.map(v=>v[0].toUpperCase()).join('');return w.length<=2?i+'HS':i.slice(0,4)};
const ppMu=x=>{const g=x.game||{},t=s=>s===x.school?`<b class="pp-me">${esc(ppTm(s))}</b>`:esc(ppTm(s));return g.a&&g.h?t(g.a)+' @ '+t(g.h):t(x.school)+' vs '+esc(ppTm(x.opp))};
const ppWm=s=>{const w=String(s||'').replace(/[^A-Za-z ]/g,'').trim().split(/\s+/).filter(Boolean);return(w.length>1?w.map(v=>v[0]).join('').slice(0,3):(w[0]||'').slice(0,3)).toUpperCase()};
function ppTile(x,grp){const p=pByKey(x.k)||{},col=schCol(x.school)||['#2a3550'],nm=String(x.name||'').trim().split(/\s+/),first=nm.length>1?nm.slice(0,-1).join(' '):'',last=nm[nm.length-1]||'';
  const h=ppHist(x);
  return `<article class="ppt" style="--c:${col[0]}"><button class="ppt-hit" type="button" data-act="ppFull" data-k="${esc(x.k)}" data-id="${esc(x.id)}" aria-label="${esc(x.name)}: all ${grp.length} lines"></button>
  <div class="ppt-top"><span class="ppt-wm" aria-hidden="true">${esc(ppWm(x.school))}</span>${ppJerImg(x.school,p.jn)}
   <div class="ppt-tx"><div class="fn">${esc(first)}</div><div class="ln">${esc(last)}</div><div class="mt"><div>${ppMu(x)}</div><div><em>${esc(x.pos)}</em> • ${esc(ppGT(x.game))}</div></div></div></div>
  <div class="ppt-mid">${ppSpark(h,x.line)}<div class="ppt-v">${fmtN(x.line)}</div><div class="ppt-m">${esc(PP_MK[x.m].l)}</div></div>
  ${ppOU(x)}${ppNote(x)}</article>`}
function ppDetail(x,h){const ln=x.line,top=Math.max(ln,...h.map(y=>y.v))*1.22||1,y=v=>(v/top*100).toFixed(1),f=v=>fmtN(v),n=h.length+1;
  return `<div class="ppd"><div class="ppd-h"><span>Last ${h.length} avg <b>${ppAvg(h)}</b></span><span class="ppd-k"><em class="f">Final</em><em>Line</em></span></div>
  <div class="ppd-ch">${[1,2,3,4].map(t=>`<i class="gl" style="bottom:${t*25}%"><s>${f(top/4*t)}</s></i>`).join('')}<i class="gl z"><s>0</s></i><i class="pl" style="bottom:${y(ln)}%"></i>
   <div class="ppd-c" style="grid-template-columns:repeat(${n},1fr)">${h.map(q=>`<div class="${q.v>ln?'o':''}"><u style="height:${y(q.v)}%"></u><em style="bottom:${y(q.v)}%">${f(q.v)}</em></div>`).join('')}<div class="n"><u style="height:${y(ln)}%"></u><em style="bottom:${y(ln)}%">${f(ln)}</em></div></div></div>
  <div class="ppd-x" style="grid-template-columns:repeat(${n},1fr)">${h.map(q=>`<div>${q.d?esc(fmtDate(q.d).replace(/^\w+,?\s*/,'')):'Wk '+q.w}${q.o?slogo(q.o,22):''}</div>`).join('')}<div class="n">Next${slogo(x.opp,22)}</div></div></div>`}
function ppFullHTML(k){const pm=propMap(),L=Object.values(pm).filter(x=>x.k===k);if(!L.length)return'';
  const x0=L.find(x=>x.id===UI.ppFullId)||L[0],p=pByKey(k)||{},col=schCol(x0.school)||['#2a3550'],mine=propsOf(ME.uid||'');
  L.sort((a,b)=>Object.keys(PP_MK).indexOf(a.m)-Object.keys(PP_MK).indexOf(b.m));
  const rows=L.map(x=>{const h=ppHist(x),open=(UI.ppDet||{})[x.id],b=mine[x.id];
    return `<div class="ppr${x===x0?' on':''}${open?' open':''}"><div class="ppr-r"><button class="ppr-g" type="button" data-act="ppDet" data-id="${esc(x.id)}" aria-expanded="${!!open}" aria-label="${esc(PP_MK[x.m].l)}: game by game">${ppSpark(h,x.line)}<small>Avg ${ppAvg(h)}</small></button>
     <div class="ppr-m"><b>${fmtN(x.line)}</b><span>${esc(PP_MK[x.m].l)}</span></div>${ppOU(x,1)}</div>${ppNote(x)}${b&&!started(x.game)?bxChips('pp',x.id,b):b&&b.bx?`<p class="bx-tag">${b.bx==='b'?'+25% boost':'Insured'}</p>`:''}${open?ppDetail(x,h):''}</div>`}).join('');
  return `<div class="ppf" role="dialog" aria-modal="true" aria-label="${esc(x0.name)} lines"><div class="ppf-c" style="--c:${col[0]}">
   <button class="ppf-x" type="button" data-act="ppFull" data-k="" aria-label="Close"><svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
   <button class="ppf-hd" type="button" data-act="player" data-id="${esc(k)}" aria-label="${esc(x0.name)}, open player profile">${ppJerImg(x0.school,p.jn,'ppf-j')}<b>${esc(x0.name)}</b><span><em>${esc(x0.pos)}</em> · ${ppMu(x0)} · ${esc(ppGT(x0.game))}</span></button>
   <div class="ppf-b">${rows}</div></div></div>`}
