/* owner Dec 13: player props show the player's school jersey with his number printed into the fabric.
   One rendered blank jersey per sport (art/jersey-fb.webp, art/jersey-bb.webp: grey body, pure-green trim) is recoloured per school
   (body = school colour, collar/stripes = second colour) and the number is drawn flat, then bent through the shirt's folds and lit like it.
   Drawn off the main path: ppJerImg() returns an <img> at once and fills it in when the drawing is done (cached per school + number). */
const PPJ={},PPJ_Q=[],PPJ_BASE={},PPJ_W=512;
/* exact jersey colors from each San Diego logo [main, second]: tools/cards/jersey_colors.py writes this line */
/*JER_COL*/const JER_COL={"Army-Navy":["#929554","#171915"],"Bayfront Charter":["#0fc3c9","#211e22"],"Bishop's":["#800000","#d0aa7b"],"Bonita Vista":["#ca9a68","#072335"],"Bonsall":["#0e1f9b","#ffffff"],"Borrego Springs":["#f13b33","#070707"],"Brawley":["#edc235","#ad553e"],"Calexico":["#4e152c","#000204"],"Calexico Mission":["#990033","#000000"],"Calipatria":["#213898","#cdcbbf"],"Calvin Christian":["#225fa9","#38b1dd"],"Canyon Crest Academy":["#72292e","#ffffff"],"Canyon Hills":["#c60332","#32022b"],"Carlsbad":["#412c78","#fff9ff"],"Castle Park":["#ed1b27","#fefffe"],"Cathedral Catholic":["#cb3435","#fecb36"],"Central":["#0f284e","#5e7ca8"],"Christian":["#294980","#d73739"],"Clairemont":["#065aa2","#f27621"],"Classical Academy":["#b72109","#010001"],"Coastal Academy":["#154983","#ffffff"],"Coronado":["#048439","#664e36"],"Crawford":["#8f2933","#010101"],"Cristo Rey":["#01669b","#ffffff"],"Del Lago Academy":["#70adac","#e54d1a"],"Del Norte":["#01472e","#02254c"],"Eastlake":["#006599","#0e946b"],"El Cajon Valley":["#c92236","#4796c7"],"El Camino":["#3e220e","#fecb0a"],"El Capitan":["#c7a50f","#ffffff"],"Escondido":["#fe7300","#ffffff"],"Escondido Adventist Academy":["#da251d","#1f1a19"],"Escondido Charter":["#000000","#ffffff"],"Fallbrook":["#b50028","#010101"],"Foothills Christian":["#462f8f","#5c4d85"],"Francis Parker":["#320000","#fffbe7"],"Gompers Prep Academy":["#0804d6","#fad90a"],"Granite Hills":["#3f98cc","#142849"],"Grossmont":["#081182","#f9d308"],"Guajome Park Academy":["#079463","#000100"],"Health Sciences":["#6e1d1a","#311612"],"Helix":["#093528","#ffffff"],"High Tech CV":["#2a6697","#f8ce41"],"High Tech Mesa":["#122a4c","#72bdea"],"High Tech NC":["#1d1a47","#8ba8e5"],"High Tech SD":["#3374a3","#000000"],"Hilltop":["#009965","#000201"],"Holtville":["#fdc647","#f6eabf"],"Hoover":["#860618","#f8b20e"],"Horizon Prep":["#013432","#fcffff"],"Imperial":["#d57a04","#fd7a56"],"Julian":["#faca0f","#ffffff"],"Kearny":["#692e44","#050002"],"La Costa Canyon":["#036649","#1d3270"],"La Jolla":["#d22031","#000000"],"La Jolla Country Day":["#023266","#000001"],"Liberty Charter":["#15284b","#fbb328"],"Lincoln":["#2e963f","#222122"],"Logan Memorial Education Campus":["#f5ad14","#b17418"],"Madison":["#2c343b","#ffffff"],"Mar Vista":["#044000","#4b99c2"],"Maranatha Christian":["#5d86bf","#000120"],"Mater Dei Catholic":["#003362","#fffffd"],"Mira Mesa":["#001fb8","#efbd3e"],"Mission Bay":["#f6b32e","#010000"],"Mission Hills":["#810226","#faf1e4"],"Mission Vista":["#187146","#0a1014"],"Monarch":["#066ca9","#edf0ee"],"Monte Vista":["#eab237","#6b1c21"],"Montgomery":["#0d3385","#c70104"],"Morse":["#1c3169","#da452a"],"Mount Miguel":["#d92027","#080808"],"Mountain Empire":["#cc412e","#252525"],"Mt. Carmel":["#b31613","#f9bd35"],"O'Farrell Charter":["#003366","#fdfcec"],"Oceanside":["#18572d","#010101"],"Olympian":["#321b31","#0b7b7b"],"Orange Glen":["#3954a4","#ffffff"],"Otay Ranch":["#012f61","#9eb9dc"],"Pacific Ridge":["#2673b0","#87bce3"],"Palo Verde Valley":["#014b0b","#fdb545"],"Patrick Henry":["#fcf00a","#ffffe9"],"Point Loma":["#670100","#ffcb01"],"Poway":["#0f563f","#fbfffe"],"Preuss UCSD":["#012b5f","#f9e7c3"],"Ramona":["#1665ac","#ffffff"],"Rancho Bernardo":["#0241be","#74abfc"],"Rancho Buena Vista":["#673433","#ffffff"],"Rock Academy":["#633b9b","#ffffff"],"Sage Creek":["#346632","#c79a39"],"San Diego":["#023395","#fefeff"],"San Diego Academy":["#274990","#fdffff"],"San Diego Jewish Academy":["#192654","#ffffff"],"San Dieguito Academy":["#2d357f","#ffffff"],"San Marcos":["#013966","#fffeff"],"San Pasqual":["#003c98","#fecc34"],"San Pasqual Academy":["#515aa1","#0d0c0d"],"San Ysidro":["#5497b7","#c19c70"],"Santa Fe Christian":["#a32333","#23241f"],"Santana":["#643594","#ffcc99"],"School for Entrepreneurship & Technology":["#892042","#010100"],"Scripps Ranch":["#5a1227","#0c142d"],"Southern California Yeshiva":["#0099cb","#000000"],"Southwest EC":["#8a6394","#fcd2cd"],"Southwest SD":["#770914","#ffc810"],"St. Augustine":["#35329a","#fcffff"],"St. Joseph Academy":["#dba933","#05274f"],"Steele Canyon":["#ceab7a","#0a3b7b"],"Sweetwater":["#030303","#ffffff"],"The Cambridge School":["#232b45","#fdfdfd"],"Torrey Pines":["#661918","#f7c305"],"Tri-City Christian":["#023434","#fffeff"],"University City":["#21346b","#6aa2e0"],"Valhalla":["#122745","#ed6728"],"Valley Center":["#d3a437","#1e8999"],"Victory Christian Academy":["#9b8f3b","#ffffff"],"Vincent Memorial":["#010131","#f6ce75"],"Vista":["#c62126","#231f1f"],"Warner":["#016501","#ffffff"],"West Hills":["#010101","#ffffff"],"West Shores":["#3566cc","#01323c"],"Westview":["#9c723a","#000000"]};/*/JER_COL*/
/* owner Dec 13: home/away kits like real high school games. Football: home team colored, away team white.
   Basketball: home team white, away team colored. Basketball jerseys carry the school name across the chest and side panels. */
