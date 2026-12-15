/* account notice (v374): picks/<uid>.ban={m:reason} shows a full-screen "Account banned" screen to that user only. Remove the field to lift it. */
function banCheck(){const pk=ME.uid&&(S.picks[ME.uid]||{}),b=pk&&pk.ban,ap=pk&&pk.appeal;let el=document.getElementById('ban-scr');
  if(!b){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='ban-scr';el.setAttribute('role','alertdialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
  /* v382: the admin's message is shown, and the person can send one appeal (picks/<uid>.appeal = {t,at,st:'open'|'denied',r:reply}) */
  const A=!ap?`<div class="ban-ap"><label for="ban-t">Think this is a mistake? Tell an admin why.</label><textarea id="ban-t" maxlength="500" rows="4" placeholder="Write your appeal"></textarea><button class="btn" type="button" data-ban="appeal">Send appeal</button></div>`
    :ap.st==='denied'?`<div class="ban-ap"><b>Appeal denied</b>${ap.r?`<p>${esc(ap.r)}</p>`:''}</div>`
    :`<div class="ban-ap"><b>Appeal sent</b><p>An admin will look at it. Your message: ${esc(ap.t||'')}</p></div>`;
  const h=`<div class="ban-c"><div class="ban-ic" aria-hidden="true">⛔</div><h2>Account banned</h2><p>Your Varsity account has been banned${b.m?':':'.'}</p>${b.m?`<p class="ban-m">${esc(b.m)}</p>`:''}${A}</div>`;
  if(el.innerHTML!==h)el.innerHTML=h}
document.addEventListener('click',async e=>{const x=e.target.closest&&e.target.closest('[data-ban=appeal]');if(!x||!ME.uid)return;
  const t=(($('#ban-t')||{}).value||'').trim();if(t.length<5){say('Write a few words first.');return}
  const ap={t:t.slice(0,500),at:NOW(),st:'open'};x.disabled=true;
  try{await upsert('picks/'+ME.uid,{appeal:ap});S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{appeal:ap});banCheck()}catch(_){x.disabled=false;say('That did not send. Try again.')}});
function giftPopup(){if(_gPop||!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks||!S.loaded.profiles)return;
  const seen=+((S.picks[ME.uid]||{}).gsn)||0,nw=giftsIn(ME.uid).filter(x=>(+x.at||0)>seen).sort((a,b)=>a.at-b.at);if(!nw.length)return;
  const c=$('#cfm');if(!c||!c.hidden)return;_gPop=true;const last=nw[nw.length-1].at;
  const wm=nw.filter(x=>x.m);
  if(wm.length&&!_gRev){   /* v605 (owner): a gift's message opens first, big; the gift itself shows after the tap */
    c.innerHTML=`<div class="gcard tok-sheet gf-pop gp-msg" role="dialog" aria-modal="true" aria-labelledby="gp-t"><div class="gp-ic">💌</div><h2 id="gp-t">${wm.length>1?'You got messages!':esc(nm(wm[0].from))+' sent you a message'}</h2>
      ${wm.slice(-3).map(x=>`<p class="gp-big">“${esc(x.m)}”</p>${wm.length>1?`<p class="gp-by">${av(nm(x.from),x.from,24,x.from)} ${esc(nm(x.from))}</p>`:''}`).join('')}
      <div class="gbtns"><button class="btn" data-act="gpOpen">Open your gift 🎁</button></div></div>`;c.hidden=false;return}
  const ln=x=>x.c?`<b>a ${esc((RAR[x.r]||RAR.l).n)} ${esc(cardInfo(x.c).name)} card</b>`:x.a?`<b>${Math.floor(x.a)} tokens</b>`:`<b>${esc((ITEM[x.i]||{}).n||'an item')}</b>`;
  c.innerHTML=`<div class="gcard tok-sheet gf-pop" role="dialog" aria-modal="true" aria-labelledby="gp-t"><div class="gp-ic">🎁</div><h2 id="gp-t">${nw.length>1?'You got '+nw.length+' gifts!':'You got a gift!'}</h2>
    <ul class="gp-l">${nw.slice(-6).map(x=>`<li>${av(nm(x.from),x.from,28,x.from)}<span class="gp-tx"><b>${esc(nm(x.from))}</b> sent you ${ln(x)}${x.m?`<small class="muted">“${esc(x.m)}”</small>`:''}</span>${x.c?`<span class="gp-art" style="--rc:${(RAR[x.r]||RAR.l).c}">${cardArt(x.c,x.r||'l',50)}</span>`:''}${x.i&&ITEM[x.i]?`<span class="gp-art" style="--rc:${RAR[ITEM[x.i].r].c}" title="${esc(ITEM[x.i].n)}">${itemArt(x.i,50)}</span>`:''}</li>`).join('')}</ul>
    <div class="gbtns"><button class="btn" data-act="gpOk" data-at="${last}">Awesome!</button></div></div>`;c.hidden=false}
/* v386 (owner): admin messages. Admin controls can attach a message to a ban, gift or removal: picks/<uid>.an = {id:{m,t,at}} (m = the admin's
   message, t = what happened); shown once as a "Message from Varsity" pop-up, seen time in picks/<uid>.ansn. */
var _anPop=false;
function anPopup(){if(_anPop||!ME.uid||ME.mode==='guest'||ME.mode==='readonly'||ME.mode==='offline'||!S.loaded.picks||!S.loaded.profiles)return;
  const pk=S.picks[ME.uid]||{},seen=+pk.ansn||0,nw=Object.entries(pk.an||{}).map(([id,x])=>Object.assign({id},x)).filter(x=>x&&(+x.at||0)>seen).sort((a,b)=>a.at-b.at);if(!nw.length)return;
  const c=$('#cfm');if(!c||!c.hidden)return;_anPop=true;const last=nw[nw.length-1].at;
  c.innerHTML=`<div class="gcard tok-sheet gf-pop" role="dialog" aria-modal="true" aria-labelledby="an-t"><div class="gp-ic">📣</div><h2 id="an-t">Message from Varsity</h2>
    <ul class="gp-l">${nw.slice(-5).map(x=>`<li class="gp-an"><span class="gp-tx">${x.m?`<span class="gp-big">“${esc(x.m)}”</span>`:''}<b>${esc(x.t||'')}</b></span></li>`).join('')}</ul>
    <div class="gbtns"><button class="btn" data-act="anOk" data-at="${last}">OK</button></div></div>`;c.hidden=false}
/* v607 (owner): a posted announcement also opens as a big pop-up (once per announcement per device); closing it also hides the top banner. */
var _ancPop=false;
function annPopup(){if(_ancPop||!ME.uid||ME.mode==='offline'||UI.view==='admin')return;
  const a=S.settings&&S.settings.ann;if(!(a&&a.id&&a.text&&(!a.until||+new Date(a.until)>Date.now())))return;
  let x='';try{x=localStorage.getItem('vs-ann-x')||''}catch(_){}if(x===a.id)return;
  const c=$('#cfm');if(!c||!c.hidden)return;_ancPop=true;const warn=a.kind==='warn';
  c.innerHTML=`<div class="gcard tok-sheet gf-pop gp-msg" role="dialog" aria-modal="true" aria-labelledby="anc-t"><div class="gp-ic">${warn?'⚠️':'📣'}</div><h2 id="anc-t">${warn?'Heads up':'Announcement'}</h2>
    <p class="gp-big">${esc(a.text)}</p><div class="gbtns"><button class="btn" data-act="ancOk" data-id="${esc(a.id)}">Got it</button></div></div>`;c.hidden=false}
async function giftSend(){const to=GF.to;if(!to||!S.profiles[to]){say('Pick who it’s for.');return}
  const id='g'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),x={to,at:NOW()};if(GF.m.trim())x.m=GF.m.trim().slice(0,60);
  if(GF.kind==='t'){const left=Math.floor(bank(ME.uid));if(!(GF.a>=1)||GF.a>left){say('You can’t send that many tokens right now.');return}x.a=Math.floor(GF.a)}
  else{if(!GF.i||invHas(ME.uid,GF.i)<1){say('Pick an item you own.');return}x.i=GF.i}
  const ok=await act(()=>upsert('picks/'+ME.uid,{gft:{[id]:x}}),`Gift sent to ${nm(to)}`);
  if(ok){S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{gft:Object.assign({},(S.picks[ME.uid]||{}).gft,{[id]:x})});_gIn.at=0;GF.i='';GF.m='';closeConfirm();render()}}

