document.addEventListener('change',async e=>{
  const t=e.target,a=t.dataset&&t.dataset.act;if(!a)return;
  if(a==='ptQ'){const q=quietOf();q[t.dataset.w]=+t.value;try{localStorage.setItem('vs-quiet',JSON.stringify(q))}catch(_){}pushSync(true);openNotes()}
  else if(a==='scope'){UI.scope=t.value==='season'?'season':+t.value;UI.more=false;render()}
  else if(a==='bf'){UI.bf[t.dataset.f]=t.value;UI.ppN=24;render()}
  else if(a==='school'){UI.school=t.value;UI.more=false;$('#lb-list').innerHTML=listHTML()}
  else if(a==='grade'){UI.grade=+t.value||0;UI.more=false;$('#lb-list').innerHTML=listHTML()}
  else if(a==='slot'){
    const g=curGroup();if(!g)return;
    await saveLineup(g,{[t.dataset.slot]:t.value||null});
  }
  else if(a==='entryPlayer'){UI.entry.pid=t.value;UI.entry.vals={};$('#entry-fields').innerHTML=entryFields()}
  else if(a==='entryWeek'){UI.entry.week=+t.value}
  else if(a==='gschool'){UI.gschool=t.value;render()}
  else if(a==='t2rank'){UI.rank=t.value;UI.more=false;render()}
  else if(a==='sbl'){UI.sbl=t.value;UI.sbtn=60;render()}
  else if(a==='sbsch'){UI.sbsch=t.value;SBR.pn=10;render()}
  else if(a==='sbdvs'){UI.sbdv=t.value;UI.sbtn=60;render()}
  else if(a==='meSchool'){const o=t.selectedOptions&&t.selectedOptions[0],sc=o&&o.dataset.sec||HOME_SEC;await act(()=>upsert('profiles/'+ME.uid,{school:t.value,sec:sc!==HOME_SEC?sc:''}));window.__secLand=null}
  else if(a==='mePos'){UI.meEntry.vals={};await act(()=>upsert('profiles/'+ME.uid,{pos:t.value}))}
  else if(a==='meName'){const v=t.value.trim();if(v.length>1)await act(()=>upsert('profiles/'+ME.uid,{name:v}));else render()}
  else if(a==='setWeek')act(()=>upsert('config/settings',{week:+t.value}),'Current week set to '+t.value);
  else if(a==='setSample')act(()=>upsert('config/settings',{hideSample:t.checked}),t.checked?'Sample players hidden':'Sample players shown');
  else if(a==='csvApprove'){UI.approve=t.checked;render()}
  else if(a==='csvFile'){
    const f=t.files&&t.files[0];if(!f)return;
    try{const txt=await f.text();const recs=csvRecords(txt);UI.csv={name:f.name,rows:matchRows(recs)};if(!recs.length)say('That file has no rows. Use the template as a guide.');}
    catch(_){say('Could not read that file.')}
    t.value='';render();
  }
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='cmp-q0'||t.id==='cmp-q1'){const s=t.id.slice(-1),ul=document.getElementById('cmp-r'+s);if(ul)ul.innerHTML=t.value.trim().length<2?'':cmpResHTML(s,cmpSearch(t.value));return}
  if(t.id==='chat-in'){UI.chatDraft=t.value}
  else if(t.id==='sbgq'){UI.sbgq=t.value;const l=$('#sb-glist'),D=SBR.data[UI.sb];if(l&&D)l.innerHTML=sbSchedBody(D)}
  else if(t.id==='sbstq'){UI.sbstq=t.value;const l=$('#sb-slist'),D=SBR.data[UI.sb];if(l&&D)l.innerHTML=sbStandBody(D)}
  else if(t.id==='sbtq'){UI.sbtq=t.value;UI.sbtn=60;const l=$('#sb-tlist'),D=SBR.data[UI.sb];if(l&&D)l.innerHTML=sbTeamsBody(D)}
  else if(t.id==='sbq'){UI.sbq=t.value;SBR.pn=10;const l=$('#sb-list');if(l)l.innerHTML=sbPlBody(UI.psec)}
  else if(t.id==='q'){UI.q=t.value;UI.more=false;$('#lb-list').innerHTML=listHTML();const hs=$('#hot-slot');if(hs)hs.hidden=!!UI.q.trim()}
  else if(t.dataset&&t.dataset.act==='fld'){UI.entry.vals[t.dataset.k]=Math.max(0,parseInt(t.value,10)||0)}
  else if(t.dataset&&t.dataset.act==='mfld'){UI.meEntry.vals[t.dataset.k]=Math.max(0,parseInt(t.value,10)||0)}
});
const makeCode=(name,fb)=>((name.replace(/[^A-Za-z]/g,'').slice(0,3)||fb).toUpperCase()+'-'+Math.random().toString(36).slice(2,6).toUpperCase());
/* v971 New league steps: 1 name, 2 format/roster/section (both in #create-form, switched by data-step), 3 invite (after create) */
function lgStep(n){const f=document.getElementById('create-form'),i=document.getElementById('new-name');if(!f||!i)return;
  if(n===2&&!i.value.trim()){say('Give your league a name first');i.focus();return}
  const c=UI.cl||(UI.cl={});c.step=n;c.name=i.value;f.dataset.step=n;const s=document.getElementById('lg5-stp');if(s)s.textContent='Step '+n+' of 3';
  window.scrollTo(0,0);if(n===1)i.focus()}
function lgKeep(e){const f=e.target&&e.target.closest&&e.target.closest('#create-form');if(!f)return;const c=UI.cl||(UI.cl={step:1});areaSync('new-sec');
  const i=document.getElementById('new-name'),m=f.querySelector('input[name=lg-mode]:checked'),sc=document.getElementById('new-sec');
  c.name=i?i.value:'';c.mode=m?m.value:'draft';c.ro=readRoster('ro-new');c.sec=sc&&sc.value;const sz=document.getElementById('new-size');if(sz)c.size=+sz.value;const nb=document.getElementById('new-buy');if(nb)c.buy=+nb.value;const sm=document.getElementById('ro-new-sum');if(sm)sm.textContent=rosterText(c.ro)}
document.addEventListener('input',lgKeep);
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='lg-cap')return;const g=S.groups[t.dataset.gid];if(!g||g.ownerId!==ME.uid)return;
  const v=Math.max(Object.keys(g.members).length,Math.min(LG_MAX,+t.value||LG_SIZE));act(()=>upsert('groups/'+g.id,{size:v}),'League now holds '+v+' teams')});document.addEventListener('change',lgKeep);
