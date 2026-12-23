
/* ---------- league ---------- */
function leagueRows(){
  const q=UI.q.trim().toLowerCase();
  /* rank everyone under the position and school filters first, so a name search keeps each player's real rank */
  const all=(UI.psec==='ALL'?allPl():vpl()).filter(p=>posMatch(p,UI.pos)&&(UI.school==='ALL'||p.school===UI.school)&&(UI.psec==='ALL'||secOfPlayer(p)===UI.psec)&&(!UI.grade||p.gr===UI.grade))
    .map(p=>({p,a:aggR(p)})).filter(x=>x.a.n>0).sort((x,y)=>metric(y.a)-metric(x.a));
  if(UI.rank==='ovr'){const o={};all.forEach(x=>o[x.p.key]=ovrOf(x.p.key));all.sort((x,y)=>o[y.p.key]-o[x.p.key])}
  all.forEach((x,i)=>x.rank=i+1);
  return q?all.filter(x=>x.p.name.toLowerCase().includes(q)||(x.p.school||'').toLowerCase().includes(q)):all;   /* v588: a school name finds its players too */
}
function rowHTML(x,rank){
  return `<button class="row" data-act="player" data-id="${esc(x.p.key)}">
    <span class="rk">${rank}</span>${av(x.p.name,x.p.school,40)}
    <span class="who"><span class="nm"><b>${esc(x.p.name)}</b>${T10(x.p)}</span><i>${pb(x.p.pos,x.p.sub,x.p.est)}${gtag(x.p)}<span>${slogo(x.p.school)}${esc(x.p.school)}</span>${vtag(x.p,x.a)}</i></span>
    <span class="ln">${line(x.p.pos,x.a.s)}</span>
    <span class="pt">${UI.rank==='ovr'?`<b>${ovrOf(x.p.key)||'-'}</b><small>overall · ${bigV(x.a)} pts</small>`:`<b>${bigV(x.a)}</b><small>${ovrTag(x.p)} ${subV(x.a)} ${trTag(x.p)}</small>`}</span></button>`;
}
/* v505 (owner): First Team as an awards-night formation: players stand in their spots on a night field (court in basketball), gold-framed honor plaque header. */
const AV_SPOT={QB:[50,56],RB:[29,80],WR:[13,46],TE:[87,46],K:[71,80],DL:[82,14],LB:[50,6],DB:[18,14],PG:[50,10],SG:[17,38],SF:[83,38],PF:[29,70],C:[71,70]};
const avMetal=(g,y,h,ti)=>{const c=AV_TC[ti],m=g.createLinearGradient(0,y,0,y+h);[[0,c[1]],[.35,c[0]],[.5,c[2]],[.55,c[0]],[1,c[1]]].forEach(q=>m.addColorStop(q[0],q[1]));return m};
const AV_FB={K:[[14,80]],DB:[[12,1],[37,1],[63,1],[88,1]],LB:[[25,14],[50,14],[75,14]],DL:[[15,27],[38,27],[62,27],[85,27]],WR:[[9,46],[32,46],[91,46]],TE:[[68,46]],QB:[[50,62]],RB:[[50,79]]},avShort=n=>{const w=String(n).replace(/ Claimed profile$/,'').split(/\s+/);return w.length>1?w[0][0]+'. '+w.slice(1).join(' '):w[0]};
const AV_T=['First','Second','Third'],AV_TC=[['#FFC23D','#FFF6DA','#E0A21E'],['#C9D3E0','#F5F8FC','#8E9BAF'],['#CF9441','#F2D3A0','#9C6226']];   /* owner Dec 19: 1st team gold, 2nd silver, 3rd goldish bronze */
function avCard(sc,nat){
  const sn=SECTIONS[sc]||SECTIONS[HOME_SEC],yr=new Date().getFullYear(),bb=typeof FG_SPORT!=='undefined'&&FG_SPORT==='bb';
  const head=`<header class="avc-h"><span class="avc-l" aria-hidden="true"></span><div class="avc-ht"><small>${nat?'The National':'The '+esc(sn.full)}</small><h3>${AV_T[UI.avt|0]} Team</h3><b>${nat?'All-Varsity':'All-'+esc(sn.name)}</b></div><span class="avc-l r" aria-hidden="true"></span></header><p class="avc-yr">${yr} season honors</p>`;
  if(nat){avLoad();if(!avReady())return `<section class="avc nat">${head}<p class="avc-wait">Tallying every section<em class="sl-dots"><u>.</u><u>.</u><u>.</u></em></p></section>`}
  const AVB=nat?avNat():avSec(sc),L=(AVB.teams&&AVB.teams[UI.avt|0])||AVB.list;if(!AVB.list.length)return '';
  const tabs=`<div class="chips avc-tabs" role="group" aria-label="Team">${AV_T.map((n,i)=>`<button type="button" class="chip" data-act="avt" data-v="${i}" aria-pressed="${(UI.avt|0)===i}">${i+1}${['st','nd','rd'][i]} Team</button>`).join('')}</div>`;
  if(!L.length)return `<section class="avc ${nat?'nat':'sec'}">${head}${tabs}<p class="avc-wait">No players on this team yet.</p></section>`;
  const mx=Math.max(...L.map(x=>x.v));
  const nodes=L.map((x,i)=>{const q=bb?AV_SPOT[x.pos]||[50,50]:(AV_FB[x.pos]||[])[x.s|0]||[50,50];return `<button type="button" class="avc-n${x.v===mx?' top':''}" style="left:clamp(${bb?54:40}px,${q[0]}%,calc(100% - ${bb?54:40}px));top:${bb?q[1]+'%':`calc(80px + (100% - 265px)*${(q[1]/79).toFixed(4)})`};--i:${i}" data-act="player" data-id="${esc(x.p.key)}"><span class="avc-jr">${ppJerImg(x.p.school,x.p.jn,'avc-jy',null,1)}<i>${x.pos}</i></span><u class="avc-gs"></u><b>${esc(bb?x.p.name:avShort(x.p.name))}</b>${bb?`<small>${esc(x.p.school)}</small>`:''}<em>${f1(x.v)}</em></button>`}).join('');
  return `<section class="avc ${nat?'nat':'sec'} ${bb?'':'fb'} tm${UI.avt|0}">${head}${tabs}<div class="avc-f${bb?' bb':''}" aria-label="${AV_T[UI.avt|0]} Team">${bb?'<i class="avc-arc"></i>':'<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="avgp" x1="0" x2="1"><stop offset="0" stop-color="#F2B800"/><stop offset=".45" stop-color="#FFE45C"/><stop offset="1" stop-color="#E6A800"/></linearGradient></defs></svg><i class="avc-ez t"><img src="logo.png" alt=""><svg class="avc-gp" viewBox="0 0 48 44"><path d="M4 4V32H44V4M24 32V44" fill="none" stroke="url(#avgp)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Varsity</span></i><i class="avc-ez b"><img src="logo.png" alt=""><svg class="avc-gp" viewBox="0 0 48 44"><path d="M4 4V32H44V4M24 32V44" fill="none" stroke="url(#avgp)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Varsity</span></i><i class="avc-los"></i>'}${nodes}</div><p class="avc-ft">${['Best','Second best','Third best'][UI.avt|0]} season fantasy total at each spot${nat?' across every section':''}</p><button type="button" class="btn ghost avc-sh" data-act="avshare" data-sc="${esc(sc)}" data-nat="${nat?1:0}">Share ${AV_T[UI.avt|0]} Team as a photo</button></section>`}
