function rollSpec(st0,r){const P=specPool();if(!P.length)return '';const st=st0||Object.keys(SPEC)[fcRnd(Object.keys(SPEC).length)];const pk=r?bandPick(P,r):P[fcRnd(P.length)];return pk?'sc:'+st+':'+pk.slice(3):''}/* owner Nov 29: the player comes from rarity r's overall band, like normal cards */
/* Card Binder (v297, rebuilt v910 by the owner): a SET = one team (school). Own BND_PL different players from that team (any version, any BND_PL of them)
   and claim BND2_TOK tokens, once per team. Claimed sets are kept in picks/<uid>.bnd2 = {school: time}. The old v297 sets (picks/<uid>.bnd, team card + 8
   players, +BND_TOK tokens and a permanent +BND_BOOST% on that team's bets) that were already claimed keep their reward and show as done; they cannot be claimed again. */
const BND_N=8,BND_TOK=1000,BND_BOOST=50,BND_PL=10,BND2_TOK=2000;
function bndOf(u){return ((S.picks[u]||{}).bnd)||{}}
function bnd2Of(u){return ((S.picks[u]||{}).bnd2)||{}}
function bndBoost(u,sc){return bndOf(u)[sc]?BND_BOOST:0}
function bndBonus(u){return BND_TOK*Object.keys(bndOf(u)).length+BND2_TOK*Object.keys(bnd2Of(u)).length}
var _bs={rev:-1,m:{}};
/* every player card of the team (the same players the Locker shows), best overall first */
function bndSet(sc){if(_bs.rev!==_rev)_bs={rev:_rev,m:{}};if(_bs.m[sc])return _bs.m[sc];
  const pl=players().filter(p=>!p.sample&&!/x$/.test(p.key)&&p.school===sc).map(p=>({k:p.key,o:ovrOf(p.key)||0,n:p.name||''})).sort((a,b)=>b.o-a.o||a.n.localeCompare(b.n));
  return _bs.m[sc]=pl.map(x=>'pc:'+x.k)}
function bndHave(u,sc){const ids=bndSet(sc);return {ids,have:ids.filter(i=>cardVers(u,i).length).length}}
function bndSchools(){return SD_SCHOOLS.filter(sc=>bndSet(sc).length>0)}
const bndDone=(u,sc)=>!!(bnd2Of(u)[sc]||bndOf(u)[sc]);
function bndClaim(){}   /* v910: sets are claimed with a button now (bndGo), nothing is paid automatically any more */
let _bndBusy=false;
async function bndGo(sc){if(_bndBusy||!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks)return;
  if(bndDone(ME.uid,sc))return;if(bndHave(ME.uid,sc).have<BND_PL){say(`Collect ${BND_PL} different players from ${sc} first.`);return}
  _bndBusy=true;const prev=S.picks[ME.uid],nb=Object.assign({},bnd2Of(ME.uid),{[sc]:NOW()});
  try{S.picks[ME.uid]=Object.assign({},prev,{bnd2:nb});
    try{await upsert('picks/'+ME.uid,{bnd2:nb})}catch(_){S.picks[ME.uid]=prev;say('That did not save. Try again.');return}
    say(`${sc} set complete! +${BND2_TOK.toLocaleString()} tokens.`);render(true)}finally{_bndBusy=false}}
/* Card merging (owner). Team card: two copies of one team (any rarities, spares count) become one card a tier above the better
   one, up to Mythical. Player card: a spare copy of him gives the card the top boost of its rarity (inv.max). MERGE_TOK tokens each. */
const MERGE_TOK=500;
function mergeInfo(u,id){const team=id.startsWith('tc:');if(!team&&!id.startsWith('pc:'))return null;
  const v=cardVers(u,id),sp=+(invOf(u).spare||{})[id]||0;if(!v.length)return null;const best=v[v.length-1];
  if(team){const to=RAR_ORD[RAR_ORD.indexOf(best)+1];return to&&v.length+sp>=2?{team,v,sp,best,to}:null}
  return sp>0&&!(invOf(u).max||{})[id]?{team,v,sp,best,to:best}:null}
const mergeBtn=id=>mergeInfo(ME.uid,id)?`<button type="button" class="btn sm lk-mg" data-act="cardMerge" data-id="${esc(id)}">Merge · ${MERGE_TOK}</button>`:'';
function mergeAsk(id){const m=mergeInfo(ME.uid,id);if(!m)return;const bal=bank(ME.uid),c=cardInfo(id);
  if(bal<MERGE_TOK){say(`Merging costs ${MERGE_TOK} tokens. You have ${Math.max(0,bal).toLocaleString()}.`);return}
  const pct=m.team?cardRoll(id,m.to):BOOST_N[m.to][1];
  const from=m.team?(m.sp?`your ${RAR[m.best].n} card and a spare copy`:`your ${RAR[m.v[0]].n} and ${RAR[m.best].n} cards`):'your card and a spare copy';
  confirmBox(m.team?'Merge team cards?':'Merge player cards?',`<span class="mg-res">${cardArt(id,m.to,170)}</span>This uses ${from} and costs <b>${MERGE_TOK} tokens</b> (you have ${bal.toLocaleString()}).<br>You get: <b style="color:${RAR[m.to].c}">${RAR[m.to].n} ${esc(c.name)}</b>, <b>+${pct}%</b> ${m.team?'on Pick ’em picks':'on his props (the top boost)'}. This can’t be undone.`,'Merge · '+MERGE_TOK,()=>mergeGo(id));
  const y=$('#cfm [data-c=yes]');if(y)y.className='btn'}
