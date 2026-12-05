window.QA={log:[],issues:[],stats:{},plays:[]};
const Q=window.QA;
Q.iss=(k,d)=>{if(Q.issues.filter(i=>i.k===k).length<4)Q.issues.push({k,d,ph:G&&G.phase,q:G&&G.q,clk:G&&G.clock,los:G&&G.los,dn:G&&G.down,sc:G&&G.score&&G.score.slice()})};
Q.cnt={};Q.inc=k=>Q.cnt[k]=(Q.cnt[k]||0)+1;
// wrap endPlay to record
const _ep=endPlay;
endPlay=function(kind,x,label){const S=G.pl;const pre={los:G.los,fd:G.fd,dn:G.down,clk:G.clock,sc:G.score.slice(),q:G.q,prac:G.twoPt,k:S&&S.pl&&S.pl.k,pk:S&&S.pl&&S.pl.id,catchX:S&&S.catchX,carQB:S&&S.carrier===(P&&P.qb)};
 const r=_ep(kind,x,label);Q.last={kind,x,pre,post:{los:G.los,fd:G.fd,dn:G.down,turn:G.turnover,downs:G.downs,sc:G.score.slice(),clk:G.clock}};Q.plays.push(Q.last);return r};
Q.chk=function(){if(paused){Q.iss('PAUSED unexpectedly','');paused=false}
 if(G.phase!==Q._ph){Q._ph=G.phase}
 // per-frame sanity
 if(!P||!P.all)return;
 for(const p of P.all){if(!isFinite(p.x)||!isFinite(p.y)){Q.iss('NaN pos',p.role+' '+p.x+','+p.y);return}
  if(p.y<-12||p.y>FH+12)Q.iss('left field Y',p.role+' y='+p.y.toFixed(1));
  if(p.x<-10||p.x>FL+10)Q.iss('left field X',p.role+' x='+p.x.toFixed(1))}
 const S=G.pl;if(S&&S.ball){const b=S.ball;for(const k of['x','y','tx','ty']){if(b[k]!==undefined&&!isFinite(b[k]))Q.iss('NaN ball',k)}}
 if(!isFinite(G.los)||!isFinite(G.fd)||!isFinite(G.clock))Q.iss('NaN state',G.los+' '+G.fd+' '+G.clock);
};
Q.clickBtn=function(i){draw();const b=btns[i<0?btns.length+i:i];if(b)b.fn();return !!b};
Q.fr=0;
{const _dp=doPunt;doPunt=function(){Q.ev.push(['punt',Math.round((G.los-EZ)/YD),G.q,Math.round(G.clock)]);return _dp.apply(this,arguments)};
 const _ts=toSelect;toSelect=function(){const r=_ts.apply(this,arguments);Q.ev.push(['sel',Math.round((G.los-EZ)/YD*10)/10,G.down,Math.round((G.fd-G.los)/YD*10)/10,G.q,Math.round(G.clock),G.score.slice(),G.phase]);return r};
 const _so=startOpp;startOpp=function(yl,why){Q.ev.push(['opp',yl,why,G.q,Math.round(G.clock),G.score.slice(),!!G.ot]);return _so.apply(this,arguments)};
 const _sr=startReturn;startReturn=function(r){Q.ev.push(['ret',r.k,r.yl,G.q]);return _sr.apply(this,arguments)};
 const _fg=doFG;doFG=function(xp){Q.ev.push([xp?'xp':'fg',Math.round((G.los-EZ)/YD),G.q,Math.round(G.clock),G.score.slice()]);return _fg.apply(this,arguments)};
 const _ro=retEnd;retEnd=function(S,kind,x){const r=_ro.apply(this,arguments);Q.ev.push(['retEnd',S.ret&&S.ret.k,kind,Math.round((x-EZ)/YD),G.los&&Math.round((G.los-EZ)/YD)]);return r};
 const _fi=toFinal;toFinal=function(){Q.ev.push(['final',G.score.slice(),G.q,!!G.ot]);return _fi.apply(this,arguments)};
}
Q.ovl=function(){draw();const bs=btns.filter(b=>b.w<W-10&&b.w>0);for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],c=bs[j];if(a.x<c.x+c.w&&c.x<a.x+a.w&&a.y<c.y+c.h&&c.y<a.y+a.h){const ox=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x),oy=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);if(ox>2&&oy>2){const k=G.phase+'|'+[a.x,a.y,a.w,a.h]+'|'+[c.x,c.y,c.w,c.h];Q.ovls=Q.ovls||{};Q.ovls[k]=(Q.ovls[k]||0)+1}}}};

