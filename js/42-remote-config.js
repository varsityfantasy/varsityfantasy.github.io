
/* ---------- remote config: config.json at the site root (docs/REMOTE_CONFIG.md) ----------
   DATA ONLY. The file is read as JSON, checked key by key against the lists below, and shown with textContent / esc(). Nothing in it is
   ever run, and it cannot add HTML, scripts, styles or links to other sites. Anything unknown or malformed is dropped.
   The last good copy (localStorage 'vs-cfg') is used at launch; a fresh one is fetched in the background. */
const VS_CFG_FLAGS=['wrapped','invite_card','game_fg','game_rc','game_draw','game_sim'];   /* read with cfgOn('name') (js/01) */
const VS_CFG_COPY=['wrapped_line','wrapped_locked_line','invite_line','sponsor_video_label','empty_games','empty_portal','alerts_ask_line'];   /* read with cfgTxt('key','built-in text') */
const VS_CFG_KILL=['ads','push_promo'];
function vsCfgClean(j){
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)?o[k]:undefined,isO=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const out={flags:{},copy:{},kill:{},banner:null,min_native_build:0,store_url:''};if(!isO(j))return out;
  /* plain text only: control and text-direction characters are refused, too long is refused (never cut mid-sentence) */
  const txt=(v,max)=>{if(typeof v!=='string')return '';const s=v.trim();return s&&s.length<=max&&!/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/.test(s)?s:''};
  const url=(v,hosts)=>{if(typeof v!=='string'||v.length>300||!/^https:\/\/[^\s\\<>"'`]+$/.test(v))return '';
    try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.includes(u.hostname)?u.href:''}catch(_){return ''}};
  const STORE=['apps.apple.com'],SITE=['varsityfantasy.com','www.varsityfantasy.com','varsityfantasy.github.io'];
  /* a date alone means that whole day on the phone's clock; a date with a time needs Z or an offset. null = not a real date */
  const when=(v,end)=>{if(typeof v!=='string')return null;const d=/^(\d{4})-(\d\d)-(\d\d)(T\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d))?$/.exec(v);if(!d)return null;
    const c=new Date(Date.UTC(+d[1],d[2]-1,+d[3]));if(c.getUTCMonth()!==d[2]-1||c.getUTCDate()!==+d[3])return null;
    const t=d[4]?Date.parse(v):+(end?new Date(+d[1],d[2]-1,+d[3],23,59,59,999):new Date(+d[1],d[2]-1,+d[3]));return isFinite(t)?t:null};
  const bools=(src,keys,to)=>{if(isO(src))keys.forEach(k=>{const v=own(src,k);if(typeof v==='boolean')to[k]=v})};
  bools(own(j,'flags'),VS_CFG_FLAGS,out.flags);bools(own(j,'kill'),VS_CFG_KILL,out.kill);
  const c=own(j,'copy');if(isO(c))VS_CFG_COPY.forEach(k=>{const s=txt(own(c,k),140);if(s)out.copy[k]=s});
  const n=own(j,'min_native_build');if(Number.isInteger(n)&&n>0&&n<1e6)out.min_native_build=n;
  out.store_url=url(own(j,'store_url'),STORE);
  const b=own(j,'banner');
  if(isO(b)){const id=own(b,'id'),t=txt(own(b,'text'),140),f=own(b,'from'),u=own(b,'until'),has=v=>v!==undefined&&v!==null&&v!=='';
    /* a banner with a bad date is dropped whole: better not shown than shown at the wrong time or forever */
    if(typeof id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(id)&&t&&(!has(f)||when(f)!==null)&&(!has(u)||when(u,true)!==null)){
      const l=txt(own(b,'cta_label'),18),h=url(own(b,'cta_url'),SITE.concat(STORE));
      out.banner={id,text:t,cta_label:l&&h?l:'',cta_url:l&&h?h:'',from:has(f)?f:'',until:has(u)?u:'',t0:has(f)?when(f):0,t1:has(u)?when(u,true):0,dismissible:own(b,'dismissible')!==false}}}
  return out;
}
function vsFlag(n,d){const f=window.VS_CFG&&VS_CFG.flags;return f&&Object.prototype.hasOwnProperty.call(f,n)?f[n]:d}
function vsCopy(k,d){const c=window.VS_CFG&&VS_CFG.copy;return c&&Object.prototype.hasOwnProperty.call(c,k)?c[k]:d}
function vsKill(k){return !!(window.VS_CFG&&VS_CFG.kill[k]===true)}
window.VS_CFG=vsCfgClean((()=>{try{return JSON.parse(localStorage.getItem('vs-cfg')||'null')}catch(_){return null}})());

