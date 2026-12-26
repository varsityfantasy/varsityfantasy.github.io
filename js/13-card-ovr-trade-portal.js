function cardArt(id,r,s=54){if(id.startsWith('hc:'))return hcArt(id,r,s);if(id.startsWith('dc:'))return duoArt(id,r,s);if(id.startsWith('sc:')&&SPEC[id.split(':')[1]])return edFront(id,r,s);if(id.startsWith('sc:'))return cardArt('pc:'+id.split(':').pop(),r,s); /* retired special styles (Arcade, Prizm, ...) show as the normal card */if(id.startsWith('ac:'))return achArt(id,s);const c=cardInfo(id),R=RAR[r]||RAR.c;
  if(c.team)return edTeam(id,r,s);
  if(c.key)return edFront(id,r,s);
  /* v415 player card (shield): OVR (ovr.js, from the OVR sheets), position and class top-left, school crest, last name, and on full-size cards the school and
     this season's key stats. Under 80 px tall only the OVR and the crest fit. */
  const q=c.key?pByKey(c.key):null,o=ovrOf(c.key),sm=s<80,xl=s>=200,ps=q?(q.pos==='DEF'?(q.sub||'DEF'):q.pos):'',gr=q?(['','FR','SO','JR','SR'][q.gr]||''):'',lg=logoFor(c.school),st=xl?pcStats(q):[],full=xl&&st.length>0,hz=Math.round(s*(sm?.34:full?.41:.47));
  /* v439: school colours, top-overall looks, editions and the print number (see the v439 CSS note) */
  const col=schCol(c.school),tier=o>=99?'club':o>=90?'elite':'',pw=!!q&&isPOTW(q),dv=poDiv(c.school),ser=xl?pcSerial(id,r):'';
  return `<span class="tcard pc2 pc-${r||'c'} ${sm?'pc-s':''} ${full?'pc-xl':''} ${xl?'pv-big':''} ${col?'pv-sc':''} ${tier?'pv-'+tier:''} ${pw?'pv-potw':''} ${dv?'pv-po':''}" style="--rc:${R.c};${col?`--sc1:${col[0]};--sc2:${col[1]};`:''}width:${Math.round(s*.72)}px;height:${s}px;font-size:${(s/100).toFixed(2)}px"><span class="pc-f"></span><span class="pc-in"><span class="pc-pt"></span><span class="pc-ry"></span>${sm?'':`<span class="pc-ph"></span><span class="pc-sl"></span>${tier?`<i class="pc-tab">${tier==='club'?'99 Club':'Elite'}</i>`:''}${pw?`<i class="pc-pw">★ Player of the Week ★</i>`:''}${dv?`<span class="pc-po"><b>PLAYOFFS<br>${poShort(dv)}</b></span>`:''}${ser?`<i class="pc-no">${ser}</i>`:''}${lg?`<span class="pc-ch">${cutImg(c.school,Math.round(s*.15))}</span>`:''}`}<span class="pc-o"><b class="pc-n">${o||'–'}</b>${sm?'':`<i class="pc-p">${esc(ps||'')}</i>${gr?`<i class="pc-g">${gr}</i>`:''}`}</span><span class="pc-a">${sm?(lg?cutImg(c.school,hz):av(c.name,c.school,Math.round(s*.26))):`<b class="pc-mono">${esc(String(c.name).split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase())}</b>`}</span>${sm?'':`<span class="pc-b"><b class="pc-nm">${esc(lastN(c.name))}</b><i class="pc-sc">${esc(c.school||'')}</i>${xl?`${st.length?`<span class="pc-st">${st.map(x=>`<span><b>${esc(String(x[0]))}</b><i>${x[1]}</i></span>`).join('')}</span>`:''}`:''}<i class="pc-r">${R.n}</i></span>`}<span class="pc-fx"></span></span></span>`}
/* the season stats on a full-size card: the position's three key stats (football); fantasy points per game when there are no key stats or in basketball once it has stats */
const PC_KEYS={QB:[['passYd','PASS YD'],['passTD','PASS TD'],['rushYd','RUSH YD']],RB:[['rushYd','RUSH YD'],['rushTD','RUSH TD'],['recYd','REC YD']],WR:[['recYd','REC YD'],['rec','CATCHES'],['recTD','REC TD']],TE:[['recYd','REC YD'],['rec','CATCHES'],['recTD','REC TD']],DL:[['tkl','TACKLES'],['sack','SACKS'],['tfl','TFL']],LB:[['tkl','TACKLES'],['tfl','TFL'],['sack','SACKS']],DB:[['tkl','TACKLES'],['dInt','INT'],['pbu','PBU']],K:[['fgm','FG MADE'],['xpm','PAT MADE']]};
function pcStats(q){if(!q)return [];const g=(q.games||[]).filter(x=>x&&x.stat);if(!g.length)return [];const ks=FG_SPORT==='bb'?null:PC_KEYS[q.pos==='DEF'?q.sub:q.pos];
  if(!ks){const t=g.reduce((a,x)=>a+pts(x.stat),0);return t>0?[[f1(t/g.length),'PTS / GAME'],[g.length,'GAMES']]:[]}
  const out=ks.map(([k,l])=>[(Math.round(g.reduce((a,x)=>a+(+x.stat[k]||0),0)*10)/10).toLocaleString('en-US'),l]);return out.some(x=>x[0]!=='0')?out:[]}
/* school logos as cut-outs (owner, Dec 24: "their logo isn't cut out correctly"). School logos come with a flat background baked in. cutArt() floods that background away from
   the edges, takes the leftover colour out of the soft edge pixels, drops stray lines and specks, and draws a thin white die-cut edge (like a sticker), so a logo in the
   school's own colours still shows on a card of that colour. A logo with no flat background (photo, gradient) becomes a round patch (cutPatch). Checked on 260 schools.
   Card images carry data-cut="<school>" and are filled in when the cut-out is ready; big ones add data-cuthi and use the 512 px original. */
