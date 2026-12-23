/* ---- the designer ---- */
function drawPDraw(){
 if(!PD){SCR='pbook';return}if(PD.pick&&PD.huddle){drawPDPick();return}const c=PD.c;
 menuBg(22);rect(0,0,W,28,'#0d0b07');rect(0,27,W,1,'#f2c230');
 const HU=PD.huddle;
 if(HU)btn(4,6,36,14,'BACK',()=>pbHuddleEnd(false),{c:'#4a5a4c',tc:'#cfe8cf'});
 else btn(4,6,36,14,'BACK',()=>{if(PD.dirty&&!PD.cf){PD.cf=1;pdMsg('UNSAVED - TAP BACK AGAIN');return}PD=null;SCR='pbook'},{c:PD.cf?'#ff6b6b':'#4a5a4c',tc:PD.cf?'#14110a':'#cfe8cf'});
 if(HU){const dn=['','1ST','2ND','3RD','4TH'][HU.dn]||'';txt('TIMEOUT - '+dn+' & '+(HU.gl?'GOAL':HU.tg),48,4,'#ff9a5a',1,'l');txt('THEY SHOW',224,4,'#9fb7a0',1,'l',true);txt(COVN[HU.cov]||HU.cov,224,14,'#ff6b6b',1,'l')}else txt('PLAY DESIGNER',48,4,'#ffd23f',1,'l');{const w=txt(c.n,48,15,'#fff',1,'l');if(SET.ctl==='kb'&&Math.floor(tNow*2)%2)rect(50+w,15,5,7,'#ffd23f')}
 if(!HU){btn(160,8,52,14,'NEW NAME',()=>{c.n=pbName();PD.dirty=1},{c:'#3d4b3f',tc:'#cfe8cf'});
  btn(216,8,104,14,'FORM: '+(c.fm||'SPREAD'),()=>{pdPush();const nf=PBFN[(Math.max(0,PBFN.indexOf(c.fm||'SPREAD'))+1)%PBFN.length];c.fm=nf==='SPREAD'?null:nf;pbForm(c);if(c.mo&&c.mo.p)c.mo.p=pbMoP(c.mo.k,c.mo.t);c.pp=null;PD.dirty=1;pdMsg('FORMATION: '+nf)},{c:c.fm?'#ffd23f':'#2a3346',tc:c.fm?'#14110a':'#cfe8cf'})}
 
 [['pass','PASS']].forEach(([k,l],i)=>{const on=c.k===k;btn(W-110+i*52,6,48,16,l,()=>{if(c.k!==k){pdPush();c.k=k;c.tr=null;PD.dirty=1;if(k==='run'&&!(c.r.rb&&c.r.rb.length)){c.r.rb=PBQR.DIVE();delete c.bk.rb}if(k==='run'&&c.hot==='rb')c.hot=null}},{c:on?(k==='run'?'#ffd23f':'#5ff2ff'):'#2a3346',tc:on?'#14110a':'#8a93a6'})});
 /* the board */
 const B=pdBoardB();
 if(PD.anim>=0){pbBoard(B,c,{big:true,sel:'__',noqb:1});pdAnimDraw(B)}else pbBoard(B,c,{big:true,sel:PD.sel});
 if(PD.drag&&PD.drag.pts.length>1){const k=PD.drag.k;g.strokeStyle=PBC[k];g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(PD.drag.pts[0][0],PD.drag.pts[0][1]);PD.drag.pts.forEach(p=>g.lineTo(p[0],p[1]));g.stroke();g.lineCap='butt'}
 if(!PD.sel&&PD.anim<0&&!RK.some(k=>c.r[k]&&c.r[k].length)){const a=.55+.35*Math.sin(tNow*3);rect(B.x+70,B.y+B.h/2-28,B.w-80,13,'rgba(0,0,0,.5)');txt('DRAG FROM A PLAYER TO DRAW HIS ROUTE',B.x+B.w/2+35,B.y+B.h/2-25,'rgba(255,255,255,'+a.toFixed(2)+')',1,'c',true)}
 if(PD.mt>0){PD.mt-=1/60;const w=tw(PD.msg)+12;rect(B.x+B.w/2-w/2,B.y+6,w,13,'rgba(0,0,0,.8)');txt(PD.msg,B.x+B.w/2,B.y+9,'#ffd23f',1,'c',true)}
 /* under the board */
 const by=226;
 btn(6,by,70,18,PD.anim>=0?'STOP':'PREVIEW >',()=>{PD.anim=PD.anim>=0?-1:0;PD.sel=null},{c:'#7dff7d'});
 btn(80,by,40,18,'UNDO',()=>{if(PD.hist.length){PD.c=JSON.parse(PD.hist.pop());PD.dirty=1}},{c:PD.hist.length?'#9fd8ff':'#2a3346',tc:PD.hist.length?'#14110a':'#5a6378'});
 btn(124,by,40,18,'FLIP',()=>{pdPush();pdFlip();PD.dirty=1;pdMsg('FLIPPED')},{c:'#c9b8ff'});
 if(PD.huddle)btn(168,by,52,18,'PLAYS',()=>pdPickOpen(),{c:'#ff9a4a'});else btn(168,by,52,18,'REMIX',()=>{pdPush();PD.remix=(PD.remix+1)%PLAYS.length;const s=PLAYS[PD.remix];c.k=s.k;c.r=JSON.parse(JSON.stringify(s.r));c.bk={};if(s.hold)s.hold.forEach(k=>{if(s.sc)return;c.bk[k]=1;delete c.r[k]});c.hot=null;c.tr=null;c.mo=null;c.bp={};PD.dirty=1;pdMsg('BASED ON '+s.n)},{c:'#ff9a4a'});
 btn(276,by,34,18,PB.adv?'ADV':'BASIC',()=>{PB.adv=PB.adv?0:1;pbSave();PD.sel=null;pdMsg(PB.adv?'ADVANCED: MOTION, BLOCKS, LINE':'BASIC: ROUTES AND TRICKS')},{c:PB.adv?'#c9b8ff':'#2a3346',tc:PB.adv?'#14110a':'#cfe8cf'});
 btn(224,by,48,18,'CLEAR',()=>{pdPush();c.r={};c.bk={};c.bp={};c.hot=null;c.tr=null;c.mo=null;PD.sel=null;PD.dirty=1},{c:'#ff6b6b'});
 /* side panel */
 const px=314,pw=160;panel(px,34,pw,FH,'rgba(8,13,24,.94)');
 const k=PD.sel;
 if(!k){txt('TRICK PLAY',px+8,40,'#ffd23f',1,'l');const L=PBTRS[c.k],ti=Math.max(0,L.indexOf(c.tr||null));
   btn(px+6,50,20,18,'<',()=>pdTrick(L[(ti+L.length-1)%L.length]),{c:'#3d4b3f',tc:'#fff'});btn(px+pw-26,50,20,18,'>',()=>pdTrick(L[(ti+1)%L.length]),{c:'#3d4b3f',tc:'#fff'});
   {const on=!!c.tr,lab=on?PBTRN[c.tr]:'NONE',pu=on?Math.round((Math.sin(tNow*4)+1)*1.5):0;if(on)rect(px+29-pu,49-pu,pw-58+2*pu,20+2*pu,'rgba(255,210,63,.25)');btn(px+30,50,pw-60,18,lab,()=>pdTrick(L[(ti+1)%L.length]),{c:on?'#ffd23f':'#2a3346',tc:on?'#14110a':'#8a93a6'})}
   if(c.tr==='give'){[['hand','HANDOFF'],['pitch','PITCH']].forEach(([m,l],i)=>{const on=(c.gm||'hand')===m;btn(px+6+i*75,72,73,14,l,()=>{pdPush();c.gm=m;c.pp=null;PD.dirty=1;if(c.hot&&pbMesh(c,c.hot).d>pbR(c)){c.r[c.hot]=pbMeshRt(c.hot,c);pdMsg('ROUTE RESET THROUGH THE RING')}if(m==='pitch')pdMsg('TAP OR DRAG ON HIS ROUTE TO SET THE PITCH POINT')},{c:on?'#7dff7d':'#2a3346',tc:on?'#14110a':'#8a93a6'})})}
   const D=c.tr==='give'?(c.gm==='pitch'?['TAP ROUTE = PITCH POINT','']:['MUST RUN RIGHT BY THE QB','']):c.tr?PBTRD[c.tr]:['PICK A TRICK WITH < >','OR KEEP IT STRAIGHT UP'];{const dy=c.tr==='give'?16:0;txt(D[0],px+pw/2,73+dy,'#cfe8cf',1,'c',true);if(!dy)txt(D[1],px+pw/2,82,'#cfe8cf',1,'c',true)}
   rect(px+6,93,pw-12,1,'rgba(255,255,255,.12)');txt('TAP A PLAYER OR DRAG',px+pw/2,98,'#8fb39a',1,'c',true);txt('FROM HIM ON THE BOARD',px+pw/2,107,'#8fb39a',1,'c',true);
   RK.forEach((kk,i)=>{const x=px+8+(i%3)*50,y=118+Math.floor(i/3)*21;btn(x,y,46,17,PBL[kk],()=>{PD.sel=kk;PD.anim=-1},{c:PBC[kk]})});
   if(PB.adv)btn(px+108,139,46,17,'LINE',()=>{PD.sel='ol1';PD.anim=-1},{c:'#f4f1e6'});
   const n=RK.filter(kk=>(c.r[kk]&&c.r[kk].length)||c.bk[kk]).length;txt(n+'/5 SET'+(c.mo?'  -  MOTION: '+PBL[c.mo.k]:''),px+pw/2,164,c.mo?'#c9b8ff':'#cfe8cf',1,'c',true);
   txt(c.hot?(c.tr==='give'?'GETS BALL: ':c.tr==='shovel'?'SHOVEL TO: ':c.tr==='reverse'?'REVERSE TO: ':'HOT READ: ')+PBL[c.hot]:'NO HOT READ YET',px+pw/2,176,c.hot?'#ffe14a':'#5f7a62',1,'c',true)}
 else if(OLK.includes(k)){/* a lineman: hold the line, or move him (pull, climb, screen) */const i=OLK.indexOf(k);
  rect(px+6,40,pw-12,14,'#f4f1e6');txt(PBL[k]+'  '+['LEFT TACKLE','LEFT GUARD','CENTER','RIGHT GUARD','RIGHT TACKLE'][i],px+12,44,'#14110a',1,'l',true);btn(px+pw-22,41,14,12,'X',()=>{PD.sel=null},{c:'#14110a',tc:'#f4f1e6'});
  const mv=c.bp[k]&&c.bp[k].length;btn(px+6,60,pw-12,16,mv?'HOLD THE LINE':'HOLDING THE LINE',()=>{pdPush();delete c.bp[k];PD.dirty=1},{c:mv?'#3d4b3f':'#ffffff',tc:mv?'#e8f0e8':'#14110a'});
  Object.keys(PBQO).forEach((nm,j)=>{const x=px+6+(j%2)*75,y=82+Math.floor(j/2)*19;btn(x,y,73,16,nm,()=>{pdPush();c.bp[k]=PBQO[nm](pbSide(k));PD.dirty=1},{c:'#1f3a2a',tc:'#e8f0e8'})});
  txt('OR DRAG FROM HIM',px+pw/2,144,'#8fb39a',1,'c',true);txt('PULLING LEAVES A GAP:',px+pw/2,156,'#5f7a62',1,'c',true);txt('THE RUSH GETS THERE SOONER',px+pw/2,165,'#5f7a62',1,'c',true);
  btn(px+82,176,72,14,'NEXT >',()=>{PD.sel=OLK[(i+1)%5]},{c:'#2a3346',tc:'#cfe8cf'});btn(px+6,176,72,14,'< PREV',()=>{PD.sel=OLK[(i+4)%5]},{c:'#2a3346',tc:'#cfe8cf'})}
 else{const col=PBC[k],run=c.k==='run'&&k==='rb';
  rect(px+6,40,pw-12,14,col);txt(PBL[k]+'  '+({wr0:'WIDEOUT',wr1:'WIDEOUT',wr2:'SLOT',te:'TIGHT END',rb:'RUNNING BACK'})[k],px+12,44,'#14110a',1,'l',true);
  btn(px+pw-22,41,14,12,'X',()=>{PD.sel=null},{c:'#14110a',tc:col});
  const blk=!!c.bk[k],Q=blk?PBQB:run?PBQR:PBQ,keys=Object.keys(Q);if(blk)txt('BLOCK: PICK ONE OR DRAG',px+pw/2,104,'#8fb39a',1,'c',true);
  keys.forEach((nm,i)=>{const x=px+6+(i%3)*50,y=60+Math.floor(i/3)*19;btn(x,y,48,16,nm,()=>{pdPush();if(blk){c.bp[k]=Q[nm](pbSide(k));PD.dirty=1;return}c.r[k]=Q[nm](pbSide(k));delete c.bk[k];PD.dirty=1;if(c.k==='pass'&&!c.hot&&k!=='rb')c.hot=k},{c:'#1f3a2a',tc:'#e8f0e8'})});
  const yy=blk?120:60+Math.ceil(keys.length/3)*19+4;
  if(run&&c.tr==='give')btn(px+82,yy,72,16,c.hot===k?'GETS BALL':'GIVE TO HIM',()=>{pdPush();c.hot=k;c.pp=null;PD.dirty=1;if(pbMesh(c,k).d>pbR(c)){c.r[k]=pbMeshRt(k,c);pdMsg('ROUTE SET THROUGH THE RING')}},{c:c.hot===k?'#7dff7d':'#3d4b3f',tc:c.hot===k?'#14110a':'#e8f0e8'});
  if(!run){if(PB.adv||c.bk[k])btn(px+6,yy,72,16,c.bk[k]?'BLOCKING':'BLOCK',()=>{pdPush();if(c.bk[k])delete c.bk[k];else{c.bk[k]=1;delete c.r[k];if(c.hot===k)c.hot=null}PD.dirty=1},{c:c.bk[k]?'#ffffff':'#3d4b3f',tc:c.bk[k]?'#14110a':'#e8f0e8'});
   const hl=c.tr==='shovel'||c.tr==='bubble'||c.tr==='screen'?'THROW TO':c.tr==='reverse'?'REVERSE TO':'HOT READ';
   if(c.tr==='give')btn(px+82,yy,72,16,c.hot===k?'GETS BALL':'GIVE TO HIM',()=>{pdPush();c.hot=k;c.pp=null;delete c.bk[k];if(c.mo&&c.mo.k===k&&pbMesh(c,k).d>pbR(c))c.mo=null;if(pbMesh(c,k).d>pbR(c)){c.r[k]=pbMeshRt(k,c);pdMsg('ROUTE SET THROUGH THE RING - REDRAW IT ANY WAY')}PD.dirty=1},{c:c.hot===k?'#7dff7d':'#3d4b3f',tc:c.hot===k?'#14110a':'#e8f0e8'});
   else if(c.k==='pass'||(c.tr==='reverse'&&k!=='rb'))btn(px+82,yy,72,16,c.hot===k?hl:c.k==='run'?'REVERSE TO':c.tr==='shovel'?'SHOVEL TO':'MAKE HOT',()=>{if(c.bk[k]){pdMsg('BLOCKERS CANT BE THE HOT READ');return}c.hot=c.hot===k?null:k;PD.dirty=1},{c:c.hot===k?'#ffe14a':'#3d4b3f',tc:c.hot===k?'#14110a':'#e8f0e8'})}
  btn(px+6,yy+20,72,14,'ERASE',()=>{pdPush();delete c.r[k];delete c.bk[k];delete c.bp[k];if(c.hot===k)c.hot=null;PD.dirty=1},{c:'#3a2a2a',tc:'#ff9a9a'});
  btn(px+82,yy+20,72,14,'NEXT >',()=>{PD.sel=RK[(RK.indexOf(k)+1)%5]},{c:'#2a3346',tc:'#cfe8cf'});
  /* pre-snap motion: one man at a time */
  if(PB.adv||c.mo){const mt=c.mo&&c.mo.k===k?c.mo.t:null,mi=PBMO.indexOf(mt),lock=c.tr==='jet'&&c.mo&&c.mo.k===k;
   btn(px+6,yy+38,pw-12,16,'MOTION: '+(mt||'NONE')+(lock?' (JET SWEEP)':''),()=>{if(lock){pdMsg('JET SWEEP NEEDS HIS MOTION');return}if(c.k==='run'&&k==='rb'&&c.tr!=='jet'){pdMsg('THE RUNNER STAYS PUT');return}pdPush();const nt=PBMO[(mi+1)%PBMO.length];c.mo=nt?{k,t:nt,p:pbMoP(k,nt)}:null;PD.dirty=1;if(nt)pdMsg(nt+' MOTION - TAP AGAIN TO CHANGE')},{c:mt?'#c9b8ff':'#2a3346',tc:mt?'#14110a':'#cfe8cf'})}}
 /* save / test / delete */
 if(HU){const pu=Math.round((Math.sin(tNow*5)+1)*1.5);rect(px-1-pu,by-1-pu,96+2*pu,20+2*pu,'rgba(125,255,125,.25)');btn(px,by,94,18,'RUN IT >',()=>{const e=pdValid();if(e){pdMsg(e);return}pbHuddleEnd(true)},{c:'#7dff7d'});
  btn(px+98,by,62,18,HU.save?'+ SAVED':'+ PLAYBOOK',()=>{HU.save=HU.save?0:1;pdMsg(HU.save?'IT GOES IN YOUR PLAYBOOK TOO':'JUST THIS PLAY')},{c:HU.save?'#ffd23f':'#2a3346',tc:HU.save?'#14110a':'#cfe8cf'});return}
 btn(px,by,58,18,'SAVE',pdSave,{c:'#ffd23f'});
 btn(px+62,by,46,18,'TEST',()=>{if(!pdSave(true))return;PBT=pbPlay(PD.c);PD.ret=1;SCR='game';resetGame({prac:true})},{c:'#7dff7d'});
 if(!PD.isNew)btn(px+112,by,48,18,PD.del?'SURE?':'DELETE',()=>{if(!PD.del){PD.del=1;return}PB.plays=PB.plays.filter(p=>p.id!==c.id);(PB.del=PB.del||{})[c.id]=Date.now();pbSave();PD=null;SCR='pbook'},{c:PD.del?'#ff6b6b':'#3a2a2a',tc:PD.del?'#14110a':'#ff9a9a'})}
