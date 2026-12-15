const invOf=u=>((S.picks[u]||{}).inv)||{};
const invHas=(u,id)=>{const x=ITEM[id];if(x&&x.ex)return cosEarned(u,id)?1:0;return Math.max(0,(+((invOf(u).it||{})[id])||0)+(+gDelta(u)[id]||0))};
const cosOwnCount=u=>{const it=invOf(u).it||{},d=gDelta(u);let n=0;for(const id of new Set([...Object.keys(it),...Object.keys(d)])){const x=ITEM[id];if(x&&!x.ex&&COS_K.includes(x.k)&&(+it[id]||0)+(+d[id]||0)>0)n++}return n};
let _cosT=0;const cosTotal=()=>_cosT||(_cosT=ITEMS.filter(x=>!x.ex&&COS_K.includes(x.k)&&itemSp(x)).length);
const SET_IDS={};ITEMS.forEach(x=>{if(x.set&&!x.ex)(SET_IDS[x.set]=SET_IDS[x.set]||[]).push(x.id)});
function cosEarned(u,id){const x=ITEM[id];if(!x||!x.ex)return false;if(x.need)return cosOwnCount(u)>=x.need;if(x.set)return SET_IDS[x.set].every(i=>invHas(u,i)>0);return false}
/* inline looks for generated items (hand-made ones use CSS classes) */
/* v281: name colours stay readable on the dark app: any dark colour in a name is lightened (mixed with white) until it reads, so team-colour
   fades like navy→maroon no longer fade into the background */
const ncLift=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return c;let [r,g,b]=[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));
  const L=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  let k=0;while(L(r+(255-r)*k,g+(255-g)*k,b+(255-b)*k)<.28&&k<.9)k+=.05;
  const h=v=>Math.round(v).toString(16).padStart(2,'0');return '#'+h(r+(255-r)*k)+h(g+(255-g)*k)+h(b+(255-b)*k)};