const _cut={},CUT_T={Central:120,Julian:16,"Bishop's":0,Calipatria:0,'Preuss UCSD':0,Ramona:0,'The Cambridge School':0};   /* background tolerance for logos the default gets wrong; 0 = round patch */
function cutArt(im,opt){opt=opt||{};const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,N=w*h,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  const d=x.getImageData(0,0,w,h),a=d.data,bd=[];for(let i=0;i<w;i++)bd.push(i,N-w+i);for(let j=1;j<h-1;j++)bd.push(j*w,j*w+w-1);
  const clear=bd.filter(i=>a[i*4+3]<40).length/bd.length,bg=new Uint8Array(N);let c=null,cut=false;
  const df=i=>{const r=a[i*4]-c[0],g=a[i*4+1]-c[1],b=a[i*4+2]-c[2];return Math.sqrt(r*r*.9+g*g*1.2+b*b*.9)};
  const mode=L=>{const k={};let t='';for(const i of L){if(a[i*4+3]<40||bg[i])continue;const q=(a[i*4]>>4)+','+(a[i*4+1]>>4)+','+(a[i*4+2]>>4);(k[q]=k[q]||[]).push(i);if(!t||k[q].length>k[t].length)t=q}if(!t)return 0;const m=k[t];c=[0,1,2].map(j=>m.reduce((s,i)=>s+a[i*4+j],0)/m.length);return L.filter(i=>a[i*4+3]>=40&&df(i)<34).length/L.length};
  const flood=(from,T)=>{const st=[];let n=0;for(const i of from)if(!bg[i]&&(a[i*4+3]<40||df(i)<=T)){bg[i]=1;st.push(i);n++}while(st.length){const i=st.pop(),q=i%w;for(const z of [q?i-1:-1,q<w-1?i+1:-1,i>=w?i-w:-1,i<N-w?i+w:-1])if(z>=0&&!bg[z]&&(a[z*4+3]<40||df(z)<=T)){bg[z]=1;n++;st.push(z)}}return n};
  const rim=()=>{const L=[];for(let i=0;i<N;i++){if(bg[i])continue;const q=i%w;if((q&&bg[i-1])||(q<w-1&&bg[i+1])||(i>=w&&bg[i-w])||(i<N-w&&bg[i+w]))L.push(i)}return L};
  if(clear>.5){c=[255,255,255];const st=bd.filter(i=>a[i*4+3]<40);c=[-999,-999,-999];flood(st,1);cut=true;c=null}
  else{let s=mode(bd);if(s>=.42||opt.T){let n=flood(bd,opt.T||38);cut=n>0;
      /* a frame around a second flat square: peel once or twice more */
      for(let k=0;k<2&&n<N*.16;k++){const L=rim();if(!L.length||mode(L)<.55)break;const m=flood(L,40);if(!m||n+m>N*.9)break;n+=m}
      if(n>N*.975||n<N*.02)cut=false}}
  /* what is left is still one flat square (a tile behind the logo): take that tile off too */
  if(cut)for(let k=0;k<2;k++){let x0=w,y0=h,x1=-1,y1=-1,n=0;for(let i=0;i<N;i++)if(!bg[i]&&a[i*4+3]>=40){n++;const q=i%w,r=(i-q)/w;if(q<x0)x0=q;if(q>x1)x1=q;if(r<y0)y0=r;if(r>y1)y1=r}
    if(x1<0||n<(x1-x0+1)*(y1-y0+1)*.94)break;const L=rim().concat(bd.filter(i=>!bg[i])),o=c;if(mode(L)<.45){c=o;break}const sv=bg.slice(),m=flood(L,opt.T||38);if(m>n*.96||m<n*.03){bg.set(sv);c=o;break}}
  if(!cut)return null;
  /* a hairline along one side of the picture (scanned or cropped logos): clear those rows and columns */
  const E=Math.max(2,Math.round(w*.022)),G=Math.max(2,Math.round(w*.012)),cov=(f,n)=>{let k=0;for(let j=0;j<n;j++)if(!bg[f(j)])k++;return k/n};
  for(const [f,n] of [[k=>j=>k*w+j,w],[k=>j=>(h-1-k)*w+j,w],[k=>j=>j*w+k,h],[k=>j=>j*w+w-1-k,h]])for(let k=0;k<E;k++)if(cov(f(k),n)>.5&&cov(f(k+G+1),n)<.3){for(let q=0;q<=k+1;q++)for(let j=0;j<n;j++)bg[f(q)(j)]=1}
  /* holes: flat background trapped inside the artwork stays (letters keep their white), specks and dust go */
  const lab=new Int32Array(N).fill(-1),comp=[],box=[];for(let i=0;i<N;i++){if(bg[i]||lab[i]>=0)continue;const id=comp.length,st=[i],B=[w,h,-1,-1];lab[i]=id;let n=0;while(st.length){const p=st.pop(),q=p%w,r=(p-q)/w;n++;if(q<B[0])B[0]=q;if(q>B[2])B[2]=q;if(r<B[1])B[1]=r;if(r>B[3])B[3]=r;for(const z of [q?p-1:-1,q<w-1?p+1:-1,p>=w?p-w:-1,p<N-w?p+w:-1,q&&p>=w?p-w-1:-1,q<w-1&&p>=w?p-w+1:-1,q&&p<N-w?p+w-1:-1,q<w-1&&p<N-w?p+w+1:-1])if(z>=0&&!bg[z]&&lab[z]<0){lab[z]=id;st.push(z)}}comp.push(n);box.push(B)}
  const big=Math.max(...comp,1);
  /* leftover frame lines: a long hairline, or an L of hairlines, against the outside of the picture */
  const M=box[comp.indexOf(big)]||[0,0,w,h],scrap=comp.map((n,k)=>{const B=box[k],bw=B[2]-B[0]+1,bh=B[3]-B[1]+1,thin=n/(bw+bh),out=B[0]<w*.07||B[1]<h*.07||B[2]>w*.93||B[3]>h*.93||B[1]>=M[3]-1||B[3]<=M[1]+1||B[0]>=M[2]-1||B[2]<=M[0]+1;return n<big*.2&&out&&(thin<w*.016&&Math.max(bw,bh)>w*.4||Math.min(bw,bh)<w*.022&&Math.max(bw,bh)>Math.min(bw,bh)*4)});
  for(let i=0;i<N;i++)if(!bg[i]&&(comp[lab[i]]<Math.max(6,N*.00028,big*.0012)||scrap[lab[i]]))bg[i]=1;
  /* soft edge: how much of the background shows in each edge pixel, measured against the solid colour just inside it; then that background is taken out of the colour */
  const al=new Float32Array(N);for(let i=0;i<N;i++)al[i]=bg[i]?0:a[i*4+3]/255;
  if(c){const ring=[];const R=2,seen=new Uint8Array(N);let cur=rim();for(let k=0;k<R;k++){const nx=[];for(const i of cur){if(seen[i])continue;seen[i]=1;ring.push(i);const q=i%w;for(const z of [q?i-1:-1,q<w-1?i+1:-1,i>=w?i-w:-1,i<N-w?i+w:-1])if(z>=0&&!bg[z]&&!seen[z])nx.push(z)}cur=nx}
    const src=a.slice();for(const i of ring){const q=i%w,r=(i-q)/w;let best=-1,bv=-1;for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const u=q+dx,v=r+dy;if(u<0||v<0||u>=w||v>=h)continue;const z=v*w+u;if(bg[z]||seen[z])continue;const e=Math.sqrt((src[z*4]-c[0])**2+(src[z*4+1]-c[1])**2+(src[z*4+2]-c[2])**2)-Math.hypot(dx,dy)*6;if(e>bv){bv=e;best=z}}
      if(best<0)continue;const f=[0,1,2].map(j=>src[best*4+j]),den=f.reduce((s,v,j)=>s+(v-c[j])**2,0);if(den<900)continue;let t=f.reduce((s,v,j)=>s+(v-c[j])*(src[i*4+j]-c[j]),0)/den;t=Math.max(0,Math.min(1,t));
      const o=[0,1,2].map(j=>c[j]+(f[j]-c[j])*t),er=Math.hypot(o[0]-src[i*4],o[1]-src[i*4+1],o[2]-src[i*4+2]);if(er>46)continue;al[i]*=t;for(let j=0;j<3;j++)a[i*4+j]=f[j]}}
  let wh=0,op=0;for(let i=0;i<N;i++){a[i*4+3]=Math.round(al[i]*255);if(al[i]>.6){op++;if(Math.min(a[i*4],a[i*4+1],a[i*4+2])>225)wh++}}const pale=wh>op*.86;   /* an all-white logo gets a dark hairline instead of a white edge */
  x.putImageData(d,0,0);
  let x0=w,y0=h,x1=-1,y1=-1;for(let i=0;i<N;i++)if(a[i*4+3]>40){const q=i%w,r=(i-q)/w;if(q<x0)x0=q;if(q>x1)x1=q;if(r<y0)y0=r;if(r>y1)y1=r}if(x1<0)return null;
  /* square, sharp size, white die-cut edge drawn under it */
  const S=opt.size||320,bw=x1-x0+1,bh=y1-y0+1,e=S*(opt.edge==null?.021:opt.edge)*(pale?.5:1),sc=(S-2*e-4)/Math.max(bw,bh),o=document.createElement('canvas');o.width=o.height=S;const g=o.getContext('2d');g.imageSmoothingQuality='high';
  const L=(S-bw*sc)/2,Tp=(S-bh*sc)/2,put=(G,ax,ay)=>G.drawImage(cv,x0,y0,bw,bh,L+ax,Tp+ay,bw*sc,bh*sc);
  if(e>0){const m=document.createElement('canvas');m.width=m.height=S;const G=m.getContext('2d');G.imageSmoothingQuality='high';for(let k=0;k<40;k++){const t=k/40*Math.PI*2;put(G,Math.cos(t)*e,Math.sin(t)*e);if(k%2)put(G,Math.cos(t)*e*.5,Math.sin(t)*e*.5)}put(G,0,0);G.globalCompositeOperation='source-in';G.fillStyle=pale?'rgba(0,0,0,.55)':'#fff';G.fillRect(0,0,S,S);for(let k=0;k<(pale?1:3);k++)g.drawImage(m,0,0)}
  put(g,0,0);return o}
