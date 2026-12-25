
window.addEventListener("error",e=>{try{if(ME.admin)say("Error: "+(e.message||"unknown")+" (line "+e.lineno+")")}catch(_){}});   /* only the owner sees code errors; everyone's go to the error log */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* remote config (js/42, config.json): is this feature on, what text to show, are sponsor videos on. Always the built-in answer if the config is not there */
const cfgOn=n=>{try{return vsFlag(n,true)}catch(_){return true}},cfgTxt=(k,d)=>{try{return vsCopy(k,d)}catch(_){return d}},adsOn=()=>{try{return !vsKill('ads')}catch(_){return true}};
const f1=n=>(Math.round(n*10)/10).toFixed(1);
const fmtK=n=>Number(n).toLocaleString('en-US');
/* v-display (owner): one display name per school. Data keeps both spellings (schedule vs box scores) so every lookup still works; only the text on screen is unified: Army-Navy, Christian, Mount Carmel, Southwest San Diego. */
const DISP_NM={'Army and Navy Academy':'Army-Navy','Army and Navy':'Army-Navy','Christian High':'Christian','Mt. Carmel':'Mount Carmel','Southwest SD':'Southwest San Diego'};
(function(){const RX=/\b(Army and Navy Academy|Army and Navy|Christian High|Mt\. Carmel|Southwest SD)(?![\w-])/g,TEST=/Army and Navy|Christian High|Mt\. Carmel|Southwest SD/;
  /* v993: never rewrite the text of a script/style (the split app loads later code as separate scripts) */ const fix=root=>{try{if(!root)return;if(root.nodeType===3){if(root.parentNode&&/^(SCRIPT|STYLE|TEXTAREA)$/.test(root.parentNode.nodeName))return;const t=root.nodeValue;if(t&&TEST.test(t)){const u=t.replace(RX,m=>DISP_NM[m]);if(u!==t)root.nodeValue=u}return}
    if(root.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(root.tagName))return;
    const w=document.createTreeWalker(root,4);let n;while(n=w.nextNode()){const t=n.nodeValue;if(t&&TEST.test(t)){const u=t.replace(RX,m=>DISP_NM[m]);if(u!==t)n.nodeValue=u}}}catch(_){}};
  try{new MutationObserver(ms=>{ms.forEach(m=>{if(m.type==='characterData')fix(m.target);else m.addedNodes.forEach(fix)})}).observe(document.body,{childList:true,subtree:true,characterData:true})}catch(_){}
  window.dispNm=n=>DISP_NM[n]||n})();