const ncLiftAll=str=>String(str).replace(/#[0-9a-f]{6}\b/gi,ncLift);
function cosStyle(id){const x=ITEM[id];if(!x)return '';
  if(x.k==='banner'&&x.bg)return `background:${x.bg}`;
  if(x.k==='frame'&&x.cg)return `background:${x.cg}`;
  if(x.k==='name'){if(x.col)return `color:${ncLift(x.col)};text-shadow:0 1px 2px rgba(0,0,0,.55)`;if(x.grad)return `filter:drop-shadow(0 1px 1px rgba(0,0,0,.55));background-image:${ncLiftAll(x.grad)};-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent${x.anim?';background-size:200% 100%;animation:ncShine 3s linear infinite':''}`}
  if(x.k==='cback'&&x.cb)return `--cbA:${x.cb[0]};--cbB:${x.cb[1]};--cbC:${x.cb[2]};--cbG:${x.cb[3]}`;
  if(x.k==='bubble'&&x.bu)return `background:${x.bug?`linear-gradient(135deg,${x.bu[0]},${x.bug})`:`color-mix(in srgb,${x.bu[0]} 38%,#0b1220)`};border-color:${x.bu[1]};color:#fff`;
  return ''}
const cbCls=id=>{const x=ITEM[id];return x?(x.cbs?' cb-s':'')+(x.holo?' cb_holo':''):''};
function bdgHTML(id,sz){const x=ITEM[id];if(!x||x.k!=='badge')return '';const ic=BADGE_IC[x.ic];if(!ic)return '';
  return `<span class="bdg" style="--m1:${x.m[0]};--m2:${x.m[1]}${sz?`;width:${sz}px;height:${sz}px`:''}" title="${esc(x.n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[1]}" fill="color-mix(in srgb,var(--m1) 45%,transparent)" stroke="color-mix(in srgb,var(--m1) 75%,#fff)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg></span>`}
const titleOf=u=>'';/* owner Dec 9: titles removed */
/* ---- v254 design cosmetics: drawing them ---- */
const itemSp=x=>!x.sp||x.sp===FG_SPORT;
/* the app-wide ones live on <html>, so they apply on every page */
function cosApplyRoot(){
  const u=ME.uid&&ME.mode!=='guest'?ME.uid:'',h=document.documentElement;
  const th=u?eqOf(u,'theme'):'',ai=u?eqOf(u,'icon'):'';
  if((h.dataset.th||'')!==th){if(th)h.dataset.th=th;else delete h.dataset.th}
  if((h.dataset.ai||'')!==ai){if(ai)h.dataset.ai=ai;else delete h.dataset.ai}
}
const coinIc=(u,big)=>{const c=u?eqOf(u,'coin'):'';return `<i class="coin-i ${c||'cn_def'} ${big?'big':''}" aria-hidden="true">V</i>`};
function crestHTML(u,size){const c=eqOf(u,'crest');if(!c)return '';const x=ITEM[c];const ini=String(nm(u)).split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
  return `<span class="crest" style="--c1:${x.cr[0]};--c2:${x.cr[1]};clip-path:${CREST_SHAPES[x.cr[2]]};width:${size}px;height:${Math.round(size*1.12)}px;font-size:${Math.round(size*.36)}px" aria-hidden="true"><span>${esc(ini)}</span></span>`}
const crestOr=(u,size)=>crestHTML(u,size)||av(nm(u),u,size);
const lineupCls=u=>{const l=eqOf(u,'lineup');return l?' lu '+l:''};
/* Simulate: field / court skin as a layer over the drawing, and jersey colours on the player cards */
function simSkin(svg){const f=ME.uid?eqOf(ME.uid,'field'):'';if(!f||!itemSp(ITEM[f]))return svg;
  const O={
    fd_snow:`<rect width="400" height="520" fill="#eef6fb" fill-opacity=".42"/>${Array.from({length:70},(_,i)=>`<circle cx="${(i*97)%400}" cy="${(i*53)%520}" r="${1+(i%3)}" fill="#fff" fill-opacity=".9"/>`).join('')}`,
    fd_night:`<rect width="400" height="520" fill="#020814" fill-opacity=".6"/><radialGradient id="skL" cx=".1" cy="0" r=".7"><stop offset="0" stop-color="#fffbe0" stop-opacity=".35"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient><radialGradient id="skR" cx=".9" cy="0" r=".7"><stop offset="0" stop-color="#fffbe0" stop-opacity=".35"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient><rect width="400" height="520" fill="url(#skL)"/><rect width="400" height="520" fill="url(#skR)"/>`,
    fd_neon:`<rect width="400" height="520" fill="#0b0820" fill-opacity=".72"/>${Array.from({length:9},(_,k)=>`<line x1="14" x2="386" y1="${56+k*55}" y2="${56+k*55}" stroke="#26F0FF" stroke-width="1.6" stroke-opacity=".8"/>`).join('')}<rect x="14" y="0" width="372" height="56" fill="#FF4FE0" fill-opacity=".45"/>`,
    fd_black:`<rect width="400" height="520" fill="#1b1e23" fill-opacity=".72"/>`,
    fd_ice:`<rect width="400" height="520" fill="#bfe6ff" fill-opacity=".55"/><path d="M0 120L400 40M0 300L400 200" stroke="#fff" stroke-opacity=".5" stroke-width="18"/>`,
    fd_space:`<rect width="400" height="520" fill="#090821" fill-opacity=".72"/>${Array.from({length:60},(_,i)=>`<circle cx="${(i*131)%400}" cy="${(i*71)%520}" r="${i%4?1:1.8}" fill="#fff" fill-opacity=".85"/>`).join('')}<radialGradient id="skN" cx=".3" cy=".6" r=".6"><stop offset="0" stop-color="#b45aff" stop-opacity=".45"/><stop offset="1" stop-color="#b45aff" stop-opacity="0"/></radialGradient><rect width="400" height="520" fill="url(#skN)"/>`}[f]||'';
  return svg.replace(/<\/svg>\s*$/,`<g pointer-events="none">${O}</g></svg>`)}
const jerseyStyle=()=>{const j=ME.uid?eqOf(ME.uid,'jersey'):'';if(!j)return '';const x=ITEM[j];return ` jy" style="--j1:${x.jy[0]};--j2:${x.jy[1]}`};
/* share cards: CSS for the little preview, canvas for the real image */
/* v694 (owner): the equipped rank card style also skins the Me tab "How you compare" poster */
function shCss(d){const L=[];
  const stops=a=>a.map(s=>Array.isArray(s)?`${s[0]} ${s[1]*100}%`:s).join(',');
  if(d.spots)d.spots.forEach(([x,y,c])=>L.push(`radial-gradient(circle at ${x*100}% ${y*100}%,${c},transparent 45%)`));
  if(d.shine)L.push('linear-gradient(115deg,transparent 35%,rgba(255,255,255,.45) 47%,transparent 58%)');
  if(d.pat==='grid')L.push(`repeating-linear-gradient(0deg,transparent 0 9px,${d.pc} 9px 10px),repeating-linear-gradient(90deg,transparent 0 9px,${d.pc} 9px 10px)`);
  if(d.pat==='dots')L.push(`radial-gradient(${d.pc} 1.2px,transparent 1.6px) 0 0/6px 6px`);
  if(d.pat==='carbon')L.push(`linear-gradient(90deg,transparent 46%,${d.stripe} 46% 52%,transparent 52%),repeating-linear-gradient(45deg,#1d2025 0 3px,#2b2f36 3px 6px)`);
  if(d.pat==='wood')L.push('repeating-linear-gradient(90deg,#c98a4b 0 8px,#b8783c 8px 9px,#d39a5c 9px 18px)');
  if(d.pat==='scan')L.push('repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 1px,transparent 1px 3px)');
  if(d.pat==='diag')L.push(`repeating-linear-gradient(135deg,${d.pc} 0 12px,transparent 12px 24px)`);
  if(d.pat==='yard')L.push(`repeating-linear-gradient(0deg,transparent 0 22px,${d.pc} 22px 24px)`);
  if(d.pat==='chalk')L.push(`radial-gradient(circle,transparent 5px,${d.pc} 5px 6.5px,transparent 7px) 0 0/30px 30px`);
  if(d.pat==='hex')L.push(`radial-gradient(circle,transparent 6px,${d.pc} 6.5px 8px,transparent 8.5px) 0 0/18px 16px,radial-gradient(circle,transparent 6px,${d.pc} 6.5px 8px,transparent 8.5px) 9px 8px/18px 16px`);
  if(d.pat==='stars')L.push('radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 20%,#fff,transparent),radial-gradient(1px 1px at 45% 75%,#fff,transparent)');
  if(d.conic)L.push(`conic-gradient(from 30deg${d.cy?' at 50% 110%':''},${d.conic.join(',')})`);
  if(d.inner)L.push(`linear-gradient(${d.inner[0]}deg,${d.inner[1].join(',')})`);
  if(d.lin)L.push(`linear-gradient(${d.lin[0]}deg,${stops(d.lin[1])})`);
  return `background:${L.length?L.join(','):''}${L.length?',':''}${d.base||'#111'};color:${d.name||d.ink}`}
function shareDraw(k,me,info){
  const D=SHARE[k][2],W=1080,H=1680,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const disp='"Barlow Condensed","Arial Narrow",Arial,sans-serif',serif='Georgia,"Times New Roman",serif',mono='"Courier New",monospace',body='Jost,Manrope,system-ui,sans-serif';
  const FN=D.font==='serif'?serif:D.font==='mono'?mono:disp;
  const lg=(deg,stops,x0=0,y0=0,w=W,h=H)=>{const r=deg*Math.PI/180,cx=x0+w/2,cy=y0+h/2,l=Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r));const g=x.createLinearGradient(cx-Math.sin(r)*l/2,cy+Math.cos(r)*l/2,cx+Math.sin(r)*l/2,cy-Math.cos(r)*l/2);
    stops.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[1],s[0]):g.addColorStop(stops.length<2?0:i/(stops.length-1),s));return g};
  x.fillStyle=D.base||'#111';x.fillRect(0,0,W,H);
  if(D.lin){x.fillStyle=lg(D.lin[0],D.lin[1]);x.fillRect(0,0,W,H)}
  if(D.conic){let g;try{g=x.createConicGradient(Math.PI/6,W/2,D.cy?H*D.cy:H/2);D.conic.forEach((s,i)=>g.addColorStop(i/(D.conic.length-1),s))}catch(_){g=lg(135,D.conic)}x.fillStyle=g;x.fillRect(0,0,W,H)}
  if(D.pat==='wood')for(let i=0;i<W;i+=54){x.fillStyle=(i/54)%2?'#b8783c':'#d39a5c';x.fillRect(i,0,52,H);x.fillStyle='rgba(0,0,0,.12)';x.fillRect(i+52,0,2,H)}
  if(D.pat==='grid'){x.fillStyle=D.pc;for(let i=0;i<W;i+=54)x.fillRect(i,0,2,H);for(let j=0;j<H;j+=54)x.fillRect(0,j,W,2)}
  if(D.pat==='dots'){x.fillStyle=D.pc;for(let j=0;j<H;j+=28)for(let i=(j/28)%2?14:0;i<W;i+=28){x.beginPath();x.arc(i,j,6,0,7);x.fill()}}
  if(D.pat==='carbon'){for(let j=-W;j<H;j+=24){x.strokeStyle=(j/24)%2?'#2b2f36':'#1d2025';x.lineWidth=12;x.beginPath();x.moveTo(0,j);x.lineTo(W,j+W);x.stroke()}x.fillStyle=D.stripe;x.fillRect(W*.46,0,W*.05,H)}
  if(D.pat==='scan'){x.fillStyle='rgba(0,0,0,.35)';for(let j=0;j<H;j+=8)x.fillRect(0,j,W,3)}
  if(D.pat==='veins'){x.strokeStyle='rgba(150,150,160,.35)';x.lineWidth=5;[[0,.3,1,.15],[0,.7,1,.45],[.2,1,.9,.1]].forEach(([a,b,c2,d2])=>{x.beginPath();x.moveTo(a*W,b*H);x.bezierCurveTo(W*.4,b*H-120,W*.6,d2*H+140,c2*W,d2*H);x.stroke()})}
  if(D.pat==='retrogrid'){x.save();x.strokeStyle='rgba(255,79,224,.75)';x.lineWidth=4;const top=H*.72;for(let i=-10;i<=20;i++){x.beginPath();x.moveTo(W/2+(i-5)*40,top);x.lineTo(W/2+(i-5)*240,H);x.stroke()}for(let j=0;j<8;j++){const y=top+Math.pow(j/8,1.8)*(H-top);x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke()}x.restore()}
  if(D.pat==='diag'){x.save();x.fillStyle=D.pc;for(let i=-H;i<W+H;i+=96){x.beginPath();x.moveTo(i,0);x.lineTo(i+48,0);x.lineTo(i+48-H,H);x.lineTo(i-H,H);x.fill()}x.restore()}
  if(D.pat==='yard'){x.fillStyle=D.pc;for(let j=60;j<H;j+=120){x.fillRect(0,j,W,6);for(let i=40;i<W;i+=60)x.fillRect(i,j+54,4,18)}}
  if(D.pat==='chalk'){x.strokeStyle=D.pc;x.lineWidth=6;for(let j=60,r=0;j<H;j+=150,r++)for(let i=(r%2?130:50);i<W;i+=170){if((i+j)%3){x.beginPath();x.arc(i,j,26,0,7);x.stroke()}else{x.beginPath();x.moveTo(i-22,j-22);x.lineTo(i+22,j+22);x.moveTo(i+22,j-22);x.lineTo(i-22,j+22);x.stroke()}}}
  if(D.pat==='hex'){x.strokeStyle=D.pc;x.lineWidth=5;const r=46,hw=r*Math.sqrt(3);for(let j=0,row=0;j<H+r;j+=r*1.5,row++)for(let i=(row%2?hw/2:0);i<W+hw;i+=hw){x.beginPath();for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6;x.lineTo(i+r*Math.cos(a),j+r*Math.sin(a))}x.closePath();x.stroke()}}
  if(D.pat==='stars'){x.fillStyle='#fff';for(let i=0;i<160;i++){x.globalAlpha=.4+(i%5)/8;x.fillRect((i*137)%W,(i*263)%H,i%7?2:4,i%7?2:4)}x.globalAlpha=1}
  if(D.spots)D.spots.forEach(([sx,sy,cl])=>{const g=x.createRadialGradient(sx*W,sy*H,0,sx*W,sy*H,W*.62);g.addColorStop(0,cl);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H)});
  if(D.shine){const g=lg(115,[['rgba(255,255,255,0)',0],['rgba(255,255,255,0)',.36],['rgba(255,255,255,.45)',.47],['rgba(255,255,255,0)',.58],['rgba(255,255,255,0)',1]]);x.fillStyle=g;x.fillRect(0,0,W,H)}
  let pad=90,ix=0,iy=0,iw=W,ih=H;
  if(D.frame){x.fillStyle=D.frame;x.fillRect(0,0,W,H);ix=50;iy=50;iw=W-100;ih=H-(D.inner?260:100);
    if(D.inner){x.fillStyle=lg(D.inner[0],D.inner[1],ix,iy,iw,ih);x.fillRect(ix,iy,iw,ih)}else{x.strokeStyle=D.bs||'#c9b48a';x.lineWidth=6;x.strokeRect(ix+20,iy+20,iw-40,ih-40);x.fillStyle=D.base;x.fillRect(ix+23,iy+23,iw-46,ih-46)}}
  if(D.border){x.strokeStyle=D.border;x.lineWidth=14;x.shadowColor=D.border;x.shadowBlur=40;x.strokeRect(14,14,W-28,H-28);x.shadowBlur=0}
  const L=ix+pad,R=ix+iw-pad,TW=R-L;
  /* top line */
  x.textBaseline='alphabetic';x.fillStyle=D.mast||D.ink;x.font=`900 ${D.mast?150:60}px ${FN}`;x.fillText('VARSITY',L,iy+(D.mast?190:130));
  if(!D.mast){x.textAlign='right';x.font=`800 44px ${FN}`;x.fillText(UI.scope==='season'?'SEASON':'WEEK '+UI.scope,R,iy+130);x.textAlign='left'}
  /* the name: first name on one line, the rest on the next, both the same size and as big as fits */
  const parts=String(me.name).trim().split(/\s+/),lines=parts.length>1?[parts[0],parts.slice(1).join(' ')]:[parts[0]];
  const up=D.font==='serif'?s=>s:s=>s.toUpperCase();let fs=260;const nf=s=>`900 ${s}px ${FN}`;
  x.font=nf(fs);while(fs>40&&lines.some(l=>x.measureText(up(l)).width>TW))x.font=nf(fs-=4);
  const lh=fs*.9,top=iy+ih*.42-(lines.length*lh)/2+fs*.8;
  x.save();if(D.tilt){x.translate(L,top);x.rotate(-.05);x.translate(-L,-top)}
  lines.forEach((l,i)=>{const y=top+i*lh,t=up(l);
    if(D.glow){x.shadowColor=D.glow;x.shadowBlur=40}
    if(D.shadow){x.fillStyle=D.shadow;x.fillText(t,L+12,y+12)}
    if(D.stroke){x.lineWidth=fs*.08;x.strokeStyle=D.stroke;x.lineJoin='round';x.strokeText(t,L,y)}
    x.fillStyle=D.name||D.ink;x.font=nf(fs);x.fillText(t,L,y);x.shadowBlur=0});
  x.restore();
  const yS=top+(lines.length-1)*lh+90;
  x.fillStyle=D.sub;x.font=`600 46px ${D.font==='serif'?serif:body}`;x.fillText(`${me.pos} · ${me.school}`,L,yS);
  {const t=rkLine(info,me);let f=40;x.font=`600 ${f}px ${body}`;while(f>28&&x.measureText(t).width>TW)x.font=`600 ${f-=2}px ${body}`;x.fillText(t,L,yS+64)}
  /* v974 (owner): the overall, top right like a trading card's (none when the player has no overall) */
  {const o=ovrOf(me.key);if(o){const bw=190,X=R-bw,Y=iy+(D.mast?230:170);x.fillStyle=D.box||'rgba(0,0,0,.25)';x.beginPath();x.roundRect?x.roundRect(X,Y,bw,bw,D.square?0:28):x.rect(X,Y,bw,bw);x.fill();
    x.strokeStyle=D.bs||D.num;x.lineWidth=D.thick?8:4;x.stroke();x.textAlign='center';x.fillStyle=D.num;x.font=`900 112px ${FN}`;x.fillText(String(o),X+bw/2,Y+118);x.fillStyle=D.sub;x.font=`700 30px ${body}`;x.fillText('OVR',X+bw/2,Y+164);x.textAlign='left'}}
  /* boxed stats */
  const rk=c=>c.rank?'#'+c.rank:'–',bx=[[f1(info.a.n?info.a.v/info.a.n:0),'PER GAME'],[rk(info.section.pos),'SECTION'],[rk(info.school.pos),'AT SCHOOL']];
  const gap=24,bw=(TW-gap*2)/3,bh=190,by=iy+ih-bh-(D.frame?60:120);
  bx.forEach(([v,l],i)=>{const X=L+i*(bw+gap);x.fillStyle=D.box||'rgba(0,0,0,.25)';x.beginPath();x.roundRect?x.roundRect(X,by,bw,bh,D.square?0:28):x.rect(X,by,bw,bh);x.fill();
    if(D.bs){x.strokeStyle=D.bs;x.lineWidth=D.thick?8:3;x.stroke()}
    x.textAlign='center';x.fillStyle=D.num;x.font=`900 92px ${FN}`;x.fillText(v,X+bw/2,by+108);x.fillStyle=D.sub;x.font=`700 30px ${body}`;x.fillText(l,X+bw/2,by+160);x.textAlign='left'});
  x.fillStyle=D.sub;x.globalAlpha=.75;x.font=`700 26px ${body}`;x.textAlign='center';x.fillText('VARSITY · real game stats',W/2,D.frame&&D.inner?H-110:H-50);x.globalAlpha=1;x.textAlign='left';
  if(D.frame&&D.inner){x.fillStyle='#2a3a6a';x.font=`italic 700 54px "Segoe Print","Comic Sans MS",cursive`;x.textAlign='center';x.fillText('best season yet!',W/2,H-160);x.textAlign='left'}
  return new Promise(r=>c.toBlob(b=>r(b),'image/png'));
}
/* draft walk-ups: everyone in the draft sees yours when you go on the clock */
const walkupOf=u=>u?eqOf(u,'walkup'):'';
function walkupFx(id){if(!id)return '';
  if(id==='wu_fw')return '<i class="wf" style="left:22%;top:30%"></i><i class="wf" style="left:76%;top:26%;animation-delay:.6s"></i><i class="wf" style="left:50%;top:18%;animation-delay:1.1s"></i>';
  if(id==='wu_gold')return Array.from({length:14},(_,i)=>`<i class="wg" style="left:${(i*7+3)%100}%;animation-delay:${(i*.37)%2}s;background:${['#FFD36B','#fff','#F2BE2C'][i%3]}"></i>`).join('');
  if(id==='wu_bolt')return '<svg class="wb" viewBox="0 0 24 40"><path d="M14 0L2 22h9l-3 18L22 14h-9z" fill="#cfe6ff"/></svg>';
  return ''}