/* a logo whose background can't be taken off (a photo, a gradient) becomes a clean round patch */
function cutPatch(im,S){S=S||320;const o=document.createElement('canvas');o.width=o.height=S;const g=o.getContext('2d'),w=im.naturalWidth,h=im.naturalHeight,z=S/Math.max(w,h);g.imageSmoothingQuality='high';g.fillStyle='#fff';g.beginPath();g.arc(S/2,S/2,S/2-1,0,7);g.fill();g.beginPath();g.arc(S/2,S/2,S*.47,0,7);g.clip();g.fillStyle='#fff';g.fillRect(0,0,S,S);g.drawImage(im,(S-w*z)/2,(S-h*z)/2,w*z,h*z);return o}
function cutLogo(sc,hu){const u=hu||logoFor(sc);if(!u)return '';const c=_cut[u];if(c)return c===1?'':c;_cut[u]=1;
  const im=new Image(),fill=v=>{_cut[u]=v||1;document.querySelectorAll(hu?'img[data-cuthi]':'img[data-cut]').forEach(g=>{
    if(hu?g.dataset.cuthi!==sc:(g.dataset.hi||logoFor(g.dataset.cut)!==u))return;if(!v){if(!hu)g.remove();return}g.src=v;g.style.visibility='';if(hu)g.dataset.hi=1})};
  im.onload=()=>{let v='';try{const S=hu?384:176,T=CUT_T[sc];v=((T!==0&&cutArt(im,{T,size:S}))||cutPatch(im,S)).toDataURL('image/png')}catch(_){}fill(v)};
  im.onerror=()=>fill('');if(/^https?:/.test(u))im.crossOrigin='anonymous';im.src=u;return ''}
/* the 512 px original of a school's logo (San Diego: from its section file; other sections: the same address, bigger) */
let SDHI=null,SDHI_BUSY=0;
function hiUrl(sc){const u=logoFor(sc);if(/maxpreps/.test(u))return u.replace(/&width=\d+&height=\d+/,'')+'&width=512&height=512&format=png';if(SDHI)return SDHI[sc]||'';
  if(!SDHI_BUSY){SDHI_BUSY=1;fetch('api/v1/sections/san-diego/logos.json').then(r=>r.ok?r.json():Promise.reject()).then(j=>{SDHI={};Object.entries(j.logos||{}).forEach(([n,q])=>SDHI[n]=j.base+q+'&width=512&height=512&format=png');
    document.querySelectorAll('img[data-cuthi]').forEach(g=>{const h=SDHI[g.dataset.cuthi];if(h&&!g.dataset.hi)cutLogo(g.dataset.cuthi,h)})}).catch(()=>{SDHI={}})}return ''}
