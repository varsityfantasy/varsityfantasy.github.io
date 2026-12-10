const METALS=[['bronze','Bronze','c','#CD7F32','#7a4518'],['silver','Silver','u','#E3E7EC','#7d8794'],['gold','Gold','r','#FFD36B','#a8761c'],['plat','Platinum','e','#D9E4F5','#8fa3c8'],['diamond','Diamond','l','#9FF3FF','#3a7bd5'],['inferno','Inferno','m','#FF4F6D','#FFB13D']];
const SOLID_NC=[['white','White','#FFFFFF'],['silver','Silver','#C9CFD6'],['red','Red','#FF4B4B'],['crimson','Crimson','#E0314B'],['orange2','Tangerine','#FF8A3D'],['yellow','Yellow','#FFE14D'],['lime2','Electric lime','#C8F526'],['green','Green','#3DDC84'],['mint','Mint','#5FE0B7'],['teal','Teal','#2EC4C4'],['cyan','Cyan','#4FD8FF'],['blue','Blue','#4C8DFF'],['indigo','Indigo','#7C83FF'],['violet','Violet','#B48CFF'],['magenta','Magenta','#FF4FE0'],['rose','Rose','#FF7AA8'],['peach','Peach','#FFB38A'],['sand','Sand','#E9D6A8'],['copper','Copper','#E08A4E'],['olive','Olive','#B5C25A']];
(function(){
  const add=x=>ITEMS.push(x);
  for(const [k,n,a,b,d] of PALS){
    for(const [pk,pn,r,f] of BN_PATS)add({id:`bn_${pk}_${k}`,k:'banner',r,n:`${n} ${pn}`,d:`${pn} banner in ${n}.`,bg:f(a,b,d),set:k});
    for(const [fk,fn,r,f] of FR_STY)add({id:`fr_${fk}_${k}`,k:'frame',r,n:`${n} ${fn} frame`,d:`${fn} ring in ${n}.`,cg:f(a,b),fc:fk==='rim'?[b,a]:[a,b],set:k});
    add({id:`nc_g_${k}`,k:'name',r:'r',n:`${n} name`,d:`Name fades ${n}.`,grad:`linear-gradient(90deg,${a},${b})`,set:k});
    add({id:`cb_p_${k}`,k:'cback',r:'c',n:`${n} card back`,d:`Card back in ${n}.`,cb:[b,a,d,b],set:k});
    add({id:`cb_s_${k}`,k:'cback',r:'e',n:`${n} striped card back`,d:`Striped card back in ${n}.`,cb:[b,a,d,b],cbs:1,set:k});
    add({id:`bu_p_${k}`,k:'bubble',r:'c',n:`${n} bubble`,d:`Chat bubble in ${n}.`,bu:[a,b],set:k});
    add({id:`bu_g_${k}`,k:'bubble',r:'r',n:`${n} fade bubble`,d:`Faded chat bubble in ${n}.`,bu:[a,b],bug:d,set:k});
    add({id:`bd_set_${k}`,k:'badge',r:'l',ex:1,n:`${n} crest`,d:`Own every ${n} item to earn this crest.`,ic:'shield',m:[a,b],set:k});
  }
  SOLID_NC.forEach(([k,n,c],i)=>add({id:`nc_s_${k}`,k:'name',r:i%2?'u':'c',n:`${n} name`,d:`${n} name.`,col:c}));
  TITLES.forEach(([t,r],i)=>add({id:`ti_${i}`,k:'title',r,n:t,d:`Shows “${t}” under your name.`}));
  /* v340 (owner): only Legendary (Diamond) and Mythical (Inferno) badges exist; Bronze/Silver/Gold/Platinum were removed. Owned copies of removed ones just stop showing. */
  for(const [ik,[inm]] of Object.entries(BADGE_IC))for(const [mk,mn,r,c1,c2] of METALS)if(r==='l'||r==='m')add({id:`bd_${ik}_${mk}`,k:'badge',r,n:`${mn} ${inm}`,d:`${mn} ${inm.toLowerCase()} next to your name.`,ic:ik,m:[c1,c2]});
  /* collection milestones (exclusive, never in packs) */
  for(const [need,id,k,n,extra] of [[25,'mx_25','name','Collector name',{grad:'linear-gradient(90deg,#FFC23D,#FFE9A8)'}],[50,'mx_50','frame','Collector frame',{cg:'conic-gradient(#9FF3FF,#B48CFF,#FF7AA8,#FFD36B,#9FF3FF)',fc:['#9FF3FF','#B48CFF'],glow:1}],
    [100,'mx_100','banner','Hall of Fame banner',{bg:'radial-gradient(ellipse at 50% -10%,rgba(255,236,170,.9),transparent 55%),repeating-linear-gradient(90deg,rgba(255,255,255,.06) 0 2px,transparent 2px 9px),linear-gradient(180deg,#3a2705,#0b0a12)'}],
    [150,'mx_150','name','Prism name',{grad:'linear-gradient(90deg,#9FF3FF,#B48CFF,#FF7AA8,#FFD36B,#9FF3FF)',anim:1}],[250,'mx_250','badge','Diamond Crown',{ic:'crown',m:['#9FF3FF','#3a7bd5']}],
    [400,'mx_400','badge','Completionist crown',{ic:'crown',m:['#FFE9A8','#FFC23D']}],[600,'mx_600','cback','Prism card back',{cb:['#fff','#7c5cff','#14062e','#fff'],holo:1}]])
    add(Object.assign({id,k,r:'m',ex:1,need,n,d:`Own ${need} cosmetics to unlock.`},extra));
})();
/* v254: the design cosmetics, built. Each kind is applied in one place:
   theme  → html[data-th] (CSS variables)          coin  → coinIc() next to token amounts
   icon   → html[data-ai] (header logo tile)        share → cardBlob() (your own rank card only)
   walkup → the "on the clock" announcement in league drafts (everyone sees yours)
   crest  → your team in league standings and matchups (everyone sees it)
   lineup → your league lineup cards (everyone sees it)
   field  → your Simulate field / court (sp: sport)  jersey → your Simulate player cards */