let _mgBusy=false;
async function mergeGo(id){
  if(_mgBusy||!ME.uid||ME.mode==='guest')return;if(ME.mode==='readonly'||ME.mode==='offline'){say('Can’t merge right now.');return}
  const m=mergeInfo(ME.uid,id);if(!m){say('That card can’t be merged now.');return}
  if(bank(ME.uid)<MERGE_TOK){say(`You need ${MERGE_TOK} tokens.`);return}
  _mgBusy=true;const v=invOf(ME.uid),patch={sp:(+v.sp||0)+MERGE_TOK};
  if(m.sp)patch.spare=Object.assign({},v.spare,{[id]:m.sp-1});
  if(m.team){const cur={};for(const r of m.v)cur[r]=1;
    cur[m.best]=0;if(!m.sp)cur[m.v[0]]=0;cur[m.to]=1;patch.cards=Object.assign({},v.cards,{[id]:cur})}
  else patch.max=Object.assign({},v.max,{[id]:1});
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
  try{const ok=await act(()=>upsert('picks/'+ME.uid,{inv:patch}),'Merged. Your new card is in your Locker.');
    if(!ok)S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:v});
    render();if(ok)openCard(id)}finally{_mgBusy=false}}
function bndHTML(){const u=ME.uid,all=bndSchools(),N=UI.bndN||12,q=(UI.bndQ||'').trim().toLowerCase();
  const rows=all.map(sc=>({sc,h:bndHave(u,sc),d:bndDone(u,sc)})).map(x=>Object.assign(x,{rdy:!x.d&&x.h.have>=BND_PL})).filter(x=>!q||x.sc.toLowerCase().includes(q)).sort((a,b)=>(b.rdy-a.rdy)||(b.d-a.d)||(Math.min(BND_PL,b.h.have)-Math.min(BND_PL,a.h.have))||a.sc.localeCompare(b.sc));
  const nd=all.filter(sc=>bndDone(u,sc)).length,open=UI.bndO&&all.includes(UI.bndO)?UI.bndO:'';
  const cl=sc=>`<button type="button" class="btn sm" data-act="bndGo" data-v="${esc(sc)}">Claim ${BND2_TOK.toLocaleString()} tokens</button>`;
  const card=x=>{const n=Math.min(BND_PL,x.h.have),p=n/BND_PL*100;return `<button type="button" class="bnd-s ${x.d?'dn':''}" data-act="bndOpen" data-v="${esc(x.sc)}" aria-pressed="${open===x.sc}">${slogo(x.sc,34)}<span class="bnd-t"><b>${esc(x.sc)}</b><small>${x.d?'Complete':x.rdy?'Ready to claim':n+' of '+BND_PL}</small><i class="bnd-pp" aria-hidden="true">${Array.from({length:BND_PL},(_,k)=>`<u class="${x.d||k<n?'on':''}"></u>`).join('')}</i></span></button>`};   /* owner Dec 9: binder pips */
  let det='';if(open){const h=bndHave(u,open),d=bndDone(u,open),own=id=>cardR(u,id),ids=h.ids.slice().sort((a,b)=>(!!own(b))-(!!own(a)));
    det=`<section class="card bnd-d"><div class="qh"><h3>${slogo(open,28)} ${esc(open)} set</h3><span class="muted">${Math.min(BND_PL,h.have)}/${BND_PL}</span></div>
      <p class="muted">${d?`Set complete. ${bnd2Of(u)[open]?`You got ${BND2_TOK.toLocaleString()} tokens.`:'Your reward was paid when you finished it.'}`:`Own ${BND_PL} different ${esc(open)} players, any version, then claim ${BND2_TOK.toLocaleString()} tokens. Once per team. You own ${h.have} of ${h.ids.length}.`}</p>
      ${!d&&h.have>=BND_PL?`<div class="gbtns">${cl(open)}</div>`:''}
      <div class="bnd-g">${ids.map(id=>{const c=cardInfo(id),r=own(id),on=!!r;return `<div class="bnd-c ${on?'on':''}" style="--rc:${on?RAR[r].c:'#566'}">${on?cardArt(id,r,70):`<span class="tcard bnd-e" style="width:55px;height:70px">?</span>`}<b>${esc(c.name)}</b><small class="muted">${esc((c.sub||'').split(' · ')[0])}</small>${on?`<small style="color:${RAR[r].c}">${RAR[r].n}</small>`:'<small class="muted">Missing</small>'}${mergeBtn(id)}</div>`}).join('')}</div></section>`}
  return `<section class="bnd-h2"><div class="bnd-sb"><b>${nd}</b><span>of ${all.length} teams complete</span></div><p>Own <b>${BND_PL} different players</b> from a team, any version, to fill its page. Each full page pays <b class="gold">${BND2_TOK.toLocaleString()} tokens</b>, once per team.</p>
    <label class="fld"><span>Find a team</span><input id="bnd-q" type="search" value="${esc(UI.bndQ||'')}" placeholder="School name" autocomplete="off"></label></section>${det}
    <section class="bnd-wrap"><div class="bnd-l">${rows.slice(0,N).map(card).join('')||'<p class="empty">No team matches.</p>'}</div>${rows.length>N?`<button class="btn ghost" data-act="bndMore">Show more (${rows.length-N})</button>`:''}</section>`}