/* League trophy: the league's owner designs it (shape, metal, base, engraving) for TRO_TOK tokens once; edits after that are free.
   Saved on the league doc as trophy={sh,mt,fn,bs,ti,nm,sb,by,at} (fn finish, ti 1|2 base height, sb second engraved line; older trophies lack them and get the defaults); shown at the top of the league with the current leader. */
const TRO_TOK=500;
const TRO_SH=()=>[['cup','Cup'],['ball',FG_SPORT==='bb'?'Basketball':'Football'],['star','Star'],['shield','Shield'],['ring','Ring'],['plate','Plate'],['pennant','Pennant']];
const TRO_FN=[['shine','Polished'],['brushed','Brushed'],['matte','Matte']],TRO_TI=[['1','Short'],['2','Tall']];
const TRO_MT={gold:['Gold','#FFD25A','#B07A10'],silver:['Silver','#EEF2F6','#8C99A8'],bronze:['Bronze','#E3A66A','#8A5320'],plat:['Platinum','#D7ECF7','#6F97B5'],ruby:['Ruby','#FF6F81','#9E1B2E'],emerald:['Emerald','#55E39A','#13774A'],sapphire:['Sapphire','#8DB8FF','#1F4FB8'],onyx:['Onyx','#6B7486','#1A1E27']};
const TRO_BS={walnut:['Walnut','#6B4426','#3E2614'],black:['Black','#2A2F3A','#12151C'],marble:['Marble','#ECEAE4','#B9B5AB'],navy:['Navy','#2A4C8A','#14264A'],crimson:['Crimson','#A3283A','#5A0F1B'],forest:['Forest','#2E6B48','#15361F']};
function trophySVG(t,sz){t=t||{};const M=TRO_MT[t.mt]||TRO_MT.gold,B=TRO_BS[t.bs]||TRO_BS.walnut,sh=t.sh||'cup',fn=t.fn||'shine',tall=String(t.ti)==='2',sb=(t.sb||'').slice(0,20).toUpperCase(),u='tg'+hash(JSON.stringify(t)+sz);
  const g=`url(#${u})`;let top='';
  if(sh==='cup')top=`<path d="M30 14h60v20c0 20-13 34-30 34S30 54 30 34z" fill="${g}"/><path d="M30 20H16c0 14 8 22 18 22M90 20h14c0 14-8 22-18 22" fill="none" stroke="${M[2]}" stroke-width="5"/><rect x="54" y="66" width="12" height="14" fill="${M[2]}"/>`;
  else if(sh==='ball')top=FG_SPORT==='bb'?`<circle cx="60" cy="42" r="28" fill="${g}"/><path d="M32 42h56M60 14v56M40 22c10 10 10 30 0 40M80 22c-10 10-10 30 0 40" stroke="${M[2]}" stroke-width="3" fill="none"/><rect x="54" y="68" width="12" height="12" fill="${M[2]}"/>`
    :`<ellipse cx="60" cy="42" rx="34" ry="21" transform="rotate(-25 60 42)" fill="${g}"/><path d="M47 48l26-12M52 39l4 7M58 36l4 7M64 33l4 7" stroke="${M[2]}" stroke-width="3"/><rect x="54" y="64" width="12" height="16" fill="${M[2]}"/>`;
  else if(sh==='star')top=`<path d="M60 10l9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3z" fill="${g}"/><rect x="54" y="62" width="12" height="18" fill="${M[2]}"/>`;
  else if(sh==='shield')top=`<path d="M60 10l30 10v20c0 18-13 30-30 38-17-8-30-20-30-38V20z" fill="${g}"/><path d="M60 22l18 6v12c0 11-8 19-18 24-10-5-18-13-18-24V28z" fill="none" stroke="${M[2]}" stroke-width="3"/>`;
  else if(sh==='plate')top=`<ellipse cx="60" cy="40" rx="30" ry="30" fill="${g}"/><ellipse cx="60" cy="40" rx="21" ry="21" fill="none" stroke="${M[2]}" stroke-width="2.5"/><circle cx="60" cy="40" r="6" fill="${M[2]}"/><rect x="55" y="68" width="10" height="12" fill="${M[2]}"/>`;
  else if(sh==='pennant')top=`<rect x="34" y="10" width="4" height="70" rx="1" fill="${M[2]}"/><path d="M38 14l52 14-52 16z" fill="${g}"/><path d="M44 22l30 7-30 8" fill="none" stroke="${M[2]}" stroke-width="2"/><rect x="30" y="74" width="12" height="6" fill="${M[2]}"/>`;
  else top=`<circle cx="60" cy="42" r="26" fill="none" stroke="${g}" stroke-width="12"/><path d="M48 18l12-10 12 10z" fill="${M[1]}"/><rect x="54" y="66" width="12" height="14" fill="${M[2]}"/>`;
  const grad=fn==='brushed'?`<linearGradient id="${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${M[2]}"/><stop offset=".35" stop-color="${M[1]}"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset=".65" stop-color="${M[1]}"/><stop offset="1" stop-color="${M[2]}"/></linearGradient>`
    :fn==='matte'?`<linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M[1]}"/><stop offset="1" stop-color="${M[2]}" stop-opacity=".85"/></linearGradient>`
    :`<linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${M[1]}"/><stop offset="1" stop-color="${M[2]}"/></linearGradient>`;
  const nmT=esc((t.nm||'CHAMPION').slice(0,16).toUpperCase());
  const plaque=sb?`<rect x="34" y="95" width="52" height="13" rx="1" fill="${M[1]}"/><text x="60" y="101" text-anchor="middle" font-size="6" font-weight="800" font-family="system-ui,sans-serif" fill="${M[2]}">${nmT}</text><text x="60" y="106.5" text-anchor="middle" font-size="4.3" font-weight="700" font-family="system-ui,sans-serif" fill="${M[2]}">${esc(sb)}</text>`
    :`<rect x="36" y="96" width="48" height="10" rx="1" fill="${M[1]}"/><text x="60" y="104" text-anchor="middle" font-size="7" font-weight="800" font-family="system-ui,sans-serif" fill="${M[2]}">${nmT}</text>`;
  const base=tall?`<g transform="translate(6 -6) scale(.9)">${top}</g><path d="M40 66h40l5 10H35z" fill="${B[1]}"/><rect x="32" y="76" width="56" height="12" rx="1.5" fill="${B[2]}"/><rect x="32" y="76" width="56" height="2" fill="${B[1]}"/><path d="M30 88h60l2 4H28z" fill="${B[1]}"/>`
    :`${top}<path d="M38 80h44l6 12H32z" fill="${B[1]}"/>`;
  return `<svg class="tro-svg" viewBox="0 0 120 120" width="${sz}" height="${sz}" role="img" aria-label="${esc((t.nm||'League')+' trophy')}"><defs>${grad}</defs>
    ${base}<rect x="26" y="92" width="68" height="18" rx="2" fill="${B[2]}"/>${plaque}</svg>`}