const PPJ_WHT='#f4f3ee';
const ppIsHome=(school,g)=>!!g&&g.h===school;
/* black kit only when the school's main color is black (owner Dec 13: "scratch the black jerseys unless the team's color is black dominant") */
function ppBlk(c){const h=String(c||'').replace('#','');if(h.length<6)return false;const [r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b);
  return mx<.2&&mx-mn<.08}
const ppKit=(school,g,c)=>{const k=!g?'c':(BBPP?(ppIsHome(school,g)?'w':'c'):(ppIsHome(school,g)?'c':'w'));return k==='c'&&ppBlk(c)?'b':k};
/* chest name (owner Dec 13): drop filler words; long names get a hand-picked short form; still over 13 letters: initials */
const PPJ_SHORT={'University City':'UNI CITY','Rancho Bernardo':'RB','Rancho Buena Vista':'RBV','La Costa Canyon':'LCC','La Jolla Country Day':'COUNTRY DAY','El Cajon Valley':'EC VALLEY','Palo Verde Valley':'PALO VERDE','San Diego Jewish Academy':'SDJA','Southern California Yeshiva':'SC YESHIVA','School for Entrepreneurship & Technology':'SET','Logan Memorial Education Campus':'LOGAN','Escondido Adventist Academy':'ESCONDIDO ADV'};
function ppChest(n){n=String(n||'');if(PPJ_SHORT[n])return PPJ_SHORT[n];
  let w=n.replace(/\b(High|School|HS|Academy|Christian|Catholic|Charter|Prep|Preparatory|Memorial|The|for|of)\b/gi,' ').replace(/\s+/g,' ').trim().toUpperCase();
  if(!w)w=n.toUpperCase();if(w.length<=13)return w;return w.split(/[\s-]+/).filter(Boolean).map(v=>v[0]).join('').slice(0,4)}