/* ---------- Duo cards and parlays (v401, owner) ----------
   A Duo card is double sided: two teammates on one card (it flips between them). Every school has DUO_N duos, made from pairs of its
   top 3 players (by season fantasy points). Duos only drop from the Duo pack; a duo's rarity is its better player's overall band (owner Nov 29).
   Id = 'dc:<player key>~<player key>'. Owning a duo unlocks a 2-leg parlay on those two players' Over / Under lines in each of their
   games: pick a line and a side for each, the odds multiply, and both have to hit. The duo's best version adds its boost
   (CARD_PCT) to the parlay winnings. Saved in picks/<uid>.parl = {'<week>|<duo id>': {d,w,g,legs:[{k,m,line,s,odds}x2],stake,odds,cb,at}}.
   A leg whose stats never post is dropped (the parlay pays on the other leg); both dropped = tokens back. */

var _du={rev:-1,m:{},all:[]};
/* v416 (owner): duos are real combos only: QB + top WR, QB + top RB, QB + top TE (or the top two WRs), and the top two defenders.
   A school with none of those (basketball, tiny rosters) keeps the old rule: pairs of its top 3 players. */
function duoSets(){if(_du.rev===_rev)return _du;const m={},all=[],by={};
  players().forEach(p=>{if(p.sample||/x$/.test(p.key))return;(by[p.school]=by[p.school]||[]).push({k:p.key,pos:p.pos,v:agg(p,'season').v,n:p.name})});
  SD_SCHOOLS.forEach(sc=>{const pl=(by[sc]||[]).sort((a,b)=>b.v-a.v||a.n.localeCompare(b.n)),top=(pos,n)=>pl.filter(x=>x.pos===pos).slice(0,n||1);
    const qb=top('QB')[0],wr=top('WR',2),rb=top('RB')[0],te=top('TE')[0],d=top('DEF',2),pr=[];
    if(qb&&wr[0])pr.push([qb,wr[0]]);if(qb&&rb)pr.push([qb,rb]);if(qb&&te)pr.push([qb,te]);else if(wr[1])pr.push([wr[0],wr[1]]);if(d.length===2)pr.push(d);
    if(!pr.length){const t=pl.slice(0,3);for(let a=0;a<t.length;a++)for(let b=a+1;b<t.length;b++)pr.push([t[a],t[b]])}
    const ids=pr.map(x=>'dc:'+x[0].k+'~'+x[1].k);if(ids.length){m[sc]=ids;all.push(...ids)}});
  return _du={rev:_rev,m,all}}
const duoKeys=id=>id.slice(3).split('~');
function rollDuoTeam(t){const a=duoSets().m[t]||[];return a.length?a[fcRnd(a.length)]:''}
const dgCan=()=>ME.uid&&ME.mode!=='guest'&&!(invOf(ME.uid).fr||{}).duog;
function rollDuo(){const a=duoSets().all;return a.length?a[fcRnd(a.length)]:''}
function duoInfo(id){const [a,b]=duoKeys(id).map(pByKey),A=a||{name:'Player',school:''},B=b||{name:'Player',school:''};
  return {team:0,duo:1,name:lastN(A.name)+' & '+lastN(B.name),full:A.name+' & '+B.name,school:A.school||B.school,sub:A.name+' & '+B.name+' · '+(A.school||B.school),a:A,b:B}}
