function meP(){
  const pr=myProfile();if(!pr)return null;
  /* a profile that matches a box-score player by name and school is that player; two-way players have one entry per side, so prefer the chosen position */
  const c=meSides();
  const mp=c.find(p=>p.key===UI.meSide)||c.find(p=>p.pos===pr.pos)||c[0];
  return mp||players().find(p=>p.uid===ME.uid)||null;
}
function viewMeAll(){return viewMe()}
function viewAccount(){return viewHub()}
/* owner: Starter rewards live on the Me tab only until all are completed (redesign 5B: a compact card under Locker and Shop, unfinished items only) */
function viewMe(){return viewMe0()}
function viewMe0(){
  const pr=myProfile();
  const head=`<div class="head"><h2>Me</h2><p>Your stats and where you rank.</p></div>`;
  /* redesign 5B (Dec 2026): profile, rank card, Locker and Shop rows, starter rewards, settings. Everything below is real data. */
  const live=!!ME.uid&&ME.mode!=='guest';
  const CHV='<svg class="me5-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const row=(href,act,ic,t,sub,bd)=>`<li><${href?`a href="${href}"`:`button type="button" data-act="${act}"`} class="me5-row">${ic}<span class="me5-tx"><b>${t}${bd?`<span class="me5-bd">${bd}</span>`:''}</b>${sub?`<small>${sub}</small>`:''}</span>${CHV}</${href?'a':'button'}></li>`;
  const lkN=(()=>{if(!live)return null;try{return {c:Object.keys(cardsOf(ME.uid)).reduce((n,id)=>n+cardVers(ME.uid,id).length,0)+achOwned(ME.uid).length,o:cosOwnCount(ME.uid)}}catch(_){return null}})();
  const fp=freePacks(ME.uid),wp=live&&spCan(),pkW=live?lkPacksWaiting(ME.uid):0,lkB=live?(b=>b.pk.length+b.pp.length)(lkUnseen(ME.uid)):0,pkN=(wp?1:0)+pkW;
  const lkSub=wp?(pkW?`Your Welcome pack and ${pkW} more ${pkW===1?'pack':'packs'} to open`:'Your Welcome pack is waiting'):pkW?`${pkW} ${pkW===1?'pack':'packs'} to open`:lkB?`${lkB} ${lkB===1?'bet has':'bets have'} a result`
      :lkN&&(lkN.c||lkN.o)?`${lkN.c.toLocaleString()} ${lkN.c===1?'card':'cards'}, ${lkN.o} ${lkN.o===1?'cosmetic':'cosmetics'}`:'Your cards and gear';
  const lks=`<ul class="me5-gl me5-ls">${row('#locker','','<span class="me5-fan" aria-hidden="true"><i></i><i></i><i></i></span>','Locker',lkSub,
      pkN?`${pkN} ${pkN===1?'pack':'packs'}`:lkB?`${lkB} new`:'')}
    ${row('#shop','','<span class="me5-gi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8"/></svg></span>','Shop',
      fp?`${fp===1?'A free pack is':fp+' free packs are'} waiting`:'Packs and gear for tokens',fp?`${fp} free`:'')}
    ${(()=>{try{return live&&wrOn()?row('','wrOpen','<span class="me5-gi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg></span>','Season Wrapped','Your 2026 card, gifts and share rewards',wrRec(ME.uid).s?'':'+1,000'):''}catch(_){return ''}})()}
    </ul>`;
  const rwc=(()=>{if(!live)return '';const Lr=rwList(),have=rwOf(ME.uid),left=Lr.filter(([k])=>!have[k]),done=Lr.length-left.length;if(!left.length)return '';
    const open=!!UI.meRw,show=open?left:left.slice(0,2);
    return `<section class="me5-rw" aria-label="Starter rewards"><div class="me5-rwh"><h2>Starter rewards</h2><span>${done} of ${Lr.length} done</span></div>
      <div class="me5-bar" role="progressbar" aria-label="Starter rewards done" aria-valuemin="0" aria-valuemax="${Lr.length}" aria-valuenow="${done}"><i style="width:${(done/Lr.length*100).toFixed(1)}%"></i></div>
      <ul>${show.map(([k,l])=>`<li><span class="me5-cb" aria-hidden="true"></span><span>${esc(l)}</span><em>+${RW_PAY}</em></li>`).join('')}</ul>
      ${left.length>2?`<button type="button" class="me5-more" data-act="meRw" aria-expanded="${open}">${open?'Show less':`Show ${left.length-2} more`}</button>`:''}</section>`})();
  const sets=`<div class="me5-sh"><h2>Settings</h2></div><ul class="me5-gl me5-set">${row('#account','','','Account information','')}${row('','ntSettings','','Notification settings','')}${row('','tutOpen','','How Varsity works','')}${row('#privacy','','','Privacy &amp; terms','')}</ul>`;
  const inv=refBanner(),tail=lks+rwc;   /* owner, Dec 8: the invite card sits right under the profile card */
  const bnK=pr&&eqOf(ME.uid,'banner'),bnH=bnK?`<div class="me-bn bn ${bnK}" style="${cosStyle(bnK)}" aria-hidden="true"></div>`:'';
  const ROLE={player:'Athlete',coach:'Coach or scorekeeper',fan:'Fan'};
  const pc=(inner,extra,edit)=>`<section class="me5-pc${bnK?' has-bn':''}">${bnH}<div class="me5-r1">${av(pr.name,pr.school,58,ME.uid)}<div class="me5-id"><b class="me5-nm">${nmC(ME.uid,esc(pr.name))}</b>${titleOf(ME.uid)?`<span class="ti r-${ITEM[eqOf(ME.uid,'title')].r}">${esc(titleOf(ME.uid))}</span>`:''}${inner}</div>${edit||`<button type="button" class="me5-edit" data-act="consent">Edit</button>`}</div>${extra||''}</section>`+inv;
  const addTxt='Play high school football? Add your school and position to see your own stats and where you rank.';
  const wrap=x=>head+phCard()+`<div class="me5">${x}${sets}</div>`;
  if(!pr)return wrap(`<section class="me5-pc me5-new"><div class="me5-r1"><span class="me5-ph" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/></svg></span><div class="me5-id"><b class="me5-nm">${ME.mode==='guest'?'Not logged in':'No profile yet'}</b><small>${addTxt}</small></div></div><button type="button" class="me5-cta" data-act="consent">${ME.mode==='guest'?'Log in to get started':'Get started'}</button></section>`+inv+tail);
  const subOf=p=>`<small>${p.school?slogo(p.school)+esc(p.school):'No school yet'}${p.role&&p.role!=='player'?' · '+ROLE[p.role]:''}</small>`;
  if(pr.role==='player'&&pr.sport&&pr.sport!==FG_SPORT){const o=document.querySelector('a.sport-opt:not(.on)');return wrap(pc(subOf(pr),`<p class="me5-note">Your player profile is for ${pr.sport==='bb'?'basketball':'football'}. Your own stats are on Varsity ${pr.sport==='bb'?'Basketball':'Football'}.</p>${o?`<a class="me5-cta" href="${esc(o.getAttribute('href'))}" data-sw="1">Go to ${pr.sport==='bb'?'basketball':'football'}</a>`:''}`)+tail)}
  if(pr.role==='player'&&pr.school&&!FIELDS[pr.pos])return wrap(pc(subOf(pr),`<p class="me5-note">Box scores don’t track stats for ${esc((POS_ALL.find(x=>x[0]===pr.posLabel)||[0,'your position'])[1].toLowerCase())} players, so there’s no fantasy stat line for you. You can still build lineups and play in leagues.</p>`)+tail);
  if(pr.role!=='player'||!pr.school)return wrap(pc(subOf(pr),`<p class="me5-note">${addTxt}</p><button type="button" class="me5-cta" data-act="consent">Add my school</button>`)+tail);
  const me=meP()||{key:ME.uid,uid:ME.uid,name:pr.name,school:pr.school,pos:pr.pos,games:Array(WEEKS).fill(null)};
  avLoad();
  const info=myRanks(me);
  /* v376: defenders are ranked together, so say "defenders" instead of DEF */
  const PW=posNm(me);
  const cell=c=>`<div class="rc"><b>#${fmtK(c.rank)}</b><small>of ${fmtK(c.of)}, top ${Math.ceil(c.rank/c.of*100)}%</small></div>`;
  let ranks='',near='',schoolBoard='',avgCard='',weekCard='';
  const noGames=!info&&!(me.games||[]).some(g=>g);   /* new user: nothing scored yet, so no period / Rank-by controls */
  if(info){
    const mc=(label,c)=>`<div class="metric"><small>${label}</small><b>${c.rank?'#'+fmtK(c.rank):'–'}</b><small>${c.rank?`of ${fmtK(c.of)} ${c.of===1?'player':'players'}`:rkNone()}</small></div>`;
    const rkSk=ME.uid&&eqOf(ME.uid,'share'),rkD=rkSk&&SHARE[rkSk.slice(3)]?SHARE[rkSk.slice(3)][2]:null;
    /* v942 (owner): real share-image preview (the exact PNG Save / Share makes), then only the ranks the card does not show */
    const pvKey=JSON.stringify([ME.uid,rkSk||'',UI.scope,UI.rank,info.section.pos.rank,info.section.pos.of,info.school.pos.rank,info.school.pos.of,f1(info.a.v),info.a.n,me.name,me.school,me.pos,ovrOf(me.key)]);
    const pvHit=RKP.k===pvKey&&RKP.u;if(!pvHit)setTimeout(()=>rkPvFill(pvKey,info,me),0);
    ranks=`<button class="rk-pv" type="button" data-act="share" aria-label="Save or share your rank card">${pvHit?`<img src="${RKP.u}" alt="Your rank card, as it looks when you share it">`:'<span class="rk-pv-ld">Drawing your card…</span>'}</button>
<button class="me5-save me5-save2" type="button" data-act="share"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>Share your rank card</button>${live&&!dtDone(ME.uid).ig?`<p class="me5-ig">Share it to Instagram today for +${dtPay('ig')} tokens.</p>`:''}
      <h3 class="me5-h3">More ranks</h3><div class="metric-grid">${mc('Overall at '+esc(me.school),info.school.all)}${mc('Overall in the section',info.section.all)}${info.nat?mc('Among '+PW+'s nationally',info.nat.pos)+mc('Overall nationally',info.nat.all):'<div class="metric"><small>Nationally</small><b>…</b><small>loading every section</small></div>'}</div>`;
    /* owner Dec 8: compact rank rows: one stat line (first 3 stats, truncates), small avatar, no repeated position chip */
    const ln3=(pos,s,n)=>String(line(pos,s)||'').split(' · ').slice(0,n||3).join(' · ');
    const schPos=info.pool.filter(x=>x.p.school===me.school&&posK(x.p)===posK(me)),secPos=info.pool.filter(x=>posK(x.p)===posK(me));
    const sl=[...schPos].sort((p,q)=>info.mv(q)-info.mv(p)),si=sl.findIndex(x=>x.p.key===me.key);
    const unit=UI.rank==='ovr'?'overall':UI.rank==='prev'?'points in their last game':'points';
    /* owner Dec 8 (round 3): the lower sections are a depth chart, a season scoreboard, a broadcast stat graphic and a rank ladder, not plain lists.
       --pc is the position color (css/18 .mepc-*); gold only on your best game and on a lead. */
    const PK=posK(me),SL=PK==='DEF'?'D':PK,mvT=x=>UI.rank==='ovr'?String(Math.round(info.mv(x))):bigV(x.a);
    const pcC=`mepc-${esc(PK)}`;
    const topV=sl.length?Math.max(info.mv(sl[0]),0.1):1;
    const dGap=si<0?`<p class="mdc-lead"><span>${rkNone()}.</span></p>`:sl.length<2?`<p class="mdc-lead"><span>You are the only ${PW} at ${esc(me.school)} with games.</span></p>`
      :si===0?`<p class="mdc-lead win"><b>+${f1(info.val-info.mv(sl[1]))}</b><span>${unit} ahead of your ${SL}2, ${esc(sl[1].p.name)}</span></p>`
      :`<p class="mdc-lead"><b>${f1(info.mv(sl[si-1])-info.val)}</b><span>${unit} to pass ${esc(sl[si-1].p.name)} for ${SL}${si}</span></p>`;
    const drow=(x,i)=>`<li class="mdc-r${x.p.key===me.key?' me':''}"><span class="mdc-s">${SL}${i+1}</span>${av(x.p.name,x.p.school,28)}<span class="mdc-w"><span class="mrk-nm">${T10W(x.p,`<b>${esc(x.p.name)}</b>`)}${x.p.key===me.key?'<em class="mrk-you">You</em>':''}${vtag(x.p,x.a)}</span><small>${ln3(x.p.pos,x.a.s)}</small><i class="mdc-bar" style="width:${Math.max(2,Math.round(Math.max(info.mv(x),0)/topV*100))}%"></i></span><b class="mdc-p">${mvT(x)}</b></li>`;
    schoolBoard=`<section class="card me-sec ${pcC}"><h3>${esc(me.school)} ${PW} depth chart</h3>${dGap}<ol class="mdc">${sl.map(drow).join('')}</ol></section>`;
    const SHORT={rec:'Rec',recYd:'Rec yds',recTD:'Rec TD',rushYd:'Rush yds',rushTD:'Rush TD',passYd:'Pass yds',passTD:'Pass TD',int:'INT',fumLost:'Fum',retTD:'Ret TD',tkl:'Tkl',sack:'Sack',dInt:'INT',ff:'FF',fr:'FR',dTD:'D TD',tfl:'TFL',pbu:'PBU'};
    const cols=FIELDS[me.pos].filter((k,i)=>i<3||me.games.some(g=>g&&g.stat&&g.stat[k]));
    const gl=me.games.map((g,i)=>({w:i+1,g})).filter(x=>UI.scope==='season'||x.w===UI.scope);
    const bestV=Math.max(...gl.filter(x=>x.g).map(x=>pts(x.g.stat)),-1),bestW=(gl.find(x=>x.g&&pts(x.g.stat)===bestV)||{}).w;
    const tot=cols.map(k=>me.games.reduce((s,g,i)=>s+((UI.scope==='season'||i+1===UI.scope)&&g&&g.stat?g.stat[k]||0:0),0));
    const boxT=`<div class="scroll"><table class="bxs"><thead><tr><th>${GAME_L}</th>${cols.map(k=>`<th>${SHORT[k]||LABEL[k]}</th>`).join('')}<th class="bp">Pts</th></tr></thead><tbody>
      ${gl.map(({w,g})=>{const bst=w===bestW&&gl.filter(x=>x.g).length>1;return g?`<tr${bst?' class="best"':''}><td class="rl"><b>${w}</b>${wkTag(me.school,w)}</td>${cols.map(k=>`<td>${g.stat[k]||0}</td>`).join('')}<td class="bp"><b>${f1(pts(g.stat))}</b></td></tr>`:`<tr class="dim"><td class="rl"><b>${w}</b></td><td colspan="${cols.length+1}">No game</td></tr>`}).join('')}
      </tbody><tfoot><tr class="bx-tot"><td class="rl">Total</td>${tot.map(v=>`<td>${v}</td>`).join('')}<td class="bp"><b>${f1(info.a.v)}</b></td></tr>
      <tr class="bx-avg"><td class="rl">Per game</td>${tot.map(v=>`<td>${f1(v/info.a.n)}</td>`).join('')}<td class="bp">${f1(info.a.v/info.a.n)}</td></tr></tfoot></table></div>`;
    /* the game a stat line came from: score and opponent (football by week, basketball by the box score's date) */
    const meGm=(g,w)=>{try{const nn=[me.school,SCH_CAN[me.school]],G=(GAMES&&GAMES.games)||[],l=g&&g.gl&&g.gl[0],on=y=>nn.includes(y.h)||nn.includes(y.a);
      const x=l?G.find(y=>y.d===l.d&&on(y)):GAME_L==='Wk'?G.find(y=>y.w===w&&on(y)):null;if(!x)return l&&l.o?{o:l.o,r:''}:null;
      const home=nn.includes(x.h);let r='',f=null,a=null;if(x.hs!=null&&x.as!=null){f=home?x.hs:x.as;a=home?x.as:x.hs;const fr=x.fw?((x.fw==='h')===home?1:-1):0;r=fr?(fr>0?'W':'L'):f>a?'W':f<a?'L':'T'}
      return {r,o:home?x.a:x.h,home,f,a}}catch(_){return null}};
    const lastW=Math.max(0,...gl.filter(x=>x.g).map(x=>x.w)),glC=gl.filter(x=>x.w<=lastW),played=gl.filter(x=>x.g),pMax=Math.max(...played.map(x=>pts(x.g.stat)),1),H=112,hpx=v=>Math.max(3,Math.round(Math.max(v,0)/pMax*H));
    const pAvg=info.a.n?info.a.v/info.a.n:0;
    const wkD=(w,g,m)=>`<span class="wkc-d"><span class="wkc-dh"><b>${GAME_H} ${w}</b>${m&&m.r?`<em class="wl ${m.r}">${m.r}${m.f!=null?' '+m.f+'–'+m.a:''}</em>`:''}${m?`<span>${m.home===false?'@':'vs'} ${esc(m.o)}</span>`:''}</span><small>${esc(line(me.pos,g.stat)||'No stats')}</small><b class="wkc-dp">${f1(pts(g.stat))}<small>pts</small></b></span>`;
    const wcol=({w,g})=>{if(!g)return `<span class="wkc-c off" aria-hidden="true"><span class="wkc-v"></span><span class="wkc-b"></span><b class="wkc-w">${w}</b><i class="wkc-r">–</i></span>`;
      const p=pts(g.stat),m=meGm(g,w),bst=w===bestW&&played.length>1;
      return `<label class="wkc-c${bst?' best':''}"><input type="radio" name="mewk" ${w===bestW?'checked':''} aria-label="${GAME_H} ${w}, ${f1(p)} points"><span class="wkc-v">${f1(p)}</span><span class="wkc-b" style="height:${hpx(p)}px"></span><b class="wkc-w">${w}</b><i class="wkc-r ${m&&m.r||''}">${m&&m.r||'·'}</i>${wkD(w,g,m)}</label>`};
    const wkTitle=GAME_L==='Wk'?'Your season, week by week':'Your season, game by game';
    weekCard=played.length>1?`<section class="card me-sec ${pcC}"><h3>${wkTitle}</h3><p class="muted">Tap a ${GAME_H.toLowerCase()} for its stat line. Gold is your best game.</p>
      <div class="wkc" role="radiogroup" aria-label="${wkTitle}" style="--avg:${hpx(pAvg)}px"><span class="wkc-avg"><small>Avg ${f1(pAvg)}</small></span>${glC.map(wcol).join('')}</div>
      <details class="wkc-box"><summary>Full box score</summary>${boxT}</details></section>`
      :played.length?`<section class="card me-sec ${pcC}"><h3>${wkTitle}</h3><div class="wkc wkc-one">${(x=>`<label class="wkc-c best"><input type="radio" name="mewk" checked>${wkD(x.w,x.g,meGm(x.g,x.w))}</label>`)(played[0])}</div><details class="wkc-box"><summary>Full box score</summary>${boxT}</details></section>`:'';
    const keys=FIELDS[me.pos].filter(k=>k!=='fumLost'&&k!=='retTD');
    const avgOf=(list,k)=>list.length?list.reduce((s,x)=>s+(x.a.s[k]||0)/x.a.n,0)/list.length:null;
    const ptsAvg=l=>l.length?l.reduce((s,x)=>s+x.a.v/x.a.n,0)/l.length:null;
    const sNm=esc(me.school);
    const abar=(label,mine,sch,sec,hero)=>{const mx=Math.max(mine,sch||0,sec||0)*1.08||1,pc=v=>Math.min(100,Math.max(0,v/mx*100)).toFixed(1);
      return `<li class="avb${hero?' hero':''}"><span class="avb-l">${label}</span><b class="avb-y">${f1(mine)}</b><span class="avb-o">${sch==null?'–':f1(sch)}</span><span class="avb-o">${sec==null?'–':f1(sec)}</span>
        <span class="avb-t"><i class="avb-f" style="width:${pc(mine)}%"></i>${sch!=null?`<i class="avb-m s" style="left:${pc(sch)}%"></i>`:''}${sec!=null?`<i class="avb-m x" style="left:${pc(sec)}%"></i>`:''}</span></li>`};
    const myP=info.a.v/info.a.n,sP=ptsAvg(schPos),xP=ptsAvg(secPos);
    const heroNote=sP==null?'':Math.abs(myP-sP)<0.05?`Right on the average ${me.pos} at ${sNm}.`:myP>sP?`<b class="up">+${f1(myP-sP)}</b> a game over the average ${me.pos} at ${sNm}.`:`<b class="dn">${f1(sP-myP)}</b> a game under the average ${me.pos} at ${sNm}.`;
    avgCard=`<section class="card me-sec ${pcC}"><h3>You vs the average ${PW}</h3><p class="muted">Average over your ${info.a.n} ${info.a.n===1?'game':'games'}${UI.scope==='season'?'':' ('+GAME_H.toLowerCase()+' '+UI.scope+')'}. ${heroNote}</p>
      <ol class="avs"><li class="avb avb-hd" aria-hidden="true"><span class="avb-l"></span><span class="avb-y"><i class="k y"></i>You</span><span class="avb-o"><i class="k s"></i>${sNm}</span><span class="avb-o"><i class="k x"></i>Section</span></li>
      ${abar('Fantasy points',myP,sP,xP,1)}${keys.map(k=>[k,info.a.s[k]/info.a.n,avgOf(schPos,k),avgOf(secPos,k)]).filter(r=>Math.max(r[1],r[2]||0,r[3]||0)>=0.05).map(r=>abar(LABEL[r[0]],r[1],r[2],r[3])).join('')}</ol></section>`;
    const list=info.pool.filter(x=>x.p.pos===me.pos).sort((a,b)=>info.mv(b)-info.mv(a));
    const idx=list.findIndex(x=>x.p.key===me.key),start=Math.max(0,Math.min(idx-2,list.length-5));
    const nUnit=UI.rank==='ovr'?'overall':'points';
    const lGap=idx<0?'':idx===0?(list[1]?`<p class="lad-gap win"><b>#1</b><span>${PW} in the section, ${f1(info.val-info.mv(list[1]))} ${nUnit} clear of ${esc(list[1].p.name)}</span></p>`:`<p class="lad-gap win"><b>#1</b><span>${PW} in the section</span></p>`)
      :`<p class="lad-gap"><b>${f1(info.mv(list[idx-1])-info.val)}</b><span>${nUnit} to pass ${esc(list[idx-1].p.name)} for #${fmtK(idx)}</span></p>`;
    const lrow=(x,rk)=>{const mine=x.p.key===me.key,d=info.mv(x)-info.val;
      return `<li class="lad-r${mine?' me':''}"><span class="lad-n">${mine?'#':''}${fmtK(rk)}</span>${mine?av(x.p.name,x.p.school,32):slogo(x.p.school,22)}<span class="lad-w"><span class="mrk-nm">${T10W(x.p,`<b>${esc(x.p.name)}</b>`)}${mine?'<em class="mrk-you">You</em>':''}${vtag(x.p,x.a)}</span><small>${esc(x.p.school)}</small></span><span class="lad-p"><b>${mvT(x)}</b>${mine||idx<0?'':`<small class="${d>0?'ab':'bl'}">${d>0?'+':'−'}${f1(Math.abs(d))}</small>`}</span></li>`};
    near=`<section class="card me-sec ${pcC}"><h3>Around you in the ${esc((SECTIONS[me.ext&&me.sec||HOME_SEC]||{}).name||'San Diego')} section</h3>${lGap}<ol class="lad">${list.slice(start,start+5).map((x,i)=>lrow(x,start+i+1)).join('')}</ol></section>`;
  }else ranks=`<p class="hint me-empty">${noGames?'No games counted yet. Your stats will show up after your next game is scored.':'No games in this period. Pick another period above to see your rank.'}</p>`;
  const stats=info?`<div class="me5-st"><div><b>${f1(info.a.v)}</b><small>${UI.scope==='season'?'Season pts':'Week pts'}</small></div><div><b>${info.a.n}</b><small>Games</small></div><div><b>${f1(info.a.v/info.a.n)}</b><small>Per game</small></div></div>`:'';
  const edit=`<button type="button" class="me5-edit" data-act="meEdit" aria-expanded="${!!UI.meEdit}">${UI.meEdit?'Done':'Edit'}</button>`;
  return wrap(pc(`<small>${slogo(pr.school)}${esc(pr.school)}</small>${(()=>{const L=meSides(),lab=p=>esc(p.pos==='DEF'?(p.sub||'DEF'):p.pos);return L.length>1?`<div class="me-pos" role="group" aria-label="Which side of the ball"><span class="me-two">TWO-WAY</span>${L.map(p=>`<button type="button" class="me-pp" data-act="meSide" data-v="${esc(p.key)}" aria-pressed="${me.key===p.key}">${lab(p)}</button>`).join('')}</div>`:`<div class="me-pos"><span class="me-pp on">${lab(me)}</span></div>`})()}`,`${UI.meEdit?`<div class="pform">
        <label class="fld"><span>Name</span><input id="me-name" maxlength="40" value="${esc(pr.name)}" autocomplete="off" data-act="meName"></label>
        <label class="fld"><span>School</span><select id="me-school" data-act="meSchool">${nmSchoolOpts(pr.school,pr.sec||'')}</select></label>
        ${pr.role==='fan'?'':`<label class="fld"><span>Position</span><select id="me-pos" data-act="mePos">${POSITIONS.map(x=>`<option ${x===pr.pos?'selected':''}>${x}</option>`).join('')}</select></label>`}
      </div>`:''}${stats}`,edit)+`
  <section class="me5-rk"><div class="me5-sh"><h2>Your rank card</h2>${info?'<span>Tap the card to save or share</span>':''}</div>
    ${noGames?'':`<div class="me5-tools">${scopeSel('scope3',UI.rank==='prev')}${rankSw()}</div>`}
    ${ranks}</section>
  ${tail}
  ${weekCard}
  ${avgCard}
  ${schoolBoard}
  ${near}`);
}