const ppJerKey=(sp,kit,c,c2,num,nm)=>[sp,kit,c,c2,num,nm].join('|');
function ppJerImg(school,num,cls,g,nm){
  /* owner Dec 14: a school with no colour at all gets a blank jersey (white body, grey trim and number) */
  const own=JER_COL[school]||JER_COL[LOGO_ALIAS[school]]||schCol(school),col=own||['#8b94a7','#ffffff'],sp=BBPP?'bb':'fb',n=String(num==null?'':num).replace(/[^0-9]/g,'').slice(0,2),k=ppJerKey(sp,own?ppKit(school,g,col[0]):'w',col[0],col[1],n,(sp==='bb'||nm?ppChest(school):''));
  if(!PPJ[k]&&!PPJ_Q.includes(k)){PPJ_Q.push(k);ppJerRun()}
  return `<img class="${cls||'ppj'} pj-${sp}" data-jk="${esc(k)}" alt="" aria-hidden="true"${PPJ[k]?` src="${PPJ[k]}"`:''}>`}
async function ppJerData(school,num,nm){const d=document.createElement('div');d.innerHTML=ppJerImg(school,num,'x',null,nm);const k=d.firstChild.dataset.jk;for(let i=0;i<80&&!PPJ[k];i++)await new Promise(r=>setTimeout(r,50));return PPJ[k]||''}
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
  let [sp,kit,c,c2,num,name]=key.split('|'),FB=sp==='fb',W=PPJ_W,s=W/1024,sc=W/512;
  const hx=h=>{h=String(h||'#888').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)||0)};
  /* owner Dec 13: a dark pure red from a logo (Bishop's #800000) is maroon, but on lit cloth a red with no blue reads red: deepen it and add a touch of blue */
  const mar=v=>{const q=hx(v),mx=Math.max(...q),mn=Math.min(...q);if(q[0]!==mx||mx>150||mx-mn<60||q[1]>q[0]*.35||q[2]>q[0]*.5)return v;
    return '#'+[q[0]*.86,q[0]*.07,q[0]*.2].map(x=>Math.round(x).toString(16).padStart(2,'0')).join('')};
  c=mar(c);c2=mar(c2);
  const lum=v=>{const q=hx(v);return(q[0]*.3+q[1]*.59+q[2]*.11)/255},rgb=q=>'#'+q.map(v=>Math.max(0,Math.min(255,v|0)).toString(16).padStart(2,'0')).join('');
  /* colors per kit: colored = school color body, second color trim/panels, white letters; white = white body, school color trim, panels and letters.
     A very light school color (white/gold) on a white kit swaps to the darker of the two. */
  const acc=lum(c)>.72&&lum(c2)<lum(c)?c2:c,sec=acc===c?c2:c,lightSec=lum(sec)>.85;
  const onBlk=!ppBlk(c)&&lum(c)>=.12?c:!ppBlk(c2)&&lum(c2)>=.08?c2:PPJ_WHT,othB=onBlk===c?c2:c;   /* owner Dec 13: black kit pairs with the logo's main color (Bishop's: maroon); only a black main color hands over to the second */
  const K=kit==='b'?{body:'#16181d',trim:onBlk,panel:onBlk,pipe:othB,ink:onBlk,edge:PPJ_WHT,dark:lum(othB)<.5?othB:'#07080a'}
         :kit==='w'?{body:PPJ_WHT,trim:acc,panel:acc,pipe:lightSec?acc:sec,ink:acc,edge:lightSec?'#cfd3dc':sec,dark:rgb(hx(acc).map(v=>v*.42))}
                   :{body:c,trim:c2,panel:c2,pipe:lum(c2)>.85?rgb(hx(c).map(v=>v*.6)):PPJ_WHT,ink:c2,edge:lum(c2)>.85?rgb(hx(c).map(v=>v*.55)):PPJ_WHT,dark:rgb(hx(c).map(v=>v*.42))};
  const cv=document.createElement('canvas');cv.width=cv.height=W;const x=cv.getContext('2d');x.drawImage(BASE,0,0,W,W);
  const im=x.getImageData(0,0,W,W),d=im.data,C=hx(K.body),C2=hx(K.trim),CP=hx(K.panel),PP=hx(K.pipe),L=new Float32Array(W*W),TR=new Float32Array(W*W),BL=FB?171:172,TG=FB?154:157;
  for(let i=0,p=0;i<d.length;i+=4,p++){const r=d[i],g=d[i+1],b=d[i+2],t=g>r*1.25&&g>b*1.25?Math.min(1,(g-Math.max(r,b))/(g*.55)):0;TR[p]=t;L[p]=t?(g/BL)*(1-t)+(g/TG)*t:(r*.3+g*.59+b*.11)/BL}
  /* letters: chest name on a gentle arc (basketball) and the number, outlined twice, drawn flat then bent with the folds */
  const nc=document.createElement('canvas');nc.width=nc.height=W;const nx=nc.getContext('2d');
  const txt=(draw,lw)=>{nx.lineJoin='miter';nx.miterLimit=2;nx.lineWidth=lw*1.6*s;nx.strokeStyle=K.dark;draw(1);nx.lineWidth=lw*s;nx.strokeStyle=K.edge;draw(1);nx.fillStyle=K.ink;draw(0)};
  if(name){let fs=96,tw;nx.font=`${fs*s}px Anton`;const ws=[...name].map(ch=>nx.measureText(ch).width+18*s);tw=ws.reduce((a,b)=>a+b,0);const mw=370*s;
    if(tw>mw){const k=mw/tw;fs*=k;nx.font=`${fs*s}px Anton`;ws.forEach((v,i)=>ws[i]=v*k);tw=mw}
    const R=1500*s,cx=(FB?508:512)*s,cy=(FB?326:382)*s+R;
    txt(st=>{let a=-tw/2/R;[...name].forEach((ch,i)=>{const aa=a+ws[i]/2/R;nx.save();nx.translate(cx+R*Math.sin(aa),cy-R*Math.cos(aa));nx.rotate(aa);nx.textAlign='center';nx.textBaseline='middle';nx.scale(.9,1);st?nx.strokeText(ch,0,0):nx.fillText(ch,0,0);nx.restore();a+=ws[i]/R})},10)}
  if(num){const two=num.length>1,fs=FB?(name?(two?235:270):(two?295:360)):name?(two?225:260):(two?290:340),ny=FB?(name?(two?545:535):(two?500:482)):name?600:(two?505:498);
    nx.font=fs*s+'px Anton';nx.textAlign='center';nx.textBaseline='middle';
    /* owner Dec 13: digits may sit close but their outlines never touch: place each digit by its ink box with a gap wider than the outline */
    nx.textAlign='left';const ds=[...num],mm=ds.map(q=>nx.measureText(q)),gap=(19*1.6*s+7*s)/.86,ww=mm.map(q=>q.actualBoundingBoxLeft+q.actualBoundingBoxRight),tot=ww.reduce((a2,b2)=>a2+b2,0)+gap*(ds.length-1);
    txt(st=>{nx.save();nx.translate((FB?508:512)*s,ny*s);nx.scale(.86,1);let x0=-tot/2;ds.forEach((q,i)=>{const px=x0+mm[i].actualBoundingBoxLeft;st?nx.strokeText(q,px,0):nx.fillText(q,px,0);x0+=ww[i]+gap});nx.restore()},19)}
  const nd=nx.getImageData(0,0,W,W).data;
  /* cloth lit in linear light so colors keep their saturation; soft occlusion at the edges; faint sheen on high folds */
  const LIN=new Float32Array(256);for(let v=0;v<256;v++)LIN[v]=Math.pow(v/255,2.2);
  const out=v=>255*Math.pow(Math.max(0,Math.min(1,v)),1/2.2);
  const blur=(src,r)=>{const t=new Float32Array(W*W),o=new Float32Array(W*W),q=2*r+1;
    for(let y=0;y<W;y++){let a=0;for(let j=-r;j<=r;j++)a+=src[y*W+Math.min(W-1,Math.max(0,j))];for(let xx=0;xx<W;xx++){t[y*W+xx]=a/q;a+=src[y*W+Math.min(W-1,xx+r+1)]-src[y*W+Math.max(0,xx-r)]}}
    for(let xx=0;xx<W;xx++){let a=0;for(let j=-r;j<=r;j++)a+=t[Math.min(W-1,Math.max(0,j))*W+xx];for(let y=0;y<W;y++){o[y*W+xx]=a/q;a+=t[Math.min(W-1,y+r+1)*W+xx]-t[Math.max(0,y-r)*W+xx]}}return o};
  const AL=new Float32Array(W*W);for(let p=0;p<W*W;p++)AL[p]=d[p*4+3]>8?1:0;
  const r2=Math.round(2*sc),LB=blur(L,r2),LBB=blur(L,Math.round(6*sc)),AO=blur(AL,Math.round(9*sc)),NA=new Float32Array(W*W);for(let p=0;p<W*W;p++)NA[p]=nd[p*4+3]/255;const NS=blur(NA,r2),so=r2*W+r2,m=Math.round(28*sc);
  /* basketball side panels follow the body edge from just under the armholes */
  const le=new Int32Array(W).fill(-1),re=new Int32Array(W);if(!FB)for(let y=0;y<W;y++){for(let xx=0;xx<W;xx++)if(AL[y*W+xx]){le[y]=xx;break}for(let xx=W-1;xx>=0;xx--)if(AL[y*W+xx]){re[y]=xx;break}}
  const py0=395*s,pw=62*s,pip=7*s;
  /* owner Dec 13 ("as exact as possible"): exposure set so the typical lit cloth shows the logo's exact hex; folds go darker and lighter around it */
  let zs=[],ns=[];for(let p=W*2;p<W*(W-2);p+=13){if(d[p*4+3]<200)continue;const ao=.72+.28*Math.min(1,AO[p]*1.15);zs.push(Math.pow(Math.max(.05,L[p]),2.1)*1.08*ao);ns.push(Math.pow(Math.max(.05,LB[p]),1.8)*ao)}
  const med=q=>q.sort((a2,b2)=>a2-b2)[q.length>>1]||1,zN=kit==="w"?1:1/med(zs),nN=1/med(ns);
  const lit=(cl,z,sp2)=>[0,1,2].map(j=>out(LIN[cl[j]|0]*z+sp2));
  for(let y=2;y<W-2;y++)for(let xx=2;xx<W-2;xx++){const p=y*W+xx,i=p*4;if(d[i+3]<8)continue;const l=L[p],det=l-LB[p];
    let base=C;if(!FB&&y>py0&&le[y]>=0){const dd=Math.min(xx-le[y],re[y]-xx),f=Math.min(1,(y-py0)/(25*s));if(dd<pw*f)base=CP;else if(dd<pw*f+pip)base=PP}
    let r=base[0],g=base[1],b=base[2];const k=TR[p];if(k>0){r=r*(1-k)+C2[0]*k;g=g*(1-k)+C2[1]*k;b=b*(1-k)+C2[2]*k}
    const sx=Math.round(xx+(LBB[p+2]-LBB[p-2])*m),sy=Math.round(y+(LBB[p+2*W]-LBB[p-2*W])*m);
    let a=0,nr=0,ng=0,nb=0;if(sx>=0&&sy>=0&&sx<W&&sy<W){const q=(sy*W+sx)*4;a=nd[q+3]/255;nr=nd[q];ng=nd[q+1];nb=nd[q+2]}
    const ao=.72+.28*Math.min(1,AO[p]*1.15),sh=NS[Math.max(0,p-so)]*(1-a);
    const z=Math.pow(Math.max(.05,l),2.1)*1.08*zN*ao*(1-sh*.45),spec=Math.max(0,l-1.04)*.22;
    let [R,G,B]=lit([r,g,b],z,spec);
    if(a>0){const zn=Math.pow(Math.max(.05,LB[p]),1.8)*(1+det*1.4)*ao*nN,[nR,nG,nB]=lit([nr,ng,nb],zn*.95,spec*.6);R=R*(1-a)+nR*a;G=G*(1-a)+nG*a;B=B*(1-a)+nB*a}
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
  const bt=(sd,t,od)=>`<button class="pp-ou${side===sd?' on':''}${b&&b.s===sd?' saved':''}" data-act="slLeg" data-id="${esc(x.id)}" data-s="${sd}"${off?' disabled':''} aria-label="${t} ${fmtN(x.line)}${NOBET?'':', '+od.toFixed(2)+' times'}"><i>${ppArr(sd==='o'?PP_UP:PP_DN)}</i><b>${t}</b>${NOBET?'':`<span>${od.toFixed(2)}x</span>`}</button>`;
  return `<div class="pp-ous${big?' big':''}">${bt('o','Over',x.over)}${bt('u','Under',x.under)}</div>`}