/* v515 (owner): share the selected team as a 1080x1920 picture (same preview/save sheet as the rank card) */
async function avCardBlob(sc,nat,ti){const AVLOGO=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='logo.png'});
  const sn=SECTIONS[sc]||SECTIONS[HOME_SEC],bb=typeof FG_SPORT!=='undefined'&&FG_SPORT==='bb',AVB=nat?avNat():avSec(sc),L=(AVB.teams&&AVB.teams[ti])||[];
  const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  try{await document.fonts.ready}catch(_){}
  const F=(w,sz,it)=>`${it?'italic ':''}${w} ${sz}px 'Barlow Condensed','Arial Narrow',sans-serif`,B=(w,sz)=>`${w} ${sz}px Jost,system-ui,sans-serif`;
  const gold=nat?'#E9C46A':'#C9D6EA',gold2=nat?'#B8860B':'#7D8FAA';
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0B1A33');gr.addColorStop(1,'#050B16');g.fillStyle=gr;g.fillRect(0,0,W,H);
  let rg=g.createRadialGradient(W/2,0,0,W/2,0,W);rg.addColorStop(0,nat?'rgba(233,196,106,.28)':'rgba(201,214,234,.2)');rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.fillRect(0,0,W,H);
  g.textAlign='center';g.fillStyle='#fff';g.font=F(900,50,1);g.fillText('VARSITY',W/2,90);
  g.fillStyle=gold;g.font=B(500,32);g.fillText(nat?'The National':'The '+sn.full,W/2,150);   /* owner Dec 8: app fonts only, no serif */
  g.font=F(800,44,1);g.fillStyle=AV_TC[ti][0];g.fillText((AV_T[ti]+' Team').toUpperCase(),W/2,205);
  let fs=124;const t1=nat?'ALL-VARSITY':'ALL-'+String(sn.name).toUpperCase();g.font=F(900,fs,1);while(g.measureText(t1).width>W-160&&fs>60){fs-=6;g.font=F(900,fs,1)}
  let tg=g.createLinearGradient(0,230,0,230+fs);tg.addColorStop(0,AV_TC[ti][1]);tg.addColorStop(.55,AV_TC[ti][0]);tg.addColorStop(1,AV_TC[ti][2]);g.fillStyle=tg;g.fillText(t1,W/2,230+fs*.9);
  g.fillStyle='rgba(245,236,215,.6)';g.font=B(500,28);g.fillText(new Date().getFullYear()+' season: '+['best','second best','third best'][ti]+' at each position',W/2,230+fs+46);
  const fx=40,fy=430,fw=W-80,fh=bb?1270:1342;
  /* spots (x %, y px inside the field): rows are 300px apart so no two players touch */
  const SP=bb?{PG:[50,110],SG:[20,480],SF:[80,480],PF:[28,880],C:[72,880]}:{LB:[50,110],DL:[80,400],DB:[20,400],WR:[15,720],TE:[85,720],QB:[50,760],RB:[28,1050],K:[72,1050]};
  g.save();g.beginPath();g.roundRect(fx,fy,fw,fh,36);g.clip();
  let fg=g.createLinearGradient(0,fy,0,fy+fh);if(bb){fg.addColorStop(0,'#2A1A0E');fg.addColorStop(1,'#1C120A')}else{fg.addColorStop(0,'#071B3A');fg.addColorStop(1,'#05122A')}g.fillStyle=fg;g.fillRect(fx,fy,fw,fh);
  if(!bb){g.fillStyle='rgba(47,107,255,.1)';for(let y=fy;y<fy+fh;y+=56)g.fillRect(fx,y,fw,2);for(let x=fx;x<fx+fw;x+=56)g.fillRect(x,fy,2,fh);
    g.fillStyle='rgba(90,150,255,.45)';for(let y=fy+136;y<fy+fh;y+=136)g.fillRect(fx,y,fw,2);
    /* blueprint field, metallic gold hash marks (owner Dec 19) */
    for(const hx of [.03,.3,.7,.97]){const x0=fx+fw*hx,gg=g.createLinearGradient(x0,0,x0+18,0);gg.addColorStop(0,'#7A520A');gg.addColorStop(.38,'#FFE9A8');gg.addColorStop(.55,'#FFC23D');gg.addColorStop(1,'#A8750F');g.fillStyle=gg;for(let y=fy+8;y<fy+fh-8;y+=22)g.fillRect(x0,y,18,4)}
    const ly=fy+126+41*(fh-362)/79-44;g.fillStyle='#5A96FF';g.fillRect(fx,ly,fw,5);
    for(const top of [1,0]){const ey=top?fy:fy+fh-80,eg=g.createLinearGradient(0,ey,0,ey+80);eg.addColorStop(0,top?'#0B2A66':'#0A2250');eg.addColorStop(1,top?'#0A2250':'#0B2A66');g.fillStyle=eg;g.fillRect(fx,ey,fw,80);const sp=g.createRadialGradient(W/2,ey+40,4,W/2,ey+40,fw*.42);sp.addColorStop(0,'rgba(60,130,255,.42)');sp.addColorStop(1,'rgba(60,130,255,0)');g.fillStyle=sp;g.fillRect(fx,ey,fw,80);
      if(AVLOGO){g.globalAlpha=.34;g.drawImage(AVLOGO,W/2-72,ey-32,144,144);g.globalAlpha=1}
      /* yellow goal post planted on the back line, uprights opening toward the field */
      {const by=top?ey:ey+80,d=top?1:-1,gp=g.createLinearGradient(W/2-18,0,W/2+18,0);gp.addColorStop(0,'#F2B800');gp.addColorStop(.45,'#FFE45C');gp.addColorStop(1,'#E6A800');g.save();g.strokeStyle=gp;g.lineCap='round';g.lineJoin='round';g.lineWidth=5;g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=6;g.beginPath();g.moveTo(W/2,by+d*1);g.lineTo(W/2,by+d*14);g.moveTo(W/2-22,by+d*40);g.lineTo(W/2-22,by+d*14);g.lineTo(W/2+22,by+d*14);g.lineTo(W/2+22,by+d*40);g.stroke();g.restore()}
      const gl=g.createLinearGradient(fx,0,fx+fw,0);gl.addColorStop(0,'#7A520A');gl.addColorStop(.3,'#FFE9A8');gl.addColorStop(.5,'#FFC23D');gl.addColorStop(.75,'#FFE9A8');gl.addColorStop(1,'#A8750F');g.fillStyle=gl;g.fillRect(fx,top?fy+77:fy+fh-80,fw,3);
      g.save();g.font=F(900,44,1);g.textAlign='center';g.textBaseline='middle';if('letterSpacing' in g)g.letterSpacing='22px';g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=6;g.fillText('VARSITY',W/2+11,top?ey+56:ey+24);g.restore()}

    g.fillStyle='rgba(245,236,215,.55)';g.font=B(700,24);}
  else{g.strokeStyle='rgba(245,236,215,.18)';g.lineWidth=3;g.beginPath();g.arc(W/2,fy+fh+120,330,0,7);g.stroke()}
  g.restore();
  g.strokeStyle=bb?'rgba(255,255,255,.1)':'rgba(90,150,255,.5)';g.lineWidth=2;g.beginPath();g.roundRect(fx,fy,fw,fh,36);g.stroke();
  const mx=Math.max(0,...L.map(x=>x.v));
  for(const x of L){
    const fq=bb?null:(AV_FB[x.pos]||[])[x.s|0]||[50,50],q=bb?SP[x.pos]||[50,600]:fq,cx=bb?Math.min(fx+fw-135,Math.max(fx+135,fx+fw*q[0]/100)):Math.min(fx+fw-95,Math.max(fx+95,fx+fw*q[0]/100)),cy=bb?fy+q[1]:fy+126+q[1]*(fh-362)/79,R=bb?58:40,p=x.p;
    {const J=bb?132:88,u=await ppJerData(p.school,p.jn,1);if(u){try{const im=new Image();im.src=u;await im.decode();g.save();if(x.v===mx){g.shadowColor=gold;g.shadowBlur=40}else{g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=18;g.shadowOffsetY=8}g.drawImage(im,cx-J/2,cy-J/2,J,J);g.restore()}catch(_){}}}
    if(!bb){g.font=F(900,26,1);const bw=g.measureText(x.pos).width+22;g.fillStyle=gold;g.beginPath();g.roundRect(cx-bw/2,cy+R-12,bw,30,7);g.fill();g.fillStyle='#070D1F';g.fillText(x.pos,cx,cy+R+11);
      let nf=32;const nm=avShort(p.name);g.font=B(700,nf);while(g.measureText(nm).width>170&&nf>20){nf-=2;g.font=B(700,nf)}g.fillStyle='#fff';g.fillText(nm,cx,cy+R+46);
      g.font=F(800,36);g.fillStyle=avMetal(g,cy+R+80-30,30,ti);g.fillText(f1(x.v),cx,cy+R+80);continue}
    g.font=F(900,32,1);const bw=g.measureText(x.pos).width+30;g.fillStyle=gold;g.beginPath();g.roundRect(cx-bw/2,cy+R-6,bw,38,8);g.fill();g.fillStyle='#070D1F';g.fillText(x.pos,cx,cy+R+23);
    let nf=36;const nm=String(p.name).replace(/ Claimed profile$/,'');g.font=B(700,nf);while(g.measureText(nm).width>250&&nf>24){nf-=2;g.font=B(700,nf)}
    g.fillStyle='#fff';g.fillText(nm,cx,cy+R+76);
    let sf=26;g.font=B(500,sf);while(g.measureText(p.school).width>250&&sf>18){sf-=2;g.font=B(500,sf)}g.fillStyle='rgba(245,236,215,.7)';g.fillText(p.school,cx,cy+R+108);
    /* points + overall on one line */
    const pt=f1(x.v),ov=(typeof ovrOf==='function'&&ovrOf(p.key))||'';
    g.font=F(800,38);const pw=g.measureText(pt).width;g.font=F(800,28);const ot=ov?'OVR '+ov:'',ow=ov?g.measureText(ot).width+26:0,gap=ov?16:0,tot=pw+gap+ow,x0=cx-tot/2,yy=cy+R+152;
    g.textAlign='left';g.fillStyle=avMetal(g,yy-34,34,ti);g.font=F(800,38);g.fillText(pt,x0,yy);
    if(ov){const bx=x0+pw+gap;g.strokeStyle=gold;g.lineWidth=2;g.fillStyle='rgba(7,13,31,.85)';g.beginPath();g.roundRect(bx,yy-30,ow,38,10);g.fill();g.stroke();g.fillStyle='#fff';g.font=F(800,28);g.fillText(ot,bx+13,yy-2)}
    g.textAlign='center';
  }
  g.fillStyle='rgba(255,255,255,.14)';g.fillRect(90,H-138,W-180,2);
  g.textAlign='left';g.fillStyle='#98A8BA';g.font=F(800,36);g.fillText(String(window.MAXPREPS&&MAXPREPS.through||'').split(' (')[0].toUpperCase()+'  ·  SEASON FANTASY POINTS',90,H-72);
  g.textAlign='right';g.fillStyle='#fff';g.font=F(900,40,1);g.fillText('VARSITY',W-90,H-72);
  return await new Promise(r=>c.toBlob(r,'image/png'));
}

