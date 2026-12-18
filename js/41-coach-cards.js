/* Head coach cards (owner Dec 18). One card per football head coach MaxPreps lists; schools with no coach listed have none.
   Data: data/coaches/<section>.json from tools/ovr/coach_cards.py = {school id: [coach, school, specialty, rarity]}, loaded for your section when needed.
   Card id 'hc:<section>|<school id>'. Rarity is fixed by team strength (like a player card's rarity is fixed by his overall).
   Specialty = what the team is best at; it gives a small Varsity Bowl boost, bigger on better teams (HC_BOOST). Coach pack: Shop, football only. */
const HC_SPEC={
  ground:{n:'Ground & Pound',d:'Runs gain a little extra yardage',w:'His team ran the ball best'},
  air:{n:'Air Raid',d:'Receivers get open a step sooner',w:'His team threw for the most yards'},
  iron:{n:'Iron Curtain',d:'Defenders react a little faster',w:'His team allowed the fewest points'},
  blitz:{n:'Blitz Happy',d:'The pass rush gets home a little sooner',w:'His team had the most sacks'},
  hawk:{n:'Ballhawk',d:'More interceptions on contested throws',w:'His team picked off the most passes'},
  wall:{n:'The Wall',d:'The offensive line holds a little longer',w:'His team gave up the fewest sacks'},
  st:{n:'Special Teams Guru',d:'Longer returns and steadier kicks',w:'His team was best on special teams'},
  twomin:{n:'Two-Minute Drill',d:'The offense is sharper in the last two minutes',w:'His team scored the most points'},
  sling:{n:'Gunslinger',d:'Deep throws are a little more accurate',w:'His team threw the most touchdowns'},
  turn:{n:'Turnover Machine',d:'Defenders force more fumbles',w:'His team won the turnover battle most'},
  old:{n:'Old School',d:'Runners break a few more tackles',w:'His team won by running the ball'}};
const HC_BOOST={c:1,u:1.5,r:2,e:3,l:4,m:5};   /* % size of the Bowl boost by rarity (owner: minimal, better teams a bit more) */
const HC={};
function hcData(sec){const d=HC[sec];if(d===undefined){HC[sec]='wait';
    fetch('data/coaches/'+sec+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{HC[sec]=j||{}}).catch(()=>{HC[sec]={}}).finally(()=>{try{render()}catch(_){}})}
  return d&&d!=='wait'?d:null}
const hcSplit=id=>{const s=id.slice(3),i=s.indexOf('|');return [s.slice(0,i),s.slice(i+1)]};
function hcInfo(id){const [sec,sid]=hcSplit(id),d=hcData(sec),v=d&&d[sid];
  return v?{team:0,coach:1,name:v[0],school:v[1],sp:v[2],r:v[3],sub:'Head coach · '+v[1]}:{team:0,coach:1,name:'Head coach',school:'',sp:'',r:'',sub:'Head coach'}}
const hcSec=()=>cardPools().sec;
/* the coaches a Coach pack can pull (your section); null while the file loads */
function hcPool(){const sec=hcSec(),d=hcData(sec);return d?Object.keys(d).map(k=>'hc:'+sec+'|'+k):null}
function rollCoach(r){const ids=hcPool();return ids&&ids.length?bandPick(ids,r):''}
const hcPct=id=>HC_BOOST[hcInfo(id).r]||1;
function hcArt(id,r,s){const c=hcInfo(id);r=c.r||r||'c';const sc=c.school,{p1}=edCols(c),R=RAR[r]||RAR.c,S=HC_SPEC[c.sp]||{n:'Head coach',d:''},sub='rgba(255,255,255,.62)';
  const src=sc?(sdHi(sc)||cutLogo(sc)):'',NM=String(c.name||'').toUpperCase(),ln=String(c.name||'').replace(/[\s,]+(jr|sr|ii|iii|iv)\.?$/i,'').trim().split(/\s+/).pop().toUpperCase();
  const inner=`<span style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,${edMix(p1,'#fff',.16)},${p1} 48%,${edMix(p1,'#000',.5)} 100%)"></span>`
   +`<span style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 ${eu(1)},transparent ${eu(1)} ${eu(28)})"></span>`
   +edBand(r,'Coach')
   +`<span style="position:absolute;left:${eu(14)};right:${eu(14)};top:${eu(30)};display:flex;justify-content:space-between"><span style="font:700 ${eu(7.5)}/1 ${ED_SANS};letter-spacing:.26em;color:${sub}">26/27 SEASON</span><span style="font:700 ${eu(7.5)}/1 ${ED_SANS};letter-spacing:.2em;color:${sub}">HEAD COACH</span></span>`
   +(src?`<img data-cut="${esc(sc)}" src="${src}" alt="" style="position:absolute;left:50%;top:${eu(44)};width:${eu(150)};height:${eu(150)};transform:translateX(-50%);object-fit:contain;filter:drop-shadow(0 ${eu(10)} ${eu(16)} rgba(0,0,0,.55))">`:'')
   +`<span style="position:absolute;left:${eu(10)};right:${eu(10)};top:${eu(200)};text-align:center"><span style="display:block;font:400 ${eu(Math.min(34,Math.floor(380/Math.max(1,ln.length))))}/1 ${ED_DISP};letter-spacing:.03em;color:#fff;white-space:nowrap">${esc(ln||NM)}</span>`
   +`<span style="display:block;font:600 ${eu(8)}/1.2 ${ED_SANS};letter-spacing:.16em;color:${sub};margin-top:${eu(5)};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(NM)} · ${esc(String(sc).toUpperCase())}</span></span>`
   +`<span style="position:absolute;left:${eu(14)};right:${eu(14)};top:${eu(252)};padding:${eu(7)} ${eu(8)};border-radius:${eu(8)};background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.18);text-align:center"><span style="display:block;font:400 ${eu(15)}/1 ${ED_DISP};letter-spacing:.05em;color:${R.c}">${esc(S.n.toUpperCase())}</span><span style="display:block;font:600 ${eu(7.5)}/1.25 ${ED_SANS};color:rgba(255,255,255,.75);margin-top:${eu(4)}">${esc(S.d)}</span></span>`
   +`<span style="position:absolute;left:${eu(14)};right:${eu(14)};bottom:${eu(10)};height:${eu(20)};box-sizing:border-box;border-radius:${eu(10)};background:rgba(0,0,0,.35);border:1px solid ${R.c};display:flex;align-items:center;justify-content:center;gap:${eu(6)}"><span style="font:400 ${eu(13)}/1 ${ED_DISP};color:${R.c}">+${HC_BOOST[r]||1}%</span><span style="font:800 ${eu(7)}/1 ${ED_SANS};letter-spacing:.2em;color:#fff">IN THE VARSITY BOWL</span></span>`;
  return edShell(r,s,'ped-t ped-hc',inner)}