function ppNote(x){const b=propsOf(ME.uid||'')[x.id];
  if(!ME.uid||ME.mode==='guest')return'';if(b)return`<p class="pp-nt">${started(x.game)?'Locked in':'Your pick'}: ${b.s==='o'?'Over':'Under'} ${fmtN(b.line)}${b.fr?` for ${frPts(b)} points`:NOBET?'':` for ${tk(b.stake)}`}</p>`;
  if(started(x.game))return'<p class="pp-nt">Closed for this game</p>';return''}
/* faint team letters behind the name: initials of a two-word school (LC), else its first three letters (BIS) */
/* owner Dec 13: show both teams like 'CHS @ HHS' (away @ home), the player's own team brighter */
const ppTm=n=>{const w=String(n||'').replace(/['’.]/g,'').replace(/[^A-Za-z ]/g,' ').split(/\s+/).filter(v=>v&&!/^(high|school|hs|the|of|senior|sr)$/i.test(v));if(!w.length)return 'TBD';const i=w.map(v=>v[0].toUpperCase()).join('');return w.length<=2?i+'HS':i.slice(0,4)};
/* owner Dec 13: the player's team first: home = TEAM vs OPP, away = TEAM @ OPP */
const ppMu=x=>{const g=x.game||{},me=`<b class="pp-me">${esc(ppTm(x.school))}</b>`,op=esc(ppTm(g.h&&g.a?(g.h===x.school?g.a:g.h):x.opp));return me+(g.h&&g.h!==x.school?' @ ':' vs ')+op};
const ppWm=s=>{const w=String(s||'').replace(/[^A-Za-z ]/g,'').trim().split(/\s+/).filter(Boolean);return(w.length>1?w.map(v=>v[0]).join('').slice(0,3):(w[0]||'').slice(0,3)).toUpperCase()};
function ppTile(x,grp){const p=pByKey(x.k)||{},col=schCol(x.school)||['#2a3550'],nm=String(x.name||'').trim().split(/\s+/),first=nm.length>1?nm.slice(0,-1).join(' '):'',last=nm[nm.length-1]||'';
  const h=ppHist(x);
  return `<article class="ppt" style="--c:${col[0]}"><button class="ppt-hit" type="button" data-act="ppFull" data-k="${esc(x.k)}" data-id="${esc(x.id)}" aria-label="${esc(x.name)}: all ${grp.length} lines"></button>
  <div class="ppt-top"><span class="ppt-wm" aria-hidden="true">${esc(ppWm(x.school))}</span>${ppJerImg(x.school,p.jn,'',x.game)}
   <div class="ppt-tx"><div class="fn">${esc(first)}</div><div class="ln"${last.length>11?' style="font-size:13px"':last.length>8?' style="font-size:15px"':''}>${esc(last)}</div><div class="mt"><div>${ppMu(x)}</div><div><em>${esc(x.pos)}</em> • ${esc(ppGT(x.game))}</div></div></div></div>
  <div class="ppt-mid">${ppSpark(h,x.line)}<div class="ppt-v">${fmtN(x.line)}</div><div class="ppt-m">${esc(PP_MK[x.m].l)}</div></div>
  ${ppOU(x)}${ppNote(x)}</article>`}
function ppDetail(x,h){const ln=x.line,nx=!x.off,top=Math.max(ln,...h.map(y=>y.v))*1.22||1,y=v=>(v/top*100).toFixed(1),f=v=>fmtN(v),n=h.length+(nx?1:0);
  return `<div class="ppd"><div class="ppd-h"><span>Last ${h.length} avg <b>${ppAvg(h)}</b></span><span class="ppd-k"><em class="f">Final</em><em>${nx?'Line':'Avg'}</em></span></div>
  <div class="ppd-ch">${[1,2,3,4].map(t=>`<i class="gl" style="bottom:${t*25}%"><s>${f(top>=20?Math.round(top/4*t):top/4*t)}</s></i>`).join('')}<i class="gl z"><s>0</s></i><i class="pl" style="bottom:${y(ln)}%"></i>
   <div class="ppd-c" style="grid-template-columns:repeat(${n},1fr)">${h.map(q=>`<div class="${q.v>ln?'o':''}"><u style="height:${y(q.v)}%"></u><em style="bottom:${y(q.v)}%">${f(q.v)}</em></div>`).join('')}${nx?`<div class="n"><u style="height:${y(ln)}%"></u><em style="bottom:${y(ln)}%">${f(ln)}</em></div>`:''}</div></div>
  <div class="ppd-x" style="grid-template-columns:repeat(${n},1fr)">${h.map(q=>`<div>${q.d?esc(fmtDate(q.d).replace(/^\w+,?\s*/,'')):'Wk '+q.w}${q.o?slogo(q.o,22):''}</div>`).join('')}${nx?`<div class="n">Next${slogo(x.opp,22)}</div>`:''}</div></div>`}
function ppFullHTML(k){const pm=propMap(),L=Object.values(pm).filter(x=>x.k===k);if(!L.length)return'';
  const x0=L.find(x=>x.id===UI.ppFullId)||L[0],p=pByKey(k)||{},col=schCol(x0.school)||['#2a3550'],mine=propsOf(ME.uid||'');
  L.sort((a,b)=>Object.keys(PP_MK).indexOf(a.m)-Object.keys(PP_MK).indexOf(b.m));
  const rows=L.map(x=>{const h=ppHist(x),open=(UI.ppDet||{})[x.id],b=mine[x.id];
    return `<div class="ppr${x===x0?' on':''}${open?' open':''}"><div class="ppr-r"><button class="ppr-g" type="button" data-act="ppDet" data-id="${esc(x.id)}" aria-expanded="${!!open}" aria-label="${esc(PP_MK[x.m].l)}: game by game">${ppSpark(h,x.line)}<small>Avg ${ppAvg(h)}</small></button>
     <div class="ppr-m"><b>${fmtN(x.line)}</b><span>${esc(PP_MK[x.m].l)}</span></div>${ppOU(x,1)}</div>${ppNote(x)}${b&&!started(x.game)?bxChips('pp',x.id,b):b&&b.bx&&(!NOBET||b.fr)?`<p class="bx-tag">${b.bx==='b'?'+25% boost':'Insured'}</p>`:''}${open?ppDetail(x,h):''}</div>`}).join('');
  return `<div class="ppf" role="dialog" aria-modal="true" aria-label="${esc(x0.name)} lines"><div class="ppf-c" style="--c:${col[0]}">
   <button class="ppf-x" type="button" data-act="ppFull" data-k="" aria-label="Close"><svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
   <button class="ppf-hd" type="button" data-act="player" data-id="${esc(k)}" aria-label="${esc(x0.name)}, open player profile">${ppJerImg(x0.school,p.jn,'ppf-j',x0.game)}<b>${esc(x0.name)}</b><span><em>${esc(x0.pos)}</em> · ${ppMu(x0)} · ${esc(ppGT(x0.game))}</span></button>
   <div class="ppf-b">${rows}</div></div></div>`}