const cutPx='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/* <img> of a school's cut-out logo. big = start with the small one and swap in the 512 px one */
function cutTag(sc,st,big,cls){if(!logoFor(sc))return '';const hu=big?hiUrl(sc):'',hi=hu?cutLogo(sc,hu):'',v=hi||cutLogo(sc);
  return `<img${cls?` class="${cls}"`:''} data-cut="${esc(sc)}"${big?` data-cuthi="${esc(sc)}"`:''}${hi?' data-hi="1"':''} src="${v||cutPx}" alt="" style="${st||''}${v?'':';visibility:hidden'}">`}
const cutImg=(sc,z)=>cutTag(sc,`width:${z}px;height:${z}px`,0,'lg-cut');
/* ovr.js values are [OVR, per-game pct, season-total pct, position-stats pct, schedule pct] since v439 (plain numbers before) */
const ovrOf=k=>{const v=k&&((window.OVR_ALL||{})[FG_SPORT]||{})[k];if(!v&&typeof k==='string'&&k[0]==='x')return secOvrOf(k)||(typeof cidxByKey==='function'&&cidxByKey(k)||{}).ovr||0;return v?+(Array.isArray(v)?v[0]:v)||0:0};
/* v491 overall for every section player, worked out in the app with the make_ovr.py recipe: points per game (pulled toward the position
   average, 2 games) and season total, each measured against his own position and ranked against everyone, plus his rank in the position's
   key stats. FALLBACK ONLY (owner Dec 6): every section now has ovr/<section>.json from tools/ovr/update_ovr.py (the OVERALL STANDARD); this runs only
   for a section without that file. It is the OLD recipe: weights 37.6% pts/game, 28.2% season total, 28.2% key stats, no opponent strength,
   OVR = 70 + 11 x normal score, QB +3, WR and DL -0.3, DB x0.97, kept in 45-99, and the same 99 rule as the engine (earned, 6+ games, max 1 per 500 players, basketball 400, rounded up). */
const _ninv=p=>{p=Math.min(1-1e-9,Math.max(1e-9,p));const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
  if(p<.02425){const q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  if(p>1-.02425){const q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
  const q=p-.5,r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)};
const _pctl=v=>{const n=v.length,ix=v.map((x,i)=>i).sort((a,b)=>v[a]-v[b]),out=new Array(n);let i=0;while(i<n){let j=i;while(j+1<n&&v[ix[j+1]]===v[ix[i]])j++;for(let k=i;k<=j;k++)out[ix[k]]=((i+j)/2+.5)/n;i=j+1}return out};
const OVR_KEYS={PG:['ast','pts','stl'],SG:['pts','ast','stl'],SF:['pts','reb','stl'],PF:['reb','pts','blk'],C:['reb','blk','pts'],QB:['passYd','passTD','rushYd'],RB:['rushYd','rushTD','recYd'],WR:['recYd','rec','recTD'],TE:['recYd','rec','recTD'],DL:['sack','tfl','tkl'],LB:['tkl','tfl','sack'],DB:['tkl','dInt','pbu'],DEF:['tkl','tfl','sack','dInt'],K:['fgm','xpm']};
function secOvr(sc){const S_=SECP[sc];if(!S_)return{};if(S_.ovr)return S_.ovr;if(S_.ov)return S_.ovr=S_.ov;const o=S_.ovr={};try{
  const R=S_.list.map(p=>{const a=agg(p,'season');return{p,g:p.pos==='DEF'?(p.sub||'DEF'):p.pos,gp:a.n,tot:a.v,s:a.s}}).filter(r=>r.gp>0);if(!R.length||!R.some(r=>r.tot))return o;   /* v494: no overall until someone has a stat line (a basketball roster before its first game) */
  const G={};R.forEach(r=>(G[r.g]=G[r.g]||[]).push(r));
  const msd=v=>{const m=v.reduce((a,b)=>a+b,0)/v.length;return[m,Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/Math.max(1,v.length-1))||1]};
  Object.entries(G).forEach(([g,L])=>{const mu=L.reduce((a,r)=>a+r.tot,0)/Math.max(1,L.reduce((a,r)=>a+r.gp,0));L.forEach(r=>{r.sc=(r.tot+2*mu)/(r.gp+2)});
    const [m1,s1]=msd(L.map(r=>r.sc)),[m2,s2]=msd(L.map(r=>r.tot));L.forEach(r=>{r.zs=(r.sc-m1)/s1;r.zt=(r.tot-m2)/s2});
    const ks=OVR_KEYS[g]||OVR_KEYS.DEF,ps=ks.map(k=>_pctl(L.map(r=>r.s[k]||0)));L.forEach((r,i)=>{r.pk=ps.reduce((a,x)=>a+x[i],0)/ps.length})});
  const pg=_pctl(R.map(r=>r.zs)),pt=_pctl(R.map(r=>r.zt)),w=R.map((r,i)=>(.376*pg[i]+.282*pt[i]+.282*r.pk)/.94),P=_pctl(w);
  const raw=R.map((r,i)=>{let v=70+11*_ninv(P[i]);if(r.g==='QB')v+=3;if(r.g==='WR'||r.g==='DL')v-=.3;if(r.g==='DB')v*=.97;return v});
  /* owner Dec 6 (v961): a 99 only if earned (score rounds to 99, 6+ games), at most 1 per 500 players (basketball 400) in the section, rounded up, best first; a tie past the max gets none */
  const cap0=Math.ceil(R.length/(FG_SPORT==='bb'?400:500)),c99=R.map((r,i)=>i).filter(i=>raw[i]>=98.5&&R[i].gp>=6).sort((a,b)=>raw[b]-raw[a]);let cap=cap0;while(cap>0&&cap<c99.length&&raw[c99[cap]]===raw[c99[cap-1]])cap--;const top=new Set(c99.slice(0,cap));
  R.forEach((r,i)=>{o[r.p.key]=Math.max(45,Math.min(top.has(i)?99:98,Math.round(raw[i])))})}catch(_){}return o}