const THEMES={th_fnl:['Friday Night Lights','r','#0b1a3a','#FFD23D'],th_wood:['Hardwood','r','#26190f','#E86A2C'],th_ice:['Ice','e','#eaf4fb','#1d6fd6'],th_neon:['Neon Turf','l','#110a2c','#FF4FE0'],th_gold:['24K Gold','m','#1a1409','#F2BE2C']};
const COINS={cn_silver:['Silver coin','u'],cn_pig:['Pigskin coin','r'],cn_hoop:['Hoops coin','r'],cn_neon:['Neon coin','e'],cn_diamond:['Diamond coin','l'],cn_holo:['Holo coin','l'],cn_inferno:['Inferno coin','m']};
const ICONS={ai_black:['Blackout icon','u'],ai_wood:['Hardwood icon','r'],ai_night:['Night game icon','r'],ai_ice:['Ice icon','e'],ai_neon:['Neon icon','e'],ai_holo:['Holo icon','l'],ai_gold:['24K Gold icon','m']};
const WALKUPS={wu_spot:['Spotlight & smoke','r'],wu_tunnel:['Tunnel run-out','r'],wu_bolt:['Lightning strike','e'],wu_fw:['Fireworks','e'],wu_fire:['Wall of fire','l'],wu_gold:['Gold confetti','m']};
const LINEUPS={lu_carbon:['Carbon lineup cards','r'],lu_ice:['Ice lineup cards','r'],lu_neon:['Neon lineup cards','e'],lu_fire:['Fire lineup cards','e'],lu_gold:['Gold foil lineup cards','l'],lu_holo:['Holo lineup cards','m']};
const SIM_SKINS={fd_snow:['Snow Bowl field','e','fb'],fd_night:['Under the lights field','l','fb'],fd_neon:['Neon Turf field','m','fb'],fd_black:['Blacktop court','r','bb'],fd_ice:['Ice court','e','bb'],fd_space:['Zero Gravity court','m','bb']};
/* share card styles: one description drives the canvas drawing and the little preview */
const SHARE={
  news:['Newspaper','u',{base:'#efe9da',lin:[180,['#efe9da','#e3d8bf']],ink:'#1a1a1a',sub:'#444',num:'#b3121b',box:'rgba(0,0,0,0)',bs:'#1a1a1a',font:'serif'}],
  team:['Team colours','u',{base:'#6B1A2B',lin:[115,[['#6B1A2B',0],['#6B1A2B',.58],['#D8A630',.58],['#D8A630',.64],['#6B1A2B',.64],['#6B1A2B',1]]],ink:'#fff',sub:'#f3e2c0',num:'#D8A630'}],
  wood:['Hardwood','u',{base:'#c98a4b',pat:'wood',ink:'#1d0e04',sub:'#3a2210',num:'#1d0e04',box:'rgba(42,22,8,.18)'}],
  blue:['Blueprint','r',{base:'#1b4f9c',pat:'grid',pc:'rgba(255,255,255,.14)',ink:'#eaf3ff',sub:'#cfe0ff',num:'#ffd23d',box:'rgba(0,0,0,0)',bs:'rgba(234,243,255,.6)',font:'mono'}],
  vint:['Vintage card','r',{base:'#e9dcc0',frame:'#f6efe0',ink:'#3a2a14',name:'#8a1f12',sub:'#5a4528',num:'#8a1f12',box:'#f6efe0',bs:'#c9b48a',font:'serif'}],
  pola:['Polaroid','r',{base:'#fafafa',frame:'#fafafa',inner:[160,['#2f8f3a','#14244A']],ink:'#fff',sub:'#e3eef8',num:'#ffd23d'}],
  lights:['Friday night','r',{lin:[180,['#0b1a3a','#0a2a1a','#1f6b2b']],spots:[[.15,0,'rgba(255,255,220,.85)'],[.85,0,'rgba(255,255,220,.85)']],ink:'#fff',sub:'#d6e2f2',num:'#FFD23D'}],
  carbon:['Carbon','r',{base:'#1d2025',pat:'carbon',stripe:'#E3B23C',ink:'#fff',sub:'#c9cfd6',num:'#E3B23C'}],
  ice:['Ice','e',{lin:[160,['#e8f7ff','#8fd3ff','#3d7fb0']],shine:1,ink:'#0b2a4a',sub:'#24486e',num:'#14183a',box:'rgba(255,255,255,.45)'}],
  fire:['Heat check','e',{lin:[180,['#1a0603','#9e1b0b','#ff5a1f']],spots:[[.2,1.05,'rgba(255,210,61,.9)'],[.65,1.1,'rgba(255,154,31,.85)']],ink:'#fff',sub:'#ffe0c8',num:'#ffd23d'}],
  neon:['Neon','e',{base:'#07041a',border:'#26F0FF',ink:'#fff',name:'#7dfcff',glow:'#26F0FF',sub:'#c9c2ff',num:'#FF4FE0',box:'rgba(255,255,255,.05)',bs:'#26F0FF'}],
  comic:['Comic','e',{base:'#ffd23d',pat:'dots',pc:'#ff3b3b',ink:'#111',name:'#fff',stroke:'#111',sub:'#111',num:'#d2202f',box:'#fff',bs:'#111',thick:1}],
  street:['Graffiti','e',{base:'#4f4f55',spots:[[.3,.4,'rgba(61,220,132,.7)'],[.75,.3,'rgba(255,79,224,.7)'],[.6,.7,'rgba(79,216,255,.6)']],ink:'#fff',name:'#c8f526',stroke:'#111',tilt:1,sub:'#eee',num:'#c8f526'}],
  pixel:['Arcade','e',{base:'#0b0d1e',pat:'scan',ink:'#c8f526',name:'#c8f526',shadow:'#ff4fe0',sub:'#c8f526',num:'#ff4fe0',box:'rgba(0,0,0,0)',bs:'#c8f526',font:'mono',square:1}],
  mag:['Magazine cover','e',{lin:[180,['#d9d9d9','#a9a9a9']],mast:'#d2202f',ink:'#111',name:'#fff',stroke:'#111',sub:'#222',num:'#d2202f',box:'rgba(0,0,0,.12)'}],
  retro:['Retro wave','l',{lin:[180,[['#2b0a4a',0],['#7a1a6b',.45],['#ff6a3d',.7],['#ffd23d',.72],['#1a0a2e',.72],['#1a0a2e',1]]],pat:'retrogrid',ink:'#fff',name:'#ffd23d',shadow:'#ff4fe0',sub:'#ffd7f5',num:'#ffd23d'}],
  chrome:['Chrome','l',{lin:[180,['#f4f7fb','#9aa6b8','#e9eef5','#6b7787','#d9dfe8']],shine:1,ink:'#10161f',sub:'#2a3340',num:'#14183a',box:'rgba(16,22,31,.12)'}],
  galaxy:['Galaxy','l',{base:'#090821',spots:[[.3,.6,'rgba(180,90,255,.75)'],[.75,.35,'rgba(47,107,255,.65)']],pat:'stars',ink:'#fff',sub:'#d7c4ff',num:'#d7c4ff'}],
  marble:['Marble','l',{lin:[160,['#fbfbfb','#e6e6ea']],pat:'veins',ink:'#1c1c22',sub:'#444',num:'#b3121b',box:'rgba(28,28,34,.06)',bs:'#D8B36A',font:'serif'}],
  lava:['Lava','l',{base:'#1a0402',spots:[[.3,.3,'rgba(255,154,31,.9)'],[.7,.65,'rgba(255,59,31,.85)'],[.4,.85,'rgba(255,210,61,.8)']],ink:'#fff',sub:'#ffd9c2',num:'#ffd23d'}],
  gold:['Gold foil','m',{lin:[135,['#6b4a0e','#f5d27a','#c9952c','#5a3d0a']],shine:1,ink:'#1a1205',sub:'#3a2705',num:'#14183a',box:'rgba(26,18,5,.18)'}],
  holo:['Holo','m',{conic:['#ff7eb3','#7afcff','#feff9c','#b48cff','#ff7eb3'],shine:1,ink:'#14062e',sub:'#2a1650',num:'#14183a',box:'rgba(255,255,255,.35)'}],
  ring:['Ring night','m',{lin:[180,['#0b0a12','#2a1d05']],spots:[[.5,.36,'rgba(255,236,170,.55)']],ring:1,ink:'#fff',name:'#FFD36B',sub:'#e8d9b0',num:'#FFD36B'}],
  diamond:['Diamond','m',{lin:[160,['#c9f6ff','#5fb4ff','#2a4fb5']],shine:1,ink:'#08224a',sub:'#123a6e',num:'#14183a',box:'rgba(255,255,255,.4)'}],
  inferno:['Inferno','m',{conic:['#ffd23d','#ff5a1f','#9e1b0b','#2a0505','#9e1b0b','#ff5a1f','#ffd23d'],cy:1.1,ink:'#fff',glow:'#ff4f6d',sub:'#ffe0c8',num:'#fff'}],
  /* v694 (owner): more rank card designs */
  field:['Gridiron','u',{base:'#2f7d32',pat:'yard',pc:'rgba(255,255,255,.5)',ink:'#fff',sub:'#e6f5e6',num:'#fff',box:'rgba(0,0,0,.22)',bs:'rgba(255,255,255,.7)'}],
  chalk:['Chalkboard','u',{base:'#22302a',pat:'chalk',pc:'rgba(255,255,255,.16)',ink:'#f2f2ea',sub:'#cfd8cf',num:'#ffe27a',box:'rgba(0,0,0,0)',bs:'rgba(242,242,234,.7)',font:'mono'}],
  mint:['Mint','u',{lin:[160,['#e9fff6','#b8f2dc']],ink:'#0f3a2c',sub:'#2b5e4c',num:'#0e8a5f',box:'rgba(255,255,255,.6)'}],
  jersey:['Jersey stripes','r',{base:'#14244A',pat:'diag',pc:'rgba(255,255,255,.07)',ink:'#fff',sub:'#cdd8f0',num:'#FFC21A',box:'rgba(255,255,255,.08)',bs:'#FFC21A'}],
  camo:['Camo','r',{base:'#4b5a3a',spots:[[.2,.3,'rgba(30,38,24,.9)'],[.75,.2,'rgba(120,128,84,.9)'],[.4,.72,'rgba(30,38,24,.85)'],[.88,.8,'rgba(140,130,90,.8)']],ink:'#f2efe2',sub:'#e3e0cc',num:'#f2c94c',box:'rgba(0,0,0,.25)'}],
  sakura:['Cherry blossom','r',{lin:[160,['#ffe3ee','#ffb7cf']],pat:'dots',pc:'rgba(255,255,255,.65)',ink:'#5a1030',sub:'#7a2a4a',num:'#d2205f',box:'rgba(255,255,255,.55)'}],
  aurora:['Aurora','e',{base:'#04121c',spots:[[.2,.2,'rgba(61,255,170,.6)'],[.8,.35,'rgba(79,140,255,.6)'],[.5,.92,'rgba(180,90,255,.5)']],ink:'#fff',sub:'#d4f5ea',num:'#7dffcf'}],
  honey:['Honeycomb','e',{base:'#f2a900',pat:'hex',pc:'rgba(80,40,0,.35)',ink:'#1a0e00',sub:'#3a2200',num:'#1a0e00',box:'rgba(255,255,255,.3)',bs:'#1a0e00'}],
  ocean:['Deep sea','e',{lin:[180,['#0a5f8f','#062a4f','#020c1f']],spots:[[.5,0,'rgba(140,230,255,.45)']],ink:'#fff',sub:'#c4ecff',num:'#5ff2ff'}],
  vice:['Vice','l',{lin:[160,['#ff4fd2','#7a2bd8','#1ad8d0']],ink:'#fff',shadow:'#1b0a3a',sub:'#ffe6fb',num:'#fff36b',box:'rgba(20,6,40,.35)'}],
  blackout:['Blackout','l',{lin:[180,['#141414','#000']],border:'#E3B23C',ink:'#fff',sub:'#a8a8a8',num:'#E3B23C',box:'rgba(255,255,255,.04)',bs:'#E3B23C'}],
  storm:['Thunder','l',{lin:[180,['#1b2333','#0b0f18']],spots:[[.7,.08,'rgba(160,190,255,.55)'],[.2,0,'rgba(120,140,200,.4)']],glow:'#9fc0ff',ink:'#fff',sub:'#c8d4ee',num:'#ffe95c'}],
  emerald:['Emerald','l',{lin:[150,['#7dffc0','#0f9b5a','#04331e']],shine:1,ink:'#fff',sub:'#d6ffe9',num:'#fff',box:'rgba(0,0,0,.2)'}],
  royal:['Royal','m',{lin:[150,['#2a0a4a','#5a1a8a','#2a0a4a']],pat:'diag',pc:'rgba(255,211,107,.08)',border:'#FFD36B',ink:'#fff',name:'#FFD36B',sub:'#e8d9ff',num:'#FFD36B',box:'rgba(0,0,0,.25)',bs:'#FFD36B',font:'serif'}],
  ruby:['Ruby','m',{lin:[150,['#ff6b8a','#b3123b','#4a0012']],shine:1,ink:'#fff',sub:'#ffd6df',num:'#fff',box:'rgba(0,0,0,.2)'}]};