/* ---------- stat desk ---------- */
function entryFields(){
  const p=pByKey(UI.entry.pid);
  if(!p)return'<p class="muted">Choose a player.</p>';
  return FIELDS[p.pos].map(k=>`<label class="fld"><span>${LABEL[k]}</span><input type="number" min="0" inputmode="numeric" id="f-${k}" data-act="fld" data-k="${k}" value="${UI.entry.vals[k]||''}" placeholder="0"></label>`).join('');
}
function pendHTML(it){
  const p=pByKey(it.uid);if(!p)return'';
  return `<li class="qi"><div class="qw">${av(p.name,p.school,40)}<div class="who">${T10W(p,`<b>${esc(p.name)}</b>`)}<i>${pb(p.pos)}<span>${esc(p.school)} · Week ${it.week}</span></i><span class="ln">${line(p.pos,it.stat)}</span></div></div>
    <div class="acts"><button class="btn sm" data-act="approve" data-id="${esc(it.id)}">Approve</button><button class="btn sm ghost" data-act="reject" data-id="${esc(it.id)}">Reject</button></div>
    <div class="meta"><span class="pill pending">pending</span><span>+${f1(pts(it.stat))} pts</span><span>${esc(it.source)}</span>${hasApproved(it.uid,it.week)?'<span class="vt un">replaces a verified line</span>':''}</div></li>`;
}
function csvPreviewHTML(){
  const c=UI.csv;if(!c)return'';
  const ok=c.rows.filter(r=>r.ok),bad=c.rows.filter(r=>!r.ok);
  return `<div class="csvp"><table><thead><tr><th>Line</th><th>Player</th><th>Week</th><th>Result</th></tr></thead><tbody>${c.rows.map(r=>`<tr><td>${r.line}</td><td>${esc(r.name||'—')}${r.school?' · '+esc(r.school):''}</td><td>${r.week||'—'}</td><td>${r.ok?`<span class="vt ok">Ready · ${f1(pts(r.stat))} pts</span>`:`<span class="vt no">${esc(r.why)}</span>`}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">${ok.length} ready, ${bad.length} skipped from ${esc(c.name)}.</p>
    ${ME.admin?`<label class="ck"><input type="checkbox" id="csv-approve" data-act="csvApprove" ${UI.approve?'checked':''}><span>Approve right away</span></label>`:''}
    <div class="btns"><button class="btn" data-act="csvImport" ${ok.length?'':'disabled'}>${ME.admin&&UI.approve?'Approve '+ok.length+' lines':'Send '+ok.length+' lines to the queue'}</button><button class="btn ghost" data-act="csvClear">Clear</button></div>`;
}
function viewDesk(){
  const pend=ME.admin?pendingItems():[];
  const reals=players().filter(p=>!p.sample&&!p.mp).sort((a,b)=>a.name.localeCompare(b.name));
  if(!UI.entry.pid||!pByKey(UI.entry.pid)||pByKey(UI.entry.pid).sample||pByKey(UI.entry.pid).mp)UI.entry.pid=reals[0]?reals[0].key:'';
  const mine=mySubmissions().slice(0,8);
  return `<div class="head"><h2>Stat desk</h2><p>${ME.admin?'Stat lines wait here until an admin approves them. Approved lines count as verified in the league board and every league.':'Upload box scores for your school. An admin approves them before they count as verified.'}</p></div>
  <div class="two">
    <div class="stack">
    ${ME.admin?`<section class="card"><div class="qh"><h3>Approval queue</h3><button class="btn sm" data-act="approveAll" ${pend.length?'':'disabled'}>Approve all (${pend.length})</button></div>
      <ul class="queue">${pend.map(pendHTML).join('')||'<li class="muted">Nothing waiting for review.</li>'}</ul></section>`:''}
    ${!ME.admin?`<section class="card"><h3>Your uploads</h3>${mine.length?`<ul class="queue">${mine.map(it=>{const p=pByKey(it.pid);return `<li class="qi"><div class="who"><b>${esc(p?p.name:'Former player')}</b><i><span>Week ${it.week}</span><span>${esc(it.source||'')}</span></i></div><span class="pill ${it.st==='approved'?'approved':it.st==='rejected'?'rejected':'pending'}">${it.st}</span></li>`}).join('')}</ul>`:'<p class="muted">Nothing uploaded yet.</p>'}</section>`:''}
    </div>
    <div class="stack">
      <section class="card"><h3>Upload a box score</h3>
        <p>Use a CSV with one row per player. Players must have joined the app first, and rows are matched by name and school.</p>
        <div class="btns"><label class="btn ghost sm" for="csv-file">Choose a CSV file</label><input type="file" id="csv-file" accept=".csv,text/csv" data-act="csvFile" hidden><button class="btn sm ghost" data-act="csvTemplate">Get the template</button></div>
        ${csvPreviewHTML()}</section>
      ${ME.admin?`<form class="card" id="entry-form"><h3>Add a stat line</h3>
        ${reals.length?`<label class="fld"><span>Player</span><select id="entry-pid" data-act="entryPlayer">${reals.map(p=>`<option value="${esc(p.key)}" ${p.key===UI.entry.pid?'selected':''}>${esc(p.name)} · ${esc(p.school)} · ${p.pos}</option>`).join('')}</select></label>
        <label class="fld"><span>Week</span><select id="entry-week" data-act="entryWeek">${Array.from({length:WEEKS},(_,i)=>`<option value="${i+1}" ${UI.entry.week===i+1?'selected':''}>Week ${i+1}</option>`).join('')}</select></label>
        <div class="fields" id="entry-fields">${entryFields()}</div>
        <button class="btn" type="submit">Save as approved</button>`:'<p class="muted">No players have joined yet.</p>'}</form>`:''}
      ${ME.admin?`<section class="card"><h3>League settings</h3><div class="tools bare">
      <label class="fld"><span>Current week</span><select id="set-week" data-act="setWeek">${Array.from({length:WEEKS},(_,i)=>`<option value="${i+1}" ${i+1===CURW()?'selected':''}>Week ${i+1}</option>`).join('')}</select></label>
      <label class="ck"><input type="checkbox" id="set-sample" data-act="setSample" ${S.settings.hideSample?'checked':''}><span>Hide sample players<br><small class="muted">Sample players fill the boards until real players join.</small></span></label></div></section>`:''}
      <section class="card"><h3>Import stats</h3>
        <p>Not connected. There is no public stats feed, so an import needs the data owner’s permission or a data agreement. Imported lines would arrive in this same queue for approval.</p>
        <button class="btn ghost" disabled>Connect source</button></section>
    </div>
  </div>`;
}

/* ---------- player sheet ---------- */
function lineupAction(p){
  if(p.ext)return `<p class="muted">${esc((SECTIONS[p.sec]||{}).full||'This section')}: view only for now. Leagues and lineups play in San Diego.</p>`;
  const g=curGroup();
  if(!g)return `<p class="muted">Join or start a league in <a href="#groups">Fantasy</a> to add players to a lineup.</p>`;
  let owner=null,slot=null;
  Object.keys(g.members).forEach(m=>Object.entries(lineupOf(g.id,m)).forEach(([k,key])=>{if(key===p.key){owner=m;slot=k}}));
  if(owner===ME.uid)return `<p class="muted">In your ${slot} spot in ${esc(g.name)}.</p><button class="btn ghost" data-act="drop" data-id="${esc(p.key)}">Remove from lineup</button>`;
  if(owner)return `<p class="muted">On ${esc(nm(owner))}’s team in ${esc(g.name)}.</p>`;
  if(ME.mode==='readonly')return'';
  return `<button class="btn" data-act="add" data-id="${esc(p.key)}">Add to ${esc(g.name)}</button>`;
}
function projCard(p){
  const j=proj(p);if(!j.n)return '';
  const info=j.info,wk=(info&&info.w)||nextWeek();
  const opp=info&&info.bye?'No game scheduled this week':info&&info.opp?`vs ${esc(info.opp)}${info.date?' · '+esc(info.date):''}`:'Opponent not loaded yet';
  const adj=info&&info.def&&!info.bye?(j.f>=1.05?`Good matchup: ${esc(info.opp)} has given up more than most teams.`:j.f<=.95?`Tough matchup: ${esc(info.opp)} has been hard to score on.`:`Average matchup.`):(GAME_L==='Game'?'Based on recent games, the latest count most.':'Based on recent games, recent weeks count more.');
  return `<section class="pj-card"><div><span class="lbl">${GAME_L==='Game'?'Projected next game':'Projected week '+wk}</span><b>${f1(j.pts)}</b><small>${opp}</small></div><p>${esc(projLine(p))}</p><p class="muted">${adj}</p></section>`;
}
/* true when that week's schedule is listed and the school is not in it */
const noGameWk=(school,w)=>{const nn=[school,SCH_CAN[school]];const gs=(GAMES&&GAMES.games)||[];return gs.some(g=>g.w===w)&&!gs.some(g=>g.w===w&&(nn.includes(g.h)||nn.includes(g.a)))};
/* v788 (owner): football only: the last week a player's pages show: the week his team lost a playoff game, else its last listed game (0 = no limit) */
function endWk(p){if(FG_SPORT!=='fb'||!p)return 0;if(p.ext){const S_=SECP[p.sec];return(S_&&S_.end&&S_.end[p.school])||0}
  let last=0,out=0;const sc=SCH_CAN[p.school]||p.school;((GAMES&&GAMES.games)||[]).forEach(g=>{const h=g.h===sc;if(!h&&g.a!==sc)return;if(g.w>last)last=g.w;if(g.k==='P'&&g.hs!=null&&g.as!=null&&g.hs!==g.as&&(g.hs>g.as)!==h&&(!out||g.w<out))out=g.w});return out||last}
/* two-way players have two cards (offense and defense) so each side scores on its own; this finds the other one */
const twinOf=p=>p&&p.tw&&p.twin?pByKey(p.twin):null;
function drawerHTML(p){
  const gs=p.games.filter(Boolean),total=gs.reduce((a,x)=>a+pts(x.stat),0),ng=gamesP(p),avg=ng?total/ng:0,best=bestG(p),cw=CURW();
  /* a two-way card shows every game he played: the other side's line is listed too, without points (they count on the other card) */
  const tw=twinOf(p),side=x=>x.pos==='DEF'?'defense':'offense',played=p.games.map((g,i)=>g?(g.n||1):(tw&&tw.games[i]?1:0)).reduce((a,b)=>a+b,0);
  const other=(i,lead)=>{const t=tw&&tw.games[i];return t&&!t.zero?`<small class="tw-o">${lead?'':'+ '}${esc(side(tw))}: ${line(tw.pos,t.stat)} · ${f1(pts(t.stat))} on ${tw.pos==='DEF'?'DEF':tw.pos} card</small>`:''};
  const cum=[];{let c=0;p.games.forEach((g,i)=>{cum[i]=c;if(g)c+=(g.n||1)})}const dt=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):'';
  /* v503 teams played: every opponent this player has a game against, with the result, each one opens that team's page */
  const oN=o=>String(o||'').replace(/^(vs\.?|at|@)\s+/i,''),SDg=(GAMES&&GAMES.games)||[],SD=!p.ext?null:SBR.data[p.sec];
  const faced=[];p.games.forEach((g,i)=>{if(!g&&!(tw&&tw.games[i]))return;
    if(g&&g.gl&&g.gl.length)g.gl.forEach(y=>{if(y.o)faced.push({o:oN(y.o),d:y.d,w:i+1})});
    else if(g&&g.o)faced.push({o:oN(g.o),d:g.d,w:i+1});
    else if(!p.ext){const m=SDg.find(x=>x.w===i+1&&(x.h===p.school||x.a===p.school));if(m)faced.push({o:m.h===p.school?m.a:m.h,d:m.d,w:i+1,m})}});
  faced.forEach(x=>{let f=null,a=null;
    if(x.m&&gDone(x.m)){f=x.m.h===p.school?x.m.hs:x.m.as;a=x.m.h===p.school?x.m.as:x.m.hs}
    else if(!x.m&&x.d){const q=p.ext?(SD?SD.games.find(z=>z.date===x.d&&(z.home===p.school&&z.away===x.o||z.away===p.school&&z.home===x.o)):null):SDg.find(z=>z.d===x.d&&(z.h===p.school&&z.a===x.o||z.a===p.school&&z.h===x.o));
      if(q){const hm=(q.h||q.home)===p.school;if(q.hs!=null&&q.as!=null){f=hm?q.hs:q.as;a=hm?q.as:q.hs}}}
    if(f!=null){x.r=f>a?'W':f<a?'L':'T';x.sc=f+'-'+a}});
  const oppOf={};faced.forEach(x=>{if(!(x.w in oppOf))oppOf[x.w]=x.o});
  const tpBtn=x=>{const id=p.ext?secTeamId(p.sec,x.o):'',lk=p.ext?`data-act="secteam" data-sec="${esc(p.sec)}" data-id="${esc(id)}" data-n="${esc(x.o)}"`:`data-act="team" data-t="${esc(x.o)}"`;
    return `<${lk?'button type="button" '+lk:'div'} class="tp-c ${x.r||''}"><span class="tp-l">${sbLogo(x.o,26)}</span><span class="tp-t"><b>${esc(x.o)}</b><small>${x.r?`<i>${x.r}</i> ${x.sc} · `:''}${x.d?esc(dt(x.d)):GAME_L+' '+x.w}</small></span></${lk?'button':'div'}>`};
  const teams=faced.length?`<div class="tp"><div class="qh"><span class="lbl">Teams played</span><span class="muted">${faced.length} ${faced.length===1?'game':'games'} · tap a team</span></div><div class="tp-r">${faced.map(tpBtn).join('')}</div></div>`:'';
  /* v503 season totals: every stat he has, total and per game */
  const A=agg(p,'season'),totRows=KEYS.filter(k=>A.s[k]).map(k=>`<tr><td>${esc(LABEL[k]||k)}</td><td class="n">${(Math.round(A.s[k]*10)/10).toLocaleString('en-US')}</td><td class="n">${A.n?f1(A.s[k]/A.n):'—'}</td><td class="n">${PTS[k]?f1(A.s[k]*PTS[k]):'—'}</td></tr>`+(k==='rushAtt'?`<tr><td>Yards per carry</td><td class="n">${ypc(A.s).toFixed(1)}</td><td class="n">—</td><td class="n">—</td></tr>`:'')).join('');
  const totals=!p.totN&&totRows?`<div class="scroll"><table class="dp-tot"><thead><tr><th>Season totals</th><th class="n">Total</th><th class="n">Per game</th><th class="n">Pts</th></tr></thead><tbody>${totRows}</tbody></table></div>`:'';
  const ew=endWk(p),mates=w=>(p.ext?(SECP[p.sec]||{}).list||[]:players()).some(q=>q.school===p.school&&q.games[w-1]&&!q.games[w-1].zero);
  const log=Array.from({length:ew?Math.max(ew,p.games.reduce((a,g,i)=>g?i+1:a,0)):p.games.length},(_,i)=>({w:i+1,g:p.games[i],i})).reverse().map(({w,g,i})=>g&&g.gl&&g.gl.length
    ?g.gl.map((y,k)=>({y,k})).reverse().map(({y,k})=>`<tr><td>${GAME_L} ${cum[i]+k+1}<small class="muted"> ${esc(dt(y.d))}${y.o?' '+esc(y.o):''}</small></td><td>${line(p.pos,y.stat)}</td><td class="n">${f1(pts(y.stat))}</td></tr>`).join('')
    :g
    ?`<tr><td>${GAME_L==='Wk'?WKL(w,1):'Game '+(cum[i]+1)+((g.n||1)>1?'-'+(cum[i]+g.n):'')}${p.ext&&g.o?`<small class="muted"> ${esc(dt(g.d))} ${esc(g.o)}</small>`:!p.ext&&oppOf[w]?`<small class="muted"> vs ${esc(oppOf[w])}</small>`:''}</td><td>${line(p.pos,g.stat)}${other(i)}</td><td class="n">${f1(pts(g.stat))}</td></tr>`
    :tw&&tw.games[i]?`<tr><td>Wk ${w}</td><td><span class="muted">No ${esc(side(p))} stats</span>${other(i)}</td><td class="n">—</td></tr>`
    :GAME_L==='Wk'&&mates(w)?`<tr><td>Wk ${w}</td><td><span class="muted">No stats</span></td><td class="n">${f1(0)}</td></tr>`
    :`<tr class="dim"><td>${GAME_L==='Wk'?'Wk ':'Week '}${w}</td><td>${p.ext?'Bye':w>=cw&&!noGameWk(p.school,w)?'Not reported yet':'Bye'}</td><td class="n">—</td></tr>`).join('');
  /* v564 (owner): basketball's game log counts GAMES, not weeks: Game 1, Game 2 ... are the school's games in date order (a player who missed one shows
     "Did not play"), only finished games and the next one are listed, no more "Week 14 / Not reported yet" rows. */
  const logBB=(()=>{if(GAME_L!=='Game'||p.ext)return null;
    const ms=SDg.filter(x=>x.h===p.school||x.a===p.school).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0),ys=new Map(),oo=m=>m.h===p.school?m.a:m.h;let bad=false;
    p.games.forEach(g=>{if(g&&g.gl)g.gl.forEach(y=>{const m=ms.find(x=>x.d===y.d&&oo(x)===oN(y.o)&&!ys.has(x))||ms.find(x=>x.d===y.d&&!ys.has(x));if(m)ys.set(m,y);else bad=true})});
    if(bad)return null;   /* a stat line with no game on the schedule: keep the old list */
    const boxed=d=>players().some(q=>q.school===p.school&&q.games.some(x=>x&&x.gl&&x.gl.some(y=>y.d===d)));
    let nextDone=false;const rows=[];
    ms.forEach((m,k)=>{const y=ys.get(m),opp=oo(m),lb=`Game ${k+1}<small class="muted"> ${esc(dt(m.d))} ${esc(opp)}</small>`;
      if(y)rows.push(`<tr><td>${lb}</td><td>${line(p.pos,y.stat)}</td><td class="n">${f1(pts(y.stat))}</td></tr>`);
      else if(gDone(m))rows.push(`<tr class="dim"><td>${lb}</td><td>${boxed(m.d)?'Did not play':'Not reported yet'}</td><td class="n">—</td></tr>`);
      else if(!nextDone){nextDone=true;rows.push(`<tr class="dim"><td>${lb}</td><td>${m.d<=TODAY()?'Not reported yet':'Next game'}</td><td class="n">—</td></tr>`)}});
    return rows.reverse().join('')})();
  const twNote=tw?`<p class="tw-note"><b>Two-way player</b><button class="btn sm ghost" data-act="player" data-id="${esc(tw.key)}">Open ${tw.pos==='DEF'?'DEF':tw.pos} card</button></p>`:'';
  return `<aside class="dp" role="dialog" aria-modal="true" aria-label="${esc(p.name)}"><div class="t2-back dp-back"><button type="button" data-act="close" id="dclose">${t2ic('back',2.4)}<span>Back</span></button></div>
    <div class="dh"><div class="dhl">${av(p.name,p.school,56)}<div><h2>${T10W(p,esc(p.name))}</h2><div class="sub">${pb(p.pos,p.sub,p.est)}${gtag(p)}<span>${slogo(p.school)}${p.ext?secTlk(p.sec,p.school):tlk(p.school)}, ${tw?played:ng} game${(tw?played:ng)===1?'':'s'}</span></div></div></div><div class="dh-btns"><button class="btn sm" data-act="pshare" data-id="${esc(p.key)}">Share</button></div></div>
    <div class="big"><div><span class="lbl">Season pts</span><b>${f1(total)}</b></div><div><span class="lbl">Per game</span><b>${f1(avg)}</b></div>${p.totN?'':`<div><span class="lbl">${BEST_L}</span><b>${f1(best)}</b></div>`}${ovrOf(p.key)?(ovrOf(p.key)>=99?`<div class="ovr99"><span class="lbl">Overall</span><b>99</b><em>99 Club</em></div>`:`<div><span class="lbl">Overall</span><b>${ovrOf(p.key)}</b></div>`):''}</div>
    ${twNote}
    ${totals}
    ${teams}
    ${p.totN?'':projCard(p)}
    ${p.totN?'':weekChart(p)}
    <div id="la" style="display:flex;flex-direction:column;gap:8px;align-items:flex-start">${lineupAction(p)}</div>
    <div class="scroll">${p.totN?`<table><thead><tr><th>Season stat</th><th class="n">Total</th><th class="n">Pts</th></tr></thead><tbody>${KEYS.filter(k=>p.games[0].stat[k]).map(k=>`<tr><td>${esc(LABEL[k]||k)}</td><td class="n">${Math.round(p.games[0].stat[k]*10)/10}</td><td class="n">${PTS[k]?f1(p.games[0].stat[k]*PTS[k]):'—'}</td></tr>`).join('')}</tbody></table>`:`<table><thead><tr><th>${GAME_H}</th><th>Stat line</th><th class="n">Pts</th></tr></thead><tbody>${logBB||log}</tbody></table>`}</div>
    ${p.totN?'<p class="muted" style="font-size:.78rem;margin-top:8px">Week-by-week games for this section are loading in.</p>':''}
    ${meKeys().includes(p.key)?`<p class="rm-lnk"><button class="link" type="button" data-act="remOpen" data-n="${esc(p.name)}" data-s="${esc(p.school)}">Request removal</button></p>`:''}
  </aside>`;
}
