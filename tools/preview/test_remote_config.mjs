// Tests the config.json checker in js/42-remote-config.js with good, bad and hostile configs, and checks the shipped config.json.
//   node tools/preview/test_remote_config.mjs
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url),src=fs.readFileSync(new URL('js/42-remote-config.js',root),'utf8');
const el=()=>({classList:{},style:{},append(){},appendChild(){},setAttribute(){},remove(){}});
function load({saved,native=false,build='v1240 · Dec 21',seen}={}){
  const store={};if(saved!==undefined)store['vs-cfg']=typeof saved==='string'?saved:JSON.stringify(saved);if(seen)store['vs-cfg-seen']=JSON.stringify(seen);
  const w={URL,console,Date,JSON,APP_BUILD:build,FG_SPORT:'fb',location:{protocol:native?'capacitor:':'https:'},setTimeout(){},render(){w.drawn=(w.drawn||0)+1},
    localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}},document:{getElementById:()=>null,querySelector:()=>null,createElement:el,head:el(),addEventListener(){}}};
  if(native)w.Capacitor={isNativePlatform:()=>true};
  w.window=w;w.store=store;vm.createContext(w);vm.runInContext(src,w);return w;
}
const W=load(),clean=j=>JSON.parse(JSON.stringify(W.vsCfgClean(j))),EMPTY=clean({});
let n=0;const t=(name,f)=>{f();n++;console.log('ok  '+name)};
const B=o=>clean({banner:{id:'a',text:'Hi',...o}}).banner;

t('shipped config.json is valid and changes nothing',()=>{const j=JSON.parse(fs.readFileSync(new URL('config.json',root),'utf8'));
  assert.deepEqual(clean(j),{...EMPTY,kill:{ads:false,push_promo:false}});assert.deepEqual(Object.keys(j).sort(),['banner','copy','flags','kill','min_native_build','store_url'])});
t('good config is kept',()=>{const c=clean({flags:{wrapped:false,game_rc:true},kill:{ads:true},copy:{empty_portal:'Nothing listed.'},min_native_build:1250,store_url:'https://apps.apple.com/us/app/varsity/id1',
    banner:{id:'xmas-1',text:'Double tokens today',cta_label:'Play now',cta_url:'https://varsityfantasy.com/#minigames',from:'2026-12-24',until:'2026-12-26T06:00:00Z',dismissible:false}});
  assert.deepEqual(c.flags,{wrapped:false,game_rc:true});assert.equal(c.kill.ads,true);assert.equal(c.copy.empty_portal,'Nothing listed.');assert.equal(c.min_native_build,1250);assert.ok(c.store_url);
  assert.equal(c.banner.cta_url,'https://varsityfantasy.com/#minigames');assert.equal(c.banner.dismissible,false);assert.deepEqual(clean(c),c)});
t('not an object: defaults',()=>{for(const j of [null,undefined,1,'x',true,[],[{flags:{wrapped:false}}]])assert.deepEqual(clean(j),EMPTY)});
t('wrong types and unknown keys are ignored',()=>{assert.deepEqual(clean({flags:{wrapped:'false',game_rc:0,evil:true},kill:{ads:1,all:true},copy:{empty_games:{a:1},invite_line:7,nope:'x'},script:'alert(1)',min_native_build:'9',banner:'hi'}),EMPTY);
  assert.deepEqual(clean({flags:[true],kill:'ads',copy:['x'],banner:[]}),EMPTY);for(const v of [-1,1.5,1e9,NaN,null])assert.equal(clean({min_native_build:v}).min_native_build,0)});
t('__proto__ / constructor cannot get in',()=>{const c=W.vsCfgClean(JSON.parse('{"__proto__":{"flags":{"wrapped":false}},"flags":{"__proto__":{"wrapped":false},"constructor":true}}'));
  assert.equal(JSON.stringify(c.flags),'{}');assert.equal({}.wrapped,undefined);assert.equal(W.vsFlag('constructor','d'),'d');assert.equal(W.vsCopy('toString','d'),'d')});