const secOvrOf=k=>{const p=secByKey(k);return p?secOvr(p.sec)[k]||0:0};
const ovrTag=p=>{const o=p&&ovrOf(p.key);return o?`<em class="ovr-t${o>=99?' club':''}" title="${o>=99?'99 Club: the rarest overall':'Overall'}">${o}<i>OVR</i></em>`:''};
const ovrParts=k=>{const v=k&&((window.OVR_ALL||{})[FG_SPORT]||{})[k];return Array.isArray(v)&&v.length>=5?v:null};
/* v439 school colours for cards: [main, second], from each logo (tools/cards/school_colors.py); schools with a black/white/grey logo have none and keep the rarity colour */
const SCH_COL={"Army-Navy":["#979b3b","#ffffff"],"Bayfront Charter":["#2e8d93","#6ecbd0"],"Bishop's":["#800001","#cea978"],"Bonita Vista":["#9f6c38","#021736"],"Bonsall":["#091a90","#6b75b0"],"Borrego Springs":["#c41a12","#e9908e"],"Brawley":["#a98b2d","#8c7431"],"Calexico":["#4f122c","#ffffff"],"Calexico Mission":["#960233","#ad4e71"],"Calipatria":["#1530a7","#ccb42d"],"Calvin Christian":["#274996","#2aa7da"],"Canyon Crest Academy":["#72292e","#cc8c93"],"Canyon Hills":["#b60a35","#cf5074"],"Carlsbad":["#3c2972","#726498"],"Castle Park":["#c70f19","#551714"],"Cathedral Catholic":["#d3a203","#d08c91"],"Central":["#0658ce","#112a51"],"Christian":["#2a487c","#d53639"],"Chula Vista":["#014bac","#8db1d4"],"Clairemont":["#095497","#8eb7d2"],"Classical Academy":["#b2250e","#ffffff"],"Coastal Academy":["#164983","#6e90b0"],"Coronado":["#077b37","#70b18d"],"Crawford":["#8c2b34","#334a6b"],"Cristo Rey":["#046597","#f5d02c"],"Del Lago Academy":["#3b9b9b","#0c888a"],"Del Norte":["#02472d","#648e90"],"Eastlake":["#016896","#ffffff"],"El Cajon Valley":["#9b3b54","#8cafcf"],"El Camino":["#d3a804","#744f2c"],"El Capitan":["#c7a50f","#927745"],"Escondido":["#d36203","#f4d2af"],"Escondido Adventist Academy":["#be2118","#521612"],"Fallbrook":["#b40228","#ffffff"],"Foothills Christian":["#48338e","#ffffff"],"Francis Parker":["#330000","#f6cf51"],"Gompers Prep Academy":["#0705cd","#fad90c"],"Granite Hills":["#2d7ca9","#142a4c"],"Grossmont":["#081183","#f9d30a"],"Guajome Park Academy":["#0d704b","#ffffff"],"Health Sciences":["#6d1c19","#a8706e"],"Helix":["#c80e28","#ffffff"],"High Tech CV":["#ca9f0d","#2e658e"],"High Tech Mesa":["#102a4e","#6ebbea"],"High Tech NC":["#2350b3","#4d578a"],"High Tech SD":["#3374a3","#f4ebb1"],"Hilltop":["#029965","#2c6b12"],"Holtville":["#d09406","#114919"],"Hoover":["#86071a","#ffffff"],"Horizon Prep":["#013333","#ffffff"],"Imperial":["#ce7608","#512f10"],"Julian":["#c8a60e","#ffffff"],"Kearny":["#6d2a43","#ffffff"],"La Costa Canyon":["#076549","#ffffff"],"La Jolla":["#b6202e","#4e0e12"],"La Jolla Country Day":["#033168","#ffffff"],"Liberty Charter":["#d08c06","#13284b"],"Lincoln":["#2d913b","#ffffff"],"Logan Memorial Education Campus":["#ce8e08","#715229"],"Madison":["#9b6f3b","#ffffff"],"Mar Vista":["#0b4404","#6e722d"],"Maranatha Christian":["#3b639b","#ffffff"],"Mater Dei Catholic":["#073155","#4f7089"],"Mira Mesa":["#011eb7","#ccaa56"],"Mission Bay":["#cd8d09","#926f30"],"Mission Hills":["#740d27","#a96c77"],"Mission Vista":["#115134","#518b67"],"Monarch":["#086aa7","#8bb4cc"],"Monte Vista":["#c38d13","#671a16"],"Montgomery":["#0c2e72","#b10709"],"Morse":["#1c3068","#903529"],"Mount Miguel":["#b71f24","#d87074"],"Mountain Empire":["#af3928","#522619"],"Mt. Carmel":["#ad1514","#f5b331"],"O'Farrell Charter":["#013366","#f7d48e"],"Oceanside":["#16552b","#ffffff"],"Olympian":["#0f7273","#d0ab90"],"Orange Glen":["#3651a0","#8b9ac6"],"Otay Ranch":["#3b659b","#083265"],"Pacific Ridge":["#2673b0","#ffffff"],"Palo Verde Valley":["#044a09","#f7ae34"],"Patrick Henry":["#cfc707","#fbfaab"],"Point Loma":["#670603","#ffcb06"],"Poway":["#0e513b","#528877"],"Preuss UCSD":["#062a57","#f2ca71"],"Ramona":["#1665ac","#ffffff"],"Rancho Bernardo":["#0442b8","#73abfa"],"Rancho Buena Vista":["#6e2a2a","#ffffff"],"Rock Academy":["#633b9b","#ffffff"],"Sage Creek":["#2b6d29","#c89934"],"San Diego":["#09348f","#768eb9"],"San Diego Academy":["#314f8c","#738cb0"],"San Diego Jewish Academy":["#192654","#ffffff"],"San Dieguito Academy":["#2c3273","#8eaccc"],"San Marcos":["#023965","#4c7391"],"San Pasqual":["#023992","#fdcd33"],"San Pasqual Academy":["#3b479b","#ffffff"],"San Ysidro":["#3b7c9b","#b4966a"],"Santa Fe Christian":["#a32434","#c87783"],"Santana":["#d06e06","#653793"],"School for Entrepreneurship & Technology":["#882443","#ffffff"],"Scripps Ranch":["#521228","#ffffff"],"Southern California Yeshiva":["#0399cc","#11506e"],"Southwest EC":["#d21c04","#f19b0d"],"Southwest SD":["#d3a603","#4d0813"],"St. Augustine":["#333194","#8d8cc3"],"St. Joseph Academy":["#b38923","#07274c"],"Steele Canyon":["#0d3774","#cbb08b"],"The Cambridge School":["#ab8c2b","#776a39"],"Torrey Pines":["#651816","#f9c508"],"Tri-City Christian":["#013333","#ffffff"],"University City":["#24356b","#6da3e3"],"Valhalla":["#c64810","#102848"],"Valley Center":["#8e7134","#4d3514"],"Victory Christian Academy":["#9b8f3b","#ffffff"],"Vincent Memorial":["#cc930a","#020235"],"Vista":["#b71f24","#d87378"],"Warner":["#016501","#ffffff"],"Westview":["#9c723a","#8a6f4e"],"West Shores":["#d0ae06","#3467ca"]};
/* owner Dec 14: cards and every other school-colour use the team colours found for the prop jerseys (JER_COL in js/20b: logo colours, owner pins like Cathedral red) first */
const schCol=sc=>(typeof JER_COL!=='undefined'&&(JER_COL[sc]||JER_COL[LOGO_ALIAS[sc]]))||SCH_COL[sc]||SCH_COL[LOGO_ALIAS[sc]]||secCol(sc)||null;
/* v439 editions from real results. Player of the Week uses the app's own rule (`isPOTW`: top 3 fantasy scorers of the latest week with box scores). */
/* Playoffs: the division of a school that is in a 2026 football bracket (PO_DEFS), '' otherwise */
let _pod=null;
function poDiv(sc){if(FG_SPORT!=='fb')return '';if(!_pod){_pod={};try{PO_DEFS.forEach(df=>df.rounds.forEach(r=>r.games.forEach(g=>g.forEach(z=>{if(z&&z.n&&!z.from)_pod[z.n]=df.div}))))}catch(_){}}
  return _pod[sc]||_pod[Object.keys(LOGO_ALIAS).find(k=>LOGO_ALIAS[k]===sc)]||''}