let PBT=null;/* the play being tested in practice */
function pdValid(){const c=PD.c;pbForm(c);if(c.mo&&c.mo.p)c.mo.p=c.mo.p.map(q=>[Math.min(q[0],-4-PBF[c.mo.k][0]),q[1]]);if(c.k==='pass'&&!RK.some(k=>c.r[k]&&c.r[k].length))return 'DRAW AT LEAST ONE ROUTE';if(c.tr==='jet'&&!(c.mo&&c.mo.k!=='rb'))return 'JET SWEEP NEEDS A MAN IN MOTION';if(c.tr==='give'){if(!c.hot)return 'PICK WHO GETS THE BALL';if(c.gm==='pitch'){const q=pbPP(c);if(!q||!q.ok)return 'PITCH POINT: BEHIND THE QB, WITHIN 5 YDS'}else if(pbMesh(c,c.hot).d>pbR(c))return 'HIS ROUTE MUST GO THROUGH THE RING'}if(c.tr==='reverse'&&!(c.hot&&c.hot!=='rb'&&c.r[c.hot]))return 'PICK WHO GETS THE REVERSE';if((c.tr==='shovel'||c.tr==='bubble'||c.tr==='screen')&&!(c.hot&&!c.bk[c.hot]))return 'PICK WHO GETS THE BALL (HOT)';return ''}
function pdSave(quiet){const e=pdValid();if(e){pdMsg(e);return false}const c=PD.c;c.n=(c.n||'').trim()||pbName();c.mt=Date.now();
 const i=PB.plays.findIndex(p=>p.id===c.id);if(i<0){if(PB.plays.length>=PBMAX){pdMsg('PLAYBOOK FULL ('+PBMAX+')');return false}PB.plays.push(JSON.parse(JSON.stringify(c)));PD.isNew=false;PBV.pg=Math.floor((PB.plays.length-1)/8)}else PB.plays[i]=JSON.parse(JSON.stringify(c));
 pbSave();PD.dirty=0;PD.cf=0;if(quiet!==true){pdMsg('SAVED TO PLAYBOOK');try{sfx.whistle()}catch(_){}}return true}