/* the strip under the header: one at a time, "update available" first, then the banner */
const vsSeen=()=>{try{const a=JSON.parse(localStorage.getItem('vs-cfg-seen')||'[]');return Array.isArray(a)?a:[]}catch(_){return []}};
const vsNative=()=>{const C=window.Capacitor;return !!(C&&C.isNativePlatform&&C.isNativePlatform())};
/* the build bundled in the App Store app (0 on the website, or if the app is showing the live website: APP_BUILD would be the website's) */
const vsNativeBuild=()=>vsNative()&&location.protocol!=='https:'&&typeof APP_BUILD==='string'?+((/^v(\d+)/.exec(APP_BUILD)||[])[1]||0):0;
function vsStripPick(now){
  const c=VS_CFG,seen=vsSeen(),nb=vsNativeBuild();
  if(nb&&c.min_native_build>nb&&c.store_url){const id='update-'+c.min_native_build;if(!seen.includes(id))return {id,text:'A new version of Varsity is in the App Store.',cta_label:'Update',cta_url:c.store_url,dismissible:true}}
  const b=c.banner;return b&&(!b.t0||now>=b.t0)&&(!b.t1||now<=b.t1)&&!(b.dismissible&&seen.includes(b.id))?b:null;
}
function vsStrip(){
  const old=document.getElementById('vsStrip'),b=vsStripPick(Date.now()),key=b?JSON.stringify(b):'';
  if(old){if(old._k===key)return;old.remove()}
  const main=document.querySelector('main.wrap');if(!b||!main)return;
  const el=(t,c,s)=>{const e=document.createElement(t);e.className=c;if(s)e.textContent=s;return e};
  const o=el('aside','vst'),w=el('div','wrap vst-in'),pn=el('span','vst-pn','V');pn.setAttribute('aria-hidden','true');
  o.id='vsStrip';o._k=key;o.setAttribute('aria-label','Announcement');w.append(pn,el('p','vst-t',b.text));
  if(b.cta_url){const a=el('a','vst-go',b.cta_label),u=new URL(b.cta_url),pg=u.pathname.replace(/^\/(index\.html)?$/,'');
    /* our own screens (https://varsityfantasy.com/#shop, /basketball.html#shop) open inside the app; every other link opens in the browser or the App Store */
    if(u.hostname!=='apps.apple.com'&&!u.search&&/^#[a-z]+$/.test(u.hash)&&(!pg||pg==='/basketball.html'))a.href=pg&&FG_SPORT!=='bb'?'basketball.html'+u.hash:u.hash;
    else{a.href=u.href;a.target='_blank';a.rel='noopener'}
    w.append(a)}
  if(b.dismissible){const x=el('button','vst-x','×');x.type='button';x.setAttribute('aria-label','Dismiss');
    x.onclick=()=>{try{localStorage.setItem('vs-cfg-seen',JSON.stringify(vsSeen().filter(i=>i!==b.id).concat(b.id).slice(-30)))}catch(_){}vsStrip()};w.append(x)}
  o.append(w);main.parentNode.insertBefore(o,main);
}
/* Fresh copy: the website reads its own file; the app reads the website's, and its bundled copy only if it has never had one.
   A failed or broken download changes nothing. New flags and texts show the next time a screen is drawn. */
let _cfgAt=0;
async function vsCfgLoad(){
  if(Date.now()-_cfgAt<10*6e4||!/^(https?|capacitor):$/.test(location.protocol))return;_cfgAt=Date.now();
  const get=async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw r.status;const t=await r.text();if(t.length>2e4)throw 'too big';const j=JSON.parse(t);if(!j||typeof j!=='object'||Array.isArray(j))throw 'not a config';return j};
  const local=vsNative()&&location.protocol!=='https:';let j=null;
  try{j=await get(local?'https://varsityfantasy.github.io/config.json':'config.json')}
  catch(_){_cfgAt=0;let had=true;try{had=!!localStorage.getItem('vs-cfg')}catch(_){}if(local&&!had)try{j=await get('config.json')}catch(_){}}
  if(!j)return;
  VS_CFG=vsCfgClean(j);try{localStorage.setItem('vs-cfg',JSON.stringify(VS_CFG))}catch(_){}
  vsStrip();
}
{const st=document.createElement('style');st.textContent=`
.vst{background:var(--surface);border-bottom:1px solid var(--line)}
.vst-in{display:flex;align-items:center;gap:12px;min-height:54px;padding-top:7px;padding-bottom:7px}
.vst-pn{flex:none;width:46px;height:30px;padding-left:11px;box-sizing:border-box;clip-path:polygon(0 0,100% 50%,0 100%);background:linear-gradient(90deg,var(--ink) 0 6px,#2F6BFF 6px);color:#fff;font:900 17px/30px var(--f-display);transform:rotate(-6deg)}
.vst-t{flex:1;min-width:0;margin:0;color:var(--ink);font:500 14px/1.35 var(--f-body);overflow-wrap:anywhere}
.vst-go{flex:none;padding:9px 13px;border-radius:6px;background:#2F6BFF;color:#fff;font:800 15px/1 var(--f-display);letter-spacing:.04em;text-transform:uppercase;text-decoration:none}
.vst-x{flex:none;width:32px;height:36px;margin-right:-8px;padding:0;border:0;background:none;color:var(--muted);font:400 22px/1 var(--f-body);cursor:pointer}
.vst-go:focus-visible,.vst-x:focus-visible{outline:2px solid var(--ink);outline-offset:2px}`;document.head.appendChild(st)}
vsStrip();
/* js/40 may already have drawn the first screen: draw it again only if the saved config changes something on it */
if([VS_CFG.flags,VS_CFG.copy,VS_CFG.kill].some(o=>Object.keys(o).length))try{render(true)}catch(_){}
setTimeout(vsCfgLoad,1500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){vsStrip();vsCfgLoad()}});