const lastN=n=>{const p=String(n||'').trim().split(/\s+/);return p[p.length-1]||''};
function duoArt(id,r,s=54){
  /* owner Nov 29: Duo card "Option A, stacked": QB on top, partner below, school medallion and "&" on a slanted stripe. No flip, no animation. */
  const c=duoInfo(id),[A,B]=duoKeys(id).map(pByKey),pa=A||{name:'Player',school:c.school},pb=B||{name:'Player',school:c.school},{bg,light,p1}=edCols(c),col=schCol(c.school)||[bg,'#ffffff'];
  const trim=edLum(col[1])>.15?col[1]:'#ffffff',sub='rgba(255,255,255,.62)',R=RAR[r]||RAR.e,pct=r?cardRoll(id,r):0;
  const num=ED_FOIL[r]?`background:${ED_FOIL[r]};-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 ${eu(3)} 0 rgba(0,0,0,.25))`:'color:#fff';
  const sp=lastN(pa.name).toUpperCase()+' & '+lastN(pb.name).toUpperCase(),fs=Math.min(44,Math.floor(300/(sp.length*.5)));
  const pos=q=>q&&q.pos?(q.pos==='DEF'?(q.sub||'DEF'):q.pos):'',gr=q=>q?(['','FR','SO','JR','SR'][q.gr]||''):'';
  const half=(q,top)=>{const ln=lastN(q.name).toUpperCase(),fn=String(q.name||'').split(/\s+/)[0].toUpperCase(),o=q.key?ovrOf(q.key):0;
    return `<span style="position:absolute;left:${eu(68)};right:${eu(12)};top:${eu(top)};height:${eu(96)}"><span style="display:block;font:700 ${eu(7.5)}/1 ${ED_SANS};letter-spacing:.24em;color:${sub}">${esc(pos(q))}${gr(q)?' · '+gr(q):''}</span>`
     +`<span style="display:block;font:400 ${eu(Math.min(22,Math.floor(128/Math.max(1,ln.length))))}/1 ${ED_DISP};letter-spacing:.03em;color:#fff;margin-top:${eu(5)};white-space:nowrap">${esc(ln)}</span>`
     +`<span style="display:block;font:600 ${eu(8)}/1 ${ED_SANS};letter-spacing:.14em;color:${sub};margin-top:${eu(4)};white-space:nowrap">${esc(fn)}</span>`
     +`<span style="position:absolute;right:${eu(-2)};top:${eu(-2)};font:400 ${eu(80)}/1 ${ED_DISP};letter-spacing:${eu(-3)};${num}">${o||'–'}</span></span>`};
  const inner=`<span style="position:absolute;inset:0;background:linear-gradient(165deg,${edMix(p1,'#fff',.08)} 0%,${p1} 45%,${edMix(p1,'#000',.4)} 100%)"></span>`
   +`<span style="position:absolute;inset:0;background:radial-gradient(circle,rgba(255,255,255,.06) ${eu(.7)},transparent ${eu(1)}) 0 0/${eu(4)} ${eu(4)}"></span>`
   +`<span style="position:absolute;left:0;right:0;top:${eu(148)};height:${eu(40)};background:linear-gradient(90deg,${edA(trim,0)},${edA(trim,.9)} 30%,${edA(trim,.9)} 70%,${edA(trim,0)});transform:skewY(-8deg);opacity:.9"></span>`
   +`<span style="position:absolute;left:0;right:0;top:${eu(156)};height:${eu(24)};background:${edMix(p1,'#000',.35)};transform:skewY(-8deg)"></span>`
   +`<span style="position:absolute;left:0;top:0;bottom:0;width:${eu(54)};overflow:hidden;background:rgba(0,0,0,.18)"><span style="position:absolute;left:${eu(-121)};top:${eu(146)};width:${eu(296)};transform:rotate(-90deg);font:400 ${eu(fs)}/1 ${ED_DISP};color:transparent;-webkit-text-stroke:${eu(1.4)} rgba(255,255,255,.55);white-space:nowrap">${esc(sp)}</span></span>`
   +`<span style="position:absolute;left:${eu(54)};top:0;bottom:0;width:${eu(4)};background:${ED_FR[r]||ED_FR.e}"></span>`
   +edBand(r,'Duo')+half(pa,34)
   +`<span style="position:absolute;left:${eu(118)};top:${eu(138)};width:${eu(58)};height:${eu(58)};box-sizing:border-box;border-radius:50%;background:${edMix(p1,'#000',.5)};border:${eu(3)} solid ${trim};box-shadow:0 ${eu(4)} ${eu(10)} rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center">${edImg(c.school,`width:${eu(40)};height:${eu(40)}`)}</span>`
   +`<span style="position:absolute;left:${eu(70)};top:${eu(160)};font:400 ${eu(26)}/1 ${ED_DISP};color:${trim};text-shadow:0 ${eu(2)} 0 rgba(0,0,0,.4)">&amp;</span>`
   +half(pb,200)
   +`<span style="position:absolute;left:${eu(68)};right:${eu(12)};bottom:${eu(10)};height:${eu(20)};box-sizing:border-box;border-radius:${eu(10)};background:rgba(0,0,0,.35);border:1px solid ${R.c};display:flex;align-items:center;justify-content:center;gap:${eu(6)}"><span style="font:400 ${eu(13)}/1 ${ED_DISP};color:${R.c}">+${pct}%</span><span style="font:800 ${eu(7)}/1 ${ED_SANS};letter-spacing:.16em;color:#fff">+${DUO_BOOST}% DUO BOOST</span></span>`;
  return edShell(r,s,'ped-d',inner).replace('<span class="tcard ','<span title="'+esc(c.full)+'" role="img" aria-label="'+esc(c.full)+' duo card" class="tcard ')}
/* v403 (owner): duo cards flip on their own every 5 seconds and when tapped. Each flip keeps turning the same way, lifts the card and fires a ring in its rarity colour. */
/* v455: two quarter turns instead of one 180 degree turn: turn edge-on, swap the faces while edge-on, turn out. No mirrored face is ever visible, whatever the browser does with backface-visibility. */
function turnCard(host,inn,swap){if(!inn||!inn.animate){swap();return}if(host._turning)return;host._turning=1;
  const a1=inn.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(90deg)'}],{duration:150,easing:'ease-in',fill:'forwards'});
  a1.onfinish=()=>{swap();a1.cancel();const a2=inn.animate([{transform:'rotateY(-90deg)'},{transform:'rotateY(0deg)'}],{duration:320,easing:'cubic-bezier(.25,1.25,.4,1)'});a2.onfinish=()=>{host._turning=0}}}
function duoFlip(el){const inn=el.querySelector('.duo-in');if(!inn)return;turnCard(el,inn,()=>el.classList.toggle('fl'));el._t=Date.now();el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
const duoBuzz=()=>{try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}};
setInterval(()=>{if(document.hidden)return;const n=Date.now();document.querySelectorAll('.tc-duo').forEach(el=>{if(!el._t){el._t=n;return}if(n-el._t>=5000)duoFlip(el)})},250);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('.tc-duo');if(!el)return;duoFlip(el);duoBuzz();
  /* v487 (owner): double tap a Duo card in the Locker = the card view (specs), like one tap on any other card; one tap still flips it */
  const lkd=el.closest('.lk-bc[data-id]');if(lkd){const n=Date.now(),dbl=lkd._tp&&n-lkd._tp<380;lkd._tp=dbl?0:n;if(dbl){try{openCard(lkd.dataset.id,cardR(ME.uid,lkd.dataset.id))}catch(_){}}}
  if(!el.closest('.pks,.pko-c')){e.stopPropagation();e.preventDefault()}},true);