function pdFlip(){const c=PD.c,sw=(a,b)=>{const t=c.r[a];c.r[a]=c.r[b];c.r[b]=t;const u=c.bk[a];c.bk[a]=c.bk[b];c.bk[b]=u;if(!c.r[a])delete c.r[a];if(!c.r[b])delete c.r[b];if(!c.bk[a])delete c.bk[a];if(!c.bk[b])delete c.bk[b]};
 sw('wr0','wr1');if(c.hot==='wr0')c.hot='wr1';else if(c.hot==='wr1')c.hot='wr0';
 /* mirror every route: same starts, the cuts go the other way */RK.forEach(k=>{if(c.r[k])c.r[k]=c.r[k].map(q=>[q[0],-q[1]])});
 {const bp=c.bp||{},nb={},sw={ol0:'ol4',ol1:'ol3',ol3:'ol1',ol4:'ol0',wr0:'wr1',wr1:'wr0'};for(const k in bp){nb[sw[k]||k]=bp[k].map(q=>[q[0],-q[1]])}c.bp=nb}
 if(c.mo){const k=c.mo.k==='wr0'?'wr1':c.mo.k==='wr1'?'wr0':c.mo.k;c.mo={k,t:c.mo.t,p:pbMoP(k,c.mo.t)}}}