function leadersHTML(rows){
  if(UI.pos!=='ALL'||UI.q||UI.school!=='ALL')return'';
  return avCard(UI.psec==='ALL'?allSec():UI.psec,UI.psec==='ALL');
}
function listHTML(){
  const rows=leagueRows();
  if(!rows.length&&UI.psec!=='ALL'&&!(UI.psec==='ALL'?allPl():vpl()).some(p=>secOfPlayer(p)===UI.psec))return `<p class="empty">No players are posted for the ${esc(SECTIONS[UI.psec].full)} yet. Pick All of ${esc(STATES[secSt(UI.psec)])} to see everyone.</p>`;
  if(!rows.length)return `<p class="empty">No players match these filters yet. Players appear here after they join and their games are reported.</p>`;
  const shown=UI.more?Math.max(8,+UI.more||8):8,vis=rows.slice(0,shown),q=UI.q.trim();
  const hero=!q&&vis.length?vis.slice(0,4):null,rest=vis;   /* Dec 13 (owner): the top 4 are trading cards on top; the list still starts at #1 */
  const left=rows.length-shown,more=rows.length>8?`<div class="t2-more">${left>0?`<button class="btn ghost sm" data-act="more">Show ${Math.min(10,left)} more (${fmtK(left)} left)</button>`:''}${shown>8?`<button class="btn ghost sm" data-act="less">Show less</button>`:''}</div>`:'';
  return (hero?t2Hero(hero):'')+`<div class="t2-sh"><h2>${q?'Search results':UI.pos==='ALL'?'Top overall':'Top '+esc(FLABEL[UI.pos]||UI.pos)}</h2>${t2Sort()}</div>`+(rest.length?`<ol class="t2-pr">${rest.map(t2Row).join('')}</ol>`:'')+more;
}
/* v710 (owner): Players of the Week folds up: tap its header (remembered per device) */
const pwShut=()=>{try{return localStorage.getItem('v_pwShut')==='1'}catch(_){return false}};
function hotHTML(sc,force){
  if(!force&&(UI.scope!=='season'||UI.pos!=='ALL'||UI.q||UI.school!=='ALL'))return'';
  const wt=weekTop(sc===undefined?vsec():sc),pd=wt.list;if(!pd.length)return'';
  const AB={passYd:'pass yds',passTD:'pass TD',rushYd:'rush yds',rushTD:'rush TD',rec:'rec',recYd:'rec yds',recTD:'rec TD',tkl:'tkl',sack:'sacks',dInt:'INT',ff:'FF',fr:'FR',dTD:'def TD',retTD:'ret TD',fgm:'FG',xpm:'XP',tfl:'TFL',pbu:'PBU',pts:'pts',reb:'reb',ast:'ast',stl:'stl',blk:'blk',tpm:'3PM'};
  const sl=st=>Object.keys(AB).filter(k=>st&&st[k]>0).sort((x,y)=>Math.abs(st[y]*PTS[y])-Math.abs(st[x]*PTS[x])).slice(0,2).map(k=>`${st[k]>=1000?st[k].toLocaleString():st[k]} ${AB[k]}`).join(' · ');
  /* owner Dec 8: a leaderboard, not boxes: rank, name, school logo + stat line on one line, points. Only #1's points go gold. */
  const row=(x,k)=>{const g=x.p.games[wt.w-1],t=sl(g&&g.stat);return `<li><button type="button" class="pwk-r${k===1?' top':''}" data-act="player" data-id="${esc(x.p.key)}">
    <span class="pwk-n">${k}</span>${av(x.p.name,x.p.school,32)}
    <span class="pwk-w"><b>${esc(x.p.name)}</b><small>${slogo(x.p.school,14)}<span>${esc(x.p.school)}${t?' · '+esc(t):''}</span></small></span>
    <span class="pwk-p"><b>${f1(x.v)}</b><i>pts</i></span></button></li>`};
  const shut=pwShut();return `<section class="card pw-card${shut?' pw-shut':''}"><button class="pw-h" data-act="pwT" aria-expanded="${!shut}"><h3>Players of the Week</h3><span class="pw-hr"><span class="pw-wk">Week ${wt.w}</span><svg class="pw-cv" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>${shut?'':`<ol class="pw-body pwk">${pd.map((x,i)=>row(x,i+1)).join('')}</ol>`}</section>`;
}
/* ---------- Stats sub-tab: position leaders, who's heating up, best single games, top teams ----------
   Built only from box-score stat lines, so it works for football and (once games are played) basketball. */