const poShort=d=>d?(/open/i.test(d)?'OPEN':String(d).replace(/division\s*/i,'D-')):'';
/* print number on a Legendary+ card you own: a number worked out from your account, the card and the version (cosmetic: not a limited run, and it changes if the card is traded) */
const pcSerial=(id,r)=>{try{return ME.uid&&'lmx'.includes(r)&&cardVers(ME.uid,id).includes(r)?'No. '+String(hash(ME.uid+'|'+id+'|'+r)%9000+1000):''}catch(_){return ''}};
/* card view (v414, owner): tapping a card shows it big (tilts under the finger); only the name opens the profile */
function openCard(id,r){closeCard();const c=cardInfo(id),u=ME.uid,ach=id.startsWith('ac:'),own=ach?['x']:cardVers(u,id);r=r||(ach?'x':cardR(u,id))||'c';
  const R=RAR[r]||RAR.c,H=Math.max(260,Math.min(430,Math.round(innerHeight*.5))),o=c.team?0:ovrOf(c.key),q=c.key?pByKey(c.key):null;const flip=!ach&&!c.team&&!c.duo&&!!c.key;
  const el=document.createElement('div');el.id='cardview';el.className='cv';el.dataset.card=id;el.setAttribute('role','dialog');el.setAttribute('aria-label',c.name+' card');
  el.innerHTML=`<div class="cv-in" style="--rc:${R.c}"><button type="button" class="cv-x" data-act="cvClose" aria-label="Close">×</button>
    <div class="cv-card">${ach?achArt(id,H):flip?`<span class="pc-flip" style="width:${Math.round(H*.72)}px;height:${H}px" title="Tap to flip"><span class="pc-flipin"><span class="pc-ff">${cardArt(id,r,H)}</span><span class="pc-fb">${pcBack(id,r,H)}</span></span></span>`:cardArt(id,r,H)}</div>
    ${c.key?`<button type="button" class="cv-name" data-act="cvProfile" data-id="${esc(c.key)}"><b>${esc(c.name)}</b><small>${esc(c.sub||'')} · Tap the name for the profile</small></button>`:`<div class="cv-name"><b>${esc(c.name)}</b><small>${c.team?'Team card':esc(c.sub||'')}</small></div>`}
    <div class="cv-st">${c.coach?`<div><b>${esc((HC_SPEC[c.sp]||{n:'–'}).n)}</b><small>Specialty</small></div><div><b style="color:${R.c}">${R.n}</b><small>Version</small></div><div><b>+${HC_BOOST[c.r]||1}%</b><small>In the Varsity Bowl</small></div></div>`+(HC_SPEC[c.sp]?`<div class="cv-back"><b>His boost</b><small>${esc(HC_SPEC[c.sp].d)}</small><b>Why</b><small>${esc(HC_SPEC[c.sp].w)}</small></div>`:''):`${c.team||c.duo?'':`<div><b>${o||'–'}</b><small>Overall</small></div>`}<div><b style="color:${R.c}">${R.n}</b><small>Version</small></div><div><b>${c.spc?spcLine(c.spc,r):'+'+(ach?c.pct:c.duo?cardRoll(id,r)||0:cardRoll(id,r)||0)+'%'}</b><small>${c.spc?esc(SPEC[c.spc].n):c.duo?(NOBET?'On picks on either player':'On parlays'):c.team?'On Pick ’em':'On his props'}</small></div></div>`}
    ${FG_SPORT!=='bb'&&own.length&&vbKeysOf(id).length?`<p class="cv-vb">${c.duo?'Both players count':'Counts'} for your Varsity Bowl team</p>`:''}
    ${c.spc?`<div class="cv-back"><b>His boost</b><small>${esc(SPEC[c.spc].d)}</small><b>Where it works</b><small>${esc(SPEC[c.spc].w)}</small></div>`:''}
    ${true?'':`<div class="cv-vs" role="group" aria-label="Versions you own">${RAR_ORD.filter(x=>c.spc?SPC_R.includes(x):BOOST_N[x]).map(x=>`<button type="button" class="cv-v ${own.includes(x)?'on':''}" style="--rc:${RAR[x].c}" ${own.includes(x)?`data-act="cvVer" data-r="${x}"`:'disabled'} aria-pressed="${x===r}">${RAR[x].n}</button>`).join('')}</div>`}
    </div>`;   /* v441 (owner): no straight selling a card for tokens; the "Sell this card" button is gone. Cards can still be auctioned or traded in the Transfer Portal. */
  if(!ach)el.querySelector('.cv-in').insertAdjacentHTML('beforeend',mergeBtn(id));
  el.querySelector('.cv-in').insertAdjacentHTML('beforeend','<button type="button" class="btn cv-close" data-act="cvClose">Close</button>');   /* v435 (owner): big Close button at the bottom too, tapping the dark area closes it */
  el.addEventListener('click',ev=>{if(ev.target===el)closeCard()});
  document.body.appendChild(el);const cd=el.querySelector('.cv-card'),art=cd.firstElementChild;
  if(art&&!c.duo){const mv=e=>{const b=cd.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;art.style.transform=`rotateY(${(x*22).toFixed(1)}deg) rotateX(${(-y*18).toFixed(1)}deg)`;art.style.setProperty('--mx',((x+.5)*100).toFixed(0)+'%');art.style.setProperty('--my',((y+.5)*100).toFixed(0)+'%')},rs=()=>{art.style.transform='';art.style.removeProperty('--mx');art.style.removeProperty('--my')};
    cd.addEventListener('pointermove',mv);cd.addEventListener('pointerleave',rs);cd.addEventListener('pointerup',rs);cd.addEventListener('pointercancel',rs)}
  if(flip){const fl=cd.querySelector('.pc-flip');let dn=null;cd.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY]});cd.addEventListener('click',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])>8)return;turnCard(fl,fl.querySelector('.pc-flipin'),()=>fl.classList.toggle('fl'));try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}})}
  const x=el.querySelector('.cv-x');if(x)x.focus();sheetPush()}