const isCos=id=>{const x=ITEM[id];return !!x&&COS_K.includes(x.k)};
/* consumables left: owned minus used. Token boosts count the picks that carry them. */
function invLeft(u,id){const v=invOf(u),own=invHas(u,id);
  if(id==='t_boost'||id==='t_insure'){const f=id==='t_boost'?'b':'i';let used=0;for(const b of [...Object.values(betsOf(u)),...Object.values(propsOf(u))])if(b&&b.bx===f)used++;return Math.max(0,own-used)}
  return Math.max(0,own-(+((v.use||{})[id])||0))}
const invBonus=u=>{const v=invOf(u);return (+v.dup||0)-(+v.sp||0)+(+v.tp||0)+(+v.tpb||0)+giftBonus(u)};
/* free packs: the Welcome pack (shown as 'Welcome pack'), plus one Rookie pack for every 7 days you play the daily challenge */
/* packs given to an account by the owner (v346): inv.fr.gp={id:{t:'god'}} lists them, inv.fr.gpo={id:1} marks the ones already opened */
const giftPacks=u=>{const f=invOf(u).fr||{},o=f.gpo||{};return Object.keys(f.gp||{}).filter(id=>!o[id]&&PACKS[(f.gp[id]||{}).t]).map(id=>({id,type:f.gp[id].t,m:f.gp[id].m||''})).sort((x,y)=>(y.type==='alls')-(x.type==='alls'))};   /* v428 (owner): Special Edition packs come first */
/* owner (Dec 9): every 7 days of daily play = a Pro pack (was Rookie), every 30 days = a Champion pack (fr.d30 counts the ones opened) */
function streakPacks(u){const fr=invOf(u).fr||{},d=+fgRec(u).days||0;return {pro:Math.max(0,Math.floor(d/7)-(+fr.d7||0)),champ:Math.max(0,Math.floor(d/30)-(+fr.d30||0))}}
function freePacks(u){const fr=invOf(u).fr||{},k=streakPacks(u);return (fr.st?0:1)+k.pro+k.champ}
function rollRarity(odds,floor){const ord=RAR_ORD,tot=ord.reduce((a,k)=>a+(+odds[k]||0),0)||100;let x=fcRnd(10000)/10000*tot,acc=0,r=ord.find(k=>odds[k]>0)||'c';for(const k of ord){acc+=odds[k]||0;if(x<acc){r=k;break}}
  if(floor&&ord.indexOf(r)<ord.indexOf(floor))r=floor;return r}