UI.stab=UI.stab||'players';UI.sx={pos:FILTERS.filter(x=>x!=='ALL')[0],k:'',per:false,tr:'up'};
const SX_DEF={QB:'passYd',RB:'rushYd',WR:'recYd',TE:'recYd',DEF:'tkl',DL:'sack',LB:'tkl',DB:'dInt',K:'fgm'};
let _sx=null;
function sxData(){
  const sc=vsec();
  if(_sx&&_sx.rev===_rev&&_sx.sc===sc&&_sx.n8===SB8.size)return _sx;
  const rows=vpl().filter(p=>!sb8(p.school)&&p.games&&p.games.some(Boolean)).map(p=>{
    const gs=p.games.map((g,i)=>g&&g.stat?{w:i+1,s:g.stat,v:pts(g.stat)}:null).filter(Boolean);
    const tot=sum(gs.map(x=>x.s)),fp=Math.round(gs.reduce((a,x)=>a+x.v,0)*10)/10;
    return{p,gs,tot,fp,n:p.totN||gs.length}}).filter(x=>x.n);
  const tt=secTot(sc),W=rows.reduce((m,x)=>Math.max(m,x.gs[x.gs.length-1].w),0);
  const lines=rows.flatMap(x=>x.gs.map(g=>({p:x.p,w:g.w,s:g.s,v:g.v})));
  /* form: last three games against everything before them, for players who played in the last two weeks */
  const form=(tt?[]:rows).filter(x=>x.n>=5&&x.gs[x.n-1].w>=W-1).map(x=>{const l3=x.gs.slice(-3),pr=x.gs.slice(0,-3),a=l3.reduce((s,g)=>s+g.v,0)/3,b=pr.reduce((s,g)=>s+g.v,0)/pr.length;return{...x,l3:a,pr:b,d:a-b}});
  const sch={};rows.forEach(x=>{const s=x.p.school;if(!s)return;const o=sch[s]=sch[s]||{s,v:0,n:0,top:null};o.v+=x.fp;o.n=Math.max(o.n,x.n);if(!o.top||x.fp>o.top.fp)o.top=x});
  const teams=Object.values(sch).filter(t=>t.n>=3).map(t=>({...t,pg:t.v/t.n})).sort((a,b)=>b.pg-a.pg);
  const byPos={};rows.forEach(x=>{const k=x.p.pos||'?';byPos[k]=(byPos[k]||0)+x.fp});
  _sx={rev:_rev,sc,n8:SB8.size,tot:tt,rows,W,lines,form,teams,byPos};return _sx;
}
const sxFields=pos=>(FIELDS[pos]||FIELDS.DEF||[]).filter(k=>(PTS[k]||0)>=0);
const sxFmt=(v,dec)=>dec?f1(v):Math.round(v).toLocaleString();
function sxSpark(gs){
  const v=gs.map(g=>g.v),mx=Math.max(...v,1),n=v.length,W=72,H=24,X=i=>n<2?W/2:i*(W-4)/(n-1)+2,Y=x=>H-2-(x/mx)*(H-4);
  const pts_=v.map((x,i)=>X(i).toFixed(1)+','+Y(x).toFixed(1)).join(' ');
  return `<svg class="sx-sp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts_}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" opacity=".45"/><polyline points="${v.slice(-3).map((x,j)=>X(n-3+j).toFixed(1)+','+Y(x).toFixed(1)).join(' ')}" fill="none" stroke="#FFC23D" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(n-1).toFixed(1)}" cy="${Y(v[n-1]).toFixed(1)}" r="2.6" fill="#FFC23D"/></svg>`;
}
const sxWho=(p,extra,l3)=>`${av(p.name,p.school,34)}<span class="sx-who">${T10W(p,`<b>${esc(p.name)}</b>`)}<small>${pb(p.pos,p.sub,p.est)}<span>${esc(p.school)}</span>${extra||''}</small>${l3?`<em class="sx-l3">${esc(l3)}</em>`:''}</span>`;
function sxLeaders(D){
  const P=FILTERS.filter(x=>x!=='ALL'&&(!D.sc||x!=='TE'||SECP[D.sc].hasTE)),pos=P.includes(UI.sx.pos)?UI.sx.pos:P[0];
  const fl=sxFields(pos).filter(k=>D.rows.some(x=>posMatch(x.p,pos)&&x.tot[k]>0));
  const k=UI.sx.k==='fp'||UI.sx.k==='ovr'||fl.includes(UI.sx.k)?UI.sx.k:(fl.includes(SX_DEF[pos])?SX_DEF[pos]:fl[0]||'fp'),per=UI.sx.per&&k!=='ovr';
  const val=x=>{if(k==='ovr')return ovrOf(x.p.key);const t=k==='fp'?x.fp:(x.tot[k]||0);return per?t/x.n:t};
  const L=D.rows.filter(x=>posMatch(x.p,pos)&&(!per||x.n>=3)).map(x=>({x,v:val(x)})).filter(y=>y.v>0).sort((a,b)=>b.v-a.v).slice(0,10);
  const mx=L.length?L[0].v:1,dec=k!=='ovr'&&(per||k==='fp');
  const lab=k==='ovr'?'Overall':k==='fp'?'Fantasy pts':(LABEL[k]||k);
  return `<section class="card sx-card"><div class="qh"><h3>Position leaders</h3><span class="muted">${per?'per game, 3+ games':'season totals'}</span></div>
    <div class="chips sx-chips" role="group" aria-label="Position">${P.map(x=>`<button class="chip" data-act="sxPos" data-v="${x}" aria-pressed="${x===pos}">${x}</button>`).join('')}</div>
    <div class="sx-row2"><div class="chips sx-chips sx-stat" role="group" aria-label="Stat">${['ovr','fp',...fl].map(s=>`<button class="chip" data-act="sxK" data-v="${s}" aria-pressed="${s===k}">${s==='ovr'?'Overall':s==='fp'?'Fantasy pts':esc(LABEL[s]||s)}</button>`).join('')}</div>
      <div class="pr-seg sx-per" role="group" aria-label="Totals or per game"><button data-act="sxPer" data-v="0" aria-pressed="${!per}">Total</button><button data-act="sxPer" data-v="1" aria-pressed="${per}">Per game</button></div></div>
    ${L.length?`<ol class="sx-list">${L.map((y,i)=>`<li><button class="sx-li ${i===0?'sx-top':''}" data-act="player" data-id="${esc(y.x.p.key)}"><span class="sx-rk">${i+1}</span>${sxWho(y.x.p,`<span>· ${y.x.n} gp</span>`)}<span class="sx-val"><b>${sxFmt(y.v,dec)}</b><i class="sx-bar"><i style="width:${Math.max(4,y.v/mx*100).toFixed(1)}%"></i></i></span></button></li>`).join('')}</ol>`:`<p class="empty">No ${esc(lab.toLowerCase())} recorded at this position yet.</p>`}
  </section>`;
}
/* v566 (owner): basketball "Per game leaders": top 10 players of the whole league by points, rebounds, assists, steals, blocks or fantasy points per game.
   Needs 3 games once someone has played that many; early in the season it needs as many as the most-played player has (at least 1). */