const CREST_SHAPES={shield:'polygon(50% 0,100% 12%,100% 60%,50% 100%,0 60%,0 12%)',round:'circle(50%)',diamond:'polygon(50% 0,100% 50%,50% 100%,0 50%)',pennant:'polygon(0 0,100% 0,100% 70%,50% 100%,0 70%)',hex:'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)'};
(function(){
  const add=x=>ITEMS.push(x);
  for(const [id,[n,r]] of Object.entries(THEMES))add({id,k:'theme',r,n:n+' theme',d:'Changes the colours of the whole app for you.'});
  for(const [id,[n,r]] of Object.entries(COINS))add({id,k:'coin',r,n,d:'Your token coin everywhere tokens show.'});
  for(const [id,[n,r]] of Object.entries(ICONS))add({id,k:'icon',r,n,d:'The Varsity logo tile at the top of the app.'});
  for(const [id,[n,r]] of Object.entries(WALKUPS))add({id,k:'walkup',r,n:n+' walk-up',d:'Plays for everyone in a league draft when you are on the clock.'});
  for(const [id,[n,r]] of Object.entries(LINEUPS))add({id,k:'lineup',r,n,d:'How your lineup cards look to everyone in your leagues.'});
  for(const [id,[n,r,sp]] of Object.entries(SIM_SKINS))add({id,k:'field',r,n,sp,d:'Your '+(sp==='bb'?'court':'field')+' in '+(sp==='bb'?'82-0':'10-0')+'.'});
  for(const [k,[n,r]] of Object.entries(SHARE))add({id:'sh_'+k,k:'share',r,n:n+' share card',d:'The style of your own rank card when you save or share it.'});
  const SPECIAL={round:'r',diamond:'e',pennant:'l',hex:'m'},SP_PAL=['navygold','scarlet','purple','teal','blackorange','volt'];
  for(const [k,n,a,b] of PALS){
    add({id:`jy_${k}`,k:'jersey',r:'u',n:`${n} jerseys`,d:`Your Simulate players wear ${n}.`,jy:[a,b]});
    add({id:`cr_shield_${k}`,k:'crest',r:'c',n:`${n} shield crest`,d:'Your team crest in league standings and matchups.',cr:[a,b,'shield']});
  }
  for(const [shape,r] of Object.entries(SPECIAL))for(const pk of SP_PAL){const P=PALS.find(p=>p[0]===pk);add({id:`cr_${shape}_${pk}`,k:'crest',r,n:`${P[1]} ${shape} crest`,d:'Your team crest in league standings and matchups.',cr:[P[2],P[3],shape]})}
})();
/* v400 (owner, Nov 10): bobblehead gear. Everyone has the base bobblehead (Locker → Avatar, drawn by bh.js); these dress it and only drop from the Accessories pack.
   bh = the look: c/c2 colours, d design (see bhPat), arm 'L' = one sleeve, txt = words on a back plate. Brand names are made up for Varsity (no real brands). */