function closeCard(){const e=document.getElementById('cardview');if(e)e.remove()}
/* v416 (owner): sell a card version for tokens (cheap on purpose: about a third of what a duplicate pays). The version is set to 0, like a removed card. */
const SELL={c:3,u:5,r:8,e:20,l:50,m:130};
/* v441 (owner): cardSell() removed: cards cannot be sold straight for tokens. SELL is kept only as the Transfer Portal's suggested starting price. */
/* v419 (owner): Varsity Transfer Portal. Cards are auctioned for tokens only (no real money). The server (tools/sql/transfer_portal.sql) holds the
   card while it is listed and moves cards and tokens when it ends. Tokens from the Portal sit in inv.tp (counted in the balance by invBonus).
   A 5% fee comes off every sale. A bid in the last 2 minutes adds 2 minutes. */
const TP={rows:[],t:0,tab:'browse',err:'',ok:0,sel:null,tr:[],trOk:0,trErr:''};
const TRX={to:'',q:'',give:null,want:null,lid:''};
const tpPre=()=>FG_SPORT==='bb'?'bb_':'';
const TP_FEE=5,TP_HRS=[1,6,12,24,48];
const tpMin=l=>l.bid==null?l.start_bid:l.bid+Math.max(1,Math.ceil(l.bid*.05));
const tpEnd=l=>Date.parse(l.ends_at)||0;
const tpLeft=ms=>{if(ms<=0)return 'Ended';const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h>=24?Math.floor(h/24)+'d '+h%24+'h':h?h+'h '+m+'m':m+'m '+String(s%60).padStart(2,'0')+'s'};
async function tpLoad(force){
  if(!SB||!ME.uid||ME.mode==='guest'||ME.mode==='readonly')return;
  if(!force&&Date.now()-TP.t<8000)return;TP.t=Date.now();
  try{await SB.rpc('tp_settle');const {data,error}=await SB.from('tp_listings').select('*').eq('pre',tpPre()).or('status.eq.open,seller.eq.'+ME.uid+',bidder.eq.'+ME.uid).order('ends_at');if(error)throw error;TP.rows=data||[];TP.err='';TP.ok=1}
  catch(e){TP.err=String((e&&e.message)||e);TP.ok=0}
  tpBonusCheck();
  try{await SB.rpc('tp_trade_settle');const {data,error}=await SB.from('tp_trades').select('*').eq('pre',tpPre()).order('created_at',{ascending:false}).limit(60);if(error)throw error;TP.tr=data||[];TP.trOk=1;TP.trErr=''}
  catch(e){TP.tr=[];TP.trOk=0;TP.trErr=String((e&&e.message)||e)}
  if(UI.view==='portal')render(true)}
/* v543 (owner): one-time 500-token bonus for putting a card on the Transfer Portal. Anyone who has ever listed a card (past listings count)
   gets it once, saved as inv.tpb (counted by invBonus and earned). Football and basketball keep separate token banks, so each sport pays it once. */
const TP_BONUS=300,TP_BPACK='player';   /* v549 (owner): 300 tokens + a Pro pack (3rd cheapest pack in the Shop). Accounts already paid 500 keep it. */let _tpbBusy=false;
async function tpBonusCheck(){
  if(_tpbBusy||VA||!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!TP.ok)return;
  const v=invOf(ME.uid),pr=myProfile();if(!pr)return;
  /* v552 (owner): once per ACCOUNT, not per sport. The claim is saved on the shared profile (profiles.tpbc); accounts paid before
     v552 are found by their inv.tpb in either sport's bank and get tpbc backfilled without a second payout. */
  const mark=()=>{S.profiles[ME.uid]=Object.assign({},myProfile(),{tpbc:1});return upsert('profiles/'+ME.uid,{tpbc:1}).catch(()=>{})};
  if(pr.tpbc)return;
  if(+v.tpb){_tpbBusy=true;try{await mark()}finally{_tpbBusy=false}return}
  if(!TP.rows.some(l=>l.seller===ME.uid))return;
  _tpbBusy=true;
  try{const oc=(FG_SPORT==='bb')?'picks':'bb_picks',{data,error}=await SB.from('docs').select('data').eq('coll',oc).eq('id',ME.uid).maybeSingle();
    if(error){_tpbBusy=false;return}
    if(data&&data.data&&data.data.inv&&+data.data.inv.tpb){await mark();_tpbBusy=false;return}}
  catch(_){_tpbBusy=false;return}
  try{await upsert('profiles/'+ME.uid,{tpbc:1})}catch(_){_tpbBusy=false;return}
  S.profiles[ME.uid]=Object.assign({},myProfile(),{tpbc:1});
  const fr=v.fr||{},patch={tpb:TP_BONUS,fr:{gp:{tpbonus:{t:TP_BPACK,m:'Transfer Portal bonus'}}}};
  try{S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,{tpb:TP_BONUS,fr:Object.assign({},fr,{gp:Object.assign({},fr.gp,patch.fr.gp)})})});
    try{await upsert('picks/'+ME.uid,{inv:patch})}catch(_){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v});return}
    say('+'+TP_BONUS+' tokens + a '+PACKS[TP_BPACK].n+' · Transfer Portal bonus');try{SFX.coin()}catch(_){}render(true)}
  finally{_tpbBusy=false}}