function sxPG(D){
  if(FG_SPORT!=='bb')return '';
  const gp=D.rows.reduce((m,x)=>Math.max(m,x.n),0),mg=Math.max(1,Math.min(3,gp)),ks=[['fp','Fantasy pts'],['pts','Points'],['reb','Rebounds'],['ast','Assists'],['stl','Steals'],['blk','Blocks']];
  const k=ks.some(x=>x[0]===UI.sx.pg)?UI.sx.pg:'fp';
  const L=D.rows.filter(x=>x.n>=mg).map(x=>({x,v:(k==='fp'?x.fp:(x.tot[k]||0))/x.n})).filter(y=>y.v>0).sort((a,b)=>b.v-a.v||b.x.n-a.x.n).slice(0,10),mx=L.length?L[0].v:1,lab=(ks.find(x=>x[0]===k)||[0,''])[1];
  return `<section class="card sx-card"><div class="qh"><h3>Per game leaders</h3><span class="muted">${mg>1?mg+'+ games':'averages, 1+ game'}</span></div>
    <div class="chips sx-chips sx-stat" role="group" aria-label="Per game stat">${ks.map(([s,l])=>`<button class="chip" data-act="sxPG" data-v="${s}" aria-pressed="${s===k}">${l}</button>`).join('')}</div>
    ${L.length?`<ol class="sx-list">${L.map((y,i)=>`<li><button class="sx-li ${i===0?'sx-top':''}" data-act="player" data-id="${esc(y.x.p.key)}"><span class="sx-rk">${i+1}</span>${sxWho(y.x.p,`<span>· ${y.x.n} gp</span>`)}<span class="sx-val"><b>${f1(y.v)}</b><i class="sx-bar"><i style="width:${Math.max(4,y.v/mx*100).toFixed(1)}%"></i></i></span></button></li>`).join('')}</ol>`:`<p class="empty">No ${esc(lab.toLowerCase())} per game yet.</p>`}
  </section>`;
}
function sxForm(D){
  const up=UI.sx.tr!=='down',all=[...D.form].sort((a,b)=>up?b.d-a.d:a.d-b.d).filter(x=>up?x.d>0:x.d<0&&x.gs[x.gs.length-1].v>0),L=all.slice(0,5);   /* owner: just 5 people; Cooling skips anyone whose last game was 0 (likely hurt) */
  return `<section class="card sx-card"><div class="qh"><h3>${up?'On the rise':'Cooling off'}</h3><div class="pr-seg sx-tr" role="group" aria-label="Trend"><button data-act="sxTr" data-v="up" aria-pressed="${up}">Rising</button><button data-act="sxTr" data-v="down" aria-pressed="${!up}">Cooling</button></div></div>
    <p class="muted sx-note">Last 3 games against the rest of the season, in fantasy points per game.</p>
    ${L.length?`<ol class="sx-list">${L.map(x=>`<li><button class="sx-li" data-act="player" data-id="${esc(x.p.key)}">${sxWho(x.p)}${sxSpark(x.gs)}<span class="sx-tv ${up?'up':'dn'}"><b>${up?'▲':'▼'} ${f1(Math.abs(x.d))}</b><small>${f1(x.pr)} → ${f1(x.l3)}</small></span></button></li>`).join('')}</ol>`:`<p class="empty">${D.tot?'Week-by-week games for this section are loading in.':'Not enough games yet to spot a trend.'}</p>`}
  </section>`;
}
function sxBest(D){
  if(D.tot)return `<section class="card sx-card"><div class="qh"><h3>Best single games</h3></div><p class="empty">Week-by-week games for this section are loading in.</p></section>`;
  const L=[...D.lines].sort((a,b)=>b.v-a.v).slice(0,8);
  return `<section class="card sx-card"><div class="qh"><h3>Best single games</h3><span class="muted">this season</span></div>
    <ol class="sx-list">${L.map((x,i)=>`<li><button class="sx-li" data-act="player" data-id="${esc(x.p.key)}"><span class="sx-rk">${i+1}</span>${sxWho(x.p,`<span>· Week ${x.w}</span>`,line(x.p.pos,x.s))}<span class="sx-bg"><b>${f1(x.v)}</b><small>pts</small></span></button></li>`).join('')}</ol>
  </section>`;
}
function sxTeams(D){
  const L=D.teams.slice(0,8),mx=L.length?L[0].pg:1;
  const tot=Object.values(D.byPos).reduce((a,b)=>a+b,0)||1,order=Object.entries(D.byPos).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  const share=`<div class="sx-share" aria-label="Share of fantasy points by position">${order.map(([k,v])=>`<i class="pos-bg ${k}" style="flex:${v}" title="${k} ${Math.round(v/tot*100)}%"></i>`).join('')}</div>
    <div class="sx-leg">${order.map(([k,v])=>`<span><i class="pos-bg ${k}"></i>${k} <b>${Math.round(v/tot*100)}%</b></span>`).join('')}</div>`;
  return `<section class="card sx-card"><div class="qh"><h3>Top teams</h3><span class="muted">fantasy pts per game</span></div>
    <ol class="sx-list">${L.map((t,i)=>`<li><div class="sx-li sx-team"><span class="sx-rk">${i+1}</span>${D.sc?`<span class="sx-tl">${sbLogo(t.s,30)}</span><span class="sx-who"><b>${secTlk(D.sc,t.s)}</b>`:`<button class="sx-tl" data-act="team" data-t="${esc(t.s)}" aria-label="Open ${esc(t.s)}">${slogo(t.s,30)}</button><span class="sx-who"><b><button class="sx-lnk sx-tn" data-act="team" data-t="${esc(t.s)}">${esc(t.s)}</button></b>`}<small>Top player: <button class="sx-lnk" data-act="player" data-id="${esc(t.top.p.key)}">${esc(t.top.p.name)}</button></small></span><span class="sx-val"><b>${f1(t.pg)}</b><i class="sx-bar"><i style="width:${(t.pg/mx*100).toFixed(1)}%"></i></i></span></div></li>`).join('')}</ol>
    <div class="qh sx-sub"><h3>Where the points come from</h3></div>${share}
  </section>`;
}
function statsHTML(){
  const D=sxData();
  if(!D.rows.length){
    const ds=((typeof GAMES!=='undefined'&&GAMES&&GAMES.games)||[]).map(g=>g.d).filter(Boolean).sort(),d0=ds.find(d=>d>=TODAY());
    return `<section class="card sx-empty"><b>Stats start after the first games${d0?' on '+esc(fmtDate(d0,1)):''}.</b><span>Leaders, hot streaks and the best single games fill in here as box scores come in.</span></section>`;
  }
  /* owner Dec 8: no count tiles and no First Team here (it lives on Rankings); the screen opens on the position leaders */
  return `${sxLeaders(D)}${sxPG(D)}
    <div class="sx-two">${sxForm(D)}${sxBest(D)}</div>
    ${sxTeams(D)}`;
}
/* ---------- redesign step 2 (Dec 2026): the Players, Play and Scores landing screens ----------
   Players opens on your section's rankings, Scores on this week's games, Play on the Bowl and the minigames.
   The state/section map lives in a sheet behind a small pill (UI.t2a = 'psec' for Players, 'sb' for Scores). */