document.addEventListener('change',e=>{if(e.target&&e.target.closest&&e.target.closest('#mk-sec-f')){areaSync('mk-sec');const v=document.getElementById('mk-sec');if(v)UI.mk.set.sec=v.value}});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='ro-new-d'&&UI.cl)UI.cl.roOpen=e.target.open},true);
/* the team count chosen on step 2 of New league (or carried through sign-up) */
const newSize=()=>{const e=document.getElementById('new-size');return Math.min(LG_MAX,Math.max(2,+(window.__pendSize||(e&&e.value)||LG_SIZE)))};
async function createGroup(coll,name,stateKey){
  if(needJoin('start a league'))return;
  const code=makeCode(name,'GRP'),now=NOW();
  /* owner (Dec 2026): optional token buy-in, winner take all; the creator pays it too. cb = who created it (earns +100 per member who joins) */
  const nb=document.getElementById('new-buy'),buy=coll==='groups'&&nb&&lgBuyOk()&&LG_BUYS.includes(+nb.value)?+nb.value:0;
  if(buy&&lgBal()<buy){say('You need '+buy.toLocaleString()+' tokens for that buy-in. You have '+lgBal().toLocaleString()+'.');return}
  let ref=null;
  const ok=await act(async()=>{ref=await DB.collection(coll).add(Object.assign({name,code,ownerId:ME.uid,cb:ME.uid,createdAt:now,sec:newSec('new-sec'),members:{[ME.uid]:now},size:newSize()},buy?{buy}:{},coll==='groups'?(()=>{const md=(window.__pendMode||(document.querySelector('input[name=lg-mode]:checked')||{}).value)==='budget'?'budget':'draft';return {mode:md,roster:cleanRoster(window.__pendRoster||readRoster('ro-new'))}})():{}))},'League created. Share code '+code);
  if(ok&&ref){UI[stateKey]=ref.id;UI.member=null;if(buy)await lgPay({id:ref.id,buy,ownerId:ME.uid})}
}
/* owner (Dec 2026): a league with a buy-in asks once, then charges it right after you join; can't afford it = you are taken back out */
const lgBuyAsk=g=>{const b=+(g&&g.buy)||0;if(!b||(g.members||{})[ME.uid])return Promise.resolve(true);
  if(NOBET){say('That league uses a token pot, which the app doesn’t have. Ask for a league without one.');return Promise.resolve(false)}
  if(lgBal()<b){say(`${g.name} has a ${b.toLocaleString()}-token buy-in. You have ${lgBal().toLocaleString()}.`);return Promise.resolve(false)}
  return new Promise(res=>confirmBox('Join '+g.name+'?',`It has a <b>${b.toLocaleString()}-token</b> buy-in. The champion takes the pot. You get it back if you leave ${lgBackTxt(g)}.`,'Pay and join',()=>res(true),()=>res(false)))};
async function lgAfterJoin(coll,id,asked){if(coll!=='groups')return;let g=S.groups[id];
  for(let i=0;i<20&&!g;i++){await new Promise(r=>setTimeout(r,150));g=S.groups[id]}
  if(!g||!(+g.buy))return;
  if(NOBET&&asked)return;   /* already in it from the website: nothing is charged here */
  /* owner (Dec 9): nobody stays in a buy-in league without accepting it. If the code was joined before we could show the buy-in, ask now; No = leave */
  if(!asked&&!lgPaid(ME.uid,id)&&!(await lgBuyAsk(Object.assign({id},g)))){try{await leaveGroupDoc('groups',Object.assign({id},g))}catch(_){}UI.gi=null;say('You didn’t join '+g.name+'.');render();return}
  if(await lgPay(Object.assign({id},g)))return;
  say(`${g.name} has a ${(+g.buy).toLocaleString()}-token buy-in. You have ${lgBal().toLocaleString()}.`);try{await leaveGroupDoc('groups',Object.assign({id},g))}catch(_){}}