async function tpCall(fn,args,ok){
  if(!SB)return false;
  try{const {error}=await SB.rpc(fn,args);if(error)throw error;say(ok);SFX.coin();await tpLoad(true);return true}
  catch(e){say((e&&e.message)||'That did not work. Try again.');await tpLoad(true);return false}}
function tpCardRow(l,mode){
  const c=cardInfo(l.card),R=RAR[l.ver]||RAR.c,left=tpEnd(l)-Date.now(),mine=l.seller===ME.uid,hi=l.bidder===ME.uid,open=l.status==='open'&&left>0,own=cardVers(ME.uid,l.card).includes(l.ver);
  const st=l.status==='sold'?(mine?'Sold for '+l.bid+' tokens':hi?'You won it':'Sold'):l.status==='expired'?(mine?'Ended with no sale, card returned':'Ended'):l.status==='cancelled'?'Cancelled':'';
  const price=l.bid==null?`<b>${l.start_bid}</b> <small class="muted">starting bid</small>`:`<b>${l.bid}</b> <small class="muted">${hi?'your bid is top':'top bid'}</small>`;
  const btns=!open?'':mine?(l.bid==null?`<button class="btn ghost sm" data-act="tpCancel" data-id="${l.id}">Take it back</button>`:`<small class="muted">Has a bid</small>`):own?`<small class="muted">You own this</small>`:
    `<button class="btn sm" data-act="tpBid" data-id="${l.id}">${hi?'Raise bid':'Bid'}</button>${l.buy_now&&(l.bid==null||l.bid<l.buy_now)?`<button class="btn ghost sm" data-act="tpBuy" data-id="${l.id}">Buy now ${l.buy_now}</button>`:''}<button class="btn ghost sm" data-act="tpTrade" data-id="${l.id}">Offer trade</button>`;
  return `<article class="card tp-row" style="--rc:${R.c}"><div class="tp-art">${cardArt(l.card,l.ver,c.duo?96:64)}</div><div class="tp-in"><b>${esc(c.name)}</b><small style="color:${R.c}">${R.n} ${c.duo?'Duo':c.team?'team':c.ach?'Immortal':'player'} card</small><small class="muted">${mine?'Your listing':'Seller · '+esc(nm(l.seller))}</small>
    ${open?`<div class="tp-pr">${price}</div><small class="tp-left" data-e="${tpEnd(l)}">${tpLeft(left)}</small>`:`<small class="tp-st">${esc(st)}</small>`}</div><div class="tp-bt">${btns}</div></article>`}
function viewPortal(){
  const can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const head=`<div class="head"><h2>Transfer Portal</h2><p>Bid on, buy or trade for listed cards.</p></div>`;
  if(!can)return head+'<p class="empty">Log in to use the Transfer Portal.</p>';
  tpLoad();tpTutMaybe();
  const bal=bank(ME.uid),tab=['browse','mine','sell'].includes(TP.tab)?TP.tab:'browse',now=Date.now(),inTr=TP.tr.filter(x=>x.to_uid===ME.uid&&x.status==='pending'&&!isBlocked(x.from_uid)).length;
  const tabs=`<div class="lk-seg" role="tablist" aria-label="Transfer Portal">${[['browse','Listings'],['mine','My activity'+(inTr?' ('+inTr+')':'')],['sell','List a card']].map(([k,l])=>`<button role="tab" data-act="tpTab" data-v="${k}" aria-selected="${tab===k}" aria-pressed="${tab===k}">${l}</button>`).join('')}</div>`;
  const top=`<section class="card lk-top"><div><span class="lbl">Your tokens</span><b class="bt-n">${coinIc(ME.uid)}${Math.round(bal)}</b></div><a class="btn ghost sm" href="#locker">My Locker</a></section>`;
  let body='';
  if(!SB)body='<p class="empty">The Transfer Portal needs the live app. It does not run in the demo.</p>';
  else if(TP.err&&!TP.ok)body=`<p class="empty">The Portal is not open yet (${esc(TP.err)}). Try again soon.</p>`;
  else if(tab==='browse'){
    const CP=cardPools(),inSec=new Set(CP.pl.concat(CP.tm));   /* owner (Dec 9): you only see cards from your own section */
    const rows=TP.rows.filter(l=>l.status==='open'&&tpEnd(l)>now&&(inSec.has(l.card)||!/^(pc|tc):/.test(l.card))).sort((a,b)=>tpEnd(a)-tpEnd(b));
    body=trOfferHTML()+(rows.length?rows.map(l=>tpCardRow(l)).join(''):'<p class="empty">'+esc(cfgTxt('empty_portal','No cards listed right now. List one of yours.'))+'</p>')}
  else if(tab==='mine'){
    const rows=TP.rows.filter(l=>l.seller===ME.uid||l.bidder===ME.uid).sort((a,b)=>(b.status==='open')-(a.status==='open')||tpEnd(a)-tpEnd(b));
    body=trHTML()+(rows.length?rows.map(l=>tpCardRow(l)).join(''):'<p class="empty">Nothing yet. Bid on a card or list one of yours.</p>')}
  else{
    const mine=cardsOf(ME.uid),items=[];
    Object.keys(mine).forEach(id=>cardVers(ME.uid,id).forEach(r=>items.push({id,r})));
    const ord={m:0,x:0,l:1,e:2,r:3,u:4,c:5};items.sort((a,b)=>ord[a.r]-ord[b.r]||cardInfo(a.id).name.localeCompare(cardInfo(b.id).name));
    body=`<p class="muted">Pick a card to auction. It leaves your locker while it is listed and comes back if nobody bids. A ${TP_FEE}% fee comes off the winning bid.</p>`+(items.length?`<div class="tp-sell">${items.map(x=>{const c=cardInfo(x.id),R=RAR[x.r];return `<button type="button" class="card tp-s" style="--rc:${R.c}" data-act="tpList" data-id="${esc(x.id)}" data-r="${x.r}">${cardArt(x.id,x.r,c.duo?80:56)}<b>${esc(c.name)}</b><small style="color:${R.c}">${R.n}</small></button>`}).join('')}</div>`:'<p class="empty">You have no cards to sell yet. Open packs in the Shop.</p>')}
  return head+top+tabs+`<div class="tp-list">${body}</div>`}