Q.act={pass:0,run:0,scr:0,hold:0};
Q.cfg={runP:.35,scrP:.1,holdP:.07,go:.4,moves:0};Q.ev=[];
Q.tick=function(){ // advance one frame with policy; returns phase
 const ph=G.phase;Q.fr++;
 if(ph==='select'){choosePlay(PLAYS[Math.floor(Math.random()*PLAYS.length)]);return}
 if(ph==='presnap'){
  if(G.curPlay.k==='run'){snap();Q.act.run++;return}
  const r=Math.random();
  if(r<Q.cfg.runP&&P.rb&&G.curPlay.fm!=='EMPTY'&&!G.twoPt){const R=P.rb;draw();gesture({x:R.x-camX,y:R.y+FT},0,0,2,.05);if(G.phase==='play'){Q.cur={mode:'run'};Q.act.run++;return}}
  snap();Q.act.pass++;Q.cur={mode:r<Q.cfg.runP+Q.cfg.scrP?'scr':r<Q.cfg.runP+Q.cfg.scrP+Q.cfg.holdP?'hold':'throw',at:.5+Math.random()*1.8};return}
 if(ph==='play'){
  const S=G.pl;
  if(S.pl.k==='ret')return;
  if(!S.thrown&&!S.carrier&&S.pl.k==='pass'&&!S.done&&Q.cur){
   if(Q.cur.mode==='scr'&&S.t>S.snapT+Q.cur.at){scramble();Q.cur.mode='x'}
   else if(Q.cur.mode==='throw'&&S.t>S.snapT+Q.cur.at){const rs=P.rc.filter(r=>r.x>G.los-30&&!(r.key==='rb'&&r.blk));const r=rs[Math.floor(Math.random()*rs.length)]||P.rc[0];
     const a=rpt(r);throwAt(a.x,a.y,Math.random()<.2,Math.random()<.2);Q.cur.mode='x'}}
  if(S.jb&&!S.jb.res&&Math.random()<.1)jbTap();
  // carrier random moves
  if(Q.cfg.moves&&S.carrier&&!S.done&&Math.random()<.03){const C=S.carrier;const r=Math.random();try{if(r<.4)flick(C,(Math.random()-.5)*2,(Math.random()-.5)*2);else if(r<.6)special(C);else if(r<.8)truckAny(C)}catch(e){Q.iss('carrier move err',String(e))}}
  return}
 if(ph==='result'){if(RP.on&&Q.rpMode==='watch'){return}G.rt=Math.max(G.rt,1);return 'adv'}
 if(ph==='fourth'){const r=Math.random();draw();const bs=btns.filter(b=>b.y===84&&b.h===36);const k=r<Q.cfg.go?0:r<Q.cfg.go+.3?1:2;(bs[k]||bs[1]||bs[0]).fn();return}
 if(ph==='xp'){draw();const f=Math.random()<.75?xpKick:xpTwo;btns.find(b=>b.fn===f).fn();return}
 if(ph==='opp'){G.camOpp+=1;draw();const b=btns.find(b=>/oppApply/.test(b.fn));if(b)b.fn();return}
 if(ph==='kmenu'){draw();const i=Math.floor(Math.random()*Math.max(1,btns.length));const kt=G.kt;const opts=kt&&kt.punt?['pdeep','pooch']:['deep','squib','onside'];koPick(opts[Math.floor(Math.random()*opts.length)]);return}
 if(ph==='kmeter'){const M=G.ko;if(M&&!M.done){M.t0=performance.now()-1000;koTap()}return}
 if(ph==='meter'){const M=G.meter;if(M&&!M.done){M.t0=performance.now()-1000;if(Math.random()<.05)fgTap()}return}
 if(ph==='banner'){draw();const b=btns.find(b=>/advance/.test(b.fn));if(!b)Q.iss('no banner btn','');else b.fn();return}
 if(ph==='kick'||ph==='wait')return;
};
function rpt(r){return{x:r.x+(r.rt&&r.rt.length?0:0)+30,y:r.y}}
Q.stepFrame=function(dt){if(G.phase==='result'){update(dt);}else update(dt);Q.chk()};
// run N frames max for a single "game"; returns {done,frames,phaseTrace}
Q.runGame=function(maxFrames,opts){opts=opts||{};let stuckPh=null,stuckN=0,lastKey='',n=0;const trace={};
 while(n++<maxFrames&&G&&G.phase!=='final'){Q.lastPh=G.phase+'|'+G.q+'|'+G.clock.toFixed(1);
  let a;try{a=Q.tick()}catch(e){Q.iss('DRIVER ERR '+G.phase,String(e).slice(0,120)+' btns='+JSON.stringify(btns.map(b=>[b.x,b.y,b.w,b.h,String(b.fn).slice(0,30)])).slice(0,600));if(G.phase==='xp'||G.phase==='fourth')return {derr:G.phase}}
  if(a&&a.derr)return a;if(a==='adv'){if(G.next)advance();else{if(G.rt>3){Q.iss('result no next',G.pl&&G.pl.res);G.phase='select'}}}
  if(!G){Q.gnull=Q.lastPh;break}update(1/60);Q.chk();if(n%6===0)draw();if(n%45===0)Q.ovl();if(!G){Q.gnull=Q.lastPh;break}
  const key=G.phase+'|'+G.los+'|'+G.down+'|'+G.clock.toFixed(1)+'|'+G.score+'|'+(G.pl&&G.pl.t?G.pl.t.toFixed(1):'')+(G.opp2?G.camOpp>0:'');
  if(G.phase===stuckPh)stuckN++;else{stuckPh=G.phase;stuckN=0}
  const lim={play:60*40,result:60*5,presnap:60*5,opp:60*5,kick:60*30,meter:60*30,kmeter:60*20,kmenu:60*5,banner:60*5,select:60*3,fourth:60*5,xp:60*5,wait:60*5,fieldgoal:60*30}[G.phase]||60*20;
  if(stuckN>lim){Q.iss('STUCK phase '+G.phase,'frames '+stuckN+' next='+(typeof G.next));return {stuck:G.phase,frames:n}}
 }
 if(!G)return {gnull:Q.gnull||Q.lastPh,frames:n};return {done:G.phase==='final',frames:n,score:G.score.slice(),q:G.q,ot:G.ot}};