async function joinGroup(coll,code,stateKey,quiet){
  if(needJoin('join a league'))return;
  if(!code){say('Enter an invite code');return}
  /* join through the server so non-members never need write access to a league (falls back if the function is not installed) */
  const pre=Object.values(S[coll]||{}).find(x=>x&&x.code===code);   /* full already: say so and do not join */
  if(pre&&!(pre.members||{})[ME.uid]&&(pre.size||coll==='groups')&&Object.keys(pre.members||{}).length>=lgCap(pre)){say('That league is full ('+lgCap(pre)+' teams). Ask the commissioner to add spots.');return}
  if(pre&&!(await lgBuyAsk(pre)))return;
  if(typeof SB!=='undefined'&&SB&&ME.mode==='live'){let r=null,asked=!!pre;const pc=DB.collection(coll).path;
    /* the server refuses a buy-in league unless p_buy matches it (tools/sql/league_buyin_accept.sql); older servers only have the 2-argument join */
    try{r=await SB.rpc('join_league',{p_coll:pc,p_code:code,p_buy:pre?(+pre.buy||0):0});
      if(r&&r.error&&/function|PGRST202|could not find/i.test((r.error.message||'')+(r.error.code||'')))r=await SB.rpc('join_league',{p_coll:pc,p_code:code});
      const m=r&&r.error&&/buy-in (\d+) not accepted/i.exec(r.error.message||'');
      if(m){const b=+m[1];if(!(await lgBuyAsk({id:'',name:'this league',buy:b,ownerId:''})))return;asked=true;r=await SB.rpc('join_league',{p_coll:pc,p_code:code,p_buy:b})}}catch(_){}
    if(r&&r.error&&/full/i.test(r.error.message||'')){say('That league is full');return}
    if(r&&!r.error){if(!r.data){if(quiet)return 'nf';say('No league found for that code');return}UI[stateKey]=r.data;UI.member=null;say('Joined the league');render();await lgAfterJoin(coll,r.data,asked);return}}
  let snap;
  try{snap=await DB.collection(coll).where('code','==',code).get()}catch(_){say('Could not look that code up. Try again.');return}
  const d=snap.docs[0];
  if(!d){if(quiet)return 'nf';say('No league found for that code');return}
  const g=d.data();
  if(g.members&&g.members[ME.uid]){say('You are already in that league');UI[stateKey]=d.id;render();return}
  if((g.size||coll==='groups')&&Object.keys(g.members||{}).length>=lgCap(g)){say('That league is full ('+lgCap(g)+' teams). Ask the commissioner to add spots.');return}
  if(!pre&&!(await lgBuyAsk(g)))return;
  const ok=await act(()=>upsert(coll+'/'+d.id,{members:{[ME.uid]:NOW()}}),'Joined '+g.name);
  if(ok){UI[stateKey]=d.id;UI.member=null;await lgAfterJoin(coll,d.id,true)}
}
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const id=e.target.id;
  if(id==='create-form'){if(e.target.dataset.step!=='2'){lgStep(2);return}const n=$('#new-name').value.trim();if(!n){lgStep(1);say('Give your league a name first');return}
    if(!myProfile()){try{sessionStorage.setItem('vs-pending',JSON.stringify({k:'create',n,m:(document.querySelector('input[name=lg-mode]:checked')||{}).value||'draft',r:readRoster('ro-new'),s:newSize()}))}catch(_){}}
    UI.lgp=null;if((document.querySelector('input[name=lg-mode]:checked')||{}).value==='pk'){if(needJoin('start a league'))return;const now=NOW();let ref=null;
      const ok=await act(async()=>{ref=await DB.collection('fgroups').add({name:n,code:makeCode(n,'PKL'),ownerId:ME.uid,cb:ME.uid,createdAt:now,kind:'pk',sec:newSec('new-sec'),members:{[ME.uid]:now},size:newSize()})},'League created. Send your friends the code.');
      if(ok&&ref){UI.pkli=ref.id;UI.lgk='pk';UI.cl=null;UI.lgNew={k:'pk',id:ref.id};render();window.scrollTo(0,0)}return}
    const gi0=UI.gi;await createGroup('groups',n,'gi');if(UI.gi&&UI.gi!==gi0){UI.cl=null;UI.lgNew={k:'g',id:UI.gi};UI.lgTab='matchup'}UI.lgk='';render();window.scrollTo(0,0)}
  else if(id==='join-form'){const c=$('#join-code').value.trim().toUpperCase();if(!myProfile()&&c){try{sessionStorage.setItem('vs-pending',JSON.stringify({k:'join',c}))}catch(_){}}
    UI.lgp=null;if(await joinGroup('groups',c,'gi',true)==='nf'){if(await joinGroup('fgroups',c,'pkli',true)==='nf')say('No league found for that code');else{UI.lgk='pk';render()}}else{UI.lgk='';render()}}
  else if(id==='pkl-create'){const n=$('#pkl-name').value.trim();if(!n){say('Give your league a name first');return}
    if(needJoin('start a league'))return;const now=NOW();let ref=null;
    const ok=await act(async()=>{ref=await DB.collection('fgroups').add({name:n,code:makeCode(n,'PKL'),ownerId:ME.uid,cb:ME.uid,createdAt:now,kind:'pk',sec:newSec('pkl-sec'),members:{[ME.uid]:now}})},'League created. Send your friends the code.');
    if(ok&&ref){UI.pkli=ref.id;UI.pklNew=false;render()}}
  else if(id==='pkl-join'){const c=$('#pkl-code').value.trim().toUpperCase();UI.pklNew=false;await joinGroup('fgroups',c,'pkli');render()}
  else if(id==='fcreate-form'){const n=$('#fnew-name').value.trim();if(!n){say('Give your league a name first');return}await createGroup('fgroups',n,'fi')}
  else if(id==='fjoin-form')await joinGroup('fgroups',$('#fjoin-code').value.trim().toUpperCase(),'fi');
  else if(id==='me-form'){
    if(needJoin('enter your stats'))return;
    const pr=myProfile(),stat=blank(),w=UI.meEntry.week;
    FIELDS[pr.pos].forEach(k=>{stat[k]=UI.meEntry.vals[k]||0});
    const cur=((S.games[ME.uid]||{}).weeks)||{};
    const wasVerified=hasApproved(ME.uid,w);
    const ok=await act(()=>setDoc('games/'+ME.uid,{weeks:{...cur,[w]:stat}}),wasVerified?'Week '+w+' already has an approved line, so your edit waits for review. The approved line still counts.':'Week '+w+' sent for approval. It counts once an admin approves it.');
    if(ok){UI.meEntry.vals={};}
  }
  else if(id==='entry-form'){
    const p=pByKey(UI.entry.pid);if(!p){say('Choose a player first');return}
    const stat=blank();FIELDS[p.pos].forEach(k=>{stat[k]=UI.entry.vals[k]||0});
    const ok=await act(()=>upsert('verified/'+p.uid,{weeks:{[UI.entry.week]:{status:'approved',stat,at:NOW(),by:ME.uid}}}),p.name+', week '+UI.entry.week+': '+f1(pts(stat))+' pts approved');
    if(ok)UI.entry.vals={};
  }
});
$('#gate').addEventListener('input',onGateInput);
$('#gate').addEventListener('change',onGateInput);
$('#gate').addEventListener('click',e=>{
  const b=e.target.closest('[data-g]');if(!b)return;
  const a=b.dataset.g;
  if(a==='go'){try{localStorage.removeItem('gf-browse')}catch(_){}gateGo()}else if(a==='browse'){try{localStorage.setItem('gf-browse','1')}catch(_){}closeGate();render();say('Looking around as a viewer. Join any time from Account info.')}else if(a==='keep')closeGate();else if(a==='withdraw')gateWithdraw();
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(($('#notif')&&!$('#notif').hidden)||($('#drawer')&&!$('#drawer').hidden))sheetClose();
});

/* v-a11y: every popup (role=dialog) takes focus when it opens, keeps Tab inside, and gives focus back to what opened it when it closes.
   One watcher for all sheets: #cfm sheets, drawers, pickers (.pk-bg), the admin menu. Escape is handled where each popup already had it; the admin menu gets it here. */