const T2P={caret:'<path d="M6 9l6 6 6-6"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',chev:'<path d="M9 5l7 7-7 7"/>'};
const t2ic=(k,w)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w||2.2}" stroke-linecap="round" stroke-linejoin="round">${T2P[k]}</svg>`;
const t2Bar=(items,act,cur,right)=>`<div class="t2-bar">${items.length?`<div class="t2-tabs${items.length>3?' many':''}" role="group" aria-label="View">${items.map(([v,l])=>`<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${cur===v}">${esc(l)}</button>`).join('')}</div>`:''}${right||''}</div>`;
const t2AreaNm=act=>{const c=act==='psec'?UI.psec:UI.sb;return c==='ALL'?'All of '+(STATES[curSt('ALL')]||''):SECTIONS[c]?SECTIONS[c].name:'Pick a section'};
const t2Pill=act=>`<button type="button" class="t2-pill" data-act="t2Area" data-v="${act}" aria-haspopup="dialog" aria-label="Section: ${esc(t2AreaNm(act))}. Tap to change"><span>${esc(t2AreaNm(act))}</span>${t2ic('caret',2.4)}</button>`;
/* the sheet: that state's section map (or the US map after Change state); picking a section closes it */
function t2Sheet(act,inner){const us=UI.stMap||!inner;
  return `<div class="t2-sheet" role="dialog" aria-modal="true" aria-label="${us?'Pick a state':'Pick a section'}"><button type="button" class="bg" data-act="t2AreaX" aria-label="Close" tabindex="-1"></button><div class="pn"><i class="gr" aria-hidden="true"></i><div class="hd"><h3>${us?'Pick a state':'Pick a section'}</h3><button type="button" data-act="t2AreaX" aria-label="Close">${t2ic('x',2.4)}</button></div>${us?usMapHTML(act):inner}</div></div>`}