/* ---------- Player and team cards (v246) ----------
   A pack slot is a card 30% of the time: a random real player (65%) or team (35%), in the slot's rarity. Every player and team
   has all six versions (Common to Mythical). Stored as picks/<uid>.inv.cards = {'pc:<player key>' | 'tc:<school>': {rarity:1}}.
   The best version you own sets the boost.
   Owning a team's card boosts a winning Pick 'em pick on that team; a player's card boosts his winning props.
   The boost is saved on the pick when you lock it in (bets/props[id].cb, percent), so it can't change afterwards. */
const CARD_PCT={c:10,u:15,r:25,e:50,l:75,m:100,x:125},CARD_CHANCE=30,BOOST_RNG={c:'5–10',u:'10–20',r:'20–30',e:'30–45',l:'45–65',m:'65–85',x:'85–100'};
/* owner Nov 29: every card has its own random boost inside its rarity's range (Common 5-10 ... Immortal 85-100). The roll is fixed per account + card (hashed, two draws averaged so the very top of a range is rare). */
const BOOST_N={c:[5,10],u:[10,20],r:[20,30],e:[30,45],l:[45,65],m:[65,85],x:[85,100]};
function cardRoll(id,r,u){const b=BOOST_N[r];if(!b)return 0;
  if(/^pc:/.test(id||'')){const w=u||(typeof ME!=='undefined'&&ME&&ME.uid)||'';if(w&&(invOf(w).max||{})[id])return b[1]}   /* a merged player card has the top boost of its rarity */
 if(!/^(pc|tc|sc|dc):/.test(id||''))return Math.round((b[0]+b[1])/2);
  const q=(u||(typeof ME!=='undefined'&&ME&&ME.uid)||'')+'|'+id,H=k=>{let h=2166136261^k;for(let i=0;i<q.length;i++)h=Math.imul(h^q.charCodeAt(i),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return (h>>>0)/4294967296};
  return Math.round(b[0]+(b[1]-b[0])*(H(1)+H(2))/2)}
/* v910 (owner): the first time a card % shows, one short line says what it is. The % is saved on your pick/prop when you lock it in and raises the TOKENS you win if that pick wins (cardPct / .cb); it is not fantasy points. */
const PCT_NOTE='<b>These cards are your Varsity Bowl team.</b> Open Varsity Bowl › My Team and your best players start automatically. The % is a bonus on your token winnings (not points) when a pick or prop on this player or team wins.';
let _pnSess=0;const pctNew=()=>{try{return !localStorage.getItem('v_pctnote')&&!_pnSess}catch(_){return false}},pctMark=()=>{_pnSess=1;try{localStorage.setItem('v_pctnote','1')}catch(_){}};
let _cp=null;
/* owner (Dec 9): every player in the app has a card, and packs only pull players (and teams) from the user's own section:
   San Diego accounts pull San Diego, a San Francisco account pulls San Francisco. A section's players load on first use (secPl). */
function cardPools(){
  const sec=typeof mySec==='function'?mySec():HOME_SEC,SP=sec!==HOME_SEC?secPl(sec):null,ck=_rev+'|'+sec+'|'+(SP?SP.list.length:0);
  if(_cp&&_cp.ck===ck)return _cp;
  let pl,tm,wait=false;
  if(sec===HOME_SEC){pl=players().filter(p=>!p.sample&&!/x$/.test(p.key)).map(p=>'pc:'+p.key);tm=SD_SCHOOLS.map(t=>'tc:'+t)}
  else if(SP){const seen=new Set();pl=SP.list.filter(p=>!seen.has(p.key)&&seen.add(p.key)).map(p=>'pc:'+p.key);
    tm=[...new Set(SP.list.map(p=>p.school).filter(Boolean))].sort().map(t=>'tc:'+t)}
  else{pl=[];tm=[];wait=true}
  _cp={rev:_rev,ck,sec,wait,pl,tm,nP:pl.length,nT:tm.length};return _cp}
/* owner Dec 10: packs can pull from your Section, your whole State, or the whole country (pkScope, saved per device).
   cardidx/ (tools/cards/build_cardidx.py) has every rated player outside San Diego, one file per section, so a State pack loads only
   its state's sections and National loads them all (only once someone picks National). Rarity odds don't change: bandPick picks the
   rarity first, then a player inside it. Team cards stay from your own section (logos). */
let CIDX=null,_cidxBusy=0;const _cidxMap={},CIDXS={},_cidxGet={};
function cidxLoad(){if(CIDX||_cidxBusy)return;_cidxBusy=1;
  sxfetch('cardidx/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.sec){CIDX=j;if(pkScope()!=='sec')packPools();try{render()}catch(_){}}}).catch(()=>{}).finally(()=>{_cidxBusy=0})}
function cidxSec(id){if(CIDXS[id]||_cidxGet[id])return;_cidxGet[id]=1;
  sxfetch('cardidx/'+id+'.json').then(r=>r.ok?r.json():null).then(j=>{if(!j||!j.p)return;const ks=[];
    for(const r of j.p){const ps=FIELDS[r[3]]?r[3]:'DEF';_cidxMap[r[0]]={key:r[0],sec:id,ext:true,idx:true,name:r[1],school:j.s[r[2]]||'',pos:ps,sub:ps==='DEF'?r[3]:ps,ovr:r[4],mp:true,tw:false,sample:false,games:[]};ks.push('pc:'+r[0])}
    CIDXS[id]=ks;_pp=null;clearTimeout(cidxSec._t);cidxSec._t=setTimeout(()=>{try{render()}catch(_){}},150)}).catch(()=>{}).finally(()=>{_cidxGet[id]=0})}
const cidxByKey=k=>_cidxMap[k];
const PK_SC=['sec','st','nat'];
const pkScope=()=>{try{const v=localStorage.getItem('v_pkscope');return PK_SC.includes(v)?v:'sec'}catch(_){return 'sec'}};
let _pp=null;
function packPools(sc){sc=sc||pkScope();const base=cardPools();if(sc==='sec'||base.wait)return base;
  if(!CIDX){cidxLoad();return {wait:true,pl:[],tm:[],sec:base.sec,sc}}
  const st=secSt(base.sec),need=Object.keys(CIDX.sec).filter(id=>id!==base.sec&&(sc==='nat'||CIDX.sec[id].st===st)),miss=need.filter(id=>!CIDXS[id]);
  if(miss.length){miss.forEach(cidxSec);return {wait:true,pl:[],tm:[],sec:base.sec,sc,left:miss.length}}
  const ck=base.ck+'|'+sc;if(_pp&&_pp.ck===ck)return _pp;
  const pl=base.pl.slice();for(const id of need)for(const k of CIDXS[id])pl.push(k);
  _pp={ck,sec:base.sec,sc,wait:false,pl,tm:base.tm,nP:pl.length,nT:base.tm.length};return _pp}
/* owner Dec 13: the pool a pack pulls from. Position packs (P.pos) filter the scope's players by position (cardidx has pos);
   Senior Night (P.sr) uses your own section whatever the scope (only section rosters have the grade). Filtered pools have no team cards. */
const _pfC=new WeakMap(),pkSportOk=P=>!!P&&!(P.fb&&FG_SPORT==='bb');
function packPool(P){const base=P&&P.sr?cardPools():packPools();if(base.wait||!P||!(P.pos||P.sr))return base;
  let c=_pfC.get(base.pl);if(!c){c={};_pfC.set(base.pl,c)}const fk=P.sr?'sr':P.pos.join();if(c[fk])return c[fk];
  const pl=base.pl.filter(id=>{const k=id.slice(3),p=_cidxMap[k]||pByKey(k);return !!p&&(P.sr?p.gr===4:P.pos.includes(p.pos))});
  return c[fk]=Object.assign({},base,{pl,tm:[],nP:pl.length,nT:0})}
/* owned cards from another section: load that state's files (or all) so the card has a name */
function cidxOwned(){if(!CIDX){cidxLoad();return}const sc=pkScope(),st=secSt(cardPools().sec);
  Object.keys(CIDX.sec).filter(id=>sc==='nat'||CIDX.sec[id].st===st||sc==='sec').forEach(cidxSec)}
const pkScopeName=sc=>sc==='nat'?'National':sc==='st'?((typeof STATES!=='undefined'&&STATES[secSt(cardPools().sec)])||'State'):((SECTIONS[cardPools().sec]||{}).name||'Section');
/* the players a team pack can pull: that school's players in the user's section */
const secSchoolPl=t=>cardPools().pl.filter(id=>{const p=pByKey(id.slice(3));return p&&p.school===t});
/* inv.cards = {id: {rarity:1,...}}: every player and team comes in all six versions; the best one you own sets the boost */
/* v715 (owner, Nov 25): a player card's rarity is set by his OVR, not rolled. Common up to 64, Uncommon 65-72, Rare 73-79, Epic 80-86,
   Legendary 87-93, Mythical 94-98, Immortal 99. Packs still roll a rarity, then pick a player from that band (a Mythical roll can be an
   Immortal). Every locker shows each player card once, at his band (cardsOf), and pcSync() rewrites the account's own saved cards to match.
   Team, duo, special and achievement cards keep their rolled rarity. */
const OVR_BANDS=[[99,'x'],[94,'m'],[87,'l'],[80,'e'],[73,'r'],[65,'u'],[0,'c']],RAR_ALL=['c','u','r','e','l','m','x'];
const ovrR=o=>(OVR_BANDS.find(b=>o>=b[0])||[0,'c'])[1];
const pcBand=id=>{if(typeof id!=='string'||!id.startsWith('pc:'))return '';const o=ovrOf(id.slice(3));return o>0?ovrR(o):''};
const bandGrp=r=>r==='m'?['m','x']:[r];
/* pick a player card id from ids in rarity r's band; none there: the nearest band (lower first) */
const _bpC=new WeakMap();   /* pools are cached arrays: group them by rarity once, not on every card (National is 120k+ players) */
function bandPick(ids,r){if(!ids.length)return '';let by=_bpC.get(ids);if(!by){by={};ids.forEach(id=>{const b=pcBand(id)||'c';(by[b]=by[b]||[]).push(id)});_bpC.set(ids,by)}
  const want=bandGrp(r).flatMap(b=>by[b]||[]);if(want.length)return want[fcRnd(want.length)];
  const i0=Math.max(0,RAR_ALL.indexOf(r));for(let d=1;d<7;d++)for(const j of [i0-d,i0+d]){const a=by[RAR_ALL[j]];if(a&&a.length)return a[fcRnd(a.length)]}return ids[fcRnd(ids.length)]}
/* add a card to a cards map being saved; player cards go in at their band, and owning any version of him makes it a duplicate */
function cardPut(cards,cid,r){const b=pcBand(cid),cur=typeof cards[cid]==='string'?{[cards[cid]]:1}:Object.assign({},cards[cid]);
  if(b){const d=Object.keys(cur).some(k=>cur[k]);if(!d){cur[b]=1;cards[cid]=cur}return {r:b,dup:d}}
  const d=!!cur[r];if(!d){cur[r]=1;cards[cid]=cur}return {r,dup:d}}
/* Spare copies: a repeat of a team or player card still pays the duplicate tokens, and the copy is also kept (inv.spare[id]=n) for merging. */
function spareAdd(v,got){let s=null;for(const g of got)if(g.dup&&/^(tc|pc):/.test(g.card||'')){s=s||Object.assign({},v.spare);s[g.card]=(+s[g.card]||0)+1}return s}
const _cof=new WeakMap();
const cardsOf=u=>{if(!CIDX&&!_cidxBusy){const c0=invOf(u).cards||{};for(const id in c0)if(id.startsWith('pc:x')&&!pByKey(id.slice(3))){cidxOwned();break}}const c=invOf(u).cards||{},ok=!!((window.OVR_ALL||{})[FG_SPORT]),m=_cof.get(c);if(m&&m.ok===ok)return m.o;const o={};
  for(const [id,v] of Object.entries(c)){let x=typeof v==='string'?{[v]:1}:(v||{});const b=ok&&pcBand(id);if(b)x=Object.keys(x).some(k=>x[k])?{[b]:1}:{};o[id]=x}
  _cof.set(c,{ok,o});return o};
/* owner Nov 29: a special card is never rarer than the player's overall band (Epic 80+, Legendary 87+, Mythic 94+); below 80 it shows as Epic, the lowest special */
const specCap=(id,r)=>{if(!id||!id.startsWith('sc:')||!SPC_R.includes(r))return r;const o=ovrOf(id.split(':')[2]);if(!o)return r;const b=ovrR(o),mx=b==='x'?'x':b==='m'?'m':b==='l'?'l':'e';return SPC_R.indexOf(r)>SPC_R.indexOf(mx)?mx:r};
const cardVers=(u,id)=>{const c=cardsOf(u)[id]||{};if(id&&id.startsWith('sc:')){const h=new Set(Object.keys(c).filter(r=>c[r]).map(r=>specCap(id,r)));return RAR_ORD.filter(r=>h.has(r))}if(id&&id.startsWith('dc:'))return Object.keys(c).some(r=>c[r])?[duoRar(id)]:[];return (id&&id.startsWith('pc:')?RAR_ALL:RAR_ORD).filter(r=>c[r])};
/* owner Nov 29: a duo has the rarity of its better player (by overall band) */
const duoRar=id=>{const o=Math.max(...duoKeys(id).map(k=>ovrOf(k)||0));return o?ovrR(o):'e'};
function pcSync(){const u=ME.uid;if(!u||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks||!((window.OVR_ALL||{})[FG_SPORT]))return;
  const old=invOf(u),raw=old.cards||{},cards=Object.assign({},raw);let n=0;
  for(const id of Object.keys(raw)){const m=/^sc:(prizm|fnl|ticket|streak|arcade):(.+)$/.exec(id);if(!m||!raw[id])continue;cards[id]=null;n++;const pid='pc:'+m[2],b=pcBand(pid);if(b&&!cards[pid])cards[pid]={[b]:1}} /* owner Nov 29: Prizm and Friday Night Lights removed; owned ones become the normal card */
  for(const [id,v] of Object.entries(raw)){const b=pcBand(id);if(!b||!cards[id])continue;const x=typeof v==='string'?{[v]:1}:(v||{});
    const ks=Object.keys(x).filter(k=>x[k]);if(!ks.length||(ks.length===1&&ks[0]===b))continue;const y={};Object.keys(x).forEach(k=>y[k]=0);y[b]=1;cards[id]=y;n++}
  if(!n)return;const ak=arcBonus(u)-(+old.arcKeep||0),patch={cards};if(ak>0)patch.arcKeep=(+old.arcKeep||0)+ak; /* keep tokens Arcade cards already paid */
  S.picks[u]=Object.assign({},S.picks[u],{inv:Object.assign({},old,patch)});
  upsert('picks/'+u,{inv:patch}).catch(()=>{S.picks[u]=Object.assign({},S.picks[u],{inv:old})})}
const cardR=(u,id)=>{const v=cardVers(u,id);return v.length?v[v.length-1]:''};
const cardPct=(u,id,ctx)=>{const r=cardR(u,id),sc=id.startsWith('tc:')?id.slice(3):((pByKey(id.slice(3))||{}).school||'');return Math.max(r?cardRoll(id,r,u):0,id.startsWith('pc:')?Math.max(achBest(u,id.slice(3)),specRoll(u,id.slice(3))):0)+(sc?bndBoost(u,sc):0)+(id.startsWith('pc:')?specProp(u,id.slice(3),ctx):id.startsWith('tc:')?specTeam(u,id.slice(3)):0)};
/* v420 (owner): nine special player cards (ids sc:<style>:<playerKey>, Epic / Legendary / Mythical only). Each style has its own look and its own boost rule.
   Their boost is added on top of the player's normal card. Hot Streak counts his props you won in a row, Playbook only counts on parlay legs,
   Friday Night Lights only on Friday games, Headline only on Overs, Rivalry only when his team is away, Ticket and Signature also touch his team's Pick ’em,
   Arcade pays tokens per daily-challenge day you played. */
const SPC_R=['e','l','m','x'];
const SPEC={
  playbook:{n:'Playbook',c:'#4C8DFF',pc:{e:10,l:15,m:20,x:25},u:'%',tag:'IN PARLAYS',w:'Parlays that have him',d:'Drawn up for parlays. Extra boost on every parlay that has him in it.'},
  signature:{n:'Signature',c:'#FFC23D',pc:{e:5,l:8,m:12,x:15},u:'%',tag:'HIS PROPS',w:'His props, always on',d:'Signed and certified. A little extra on every prop of his, always on.'},
  headline:{n:'Headline',c:'#E8322E',pc:{e:10,l:15,m:20,x:25},u:'%',tag:'OVER PICKS',w:'Your Over picks on him',d:'Front page. Extra boost on your Over picks on him.'},
  rivalry:{n:'Rivalry',c:'#FF2E88',pc:{e:10,l:15,m:20,x:25},u:'%',tag:'ROAD GAMES',w:'His props in road games',d:'Main event. Extra boost on his props when his team is on the road.'},
  captain:{n:'Captain',c:'#2EE6C5',pc:{e:3,l:5,m:7,x:10},u:'%',tag:'TEAMMATES',w:'Every teammate’s props',d:'Wears the C. Every one of his teammates gets an extra boost on their props.'},
  hometurf:{n:'Home Turf',c:'#9BE15D',pc:{e:10,l:15,m:20,x:25},u:'%',tag:'HOME GAMES',w:'His props in home games',d:'Defend the field. Extra boost on his props when his team is at home.'}};
const ARC_OLD={e:2,l:4,m:8}; /* owner Nov 29: old Arcade card payout, kept only for the token history (inv.arcKeep) */
const SPC_PACK={rookie:3,player:7.5,team:10,cards:20,champs:40};   /* % chance an ordinary pack has one special card (Epic+). v1015 (owner): 3 / 7.5 / 10 / 20 / 40 */
function specRaw(u,st,key){const c=(invOf(u).cards||{})['sc:'+st+':'+key];if(!c)return '';let r='';if(typeof c==='string')r=SPC_R.includes(c)?c:'';else for(const x of SPC_R)if(c[x])r=x;return r?specCap('sc:'+st+':'+key,r):''}
function specProp(u,key,ctx){let t=0;const p=pByKey(key),g=ctx&&ctx.game;
  for(const st of Object.keys(SPEC)){if(st==='captain')continue;const r=specRaw(u,st,key);if(!r)continue;const v=SPEC[st].pc[r]||0;
    if(st==='signature')t+=v;else if(!ctx)continue;
    else if(st==='playbook'){if(ctx.parl)t+=v}
    else if(st==='headline'){if(ctx.s==='o')t+=v}
    else if(st==='rivalry'){if(g&&p&&g.a===p.school)t+=v}
    else if(st==='hometurf'){if(g&&p&&g.h===p.school)t+=v}}
  if(p)for(const id of Object.keys(invOf(u).cards||{})){if(!id.startsWith('sc:captain:'))continue;const k=id.slice(11);if(k===key)continue;const q=pByKey(k);if(!q||q.school!==p.school)continue;const r=specRaw(u,'captain',k);if(r)t+=SPEC.captain.pc[r]||0}
  return t}
function specTeam(u,school){return 0}
function arcBonus(u){let t=0;const d=+fgRec(u).days||0;if(!d)return 0;for(const id of Object.keys(invOf(u).cards||{})){if(!id.startsWith('sc:arcade:'))continue;const c=(invOf(u).cards||{})[id];if(!c)continue;let r='';if(typeof c==='string')r=c;else for(const x of ['e','l','m'])if(c[x])r=x;if(ARC_OLD[r])t+=ARC_OLD[r]*d}return t+(+invOf(u).arcKeep||0)}
const spcLine=(st,r)=>{const S=SPEC[st];return '+'+S.pc[r]+S.u};
/* v423 (owner): special cards only exist for the top 25 players of each position, ranked by overall (ties by key). Cards people already own stay. */
let _sp25=null;
function specPool(){const cp=cardPools();if(_sp25&&_sp25.rev===cp.ck)return _sp25.pl;const by={};
  for(const id of cp.pl){const k=id.slice(3),p=pByKey(k);if(!p)continue;const o=ovrOf(k);if(!o)continue;const pos=p.pos==='DEF'?(p.sub||'DEF'):p.pos;(by[pos]=by[pos]||[]).push([o,id])}
  let pl=[];for(const a of Object.values(by)){pl=pl.concat(a.map(x=>x[1]))} /* owner Nov 29: every player can come as a special (rarity follows overall, so Epic+ means 80+) */
  if(!pl.length)pl=cp.pl;_sp25={rev:cp.ck,pl};return pl}
/* owner Nov 29: a special card also gives the random boost of its rarity (like a normal card); the player's best card roll counts, then the special's own effect is added */
function specRoll(u,key){let b=0;for(const st of Object.keys(SPEC)){const r=specRaw(u,st,key);if(r)b=Math.max(b,cardRoll('sc:'+st+':'+key,r,u))}return b}