(function(){
  const SEL='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',KEEP='#cfm,#drawer,#notif,.pk-bg,.adm-sheet,#gate';
  const vis=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
  const dlgs=()=>[...document.querySelectorAll('[role=dialog][aria-modal=true]')].filter(d=>d.id!=='intro'&&vis(d));
  const foc=d=>[...d.querySelectorAll(SEL)].filter(vis);
  const stack=[];let raf=0;
  const keyOf=d=>d.closest(KEEP)||d.parentElement;
  function sync(){raf=0;const now=dlgs(),keys=new Map(now.map(d=>[keyOf(d),d]));
    for(let i=stack.length-1;i>=0;i--)if(!keys.has(stack[i].k)){const o=stack[i].o;stack.splice(i,1);if(!stack.length&&o&&o.isConnected&&(document.activeElement===document.body||!document.activeElement||!document.activeElement.isConnected||!dlgs().length))try{o.focus({preventScroll:true})}catch(_){}}
    keys.forEach((d,k)=>{const ex=stack.find(x=>x.k===k);
      if(!ex){const a=document.activeElement;stack.push({k,o:a&&a!==document.body?a:null});const f=foc(d);let t=f.find(x=>!x.matches('.tok-x,.lg-x'))||f[0];if(!t){d.tabIndex=-1;t=d}try{t.focus({preventScroll:true})}catch(_){}}
      else if(!d.contains(document.activeElement)&&(document.activeElement===document.body||!document.activeElement||!document.activeElement.isConnected)){const f=foc(d);if(f[0])try{f[0].focus({preventScroll:true})}catch(_){}}});}
  const kick=()=>{if(!raf)raf=requestAnimationFrame(sync)};
  new MutationObserver(kick).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']});
  document.addEventListener('keydown',e=>{
    const ds=dlgs();if(!ds.length)return;const d=ds[ds.length-1];
    if(e.key==='Escape'){const sh=document.querySelector('.adm-sheet');if(sh&&sh.contains(d)){e.preventDefault();sh.click()}return}
    if(e.key!=='Tab')return;const f=foc(d);if(!f.length){e.preventDefault();d.tabIndex=-1;d.focus();return}
    const a=document.activeElement,i=f.indexOf(a);
    if(!d.contains(a)){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}
    else if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus()}
    else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}});
})();


/* ---------- delete profile / delete or leave a group ---------- */
let cfmFn=null,cfmDis=null;
function confirmBox(title,body,label,fn,onDismiss){
  cfmFn=fn;cfmDis=onDismiss||null;const c=$('#cfm');
  c.innerHTML=`<div class="gcard" role="alertdialog" aria-modal="true" aria-labelledby="cfm-t"><h2 id="cfm-t">${esc(title)}</h2><p>${body}</p><div class="gbtns"><button class="btn danger solid" data-c="yes">${esc(label)}</button><button class="btn ghost" data-c="no">Cancel</button></div></div>`;
  c.hidden=false;const b=c.querySelector('[data-c=no]');if(b)b.focus();
}
/* v311: a big wager (25+ tokens and half your balance or more, so every All in) asks once before it is locked. Wagers are still final after that. */
function stakeOk(total,bal){bal=Math.max(1,bal==null?bank(ME.uid):bal);if(!(total>=25&&total*2>=bal))return Promise.resolve(true);
  return new Promise(res=>confirmBox('Lock in '+Math.round(total)+' tokens?',`That is ${Math.min(100,Math.round(total/bal*100))}% of your ${Math.round(bal)} tokens. Wagers can’t be taken back once they are locked in.`,'Lock it in',()=>res(true),()=>res(false)))}
/* v321: removal requests. A player, parent/guardian or coach asks for a name or stat line to come out. Saved in the sender's own doc data/users/<uid>/removal; admins see them under Problems > Removal requests. */
/* owner Dec 14: in the app you can only ask to remove your own player profile; parents and others use the contact email */
const remMine=()=>ME.uid&&ME.mode!=='guest'?meP():null;
function remSheet(){const c=$('#cfm');if(!c)return;const p=remMine();
  if(ME.uid&&ME.mode!=='guest'&&!p){c.innerHTML=`<div class="gcard tok-sheet" role="dialog" aria-modal="true" aria-labelledby="rm-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="rm-t">Request removal</h2><p class="muted">You can only request removal of your own player profile, and your account doesn’t match a player. Parents and guardians: email varsityfantasysupport@gmail.com.</p><div class="gbtns"><button class="btn ghost" data-c="no">Close</button></div></div>`;c.hidden=false;return}
  if(!ME.uid||ME.mode==='guest'){c.innerHTML=`<div class="gcard tok-sheet" role="dialog" aria-modal="true" aria-labelledby="rm-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="rm-t">Request removal</h2><p class="muted">Log in to send a request, or use the contact email on the privacy page.</p><div class="gbtns"><button class="btn ghost" data-c="no">Close</button></div></div>`;c.hidden=false;return}
  c.innerHTML=`<div class="gcard tok-sheet rm-sheet" role="dialog" aria-modal="true" aria-labelledby="rm-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="rm-t">Request removal</h2>
    <p class="muted">Ask for your name and stats to be taken out of Varsity. We remove them once we check the request.</p>
    <label class="fld"><span>Player name</span><input id="rm-n" value="${esc(p.name)}" readonly></label>
    <label class="fld"><span>School</span><input id="rm-s" value="${esc(p.school)}" readonly></label>
    <label class="fld"><span>Anything else (optional)</span><input id="rm-m" maxlength="200" autocomplete="off"></label>
    <label class="fld"><span>Email for a reply</span><input id="rm-e" type="email" maxlength="80" value="${esc(ME.email||'')}" autocomplete="email"></label>
    <div class="gbtns"><button class="btn ghost" data-c="no">Cancel</button><button class="btn" data-act="remSend">Send request</button></div></div>`;
  c.hidden=false}
async function remSend(){const p=remMine();if(!p)return;const g=id=>(($('#'+id)||{}).value||'').trim(),n=p.name;
  const x={id:'r'+Date.now().toString(36),n,s:p.school,w:'player',m:g('rm-m'),e:g('rm-e'),at:NOW(),sp:FG_SPORT,st:'open'};
  try{const ref=DB.doc('data/users/'+ME.uid+'/removal'),sn=await ref.get(),old=(sn.exists&&sn.data().list)||[];await ref.set({list:old.concat([x]).slice(-20)});closeConfirm();say('Request sent. Thank you.')}
  catch(_){say('That didn’t send. Try again in a moment.')}}