/* schools of the players in your starting lineups (every league you are in), for the dot on Scores */
function t2Starters(){const s=new Set();try{if(!ME.uid)return s;myGroups().forEach(g=>{const L=lineupOf(g.id,ME.uid)||{};for(const k in L){if(/^BN/.test(k)||!L[k])continue;const p=pByKey(L[k]);if(p&&p.school)s.add(p.school)}})}catch(_){}return s}
const t2Day=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'}):'Date to be set';
const t2Ini=n=>`<span class="t2-ini" aria-hidden="true">${esc(String(n||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</span>`;
/* one game: both teams stacked (winner bright, loser muted), score or start time on the right */
function t2Game(o){const done=o.as!=null&&o.hs!=null,hw=done&&(o.fw?o.fw==='h':o.hs>o.as),aw=done&&(o.fw?o.fw==='a':o.as>o.hs);
  const tm=(n,L,G,sc,w,seed)=>`<div class="t2-tm${done&&!w?' l':''}">${G||t2Ini(n)}<span class="t2-tn">${seed?`<small class="gm-seed">${esc(String(seed))}</small>`:''}${L}${o.st&&o.st.has(n)?'<i class="t2-yd" title="One of your starters plays"></i>':''}</span>${done?`<b>${sc}</b>`:''}</div>`;
  return `<div class="t2-gm${o.mine?' mine':''}"><div class="t2-tms">${tm(o.a,o.aL,o.aG,o.as,aw,o.sa)}${tm(o.h,o.hL,o.hG,o.hs,hw,o.sh)}</div><div class="t2-mt">${done?'<b>Final</b>':`<b class="up">${esc(o.time||'Upcoming')}</b>`}${o.lab?esc(o.lab):''}${o.note?`<em>${esc(o.note)}</em>`:''}</div></div>`}