const parlOf=u=>((S.picks[u]||{}).parl)||{};
function parlLegs(b,gm){return (b.legs||[]).map(l=>({l,r:propResult(Object.assign({w:b.w,g:b.g},l),gm)}))}
function parlResult(b,gm){const L=parlLegs(b,gm);if(L.some(x=>x.r==='lost'))return 'lost';if(L.some(x=>x.r==='open'))return 'open';
  return L.every(x=>x.r==='push')?'push':'won'}
const parlEff=(b,gm)=>parlLegs(b,gm).filter(x=>x.r==='won').reduce((o,x)=>o*(+x.l.odds||1),1)*(+b.pb||1);   /* pb = the parlay bonus multiplier saved with a prop slip (v407) */
const parlWin=(b,gm)=>{const st=+b.stake||0;return (st*parlEff(b,gm)-st)*(1+(b.bx==='b'?.25:0)+Math.min(500,+b.cb||0)/100)};
/* owner Nov 29: a duo's parlay boost = its rolled card boost (same ranges as player cards) + the flat duo booster */
const DUO_BOOST=25;
function duoPct(u,id){const r=cardR(u,id);return r?(cardRoll(id,r,u)||0)+DUO_BOOST:0}
UI.pl={};
function parlHTML(cur,L){
  if(NOBET||!ME.uid||ME.mode==='guest')return '';
  const mine=parlOf(ME.uid),can=ME.mode!=='readonly'&&ME.mode!=='offline',bal=bank(ME.uid),gm=gameMap();
  const own=Object.keys(cardsOf(ME.uid)).filter(id=>id.startsWith('dc:')&&cardVers(ME.uid,id).length);
  const by={};L.forEach(x=>{(by[x.k]=by[x.k]||[]).push(x)});
  const ok=own.filter(id=>duoKeys(id).every(k=>by[k]));
  const head=`<div class="qh"><h3>Duo parlays</h3><span class="muted">${ok.length} for this game</span></div>`;
  if(!ok.length)return '';   /* owner Dec 13: the Duo parlays box only shows for a game where one of your Duo cards plays */
  const one=id=>{const key=cur.g.w+'|'+id,b=mine[key],ks=duoKeys(id),u=UI.pl[id]=UI.pl[id]||{},r=cardR(ME.uid,id),R=RAR[r],c=duoInfo(id),locked=started(cur.g);
    const legRow=(k,i)=>{const grp=by[k],sel=(u['l'+i]&&grp.find(y=>y.id===u['l'+i].id))||grp[0],s=u['l'+i]&&u['l'+i].s,p=pByKey(k)||{};
      return `<div class="parl-leg"><div class="parl-who">${av(p.name,p.school,26)}<b>${esc(p.name||'')}</b><small class="muted">${esc(p.pos||'')}</small></div>
        ${grp.length>1?`<div class="pp-mk">${grp.map(y=>`<button class="pp-mc${y===sel?' on':''}" data-act="plLine" data-d="${esc(id)}" data-i="${i}" data-id="${esc(y.id)}" aria-pressed="${y===sel}"><span>${esc(PP_MK[y.m].l)}</span><b>${fmtN(y.line)}</b></button>`).join('')}</div>`:`<div class="pp-m">${esc(PP_MK[sel.m].l)}</div>`}
        <div class="bt-row">${[['o','Over',sel.over],['u','Under',sel.under]].map(([sd,t,od])=>`<button class="bt-t ou ou-${sd} ${s===sd?'on':''}" data-act="plSide" data-d="${esc(id)}" data-i="${i}" data-id="${esc(sel.id)}" data-s="${sd}" ${b||locked||!can?'disabled':''}><b>${t} ${fmtN(sel.line)}</b><span class="bt-o">${od.toFixed(2)}x</span></button>`).join('')}</div></div>`};
    let foot='';
    if(b){const res=parlResult(b,gm);foot=`<p class="muted">Locked in: ${b.legs.map(l=>`${esc(lastN((pByKey(l.k)||{}).name))} ${l.s==='o'?'Over':'Under'} ${fmtN(l.line)} ${esc(PP_MK[l.m].l.toLowerCase())}`).join(' + ')} for ${tk(b.stake)} at ${(+b.odds).toFixed(2)}x${b.cb?` (+${b.cb}% duo boost)`:''}.${res!=='open'?` <b class="parl-${res}">${res==='won'?'Won +'+n1(parlWin(b,gm)):res==='push'?'Push':'Lost'}</b>`:''}</p>`}
    else if(locked)foot='<p class="muted">Closed for this game.</p>';
    else{const both=u.l0&&u.l0.s&&u.l1&&u.l1.s;
      if(!both)foot='<p class="muted">Pick Over or Under for both players.</p>';
      else{const pm=propMap(),o0=pm[u.l0.id],o1=pm[u.l1.id],od=Math.round((u.l0.s==='o'?o0.over:o0.under)*(u.l1.s==='o'?o1.over:o1.under)*100)/100,stake=Math.min(u.stake||10,Math.floor(bal)),pct=duoPct(ME.uid,id);
        foot=`<div class="bt-stk"><span class="muted">Wager</span>${[5,10,25,50,100].filter(v=>v<=bal).map(v=>`<button class="chip" data-act="plStake" data-d="${esc(id)}" data-v="${v}" aria-pressed="${stake===v}">${v}</button>`).join('')}</div>
          <div class="bt-go"><span>${od.toFixed(2)}x · win <b>${tk(stake*od-stake+(stake*od-stake)*pct/100+stake)}</b> with your +${pct}% duo boost</span><button class="btn" data-act="plGo" data-d="${esc(id)}" ${stake<1?'disabled':''}>Lock in parlay</button></div>`}}
    return `<article class="gm parl-c" style="--rc:${R.c}"><div class="parl-h">${duoArt(id,r,120)}<div><b>${esc(c.full)}</b><small style="color:${R.c}">${R.n} duo · +${cardRoll(id,r)}% + ${DUO_BOOST}% duo booster on parlay winnings</small></div></div>${legRow(ks[0],0)}<div class="parl-plus" aria-hidden="true">+</div>${legRow(ks[1],1)}${foot}</article>`};
  return `<section class="card parl">${head}<p class="muted">Both players have to hit. The odds multiply, and your Duo card boosts the winnings.</p><div class="gm-grid">${ok.map(one).join('')}</div></section>`}