function closeConfirm(){const d=cfmDis;cfmFn=null;cfmDis=null;$('#cfm').hidden=true;$('#cfm').innerHTML='';if(d){try{d()}catch(_){}}}
const stripId=g=>{const o=Object.assign({},g);delete o.id;return o};
async function leaveGroupDoc(coll,g){
  const members=Object.assign({},g.members);delete members[ME.uid];
  if(!Object.keys(members).length)return delDoc(coll+'/'+g.id);
  const d=stripId(g);d.members=members;
  if(d.ownerId===ME.uid)d.ownerId=Object.entries(members).sort((a,b)=>(a[1]||0)-(b[1]||0))[0][0];
  return setDoc(coll+'/'+g.id,d);
}
async function deleteProfile(){
  for(const g of myGroups())await leaveGroupDoc('groups',g);
  for(const g of Object.values(S.fgroups).filter(g=>g&&g.members&&g.members[ME.uid]))await leaveGroupDoc('fgroups',g);
  for(const p of ['games/','lineups/','queue/'])await delDoc(p+ME.uid);
  if(ME.admin)await delDoc('verified/'+ME.uid);
  await delDoc('data/users/'+ME.uid+'/seen');
  await delDoc('profiles/'+ME.uid);
}
$('#cfm').addEventListener('click',async e=>{
  if(e.target.id==='cfm'){if(document.querySelector('#cfm .wp-ask,#cfm .sp-must'))return;closeConfirm();return}   /* v553 (owner): the welcome pack invite can't be skipped */
  const b=e.target.closest('[data-c]');if(!b)return;
  if(b.dataset.c==='no'){closeConfirm();return}
  const fn=cfmFn;b.disabled=true;try{await fn()}catch(_){b.disabled=false}closeConfirm();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#cfm').hidden&&!document.querySelector('#cfm .wp-ask,#cfm .sp-must'))closeConfirm()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('fc-tap')){e.preventDefault();fcViewSheet(e.target.dataset.u,+e.target.dataset.w)}});
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');if(!t)return;
  const a=t.dataset.act;
  if(a==='delProfile'){
    confirmBox('Delete your account?','This permanently deletes your login, your profile, every game you entered, your picks and lineups, and removes you from every league. Leagues you started pass to the next member. It cannot be undone.','Delete my account',async()=>{
      if(ME.mode==='live'&&SB){
        try{const {error}=await SB.rpc('delete_my_account');if(error)throw error}catch(_){say('Could not delete your account. Try again.');return}
        try{localStorage.clear();sessionStorage.clear()}catch(_){}
        say('Your account was deleted');await signOut();return}
      const ok=await act(deleteProfile);
      if(!ok)return;
      if(ME.mode==='demo'){try{localStorage.removeItem('gsd-demo-profile')}catch(_){}}
      UI.gi=null;UI.fi=null;seenInit=false;say('Your profile was deleted');location.hash='#me';openGate();
    });
  }else if(a==='delGroup'||a==='leaveGroup'){
    const coll=t.dataset.coll,g=(coll==='groups'?S.groups:S.fgroups)[t.dataset.id];if(!g)return;
    /* owner (Dec 2026): buy-ins come back if the league is deleted before a champion (lgd), or if you leave before the draft (r) */
    const buy=coll==='groups'?+g.buy||0:0,paid=buy&&lgPaid(ME.uid,g.id),champ=buy?(()=>{try{return lgChamp(g)}catch(_){return null}})():null,
      last=Object.keys(g.members).length<=1,back=paid&&(!lgBuyLock(g)),refAll=buy&&!champ&&lgPaid(ME.uid,g.id)&&!Object.keys(g.members).some(u=>+(lgOf(u,'lgb')[g.id]||{}).w);
    if(a==='delGroup')confirmBox('Delete '+g.name+'?','This deletes the league for all '+Object.keys(g.members).length+' members, with its lineups, matchups and standings.'+(refAll?(NOBET?' Tokens put in on the website go back to everyone.':' Every buy-in is refunded.'):'')+' It cannot be undone.','Delete league',async()=>{
      if(refAll)try{await lgSave('lgd',g.id,NOW())}catch(_){say('That did not save. Try again.');return}
      if(await act(()=>delDoc(coll+'/'+g.id),g.name+' was deleted')){UI.gi=null;UI.fi=null}
    });
    else confirmBox('Leave '+g.name+'?','You come off this league’s standings. You can rejoin later with the invite code.'+(paid?NOBET?(back||(last&&!champ)?' The tokens you put in on the website come back.':' The tokens you put in on the website stay in the league.'):(back?` Your ${buy.toLocaleString()}-token buy-in comes back.`:last&&!champ?' You are the last team, so every buy-in is refunded.':' Your buy-in stays in the pot.'):''),'Leave league',async()=>{
      if(paid&&(back||(last&&!champ)))try{await lgSave(back?'lgb':'lgd',g.id,back?{r:1}:NOW())}catch(_){say('That did not save. Try again.');return}
      if(await act(()=>leaveGroupDoc(coll,g),'You left '+g.name)){UI.gi=null;UI.fi=null}
    });
  }
});

/* ---------- start ---------- */
/* position overrides for signed-up players too, so a profile created as WR reads as QB everywhere */
function fixProfilePos(p){if(p&&p.role==='player'&&String(p.name||'').trim().toLowerCase()==='amaree maye'&&p.school==='Bishop\'s'){p.pos='QB';p.posLabel='QB'}}
/* v574 (owner: "it takes ~10 s before it knows it is my account"): logged-in accounts start loading right after the saved login is read (before the admin checks),
   and your OWN profile and picks documents are fetched on their own first (two tiny queries), so your name, tokens and Locker show at once instead of waiting
   for the whole league's profiles and picks (everybody's data, the slow part). The full collections still replace them when they arrive. */
/* owner Dec 14: right after sign-up the app used to show for a few seconds before the profile step (team, name) opened. Now the sign-in screen stays up on a short "setting up" card until we know whether this account still needs the profile step, then goes straight to it (or into the app). */
function setupWait(){if(ME.mode!=='live'||!ME.uid||VA||S.loaded.profiles||S.meChk===ME.uid||window.__sw)return;window.__sw=1;
  const g=$('#gate');g.innerHTML='<div class="gcard" role="status"><h2>Setting up your account</h2><p class="muted">One moment…</p></div>';g.hidden=false;document.body.style.overflow='hidden';
  const t0=Date.now(),iv=setInterval(()=>{const known=S.loaded.profiles||S.meChk===ME.uid;if(!known&&Date.now()-t0<10000)return;clearInterval(iv);window.__sw=0;
    if(!$('#gate').querySelector('[role=status]'))return;if(mustSetup())openName();else closeGate()},120)}
