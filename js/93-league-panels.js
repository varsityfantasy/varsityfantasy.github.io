
/* v999: the commissioner writing an absent team's lineup. lineups/<uid> is only writable by its owner, so the server checks that the caller
   is the league's commissioner (commish_lineup in tools/sql/league_commish_tools.sql). Demo previews have no server and write directly. */
async function lgCmLineup(g,uid,doc){
  if(typeof SB!=='undefined'&&SB&&ME.mode==='live'){const {error}=await SB.rpc('commish_lineup',{p_gcoll:DB.collection('groups').path,p_gid:g.id,p_uid:uid,p_doc:doc});if(error)throw error;return}
  return upsert('lineups/'+uid,doc);
}
/* leagues: new/join panel, player picker for lineup spots, clearing a spot */
(()=>{
  let pk=null;
  const closePk=()=>{if(pk){pk.remove();pk=null}};
  const setSlot=async(slot,key)=>{const g=curGroup();if(!g)return;
    const s=slotsOf(g).find(x=>x.k===slot),cur=pByKey(lineupOf(g.id,ME.uid)[slot]);
    if(s&&!s.bench&&statsIn(cur)){say(LOCK_MSG(cur));return}   /* a starter with stats in is locked */
    await saveLineup(g,{[slot]:key||null})};
  const openPk=slot=>{
    const g=curGroup();if(!g)return;const s=slotsOf(g).find(x=>x.k===slot);if(!s)return;
    const mode=lgMode(g),di=draftInfo(g);
    if(mode==='draft'&&di.status==='pending'){say('The draft has not started yet');return}
    if(mode==='draft'&&di.status==='live'&&di.uid!==ME.uid){say('Wait for your turn to draft');return}
    const mine=lineupOf(g.id,ME.uid),cur=pByKey(mine[slot]);
    if(di.status!=='live'&&!s.bench&&statsIn(cur)){say(LOCK_MSG(cur));return}
    const inMine=new Set(Object.entries(mine).filter(([k])=>k!==slot).map(([,v])=>v));
    const left=mode==='budget'?budgetFor(g,ME.uid,slot):Infinity,totalLeft=mode==='budget'?Math.round((capOf(g)-spent(g,ME.uid))*10)/10:0;
    const all=lgPool(g).filter(p=>slotOk(s,p)).map(p=>{const a=agg(p,'season'),c=mode==='budget'?priceOf(p):0,pj=wkProj(p,CURW()),gm=a.n?a.v/a.n:0;return{p,a,c,pj,gm,val:c?gm/c:0}});
    let sort='pts',aff=false;
    const SORTS=[['pts','Points'],['proj','Projected']].concat(mode==='budget'?[['val','Best value'],['price','Price']]:[]);
    pk=document.createElement('div');pk.className='pk-bg';
    const title=(di.status==='live'?'Draft your ':'Pick your ')+(s.bench?'bench player':s.k==='FLEX'?'FLEX (RB, WR or TE)':s.k==='DEF'?'defender':s.k==='K'?'kicker':s.k==='DL'?'defensive lineman':s.k==='LB'?'linebacker':s.k==='DB'?'defensive back':s.label);
    pk.innerHTML=`<div class="pk" role="dialog" aria-modal="true" aria-label="${title}"><div class="pk-h"><h3>${title}</h3><button class="lg-x" data-pk="close" aria-label="Close">✕</button></div>
      ${mode==='budget'?`<div class="bd-pkinfo"><div><small>Spend up to</small><b>${money(Math.max(0,left))}</b></div><div><small>Total left</small><b>${money(totalLeft)}</b></div>${cur?`<div><small>Back from ${esc(cur.name.split(' ')[0])}</small><b>${money(priceOf(cur))}</b></div>`:''}</div>`:''}
      <div class="pk-tools"><input type="search" placeholder="Search players or schools" aria-label="Search players"></div>
      <div class="bd-sort chips" role="group" aria-label="Sort by"><span class="muted">Sort</span>${SORTS.map(([k,l])=>`<button class="chip" data-sort="${k}" aria-pressed="${k===sort}">${l}</button>`).join('')}${mode==='budget'?`<button class="chip" data-aff="1" aria-pressed="false">Can afford</button>`:''}</div><ul></ul></div>`;
    const ul=pk.querySelector('ul'),q=pk.querySelector('input');
    const owned=mode==='draft'&&di.status==='done'?draftedSet(g):null;   /* v1000: free agents on waivers are claimed, not added */
    const draw=()=>{const v=q.value.trim().toLowerCase();
      let rows=all.filter(x=>(!v||x.p.name.toLowerCase().includes(v)||x.p.school.toLowerCase().includes(v))&&(!aff||x.c<=left));
      rows=rows.sort((x,y)=>sort==='proj'?y.pj-x.pj:sort==='val'?y.val-x.val:sort==='price'?x.c-y.c||y.a.v-x.a.v:y.a.v-x.a.v).slice(0,80);
      ul.innerHTML=rows.length?rows.map(x=>{
        const o=mode==='draft'?ownerOf(g,x.p.key,ME.uid):null,dup=inMine.has(x.p.key),broke=mode==='budget'&&x.c>left,lkd=di.status!=='live'&&!s.bench&&statsIn(x.p);
        const wv=owned&&!o?wvUntil(g,x.p,owned):0;
        const why=o?' · on '+esc(nm(o))+'’s team':dup?' · already in your lineup':broke?' · over by '+money(x.c-left):lkd?' · stats already in this week':wv?` · <em class="pk-wv">Waivers · clears ${esc(wvWhen(wv))}</em>`:'';
        const big=sort==='proj'?f1(x.pj):sort==='val'?x.val.toFixed(2):sort==='price'?money(x.c):f1(x.a.v);
        const cap=sort==='proj'?'proj':sort==='val'?'pts per $M':sort==='price'?'price':'season';
        return `<li><button data-key="${esc(x.p.key)}" ${o||dup||broke||lkd?'disabled':''}>${av(x.p.name,x.p.school,38)}<span class="lt">${T10W(x.p,`<b>${esc(x.p.name)}</b>`)}<i>${pb(x.p.pos,x.p.sub,x.p.est)}<span>${slogo(x.p.school)}${esc(x.p.school)}</span>${why}</i></span><span class="pv"><b>${big}</b><small>${cap}</small></span><span class="pm">${wv?'<span class="pk-cl">Claim</span>':''}${mode==='budget'?'<span class="bd-pill">'+money(x.c)+'</span>':''}<span>${f1(x.a.v)} pts</span><span>${x.a.n?f1(x.gm)+'/gm':'no games'}</span><span>proj ${f1(x.pj)}</span>${mode==='budget'&&x.a.n?'<span>'+x.val.toFixed(2)+' per $M</span>':''}</span></button></li>`}).join(''):'<li class="muted" style="padding:14px">No players match.</li>'};
    draw();q.addEventListener('input',draw);
    pk.addEventListener('click',e=>{const sb=e.target.closest('[data-sort]'),ab=e.target.closest('[data-aff]');
      if(sb){sort=sb.dataset.sort;pk.querySelectorAll('[data-sort]').forEach(x=>x.setAttribute('aria-pressed',String(x===sb)));draw();e.stopPropagation()}
      else if(ab){aff=!aff;ab.setAttribute('aria-pressed',String(aff));draw();e.stopPropagation()}});
    pk.addEventListener('click',async e=>{if(e.target===pk||e.target.closest('[data-pk=close]')){closePk();return}
      const b=e.target.closest('button[data-key]');if(b&&!b.disabled){const k=b.dataset.key;closePk();
        if(mode==='draft'&&di.status==='live'){await draftPick(g,slot,k)}else await setSlot(slot,k)}});
    document.body.appendChild(pk);if(matchMedia('(pointer:fine)').matches)q.focus();
  };
  /* swap two of your own players between a starting spot and a bench spot */
  let sk=null;const closeSk=()=>{if(sk){sk.remove();sk=null}};
  const openSub=(slot,uid)=>{uid=uid||ME.uid;const cm=uid!==ME.uid;
    const g=curGroup();if(!g)return;const SL=slotsOf(g),from=SL.find(x=>x.k===slot);if(!from)return;
    const ro=lineupOf(g.id,uid),fp=pByKey(ro[from.k]);if(!fp)return;
    if(statsIn(fp)){say(LOCK_MSG(fp));return}
    const opts=SL.filter(x=>!!x.bench!==!!from.bench).map(x=>({s:x,p:pByKey(ro[x.k])}))
      .filter(o=>slotOk(o.s,fp)&&(!o.p||(slotOk(from,o.p)&&!statsIn(o.p))));   /* both players have to fit their new spot, and neither can have stats in this week */
    if(!opts.length){say(from.bench?'No starting spot fits '+fp.name:'No bench player fits this spot');return}
    closeSk();
    const title=from.bench?'Sub in '+fp.name:'Sub out '+fp.name;
    const row=o=>`<li><button data-sub="${o.s.k}"><span class="lg-slot">${o.s.label}</span><span class="lt">${o.p?`${T10W(o.p,`<b>${esc(o.p.name)}</b>`)}<i>${pb(o.p.pos,o.p.sub,o.p.est)}<span>${esc(o.p.school)}</span></i>`:`<b class="muted">Empty ${from.bench?'starting':'bench'} spot</b>`}</span><span class="pv"><b>${o.p?f1(agg(o.p,'season').v):'-'}</b><small>season pts</small></span></button></li>`;
    sk=document.createElement('div');sk.className='pk-bg';
    sk.innerHTML=`<div class="pk" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="pk-h"><h3>${esc(title)}</h3><button class="lg-x" data-pk="close" aria-label="Close">✕</button></div><p class="pk-sum">${from.bench?'Choose the starting spot to move them into.':'Choose who takes this spot from the bench.'} The two players trade places, so nobody is dropped.</p><ul>${opts.map(row).join('')}</ul></div>`;
    sk.addEventListener('click',async e=>{
      if(e.target===sk||e.target.closest('[data-pk=close]')){closeSk();return}
      const b=e.target.closest('button[data-sub]');if(!b)return;
      const o=opts.find(x=>x.s.k===b.dataset.sub);if(!o)return;closeSk();
      const ok=await saveLineup(g,{[from.k]:o.p?o.p.key:null,[o.s.k]:fp.key},
        from.bench?fp.name+' moved into '+o.s.label:fp.name+' moved to the bench',uid);
      if(ok&&cm){lgLog(g,{k:'commish',a:'lineup',u:uid,n:nm(uid)});setTimeout(()=>cmLineup(uid),400)}
    });
    document.body.appendChild(sk);
  };
  /* checklist of a team's players for the trade windows */
  const trList=(g,uid,name,sel,skip)=>{
    const ro=lineupOf(g.id,uid);
    const rows=slotsOf(g).map(s=>({s,p:pByKey(ro[s.k])})).filter(o=>o.p&&!(skip&&skip.has(o.p.key)));
    return rows.map(o=>{const lk=statsIn(o.p);return `<label class="tr-pl ${lk?'lk':''}"><input type="checkbox" data-tr="${name}" value="${esc(o.p.key)}" ${sel.has(o.p.key)?'checked':''} ${lk?'disabled':''}><span>${T10W(o.p,`<b>${esc(o.p.name)}</b>`)} <small class="muted">${o.p.pos==='DEF'?esc(o.p.sub||'DEF'):o.p.pos} · ${esc(o.s.label)}${o.s.bench?' (bench)':''}${lk?' · locked, has stats this week':''}</small></span></label>`}).join('')||'<p class="hint">No players</p>';
  };
  /* pre (owner, Dec 9: counter offers): {to,give,want,of} starts the form from an offer you were sent, flipped */
  const openTrade=pre=>{
    const g=curGroup();if(!g||!tradesOn(g))return;
    const others=Object.keys(g.members).filter(u=>u!==ME.uid);if(!others.length){say('You need another team in the league');return}
    const st={to:pre&&pre.to||others[0],give:new Set(pre&&pre.give||[]),want:new Set(pre&&pre.want||[]),drop:new Set()};
    const draw=()=>{
      const old=sk&&sk.querySelector('.tr-form'),top=old?old.scrollTop:0;closeSk();
      const give=[...st.give],want=[...st.want],need=dropsNeeded(g,ME.uid,give,want);
      st.drop=new Set([...st.drop].filter(k=>!st.give.has(k)));
      const drop=[...st.drop];
      let msg='',ok=false;
      if(!give.length||!want.length)msg='Pick at least one player on each side.';
      else if(drop.length<need)msg=`You get ${want.length} and send ${give.length}, so drop ${need-drop.length} more player${need-drop.length===1?'':'s'} to make room.`;
      else if(!planSide(g,ME.uid,give,want,drop))msg='Those players do not fit your open spots. Try dropping someone at a matching position.';
      else{ok=true;const tn=dropsNeeded(g,st.to,want,give);msg=tn>0?`${nm(st.to)} would have to drop ${tn} player${tn===1?'':'s'} to make room, and they choose who.`:''}
      sk=document.createElement('div');sk.className='pk-bg';
      sk.innerHTML=`<div class="pk" role="dialog" aria-modal="true" aria-label="${pre?'Counter offer':'Propose a trade'}"><div class="pk-h"><h3>${pre?'Counter offer':'Propose a trade'}</h3><button class="lg-x" data-pk="close" aria-label="Close">✕</button></div>
        <div class="tr-form">
          ${pre?`<p class="pk-sum">Change what goes each way, then send it back to ${esc(nm(st.to))}. Their offer closes when you send this.</p>`:`<label class="fld"><span>Trade with</span><select data-tr="to">${others.map(u=>`<option value="${esc(u)}" ${u===st.to?'selected':''}>${esc(nm(u))}</option>`).join('')}</select></label>`}
          <div class="tr-col"><b>You send (${give.length})</b>${trList(g,ME.uid,'give',st.give)}</div>
          <div class="tr-col"><b>You get from ${esc(nm(st.to))} (${want.length})</b>${trList(g,st.to,'want',st.want)}</div>
          ${need>0||drop.length?`<div class="tr-col"><b>You drop (${drop.length} of ${need} needed)</b><small class="muted">Dropped players go back to free agency.</small>${trList(g,ME.uid,'drop',st.drop,st.give)}</div>`:''}
          <p class="tr-err" id="tr-err">${esc(msg)}</p>
          <button class="btn" data-tr="send" ${ok?'':'disabled'}>${pre?'Send counter offer':'Send trade offer'}</button>
        </div></div>`;
      sk.addEventListener('click',async e=>{
        if(e.target===sk||e.target.closest('[data-pk=close]')){closeSk();return}
        if(!e.target.closest('[data-tr=send]'))return;
        const gg=curGroup(),t={id:'t'+NOW(),from:ME.uid,to:st.to,give:[...st.give],want:[...st.want],fdrop:[...st.drop],status:'pending',at:NOW()};if(pre&&pre.of)t.ctr=pre.of;
        const why=tradeProblem(gg,t);
        if(why){const el=document.getElementById('tr-err');if(el)el.textContent=why;return}
        if(pre&&pre.of){const o=(gg.trades||{})[pre.of];if(!o||o.status!=='pending'){closeSk();say('That offer is no longer open');return}}
        closeSk();await act(()=>upsert('groups/'+gg.id,{trades:Object.assign({[t.id]:t},pre&&pre.of?{[pre.of]:{status:'countered'}}:{})}),(pre?'Counter offer sent to ':'Trade offer sent to ')+nm(st.to));
      });
      sk.addEventListener('change',e=>{
        const k=e.target.dataset&&e.target.dataset.tr;if(!k)return;
        if(k==='to'){st.to=e.target.value;st.want=new Set()}
        else{const S=st[k];e.target.checked?S.add(e.target.value):S.delete(e.target.value)}
        draw();
      });
      document.body.appendChild(sk);const nf=sk.querySelector('.tr-form');if(nf)nf.scrollTop=top;
    };
    draw();
  };
  /* the team accepting picks who to drop if the trade leaves it with too many players */
  const openTradeDrops=(g,t,need)=>{
    const give=trArr(t.give),want=trArr(t.want),sel=new Set();closeSk();
    const draw=()=>{
      const old=sk&&sk.querySelector('.tr-form'),top=old?old.scrollTop:0;closeSk();
      const drop=[...sel];let msg='',ok=false;
      if(drop.length<need)msg=`Choose ${need-drop.length} more player${need-drop.length===1?'':'s'} to drop.`;
      else{const why=tradeProblem(g,t,drop);if(why)msg=why;else ok=true}
      sk=document.createElement('div');sk.className='pk-bg';
      sk.innerHTML=`<div class="pk" role="dialog" aria-modal="true" aria-label="Choose who to drop"><div class="pk-h"><h3>Make room for the trade</h3><button class="lg-x" data-pk="close" aria-label="Close">✕</button></div>
        <div class="tr-form"><p class="pk-sum">You get ${trNames(give)} and send ${trNames(want)}. Your roster is over by ${need}, so drop ${need} player${need===1?'':'s'}. They go back to free agency.</p>
          <div class="tr-col"><b>You drop (${drop.length} of ${need})</b>${trList(g,ME.uid,'drop',sel,new Set(want))}</div>
          <p class="tr-err" id="tr-err">${esc(msg)}</p><button class="btn" data-tr="go" ${ok?'':'disabled'}>Accept trade</button></div></div>`;
      sk.addEventListener('click',async e=>{
        if(e.target===sk||e.target.closest('[data-pk=close]')){closeSk();return}
        if(e.target.closest('[data-tr=go]')){closeSk();finishAccept(t.id,[...sel])}
      });
      sk.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tr;if(k!=='drop')return;e.target.checked?sel.add(e.target.value):sel.delete(e.target.value);draw()});
      document.body.appendChild(sk);const nf=sk.querySelector('.tr-form');if(nf)nf.scrollTop=top;
    };
    draw();
  };
  const finishAccept=async(id,dropsTo)=>{
    const g=curGroup();if(!g)return;const t=(g.trades||{})[id];if(!t||t.status!=='pending'){say('That trade is no longer open');return}
    const why=tradeProblem(g,t,dropsTo);if(why){say(why);return}
    const give=trArr(t.give),want=trArr(t.want);
    const fc=planSide(g,t.from,give,want,trArr(t.fdrop)),tc=planSide(g,t.to,want,give,dropsTo);
    if(await act(()=>upsert('groups/'+g.id,{trades:{[id]:{status:'accepted',w:CURW(),at:NOW(),fc,tc,td:dropsTo}}}),'Trade done. It counts from week '+CURW()))
      lgLog(g,{k:'trade',t:Object.assign({},t,{td:dropsTo})});
  };
  const tradeAct=async(id,kind)=>{
    const g=curGroup();if(!g)return;const t=(g.trades||{})[id];if(!t||t.status!=='pending'){say('That trade is no longer open');return}
    if(kind==='accept'){
      if(t.to!==ME.uid)return;
      const give=trArr(t.give),want=trArr(t.want),need=dropsNeeded(g,ME.uid,want,give);
      if(need>0||planSide(g,t.to,want,give,[])===null){
        const why=tradeProblem(g,t,null);if(why){say(why);return}
        openTradeDrops(g,t,Math.max(need,1));return}
      return finishAccept(id,[])}
    if(kind==='decline'&&t.to===ME.uid)await act(()=>upsert('groups/'+g.id,{trades:{[id]:{status:'declined'}}}),'Trade declined');
    if(kind==='cancel'&&t.from===ME.uid)await act(()=>upsert('groups/'+g.id,{trades:{[id]:{status:'cancelled'}}}),'Trade offer cancelled');
  };
  /* ---------- v999 commissioner tools (league settings; the league's ownerId only) ---------- */
  const cmG=()=>{const g=curGroup();if(!g||g.ownerId!==ME.uid){say('Only the commissioner can do that');return null}return g};
  const cmTx=(e)=>({['x'+NOW()+Math.random().toString(36).slice(2,5)]:Object.assign({k:'commish',by:ME.uid,at:NOW()},e)});
  const tmRow=(g,u,sub)=>`${crestOr(u,34)}<span class="lt"><b>${esc(nm(u))}</b><i><span>${sub}</span></i></span>`;
  /* a sheet with one button per choice; onPick gets the choice's value */
  const cmSheet=(title,sum,items,onPick)=>{closeSk();sk=document.createElement('div');sk.className='pk-bg';
    sk.innerHTML=`<div class="pk" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="pk-h"><h3>${esc(title)}</h3><button class="lg-x" data-pk="close" aria-label="Close">✕</button></div><p class="pk-sum">${sum}</p><ul class="cm-l">${items.map(([v,h,dis])=>`<li><button data-cm="${esc(v)}"${dis?' disabled':''}>${h}</button></li>`).join('')||'<li class="pd-note">Nothing to choose here.</li>'}</ul></div>`;
    sk.addEventListener('click',e=>{if(e.target===sk||e.target.closest('[data-pk=close]')){closeSk();return}const b=e.target.closest('button[data-cm]');if(b&&!b.disabled){closeSk();onPick(b.dataset.cm)}});
    document.body.appendChild(sk)};
  const others=g=>Object.keys(g.members).filter(u=>u!==ME.uid).sort((a,b)=>nm(a).localeCompare(nm(b)));
  /* remove a team: off the league doc (same as leaving), its pending trades cancelled, its draft slot freed; its players become free agents */
  const cmRemove=()=>{const g=cmG();if(!g)return;
    if(draftInfo(g).status==='live'){say('Wait until the draft is over to remove a team');return}
    const post=draftInfo(g).status==='done'||lgMode(g)==='budget';
    cmSheet('Remove a team','Pick the team to remove. You confirm on the next step.',others(g).map(u=>[u,tmRow(g,u,'Joined '+new Date(g.members[u]||NOW()).toLocaleDateString('en-US',{month:'short',day:'numeric'}))]),u=>{
      confirmBox('Remove '+nm(u)+'?',post?`Their players go back to free agency and records are recounted without them, the same as when a team leaves. ${+g.buy?(NOBET?'Tokens they put in on the website stay in the league. ':'Their buy-in stays in the pot. '):''}They can rejoin with the invite code.`:'They come off the league before the draft and can rejoin with the invite code.','Remove team',async()=>{
        const f=S.groups[g.id]?Object.assign({id:g.id},S.groups[g.id]):g;if(!f.members[u])return;
        const d=stripId(f);d.members=Object.assign({},f.members);delete d.members[u];
        if(d.draft){d.draft=Object.assign({},d.draft);['slots','auto'].forEach(k=>{if(d.draft[k]){d.draft[k]=Object.assign({},d.draft[k]);delete d.draft[k][u]}})}
        if(d.trades){d.trades=Object.assign({},d.trades);for(const [id,t] of Object.entries(d.trades))if(t&&t.status==='pending'&&(t.from===u||t.to===u))d.trades[id]=Object.assign({},t,{status:'cancelled'})}
        d.tx=Object.assign({},d.tx,cmTx({a:'remove',u,n:nm(u)}));
        await act(()=>setDoc('groups/'+g.id,d),nm(u)+' was removed from '+g.name)})})};
  /* set an absent team's lineup: their own players only (swap bench and starters), same locks as your own lineup */
  const cmLineup=u=>{const g=cmG();if(!g||!g.members[u])return;
    const SL=slotsOf(g),ro=lineupOf(g.id,u);
    const items=SL.map(s=>{const p=pByKey(ro[s.k]),lk=p&&statsIn(p);return [s.k,`<span class="lg-slot">${esc(s.label)}</span><span class="lt">${p?`<b>${esc(p.name)}</b><i>${pb(p.pos,p.sub,p.est)}<span>${esc(p.school)}</span>${lk?' · locked, stats in':''}</i>`:`<b class="muted">Empty</b>`}</span>`,!p&&s.bench||lk]});
    cmSheet('Set '+nm(u)+'’s lineup','Tap a player to move them between the bench and a starting spot. You can only use players already on their team.',items,k=>{
      const s=SL.find(x=>x.k===k),p=pByKey(lineupOf(g.id,u)[k]);
      if(p){openSub(k,u);return}
      /* an empty starting spot: fill it from their bench */
      const bn=SL.filter(x=>x.bench).map(x=>({s:x,p:pByKey(lineupOf(g.id,u)[x.k])})).filter(o=>o.p&&slotOk(s,o.p)&&!statsIn(o.p));
      if(!bn.length){say('No bench player fits '+s.label);return}
      cmSheet('Fill '+s.label,'Pick a bench player to start.',bn.map(o=>[o.s.k,`<span class="lg-slot">${esc(o.s.label)}</span><span class="lt"><b>${esc(o.p.name)}</b><i>${pb(o.p.pos,o.p.sub,o.p.est)}<span>${esc(o.p.school)}</span></i></span>`]),async bk=>{
        const o=bn.find(x=>x.s.k===bk);if(!o)return;
        if(await saveLineup(g,{[k]:o.p.key,[bk]:null},o.p.name+' moved into '+s.label,u)){lgLog(g,{k:'commish',a:'lineup',u,n:nm(u)});setTimeout(()=>cmLineup(u),400)}})})};
  window.cmLineup=cmLineup;
  /* reverse an accepted trade: a new accepted trade that sends every player back (from this week on); drops in the first trade are not undone */
  const cmRev=()=>{const g=cmG();if(!g)return;
    const T=Object.entries(g.trades||{}).filter(([,t])=>t&&t.status==='accepted'&&!t.rv&&!t.rvId).sort((a,b)=>(b[1].at||0)-(a[1].at||0)).slice(0,12);
    cmSheet('Reverse a trade','Pick the trade to undo. Every player goes back to the team that had them.',T.map(([id,t])=>[id,`<span class="lt"><b>${esc(nm(t.from))} and ${esc(nm(t.to))}</b><i><span>${txP(t.give,1)} for ${txP(t.want,1)}</span></i></span>`]),id=>{
      const f=S.groups[g.id]?Object.assign({id:g.id},S.groups[g.id]):g,t=(f.trades||{})[id];if(!t)return;
      const rv={from:t.from,to:t.to,give:trArr(t.want),want:trArr(t.give),fdrop:[]};
      const why=tradeProblem(f,rv,[]);if(why){say(why+(/no longer/.test(why)?'. A player has moved since, or a roster is full.':''));return}
      confirmBox('Reverse this trade?',`${esc(nm(t.from))} gets back ${esc(txP(t.give,1))}. ${esc(nm(t.to))} gets back ${esc(txP(t.want,1))}. It counts from week ${CURW()}; past weeks keep their scores.${trArr(t.fdrop).length||trArr(t.td).length?' Players dropped for the trade stay free agents.':''}`,'Reverse trade',async()=>{
        const fc=planSide(f,rv.from,rv.give,rv.want,[]),tc=planSide(f,rv.to,rv.want,rv.give,[]),nid='t'+NOW(),nt=Object.assign(rv,{id:nid,status:'accepted',w:CURW(),at:NOW(),fc,tc,td:[],rv:id,by:ME.uid});
        if(await act(()=>upsert('groups/'+g.id,{trades:{[nid]:nt,[id]:{rvId:nid,rvBy:ME.uid,rvAt:NOW()}}}),'Trade reversed. It counts from week '+CURW()))lgLog(f,{k:'trade',t:nt})})})};
  const cmHand=()=>{const g=cmG();if(!g)return;
    cmSheet('Hand off commissioner','The new commissioner gets these tools and starts the draft. You stay in the league as a regular team.',others(g).map(u=>[u,tmRow(g,u,'Make commissioner')]),u=>
      confirmBox('Make '+nm(u)+' the commissioner?','You lose the commissioner tools. Only '+esc(nm(u))+' can hand them back.','Hand off',async()=>{
        await act(()=>upsert('groups/'+g.id,{ownerId:u,tx:cmTx({a:'handoff',u,n:nm(u)})}),nm(u)+' is now the commissioner')}))};
  const cmTdl=()=>{const g=cmG();if(!g)return;const cw=CURW(),last=(typeof LG_PO!=='undefined'&&LG_PO?PO_W0-1:WEEKS);
    const ws=[];for(let w=Math.max(1,cw);w<=last;w++)ws.push(w);
    cmSheet('Trade deadline','Trades stop after the week you pick. Pending offers stay frozen until you change it.',[['0','<span class="lt"><b>No deadline</b></span>']].concat(ws.map(w=>[String(w),`<span class="lt"><b>After week ${w}</b>${w===cw?'<i><span>This week</span></i>':''}</span>`])),
      async v=>{const w=+v||0;await act(()=>upsert('groups/'+g.id,{tdl:w,tx:cmTx({a:'tdl',w})}),w?'Trade deadline: after week '+w:'Trade deadline removed')})};
  const cmNote=()=>{const g=cmG();if(!g)return;const cur=g.note&&g.note.t||'';
    confirmBox('League notice',`<textarea id="cm-note" maxlength="200" rows="3" style="width:100%" placeholder="Draft is Sunday 7pm. Set your lineups.">${esc(cur)}</textarea><small class="muted">Every team sees it at the top of the league. Leave it empty to take it down.</small>`,'Post',async()=>{
      const t=($('#cm-note').value||'').trim().slice(0,200);await act(()=>upsert('groups/'+g.id,{note:t?{t,at:NOW()}:null}),t?'Notice posted':'Notice taken down')})};
  const cmName=()=>{const g=cmG();if(!g)return;
    confirmBox('Rename the league',`<input id="cm-nm" maxlength="30" style="width:100%" value="${esc(g.name)}">`,'Save',async()=>{
      const n=($('#cm-nm').value||'').trim().slice(0,30);if(n.length<2){say('Use at least 2 letters');return}if(n===g.name)return;
      await act(()=>upsert('groups/'+g.id,{name:n,tx:cmTx({a:'rename',n})}),'League renamed')})};
  /* owner (Dec 9): the commissioner sets the draft order or randomizes it; it fills every slot and stops teams claiming */
  const cmOrdSave=async(g,ids,how)=>{const t=NOW(),sl={};Object.keys(g.members).forEach(u=>{sl[u]=null});ids.forEach((u,i)=>{sl[u]={n:i+1,at:t+i}});
    await act(()=>upsert('groups/'+g.id,{draft:{slots:sl,olock:how},tx:cmTx({a:'order',how})}),how==='random'?'Draft order randomized':'Draft order set')};
  const cmScore=()=>{const g=cmG();if(!g)return;const T=lgPTS(g)||PTS,ks=Object.keys(PTS).filter(k=>PTS[k]||T[k]);
    const pre=PTS.rec!=null?`<div class="sc-pre"><button type="button" class="fz-chip" data-scp="1">Full PPR</button><button type="button" class="fz-chip" data-scp=".5">Half PPR</button><button type="button" class="fz-chip" data-scp="0">Standard</button></div>`:'';
    confirmBox('Edit scoring',`${pre}<div class="sc-ed">${ks.map(k=>`<label><span>${esc(LABEL[k]||k)}</span><input type="number" step="0.01" inputmode="decimal" data-sck="${k}" value="${T[k]}"></label>`).join('')}</div><small class="muted">Points per stat. Changes count for every week of this league, past weeks too.</small>`,'Save scoring',async()=>{
      const sc={};let same=true;document.querySelectorAll('[data-sck]').forEach(e=>{const v=Math.round((+e.value||0)*100)/100;sc[e.dataset.sck]=v;if(v!==PTS[e.dataset.sck])same=false});
      await act(()=>upsert('groups/'+g.id,{sc:same?null:sc,tx:cmTx({a:'score'})}),same?'Back to standard scoring':'Scoring saved')});
    setTimeout(()=>document.querySelectorAll('[data-scp]').forEach(b=>b.onclick=()=>{const i=document.querySelector('[data-sck="rec"]');if(i)i.value=b.dataset.scp}),0)};
  const cmPause=async on=>{const g=cmG();if(!g)return;if(draftInfo(g).status!=='live'){say('The draft is not running');return}
    await act(()=>upsert('groups/'+g.id,{draft:on?{paused:NOW()}:{paused:null,resumedAt:NOW()},tx:cmTx({a:on?'pause':'resume'})}),on?'Draft paused':'Draft resumed. The team on the clock has a fresh clock.')};
  /* the draft countdown on the league page ticks without a redraw */
  setInterval(()=>document.querySelectorAll('[data-pdat]').forEach(e=>{const l=+e.dataset.pdat-NOW();if(l<=0)render();else e.textContent=pdCount(l)}),20000);
  const draftPick=window.draftPick=async(g,slot,key,isAuto)=>{
    const fresh=S.groups[g.id]?Object.assign({id:g.id},S.groups[g.id]):g,di=draftInfo(fresh);
    if(di.status!=='live'||di.uid!==ME.uid){say('That pick is no longer yours');return}
    if(dPaused(fresh)){say('The draft is paused. Picks open again when the commissioner resumes it.');return}
    if(ownerOf(fresh,key,null)){say('Someone already drafted that player');return}
    const ok=await act(()=>upsert('groups/'+g.id,{draft:{picks:{[di.i]:Object.assign({uid:ME.uid,key,slot,at:NOW()},isAuto?{auto:true}:{})}}}));
    if(ok){window.__draftLocal&&window.__draftLocal()}
  };
  document.addEventListener('keydown',e=>{if(pk&&e.key==='Escape')closePk();if(sk&&e.key==='Escape')closeSk()});
  document.addEventListener('click',async e=>{
    const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;
    if(a==='lgPanel'){UI.lgp=UI.lgp===t.dataset.v?null:t.dataset.v;UI.lgMenu=false;UI.lgNew=null;if(t.dataset.v==='new')UI.cl=null;render();window.scrollTo(0,0);const f=document.querySelector(UI.lgp==='new'?'#new-name':'#join-code');if(f)f.focus()}
    else if(a==='lgPick'){if(typeof needJoin==='function'&&needJoin('build a lineup'))return;openPk(t.dataset.slot)}
    else if(a==='lgClear'){await setSlot(t.dataset.slot,null)}
    else if(a==='budFill'||a==='budBest'){const g=curGroup();if(!g)return;
      const go=async()=>{const r=autoBuild(g,ME.uid,a==='budBest');
        if(!r){say('The budget is too small to fill every spot.');return}
        const changed=Object.entries(r.patch).filter(([k,v])=>v!==(lineupOf(g.id,ME.uid)[k]||null));
        if(!changed.length){say('That is already the best team your budget allows.');return}
        await saveLineup(g,r.patch,'Built your team with '+money(r.left)+' left to spend')};
      const filled=slotsOf(g).some(x=>pByKey(lineupOf(g.id,ME.uid)[x.k]));
      if(a==='budBest'&&filled)confirmBox('Rebuild your team?','This swaps your current players for the highest-scoring team the budget allows. Players whose stats are in this week stay put.','Rebuild',go);else go()}
    else if(a==='budClear'){const g=curGroup();if(!g)return;
      confirmBox('Clear your whole team?','Every player goes back in the pool and you get all of your budget back. Players whose stats are in this week stay put.','Clear all',async()=>{
        const ro=lineupOf(g.id,ME.uid),patch={};slotsOf(g).forEach(x=>{const p=pByKey(ro[x.k]);if(p&&!(!x.bench&&statsIn(p)))patch[x.k]=null});
        if(Object.keys(patch).length)await saveLineup(g,patch,'Team cleared')})}
    else if(a==='lgSub')openSub(t.dataset.slot)
    else if(a==='chatSend')sendChat();
    else if(a==='chatRxPick'){UI.chatRx=UI.chatRx===t.dataset.id?null:t.dataset.id;refreshChat()}
    else if(a==='chatRx'){const g=curGroup(),id=t.dataset.id,e=t.dataset.e,m=g&&(g.chat||{})[id];if(!m||!g.members[ME.uid])return;
      const cur=(m.r||{})[ME.uid],nx=cur===e?null:e;UI.chatRx=null;
      m.r=Object.assign({},m.r,{[ME.uid]:nx});refreshChat();
      await act(()=>upsert('groups/'+g.id,{chat:{[id]:{r:{[ME.uid]:nx}}}}))}
    else if(a==='recapShare'){const g=curGroup(),r=g&&recapData(g);if(!r)return;
      const mid='m'+NOW()+Math.random().toString(36).slice(2,5);
      await act(()=>upsert('groups/'+g.id,{chat:{[mid]:{u:ME.uid,t:recapText(g,r),at:NOW(),k:'recap',w:r.w}}}),'Recap shared to the league chat')}
    else if(a==='chatDel'){const g=curGroup(),m=g&&(g.chat||{})[t.dataset.id];if(m&&m.u===ME.uid)await act(()=>upsert('groups/'+g.id,{chat:{[t.dataset.id]:null}}),'Message deleted')}
    else if(a==='fcDeal')fcDeal()
    else if(a==='fcRedraw')fcRedraw(+t.dataset.i)
    else if(a==='simStart')simStart()
    else if(a==='simRespin')simRespin(+t.dataset.i)
    else if(a==='simTab'){UI.simTab=t.dataset.v==='def'?'def':'off';if(UI.simTab==='def')UI.simSeenDef=true;render();if(t.classList.contains('sim-next')){const h=document.querySelector('.sim-heads');if(h)window.scrollTo({top:h.getBoundingClientRect().top+scrollY-90,behavior:'smooth'})}}
    else if(a==='simFinish')simFinish()
    else if(a==='simGo')simFinish(true)
    else if(a==='simReset'){UI.sim=null;render()}
    else if(a==='simSeason'){if(UI.sim&&UI.sim.season){say('This team already played its season. Build another team to play again.');return}if(UI.sim){UI.sim.stage='pick';UI.simQ='';UI.simSel='';render();window.scrollTo(0,0)}}
    else if(a==='simBack'){if(UI.sim){UI.sim.stage=UI.sim.season?'season':null;render()}}
    else if(a==='simPick'){UI.simSel=t.dataset.s;document.querySelectorAll('.sim-sc[aria-pressed="true"]').forEach(x=>x.setAttribute('aria-pressed','false'));t.setAttribute('aria-pressed','true');
      const go=$('#sim-go2');if(go){go.disabled=false;go.dataset.s=t.dataset.s;go.textContent='▶ Play as '+t.dataset.s}}
    else if(a==='simGoPick'){if(!t.dataset.s)return;try{document.activeElement.blur()}catch(_){}simRun(t.dataset.s);window.scrollTo(0,0)}
    else if(a==='fcLock')fcLock()
    else if(a==='fcWeek'){UI.fcw=+t.dataset.v;render()}
    else if(a==='fcRow'){const n=+t.dataset.v;UI.fcr=UI.fcr===n?null:n;render()}
    else if(a==='fcBoard'){UI.fcb=t.dataset.v;render()}
    else if(a==='fcView')fcViewSheet(t.dataset.u,+t.dataset.w)
    else if(a==='fcPl'){closeConfirm();openPlayer(t.dataset.id)}
    else if(a==='cmRemove')cmRemove()
    else if(a==='cmLuPick'){const g=cmG();if(g)cmSheet('Set a lineup','Pick the team whose owner is away.',others(g).map(u=>[u,tmRow(g,u,lineupProj(g.id,u)+' projected')]),cmLineup)}
    else if(a==='cmLu')cmLineup(t.dataset.u)
    else if(a==='cmRev')cmRev()
    else if(a==='cmHand')cmHand()
    else if(a==='cmTdl')cmTdl()
    else if(a==='cmNote')cmNote()
    else if(a==='cmName')cmName()
    else if(a==='cmScore')cmScore()
    else if(a==='cmPause'||a==='cmResume')cmPause(a==='cmPause')
    else if(a==='txAll'){UI.txAll=UI.txAll===t.dataset.v?null:t.dataset.v;render()}
    else if(a==='pdSched'){const g=cmG();if(!g)return;const el=document.getElementById('pd-at'),v=t.dataset.v==='clear'?null:el&&el.value?new Date(el.value).getTime():NaN;
      if(v!==null&&!(v>NOW())){say('Pick a date and time in the future');return}
      await act(()=>upsert('groups/'+g.id,{draft:{sched:v}}),v?'Draft set for '+pdWhen(v):'Draft time cleared')}
    else if(a==='trNew')openTrade()
    else if(a==='trCounter'){const g=curGroup(),x=g&&(g.trades||{})[t.dataset.id];if(!x||x.status!=='pending'||x.to!==ME.uid){say('That offer is no longer open');return}openTrade({to:x.from,give:trArr(x.want),want:trArr(x.give),of:x.id})}
    else if(a==='trAccept')tradeAct(t.dataset.id,'accept')
    else if(a==='trDecline')tradeAct(t.dataset.id,'decline')
    else if(a==='trCancel')tradeAct(t.dataset.id,'cancel')
    else if(a==='lgRoster'){const g=curGroup();if(!g||g.ownerId!==ME.uid)return;
      const d=g.draft;if(d&&(d.order||d.status==='live'||d.status==='done')){say('The roster is locked once the draft starts');return}
      const r=readRoster('ro-edit'),n=rosterCount(r);if(n<1||n>ROSTER_TOTAL_MAX){say('Pick between 1 and '+ROSTER_TOTAL_MAX+' spots');return}
      await act(()=>upsert('groups/'+g.id,{roster:cleanRoster(r)}),'Roster saved: '+rosterText(r))}
    else if(a==='lgDraftStart'){const g=curGroup();if(!g||g.ownerId!==ME.uid)return;
      const ids=Object.keys(g.members);if(ids.length<2){say('Invite at least one friend first');return}
      const by=slotClaims(g,ids),order=Array(ids.length).fill(null);Object.entries(by).forEach(([n,u])=>{order[n-1]=u});
      const rest=ids.filter(u=>!order.includes(u)).map(u=>[Math.random(),u]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
      for(let i=0;i<order.length;i++)if(!order[i])order[i]=rest.shift();
      const ck=$('#dclock')?+$('#dclock').value:90;
      await act(()=>upsert('groups/'+g.id,{roster:cleanRoster(g.roster||ROSTER_DEFAULT),draft:{status:'live',order,startedAt:NOW(),clock:ck,picks:{},slots:(g.draft&&g.draft.slots)||{}}}),'The draft has started')}
    else if(a==='cmOrdRand'){const g=cmG();if(!g||draftInfo(g).status!=='pending')return;const ids=Object.keys(g.members).map(u=>[Math.random(),u]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
      confirmBox('Randomize the draft order?','Every team gets a random pick. Teams can no longer claim spots.','Randomize',()=>cmOrdSave(g,ids,'random'))}
    else if(a==='cmOrdSet'){const g=cmG();if(!g||draftInfo(g).status!=='pending')return;const ids=Object.keys(g.members),pick=[];
      const step=()=>{const left=ids.filter(u=>!pick.includes(u));if(left.length===1){pick.push(left[0]);cmOrdSave(g,pick,'set');return}
        cmSheet('Pick '+(pick.length+1)+' of '+ids.length,'Tap the team that picks '+ordinal(pick.length+1)+'.',left.map(u=>[u,tmRow(g,u,'Picks '+ordinal(pick.length+1))]),u=>{pick.push(u);setTimeout(step,50)})};step()}
    else if(a==='cmOrdOpen'){const g=cmG();if(!g)return;await act(()=>upsert('groups/'+g.id,{draft:{olock:null}}),'Teams can claim draft spots again')}
    else if(a==='drSlot'){const g=curGroup();if(!g||!g.members[ME.uid]||draftInfo(g).status!=='pending')return;if(g.draft&&g.draft.olock){say('The commissioner set the draft order');return}
      const n=+t.dataset.n,ids=Object.keys(g.members),by=slotClaims(g,ids);
      if(by[n]&&by[n]!==ME.uid){say(nm(by[n])+' already has pick '+n);return}
      const val=by[n]===ME.uid?null:{n,at:NOW()};
      await act(()=>upsert('groups/'+g.id,{draft:{slots:{[ME.uid]:val}}}),val?'You have the '+ordinal(n)+' pick':'Pick '+n+' is open again')}
  });
})();