const BH_K=['bhSleeve','bhPlate'];
(function(){const add=x=>ITEMS.push(Object.assign({sp:'fb'},x));
  const COL=[['black','Black','#1b1d24'],['white','White','#f4f6fa'],['grey','Grey','#8d96a5'],['navy','Navy','#1c2c5e'],['red','Red','#d42a35'],['royal','Royal','#2456d6'],['gold','Gold','#f2b632'],['pink','Hot pink','#ff4f9a'],['volt','Volt','#c8f526'],['orange','Orange','#ff7a1f'],['purple','Purple','#6a35c9'],['teal','Teal','#12a5a0']];
  COL.forEach(([k,n,c],i)=>{add({id:'bhs_'+k,k:'bhSleeve',r:i<6?'c':'u',n:`Tenfold ${n.toLowerCase()} sleeves`,d:`${n} arm sleeves on both arms.`,bh:{c,d:'solid'}});
    add({id:'bhp_'+k,k:'bhPlate',r:i<6?'c':'u',n:`Ironside ${n.toLowerCase()} back plate`,d:`A ${n.toLowerCase()} back plate.`,bh:{c,d:'solid'}})});
  for(const [k,n,c] of [['black','Black','#1b1d24'],['white','White','#f4f6fa'],['red','Red','#d42a35'],['volt','Volt','#c8f526']])add({id:'bhs1_'+k,k:'bhSleeve',r:'u',n:`Tenfold ${n.toLowerCase()} single sleeve`,d:`One ${n.toLowerCase()} sleeve, on the free arm.`,bh:{c,d:'solid',arm:'L'}});
  const DS=[['stripe','striped','r',[['#f4f6fa','#d42a35','Red stripe'],['#1b1d24','#f2b632','Black and gold'],['#1c2c5e','#f4f6fa','Navy stripe'],['#2456d6','#ff7a1f','Royal and orange']]],
    ['split','two-tone','r',[['#d42a35','#1b1d24','Red and black'],['#f4f6fa','#2456d6','White and royal'],['#6a35c9','#f2b632','Purple and gold']]],
    ['camo','camo','r',[['#5b6b3a','#2a2f1c','Woodland'],['#9aa3b0','#3a4150','Snow']]],
    ['digi','digital camo','e',[['#2456d6','#0d1b4d','Blue'],['#ff4f9a','#5a0f3a','Pink']]],
    ['checker','checkered','e',[['#f4f6fa','#1b1d24','Race day'],['#f2b632','#1b1d24','Hornet']]],
    ['bolt','lightning','e',[['#1b1d24','#ffe14d','Storm'],['#2456d6','#f4f6fa','Blue strike']]],
    ['star','star','e',[['#1c2c5e','#f4f6fa','All-star'],['#d42a35','#f2b632','Captain']]],
    ['flame','flame','l',[['#1b1d24','#ff5a1f','Inferno'],['#1c2c5e','#26d7ff','Blue fire']]],
    ['drip','drip','l',[['#f4f6fa','#ff4f9a','Pink drip'],['#1b1d24','#f2b632','Gold drip']]],
    ['ice','iced','l',[['#bfe9ff','#f4fbff','Frozen']]],
    ['galaxy','galaxy','m',[['#1b0f3d','#b48cff','Galaxy']]],['gold','24K','m',[['#f2b632','#fff3b0','24K']]],['holo','holo','m',[['#b7c4ff','#ff9de6','Holo']]]];
  for(const [d,dn,r,cs] of DS)cs.forEach(([c,c2,n],i)=>{const hi='lm'.includes(r);
    add({id:`bhs_${d}${i}`,k:'bhSleeve',r,n:`${hi?'Kiln':'Halo'} ${n.toLowerCase()} sleeves`,d:`${dn[0].toUpperCase()+dn.slice(1)} arm sleeves.`,bh:{c,c2,d}});
    add({id:`bhp_${d}${i}`,k:'bhPlate',r,n:`${hi?'Kiln':'Northfield'} ${n.toLowerCase()} back plate`,d:`A ${dn} back plate.`,bh:{c,c2,d}})});
  for(const [k,txt,r,c,c2] of [['him','HIM','r','#1b1d24','#f4f6fa'],['dawg','DAWG','r','#d42a35','#f4f6fa'],['lock','LOCKDOWN','e','#1c2c5e','#f2b632'],['diff','BUILT DIFFERENT','e','#f4f6fa','#1b1d24'],['one','1 OF 1','l','#f2b632','#1b1d24'],['goat','G.O.A.T.','m','#1b1d24','#f2b632']])
    add({id:'bhp_t_'+k,k:'bhPlate',r,n:`Northfield "${txt}" back plate`,d:`A back plate that says ${txt}.`,bh:{c,c2,d:'solid',txt}});
})();
const ITEM=Object.fromEntries(ITEMS.map(x=>[x.id,x]));
const COS_K=['ball','frame','banner','name','cback','bubble','badge','theme','coin','icon','share','walkup','crest','lineup','field','jersey']/* owner Dec 9: titles removed */;   /* owner Dec 5: avatar is gone, so back plates and arm sleeves (bhSleeve, bhPlate) are no longer cosmetics: not in the shop, Cosmetics tab or counts */
const PACKS={
  /* v400 (owner): Accessories pack: 3 pieces of bobblehead gear (arm sleeves, back plates), nothing else */
  gear:{n:'Accessories pack',c:3,tok:300,odds:{c:40,u:30,r:18,e:8,l:3,m:1},g:'',gear:1,off:1},   /* owner Dec 5: avatar removed, so no Accessories pack (kept defined for packs people already own) */
  /* v420 (owner): Spotlight pack: special player cards only (Prizm, Game Ticket, Hot Streak, Playbook, Signature, Friday Night Lights, Headline, Rivalry, Arcade) */
  spot:{n:'Spotlight pack',c:3,tok:2000,odds:{e:70,l:24,m:6},g:'',cards:1,spc:1},
  /* v421 (owner): Special Edition pack: one card of every special style (9 cards). Gift only. */
  alls:{n:'Special Edition pack',c:9,tok:0,odds:{e:70,l:24,m:6},g:'',cards:1,spc:1,each:1,off:1},
  rookie:{n:'Rookie pack',c:3,tok:250,odds:{c:50,u:30,r:15,e:3,l:1.5,m:.5},g:''},
  player:{n:'Pro pack',c:5,tok:750,odds:{c:30,u:35,r:22,e:8,l:3,m:2},g:''},
  /* v380 (owner): Pick Your Team pack: Pro pack odds, but you pick the team; the card is one of that team's players or its team card. v381: 1 card */
  team:{n:'Pick Your Team pack',c:1,tok:1200,odds:{c:30,u:35,r:22,e:8,l:3,m:2},g:'',cards:1,team:1},
  /* v342 (owner): Player + Team pack: 5 player/team cards only (no cosmetics, perks or boosts), a bit better odds than the Pro pack (v380: no guaranteed last card, just the odds) */
  cards:{n:'Player + Team pack',c:5,tok:1000,odds:{c:20,u:32,r:26,e:12,l:6,m:4},g:'',cards:1},
  champs:{n:'Champion pack',c:10,tok:1750,odds:{c:20,u:30,r:25,e:13,l:7,m:5},g:''},
  /* v285 Hall of Fame pack (was God pack; key stays 'god'): cosmetics only (no cards or perks), Rare and up (v380: no guaranteed last item) */
  god:{n:'Hall of Fame pack',c:5,tok:5000,odds:{r:33,e:35,l:17,m:8},g:'',cos:1},
  /* v366 (owner): Pick 1 of 5: 5 players, one is a Top 10 Immortal card, you keep 1 (odds are for the other 4, Rare or better) */
  pick:{n:'Pick 1 of 5 pack',c:5,tok:4000,odds:{r:40,e:32,l:19,m:9},g:'',pick:1,off:1},   /* v380 (owner): removed from the Shop (off); gifts/half-done picks still open */
  /* v382 (owner): the Welcome pack: you pick a team and get a walkout player (Rare to Immortal) + 10 more cards, once per account (off: not in the Shop) */
  welcome:{n:'Welcome pack',c:10,tok:0,odds:{c:25,u:32,r:25,e:11,l:5,m:2},g:'',cards:1,off:1},
  /* v401 (owner): Duo pack: 3 Duo cards (two teammates on one double-sided card), Epic or better; they unlock parlays */
  duo:{n:'Duo pack',c:3,tok:2000,odds:{e:80,l:16,m:4},g:'',cards:1,duo:1},
  /* v402 (owner): a free gift for everyone: 1 Duo card from a school you choose, once per account (off: not sold) */
  duogift:{n:'Duo gift',c:1,tok:0,odds:{e:80,l:16,m:4},g:'',cards:1,duo:1,team:1,off:1},
  godpick:{n:'God Picks pack',c:5,tok:25000,odds:{},g:'',pick:1,all:1}};   /* v386 (owner): back in the Shop, still the most expensive pack */