function pdTrick(t){const c=PD.c;pdPush();c.tr=t;PD.dirty=1;const has=k=>c.r[k]&&c.r[k].length;
 if(t==='jet'){if(!c.mo||c.mo.k==='rb')c.mo={k:'wr2',t:'JET',p:pbMoP('wr2','JET')};else if(c.mo.t!=='JET'){c.mo={k:c.mo.k,t:'JET',p:pbMoP(c.mo.k,'JET')}}const k=c.mo.k,s=pbSide(k);delete c.bk[k];c.r[k]=[[30,30*s],[110,40*s]];pdMsg(PBL[k]+' TAKES THE JET SWEEP')}
 else if(t==='reverse'){if(!c.hot||c.hot==='rb')c.hot='wr2';const k=c.hot,s=pbSide(k),f=PBF[k];delete c.bk[k];if(c.mo&&c.mo.k===k)c.mo=null;c.r[k]=[[-14,22*s],[-34,CY-f[1]+40*s],[60,CY-f[1]+76*s]];if(!has('rb'))c.r.rb=PBQR['SWEEP UP']();pdMsg('REVERSE TO '+PBL[k])}
 else if(t==='shovel'){if(!c.hot)c.hot='rb';delete c.bk[c.hot];if(c.hot==='rb')c.r.rb=[[30,-14],[74,-40]];pdMsg('SHOVEL TO '+PBL[c.hot])}
 else if(t==='flea'){delete c.bk.rb;c.r.rb=[[26,-8],[44,-8]];if(c.hot==='rb')c.hot=null;if(!RK.some(k=>k!=='rb'&&has(k)&&c.r[k][c.r[k].length-1][0]>150)){c.r.wr0=[[220,0]];c.hot='wr0';delete c.bk.wr0}pdMsg('FLEA FLICKER: GO DEEP')}
 else if(t==='bubble'){const k=c.hot&&c.hot!=='rb'&&c.hot!=='te'?c.hot:'wr2',s=pbSide(k),o=k==='wr1'?'wr1':'wr0',ok2=k==='wr0'||k==='wr1'?'wr2':o;c.hot=k;delete c.bk[k];if(c.mo&&c.mo.k===k)c.mo=null;c.r[k]=[[-6,-8*s],[28,-14*s]];
   if(ok2!==k){c.bk[ok2]=1;delete c.r[ok2];c.bp[ok2]=[[22,(pbSide(ok2))*14]]}pdMsg('BUBBLE TO '+PBL[k]+', '+PBL[ok2]+' BLOCKS')}
 else if(t==='screen'){c.hot='rb';delete c.bk.rb;c.r.rb=[[-2,26],[22,46]];c.bp.ol3=[[22,40],[52,52]];c.bp.ol4=[[24,26],[60,34]];c.bp.ol2=[[20,50],[46,64]];if(!has('wr0'))c.r.wr0=[[220,0]];if(!has('wr1'))c.r.wr1=[[220,0]];pdMsg('SCREEN: RG, RT AND C RELEASE')}
 else if(t==='pa'){if(!has('rb')){delete c.bk.rb;c.r.rb=[[26,-10],[60,-34]]}pdMsg('PLAY ACTION')}
 else if(t==='give'){if(!c.hot)c.hot='rb';const k=c.hot;delete c.bk[k];if(pbMesh(c,k).d>pbR(c))c.r[k]=pbMeshRt(k,c);pdMsg(c.gm==='pitch'?'PITCH TO '+PBL[k]+' - TAP HIS ROUTE FOR THE POINT':'HANDOFF TO '+PBL[k]+' - ROUTE THROUGH THE RING')}
 else if(t==='toss'){c.r.rb=PBQR['SWEEP UP']();pdMsg('TOSS TO THE RB')}
 else if(t==='option'){c.r.rb=[[16,28],[64,50],[150,56]];if(c.mo&&c.mo.k==='rb')c.mo=null;pdMsg('OPTION: QB KEEPS OR PITCHES')}
 if(t!=='jet'&&c.k==='run'&&c.mo&&c.mo.k==='rb')c.mo=null}
/* preview: motion, then the snap, routes, and the ball goes where the trick sends it */
function pdAnimDraw(B){PD.anim+=1/60;const t=PD.anim,c=PD.c,tr=c.tr,v=62;
 const mo=c.mo&&c.mo.p&&c.mo.p.length?c.mo:null,mvm=mo?(mo.t==='JET'?1.45:mo.t==='ORBIT'?1.25:1.05):1;
 let moL=0;if(mo){let px=0,py=0;mo.p.forEach(q=>{moL+=Math.hypot(q[0]-px,q[1]-py);px=q[0];py=q[1]})}
 const moT=mo?moL/(v*mvm)+(mo.t==='SHIFT'?.4:0):0,S0=.3+moT,T=t-S0;
 const runK=c.k==='run'?(tr==='jet'&&mo?mo.k:tr==='give'&&c.hot?c.hot:'rb'):null;
 const qb0=[B.x+B.los-46,B.y+CY];
 /* QB */
 const gm=tr==='give'?pbMesh(c,c.hot):null;
 let qb=qb0;if(T>0&&c.k==='pass'&&tr!=='flea')qb=[qb0[0]-Math.min(1,T/.6)*14,qb0[1]];
 if(tr==='option'&&T>.12){const rb=c.r.rb||[],sd=rb.length?Math.sign(rb[rb.length-1][1])||1:1,qt=pbAlong(qb0,[[qb0[0]+26,qb0[1]+34*sd],[qb0[0]+70,qb0[1]+64*sd],[qb0[0]+200,qb0[1]+70*sd]],(T-.12)*68,false);qb=qt}
 const pos={qb};
 RK.forEach(k=>{const a=pdAbs(k);if(mo&&mo.k===k&&t<S0){const u=Math.max(0,t-.3)*v*mvm;pos[k]=pbAlong(a.s0,mo.p.map(q=>[a.s0[0]+q[0],a.s0[1]+q[1]]),u,false);return}
  if(c.bk[k]||!a.rt.length||T<=0){pos[k]=a.st;return}
  if(tr==='option'&&k==='rb'&&T>.12){const sd=Math.sign(a.rt[a.rt.length-1][1]-a.st[1])||1;pos[k]=[qb[0]-10,qb[1]+30*sd];return}
  const ext=!(c.k==='run'&&k!==runK);let p=pbAlong(a.st,a.rt,T*(k===runK?70:v),ext);if(tr==='flea'&&k==='rb')p=[Math.min(p[0],B.x+B.los-4),p[1]];pos[k]=p});
 /* the ball: who has it and every pitch / throw */
 let tgt=c.hot;if(!tgt&&c.k==='pass'){let best=-1;RK.forEach(k=>{const a=pdAbs(k);if(c.bk[k]||!a.rt.length)return;const d=a.rt[a.rt.length-1][0];if(d>best){best=d;tgt=k}})}
 const ev=c.k==='pass'?(tr==='flea'?[[.3,'qb','rb',.08,'HANDOFF'],[1,'rb','qb',.34,'FLEA FLICKER!'],[2,'qb',tgt,.75,'']]:tr==='shovel'?[[.5,'qb',tgt||'rb',.3,'SHOVEL!']]:tr==='bubble'?[[.2,'qb',tgt,.35,'BUBBLE!']]:tr==='screen'?[[1.25,'qb',tgt,.4,'SCREEN!']]:tr==='pa'?[[.1,'qb','qb',0,'FAKE!'],[1.9,'qb',tgt,.75,'']]:[[1.7,'qb',tgt,.75,'']])
  :tr==='give'?((c.gm==='pitch'?(pbPP(c)||{}).ok:gm.d<=pbR(c))?(c.gm==='pitch'?(q=>[[q.at/70-clamp(Math.hypot(q.p[0]-PBQM[0],q.p[1]-PBQM[1])/150,.15,.35),'qb',runK,clamp(Math.hypot(q.p[0]-PBQM[0],q.p[1]-PBQM[1])/150,.15,.35),'PITCH!']])(pbPP(c)):[[gm.at/70,'qb',runK,.06,'HANDOFF']]):[[1,'qb','qb',0,'NO MESH']]):tr==='toss'?[[.12,'qb',runK,.3,'TOSS!']]:tr==='jet'?[[0,'qb',runK,.16,'JET SWEEP!']]:tr==='reverse'?[[.5,'qb','rb',.08,'HANDOFF'],[1.05,'rb',c.hot,.3,'REVERSE!']]:tr==='option'?[[.12,'qb','qb',0,'KEEP...'],[1.1,'qb','rb',.2,'PITCH!']]:[[.5,'qb',runK,.08,'HANDOFF']];
 let hold='qb',bp=null,lab=null;
 for(const e of ev){if(!e[2])continue;if(T<e[0])break;lab=T<e[0]+.9&&e[4]?[e[4],pos[e[2]]]:lab;if(T<e[0]+e[3]){const u=(T-e[0])/e[3],a=pos[e[1]],b=pos[e[2]];bp=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.sin(u*Math.PI)*(e[3]>.5?22:9)];hold=null;break}hold=e[2]}
 if(T>3.2)lab=['TOUCHDOWN!',null];
 /* runners */
 RK.forEach(k=>{const p=pos[k];g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(p[0]+1,p[1]+2,4,0,7);g.fill();g.fillStyle=PBC[k];g.beginPath();g.arc(p[0],p[1],4,0,7);g.fill();g.fillStyle='#fff';g.fillRect(Math.round(p[0])-1,Math.round(p[1])-1,2,2)});
 OLK.concat(RK.filter(k=>c.bk[k])).forEach(k=>{const a=pdAbs(k);if(!a.rt.length)return;const dl=tr==='screen'&&OLK.includes(k)?.9:0,p=pbAlong(a.st,a.rt,Math.max(0,T-dl)*50,false);pbO(Math.round(p[0]),Math.round(p[1]),3,'#ffffff',true)});
 pbO(Math.round(qb[0]),Math.round(qb[1]),3,'#fff',true);
 const ball=(x,y,z,a)=>{g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(x,y+2,3,1.5,0,0,7);g.fill();g.fillStyle='#b5651d';g.beginPath();g.ellipse(x,y-z,3.5,2,a,0,7);g.fill();rect(Math.round(x)-1,Math.round(y-z),2,1,'#fff')};
 if(bp)ball(bp[0],bp[1],bp[2],t*9);else if(hold){const p=pos[hold];ball(p[0]+3,p[1]-1,0,0)}
 if(lab){const a=lab[1],x=a?Math.round(a[0]):B.x+B.w/2+30,y=a?Math.round(a[1])-16:B.y+20;txt(lab[0],clamp(x,B.x+30,B.x+B.w-30),clamp(y,B.y+4,B.y+B.h-10),'#ffe14a',a?1:2,'c')}
 if(mo&&t>.3&&t<S0)txt('MOTION...',B.x+B.w-40,B.y+B.h-12,'#c9b8ff',1,'c',true);
 if(t>4.4+moT)PD.anim=0}