async function parlGo(id){
  if(NOBET)return;
  const u=UI.pl[id]||{},pm=propMap(),a=u.l0&&pm[u.l0.id],b=u.l1&&pm[u.l1.id];
  if(!a||!b||!u.l0.s||!u.l1.s){say('Pick Over or Under for both players.');return}
  if(gid(a.game)!==gid(b.game)||started(a.game)){say('That game has started.');return}
  const key=a.w+'|'+id,cur=parlOf(ME.uid);if(cur[key]){say('You already have a parlay on this duo for this game.');return}
  if(!cardR(ME.uid,id)){say('You need that Duo card.');return}
  const stake=Math.floor(Math.min(u.stake||10,bank(ME.uid)));if(stake<1||stake>bank(ME.uid)){say('Not enough tokens.');return}
  if(!await stakeOk(stake,bank(ME.uid)))return;
  const leg=(x,s)=>({k:x.k,m:x.m,line:x.line,s,odds:s==='o'?x.over:x.under}),legs=[leg(a,u.l0.s),leg(b,u.l1.s)];
  const rec={d:id,w:a.w,g:a.g,legs,stake,odds:Math.round(legs[0].odds*legs[1].odds*100)/100,cb:duoPct(ME.uid,id),at:NOW()};
  S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{parl:Object.assign({},cur,{[key]:rec})});
  if(await act(()=>upsert('picks/'+ME.uid,{parl:{[key]:rec}}),'Parlay locked in')){delete UI.pl[id]}else S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{parl:cur});
  render()}
/* v380: a card from one team: its team card 20% of the time, otherwise one of its players */
function rollTeamCard(t,r){const pl=secSchoolPl(t);return(!pl.length||fcRnd(100)<20)?'tc:'+t:bandPick(pl,r)}
/* v396 (owner): small ⓘ buttons next to game words; tap one for a one-line definition (INFO) */
const INFO={
  pickem:['Pick ’em','Pick the winner of each game. You score for every game you call right.'],
  ou:['Player Props (Over/Under)',()=>'Each player gets a stat line (like '+(FG_SPORT==='bb'?'18 points':'80 rushing yards')+'). Pick whether he finishes over or under it. '+(NOBET?'Every right pick scores '+PICK_PTS+' points, more with a card of that player.':'Combine 2 or more picks into one parlay for better odds: all of them have to hit, and you wager once on the total.')],
  cup:['School Cup','Your school’s weekly points from you and your classmates. Schools face off each week.'],
  redraw:['Respins','Swap one of your 5 players for a new random one, before that player’s game starts. You get a few per hand.'],
  walkout:['Epic+ walkout','Epic, Legendary and Mythical cards are revealed with a short walk-out: position, team, stats, then the player.'],
  sim:[()=>(FG_SPORT==='bb'?'82-0':'10-0'),()=>'A perfect season: build a team from random players and see if it can win every game ('+(FG_SPORT==='bb'?'82':'10')+' wins, 0 losses).']};
const ii=(k,t)=>`<button type="button" class="ii" data-info="${k}" aria-label="What is ${esc(typeof INFO[k][0]==='function'?INFO[k][0]():INFO[k][0])}?">${t||'ⓘ'}</button>`;
function infoSheet(k){const x=INFO[k],c=$('#cfm');if(!x||!c)return;const f=v=>typeof v==='function'?v():v;
  c.innerHTML=`<div class="gcard tok-sheet info-sheet" role="dialog" aria-modal="true" aria-labelledby="inf-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="inf-t">${esc(f(x[0]))}</h2><p>${esc(f(x[1]))}</p><div class="gbtns"><button class="btn" data-c="no">Got it</button></div></div>`;
  c.hidden=false}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-info]');if(!b)return;e.preventDefault();e.stopPropagation();infoSheet(b.dataset.info)});
const PT={t:'',k:'team',h:'tok',d:null};
function ptSheet(k,h,d){Object.assign(PT,{k:k||'team',h:h||'tok',d:d==null?null:d});const c=$('#cfm'),P=PACKS[PT.k];if(!c||!P)return;
  const ts=(P.duo?Object.keys(duoSets().m):Object.keys(wpTeams())).sort((a,b)=>a.localeCompare(b));
  c.innerHTML=`<div class="gcard tok-sheet pt-sheet" role="dialog" aria-modal="true" aria-labelledby="pt-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button>
    <h2 id="pt-t">Pick your team</h2><p class="muted">${P.duo?'You get one of this school’s Duo cards (two of its top players on one card), Epic or better.':(P.c===1?'Your card comes':'All '+P.c+' cards come')+' from this team: one of its players or its team card. Same odds as the Pro pack.'}</p>
    <input id="pt-q" class="pt-q" type="search" placeholder="Search schools" autocomplete="off" aria-label="Search schools">
    <div class="pt-list" role="listbox" aria-label="Teams">${ts.map(t=>`<button type="button" class="pt-t" data-act="ptPick" data-v="${esc(t)}" aria-pressed="${PT.t===t}">${slogo(t,26)}<span>${esc(t)}</span></button>`).join('')}</div>
    <div class="gbtns"><button class="btn" data-act="ptGo" ${PT.t?'':'disabled'}>${ptLabel()}</button></div></div>`;
  c.hidden=false}