/* fade cue on the Players position pills: shown while more pills are hidden to the right */
const fadeCue=()=>document.querySelectorAll('.tools .chips[aria-label="Position"]').forEach(c=>c.classList.toggle('fade-r',c.scrollWidth-c.clientWidth-c.scrollLeft>6));
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.matches&&t.matches('.tools .chips[aria-label="Position"]'))fadeCue()},true);
window.addEventListener('resize',()=>{try{fadeCue()}catch(_){}});
/* short school code for result lines: Poway -> PHS, Cathedral Catholic -> CCHS */
const schCode=n=>{const w=String(n||'').replace(/[.']/g,'').split(/[\s-]+/).filter(x=>x&&!/^(high|school|academy|of|the|and)$/i.test(x));return (w.map(x=>x[0]).join('')||'?').toUpperCase().slice(0,4)+'HS'};
/* result of a school's game in week w from the schedule: {r:'W'|'L'|'T'|'',o:opponent,home:bool} or null */
function wkRes(school,w){try{if(GAME_L!=='Wk')return null;const nn=[school,SCH_CAN[school]],G=(GAMES&&GAMES.games)||[],g=G.find(x=>x.w===w&&(nn.includes(x.h)||nn.includes(x.a)));if(!g)return null;const home=nn.includes(g.h),o=home?g.a:g.h;let r='';if(g.hs!=null&&g.as!=null){const fr=g.fw?((g.fw==='h')===home?1:-1):0,f=home?g.hs:g.as,a=home?g.as:g.hs;r=fr?(fr>0?'W':'L'):f>a?'W':f<a?'L':'T'}return {r,o,home}}catch(_){return null}}
const wkTag=(school,w)=>{const x=wkRes(school,w);return x?`<small class="wl-l">${x.r?`<b class="wl ${x.r}">${x.r}</b> `:''}${x.home?'vs':'@'} ${esc(schCode(SCH_CAN[x.o]||x.o))}</small>`:''};
const hash=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
/* real school logos (logos.js); a few schools go by a different name there */
const LOGO_ALIAS={'Army and Navy Academy':'Army-Navy','Central Union':'Central','Christian High':'Christian','Mount Carmel':'Mt. Carmel','Southwest San Diego':'Southwest SD','Southwest (El Centro)':'Southwest EC'};
/* v789: schedule spelling -> box-score spelling of the same school, and back */
const SCH_PL=Object.assign({"O'Farrell":"O'Farrell Charter"},LOGO_ALIAS),SCH_CAN=Object.fromEntries(Object.entries(SCH_PL).map(([a,b])=>[b,a]));
/* other sections: logo addresses come from api/v1/sections/<id>/logos.json (MaxPreps mascot images, 96 px), loaded when that section is on screen */
const SECLOGO={},SECLOGO_BUSY={},SECCOL={},SCH_SEC={};
/* owner Dec 12: every school's card colour (api/v1/sections/<id>/colors.json, MaxPreps' own school colour, written by tools/sections/build_api.py; 'bw' = black-and-white)
   and its home section (SCH_SEC, filled as section players load), so a card shows its own school's logo and colour on any screen */
function secLogos(id){if(SECLOGO[id]||SECLOGO_BUSY[id])return;SECLOGO_BUSY[id]=1;
  sxfetch('api/v1/sections/'+id+'/colors.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{SECCOL[id]=j.colors||{};if(Object.keys(SECCOL[id]).length&&typeof render==='function')render()}).catch(()=>{SECCOL[id]={}});
  sxfetch('api/v1/sections/'+id+'/logos.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{const m={};Object.entries(j.logos||{}).forEach(([n,q])=>{m[n]=j.base+q+'&width=96&height=96'});SECLOGO[id]=m;if(Object.keys(m).length&&typeof render==='function')render()}).catch(()=>{SECLOGO[id]={}})}
const logoSec=()=>{try{const v=UI.view==='games'?UI.sb:UI.view==='league'?UI.psec:'';return v&&v!=='ALL'&&SECTIONS[v]?v:HOME_SEC}catch(_){return''}};
const logoFor=s=>{const L=window.SCHOOL_LOGOS||{},c=logoSec(),sec=()=>{if(!c)return'';if(!SECLOGO[c]){secLogos(c);return''}return SECLOGO[c][s]||''};
  const own=()=>{const h=SCH_SEC[s];if(!h||h===c||h===HOME_SEC)return'';if(!SECLOGO[h]){secLogos(h);return''}return SECLOGO[h][s]||''};
  if(c&&c!==HOME_SEC)return sec()||own();return L[s]||L[LOGO_ALIAS[s]]||L[SCH_PL[s]]||L[String(s).replace(/[’‘`]/g,"'")]||L[SCH_PL[String(s).replace(/[’‘`]/g,"'")]]||sec()||own()};
const secCol=s=>{const c=logoSec(),h=SCH_SEC[s];let v=(c&&SECCOL[c]&&SECCOL[c][s])||(h&&SECCOL[h]&&SECCOL[h][s]);if(!v&&h&&!SECLOGO[h])secLogos(h);return v?(v==='bw'?['#121417','#ffffff']:[v,'#ffffff']):null};
/* v780 (owner): every 2026 San Diego champion gets a gold crown + ring on its logo, everywhere. Champion = winner of a division's last game when that game is the only one on the last date and has a score (football only; basketball has no games.js) */
let _chK=null,_chM={};
function champOf(sc){try{sc=SCH_CAN[sc]||sc;const G=(window.VARSITY_GAMES||{}).games;if(!G)return'';if(_chK!==G||_chK.length!==G.length||_chM.n!==G.length){_chK=G;const by={},m={n:G.length};G.forEach(g=>{if(g.k==='P'&&g.dv)(by[g.dv]=by[g.dv]||[]).push(g)});Object.entries(by).forEach(([dv,a])=>{const d=a.reduce((x,g)=>g.d>x?g.d:x,''),f=a.filter(g=>g.d===d);if(f.length!==1)return;const g=f[0];if(g.hs==null||g.as==null||g.hs===g.as)return;m[g.hs>g.as?g.h:g.a]=dv});_chM=m}
  const c=logoSec();if(c&&c!==HOME_SEC)return'';return _chM[sc]||''}catch(_){return''}}
const CH=n=>champOf(n)?' ch':'';
const slogo=(s,size=18)=>{const u=logoFor(s);if(!u)return'';const im=`<img class="slogo" src="${u}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="this.remove()">`,dv=champOf(s);return dv?im.replace('class="slogo"','class="slogo chlogo" title="'+esc(dv)+' champions"'):im};
const _pwRim=(name,seed)=>{try{const f=x=>x.p.name===name&&(x.p.school===seed||x.p.key===seed);let i=weekTop().list.findIndex(f);if(i<0){const sc=vsec()||(UI.view==='games'&&UI.sb!==HOME_SEC&&SECP[UI.sb]?UI.sb:'');if(sc)i=weekTop(sc).list.findIndex(f)}return i<0?'':i===0?' rim-g':' rim-s'}catch(_){return''}};
const av=(name,seed,size=40,fu,sec)=>{const ini=String(name).split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()||'?';const up=seed&&S.profiles&&S.profiles[seed],vp=typeof verOf==='function'&&seed&&seed!==name?verOf(name,seed,sec)||(up&&photoOk(up.photo)?up:null):null,ph=vp&&photoOk(vp.photo)&&!(typeof blockedPhoto==='function'&&blockedPhoto(vp.photo)),u=logoFor(seed),chd=u&&champOf(seed);const fk=fu||seed,fr=fk&&typeof frameOf==='function'&&S.picks&&S.picks[fk]?frameOf(fk):'';   /* fu: the user whose frame to draw when seed is a school */return `<span class="av${chd?' av-ch':''}${ph&&size>=40?' avz':''}${_pwRim(name,seed)}${fr?' avf '+fr+(typeof ITEM!=='undefined'&&ITEM[fr]&&ITEM[fr].fc?' gfr'+(ITEM[fr].glow?' gfr-g':''):''):''}" style="${fr&&typeof ITEM!=='undefined'&&ITEM[fr]&&ITEM[fr].fc?`--fr1:${ITEM[fr].fc[0]};--fr2:${ITEM[fr].fc[1]};`:''}${ph&&typeof phRing==='function'?phRing(vp.school||seed):''}--h:${hash(seed||name)%360};width:${size}px;height:${size}px;font-size:${Math.round(size*.36)}px" aria-hidden="true">${esc(ini)}${ph?`<img class="avp" src="${vp.photo}" alt="" decoding="async">`:''}${u?`<img class="avl" src="${u}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:''}</span>`};
/* position filters: offense by position, defense by group (DB covers CB, S and plain DB) */
const FILTERS=['ALL','QB','RB','WR','TE','DL','LB','DB','K'];   /* v706 (owner): no DEF position chip, defenders are DL / LB / DB */
const FLABEL={ALL:'All'};
const posMatch=(p,f)=>f==='ALL'||p.pos===f||(p.pos==='DEF'&&(p.sub===f||(f==='DB'&&['CB','S','DB'].includes(p.sub))));
/* v518 (owner): rank by exact position — a DB is ranked against DBs, not all defenders */
const posK=p=>p.pos==='DEF'&&['DB','LB','DL'].includes(p.sub)?p.sub:p.pos,posNm=p=>posK(p)==='DEF'?'defender':posK(p);
const pb=(pos,sub,est)=>`<span class="pos ${pos}">${sub||pos}</span>${est?'<small class="pos-est" title="Position estimated from stats (none listed on his roster)">est.</small>':''}`;   /* owner Dec 6: quiet 'est.' when the position is a guess */
const NOW=()=>Date.now();

/* scoring */
const WEEKS=12;
const PTS={passYd:.04,passTD:4,int:-2,rushYd:.1,rushTD:6,rec:1,recYd:.1,recTD:6,fumLost:-2,tkl:1.25,sack:3,dInt:5.5,ff:4,fr:3,dTD:6,retTD:6,xpm:1,xpMiss:-1,fgm:3,fgMiss:-1,puntYd:0,in20:0,punts:0,tfl:2,pbu:2,rushAtt:0};   /* Dec 18 (owner): rushAtt (carries, worth 0) last, for yards per carry. stats.js arrays hold only the keys before it: MPK */
const KEYS=Object.keys(PTS),MPK=KEYS.filter(k=>k!=='rushAtt');
const ypc=s=>s&&s.rushAtt?Math.round(s.rushYd/s.rushAtt*10)/10:null;   /* yards per carry, null without carries */
const BEST_L='Best week',GAME_L='Wk',GAME_H='Week';
const KM=Object.fromEntries(KEYS.map(k=>[k.toLowerCase(),k]));
const LABEL={passYd:'Pass yds',passTD:'Pass TD',int:'INT thrown',rushYd:'Rush yds',rushTD:'Rush TD',rec:'Receptions',recYd:'Rec yds',recTD:'Rec TD',fumLost:'Fumbles lost',tkl:'Tackles',sack:'Sacks',dInt:'Interceptions',ff:'Forced fumbles',fr:'Fumble recoveries',dTD:'Defensive TD',retTD:'Return TD',rushAtt:'Carries',xpm:'PAT made',xpMiss:'PAT missed',fgm:'FG made',fgMiss:'FG missed',tfl:'Tackles for loss',pbu:'Pass breakups'};
const FIELDS={QB:['passYd','passTD','int','rushYd','rushTD'],RB:['rushYd','rushTD','rec','recYd','recTD','fumLost','retTD'],WR:['rec','recYd','recTD','rushYd','rushTD','fumLost','retTD'],TE:['rec','recYd','recTD','rushYd','rushTD','fumLost'],DEF:['tkl','tfl','sack','dInt','pbu','ff','fr','dTD'],K:['xpm','xpMiss','fgm','fgMiss']};
const POSITIONS=['QB','RB','WR','TE','DEF','K'];
/* every position a player can pick, and which fantasy slot it scores as */
const POS_ALL=[['QB','Quarterback'],['RB','Running back'],['FB','Fullback'],['WR','Wide receiver'],['TE','Tight end'],['OL','Offensive line'],
  ['DL','Defensive line'],['LB','Linebacker'],['DB','Defensive back'],['CB','Cornerback'],['S','Safety'],['K','Kicker'],['LS','Long snapper'],['ATH','Athlete']];
const POS_MAP={QB:'QB',RB:'RB',FB:'RB',WR:'WR',TE:'TE',DL:'DEF',LB:'DEF',DB:'DEF',CB:'DEF',S:'DEF',K:'K',ATH:'WR'};
/* v358 (owner): the position picker offers only these (OL, CB, S, P, LS, ATH and FB removed; DB added). Old profiles keep their label. */
const POS_PICK=['QB','RB','WR','TE','DL','LB','DB','K'];
const posOptions=sel=>{const L=POS_PICK?POS_ALL.filter(x=>POS_PICK.includes(x[0])):POS_ALL;if(!L.some(x=>x[0]===sel))sel='';
  return (sel?'':'<option value="" selected disabled>Choose your position</option>')+L.map(([k,n])=>`<option value="${k}" ${k===sel?'selected':''}>${n} (${k})</option>`).join('')};

const blank=()=>{const o={};for(let i=0;i<KEYS.length;i++)o[KEYS[i]]=0;return o};
const S0=o=>Object.assign(blank(),o||{});
/* v707 (owner): no punting anywhere. puntYd, in20 and punts stay in PTS only as inert slots (worth 0) because stats.js week arrays are read by KEYS position (indexes 20-22). */
const pts=s=>Math.round(KEYS.reduce((a,k)=>a+((s&&s[k])||0)*PTS[k],0)*10)/10;
const sum=list=>{const o=blank();list.forEach(g=>KEYS.forEach(k=>o[k]+=(g&&g[k])||0));return o};
const same=(a,b)=>KEYS.every(k=>((a&&a[k])||0)===((b&&b[k])||0));
function line(pos,s){
  const yc=()=>ypc(s)!=null?` (${ypc(s).toFixed(1)} ypc)`:'',ru=()=>s.rushYd||s.rushTD?` · ${fmtK(s.rushYd)} rush yds${yc()}${s.rushTD?' · '+s.rushTD+' rush TD':''}`:'';
  if(pos==='QB')return `${fmtK(s.passYd)} pass yds · ${s.passTD} TD · ${s.int} INT${ru()}`;
  if(pos==='RB')return `${fmtK(s.rushYd)} rush yds${yc()}${s.rushTD?' · '+s.rushTD+' rush TD':''} · ${s.rec} rec${s.rec?' · '+fmtK(s.recYd)+' rec yds':''}${s.recTD?' · '+s.recTD+' rec TD':''}`;
  if(pos==='WR'||pos==='TE')return `${s.rec} rec · ${fmtK(s.recYd)} yds · ${s.recTD} TD${ru()}`;
  if(pos==='K'){const k=`${s.xpm}/${s.xpm+s.xpMiss} PAT · ${s.fgm}/${s.fgm+s.fgMiss} FG`;return k}
  return `${s.tkl} tkl${s.tfl?' · '+s.tfl+' TFL':''} · ${s.sack} sack · ${s.dInt} INT${s.pbu?' · '+s.pbu+' PBU':''}`;
}

const SD_SCHOOLS=["Army and Navy Academy","Bishop's","Bonita Vista","Brawley","Calexico","Calipatria","Canyon Hills","Carlsbad","Castle Park","Cathedral Catholic","Central Union","Christian High","Chula Vista","Clairemont","Classical Academy","Coastal Academy","Coronado","Crawford","Del Norte","Eastlake","El Cajon Valley","El Camino","El Capitan","Escondido","Escondido Charter","Fallbrook","Granite Hills","Grossmont","Helix","Hilltop","Holtville","Hoover","Imperial","Kearny","La Costa Canyon","La Jolla","La Jolla Country Day","Lincoln","Madison","Mar Vista","Maranatha Christian","Mater Dei Catholic","Mira Mesa","Mission Bay","Mission Hills","Monte Vista","Montgomery","Morse","Mount Carmel","Mount Miguel","Mountain Empire","Oceanside","Olympian","Orange Glen","Otay Ranch","Palomar","Patrick Henry","Point Loma","Poway","Ramona","Rancho Bernardo","Rancho Buena Vista","San Diego","San Marcos","San Pasqual","San Ysidro","Santa Fe Christian","Santana","Scripps Ranch","Southwest San Diego","Southwest (El Centro)","St. Augustine","Steele Canyon","Sweetwater","Torrey Pines","Tri-City Christian","University City","Valhalla","Valley Center","Vincent Memorial","Vista","West Hills","Westview"].sort((a,b)=>a.localeCompare(b));
/* v477 sections layer: a section is one region the app runs in. San Diego is the only live one. A profile with no .sec belongs to San Diego, so nothing is stored or changed for existing accounts. status: live = open to everyone, beta = admins only, loading = "coming soon", off = hidden. The other CIF sections are listed with no schools until their data is loaded. */
const SECTIONS={
 'san-diego':{id:'san-diego',name:'San Diego',full:'CIF San Diego Section',state:'CA',status:'live',schools:SD_SCHOOLS},
 'southern':{id:'southern',name:'Southern',full:'CIF Southern Section',state:'CA',status:'live',schools:[]},
 'la-city':{id:'la-city',name:'Los Angeles City',full:'CIF Los Angeles City Section',state:'CA',status:'live',schools:[]},
 'central':{id:'central',name:'Central',full:'CIF Central Section',state:'CA',status:'live',schools:[]},
 'central-coast':{id:'central-coast',name:'Central Coast',full:'CIF Central Coast Section',state:'CA',status:'live',schools:[]},
 'sac-joaquin':{id:'sac-joaquin',name:'Sac-Joaquin',full:'CIF Sac-Joaquin Section',state:'CA',status:'live',schools:[]},
 'oakland':{id:'oakland',name:'Oakland',full:'CIF Oakland Section',state:'CA',status:'live',schools:[]},
 'san-francisco':{id:'san-francisco',name:'San Francisco',full:'CIF San Francisco Section',state:'CA',status:'live',schools:[]},
 'north-coast':{id:'north-coast',name:'North Coast',full:'CIF North Coast Section',state:'CA',status:'live',schools:[]},
 'northern':{id:'northern',name:'Northern',full:'CIF Northern Section',state:'CA',status:'live',schools:[]}};
const HOME_SEC='san-diego';
/* v934 (owner, Dec 6): an area is picked State first, then Section. A section's state is SECTIONS[id].state. Sections that
   data/sections/index.json lists with a "state" and that are not in SECTIONS (Texas, from Dec 6) are added when it loads (secAdd). */
const STATES={CA:'California',TX:'Texas',FL:'Florida'};
const ST_NAMES=Object.fromEntries('AL:Alabama,AK:Alaska,AZ:Arizona,AR:Arkansas,CA:California,CO:Colorado,CT:Connecticut,DE:Delaware,DC:Washington DC,FL:Florida,GA:Georgia,HI:Hawaii,ID:Idaho,IL:Illinois,IN:Indiana,IA:Iowa,KS:Kansas,KY:Kentucky,LA:Louisiana,ME:Maine,MD:Maryland,MA:Massachusetts,MI:Michigan,MN:Minnesota,MS:Mississippi,MO:Missouri,MT:Montana,NE:Nebraska,NV:Nevada,NH:New Hampshire,NJ:New Jersey,NM:New Mexico,NY:New York,NC:North Carolina,ND:North Dakota,OH:Ohio,OK:Oklahoma,OR:Oregon,PA:Pennsylvania,RI:Rhode Island,SC:South Carolina,SD:South Dakota,TN:Tennessee,TX:Texas,UT:Utah,VT:Vermont,VA:Virginia,WA:Washington,WV:West Virginia,WI:Wisconsin,WY:Wyoming'.split(',').map(x=>x.split(':')));
const secSt=id=>(SECTIONS[id]&&SECTIONS[id].state)||'CA';
const stHas=()=>{const h=new Set(Object.keys(SECTIONS).map(secSt));return Object.keys(STATES).filter(k=>h.has(k))};
/* 'All sections' stays the home state's (San Diego's pages back it), so other states open on one of their sections */
/* v952 (owner): every state has its own 'All of <state>'. 'ALL' means the whole picked state (UI.pst), the home state when none is picked */
const curSt=cur=>cur&&cur!=='ALL'&&SECTIONS[cur]?secSt(cur):(cur==='ALL'&&typeof UI!=='undefined'&&UI.pst&&stHas().includes(UI.pst)?UI.pst:secSt(HOME_SEC));
const stSecs=st=>Object.keys(SECTIONS).filter(id=>secSt(id)===st);
/* the section that stands in for 'All of <state>' on pages that need one section (Stats, Deep Stats, Games): San Diego at home, else the state's first live section */
const allSec=()=>{const st=curSt('ALL');if(st===secSt(HOME_SEC))return HOME_SEC;const ids=secFirst(stSecs(st).sort((a,b)=>/-(private|other)$/.test(a)-/-(private|other)$/.test(b)));return ids.find(secLive)||ids[0]||HOME_SEC};
function secAdd(ix){let n=0;for(const id in(ix&&ix.sections)||{}){const x=ix.sections[id];if(SECTIONS[id]||!x||!x.state||x.status==='off')continue;   /* 'off' = the crawler is still on that state */
  if(!STATES[x.state])STATES[x.state]=x.state_name&&x.state_name.length>2?x.state_name:(ST_NAMES[x.state]||x.state_name||x.state);
  SECTIONS[id]={id,name:x.name||id,full:x.full||x.name||id,state:x.state,status:x.status||'off',schools:[]};n++}if(n){_apl=null;nmSchFill();try{render()}catch(_){}}}
const secOfSchool=n=>{for(const k in SECTIONS)if(SECTIONS[k].schools.includes(n))return k;return null};
const secOfProfile=p=>p&&p.sec&&SECTIONS[p.sec]?p.sec:HOME_SEC;
const secLive=id=>!!SECTIONS[id]&&SECTIONS[id].status==='live';
/* v482: a player's section comes from their school (box-score names the team list lacks are San Diego too, since that is the only data so far); a league belongs to one section, chosen when it is started, and older leagues are San Diego */
const secOfPlayer=p=>(p&&p.sec&&SECTIONS[p.sec]?p.sec:secOfSchool(p&&p.school))||HOME_SEC;
const lgSec=g=>g&&g.sec&&SECTIONS[g.sec]?g.sec:HOME_SEC;
/* v936: a league plays on its own section's players (view-only section players become draftable inside that league); San Diego leagues are unchanged */
/* v978 (owner, Dec 7): a league's player area is g.sec: one section id (every older league, unchanged), 'st:XX' = every live
   section in one state, or 'us' = every live section in the country. Only the app reads it (docs.data jsonb, no server check). */
const areaMulti=a=>a==='us'||/^st:[A-Z]{2}$/.test(a||'');
const lgArea=g=>{const v=g&&g.sec;return areaMulti(v)?v:lgSec(g)};
const areaSecs=a=>a==='us'?Object.keys(SECTIONS).filter(secLive):areaMulti(a)?stSecs(a.slice(3)).filter(secLive):[a];
const areaStNm=s=>STATES[s]||ST_NAMES[s]||s;
const areaNm=a=>a==='us'?'Entire nation':areaMulti(a)?areaStNm(a.slice(3))+' · whole state':(c=>areaStNm(secSt(c.id))+' · '+c.name)(SECTIONS[a]||SECTIONS[HOME_SEC]);
/* how many of an area's sections are still loading. Starts every missing one at once (parallel fetches; secRender batches the redraws).
   Then the draft pool is built in small slices so nothing freezes: each key once (a few basketball players are listed by two
   sections under the same id: the first copy is kept), and at most AREA_TOP players per position, best season points first
   (all US football is 230k players; the cap keeps the draft room as quick as one big section). Players outside the
   cap are still found by the draft room search (areaAll) and resolve through pByKey. 0 = ready. */
const _arP={},AREA_TOP=3000;
function areaLeft(a){if(!areaMulti(a))return a===HOME_SEC||secPl(a)||secState(a)!=='loading'?0:1;
  if(!SBR.idx&&!SBR.err.idx){sbIdx();return 1}
  const ids=areaSecs(a);let n=0;for(const id of ids){if(id===HOME_SEC||SECP[id]||SBR.err['wk:'+id])continue;secPl(id);if(!SECP[id]&&!SBR.err['wk:'+id])n++}if(n)return n;
  const ok=ids.filter(id=>id===HOME_SEC||SECP[id]),k=ok.join(','),w=_arP[a];if(w&&w.k===k)return w.list?0:1;
  const seen=new Set(),raw=[];ok.forEach(id=>(id===HOME_SEC?players():SECP[id].list).forEach(p=>{if(!seen.has(p.key)){seen.add(p.key);raw.push(p)}}));
  const W=_arP[a]={k,list:null,i:0,n:raw.length},step=()=>{if(_arP[a]!==W)return;const e=Math.min(raw.length,W.i+4000);for(;W.i<e;W.i++)agg(raw[W.i],'season');
    if(W.i<raw.length){setTimeout(step,0);return}
    const by={},L=[],v=p=>agg(p,'season');raw.forEach(p=>{const g=p.pos==='DEF'?p.sub||'DEF':p.pos;(by[g]=by[g]||[]).push(p)});
    for(const g in by){const x=by[g];if(x.length>AREA_TOP)x.sort((p,q)=>v(q).v-v(p).v||v(q).n-v(p).n);for(const p of x.slice(0,AREA_TOP))L.push(p)}
    W.list=L;W.all=raw;secRender()};
  setTimeout(step,0);return 1}
const areaPool=a=>(_arP[a]&&_arP[a].list)||[];
const areaAll=a=>(_arP[a]&&_arP[a].all)||[];   /* every player of the area, uncapped: the draft room search finds anyone, not just the capped pool */
const lgPool=g=>{const a=lgArea(g);if(a===HOME_SEC)return players();if(areaMulti(a))return areaLeft(a)?[]:areaPool(a);const S_=secPl(a);return S_?S_.list:[]};
const secSel=(id,cur)=>`<label class="fld lg-sec"><span>Section</span><select id="${id}" aria-label="League section">${stHas().map(st=>`<optgroup label="${esc(STATES[st])}">${Object.values(SECTIONS).filter(x=>secSt(x.id)===st).map(x=>`<option value="${x.id}" ${secLive(x.id)?'':'disabled'} ${x.id===cur?'selected':''}>${esc(x.name)}${secLive(x.id)?'':' (not in Varsity yet)'}</option>`).join('')}</optgroup>`).join('')}</select><small class="muted">A league plays in one section only: its players, games and standings. You cannot change it later.</small></label>`;
const newSec=id=>{const e=document.getElementById(id),v=e&&e.value;return v&&(secLive(v)||(areaMulti(v)&&areaSecs(v).length))?v:secOfProfile(myProfile())};
/* v978 (owner): New league step 2 'Players from': one section (as before), a whole state, or all US. The answer sits in the hidden
   #<id> so newSec / lgKeep / createGroup read it as they did; areaSync keeps the two selects and the note in step */
const areaSel=(id,cur)=>{sbIdx();const my=secOfProfile(myProfile()),a=areaMulti(cur)||SECTIONS[cur]?cur:my,sc=a==='us'?'us':areaMulti(a)?'st':'sec';
  const sts=stHas().filter(s=>stSecs(s).some(secLive)),st0=a==='us'?secSt(my):areaMulti(a)?a.slice(3):secSt(a),st=sts.includes(st0)?st0:sts[0];
  const rb=(v,t)=>`<label><input type="radio" name="${id}-k" value="${v}"${sc===v?' checked':''}><span>${t}</span></label>`;
  return `<fieldset class="lg-area" id="${id}-f" data-k="${sc}"><legend>Players from</legend>
    <div class="lg-ar-seg" role="radiogroup" aria-label="Players from">${rb('sec','Section')}${rb('st','Whole state')}${rb('us','Entire nation')}</div>
    <label class="lg-ar-f lg-ar-st"><span>State</span><select id="${id}-st" aria-label="State">${sts.map(s=>`<option value="${s}"${s===st?' selected':''}>${esc(areaStNm(s))}</option>`).join('')}</select></label>
    <label class="lg-ar-f lg-ar-sc"><span>Section</span><select id="${id}-sc" aria-label="Section" data-st="${st}">${areaOpts(st,sc==='sec'?a:my)}</select></label>
    <p class="lg-ar-n"><span id="${id}-n">${esc(areaNote(sc==='us'?'us':sc==='st'?'st:'+st:a))}</span>${id==='new-sec'?' You cannot change it later.':''}</p>
        <input type="hidden" id="${id}" value="${esc(sc==='us'?'us':sc==='st'?'st:'+st:a)}"></fieldset>`};
const areaOpts=(st,cur)=>{const L=stSecs(st).filter(secLive).sort((a,b)=>/-(private|other)$/.test(a)-/-(private|other)$/.test(b));return L.map(x=>`<option value="${x}"${x===cur||(!L.includes(cur)&&x===L[0])?' selected':''}>${esc(SECTIONS[x].name)}</option>`).join('')};
const areaNote=a=>{const L=areaSecs(a),n=L.length;if(a==='us')return `Every player in the country: ${n} sections in ${new Set(L.map(secSt)).size} states. The first load takes a few seconds.`;
  if(areaMulti(a))return `Every player in ${areaStNm(a.slice(3))}: ${n===1?'1 section':n+' sections'}.`;return `Only players from the ${(SECTIONS[a]||{}).full||'section'}.`};
function areaSync(id){const f=document.getElementById(id+'-f');if(!f)return;const k=(f.querySelector(`input[name="${id}-k"]:checked`)||{}).value||'sec',
  s=document.getElementById(id+'-st'),c=document.getElementById(id+'-sc'),st=s&&s.value;
  if(c&&st&&c.dataset.st!==st){c.innerHTML=areaOpts(st,secOfProfile(myProfile()));c.dataset.st=st}
  const v=k==='us'?'us':k==='st'?'st:'+st:(c&&c.value)||secOfProfile(myProfile());f.dataset.k=k;document.getElementById(id).value=v;
  const n=document.getElementById(id+'-n');if(n)n.textContent=areaNote(v)}
/* v497 (owner): every section's school list (teams.json) so the sign-up team picker covers all sections; kept apart from SECTIONS[].schools so San Diego players are never moved by a shared school name */
const SEC_SCH={},SEC_SCH_BUSY={},SEC_CITY={};
function secSchools(){for(const id in SECTIONS){if(id===HOME_SEC||SEC_SCH[id]||SEC_SCH_BUSY[id])continue;SEC_SCH_BUSY[id]=1;
  sxfetch('api/v1/sections/'+id+'/'+FG_SPORT+'/teams.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status)).then(j=>{const T0=(j.teams||[]).filter(t=>t&&t.name),TH=T0.filter(t=>t.league||t.division||t.city);   /* owner (Dec 9): teams.json also lists out-of-section opponents (no league/city); only a section's own schools go in its list */
  SEC_SCH[id]=[...new Set((TH.length?TH:T0).map(t=>t.name))].sort((a,b)=>a.localeCompare(b));(TH.length?TH:T0).forEach(t=>{if(t.city)SEC_CITY[id+'|'+t.name]=t.city});_nmSch=null;nmSchFill();secRender()}).catch(()=>{SEC_SCH[id]=[]})}}
/* the section of the logged-in person's team: the one picked at sign-up (profile.sec), else the section whose team list has their school */
const mySec=()=>{const p=myProfile();if(!p)return HOME_SEC;if(p.sec&&SECTIONS[p.sec])return p.sec;if(p.school&&!SD_SCHOOLS.includes(p.school)){for(const k in SEC_SCH)if(SEC_SCH[k].includes(p.school))return k}return HOME_SEC};
/* section chips: your section first */
const secFirst=ids=>{const m=mySec();return ME&&ME.uid&&myProfile()&&ids.includes(m)?[m,...ids.filter(x=>x!==m)]:ids};
/* v515 (owner): section picker is a dropdown; All sections always on top, then your own section, then the rest */
/* v935 (owner, Dec 6): the area is picked on a map of the US. Tap a state (only states with sections light up), the map zooms into it,
   then that state's Section dropdown and its pages show. The map shows until a state is picked on this device (localStorage vs-st)
   and again from "Change state". Map shapes: usmap.js (window.US_MAP {AB:[name, path, [x,y,w,h]]}), loaded the first time it is needed. */
/* state fly-through (flyover.js, window.FLY): a short 3D flight over the state, played when a state with a flight is tapped */
function flyLoad(){if(window.FLY||window.__fly)return;window.__fly=1;const s=document.createElement('script');s.src='flyover.js?v='+encodeURIComponent(APP_BUILD);s.onerror=()=>{window.__fly=0};document.head.appendChild(s)}
const flyGo=(act,st)=>{FLY.play(st);setTimeout(()=>stGo(act,st),220)};
function usMapLoad(){if(window.US_MAP||window.__usm)return;window.__usm=1;const sc=document.createElement('script');sc.src='usmap.js';sc.onload=()=>render();sc.onerror=()=>{window.__usm=0};document.head.appendChild(sc)}
   /* step 2: the map only shows inside the section sheet (pill), the pages open on your section */
function usMapHTML(act){usMapLoad();flyLoad();secMapLoad();const M=window.US_MAP,on=stHas(),anim=M&&!window.__usmSeen;if(M)window.__usmSeen=1;
  const live=on.map(k=>`<button class="btn sm" data-usm="${k}" data-sa="${act}">${esc(STATES[k])}</button>`).join('');
  return `<section class="card usm"><h3>Pick your state</h3><p class="muted">Tap a state to open its sections, players and games.</p>${M?`<svg class="usm-svg${anim?' in':''}" viewBox="0 0 975 610" aria-label="Map of the United States">${Object.entries(M).map(([k,m])=>`<path d="${m[1]}" style="--i:${Math.round(m[2][0]/40)}" class="${on.includes(k)?'on':'off'}" data-usm="${k}" data-sa="${act}"${on.includes(k)?` role="button" tabindex="0" aria-label="${esc(m[0])}"`:''}><title>${esc(m[0])}${on.includes(k)?'':' · not in Varsity yet'}</title></path>`).join('')}</svg>`:'<p class="muted">Loading the map…</p>'}<div class="usm-keys">${live}</div></section>`}
/* a picked state: the Players page opens "All of California" for the home state, everything else opens the state's first live section (yours first) */
function stGo(act,st){UI.pst=st;UI.stMap=0;UI.rv=1;window.__smSt='';try{localStorage.setItem('vs-st',st)}catch(_){}const ids=secFirst(Object.keys(SECTIONS).filter(id=>secSt(id)===st));UI.t2keep=UI.t2a&&ids.length>1?1:0;const v=act==='psec'&&(st===secSt(HOME_SEC)||ids.length>1)?'ALL':(ids.find(secLive)||ids[0]);if(!v)return render();
  const b=document.createElement('button');b.hidden=true;b.dataset.act=act;b.dataset.v=v;document.body.appendChild(b);b.click();b.remove()}
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-usmchg]');if(c){UI.stMap=1;window.__usmSeen=0;window.__smSt='';render();scrollTo(0,0);return}
  const t=e.target.closest&&e.target.closest('[data-usm]');if(!t)return;const st=t.dataset.usm,act=t.dataset.sa;
  if(!stHas().includes(st)){try{say((window.US_MAP&&US_MAP[st]?US_MAP[st][0]:st)+' isn’t in Varsity yet.')}catch(_){}return}
  const fly=window.FLY&&FLY.has(st);if(fly)FLY.prime(st);
  const svg=t.closest('.usm')&&t.closest('.usm').querySelector('svg'),pth=svg&&svg.querySelector('path[data-usm="'+st+'"]');
  if(!pth||!svg.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return fly?flyGo(act,st):stGo(act,st);
  const bb=US_MAP[st][2],pad=Math.max(bb[2],bb[3])*.12,to=[bb[0]-pad,bb[1]-pad,bb[2]+2*pad,bb[3]+2*pad],fr=[0,0,975,610],t0=performance.now();
  svg.classList.add('zoom');pth.classList.add('sel');
  const step=n=>{const k=Math.min(1,(n-t0)/380),q=1-Math.pow(1-k,3);svg.setAttribute('viewBox',fr.map((v,i)=>(v+(to[i]-v)*q).toFixed(1)).join(' '));if(k<1)requestAnimationFrame(step);else setTimeout(()=>fly?flyGo(act,st):stGo(act,st),50)};requestAnimationFrame(step)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.dataset&&e.target.dataset.usm&&e.target.tagName.toLowerCase()==='path'){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
/* the picked state (its shape, name, Change state), then a Section dropdown holding only that state's sections */
const stBadge=st=>{usMapLoad();const m=window.US_MAP&&US_MAP[st];return `<div class="usm-bar">${m?`<svg viewBox="${m[2].join(' ')}" aria-hidden="true"><path d="${m[1]}"/></svg>`:''}<div class="usm-nm"><small>State</small><b>${esc(STATES[st])}</b></div><button class="btn sm ghost" data-usmchg="1">Change state</button></div>`};
function secMapLoad(){if(window.SEC_MAP||window.__scm)return;window.__scm=1;const sc=document.createElement('script');sc.src='secmap.js?v='+encodeURIComponent(APP_BUILD);sc.onload=()=>render();sc.onerror=()=>{window.__scm=0};document.head.appendChild(sc)}