/* v893 (owner): shop pack artwork, one illustration per pack that matches what is inside (card fans, sleeve + plate, helmet, trophy, spotlight card, linked duo cards, laurel, crown) */
let _lkN=0;
function lkArt(k,cnt,lab){
  const id='lk'+(++_lkN),F="style=\"font-family:var(--f-display,inherit)\"";
  const TT={rookie:['ROOKIE','#4C86FF','#0E2563'],gear:['ACCESSORIES','#FF9A4D','#6E100C'],player:['PRO','#9A6BFF','#180740'],cards:['PLAYERS + TEAMS','#2DE0BC','#06283D'],team:['PICK YOUR TEAM','#FF8A3D','#560C09'],champs:['CHAMPION','#FFE27A','#8E6000'],spot:['SPOTLIGHT','#2B2A7A','#070B20'],duo:['DUO','#7A4DFF','#4B1FB8'],god:['HALL OF FAME','#26F0FF','#3A0F6B'],godpick:['GOD PICKS','#2c1a05','#06060c'],welcome:['WELCOME','#FFC23D','#5A1A0C'],alls:['SPECIAL EDITION','#FF6BD6','#2B0F55'],pick:['PICK 1 OF 5','#9A6BFF','#1A0B3D']}[k]||['PACK','#556','#111'];
  const stops=(a)=>a.map((c,i)=>`<stop offset="${a.length>1?i/(a.length-1):0}" stop-color="${c}"/>`).join('');
  const card=(x,y,w,h,r,cols,n)=>{const g=id+'c'+(++_lkN);return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">${stops(cols)}</linearGradient></defs><g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="4" fill="url(#${g})" stroke="#fff" stroke-opacity=".9" stroke-width="1.3"/><rect x="${-w/2+3}" y="${-h/2+3}" width="${w-6}" height="${h-6}" rx="2.5" fill="rgba(0,0,0,.30)"/><circle cx="0" cy="${-h*.1}" r="${w*.17}" fill="#fff" fill-opacity=".88"/><path d="M${-w*.3} ${h*.36}Q0 ${h*.02} ${w*.3} ${h*.36}Z" fill="#fff" fill-opacity=".88"/><text x="${-w/2+5}" y="${-h/2+10}" font-size="7.5" font-weight="900" fill="#fff" ${F}>${n}</text></g>`};
  const fan=(n,cy,cols,w,h,nums)=>{const o=[];for(let i=0;i<n;i++){const t=n===1?0:i/(n-1)-.5;o.push([Math.abs(t),card(70+t*(n>3?64:50),cy+t*t*34,w,h,t*40,cols,nums[i%nums.length])])}return o.sort((a,b)=>b[0]-a[0]).map(a=>a[1]).join('')};
  const spark=(x,y,s,c)=>`<path d="M${x} ${y-s}L${x+s*.28} ${y-s*.28}L${x+s} ${y}L${x+s*.28} ${y+s*.28}L${x} ${y+s}L${x-s*.28} ${y+s*.28}L${x-s} ${y}L${x-s*.28} ${y-s*.28}Z" fill="${c||'#fff'}"/>`;
  let m='',h='';
  if(k==='rookie'){m=`<g stroke="#fff" stroke-opacity=".25" stroke-width="1.2"><path d="M0 128H140M0 142H140M0 158H140"/><path d="M70 128V160M40 128 22 160M100 128 118 160"/></g><circle cx="14" cy="22" r="26" fill="#fff" fill-opacity=".12"/><circle cx="126" cy="22" r="26" fill="#fff" fill-opacity=".12"/>`;h=fan(3,104,['#EBC48F','#8A5320'],40,56,[55,58,61])}
  else if(k==='gear'){m=`<g opacity=".16" stroke="#fff"><path d="M0 70H140M0 100H140M0 130H140M28 56V160M70 56V160M112 56V160"/></g><rect x="0" y="146" width="140" height="16" fill="#111"/><path d="M-10 162 4 146h10L0 162zM18 162 32 146h10L28 162zM46 162 60 146h10L56 162zM74 162 88 146h10L84 162zM102 162 116 146h10L112 162zM130 162 144 146h10L140 162z" fill="#FFC23D"/>`;
    h=`<g transform="translate(44 104) rotate(-24)"><rect x="-36" y="-15" width="72" height="30" rx="14" fill="#1b1b22" stroke="#fff" stroke-width="1.5"/><rect x="-10" y="-15" width="6" height="30" fill="#FFC23D"/><rect x="2" y="-15" width="6" height="30" fill="#fff"/><rect x="14" y="-15" width="6" height="30" fill="#FFC23D"/></g><g transform="translate(98 100) rotate(8)"><path d="M-20 -30H20L25 6Q0 34 -25 6Z" fill="#23232c" stroke="#FFE08A" stroke-width="2"/><text x="0" y="3" text-anchor="middle" font-size="22" font-weight="900" fill="#FFE08A" ${F}>12</text></g>`}
  else if(k==='player'){m=[0,1,2,3,4,5].map(i=>`<path d="M-4 ${60+i*18}L70 ${86+i*18}L144 ${60+i*18}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="5"/>`).join('')+`<path d="M70 52V170" stroke="#FFE08A" stroke-opacity=".6" stroke-width="2"/>`;h=fan(5,106,['#F4F6FB','#7983A3'],34,48,[72,75,78,80,76])}
  else if(k==='cards'){m=`<circle cx="70" cy="104" r="46" fill="#fff" fill-opacity=".1"/>`+[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${10+i*17}" cy="${60+(i%2)*10}" r="1.6" fill="#fff" fill-opacity=".4"/>`).join('');
    h=card(46,106,36,50,-14,['#7EF5D6','#0E7F8E'],'78')+card(94,106,36,50,14,['#7EF5D6','#0E7F8E'],'81')+`<path d="M70 68 94 76V104Q94 126 70 136 46 126 46 104V76Z" fill="#0A3550" stroke="#FFE08A" stroke-width="2.5"/><path d="M70 82l5.5 11.5 12.5 1.8-9 8.8 2.1 12.4-11.1-5.8-11.1 5.8 2.1-12.4-9-8.8 12.5-1.8z" fill="#FFE08A"/>`}
  else if(k==='team'){m=`<path d="M0 54Q70 76 140 54" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2"/>`+[0,1,2,3,4,5,6,7].map(i=>{const x=8+i*17.5,y=56+Math.sin(i/7*Math.PI)*10;return `<path d="M${x} ${y}l8 0-4 13z" fill="${i%2?'#fff':'#FFC23D'}"/>`}).join('')+`<circle cx="70" cy="118" r="42" fill="#fff" fill-opacity=".12"/>`;
    h=`<g transform="translate(70 112) scale(.62) translate(-55 -50)"><path d="M12 64C8 28 36 6 66 10 92 14 100 40 98 60L96 74 74 74 66 90 40 92C24 92 14 80 12 64Z" fill="#fff" stroke="#3a0a08" stroke-width="3"/><path d="M12 64C8 28 36 6 66 10 92 14 100 40 98 60L70 58C60 44 40 40 12 64Z" fill="#E8291C"/><path d="M18 36C40 14 74 12 94 36" fill="none" stroke="#FFC23D" stroke-width="5"/><circle cx="44" cy="62" r="7" fill="#3a0a08"/><path d="M78 52 112 56M78 64 112 66M78 76 108 76M112 56V78" fill="none" stroke="#dfe3ee" stroke-width="4" stroke-linecap="round"/></g>`}
  else if(k==='welcome'){m=[0,1,2,3,4,5,6,7,8].map(i=>`<circle cx="${10+i*15}" cy="${58+(i%3)*9}" r="1.6" fill="#fff" fill-opacity=".45"/>`).join('')+`<circle cx="70" cy="110" r="44" fill="#fff" fill-opacity=".12"/>`;h=fan(5,108,['#FFF3C4','#C98A12'],34,48,[11])}
  else if(k==='champs'){m=Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2,b=a+.17;return `<path d="M70 104L${70+Math.cos(a)*120} ${104+Math.sin(a)*120}L${70+Math.cos(b)*120} ${104+Math.sin(b)*120}Z" fill="#fff" fill-opacity=".28"/>`}).join('')+[[20,70,'#E8291C'],[118,84,'#2F6BFF'],[28,138,'#3DDC84'],[112,142,'#E8291C'],[48,60,'#fff'],[96,62,'#FF4FE0']].map(a=>`<rect x="${a[0]}" y="${a[1]}" width="5" height="9" rx="1" fill="${a[2]}" transform="rotate(${a[0]*3} ${a[0]} ${a[1]})"/>`).join('');
    h=`<g transform="translate(70 106) scale(.92) translate(-50 -50)"><path d="M26 6h48v34c0 20-11 31-24 31S26 60 26 40z" fill="#FFD84A" stroke="#7a4b00" stroke-width="3"/><path d="M26 14H8c0 22 9 30 22 32M74 14h18c0 22-9 30-22 32" fill="none" stroke="#7a4b00" stroke-width="5"/><path d="M44 70h12v14H44z" fill="#9a6a00"/><rect x="28" y="84" width="44" height="12" rx="3" fill="#7a4b00"/><path d="M50 18l5.5 11 12 1.7-8.8 8.5 2.1 12-10.8-5.7-10.8 5.7 2.1-12-8.8-8.5 12-1.7z" fill="#fff"/></g>`}
  else if(k==='spot'||k==='alls'){m=`<path d="M26 0 4 150 62 150Z" fill="#fff" fill-opacity=".2"/><path d="M114 0 78 150 136 150Z" fill="#fff" fill-opacity=".2"/><ellipse cx="70" cy="152" rx="56" ry="9" fill="#7CF3FF" fill-opacity=".35"/>`+spark(24,84,5)+spark(118,104,6,'#7CF3FF')+spark(106,68,3.5,'#FF6BD6')+spark(32,126,3.5,'#FFF27A');
    h=card(70,106,48,68,0,['#FF6BD6','#7CF3FF','#7DFFB0','#FFF27A','#FF9A6B'],'99')+spark(70,70,8,'#fff')}
  else if(k==='duo'){m=`<path d="M96 0H140V208H46Z" fill="#E7A81E"/><path d="M96 0 46 208" stroke="#fff" stroke-width="2.5"/>`+[0,1,2,3,4,5,6,7,8].map(i=>`<circle cx="${12+i*15}" cy="${60+(i%3)*40}" r="1.5" fill="#fff" fill-opacity=".3"/>`).join('');
    h=card(52,104,40,58,-12,['#B48CFF','#4B1FB8'],'A')+card(88,104,40,58,12,['#FFE08A','#B8650A'],'B')+`<g fill="none" stroke="#fff" stroke-width="3"><circle cx="63" cy="132" r="8"/><circle cx="77" cy="132" r="8"/></g>`}
  else if(k==='god'){m=Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2,b=a+.2;return `<path d="M70 104L${70+Math.cos(a)*120} ${104+Math.sin(a)*120}L${70+Math.cos(b)*120} ${104+Math.sin(b)*120}Z" fill="#fff" fill-opacity=".16"/>`}).join('')+spark(22,76,5)+spark(120,92,4)+spark(26,140,3.5)+spark(116,138,5);
    const lv=[];for(let i=0;i<9;i++){const a=(105+i*17)*Math.PI/180,x=Math.cos(a)*34,y=Math.sin(a)*34;lv.push(`<ellipse cx="${(70+x).toFixed(1)}" cy="${(104+y).toFixed(1)}" rx="9" ry="4.2" fill="#FFE08A" stroke="#8a5a00" stroke-width=".8" transform="rotate(${(105+i*17+90)} ${(70+x).toFixed(1)} ${(104+y).toFixed(1)})"/>`,`<ellipse cx="${(70-x).toFixed(1)}" cy="${(104+y).toFixed(1)}" rx="9" ry="4.2" fill="#FFE08A" stroke="#8a5a00" stroke-width=".8" transform="rotate(${(-(105+i*17)-90)} ${(70-x).toFixed(1)} ${(104+y).toFixed(1)})"/>`)}
    h=lv.join('')+`<circle cx="70" cy="104" r="25" fill="#2B0F55" stroke="#FFE08A" stroke-width="3"/><path d="M70 84l6.3 13 14.2 2-10.3 10 2.4 14-12.6-6.6-12.6 6.6 2.4-14-10.3-10 14.2-2z" fill="#FFE08A"/>`}
  else if(k==='godpick'||k==='pick'){m=Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2,b=a+.14;return `<path d="M70 110L${70+Math.cos(a)*130} ${110+Math.sin(a)*130}L${70+Math.cos(b)*130} ${110+Math.sin(b)*130}Z" fill="#FFC23D" fill-opacity=".18"/>`}).join('')+spark(20,80,4,'#FFE08A')+spark(122,100,3.5,'#FFE08A')+spark(30,140,3,'#FFE08A');
    h=fan(5,122,['#FFF3B0','#B8860B'],32,46,[99])+`<g transform="translate(70 76) scale(.5) translate(-50 -52)"><path d="M10 78 6 28l24 20 20-34 20 34 24-20-4 50z" fill="#FFD84A" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="10" y="80" width="80" height="12" rx="3" fill="#B8860B" stroke="#fff" stroke-width="3"/><circle cx="50" cy="62" r="6" fill="#e0245e"/><circle cx="28" cy="64" r="4" fill="#26F0FF"/><circle cx="72" cy="64" r="4" fill="#3DDC84"/></g>`}
  const dk=(k==='champs'),ink=dk?'#3A2600':'#fff',len=Math.min(112,TT[0].length*10.5);
  return `<svg viewBox="0 0 140 208" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${TT[1]}"/><stop offset="1" stop-color="${TT[2]}"/></linearGradient><linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1">${k==='god'?stops(['#FF4F6D','#FFC23D','#3DDC84','#26F0FF','#7A4DFF','#FF4FE0']):'<stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>'}</linearGradient></defs><rect width="140" height="208" fill="url(#${k==='god'?id+'h':id+'b'})"/>${m}${h}<text x="70" y="30" text-anchor="middle" font-size="6.5" font-weight="800" letter-spacing="2.6" fill="${ink}" fill-opacity=".85" ${F}>VARSITY ★</text><text x="70" y="47" text-anchor="middle" font-size="15" font-weight="900" font-style="italic" fill="${ink}" ${F} textLength="${len}" lengthAdjust="spacingAndGlyphs" stroke="${dk?'#fff':'#000'}" stroke-opacity=".35" stroke-width=".8" paint-order="stroke">${TT[0]}</text><rect x="22" y="164" width="96" height="20" rx="4" fill="${dk?'#3A2600':'rgba(0,0,0,.55)'}" stroke="${dk?'#fff':'#FFE08A'}" stroke-opacity=".85" stroke-width="1.2"/><text x="70" y="178" text-anchor="middle" font-size="11" font-weight="900" letter-spacing="1" fill="${dk?'#FFE08A':'#fff'}" ${F}>${cnt} ${String(lab).toUpperCase()}</text></svg>`}