const ptLabel=()=>{if(PT.k==='sp')return PT.t?'Open '+esc(PT.t):'Pick a team';const P=PACKS[PT.k];return (PT.t?'Open '+esc(PT.t):'Pick a team')+(PT.h==='tok'?' · '+P.tok.toLocaleString()+' tokens':'')};
function rollCard(r,K){const P=K?packPool(K):packPools(),team=P.tm.length&&fcRnd(100)<35;if(team)return P.tm[fcRnd(P.tm.length)];return bandPick(P.pl,r)}   /* K: the pack (filtered packs pull from packPool) */
/* ---------- Immortal achievement cards (v342) ----------
   A tier above Mythical, only for players who earned it: Top 25 at his position in a week, Top 50 of all players in a week,
   Player of the Week (top 3 of a week), or Top 10 of the season right now. Id = 'ac:<type>:<player key>:<week>' (week 0 for the season card).
   Found in Pro and Champion packs (ACH_CHANCE % per card slot). Stored in inv.cards[id]={x:1}; they are not one of the six normal
   versions (RAR_ORD), so the normal card lists ignore them. The best one you own for a player replaces his normal card boost on his props. */
const ACH={pos:{n:'Top 25',pct:125,pr:55,k:'TOP 25'},all:{n:'Top 50',pct:200,pr:28,k:'TOP 50'},potw:{n:'Player of the Week',pct:300,pr:12,k:'POTW'},t10:{n:'Top 10',pct:400,pr:5,k:'TOP 10'}};
const ACH_CHANCE={player:0,cards:0,champs:0,god:0};/* owner Dec 9: weekly Immortal cards removed (no drops, hidden, no boost) */   /* v351 (owner): Pro 1%, Hall of Fame 7% (its only cards); Player + Team 2.5%, Champion 4% */
let _ac=null;
function achData(){
  if(_ac&&_ac.rev===_rev)return _ac;
  const ps=players().filter(p=>!p.sample&&p.key&&!/x$/.test(p.key)),pool={pos:[],all:[],potw:[],t10:[]},rk={};let W=0;
  ps.forEach(p=>p.games.forEach((g,i)=>{if(g&&g.stat&&i+1>W)W=i+1}));
  const lab=p=>p.pos==='DEF'?(p.sub||'DEF'):p.pos,cmp=(a,b)=>b.v-a.v||a.p.name.localeCompare(b.p.name);
  for(let w=1;w<=W;w++){
    const rows=ps.map(p=>{const g=p.games[w-1];return g&&g.stat?{p,v:pts(g.stat)}:null}).filter(x=>x&&x.v>0).sort(cmp);
    rows.slice(0,50).forEach((x,i)=>{const id=`ac:all:${x.p.key}:${w}`;pool.all.push(id);rk[id]={rk:i+1,v:x.v}});
    rows.slice(0,3).forEach((x,i)=>{const id=`ac:potw:${x.p.key}:${w}`;pool.potw.push(id);rk[id]={rk:i+1,v:x.v}});
    const by={};rows.forEach(x=>{(by[lab(x.p)]=by[lab(x.p)]||[]).push(x)});
    Object.values(by).forEach(a=>a.slice(0,25).forEach((x,i)=>{const id=`ac:pos:${x.p.key}:${w}`;pool.pos.push(id);rk[id]={rk:i+1,v:x.v,ps:lab(x.p)}}))}
  ps.map(p=>({p,v:agg(p,'season')})).filter(x=>x.v.n>0).sort((a,b)=>b.v.v-a.v.v||a.p.name.localeCompare(b.p.name)).slice(0,10).forEach((x,i)=>{const id=`ac:t10:${x.p.key}:0`;pool.t10.push(id);rk[id]={rk:i+1,v:x.v.v}});
  return _ac={rev:_rev,pool,rk,W}}
function achParse(id){const m=/^ac:(pos|all|potw|t10):(.+):(\d+)$/.exec(id);return m?{t:m[1],key:m[2],w:+m[3]}:null}
function rollAch(){const D=achData(),ts=Object.keys(ACH).filter(t=>D.pool[t].length);if(!ts.length)return '';
  let x=fcRnd(ts.reduce((a,t)=>a+ACH[t].pr,0)),t=ts[ts.length-1];for(const k of ts){if(x<ACH[k].pr){t=k;break}x-=ACH[k].pr}
  const a=D.pool[t];return a[fcRnd(a.length)]}
function achBest(u,key){return 0;let m=0;for(const id of Object.keys(cardsOf(u))){if(!id.startsWith('ac:'))continue;const a=achParse(id);if(a&&a.key===key&&cardsOf(u)[id].x)m=Math.max(m,ACH[a.t].pct)}return m}
function achInfo(id){const a=achParse(id);if(!a)return {name:'Player',school:'',sub:'',t:'pos',w:0,k:'',line:''};
  const p=pByKey(a.key)||{},r=(achData().rk[id]||{}),A=ACH[a.t],pl=p.name?p.name:'Player';
  const where=a.t==='pos'?`${A.n} ${r.ps||p.pos||''}`.trim():A.n;
  return {t:a.t,w:a.w,key:a.key,ach:1,name:pl,school:p.school||'',k:A.k,pct:A.pct,rank:r.rk||0,
    line:a.w?`${where} · ${WKL(a.w)}`:`${A.n} this season`,sub:(a.w?`${where} · ${WKL(a.w)}`:`${A.n} this season`)+' · '+(p.school||'')}}