t('script text stays plain text, too long or control characters are refused',()=>{const x='<img src=x onerror=alert(1)><script>alert(1)</script>';
  assert.equal(B({text:x}).text,x);assert.equal(clean({copy:{empty_games:x}}).copy.empty_games,x);   // shown literally: textContent / esc()
  assert.equal(B({text:'a'.repeat(141)}),null);assert.equal(B({text:'  '}),null);assert.equal(B({text:'a\u202Eb'}),null);assert.equal(clean({copy:{empty_games:'a\nb'}}).copy.empty_games,undefined)});
t('the code never uses innerHTML, eval, Function or script elements',()=>assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|new Function|createElement\('script'\)|\bimport\(/.test(src)));
t('bad links lose their button, the banner stays',()=>{for(const u of ['javascript:alert(1)','JavaScript:alert(1)','data:text/html,x','http://varsityfantasy.com/','//varsityfantasy.com/','https://evil.com/','https://varsityfantasy.com.evil.com/',
    'https://varsityfantasy.com@evil.com/','https://u:p@varsityfantasy.com/','https://varsityfantasy.com:8443/','https://evil.com\\@varsityfantasy.com/','https://apps.apple.com.evil.com/x',' https://varsityfantasy.com/','https://varsityfantasy.com/"onclick=x','itms-services://x','#shop',5,null]){
  const b=B({cta_label:'Go',cta_url:u});assert.ok(b,u);assert.equal(b.cta_url,'',String(u));assert.equal(b.cta_label,'')}
  assert.equal(B({cta_label:'x'.repeat(19),cta_url:'https://varsityfantasy.com/'}).cta_url,'')});
t('store_url only takes the App Store',()=>{for(const u of ['https://varsityfantasy.com/','https://evil.com/','javascript:1'])assert.equal(clean({store_url:u}).store_url,'')});
t('bad ids and dates drop the banner',()=>{for(const id of ['','a b','<x>','x'.repeat(41),5])assert.equal(clean({banner:{id,text:'Hi'}}).banner,null);
  for(const u of ['soon','2026-02-31','2026-13-01','12/24/2026',5,'2026-12-24T10:00'])assert.equal(B({until:u}),null,String(u));assert.ok(B({until:'2026-12-24'})&&B({until:''}))});
t('banner dates: whole days on the phone clock',()=>{const w=load({saved:{banner:{id:'d',text:'Hi',from:'2026-12-24',until:'2026-12-25'}}}),at=(...a)=>!!w.vsStripPick(+new Date(...a));
  assert.deepEqual([at(2026,11,23,23,59),at(2026,11,24,0,0),at(2026,11,25,23,59),at(2026,11,26,0,0)],[false,true,true,false])});
t('dismissed banner stays away, a permanent one does not',()=>{const s=d=>({banner:{id:'d',text:'Hi',dismissible:d}});
  assert.equal(load({saved:s(true),seen:['d']}).vsStripPick(1),null);assert.ok(load({saved:s(false),seen:['d']}).vsStripPick(1))});
t('update strip: old app build only, needs store_url, beats the banner',()=>{const saved={min_native_build:1250,store_url:'https://apps.apple.com/app/id1',banner:{id:'d',text:'Hi'}},id=o=>load({saved,...o}).vsStripPick(1).id;
  assert.equal(id({native:true}),'update-1250');assert.equal(id({native:true,build:'v1250 · Jan 2'}),'d');assert.equal(id({native:false}),'d');assert.equal(id({native:true,seen:['update-1250']}),'d');
  assert.equal(load({native:true,saved:{min_native_build:1250}}).vsStripPick(1),null)});
t('broken saved copy falls back to defaults; saved flags apply at launch',()=>{assert.equal(load({saved:'{oops'}).vsFlag('wrapped',true),true);const w=load({saved:{flags:{wrapped:false},kill:{ads:true}}});assert.equal(w.vsFlag('wrapped',true),false);assert.equal(w.vsKill('ads'),true);assert.equal(w.drawn,1)});
console.log(n+' tests passed');