/* board input: drag from a player (or the end of his route) to draw; tap a player to select */
function pdNear(p){let best=null,bd=10;RK.concat(OLK).forEach(k=>{const a=pdAbs(k),d=Math.hypot(p.x-a.st[0],p.y-a.st[1]);if(d<bd){bd=d;best={k,ext:false}}});
 if(!best&&PD.sel){const a=pdAbs(PD.sel);if(a.rt.length){const e=a.rt[a.rt.length-1];if(Math.hypot(p.x-e[0],p.y-e[1])<12)best={k:PD.sel,ext:true}}}return best}
const pdIn=p=>p.x>=PBB.x&&p.x<=PBB.x+PBB.w&&p.y>=PBB.y&&p.y<=PBB.y+PBB.h;
addEventListener('pointerdown',e=>{if(G||SCR!=='pdraw'||!PD||PD.pick)return;const p=toC(e);if(!pdIn(p)||hitBtn(p))return;PD.anim=-1;const n=pdNear(p);
 if(!n||n.k!==PD.c.hot){const c=PD.c;if(c.tr==='give'&&c.gm==='pitch'&&c.hot){const pts=pbRoutePts(c,c.hot),j=pbProj(pts,p.x-PBB.x-PBB.los,p.y-PBB.y),cur=pbPP(c),cp=cur&&[PBB.x+PBB.los+cur.p[0],PBB.y+cur.p[1]];if(j.d<9||(cp&&Math.hypot(p.x-cp[0],p.y-cp[1])<10)){pdPush();c.pp=Math.round(j.at);PD.dirty=1;PD.ppDrag=1;PD.sel=null;return}}}
 if(n){const a=pdAbs(n.k);PD.drag={k:n.k,ext:n.ext,pts:n.ext?[a.rt[a.rt.length-1].slice()]:[a.st.slice()],moved:0,sx:p.x,sy:p.y};PD.sel=n.k}else PD.sel=null});
addEventListener('pointermove',e=>{if(G||SCR!=='pdraw'||!PD||PD.pick)return;if(PD.ppDrag&&ptr.down){const c=PD.c,p=toC(e),j=pbProj(pbRoutePts(c,c.hot),p.x-PBB.x-PBB.los,p.y-PBB.y);c.pp=Math.round(j.at);return}if(!PD.drag)return;const p=toC(e),d=PD.drag,l=d.pts[d.pts.length-1];
 const x=clamp(p.x,PBB.x+2,PBB.x+PBB.w-2),y=clamp(p.y,PBB.y+8,PBB.y+PBB.h-8);d.moved=Math.max(d.moved,Math.hypot(p.x-d.sx,p.y-d.sy));if(Math.hypot(x-l[0],y-l[1])>=3)d.pts.push([x,y])});
const pdUp=()=>{if(PD)PD.ppDrag=0;if(G||SCR!=='pdraw'||!PD||!PD.drag)return;const d=PD.drag;PD.drag=null;if(d.moved<8||d.pts.length<3)return;
 const c=PD.c,k=d.k,a=pdAbs(k);let pts=pbSimplify(d.pts,4);let eps=4;while(pts.length>(d.ext?5:7)&&eps<30){eps+=2;pts=pbSimplify(d.pts,eps)}
 pdPush();let rt=(d.ext?a.rt:[]).concat(pts.slice(1));
 /* cap the total length (about 27 yards of running; blockers about 14) */
 let L=0,cap=isBk(PD.c,k)?170:330,out=[],px=a.st[0],py=a.st[1];for(const q of rt){const s=Math.hypot(q[0]-px,q[1]-py);if(L+s>cap){const f=(cap-L)/s;out.push([px+(q[0]-px)*f,py+(q[1]-py)*f]);break}L+=s;out.push(q);px=q[0];py=q[1]}
 out=out.slice(-8);const rel=out.map(q=>[Math.round(q[0]-a.st[0]),Math.round(q[1]-a.st[1])]);PD.dirty=1;PD.cf=0;
 if(isBk(c,k)){c.bp=c.bp||{};c.bp[k]=rel.slice(0,4);return}
 c.r[k]=rel;delete c.bk[k];if(k===c.hot&&c.tr==='give'){const q=pbPP(c);if(q&&!q.ok)c.pp=null}if(c.k==='pass'&&!c.hot&&k!=='rb')c.hot=k};
addEventListener('pointerup',pdUp);addEventListener('pointercancel',pdUp);
/* Ramer-Douglas-Peucker */
function pbSimplify(P_,eps){if(P_.length<3)return P_.slice();const a=P_[0],b=P_[P_.length-1];let im=-1,dm=0;const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
 for(let i=1;i<P_.length-1;i++){const q=P_[i],d=Math.abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/L;if(d>dm){dm=d;im=i}}
 if(dm>eps){const l=pbSimplify(P_.slice(0,im+1),eps),r=pbSimplify(P_.slice(im),eps);return l.slice(0,-1).concat(r)}return [a,b]}