function achArt(id,s=54){const a=achInfo(id),w=Math.round(s*.78);
  return `<span class="tcard tc-x ax-${a.t}" style="width:${w}px;height:${s}px"><b class="tcx-k">${a.k}</b>${av(a.name,a.school,Math.round(s*.34))}<i>${a.w?'WK '+a.w:'SEASON'}</i><u class="tcx-s"></u></span>`}
const achOwned=u=>[];/* owner Dec 9: weekly Immortal cards removed */
function cardInfo(id){if(id.startsWith('hc:'))return hcInfo(id);if(id.startsWith('dc:'))return duoInfo(id);if(id.startsWith('sc:')){const [,st,key]=id.split(':'),p=pByKey(key);return {team:0,spc:st,name:p?p.name:'Player',school:p?p.school:'',sub:(p?(p.pos==='DEF'?(p.sub||'DEF'):p.pos)+' · '+p.school:'')+' · '+(SPEC[st]||{n:''}).n,key:p?p.key:''}}if(id.startsWith('ac:')){const a=achInfo(id);return {team:0,ach:1,at:a.t,name:a.name,school:a.school,sub:a.sub,key:a.key,pct:a.pct,line:a.line}}
  if(id.startsWith('tc:')){const t=id.slice(3);return {team:1,name:t,school:t,sub:'Team card'}}
  const p=pByKey(id.slice(3));return p?{team:0,name:p.name,school:p.school,sub:(p.pos==='DEF'?(p.sub||'DEF'):p.pos)+' · '+p.school,key:p.key}:{team:0,name:'Player',school:'',sub:''}}
/* v423 (owner): single player cards flip in the card view. Front = OVR in the corner, crest, name and school; back = what the card does to your bets. */
function pcBack(id,r,s){const c=cardInfo(id),R=RAR[r]||RAR.c,sp=c.spc?SPEC[c.spc]:null;if(!c.team&&c.key)return edBack(id,r,s);const ln=esc(lastN(c.name)),pct=cardRoll(id,r)||0;
  const big='+'+pct+'%',cls=sp?` spc sp-${c.spc}`:'',sk=sp?`--sk:${sp.c};`:'';
  const body=sp
    ?`<b class="pb-k">${esc(sp.n)} · ${esc(spcLine(c.spc,r))}</b><i class="pb-d">+${pct}% on every prop you win on ${ln}, plus: ${esc(sp.d)}</i><span class="pb-w"><small>Special works on</small>${esc(sp.w)}</span>`
    :`<b class="pb-k">On your winnings</b><i class="pb-d">Win an Over/Under prop on ${ln} and this card adds ${pct}% to your winnings.</i><span class="pb-w"><small>Works on</small>Every prop you bet on ${ln}</span>`;
  /* v439 (owner): the back of a normal player card also shows what makes up his overall (the four percentiles in ovr.js) and his last games; special cards keep their own back */
  const P=sp?null:ovrParts(c.key),q=c.key?pByKey(c.key):null,g=sp||!q?[]:(q.games||[]).map((x,i)=>x&&x.stat?[i+1,pts(x.stat)]:null).filter(Boolean).slice(-5),mx=Math.max(0,...g.map(x=>x[1]));
  if(P||mx>0){const bars=P?`<i class="pb-h2">What makes his ${P[0]} overall</i><span class="pb-bars">${[['Per game',P[1]],['Season',P[2]],[FG_SPORT==='bb'?'All-around':'Position',P[3]],['Schedule',P[4]]].map(([l,v])=>`<span class="pb-bar"><i>${l}</i><span><span style="width:${v}%"></span></span><b>${v}</b></span>`).join('')}</span>`:'';
    const log=mx>0?`<i class="pb-h2">Last ${g.length} game${g.length===1?'':'s'} · fantasy points</i><span class="pb-log">${g.map(([w,v])=>`<span><b>${Math.round(v)}</b><i style="height:${Math.max(5,Math.round(v/mx*58))}%"></i><small>WK ${w}</small></span>`).join('')}</span>`:'';
    return `<span class="tcard pc2 pc-bk pc-${r||'c'}" style="--rc:${R.c};width:${Math.round(s*.72)}px;height:${s}px;font-size:${(s/100).toFixed(2)}px"><span class="pc-f"></span><span class="pc-in"><span class="pc-pt"></span><span class="pc-ry"></span><span class="pb pb2"><i class="pb-h">What it does to your bets</i><b class="pb-n">+${pct}%</b><i class="pb-d">added to your winnings on every ${ln} prop you win</i>${bars}${log}</span><span class="pc-fx"></span></span></span>`}
  return `<span class="tcard pc2 pc-bk pc-${r||'c'}${cls}" style="${sk}--rc:${R.c};width:${Math.round(s*.72)}px;height:${s}px;font-size:${(s/100).toFixed(2)}px"><span class="pc-f"></span><span class="pc-in"><span class="pc-pt"></span><span class="pc-ry"></span><span class="pb"><i class="pb-h">What it does to your bets</i><b class="pb-n">${big}</b>${body}</span><span class="pc-fx"></span></span></span>`}