function trophyCard(g,st){const t=g.trophy,own=g.ownerId===ME.uid;
  if(!t)return own?`<section class="card tro-card tro-none"><div><b>Give your league a trophy</b><small class="muted">Design the trophy your champion plays for: shape, metal, finish, base and a two-line engraving. ${TRO_TOK.toLocaleString()} tokens, edits free after.</small></div><button class="btn" data-act="troOpen" data-gid="${esc(g.id)}">Design trophy</button></section>`:'';
  const lead=st&&st[0],poc=(()=>{try{const x=poBuild(g);return x&&x.champion}catch(_){return null}})();
  return `<section class="card tro-card"><div class="tro-art">${trophySVG(t,110)}</div><div class="tro-tx"><span class="lbl">League trophy</span><h3>${esc(t.nm||g.name)}</h3>
    <p class="muted">${poc?`Champion: <b>${nmC(poc,esc(poc===ME.uid?'You':nm(poc)))}</b>`:lead?`Leader: <b>${nmC(lead.uid,esc(lead.uid===ME.uid?'You':nm(lead.uid)))}</b> · ${lead.rec.w}-${lead.rec.l}`:'No leader yet'}. The champion keeps it on their profile.</p>${own?`<button class="btn ghost sm" data-act="troOpen" data-gid="${esc(g.id)}">Edit trophy</button>`:''}</div></section>`}
const TR={gid:'',sh:'cup',mt:'gold',fn:'shine',bs:'walnut',ti:'1',nm:'',sb:''};
function troSheet(){const g=S.groups[TR.gid];if(!g){closeConfirm();return}const paid=!!(g.trophy||((invOf(ME.uid).tro||{})[g.id]));
  const ch=(k,list)=>list.map(([v,l])=>`<button type="button" class="chip" data-act="troSet" data-k="${k}" data-v="${v}" aria-pressed="${TR[k]===v}">${esc(l)}</button>`).join('');
  $('#cfm').innerHTML=`<div class="gcard tok-sheet tro-sheet" role="dialog" aria-modal="true" aria-labelledby="tr-t"><button type="button" class="tok-x" data-c="no" aria-label="Close">✕</button><h2 id="tr-t">${esc(g.name)} trophy</h2>
    <div class="tro-prev">${trophySVG(TR,170)}</div>
    <div class="gf-sec"><b>Shape</b><div class="chips">${ch('sh',TRO_SH())}</div></div>
    <div class="gf-sec"><b>Metal</b><div class="chips">${Object.entries(TRO_MT).map(([v,m])=>`<button type="button" class="chip tro-sw" data-act="troSet" data-k="mt" data-v="${v}" aria-pressed="${TR.mt===v}"><i style="background:linear-gradient(135deg,${m[1]},${m[2]})"></i>${m[0]}</button>`).join('')}</div></div>
    <div class="gf-sec"><b>Finish</b><div class="chips">${ch('fn',TRO_FN)}</div></div>
    <div class="gf-sec"><b>Base</b><div class="chips">${Object.entries(TRO_BS).map(([v,b])=>`<button type="button" class="chip tro-sw" data-act="troSet" data-k="bs" data-v="${v}" aria-pressed="${TR.bs===v}"><i style="background:linear-gradient(135deg,${b[1]},${b[2]})"></i>${b[0]}</button>`).join('')}</div></div>
    <div class="gf-sec"><b>Base height</b><div class="chips">${ch('ti',TRO_TI)}</div></div>
    <label class="fld"><span>Engraving (up to 16 letters)</span><input id="tr-nm" maxlength="16" value="${esc(TR.nm)}" placeholder="${esc(g.name.slice(0,16))}"></label>
    <label class="fld"><span>Second line, optional (up to 20)</span><input id="tr-sb" maxlength="20" value="${esc(TR.sb||'')}" placeholder="${new Date().getFullYear()} champion"></label>
    <div class="gbtns"><button class="btn ghost" data-c="no">Cancel</button><button class="btn" data-act="troSave" ${!paid&&bank(ME.uid)<TRO_TOK?'disabled':''}>${paid?'Save trophy':'Save · '+TRO_TOK.toLocaleString()+' tokens'}</button></div></div>`;
  $('#cfm').hidden=false}