/* keyboard renames the play */
addEventListener('keydown',e=>{if(G||SCR!=='pdraw'||!PD||PD.pick)return;const k=e.key,c=PD.c;
 if(k==='Backspace'){e.preventDefault();c.n=c.n.slice(0,-1);PD.dirty=1}
 else if(k==='Enter'){pdSave()}
 else if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='Z')){if(PD.hist.length){PD.c=JSON.parse(PD.hist.pop());PD.dirty=1}}
 else if(k.length===1&&/[A-Za-z0-9 \-!?&#'.]/.test(k)&&c.n.length<16){c.n+=k.toUpperCase();PD.dirty=1}});
/* ---- trick plays in the game engine (owner Nov 28, v778: shovel, flea flicker, play action, motion, pitches) ----
   pl.tr: pass 'pa' | 'flea' | 'shovel'; run 'toss' | 'option' | 'reverse' | 'jet'. pl.hot = hot read / shovel target / reverse man.
   S.tos = a ball in the air between teammates (a pitch): nobody is the carrier until it lands. S.lock = a carrier the play steers for you. */
const PBTOSS={toss:1,jet:1,option:1,give:1};
const PBTRN={give:'HANDOFF TO',bubble:'BUBBLE SCREEN',screen:'SCREEN',pa:'PLAY ACTION',flea:'FLEA FLICKER',shovel:'SHOVEL',toss:'TOSS',option:'OPTION',reverse:'REVERSE',jet:'JET SWEEP'};
function tossTo(S,from,to,T,h,cb){S.tos={fx:from.x,fy:from.y,x:from.x,y:from.y,z:8,to,T,h,t:0,cb};if(from.ball)from.ball=false;if(S.carrier===from)S.carrier=null;try{sfx.tap()}catch(_){}}
function giveBall(S,p,lab,col){S.carrier=p;p.ball=true;p.manual=false;p.spd=(p.key==='rb'?64+32*p.q.spd:60+32*p.q.spd)*SPD;p.cs=0;p.imm=.25;ptr.sx=ptr.x;ptr.sy=ptr.y;
 if(S.pl.k==='run'){S.handed=true;G.pl.runF=true;P.def.forEach(d=>{d.fr=Math.min(d.fr,S.t+(d.role==='dl'?rnd(.15,.45):rnd(.05,.35)))})}
 if(lab)fx.push({t:lab,x:p.x,y:p.y-26,l:.9,c:col||'#9fd8ff'})}
/* how hard they bite on a fake: dumber defenses and ones that have seen you run a lot bite more */
function biteK(base){let run=.5,iq=.5;try{const T=dbT();run=T.n?T.run/T.n:.5;iq=dbIQ()}catch(_){}return clamp(base*(1.15-.55*iq)+(run-.4)*.5,.15,.9)}
function moStep(S,dt){const M=S.mo,r=M.r;let left=M.v*dt,mv=false;
 while(left>0&&M.i<r.mo.length){const w=r.mo[M.i],dx=w.x-r.x,dy=w.y-r.y,l=Math.hypot(dx,dy);mv=true;if(l<=left){r.x=w.x;r.y=w.y;left-=l;M.i++}else{r.x+=dx/l*left;r.y+=dy/l*left;r.vx=dx/l*M.v;r.vy=dy/l*M.v;left=0}}
 if(mv){r.ph+=M.v*dt/7;if(Math.abs(r.vx)>4)r.f=r.vx>0?1:-1}else{r.vx*=.6;r.vy*=.6}
 if(!M.tell&&S.t>.4){M.tell=1;const f=P.def.find(d=>d.man===r);fx.push(f?{t:'MAN - HE FOLLOWS',x:f.x,y:f.y-26,l:1.1,c:'#ff9a5a'}:{t:'ZONE - NOBODY FOLLOWS',x:r.x+30,y:r.y-26,l:1.1,c:'#9fd8ff'})}}
/* before the snap: his man defender runs with the motion, the others only lean */
function moDef(S,d,dt){const r=S.mo.r;if(d.man===r){d.x=Math.max(G.los+8,d.x+(r.x+(d.cush||12)-d.x)*Math.min(1,3*dt));/* never across the line before the snap */d.y+=(r.y-d.y)*Math.min(1,4*dt);d.vx=0;d.vy=(r.vy||0)*.8;d.f=-1;d.ph+=.05;if(d.zone)d.zone.y=d.y}
 else if(d.role==='s'&&!d.man){const k=(r.y-r.y0)*.12;d.y+=(clamp(d.y0+k,10,FH-10)-d.y)*Math.min(1,2*dt)}}
/* a scripted carrier (flea flicker RB, the RB on a reverse): runs his path and stays behind the line */
function lockMove(C,dt){const w=C.rt[Math.min(C.ri,C.rt.length-1)];if(w){const tx=Math.min(w.x,G.los-4);if(moveTo(C,tx,w.y,C.spd*1.2,dt)<4&&C.ri<C.rt.length-1)C.ri++}else{C.vx*=.8;C.vy*=.8}C.ph+=.12;afterMove(C)}
/* what a blocker protects: the ball carrier, the catch spot, the screen target, else the QB */
function protPt(S){if(S.carrier)return S.carrier;if(S.ball&&!S.ball.done&&S.land)return S.land;const h=(S.pl.tr==='bubble'||S.pl.tr==='screen')&&P[S.pl.hot];return h||P.qb}
function bkStep(b,S,dt){const st=S.t-S.snapT;if(st<(b.bpD||0)){b.vx=b.vy=0;return}
 if(b.bp&&b.bpi<b.bp.length&&!b.eng){const w=b.bp[b.bpi];/* he hits anyone who crosses his path on the way */const near=P.def.find(d=>!d.blk&&dst(d,b)<11);if(near){b.eng=near;near.blk=b;b.et=0;b.bpi=b.bp.length}else{if(moveTo(b,w.x,w.y,b.spd*1.05,dt)<4)b.bpi++;b.f=b.vx>=0?1:-1;return}}
 const T=protPt(S);blockStep(b,T,dt,b.role==='ol'?100:130,true)}
function trickStep(S,t,dt){const tr=S.pl.tr,Q=P.qb;if(!tr||t<S.snapT||S.done)return;const st=t-S.snapT;
 if(S.tos){const o=S.tos;o.t+=dt;const u=Math.min(1,o.t/o.T);o.x=o.fx+(o.to.x-o.fx)*u;o.y=o.fy+(o.to.y-o.fy)*u;o.z=7+Math.sin(u*Math.PI)*o.h;if(u>=1){S.tos=null;o.cb(o.to)}return}
 if(tr==='pa'){if(!S.f1&&st>=.05){S.f1=1;S.paE=S.snapT+.5;const rb=P.rb;S.bite={e:t+.75,k:biteK(.85),y:rb.y};fx.push({t:'FAKE!',x:rb.x+8,y:rb.y-24,l:.7,c:'#fff'})}
  if(!S.f2&&S.bite&&t>=S.bite.e-.1){S.f2=1;if(S.bite.k>.6){const lb=P.lb[1];if(lb)fx.push({t:'THEY BIT!',x:lb.x,y:lb.y-26,l:.9,c:'#7dff7d'})}}}
 else if(tr==='flea'){const rb=P.rb;
  if(!S.f1&&st>=.3){S.f1=1;S.paE=S.snapT+1.3;giveBall(S,rb,'HANDOFF','#fff');S.lock=rb;S.bite={e:t+1.0,k:biteK(.85),y:rb.y}}
  else if(S.f1&&!S.f2&&st>=1&&S.carrier===rb){S.f2=1;S.lock=null;rb.rt=rb.rt.slice(0,rb.ri+1);/* the pitch back is the risky part */const heat=P.def.filter(d=>dst(d,rb)<10&&!d.blk).length;if(Math.random()<Math.min(.2,.04+.04*heat)){rb.down=1;fx.push({t:'BAD PITCH!',x:rb.x,y:rb.y-30,l:1,c:'#ff5a5a'});endPlay('fumble',rb.x,null);sfx.bad();return}tossTo(S,rb,Q,.38,12,()=>{fx.push({t:'FLEA FLICKER!',x:Q.x+10,y:Q.y-30,l:1.2,c:'#ffd23f'});S.paE=0;Q.throwA=0})}}
 else if(tr==='shovel'){if(!S.f1&&st>=.5&&!S.thrown&&!S.carrier){S.f1=1;const tg=P[S.pl.hot]||P.rb;throwTo(tg,false);fx.push({t:'SHOVEL!',x:Q.x+6,y:Q.y-26,l:.7,c:'#9fd8ff'})}}
 else if(tr==='give'){/* v781 HANDOFF TO: the QB gives it to your man only if his route brings him right by (about a yard) */const b=S.bc;
  const pt=S.pl.gm==='pitch';
  if(pt&&S.pl.pp!=null&&!S.f1&&b&&b!==Q){if(!S.ppPt){/* where the point is on his real route, and how far he has to run */const pts=[[b.x,b.y]].concat(b.rt.map(q=>[q.x,q.y]));S.ppPt=pbAt(pts,S.pl.pp*.95);S.ppD=S.pl.pp*.95;S.ppRun=0;S.ppL=[b.x,b.y]}
   S.ppRun+=Math.hypot(b.x-S.ppL[0],b.y-S.ppL[1]);S.ppL=[b.x,b.y];const fl=clamp(Math.hypot(S.ppPt[0]-Q.x,S.ppPt[1]-Q.y)/150,.15,.35);
   if(S.ppRun>=S.ppD-b.spd*fl||dst(b,{x:S.ppPt[0],y:S.ppPt[1]})<6){S.f1=1;S.tos={fx:Q.x,fy:Q.y,x:Q.x,y:Q.y,z:8,to:b,T:fl,h:10,t:0,cb:p=>giveBall(S,p,'PITCH!','#ffd23f')};try{sfx.tap()}catch(_){}}
   else if(st>3.2){S.f1=1;S.handed=true;S.carrier=Q;Q.ball=true;Q.manual=false;S.qbRan=true;Q.rt=[];Q.spd=(60+32*Q.q.spd)*SPD;P.def.forEach(d=>{d.fr=Math.min(d.fr,t)});fx.push({t:'NO PITCH - QB KEEPS IT',x:Q.x+20,y:Q.y-28,l:1.2,c:'#ff9a5a'})}}
  else if(!S.f1&&b&&b!==Q){const d=dst(b,Q);if(pt?(d<PBPR+3&&b.x<=Q.x+7):d<14){S.f1=1;if(!pt&&d<9)giveBall(S,b,'HANDOFF','#fff');else tossTo(S,Q,b,pt?clamp(d/150,.15,.3):.12,pt?10:3,p=>giveBall(S,p,'PITCH!','#ffd23f'))}
   else if(st>2.4||(st>.4&&b.x>Q.x+30&&b.ri>=b.rt.length-1)){S.f1=1;S.handed=true;S.carrier=Q;Q.ball=true;Q.manual=false;S.qbRan=true;Q.rt=[];Q.spd=(60+32*Q.q.spd)*SPD;Q.cs=.2;P.def.forEach(d=>{d.fr=Math.min(d.fr,t)});ptr.sx=ptr.x;ptr.sy=ptr.y;fx.push({t:'NO MESH - QB KEEPS IT',x:Q.x+20,y:Q.y-28,l:1.2,c:'#ff9a5a'})}}}
 else if(tr==='toss'||tr==='jet'){if(!S.f1&&st>=(tr==='jet'?0:.12)){S.f1=1;const b=S.bc;tossTo(S,Q,b,tr==='jet'?.16:.3,tr==='jet'?3:12,p=>giveBall(S,p,tr==='jet'?'JET SWEEP!':'TOSS!','#ffd23f'))}}
 else if(tr==='option'){if(!S.f1&&st>=.12){S.f1=1;S.handed=true;S.carrier=Q;Q.ball=true;Q.manual=false;S.qbRan=true;Q.spd=(60+32*Q.q.spd)*SPD;Q.cs=.3;Q.f=1;
   const rb=P.rb,side=rb.rt.length?Math.sign(rb.rt[rb.rt.length-1].y-rb.y0)||1:1;Q.rt=[{x:Q.x+26,y:clamp(Q.y+34*side,10,FH-10)},{x:Q.x+70,y:clamp(Q.y+64*side,10,FH-10)},{x:Q.x+200,y:clamp(Q.y+70*side,10,FH-10)}];Q.ri=0;
   P.def.forEach(d=>{if(d.role!=='dl')d.fr=Math.min(d.fr,t+rnd(.15,.5))});ptr.sx=ptr.x;ptr.sy=ptr.y;fx.push({t:'OPTION! PITCH IT: '+(SET.ctl==='kb'?'P':'FLICK BACK'),x:Q.x+40,y:Q.y-30,l:1.6,c:'#ffd23f'})}}
 else if(tr==='reverse'){const rb=S.bc,rv=P[S.pl.hot];
  if(S.handed&&!S.f2&&S.carrier===rb&&rv&&rv!==rb&&(st>=S.hoT+.32||dst(rb,rv)<34)){S.f2=1;S.lock=null;const d=dst(rb,rv);tossTo(S,rb,rv,clamp(d/190,.14,.45),6,p=>giveBall(S,p,'REVERSE!','#ffd23f'))}}}
/* ---- timeout huddle (owner Nov 28, v783): call a timeout and draw a play against the defense they are showing ----
   The live game is parked (PBH) while you draw; the board shows their real alignment, zones, man assignments and blitzers.
   RUN IT puts the game back and runs your play against that same coverage (G.forceDef, used once in setupPlay). */
let PBH=null;
function pbHuddle(){const S=G.pl;if(!S||!P||!P.def)return;const oy=(G.spotY==null?CY:G.spotY)-CY,los=G.los;
 const def=P.def.map(d=>{const k=d.role==='cb'?0:d.role==='s'?oy/2:oy;return {r:d.role,x:Math.round(d.x-los),y:Math.round(d.y-k),z:d.zone?{x:Math.round(d.zone.x-los),y:Math.round(d.zone.y-oy/2)}:null,m:d.man&&d.man.key||null,b:!!d.blitz,spy:!!d.spy}});
 PBH={G,P,camX,camT,fx};G=null;P=null;fx=[];
 pdOpen(null);PD.huddle={def,cov:S.cov,blitz:S.blitz,dn:PBH.G.down,tg:Math.max(1,Math.round((PBH.G.fd-PBH.G.los)/YD)),gl:PBH.G.fd>=GOAL,save:0};PD.c.n='TIMEOUT '+pick(PBN2);
 pdPickOpen()}
function pbHuddleEnd(run){const H=PD&&PD.huddle;if(!PBH)return;let pl=null;
 if(run){if(H.save&&!pdSave(true))return;pl=PD.src&&JSON.stringify(PD.c)===PD.srcJ?PD.src:pbPlay(PD.c)}/* untouched premade play: run the original */
 G=PBH.G;P=PBH.P;camX=PBH.camX;camT=PBH.camT;fx=[];PBH=null;PD=null;SCR='game';
 if(pl){G.forceDef={cov:H.cov,blitz:H.blitz};choosePlay(pl);fx.push({t:'BREAK!',x:G.los+20,y:CY-40,l:1,c:'#ffd23f'})}else G.phase='presnap';sfx.whistle()}
/* timeout play picker (owner Nov 29): after a timeout, pick a premade play (stock or yours) and RUN it as is, or TWEAK it on the board.
   PD.pick = {tab:0 mine / 1 stock, pg}. PD.src = the original play; if the board is untouched (PD.srcJ), RUN IT runs the original exactly. */
function pdLoadPlay(pl){const cust=!!pl.cust,orig=cust?PB.plays.find(q=>q.id===pl.id):null;let c;
 if(orig){c=JSON.parse(JSON.stringify(orig));c.id='u'+Date.now().toString(36)}
 else{c={id:'u'+Date.now().toString(36),n:pl.n,k:pl.k,r:JSON.parse(JSON.stringify(pl.r||{})),bk:{},bp:{},hot:pl.hot&&RK.includes(pl.hot)?pl.hot:null,on:1,tr:null,mo:null};if(pl.hold&&!pl.sc)pl.hold.forEach(k=>{c.bk[k]=1;delete c.r[k]})}
 if(!c.bk)c.bk={};if(!c.bp)c.bp={};pbForm(c);PD.c=c;PD.hist=[];PD.sel=null;PD.anim=-1;PD.dirty=0;PD.src=pl;PD.srcJ=JSON.stringify(c);PD.pick=null}
function pbHuddleKick(k){pbHuddleEnd(false);if(!G)return;G.nofourth=false;if(k==='punt')doPunt();else doFG()}
function pdPickOpen(){const m=pbMine();PD.pick={tab:PD.pick?PD.pick.tab:(m.length?0:1),pg:0};PD.sel=null;PD.anim=-1}
function drawPDPick(){const HU=PD.huddle,Pk=PD.pick,mine=pbMine().map(pbPlay),tab=mine.length?Pk.tab:1,GG=PBH&&PBH.G,kOK=GG&&!GG.prac&&!GG.twoPt&&!GG.xpk,fdk=GG?Math.round((GOAL-GG.los)/YD)+17:99;
 menuBg(22);rect(0,0,W,28,'#0d0b07');rect(0,27,W,1,'#f2c230');
 btn(4,6,36,14,'BACK',()=>{if(PD.src||PD.touched){PD.pick=null}else pbHuddleEnd(false)},{c:'#4a5a4c',tc:'#cfe8cf'});
 const dn=['','1ST','2ND','3RD','4TH'][HU.dn]||'';txt('TIMEOUT - '+dn+' & '+(HU.gl?'GOAL':HU.tg),48,4,'#ff9a5a',1,'l');txt(kOK?'GO FOR IT WITH A PLAY, OR KICK IT':'PICK A PLAY: RUN IT AS IS OR TWEAK IT',48,15,'#fff',1,'l',true);
 /* owner Nov 29: a timeout also gives you the kicking choices: PUNT or KICK FG (GO FOR IT = pick a play below) */
 if(kOK){btn(156,32,56,15,'PUNT',()=>pbHuddleKick('punt'),{c:'#9fd8ff'});
  if(fdk<=58)btn(216,32,82,15,'KICK FG '+fdk+' YD',()=>pbHuddleKick('fg'),{c:fdk<=45?'#7dff7d':fdk<=52?'#ffd23f':'#ff9a5a'});else btn(216,32,82,15,'FG OUT OF RANGE',()=>{},{c:'#3a3a3a',tc:'#999'})}
 txt('THEY SHOW',W-118,4,'#9fb7a0',1,'l',true);txt(COVN[HU.cov]||HU.cov,W-118,14,'#ff6b6b',1,'l');
 [['MY PLAYS',0],['STOCK',1]].forEach(([l,i])=>{const on=tab===i;btn(8+i*72,32,68,15,l+(i===0?' '+mine.length:''),()=>{Pk.tab=i;Pk.pg=0},{c:on?'#ffd23f':'#2a3346',tc:on?'#14110a':'#8a93a6'})});
 btn(W-138,32,130,15,'BLANK BOARD: DRAW IT',()=>{pdPush();PD.c.r={};PD.c.bk={};PD.c.bp={};PD.c.hot=null;PD.c.tr=null;PD.c.mo=null;PD.c.k='pass';PD.c.n='TIMEOUT '+pick(PBN2);PD.src=null;PD.pick=null;PD.touched=1;pdMsg('DRAW A PLAY TO BEAT THIS LOOK')},{c:'#5ff2ff'});
 const list=tab===0?mine:PLAYS,per=10,np=Math.max(1,Math.ceil(list.length/per));Pk.pg=clamp(Pk.pg,0,np-1);
 if(tab===0&&!mine.length)txt('NO PLAYS IN YOUR PLAYBOOK YET',W/2,120,'#8fb39a',1,'c',true);
 list.slice(Pk.pg*per,Pk.pg*per+per).forEach((pl,i)=>{const x=10+(i%5)*92,y=52+Math.floor(i/5)*88,w=88,h=84;
  btns.push({x,y,w,h:54,fn:()=>{pdLoadPlay(pl);pdMsg(pl.n+': TWEAK IT, THEN RUN IT')}});
  const c={k:pl.k,r:{},bk:{},hot:pl.hot,mo:pl.mo,tr:pl.tr};RK.forEach(k=>{if(pl.hold&&pl.hold.includes(k)&&pl.cust)c.bk[k]=1;else if(pl.r[k])c.r[k]=pl.r[k]});
  /* a soft glow on the plays that beat what they are showing */
  const good=covBeats(pl,HU.cov,HU.blitz);if(good){const a=.35+.25*Math.sin(tNow*4);rect(x-2,y-2,w+4,h+4,'rgba(125,255,125,'+a.toFixed(2)+')')}
  pbBoard({x,y,w,h:54,los:52,s:w/300,sy:54/FH},c,{});
  rect(x-1,y+54,w+2,h-53,'#000');rect(x,y+54,w,h-54,pl.k==='run'?'#2a2410':'#10202a');
  txt(pl.n.length>14?pl.n.slice(0,14):pl.n,x+w/2,y+57,pl.k==='run'?'#ffd23f':'#fff',1,'c',true);
  btn(x+3,y+67,40,14,'RUN',()=>{pdLoadPlay(pl);pbHuddleEnd(true)},{c:'#7dff7d'});
  btn(x+45,y+67,40,14,'TWEAK',()=>{pdLoadPlay(pl);pdMsg(pl.n+': TWEAK IT, THEN RUN IT')},{c:'#9fd8ff'})});
 if(np>1){btn(W/2-60,229,26,15,'<',()=>{Pk.pg--},{c:'#3d4b3f',tc:'#fff'});txt((Pk.pg+1)+'/'+np,W/2,233,'#cfe8cf',1,'c',true);btn(W/2+34,229,26,15,'>',()=>{Pk.pg++},{c:'#3d4b3f',tc:'#fff'})}
 if(!SET||SET.cov!==false){const a=.5+.3*Math.sin(tNow*3);txt('GREEN = GOOD VS '+(COVN[HU.cov]||'THIS LOOK'),8,233,'rgba(125,255,125,'+a.toFixed(2)+')',1,'l',true)}}
/* rough read of which plays beat a coverage: deep shots vs single high / blitz, flats and seams vs Cover 3, short vs deep shells, runs vs light boxes */
function covBeats(pl,cov,blitz){if(SET.cov===false)return false;const R=Object.values(pl.r||{}).filter(r=>r&&r.length);
 const far=r=>r.reduce((a,p)=>a+p[0],0),deep=R.filter(r=>far(r)>=170).length,short=R.filter(r=>far(r)<=80).length;
 if(pl.k==='run')return cov==='c2'||cov==='c4';
 if(blitz||cov==='blitz1'||cov==='blitz3')return short>=2;
 if(cov==='c2'||cov==='c2m')return deep>=2||short>=3;
 if(cov==='c3'||cov==='c3m')return short>=2&&deep>=1;
 if(cov==='c4')return short>=3;
 if(cov==='man')return R.some(r=>r.length>=2&&Math.abs(r[r.length-1][1])>=30);
 return false}
/* their defense on the chalkboard */
function pbDefDraw(B,H){const X=(x,y)=>[Math.round(B.x+(B.los+x)*B.s),Math.round(B.y+y*B.sy)];
 H.def.forEach(d=>{const [px,py]=X(d.x,d.y),col=d.b?'#ff9a3a':'#ff6b6b';
  if(d.z&&!d.b){const [zx,zy]=X(d.z.x,d.z.y);g.setLineDash([2,3]);g.strokeStyle='rgba(255,107,107,.35)';g.lineWidth=1;g.beginPath();g.moveTo(px+.5,py+.5);g.lineTo(zx+.5,zy+.5);g.stroke();g.beginPath();g.ellipse(zx+.5,zy+.5,d.r==='s'||d.z.x>70?26:18,d.r==='s'||d.z.x>70?20:14,0,0,7);g.fillStyle='rgba(255,90,90,.07)';g.fill();g.stroke();g.setLineDash([])}
  if(d.m&&PBF[d.m]){const e=pbMoE(PD.c,d.m),[mx,my]=X(PBF[d.m][0]+e[0],PBF[d.m][1]+e[1]);g.setLineDash([4,2]);g.strokeStyle='rgba(255,154,90,.55)';g.lineWidth=1;g.beginPath();g.moveTo(px+.5,py+.5);g.lineTo(mx+.5,my+.5);g.stroke();g.setLineDash([])}
  if(d.b){const [qx,qy]=X(-46,CY);arrow(px,py,px+(qx-px)*.35,py+(qy-py)*.35,'#ff9a3a',1)}
  for(let k=-3;k<=3;k++){rect(px+k,py+k,2,2,col);rect(px+k,py-k,2,2,col)}
  txt3(d.b?'BLITZ':d.spy?'SPY':d.r.toUpperCase(),px+5,py-8,col)})}
/*PBK-END*/