async function meFirst(){const u=ME.uid;if(!u||ME.mode!=='live'||!DB)return;
  const [p,k]=await Promise.all([DB.doc('profiles/'+u).get().catch(()=>null),DB.doc('picks/'+u).get().catch(()=>null)]);
  if(ME.uid!==u)return;let ch=false;
  if(p&&S.meChk!==u){S.meChk=u;ch=true}   /* v-fast: we know whether this account has a profile, so the profile step can open without the full list */
  const cu=S.meCache===u;   /* v-quick: the copy saved on this device (meQuick) is replaced by the fresh one */
  if(!S.loaded.profiles&&p&&(!S.profiles[u]||cu)){if(p.exists)S.profiles[u]=Object.assign({},p.data(),{id:u});else delete S.profiles[u];ch=true}
  if(!S.loaded.picks&&k&&(!S.picks[u]||cu)){if(k.exists)S.picks[u]=Object.assign({},k.data(),{id:u});else delete S.picks[u];ch=true}
  if(p&&k){S.meCache=null;meSave();if(ME.early){earlyEnd();ch=true}}
  if(ch)touch()}
/* v-quick (owner: "each time i refresh the app it takes a long time to render my account"): your own profile and picks are saved on this device,
   and on the next open the app shows your account from that copy at once, before the login check and the network answer. Until the fresh copy
   arrives (ME.early) nothing is written: touch() only redraws and buttons that change data wait. A login that is gone goes back to the guest screen. */
/* owner Dec 8 (the slow part was after the intro, while leagues loaded): your own leagues are saved too (g), and shown from the saved copy at once */
function meSave(){const u=ME.uid;if(!u||ME.mode!=='live'||VA||!S.profiles[u])return;
  try{let g=null;if(S.loaded.groups&&!S.gCache){g={};for(const id in S.groups){const x=S.groups[id];if(x&&x.members&&x.members[u])g[id]=x}}
    else{const o=JSON.parse(localStorage.getItem('vs-me')||'null');g=o&&o.u===u&&o.g||null}
    const j=JSON.stringify({u,p:S.profiles[u],k:S.picks[u]||null,g});if(j.length<1500000)localStorage.setItem('vs-me',j)}catch(_){}}
function meQuick(){try{if(sessionStorage.getItem('varsity-viewas'))return;
  const v=JSON.parse(localStorage.getItem('varsity-auth')||'null'),us=v&&(v.user||(v.currentSession&&v.currentSession.user)),c=JSON.parse(localStorage.getItem('vs-me')||'null');
  if(!us||!us.id||!c||c.u!==us.id||!c.p||!(v.refresh_token||(v.currentSession&&v.currentSession.refresh_token)))return;
  if(us.last_sign_in_at&&Date.parse(us.last_sign_in_at)<REAUTH_AT)return;
  ME.uid=us.id;ME.email=us.email;ME.created=Date.parse(us.created_at)||0;ME.mode='live';ME.early=1;ME.quick=1;ME.earlyAt=Date.now();
  S.profiles[us.id]=c.p;if(c.k)S.picks[us.id]=c.k;S.meChk=us.id;S.meCache=us.id;
  if(c.g&&!S.loaded.groups&&Object.keys(c.g).length){S.groups=Object.assign({},c.g);S.gCache=1}touch()}catch(_){}}
function meQuickUndo(){if(!ME.quick)return;const u=ME.uid;ME.early=0;ME.quick=0;earlyTap=null;if(S.meCache===u){delete S.profiles[u];delete S.picks[u];S.meCache=null}if(S.meChk===u)S.meChk=null;if(S.gCache){S.groups={};S.gCache=0;gTap=null}ME.uid=null;ME.mode='guest';try{if(!localStorage.getItem('varsity-auth'))localStorage.removeItem('vs-me')}catch(_){}}
/* v1004 (owner: admin PIN + Continue "isnt really working"): a tap that changes data waits for the fresh copy at most EARLY_MS, then runs anyway
   (once, on the same button). Before, it was dropped, and if the fresh copy never came every data-act button stayed dead. */
const EARLY_MS=2500;let earlyTap=null,gTap=null;
function earlyEnd(){if(!ME.early)return;ME.early=0;const b=earlyTap;earlyTap=null;if(b&&b.isConnected)setTimeout(()=>b.click(),0)}
setInterval(()=>{if(ME.early&&Date.now()-(ME.earlyAt||0)>EARLY_MS){earlyEnd();touch()}},500);
document.addEventListener('click',e=>{if(!ME.early||!e.target.closest)return;const b=e.target.closest('[data-act]');if(!b)return;
  if(Date.now()-(ME.earlyAt||0)>EARLY_MS){earlyEnd();return}e.preventDefault();e.stopImmediatePropagation();earlyTap=b},true);
/* leagues shown from the saved copy: a tap on a league page waits for the fresh leagues (then runs once), so nothing is ever decided on an old copy (draft picks, trades) */
document.addEventListener('click',e=>{if(!S.gCache||ME.early||!e.target.closest)return;const b=e.target.closest('#main [data-act]');if(!b||!/^(groups|league)$/.test(UI.view))return;
  e.preventDefault();e.stopImmediatePropagation();gTap=b},true);
function gCacheEnd(){if(!S.gCache)return;S.gCache=0;const b=gTap;gTap=null;if(b&&b.isConnected)setTimeout(()=>b.click(),0)}
/* v998 (owner): a league's team cap is kept by the app itself. Members are counted in join order (the commissioner
   first); anyone past the cap, e.g. two people taking the last spot at the same moment, is not in the league.
   Fantasy leagues without a size hold LG_MAX; Pick 'em leagues without one have no cap. Removed members (null) drop out. */
function lgTrim(g,k){
  if(!g||!g.members)return;const m={};for(const u in g.members)if(g.members[u])m[u]=g.members[u];
  if(g.size||k==='groups'){const cap=lgCap(g),ids=Object.keys(m).sort((a,b)=>(a===g.ownerId?-1:b===g.ownerId?1:0)||(+m[a]||0)-(+m[b]||0));
    if(ids.length>cap)ids.slice(cap).forEach(u=>delete m[u])}
  g.members=m}