async function troSave(){const g=S.groups[TR.gid];if(!g||g.ownerId!==ME.uid){say('Only the league’s owner can design its trophy.');return}
  const v=invOf(ME.uid),paid=!!(g.trophy||((v.tro||{})[g.id]));if(!paid&&bank(ME.uid)<TRO_TOK){say(`You need ${TRO_TOK.toLocaleString()} tokens.`);return}
  const t={sh:TR.sh,mt:TR.mt,fn:TR.fn,bs:TR.bs,ti:TR.ti,nm:(TR.nm||g.name).slice(0,16),sb:(TR.sb||'').trim().slice(0,20),by:ME.uid,at:NOW()};
  if(!paid){const patch={sp:(+v.sp||0)+TRO_TOK,tro:Object.assign({},v.tro,{[g.id]:1})},prevPk=S.picks[ME.uid];S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{inv:Object.assign({},v,patch)});
    try{await upsert('picks/'+ME.uid,{inv:patch})}catch(_){S.picks[ME.uid]=prevPk;say('That did not save. Try again.');return}}
  const ok=await act(()=>upsert('groups/'+g.id,{trophy:t}),'Trophy saved');if(ok){S.groups[g.id]=Object.assign({},g,{trophy:t});closeConfirm();render()}}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='pt-q'){const q=nmNorm(t.value);document.querySelectorAll('.pt-t').forEach(x=>{x.hidden=!!q&&!nmNorm(x.dataset.v).includes(q)})}else if(t.id==='bnd-q'){UI.bndQ=t.value;UI.bndN=12;const p=t.selectionStart;render();const n=$('#bnd-q');if(n){n.focus();try{n.setSelectionRange(p,p)}catch(_){}}}else if(t.id==='gf-q'){GF.q=t.value;GF._focus=true;giftSheet()}else if(t.id==='gf-m')GF.m=t.value;else if(t.id==='gf-a'){GF.a=+t.value;const b=document.querySelector('[data-act=gfSend]'),l=Math.floor(bank(ME.uid));if(b)b.disabled=!(GF.to&&GF.a>=1&&GF.a<=l);document.querySelectorAll('[data-act=gfAmt]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.v===GF.a)))}else if(t.id==='tr-nm'||t.id==='tr-sb'){TR[t.id==='tr-nm'?'nm':'sb']=t.value;const pv=document.querySelector('.tro-prev');if(pv)pv.innerHTML=trophySVG(TR,170)}});
document.addEventListener('change',e=>{if(e.target.id==='gf-i'){GF.i=e.target.value;giftSheet()}});
document.addEventListener('change',e=>{const t=e.target;if(['lk-sc','lk-ps','lk-r','lk-st','lk-so'].includes(t.id)){UI[{'lk-sc':'lkSc','lk-ps':'lkPs','lk-r':'lkR','lk-st':'lkSt','lk-so':'lkSo'}[t.id]]=t.value;UI.lkN=30;render()}});
/* v444: the next 30 cards load by themselves when the Show more button scrolls near the screen (the button stays for keyboards and screen readers) */
let _lkMoreT=0;addEventListener('scroll',()=>{const b=document.getElementById('lk-more');if(!b||Date.now()-_lkMoreT<400)return;if(b.getBoundingClientRect().top<innerHeight+500){_lkMoreT=Date.now();UI.lkN=(UI.lkN||30)+30;render()}},{passive:true});
document.addEventListener('input',e=>{const t=e.target;if(t.id!=='lk-q')return;UI.lkQ=t.value;UI.lkN=30;const pos=t.selectionStart;render();const f=document.getElementById('lk-q');if(f){f.focus();try{f.setSelectionRange(pos,pos)}catch(_){}}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,v=t.dataset.v;
  if(a==='ntPhone')ntPhoneAsk();
  else if(a==='ntPhoneOff'){localStorage.setItem('vs-push','off');pushOff();say('Phone notifications are off');if(UI.notifView==='settings')openNotes()}
  else if(a==='shBuy')shopBuy(v);
  else if(a==='gfOpen'){if(!ME.uid||ME.mode==='guest'){openGate&&openGate();return}if(t.dataset.to)GF.to=t.dataset.to;giftSheet()}
  else if(a==='ptPick'){PT.t=v;document.querySelectorAll('.pt-t').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===v)));const b=document.querySelector('[data-act=ptGo],[data-act=spGo]');if(b){b.disabled=false;b.innerHTML=ptLabel()}}
  else if(a==='ptGo'){if(!PT.t)return;const c=$('#cfm');if(c)c.hidden=true;packOpen(PT.k,PT.h,PT.d,PT.t)}
  else if(a==='gfTo'){GF.to=GF.to===v?'':v;giftSheet()}
  else if(a==='gfKind'){GF.kind=v;giftSheet()}
  else if(a==='gfAmt'){GF.a=+v;giftSheet()}
  else if(a==='gfItem'){GF.i=GF.i===v?'':v;const g=document.querySelector('.gf-items'),y=g?g.scrollTop:0;giftSheet();const g2=document.querySelector('.gf-items');if(g2)g2.scrollTop=y}
  else if(a==='anOk'){const at=+t.dataset.at||NOW();closeConfirm();_anPop=false;S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{ansn:at});upsert('picks/'+ME.uid,{ansn:at}).catch(()=>{})}
  else if(a==='ancOk'){try{localStorage.setItem('vs-ann-x',t.dataset.id||'')}catch(_){}closeConfirm();_ancPop=false;render()}
  else if(a==='gpOpen'){closeConfirm();_gPop=false;_gRev=true;giftPopup()}
  else if(a==='gpOk'){const at=+t.dataset.at||NOW();closeConfirm();_gPop=false;_gRev=false;S.picks[ME.uid]=Object.assign({},S.picks[ME.uid],{gsn:at});upsert('picks/'+ME.uid,{gsn:at}).catch(()=>{})}
  else if(a==='gfSend')giftSend();
  else if(a==='wpOpen')wpOpen();
  else if(a==='spOpen')spSheet();
  else if(a==='spGo')spGo();
  else if(a==='remOpen')remSheet(t.dataset.n,t.dataset.s);
  else if(a==='remSend')remSend();
  else if(a==='troOpen'){const g=S.groups[t.dataset.gid];if(!g)return;Object.assign(TR,{gid:g.id,sh:'cup',mt:'gold',fn:'shine',bs:'walnut',ti:'1',nm:'',sb:''},g.trophy||{});troSheet()}
  else if(a==='troSet'){TR[t.dataset.k]=v;troSheet()}
  else if(a==='troSave')troSave();
});
function viewShop(){
  const can=ME.uid&&ME.mode!=='guest'&&ME.mode!=='readonly';
  const head=`<div class="head hd-min"><h2><span class="sr-only">Shop</span></h2><p>Get packs with tokens. Open them in your <a href="#locker">Locker</a>.</p></div>`;
  if(!can)return `<div class="hd-row">${head}</div>`+'<p class="empty">Log in to get packs.</p>';
  const v=invOf(ME.uid),bal=bank(ME.uid);
  let body='';
    const dd=(+fgRec(ME.uid).days||0)%30,fd=(+fgRec(ME.uid).days||0)%7,adDone=(v.fr||{}).ad===TODAY();
    const myLg=myGroups().filter(g=>g.ownerId===ME.uid);
    /* v1011 (owner, mockup C): ONE top card: big white balance, Invite as the only gold action (growth), the daily free pack as a
       dark secondary, a thin 7-step Rookie streak; Gift, Locker and Transfer portal drop to a quiet link row under it */
    const svg=(d,w)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" aria-hidden="true">${d}</svg>`;
    const inv=refQ()?`<div class="sx-inv"><div class="sx-row"><span class="sx-ic">${svg('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M18 8v6M15 11h6"/>',22)}</span><div><b>Invite a friend</b><small>You both get <em>+${REF_PAY2.toLocaleString()} tokens</em> and a free ${esc(PACKS[REF_PK].n)} in ${REF_SPN[FG_SPORT]}.</small></div></div><button class="btn sx-go" data-act="refShare">Invite a friend</button></div>`:'';
    const ad=`<div class="sx-row sx-ad"><span class="sx-ic">${svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.5-2.5z"/>',22)}</span><div><b>${adDone?'Free pack opened':'Free pack ready'}</b><small>${adDone?'Back tomorrow for another.':'Watch a short video. Once a day.'}</small></div><button class="btn sx-ad-b${inv?'':' sx-go'}" data-act="pkAd" ${adDone?'disabled':''}>${adDone?'Tomorrow':'Watch ad'}</button></div>`;
    const top=`<section class="card sh-top"><span class="sx-l">Your tokens</span><b class="sx-n">${coinIc(ME.uid)}${Math.round(bal).toLocaleString()}</b>${inv}${ad}
      <div class="sx-wk" aria-label="${fd} of 7 days to a free Pro pack"><span>Streak</span><span class="sx-seg">${Array.from({length:7},(_,i)=>`<i${i<fd?' class="on"':''}></i>`).join('')}</span><span>${fd} of 7 to a Pro pack</span></div><p class="sx-30">Day ${dd} of 30: a <b>Champion pack</b> at 30</p></section>
    <nav class="sh-links" aria-label="More">
      <button type="button" data-act="gfOpen">${svg('<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-3-5-4-5-1.5S10 9 12 9zM12 9c1.5-3 5-4 5-1.5S14 9 12 9z"/>',20)}Gift<small>to a friend</small></button>
      <a href="#locker">${svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M7.5 7h2M14.5 7h2M7.5 10h2M14.5 10h2M9 14v2M15 14v2"/>',20)}Locker<small>your items</small></a>
      <a href="#portal">${svg('<path d="M4 8h14l-3-3M20 16H6l3 3"/>',20)}Trade<small>swap cards</small></a></nav>`;
    const extras=`<div>
      <section class="card sh-tro"><div><b>League trophy</b><small class="muted">${myLg.length?`Design the trophy for a league you run · ${TRO_TOK.toLocaleString()} tokens`:'Start a league to design its trophy.'}</small></div>${myLg.map(g=>`<button class="btn ghost sm" data-act="troOpen" data-gid="${esc(g.id)}">${esc(g.name)}${g.trophy?' · edit':''}</button>`).join('')}</section></div>`;
    body=`
      ${shopHTML()}<h3 class="sh-h">Packs</h3><div class="lk-packs sh-packs">${Object.entries(PACKS).filter(([k,P])=>!P.off&&!(P.gear&&FG_SPORT==='bb')&&pkSportOk(P)).sort((a,b)=>a[1].tok-b[1].tok)/* owner: cheapest pack first, most expensive last */.map(([k,P])=>P.pick?pkpShopCard(k,P,bal):`<article class="card lk-pack lk-${k}"><div class="lk-art">${lkArt(k,P.c,P.cards?(P.c===1?'card':'cards'):'items')}</div><h3>${esc(P.n)}</h3><small class="lk-ct">${P.c} ${P.cards?(P.c===1?'card':'cards'):(P.c===1?'item':'items')}</small>
      <details class="lk-odds"><summary>Odds</summary><p class="muted">${P.only?P.only:P.spc?'Special player cards only · Prizm, Ticket, Hot Streak, Playbook and more · Epic or better':P.duo?'Duo cards only · two teammates on one double-sided card · Epic or better · unlocks parlays':P.team?'You pick the team · its player and team cards only':P.gear?'Bobblehead gear only · arm sleeves and back plates':P.cards?'Player and team cards only':P.cos?(ACH_CHANCE[k]?`Cosmetics, plus a ${ACH_CHANCE[k]}% Immortal card chance per item`:'Cosmetics only'):'Cosmetics and cards'} · ${P.c} ${P.cards?(P.c===1?'card':'cards'):(P.c===1?'item':'items')}${P.g?` · the last one is ${RAR[P.g].n} or better, the rest are random`:P.c===1?', random rarity':', all random'}</p><ul>${Object.entries(P.odds).map(([r,p])=>`<li><span style="color:${RAR[r].c}">${RAR[r].n}</span><b>${p}%</b></li>`).join('')}${ACH_CHANCE[k]?`<li><span style="color:${RAR.x.c}">${RAR.x.n} card (per slot)</span><b>${ACH_CHANCE[k]}%</b></li>`:''}</ul><small class="muted">Each ${P.cards?'card':'item'} rolls these odds${P.g?`, except the last one, which is at least ${RAR[P.g].n}`:''}. Duplicate ${P.cards?'cards':P.cos&&!ACH_CHANCE[k]?'cosmetics':'cosmetics and cards'} turn into tokens.</small></details>
      ${pkBuyBtn(k,P,bal)}</article>`).join('')}</div>`+extras;
  return `<div class="hd-row">${meBack()}${head}</div>`+top+body;   /* v1005 (owner): the masthead says SHOP, so the page title is gone; (i) sits on the back row */
}
function viewLocker(){
  const can=ME.uid&&ME.mode!=='guest'&&(ME.mode!=='readonly'||!!VA);   /* v522 (owner): admin view-as can open the person's Locker (view only, writes are blocked below) */
  const head=`<div class="head hd-min"><h2><span class="sr-only">My Locker</span></h2><p>Everything you have pulled. Tap a cosmetic to equip it. Epic+ pulls get a walkout ${ii('walkout')}</p></div>`;
  if(!can)return `<div class="hd-row">${head}</div>`+'<p class="empty">Log in to keep your items.</p>';
  const ownN=cosOwnCount(ME.uid),totN=cosTotal(),cardN=Object.keys(cardsOf(ME.uid)).reduce((n,id)=>n+cardVers(ME.uid,id).length,0)+achOwned(ME.uid).length,pct=Math.min(100,ownN/Math.max(1,totN)*100);
  const v=invOf(ME.uid),bal=bank(ME.uid),eq=v.eq||{};
  const BHON=false&&FG_SPORT!=='bb',tab=['cards','cos','boost','bnd'].concat(BHON?['av']:[]).includes(UI.lk)?UI.lk:'cards';   /* v427 (owner): the Locker opens on Cards */
  const tabs=`<div class="lk-seg" role="tablist" aria-label="Locker">${[['cards','Cards','🃏',cardN],['av','Avatar','🧑',''],['cos','Cosmetics','🎨',ownN],['boost','Boosts','⚡',''],['bnd','Binder','📒','']].filter(x=>x[0]!=='av'||BHON).map(([k,l,e,n])=>`<button role="tab" data-act="lkTab" data-v="${k}" aria-selected="${tab===k}" aria-pressed="${tab===k}"><span class="lk-tl">${l}</span>${n!==''?`<em>${n}</em>`:''}</button>`).join('')}</div>`;
  /* v1005 (owner): one slim progress line instead of the four-box strip (tokens live in the header) */
  const top=`<section class="lk-prog"><div class="lk-pl"><b>Collection <em>${ownN} of ${totN}</em></b><small>${cardN} card${cardN===1?'':'s'} · ${ownN} cosmetic${ownN===1?'':'s'}</small></div><div class="lk-bar" role="progressbar" aria-label="Collection" aria-valuemin="0" aria-valuemax="${totN}" aria-valuenow="${ownN}"><i style="width:${pct.toFixed(1)}%"></i></div></section>`;
  let body='';
  if(tab==='av'){
    /* v400: your bobblehead + its gear slots (arm sleeves, back plate). Gear comes from the Accessories pack. */
    const ord={x:-1,m:0,l:1,e:2,r:3,u:4,c:5},slots=[['bhSleeve','Arm sleeves','No sleeves',{k:'bhSleeve',bh:{c:'#f0bc8c'}}],['bhPlate','Back plate','Grey plate',{k:'bhPlate',bh:{c:'#b9c1cd'}}]];
    body=`<section class="card bh-card"><div id="bh-host" class="bh-host"><div class="bh-load">Loading your bobblehead…</div></div><small class="muted">Drag to spin it. Tap it for a bobble. Dress it with gear from the <a href="#shop">Accessories pack</a>.</small></section>`+
      slots.map(([k,l,dn,dx])=>{const cur=eq[k],list=ITEMS.filter(x=>x.k===k&&invHas(ME.uid,x.id)).sort((p,q)=>ord[p.r]-ord[q.r]),on=cur&&invHas(ME.uid,cur);
        return `<section class="card lk-items"><div class="qh"><h3>${l}</h3><span class="muted">${list.length} of ${ITEMS.filter(x=>x.k===k).length}</span></div>
          <div class="lk-grid"><button class="lk-it ${on?'':'on'}" data-act="lkEq" data-k="${k}" data-v="">${bhArt(dx,48)}<b>${dn}</b><small class="muted">Default</small></button>
          ${list.map(x=>`<button class="lk-it r-${x.r} ${cur===x.id?'on':''}" style="--rc:${RAR[x.r].c}" data-act="lkEq" data-k="${k}" data-v="${x.id}" title="${esc(x.d)}">${itemArt(x.id,48)}<b>${esc(x.n)}</b><small style="color:${RAR[x.r].c}">${RAR[x.r].n}</small></button>`).join('')}</div></section>`}).join('');
  }else if(tab==='cards'){
    const P=cardPools(),mine=cardsOf(ME.uid),ord={x:-1,m:0,l:1,e:2,r:3,u:4,c:5},T=['p','t','d','s'].includes(UI.lkC)?UI.lkC:'a',N=UI.lkN||30;
    const best=id=>cardR(ME.uid,id);
    /* v433 (owner): cards in the Locker are shown big, like the card view, with the holo shine and a slow tilt always on */
    /* v444 (owner: "more fluid"): the grid fills the row. Columns = as many ~200 px cards as fit (2 on phones), and the card size follows the column width, so
       there is no dead space and cards can never overlap (the card is always narrower than its column). */
    const LKW=Math.max(260,Math.min(innerWidth,1180)-64),LKC=LKW<520?2:Math.floor(LKW/200),LKH=Math.max(150,Math.min(264,Math.floor(((LKW-(LKC-1)*12)/LKC-6)/.72)));
    /* v423 (owner): the Cards tab opens on All, highest overall first. Teams rank by their top 3 players, Duos by the average of the two. */
    const tOvr={};for(const q of players()){const o=ovrOf(q.key);if(o)(tOvr[q.school]=tOvr[q.school]||[]).push(o)}
    const cOvr=id=>id.startsWith('tc:')?(()=>{const a=(tOvr[id.slice(3)]||[]).sort((x,y)=>y-x).slice(0,3);return a.length?a.reduce((x,y)=>x+y,0)/a.length:0})():id.startsWith('dc:')?duoKeys(id).reduce((t,k)=>t+ovrOf(k),0)/2:ovrOf(id.split(':').pop());
    const ids0=Object.keys(mine).filter(id=>cardVers(ME.uid,id).length&&(T==='a'?/^(pc|tc|dc|sc):/.test(id):id.startsWith(T==='t'?'tc:':T==='d'?'dc:':T==='s'?'sc:':'pc:'))).map(id=>({id,o:cOvr(id)})).sort((a,b)=>b.o-a.o||ord[best(a.id)]-ord[best(b.id)]||cardInfo(a.id).name.localeCompare(cardInfo(b.id).name)).map(x=>x.id);
    /* v432 (owner): search, team and position filters on your cards */
    const cq=nmNorm(UI.lkQ||''),cinf=id=>{const ks=id.startsWith('dc:')?duoKeys(id):id.startsWith('tc:')?[]:[id.split(':').pop()],ps=ks.map(pByKey).filter(Boolean);return {sch:id.startsWith('tc:')?[id.slice(3)]:ps.map(q=>q.school),pos:ps.map(q=>q.pos==='DEF'?(q.sub||'DEF'):q.pos),nm:ps.map(q=>q.name).concat(id.startsWith('tc:')?[id.slice(3)]:[]).join(' ')}};
    const infos={};ids0.forEach(id=>{infos[id]=cinf(id)});
    const lkSch=[...new Set(ids0.flatMap(id=>infos[id].sch))].sort(),lkPos=[...new Set(ids0.flatMap(id=>infos[id].pos))].sort();
    const lkSts=[...new Set(ids0.filter(id=>id.startsWith('sc:')).map(id=>id.split(':')[1]))].filter(x=>SPEC[x]);
    const ids=ids0.filter(id=>{const f=infos[id];return (!UI.lkSc||f.sch.includes(UI.lkSc))&&(!UI.lkPs||f.pos.includes(UI.lkPs))&&(!UI.lkR||cardVers(ME.uid,id).includes(UI.lkR))&&(!UI.lkSt||id.startsWith('sc:'+UI.lkSt+':'))&&(!cq||nmNorm(f.nm+' '+f.sch.join(' ')).includes(cq))});
    /* v436 (owner): more ways to filter and sort your cards: rarity you own, special style, and a sort (overall / rarity / name / team) */
    /* v444 (owner): no Sort menu any more: every list of cards is highest overall first (ids0 is already in that order) */
    /* (owner, later the same night): the All list is ordered by what a card returns, best boost first (same value as Top Cards on the Props tab: special = its own boost,
       Duo = its rolled boost, player and team = CARD_PCT of the best version you own); ties go to the higher overall. The other type chips stay highest overall first. */
    const bV=id=>{const r=best(id);return id.startsWith('sc:')?((SPEC[id.split(':')[1]]||{pc:{}}).pc[r]||0):id.startsWith('dc:')?(cardRoll(id,r)||0):(cardRoll(id,r)||0)};
    /* v450 (owner): a Sort dropdown on the Cards tab (UI.lkSo); with nothing chosen it keeps the order above (All = best boost first, other chips = highest overall first) */
    const LK_SO=[['','Default'],['boost','Best boost first'],['ovr','Overall, high to low'],['ovrl','Overall, low to high'],['rar','Rarity, best to worst'],['rarl','Rarity, worst to best'],['name','Name, A to Z'],['sch','School, A to Z']],sk=(T==='a'||T==='t'?'rar':'ovr')/* owner Nov 29: All and Teams default to rarity, then overall */,ro={x:-1,m:0,l:1,e:2,r:3,u:4,c:5},nmOf=id=>cardInfo(id).name,schOf=id=>(infos[id].sch[0]||'');
    const byN=(x,y)=>nmOf(x).localeCompare(nmOf(y));
    ids.sort({boost:(x,y)=>bV(y)-bV(x)||cOvr(y)-cOvr(x)||byN(x,y),ovr:(x,y)=>cOvr(y)-cOvr(x)||bV(y)-bV(x)||byN(x,y),ovrl:(x,y)=>cOvr(x)-cOvr(y)||byN(x,y),rar:(x,y)=>(ro[best(x)]??9)-(ro[best(y)]??9)||cOvr(y)-cOvr(x)||byN(x,y),rarl:(x,y)=>(ro[best(y)]??9)-(ro[best(x)]??9)||cOvr(x)-cOvr(y)||byN(x,y),name:byN,sch:(x,y)=>schOf(x).localeCompare(schOf(y))||cOvr(y)-cOvr(x)||byN(x,y)}[sk]);
    const vers=Object.keys(mine).reduce((n,id)=>n+cardVers(ME.uid,id).length,0),nP=Object.keys(mine).filter(i=>i.startsWith('pc:')&&cardVers(ME.uid,i).length).length,nT=Object.keys(mine).filter(i=>i.startsWith('tc:')&&cardVers(ME.uid,i).length).length;
    const tiers=RAR_ORD.slice().reverse().map(r=>`<li><span style="color:${RAR[r].c}">${RAR[r].n}</span><b>+${BOOST_RNG[r]}%</b></li>`).join('');
    const dots=id=>`<span class="lk-vers">${RAR_ORD.map(r=>`<i style="--rc:${RAR[r].c}" class="${(mine[id]||{})[r]?'on':''}" title="${RAR[r].n}"></i>`).join('')}</span>`;
    const AC=achOwned(ME.uid).sort((a,b)=>ovrOf(achInfo(b).key)-ovrOf(achInfo(a).key)||ACH[achParse(b).t].pct-ACH[achParse(a).t].pct||achInfo(a).name.localeCompare(achInfo(b).name)),ACN=UI.lkA||12;
    const achSec=`<details class="card ax-sec lk-imm"${AC.length?' open':''}><summary><h3>Immortal cards</h3><span class="muted">${AC.length?AC.length+' owned':'none yet'}</span></summary>
      <p class="muted">The top tier. Only players who earned it: ${Object.values(ACH).map(a=>a.n+' +'+a.pct+'%').join(', ')}. They replace his normal card boost on his props. Found in Pro and Champion packs.</p>
      ${AC.length?`<div class="lk-cards">${AC.slice(0,ACN).map(id=>{const c=cardInfo(id);return `<button type="button" data-act="cardView" data-id="${esc(id)}" class="lk-card lk-x" style="--rc:${RAR.x.c}">${achArt(id,64)}<span><b class="lk-nm" data-act="player" data-id="${esc(c.key)}">${esc(c.name)}</b><small class="muted">${esc(c.sub)}</small><small style="color:${RAR.x.c}">Immortal · +${c.pct}% on his props</small></span></button>`}).join('')}</div>${AC.length>ACN?`<button class="btn ghost" data-act="lkMoreA">Show more (${AC.length-ACN})</button>`:''}`:'<p class="empty">None yet. Pro and Champion packs can hold one.</p>'}</details>`;
    /* v444 (owner): one section. The old "Player & team cards" box is now just a strip of the boosts; the filters are a type row, a search box and one Filters
       button (team, position, rarity and special style open under it). Lists are always highest overall first. */
    const nAll=Object.keys(mine).filter(i=>/^(pc|tc|dc|sc):/.test(i)&&cardVers(ME.uid,i).length).length,nD=Object.keys(mine).filter(i=>i.startsWith('dc:')&&cardVers(ME.uid,i).length).length,nS=Object.keys(mine).filter(i=>i.startsWith('sc:')&&cardVers(ME.uid,i).length).length;
    const fN=[UI.lkSc,UI.lkPs,UI.lkR,UI.lkSt].filter(Boolean).length,fOpen=!!UI.lkFo||fN>0;
    body=(AC.length?achSec:'')+`<section class="card lk-cs"><div class="lk-bst" role="list" aria-label="Card boosts on a winning pick">${['x',...RAR_ORD.slice().reverse()].map(r=>`<span role="listitem" style="--rc:${RAR[r].c}"><i>${RAR[r].n}</i><b>+${BOOST_RNG[r]}%</b></span>`).join('')}</div>
      <div class="chips lk-ty" role="group" aria-label="Card type">${[['a','All',nAll],['p','Players',nP],['t','Teams',nT],['d','Duos',nD],['s','Special',nS]].map(([v,l,n])=>`<button class="chip" data-act="lkC" data-v="${v}" aria-pressed="${T===v}">${l}${T===v?` <small class="muted">${n}</small>`:''}</button>`).join('')}</div>
      <div class="lk-sr"><input id="lk-q" type="search" placeholder="Search your cards" aria-label="Search your cards" autocomplete="off" value="${esc(UI.lkQ||'')}"><button type="button" class="btn sm ${fN?'':'ghost'}" data-act="lkFo" aria-expanded="${fOpen}">Filters${fN?' · '+fN:''}</button></div>
      ${fOpen?`<div class="lk-flt">
        <select id="lk-sc" aria-label="Team"><option value="">All teams</option>${lkSch.map(x=>`<option value="${esc(x)}" ${UI.lkSc===x?'selected':''}>${esc(x)}</option>`).join('')}</select>
        <select id="lk-ps" aria-label="Position"><option value="">All positions</option>${lkPos.map(x=>`<option value="${esc(x)}" ${UI.lkPs===x?'selected':''}>${esc(x)}</option>`).join('')}</select>
        <select id="lk-r" aria-label="Rarity"><option value="">All rarities</option>${RAR_ALL.filter(r=>ids0.some(id=>cardVers(ME.uid,id).includes(r))).reverse().map(r=>`<option value="${r}" ${UI.lkR===r?'selected':''}>${RAR[r].n}</option>`).join('')}</select>
        ${lkSts.length?`<select id="lk-st" aria-label="Special style"><option value="">All special styles</option>${lkSts.map(x=>`<option value="${x}" ${UI.lkSt===x?'selected':''}>${esc(SPEC[x].n)}</option>`).join('')}</select>`:''}
        ${UI.lkQ||fN?'<button type="button" class="btn sm ghost" data-act="lkFClr">Clear filters</button>':''}</div>`:''}
      ${UI.lkQ||fN?`<small class="muted">${ids.length} of ${ids0.length} cards</small>`:''}
      ${ids.length?`<div class="lk-big" style="grid-template-columns:repeat(${LKC},minmax(0,1fr))">${ids.slice(0,N).map((id,i)=>{const c=cardInfo(id),r=best(id),R=RAR[r];const mg=mergeBtn(id);return (mg?'<div class="lk-mw">':'')+`<${c.duo?'div data-id="'+esc(id)+'"':'button type="button" data-act="cardView" data-id="'+esc(id)+'"'} class="lk-bc${c.duo?' duo':''}" style="--rc:${R.c};--i:${i%6};--h:${LKH}px"><span class="lk-ba">${cardArt(id,r,LKH)}</span>${c.key?`<b class="lk-nm" data-act="player" data-id="${esc(c.key)}">${esc(c.name)}</b>`:`<b>${esc(c.name)}</b>`}<small style="color:${R.c}">${R.n} · ${c.spc?spcLine(c.spc,r)+' · '+SPEC[c.spc].n:'+'+cardRoll(id,r)+'%'}</small></${c.duo?'div':'button'}>`+(mg?mg+'</div>':'')}).join('')}</div>${ids.length>N?`<button class="btn ghost" id="lk-more" data-act="lkMore">Show more (${ids.length-N})</button>`:''}`
        :`<p class="empty">No ${T==='t'?'team':T==='d'?'Duo':T==='s'?'special':T==='a'?'':'player'} cards yet. ${T==='d'?'Open a Duo pack to pull some.':T==='s'?'Open a Spotlight pack, or pull Epic and better cards in any pack.':'Open packs to pull some.'}</p>`}</section>`;
  }else if(tab==='bnd'){body=bndHTML()
  }else if(tab==='cos'){
    const dflt={ball:`<span class="ia ia-ball" style="width:48px;height:48px"></span>`,frame:`<span class="ia ia-frame" style="width:48px;height:48px"><i></i></span>`,
      banner:`<span class="ia ia-bn" style="width:77px;height:48px"></span>`,name:`<span class="ia ia-nc" style="width:77px;height:48px;font-size:20px">Aa</span>`,
      cback:`<span class="ia ia-cb" style="width:36px;height:48px"><b>V</b></span>`,bubble:`<span class="ia ia-bu" style="width:72px;height:48px"><span class="bu">hey!</span></span>`,
      title:`<span class="ia ia-ti" style="width:91px;height:48px"><span class="muted">—</span></span>`,badge:`<span class="ia ia-bd" style="width:48px;height:48px"><span class="muted">—</span></span>`,
      theme:`<span class="ia ia-th" style="width:58px;height:48px;background:#0A1320"><i style="background:#FFC93A"></i><i style="background:#2878B3"></i></span>`,coin:`<span class="ia" style="width:48px;height:48px"><i class="coin-i big cn_def" style="font-size:20px">V</i></span>`,
      icon:`<span class="ia ai-tile" style="width:48px;height:48px"><img src="logo.png" alt=""></span>`,share:`<span class="ia ia-sh" style="width:32px;height:48px;background:linear-gradient(135deg,#1C4E8C,#2878B3);color:#fff"><b>Aa</b></span>`,
      walkup:`<span class="ia ia-wu" style="width:72px;height:48px"><b>ON THE CLOCK</b></span>`,crest:`<span class="ia" style="width:48px;height:48px"><span class="av" style="--h:210;width:36px;height:36px;font-size:13px">VS</span></span>`,
      lineup:`<span class="ia ia-lu" style="width:72px;height:48px"><span class="lg-card"><b>QB</b></span><span class="lg-card"><b>RB</b></span></span>`,field:`<span class="ia ia-bn" style="width:58px;height:48px;background:${FG_SPORT==='bb'?'linear-gradient(90deg,#c98a45,#b87a3a)':'repeating-linear-gradient(0deg,#1c6c37 0 8px,#16572b 8px 16px)'}"></span>`,
      jersey:`<span class="ia ia-jy" style="width:48px;height:48px"><svg viewBox="0 0 24 24" width="38" height="38"><path d="M8 3l-5 3 2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-3 2-4 2s-3 0-4-2z" fill="#2F6BFF" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></span>`};
    const KINDS=[['banner','Banners','No banner'],['frame','Frames','No frame'],['name','Name colours','Standard'],['badge','Badges','No badge'],['theme','App themes','Varsity'],['coin','Token coins','Gold'],['icon','App icons','Standard'],['share','Share cards','Varsity'],['crest','League crests','No crest'],['lineup','Lineup cards','Standard'],['walkup','Draft walk-ups','Standard'],['field',FG_SPORT==='bb'?'Courts':'Fields','Standard'],['jersey','Jerseys','Position colours'],['cback','Card backs','Standard'],['bubble','Chat bubbles','Standard'],['ball','Ball skins','Standard ball']];
    const kk=KINDS.find(x=>x[0]===UI.lkK)||KINDS[0],k=kk[0],cur=eq[k],onlyOwn=true,N=UI.lkN||30;
    const own=cosOwnCount(ME.uid),MS=ITEMS.filter(x=>x.ex&&x.need).sort((p,q)=>p.need-q.need),next=MS.find(x=>own<x.need);
    const sets=PALS.map(([pk,pn,a,b2])=>{const ids=SET_IDS[pk]||[],have=ids.filter(i=>invHas(ME.uid,i)).length;return {pk,pn,a,b:b2,have,tot:ids.length}}).sort((p,q)=>q.have/q.tot-p.have/p.tot).slice(0,4);
    const col=`<details class="card lk-col"><summary><b>Collection and rewards</b><span class="muted">${own} of ${cosTotal()}</span></summary>
      <div class="lk-bar"><i style="width:${Math.min(100,own/cosTotal()*100).toFixed(1)}%"></i></div>
      <small class="muted">${next?`${next.need-own} more to unlock the next mystery reward.`:'Every milestone unlocked.'} Milestone items are never in packs.</small>
      <div class="lk-ms">${MS.map(x=>own>=x.need?`<div class="got">${itemArt(x.id,36)}<b>${esc(x.n)}</b><small class="muted">Unlocked</small></div>`:`<div><span class="lk-mys">?</span><b>Mystery reward</b><small class="muted">Own ${x.need}</small></div>`).join('')}</div>
      <div class="qh"><h3 style="font-size:.95rem">Team sets</h3><span class="muted">${PALS.length} sets</span></div>
      <div class="lk-sets">${sets.map(t=>`<div class="lk-set"><span class="lk-sw" style="background:linear-gradient(135deg,${t.a} 50%,${t.b} 50%)"></span><span style="min-width:120px">${esc(t.pn)}</span><span class="lk-bar"><i style="width:${(t.have/t.tot*100).toFixed(0)}%"></i></span><small class="muted">${t.have}/${t.tot}</small>${invHas(ME.uid,'bd_set_'+t.pk)?bdgHTML('bd_set_'+t.pk,18):'<span class="lk-mys sm">?</span>'}</div>`).join('')}</div>
      <small class="muted">Collect every item in a team’s colours (${(SET_IDS[PALS[0][0]]||[]).length} items) to earn a secret reward.</small></details>`;
    const kinds=`<div class="lk-catrow" role="group" aria-label="Cosmetic type">${KINDS.map(([x,l])=>{const n=ITEMS.filter(i=>i.k===x&&itemSp(i)&&invHas(ME.uid,i.id)).length;return `<button class="chip ${n?'has':''}" data-act="lkK" data-v="${x}" aria-pressed="${x===k}">${l}${n?` <small>${n}</small>`:''}</button>`}).join('')}</div>`;
    const ord={x:-1,m:0,l:1,e:2,r:3,u:4,c:5};
    let list=ITEMS.filter(x=>x.k===k&&itemSp(x)).sort((p,q)=>(invHas(ME.uid,q.id)-invHas(ME.uid,p.id))||(ord[p.r]-ord[q.r]));
    if(onlyOwn)list=list.filter(x=>invHas(ME.uid,x.id));
    const shown=list.slice(0,N);
    const curItem=cur&&invHas(ME.uid,cur)?ITEM[cur]:null;
    const pr=myProfile()||{},bnE=eqOf(ME.uid,'banner');
    const look=`<section class="lk-look">${bnE?`<div class="lk-look-bn bn ${bnE}" style="${cosStyle(bnE)}" aria-hidden="true"></div>`:''}<div class="lk-look-r">${av(pr.name||'You',pr.school||'',58,ME.uid)}<div class="lk-look-t"><small>Your look</small><b>${nmC(ME.uid,esc(pr.name||'You'))}</b><span>${esc(pr.school||'')}</span></div></div></section>`;   /* owner Dec 9: cosmetics page redesign */
    body=look+`<section class="card lk-items">${kinds}<div class="lk-now"><span class="lk-now-a">${curItem?itemArt(cur,64):dflt[k]}</span><div><small class="muted">Equipped ${esc(kk[1].toLowerCase())}</small><b>${curItem?esc(curItem.n):kk[2]}</b>${curItem?`<small style="color:${RAR[curItem.r].c};font-weight:800">${RAR[curItem.r].n}</small>`:''}</div><span class="muted lk-cnt">${list.length} found</span></div>
      <div class="lk-grid"><button class="lk-it ${!cur||!invHas(ME.uid,cur)?'on':''}" data-act="lkEq" data-k="${k}" data-v="">${dflt[k]}<b>${kk[2]}</b><small class="muted">Default</small></button>
      ${shown.map(x=>{const o=invHas(ME.uid,x.id);return `<button class="lk-it r-${x.r} ${cur===x.id&&o?'on':''} ${o?'':'lock'}" style="--rc:${RAR[x.r].c}" data-act="lkEq" data-k="${k}" data-v="${x.id}" ${o?'':'disabled'} title="${esc(x.d)}">${itemArt(x.id,48)}<b>${esc(x.n)}</b><small style="color:${RAR[x.r].c}">${o?RAR[x.r].n:'Locked · '+RAR[x.r].n}</small>${x.ex&&!o?`<small class="ex">${x.need?'Own '+x.need+' cosmetics':'Complete the team set'}</small>`:''}</button>`}).join('')}</div>
      ${list.length?'':`<p class="empty">No ${kk[1].toLowerCase()} yet. Open packs in the <a href="#shop">Shop</a> to find them.</p>`}${list.length>N?`<button class="btn ghost" data-act="lkMore">Show more (${list.length-N})</button>`:''}${k==='ball'?`<p class="hint">The golden ball from a 7-day streak still shows over any skin while your streak is alive.</p>`:''}</section>`+col;
  }else{
    /* owner Dec 9: Boosts page redesign: scoreboard counters, grouped by where you use them */
    const bt=x=>{const n=invLeft(ME.uid,x.id);return `<div class="bx-t ${n?'has':''}"><span class="bx-i">${itemArt(x.id,34)}</span><b class="bx-n">${n}</b><b class="bx-nm">${esc(x.n)}</b><small>${esc(x.d)}</small></div>`};
    const grp=(k,h,p)=>{const L=ITEMS.filter(x=>x.k===k);return L.length?`<section class="bx-g"><div class="bx-h"><h3>${h}</h3><small>${p}</small></div><div class="bx-grid">${L.map(bt).join('')}</div></section>`:''};
    const tot=ITEMS.filter(x=>x.k==='perk'||x.k==='tboost').reduce((a,x)=>a+invLeft(ME.uid,x.id),0);
    body=`<section class="bx-top"><b>${tot}</b><span>boost${tot===1?'':'s'} ready</span><a href="#shop" class="bx-get">Get more in Rookie, Pro and Champion packs</a></section>`+grp('tboost','For your picks','Add one to a Pick ’em or prop pick before the game starts.')+grp('perk','In the games','Used automatically in the game it belongs to.');
  }
  return `<div class="hd-row">${meBack()}${head}</div>`+lkShelf()+lkNote()+top+tabs+body;   /* v487 (owner): the big My Cards button is now the first tab of the strip */
}