const t2Lk=h=>h&&h[0]==='<'?h:`<span>${h}</span>`;
const t2T=t=>{const m=/^(\d\d?):(\d\d)/.exec(t||'');if(!m)return t||'';const h=+m[1];return (h%12||12)+':'+m[2]+(h>=12?' PM':' AM')};
const t2SD=(g,st,mine)=>t2Game({a:g.a,h:g.h,as:g.as,hs:g.hs,fw:g.fw,aL:t2Lk(tlk(g.a)),hL:t2Lk(tlk(g.h)),aG:slogo(g.a,22),hG:slogo(g.h,22),sa:g.sa,sh:g.sh,time:g.time||t2T(g.t),
  lab:String(g.dv||(g.k==='P'?'Playoffs':g.k==='L'?'League':'')).replace(/^Division /,'Div. '),note:g.fw?'Forfeit':'',st,mine:!!mine&&(g.h===mine||g.a===mine)});
const t2SB=(g,D,st)=>t2Game({a:g.away,h:g.home,as:g.as,hs:g.hs,aL:t2Lk(sbTeamLink(sbTD(D,g.away_id,g.away),g.away)),hL:t2Lk(sbTeamLink(sbTD(D,g.home_id,g.home),g.home)),aG:sbLogo(g.away,22),hG:sbLogo(g.home,22),time:g.time||'',note:g.forfeit?'Forfeit':'',st});
/* games grouped by day, oldest day first; your starters' games first inside a day */
function t2Days(list,dOf,row,st){const by={};list.forEach(g=>{const d=dOf(g)||'';(by[d]=by[d]||[]).push(g)});
  return Object.keys(by).sort().map(d=>{const l=by[d],fin=l.filter(g=>g.hs!=null&&g.as!=null).length;
    if(st&&st.size)l.sort((a,b)=>((st.has(b.h||b.home)||st.has(b.a||b.away))-(st.has(a.h||a.home)||st.has(a.a||a.away))));
    return `<div class="t2-sh"><h2>${esc(t2Day(d))}</h2><span>${fin===l.length?(l.length===1?'Final':l.length+' finals'):`${l.length} ${l.length===1?'game':'games'}${fin?' · '+fin+' final':''}`}</span></div><div class="t2-gl">${l.map(row).join('')}</div>`}).join('')}
const t2Leg=(list,st)=>st.size&&list.some(g=>st.has(g.h||g.home)||st.has(g.a||g.away))?'<span class="t2-leg"><i class="t2-yd" aria-hidden="true"></i>Your starters</span>':'';
const t2Sel=(act,opts,cur,all,lab)=>`<label class="t2-sel"><select data-act="${act}" aria-label="${lab}"><option value="ALL">${all}</option>${opts.map(x=>`<option ${cur===x?'selected':''}>${esc(x)}</option>`).join('')}</select>${t2ic('caret',2.4)}</label>`;
/* Players: the #1 card, ranked rows with a compare button, the sort menu, the compare bar */
const t2V=x=>UI.rank==='ovr'?(ovrOf(x.p.key)||'-'):bigV(x.a);
const t2Lab=()=>UI.rank==='ovr'?'overall':UI.rank==='prev'?(GAME_L==='Game'?'last game pts':'last week pts'):UI.rank==='pg'&&GAME_L==='Game'?'pts per game':'fantasy pts';
const t2PC=p=>({QB:'var(--qb)',RB:'var(--rb)',WR:'var(--wr)',TE:'var(--te)',K:'var(--accent)'})[p.pos]||'var(--bar,#3D7BFF)';

/* owner Dec 19: the gold numbers on the football board catch a glare as the phone tilts (mouse on desktop, a slow sweep with no sensor) */
(()=>{if(window._avTilt)return;window._avTilt=1;const R=document.documentElement,set=v=>{R.style.setProperty('--gl',Math.max(0,Math.min(1,v)).toFixed(3));R.classList.add('av-tilt')};
  addEventListener('deviceorientation',e=>{if(e.gamma!=null)set((e.gamma+35)/70)},{passive:true});
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse')set(e.clientX/innerWidth)},{passive:true});
  document.addEventListener('click',e=>{if(!window._avPerm&&e.target.closest&&e.target.closest('.avc')&&typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission){window._avPerm=1;DeviceOrientationEvent.requestPermission().catch(()=>0)}})})();