const SUB_LAST={};
function subscribe(){
  if(window.__subOn)return;window.__subOn=1;
  const cols={profiles:'profiles',games:'games',verified:'verified',queue:'queue',groups:'groups',fgroups:'fgroups',lineups:'lineups',picks:'picks',mocks:'mocks'};
  Object.entries(cols).forEach(([k,path])=>DB.collection(path).onSnapshot(snap=>{
    const o={};snap.docs.forEach(d=>{o[d.id]=Object.assign({},d.data(),{id:d.id})});
    /* perf (owner Dec 8: "the app is moving really slow"): the 20 s backstop and every Realtime ping re-download whole collections; when nothing in one
       changed (and no local edit replaced an entry since), keep the old copy and skip touch(), so pages, caches (_rev) and the saved account are not rebuilt for nothing */
    {const sig=JSON.stringify(o),L=SUB_LAST[k],cur=S[k];
     if(L&&L.sig===sig&&cur===L.o&&S.loaded[k]&&Object.keys(cur).every(id=>cur[id]===L.e[id])&&Object.keys(L.e).length===Object.keys(cur).length)return;
     SUB_LAST[k]={sig,o,e:Object.assign({},o)}}
    if(k==='profiles'){Object.values(o).forEach(fixProfilePos);if(!window.__dataAt)window.__dataAt=performance.now()}   /* first data in: app load time (useLoadTime) */
    if(k==='groups'||k==='fgroups')Object.values(o).forEach(g=>lgTrim(g,k));
    S[k]=o;S.loaded[k]=true;if(k==='groups'){gCacheEnd();if(ME.uid)meSave()}if((k==='profiles'||k==='picks')&&ME.uid&&o[ME.uid]){S.meCache=null;meSave()}if(ME.early&&S.loaded.profiles&&S.loaded.picks)earlyEnd();touch();
  },err=>{S.err[k]=err&&err.code;S.loaded[k]=true;if(k==='groups'&&S.gCache){S.groups={};gCacheEnd()}touch()}));
  DB.doc('config/settings').onSnapshot(s=>{S.settings=s.exists?s.data():{};S.loaded.settings=true;touch()},()=>{S.loaded.settings=true;touch()});
  if(ME.uid)DB.doc('data/users/'+ME.uid+'/seen').onSnapshot(s=>{S.seen=s.exists?s.data():null;S.loaded.seen=true;touch()},()=>{S.loaded.seen=true;touch()});
}
/* v849 (owner Nov 29): ONLINE MODE of the standalone Varsity Bowl iPhone app. The app opens this page as varsityfantasy.com/?vbapp=1: only a login / account panel and Varsity Bowl are shown (no fantasy app, packs or leagues);
   logged-in players get their own cards and cloud saves, exactly like Minigames > Varsity Bowl. Panel: PLAY, LOG OUT, DELETE MY ACCOUNT (App Store rule), BACK TO VARSITY BOWL. sessionStorage 'vs-vbapp' keeps the mode after login reloads. */
const VBAPP=(()=>{try{if(/[?&]vbapp=1/.test(location.search))sessionStorage.setItem('vs-vbapp','1');return sessionStorage.getItem('vs-vbapp')==='1'}catch(_){return /[?&]vbapp=1/.test(location.search)}})();
if(VBAPP){document.documentElement.classList.add('vbapp');const st=document.createElement('style');
  st.textContent='html.vbapp body>header,html.vbapp .mast-mini,html.vbapp main.wrap,html.vbapp .dr,html.vbapp #intro{display:none!important}html.vbapp body{background:#000!important}'
  +'#vbp{position:fixed;inset:0;z-index:60;background:#05080f;color:#fff;display:flex;align-items:center;justify-content:center;padding:20px;font:600 16px/1.4 system-ui,-apple-system,sans-serif}'
  +'#vbp .b{max-width:360px;width:100%;text-align:center}#vbp img{width:84px;height:84px}#vbp h2{margin:8px 0 4px;font-size:24px;letter-spacing:.04em}#vbp p{margin:0 0 16px;opacity:.75;font-weight:500;font-size:14px;word-break:break-word}'
  +'#vbp button{display:block;width:100%;margin:8px 0;padding:14px;border-radius:12px;border:0;font:700 16px system-ui;color:#fff;background:#243049}#vbp button.go{background:#2fb344}#vbp button.dl{background:none;color:#ff8d8d;font-size:14px;margin-top:20px}';
  document.head.appendChild(st)}
function vbAppBack(){try{sessionStorage.removeItem('vs-vbapp')}catch(_){}
  const C=window.Capacitor;location.href=C&&C.isNativePlatform&&C.isNativePlatform()?'capacitor://localhost/':'tools/gridiron/varsity-bowl.html?app=1'}
function vbAppStart(){
  const live=ME.mode==='live'&&!!ME.uid,p=document.createElement('div');p.id='vbp';
  p.innerHTML='<div class="b"><img src="logo.png" alt=""><h2>VARSITY BOWL</h2><p>'+(live?'Logged in as '+String(ME.email||'your account').replace(/</g,'&lt;'):'Log in to play with the cards you pack in Varsity Fantasy.')+'</p>'
   +(live?'<button class="go" data-vba="play">PLAY WITH MY CARDS</button><button data-vba="back">BACK TO VARSITY BOWL</button><button data-vba="out">LOG OUT</button><button class="dl" data-act="delProfile">Delete my account</button>'
   :'<button class="go" data-vba="in">LOG IN OR CREATE ACCOUNT</button><button data-vba="back">BACK TO VARSITY BOWL</button>')+'</div>';
  document.body.appendChild(p);
  p.addEventListener('click',e=>{const t=e.target.closest('[data-vba]');if(!t)return;const a=t.dataset.vba;
    if(a==='play')vbOpen();else if(a==='back')vbAppBack();else if(a==='out')signOut();else if(a==='in')openAuth()});
  if(!live){/* the login screen covers the panel for visitors, so it gets its own way back */
    const bk=document.createElement('button');bk.textContent='< Back to Varsity Bowl';bk.style.cssText='position:fixed;z-index:100;left:12px;top:calc(10px + env(safe-area-inset-top,0px));padding:10px 14px;border-radius:10px;border:0;background:rgba(5,12,30,.8);color:#fff;font:700 14px system-ui';
    bk.onclick=vbAppBack;document.body.appendChild(bk)}
  if(live)setTimeout(vbOpen,600)}
async function boot(){
  /* v314: if the login library did not load with the page, try each source again here (8 s each) before calling the app offline */
  if(NEEDS_SERVER&&!(window.supabase&&window.supabase.createClient)){
    for(const u of ['vendor/supabase.min.js?r='+Date.now(),'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'].filter(u=>location.hostname!=='localhost'||!/^https:/.test(u))){   /* localhost = the iPhone app: it only runs code that shipped inside it */
      await new Promise(r=>{const el=document.createElement('script');el.src=u;el.onload=el.onerror=()=>r();document.head.appendChild(el);setTimeout(r,8000)});
      if(window.supabase&&window.supabase.createClient)break}}
  DL={save:async({filename,data})=>{const b=data instanceof Blob?data:new Blob([data]);const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}};
  if(window.supabase&&window.supabase.createClient){
    if(/type=recovery/.test(location.hash+location.search))try{sessionStorage.setItem('vs-recover','1')}catch(_){}   /* reset-email link: the client signs in from the URL before any listener runs */
    SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'varsity-auth'}});
    DB=supaDb(SB);
    meQuick();
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(_){}   /* v397: ask the browser not to clear the saved login */
    const TO=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('timeout')),ms))]);   /* v987: a slow server can no longer leave boot (and every click) hanging */
    let session=null;try{session=(await TO(SB.auth.getSession(),8000)).data.session}catch(_){}
    /* v605 (owner: stay logged in on a device): getSession() comes back empty when the saved login's 1-hour token has run out and the refresh call fails (weak signal on open, app waking up), and the app then showed the login screen although the device still holds a good refresh token. Retry the refresh a few times before treating the person as logged out; only a refresh token the server rejects ends the login. */
    if(!session){let rt=null;try{const v=JSON.parse(localStorage.getItem('varsity-auth')||'null');rt=v&&(v.refresh_token||(v.currentSession&&v.currentSession.refresh_token))}catch(_){}
      for(let i=0;rt&&!session&&i<4;i++){if(i)await new Promise(r=>setTimeout(r,[0,1000,2500,5000][i]));
        try{const {data,error}=await TO(SB.auth.refreshSession({refresh_token:rt}),8000);if(data&&data.session){session=data.session;break}
          if(error&&error.status&&error.status>=400&&error.status<500)break}catch(_){}}}
    /* v371: a session from a login before REAUTH_AT is logged out once on this device, so everyone signs in again with email + password */
    if(session&&session.user&&session.user.last_sign_in_at&&Date.parse(session.user.last_sign_in_at)<REAUTH_AT){try{await SB.auth.signOut({scope:'local'})}catch(_){}session=null;try{sessionStorage.setItem('vs-reauth','1')}catch(_){}}
    if(ME.quick&&!(session&&session.user&&session.user.id===ME.uid))meQuickUndo();ME.quick=0;   /* v1004: ME.quick, not ME.early: the early hold can time out before the login check ends */
    let earlyOn=false;try{earlyOn=!!session&&!sessionStorage.getItem('varsity-viewas')}catch(_){}
    if(session){ME.uid=session.user.id;ME.email=session.user.email;ME.created=Date.parse(session.user.created_at)||0;ME.mode='live';if(earlyOn){meFirst();subscribe()}/* v574: data starts loading now, not after the admin checks */ /* v544 (owner: refresh was slow for admins): the two admin checks run together, and the admin lists start loading right away instead of after the whole app has loaded */
      try{const [a,b]=await TO(Promise.all([SB.rpc('is_admin_account'),SB.rpc('is_admin')]),6000);ME.adminAcct=!!a.data;ME.admin=!!(a.data&&b.data)}catch(_){}
      if(ME.admin){try{SB.rpc('admin_touch').then(()=>{},()=>{})}catch(_){}}   /* v605: an unlocked admin gets another 365 days each time the app opens (admin_touch, tools/sql/admin_stay_unlocked.sql) */
      if(ME.admin)setTimeout(()=>{try{if(AD.rows===null&&!AD.loading)adLoad();if(DASH.use===null&&!DASH.loading)dashLoad()}catch(_){}},0)}
    else{ME.uid=null;ME.mode='guest';ME.admin=false}
    try{const v=JSON.parse(sessionStorage.getItem('varsity-viewas')||'null');if(v&&v.uid&&ME.admin&&ME.mode==='live'&&v.uid!==ME.uid){VA={uid:v.uid,name:v.name||'this member',real:ME.uid};ME.uid=v.uid;ME.mode='readonly'}else sessionStorage.removeItem('varsity-viewas')}catch(_){}
    window.AUTH_READY=true;
    if(session){try{sessionStorage.removeItem('vs-reauth');sessionStorage.removeItem('vs-late')}catch(_){}const g=$('#gate');if(g&&!g.hidden&&g.querySelector('#au-form'))closeGate();setupWait()}
    if(session&&(()=>{try{return sessionStorage.getItem('vs-recover')}catch(_){return null}})()){AUTH.mode='newpw';AUTH.err='';openAuth()}
    SB.auth.onAuthStateChange((ev,s)=>{if(window.__admIn&&ev==='SIGNED_IN')return;   /* v1004: admin PIN log-in reloads by itself after admin_unlock */
      if((ev==='SIGNED_IN'&&s&&s.user.id!==(VA?VA.real:ME.uid))||(ev==='SIGNED_OUT'&&ME.uid))location.reload();if(ev==='PASSWORD_RECOVERY'){try{sessionStorage.setItem('vs-recover','1')}catch(_){}AUTH.mode='newpw';AUTH.err='';openAuth()}
      /* v-stay: boot gave up on a slow login check (weak signal, update downloading) but the saved login then came through: use it instead of showing the login screen. Once per tab. */
      if(s&&s.user&&ME.mode==='guest'&&(ev==='INITIAL_SESSION'||ev==='TOKEN_REFRESHED'||ev==='SIGNED_IN')){try{if(sessionStorage.getItem('vs-late'))return;sessionStorage.setItem('vs-late','1')}catch(_){return}location.reload()}});
  }else if(NEEDS_SERVER){
    DB=memDb();ME.uid=null;ME.mode='offline';ME.admin=false;setTimeout(libRetry,1500);
  }else{
    DB=memDb();ME.uid='me';ME.admin=true;ME.mode='demo';
    try{const p=JSON.parse(localStorage.getItem('gsd-demo-profile')||'null');if(p)await DB.doc('profiles/me').set(p)}catch(_){}
  }
  window.AUTH_READY=true;
  setTimeout(()=>{if(!S.loaded.profiles){S.timeout=true;touch()}},10000);
  subscribe();touch();
  if(VBAPP)vbAppStart();
}
