const metric=a=>a.v;
/* "Previous" ranks everyone by their most recent game instead of their running total (it ignores the scoring period) */
/* v708 (owner): football 'Last week' is the real last completed week (`potwLim()`, a player with no game that week shows no game), not his most recent game from earlier weeks. Basketball keeps 'Last game'. */
function lastAgg(p){let i=p.games.length-1;if(GAME_L!=='Game'){i=Math.min(i,potwLim()-1)}while(i>=0&&!p.games[i]){if(GAME_L!=='Game')break;i--}
  if(i<0||!p.games[i])return{n:0,s:sum([]),v:0,unv:false,ver:false,w:0};
  const x=p.games[i],y=x.gl&&x.gl.length?x.gl[x.gl.length-1]:x;return{n:1,s:sum([y.stat]),v:Math.round(pts(y.stat)*10)/10,unv:x.ver==='self',ver:x.ver==='verified',w:i+1}}
/* best single game (a week's line when no per-game lines exist) and games played */
const bestG=p=>p.games.reduce((m,x)=>x?Math.max(m,...(x.gl&&x.gl.length?x.gl:[x]).map(y=>pts(y.stat))):m,0);
const gamesP=p=>p.games.reduce((a,x)=>a+(x?(x.n||1):0),0);
/* v567 (owner): basketball ranks by Total, Per game (average over the games he played), Last game (his most recent game) or Overall */
const pgAgg=p=>{const a=agg(p,UI.scope);return a.n?Object.assign({},a,{v:Math.round(a.v/a.n*10)/10,pg:1}):a};
const aggR=p=>UI.rank==='prev'?lastAgg(p):UI.rank==='pg'&&GAME_L==='Game'?pgAgg(p):agg(p,UI.scope);
function trend(p){
  const g=p.games.map((x,i)=>x?{w:i+1,v:pts(x.stat)}:null).filter(Boolean);
  if(g.length<3)return null;
  const last=g[g.length-1],prev=g.slice(0,-1),avg=prev.reduce((a,x)=>a+x.v,0)/prev.length;
  return{d:last.v-avg,last:last.v,w:last.w};
}

/* Budget leagues keep seven spots. Snake draft leagues get two running backs and a spot for each part of the defense. */
const SLOTS_DRAFT=[
  {k:'QB',label:'QB',elig:['QB']},{k:'RB',label:'RB',elig:['RB']},{k:'RB2',label:'RB',elig:['RB']},{k:'WR',label:'WR',elig:['WR']},
  {k:'TE',label:'TE',elig:['TE']},{k:'FLEX',label:'FLEX',elig:['RB','WR','TE']},
  {k:'DL',label:'DL',elig:['DEF'],sub:['DL','DEF']},{k:'LB',label:'LB',elig:['DEF'],sub:['LB','DEF']},{k:'DB',label:'DB',elig:['DEF'],sub:['DB','CB','S','DEF']},
  {k:'K',label:'K',elig:['K']}];
const slotOk=(s,p)=>!!p&&s.elig.includes(p.pos)&&(!s.sub||s.sub.includes(p.sub||p.pos));
/* Snake draft rosters are customizable. Default: one of each position, with two receivers. Leagues already drafting before this existed keep the old ten spots. */
/* New snake drafts: 1 QB, 2 RB, 2 WR, 1 TE, 1 FLEX, 1 DL, 1 LB, 1 DB, 1 K plus 5 bench spots (v973, was 3). Bench players are drafted and can be swapped into a starting spot, but never count toward the lineup total.
   v973 roster standard (owner): a roster saved from v973 on carries v:ROSTER_V. One saved before (no v) is read as the new standard by rosterUp
   (football: 5 bench; basketball: FLEX becomes G + F + a second C, 5 bench). Nothing is written back: drafts that started before keep their
   round count (draftRounds), and players in a spot that no longer exists move to an open spot when the lineup is read (luMig). */
const ROSTER_V=2,ROSTER_GONE=[];
const ROSTER_DEFAULT={QB:1,RB:2,WR:2,TE:1,FLEX:1,DL:1,LB:1,DB:1,K:1,BN:5,v:ROSTER_V};
/* the default before v973 (old mock drafts keep its round count) and the fixed ten spots of drafts started before rosters were saved */
const ROSTER_OLD={QB:1,RB:2,WR:2,TE:1,FLEX:1,DL:1,LB:1,DB:1,K:1,BN:3};
const ROSTER_SLOTS_DRAFT={QB:1,RB:2,WR:1,TE:1,FLEX:1,DL:1,LB:1,DB:1,K:1,BN:0};
/* a league that saved a roster before bench spots existed keeps exactly what it had: missing counts fall back to these, not to the new default */
const ROSTER_LEGACY={QB:1,RB:1,WR:2,TE:1,DL:1,LB:1,DB:1,K:1,FLEX:0,BN:0};
const ROSTER_ORDER=['QB','RB','WR','TE','FLEX','DL','LB','DB','K','BN'];
const ROSTER_DEF={QB:{elig:['QB']},RB:{elig:['RB']},WR:{elig:['WR']},TE:{elig:['TE']},FLEX:{elig:['RB','WR','TE']},
  DL:{elig:['DEF'],sub:['DL','DEF']},LB:{elig:['DEF'],sub:['LB','DEF']},DB:{elig:['DEF'],sub:['DB','CB','S','DEF']},K:{elig:['K']},
  BN:{elig:['QB','RB','WR','TE','DEF','K'],bench:true}};
const ROSTER_MAX=3,ROSTER_TOTAL_MAX=14,ROSTER_BENCH_MAX=5;   /* TOTAL_MAX counts starting spots only */
const rosterUp=o=>{o.BN=ROSTER_BENCH_MAX;return o};
/* spots a roster saved before v973 had, counted the old way: the round count of a draft that started before v973 */
function rosterSize0(r){const o=Object.assign({},ROSTER_LEGACY,r);let t=0,b=0;
  for(const k of Object.keys(o)){if(k==='v')continue;let n=Math.floor(+o[k]);if(!(n>=0))n=0;n=Math.min(n,k==='FLEX'?2:k==='BN'?ROSTER_BENCH_MAX:ROSTER_MAX);if(k==='BN')b+=n;else t+=n}
  return t<1||t>ROSTER_TOTAL_MAX?rosterSize0(ROSTER_OLD):t+b}
function cleanRoster(r){if(r&&r.v!==ROSTER_V)r=rosterUp(Object.assign({},ROSTER_LEGACY,r));
  const base=r?ROSTER_LEGACY:ROSTER_DEFAULT,o={v:ROSTER_V};let t=0;for(const k of ROSTER_ORDER){let n=r&&r[k]!=null?Math.floor(+r[k]):base[k];if(!(n>=0))n=0;n=Math.min(n,k==='FLEX'?2:k==='BN'?ROSTER_BENCH_MAX:ROSTER_MAX);o[k]=n;if(k!=='BN')t+=n}
  if(t<1||t>ROSTER_TOTAL_MAX)return Object.assign({},ROSTER_DEFAULT);return o}
const _rosterCache={};
function slotsFromRoster(r){r=cleanRoster(r);const key=JSON.stringify(r);if(_rosterCache[key])return _rosterCache[key];
  const out=[];for(const k of ROSTER_ORDER)for(let i=1;i<=r[k];i++)out.push(Object.assign({k:i===1?k:k+i,label:k},ROSTER_DEF[k]));
  return _rosterCache[key]=out}
const rosterText=r=>{r=cleanRoster(r);return ROSTER_ORDER.filter(k=>r[k]).map(k=>k==='BN'?r[k]+' bench':(r[k]>1?r[k]+' ':'')+k).join(', ')};
/* starting spots only: the bench does not count toward the lineup */
const rosterCount=r=>{r=cleanRoster(r);return ROSTER_ORDER.reduce((a,k)=>k==='BN'?a:a+r[k],0)};
function rosterPickerHTML(pre,r){r=cleanRoster(r);
  return `<div class="ro-grid" data-ro="${pre}">${ROSTER_ORDER.map(k=>`<label class="ro-cell"><span>${k==='BN'?'Bench':k}</span><select id="${pre}-${k}" aria-label="${k==='BN'?'Bench':k} spots">${Array.from({length:(k==='FLEX'?2:k==='BN'?ROSTER_BENCH_MAX:ROSTER_MAX)+1},(_,i)=>`<option value="${i}" ${i===r[k]?'selected':''}>${i}</option>`).join('')}</select></label>`).join('')}</div>`}
function readRoster(pre){const r={v:ROSTER_V};for(const k of ROSTER_ORDER){const e=document.getElementById(pre+'-'+k);r[k]=e?+e.value:ROSTER_DEFAULT[k]}return r}
const slotsOf=g=>{
  if(!g||!g.mode||(g.mode==='budget'&&!g.roster))return SLOTS; /* budget leagues made before they shared the snake roster keep their seven spots */
  if(g.roster)return slotsFromRoster(g.roster);
  const d=g.draft;return slotsFromRoster(d&&(d.order||d.picks)?ROSTER_SLOTS_DRAFT:ROSTER_DEFAULT);
};
/* draft rounds: a draft that started before v973 (its saved roster has no v) keeps the round count it started with, so a finished draft never reopens */
const draftRounds=g=>{const d=(g&&g.draft)||{};return d.order&&!(g.roster&&g.roster.v===ROSTER_V)?rosterSize0(g.roster||ROSTER_SLOTS_DRAFT):slotsOf(g).length};
/* v973: a player saved in a spot the league no longer has (basketball FLEX) moves to the first open spot he fits, a starting spot first,
   so past weeks score the same. Read-time only; the next lineup save writes the moved lineup (saveLineup). */
function luMig(g,o){
  if(!ROSTER_GONE.length||!o||!ROSTER_GONE.some(k=>o[k]!=null))return o;
  const SL=slotsOf(g);if(SL.some(s=>ROSTER_GONE.includes(s.k)))return o;   /* old budget leagues without a saved roster keep their FLEX */
  const r=Object.assign({},o);
  for(const k of ROSTER_GONE){const key=r[k];delete r[k];if(!key||Object.values(r).includes(key))continue;
    const p=pByKey(key),open=SL.filter(s=>!r[s.k]);
    const s=(p&&(open.find(s=>!s.bench&&slotOk(s,p))||open.find(s=>s.bench&&slotOk(s,p))))||open.find(s=>s.bench)||open[0];
    r[s?s.k:k]=key}   /* no open spot at all: keep the old key so the player is never lost */
  return r;
}
/* v981 (owner): in a league that drafted before v973, an empty starting spot fills itself from the team's own bench: the best player who
   fits by the autopick ranking (autoVal) with the projection as it stood at the start of that week (proj(p,w)), so a week never changes
   once it has started; the bench spot he leaves stays open (nothing is added from free agency). Read-time only and the same for every
   viewer; the team's next lineup save writes it (saveLineup). Never touched: weeks before the week of AF_DAY, a bench player whose school
   already played that week before AF_DAY, a team that has saved its lineup since v973 (a weekly snapshot holding a spot that is new in
   v973), drafts still going, leagues made from v973 on, and old budget leagues without a saved roster. Trades are planned and applied on
   the lineup before the fill (lineupOf0, planSide), then the fill runs on top. */
/* the autopick ranking (autoChoice): projection plus a little of the season total */
const autoVal=(pj,season)=>pj+season/40;
let AF_DAY='2026-12-07';
let _afS=null;
function afSched(){   /* school -> fantasy week -> first game date, and w0 = the first week with a game on or after AF_DAY */
  if(_afS&&_afS.day===AF_DAY)return _afS;
  const m={};let w0=Infinity;
  for(const x of (GAMES&&GAMES.games)||[]){if(!x.w||!x.d||x.w>WEEKS)continue;
    for(const t of [x.h,x.a]){if(!t)continue;const o=m[t]||(m[t]={});if(!o[x.w]||x.d<o[x.w])o[x.w]=x.d}
    if(x.d>=AF_DAY&&x.w<w0)w0=x.w}
  return _afS={day:AF_DAY,m,w0};
}
/* the spot keys a league had before v973 (the old reading of its saved roster, or the fixed spots of old drafts) */
function afOldKeys(r){const o=Object.assign({},ROSTER_LEGACY,r),ks=[];let t=0;
  for(const k of Object.keys(o)){if(k==='v')continue;let n=Math.floor(+o[k]);if(!(n>=0))n=0;n=Math.min(n,k==='FLEX'?2:k==='BN'?ROSTER_BENCH_MAX:ROSTER_MAX);
    if(k!=='BN')t+=n;for(let i=1;i<=n;i++)ks.push(i===1?k:k+i)}
  return t<1||t>ROSTER_TOTAL_MAX?afOldKeys(ROSTER_OLD):ks}
const _afK=new WeakMap();
function afLeague(g){   /* the spots v973 added to this league, or null when the fill does not apply to it */
  if(!g||!g.mode||(g.roster?g.roster.v===ROSTER_V:!(g.draft&&(g.draft.order||g.draft.picks))))return null;
  if(g.mode!=='budget'){const st=draftInfo(g).status;if(st!=='done'&&st!=='off')return null}
  let v=_afK.get(g);if(v&&v.r===g.roster)return v.k;
  const SL=slotsOf(g);let k=null;
  if(SL!==SLOTS){const old=new Set(afOldKeys(g.roster||ROSTER_SLOTS_DRAFT));k=SL.map(s=>s.k).filter(x=>!old.has(x));if(!k.length)k=null}
  _afK.set(g,{r:g.roster,k});return k;
}
/* saved a lineup since v973 in a week up to lim (the baseline snapshot '0' is the lineup before any save, so it does not count) */
function afSaved(g,uid,lim,nk){const h=lineupHist(g.id,uid);if(!h)return false;
  return Object.keys(h).some(n=>+n>=1&&+n<=lim&&h[n]&&nk.some(k=>k_in(h[n],k)))}
function afFill(g,uid,o,w,lim){
  const nk=afLeague(g);if(!nk)return o;
  const sc=afSched();if(!(w>=sc.w0)||afSaved(g,uid,lim,nk))return o;
  const SL=slotsOf(g);let r=null;
  for(const s of SL){const cur=r||o;if(s.bench||cur[s.k])continue;
    let best=null;
    for(const b of SL){if(!b.bench)continue;const p=pByKey(cur[b.k]);if(!p||!slotOk(s,p))continue;
      const d=sc.m[p.school];if(d?d[w]&&d[w]<AF_DAY:w===sc.w0)continue;   /* already played this week before the fill existed (unknown schedule: not in its first week) */
      const v=autoVal(d&&!d[w]?0:proj(p,w).pts||0,p.games.reduce((a,x,i)=>a+(x&&i+1<w?pts(x.stat):0),0));
      if(!best||v>best.v||(v===best.v&&p.key<best.p.key))best={p,b,v}}
    if(best){r=r||Object.assign({},o);r[s.k]=best.p.key;r[best.b.k]=null}
  }
  return r||o;
}
/* slots that score: the bench is left out */
const slotsFor=gid=>slotsOf(S.groups[gid]).filter(s=>!s.bench);
const SLOTS=[
  {k:'QB',label:'QB',elig:['QB']},{k:'RB',label:'RB',elig:['RB']},{k:'WR',label:'WR',elig:['WR']},
  {k:'TE',label:'TE',elig:['TE']},{k:'FLEX',label:'FLEX',elig:['RB','WR','TE']},{k:'DEF',label:'DL/LB/DB',elig:['DEF']},{k:'K',label:'K',elig:['K']}
];
/* Accepted trades (groups/<id>.trades) are laid over each team's saved lineup, so both sides change at once and nobody has to be online.
   An accepted trade stores, for each team, the spots it changes: spot, who was there (o), who is there after (n, empty = open spot).
   A change only applies if that spot still holds who it held at the time, so any later edit to a lineup always wins.
   It counts from the week it was accepted.
   v984: a trade is laid on a lineup only once. A weekly snapshot (lh) is the whole lineup right after a save, so a trade that was
   already in it is skipped (trIn); a team with an accepted trade reads its live lineup from its newest snapshot (lineupOf0), and
   saveLineup writes the whole lineup plus the trades it already holds (lx). Before this, a player traded into an empty spot and later
   dropped came back on the next read, because the empty spot matched the trade again. */
const trTeam=(g,uid)=>!!(g&&g.trades&&Object.values(g.trades).some(t=>t&&t.status==='accepted'&&(t.from===uid||t.to===uid)));
const lhTop=h=>{let m=-1;for(const k of Object.keys(h)){const n=+k;if(n>=0&&n>m&&h[k])m=n}return m<0?null:String(m)};
/* is accepted trade t (id) already part of snapshot sn (week key n) of team uid? Saves from v984 on record it (lx); older snapshots:
   saved in a later week than the trade, or in its week and already showing it (holds a player the team got in it, or none it gave up) */
/* older snapshots are only judged from the week of TR_DAY on (the first week with a game on or after it), so finished weeks score as before */
let TR_DAY='2026-12-07',_trW=null;
function trW0(){const gs=(GAMES&&GAMES.games)||[];
  if(!_trW||_trW.d!==TR_DAY||_trW.n!==gs.length){let w0=Infinity;for(const x of gs)if(x.w&&x.d&&x.w<=WEEKS&&x.d>=TR_DAY&&x.w<w0)w0=x.w;_trW={d:TR_DAY,n:gs.length,w:w0}}
  return _trW.w<Infinity?_trW.w:CURW()}   /* no game left this season: the current week (the season is over, so it no longer moves) */
function trIn(g,uid,t,id,sn,n,w){
  if(n==null||!sn||n==='0'||(w==null?CURW():w)<trW0())return false;
  const nw=+n,tw=t.w||0;if(nw!==tw)return nw>tw;
  let inc=[],out=[];
  if(!t.fc&&t.fs){inc=[t.from===uid?t.want:t.give];out=[t.from===uid?t.give:t.want]}
  else{const ch=(t.from===uid?t.fc:t.to===uid?t.tc:null)||[],os=new Set(ch.map(c=>c.o).filter(Boolean)),ns=new Set(ch.map(c=>c.n).filter(Boolean));
    inc=[...ns].filter(k=>!os.has(k));out=[...os].filter(k=>!ns.has(k))}
  const v=new Set(Object.values(sn).filter(Boolean));
  return inc.some(k=>k&&v.has(k))||(out.length>0&&!out.some(k=>v.has(k)));
}
function applyTrades(g,uid,r,w,n){
  const T=g&&g.trades;if(!T)return luMig(g,r);
  const all=Object.entries(T).filter(([id,t])=>t&&t.status==='accepted'&&(w==null||(t.w||0)<=w)&&(t.from===uid||t.to===uid)).sort((a,b)=>(a[1].at||0)-(b[1].at||0));
  /* a snapshot that holds a trade holds every trade accepted before it too */
  const rec=n!=null&&((((S.lineups[uid]||{}).lx||{})[g.id])||{})[n];
  let cut=-1;if(!rec)all.forEach(([id,t],i)=>{if(trIn(g,uid,t,id,r,n,w))cut=i});
  const list=all.slice(cut+1).filter(([id])=>!(rec&&rec[id])).map(e=>e[1]);
  if(!list.length)return luMig(g,r);
  const o=luMig(g,Object.assign({},r));
  /* v973: a trade saved with a spot that no longer exists (basketball FLEX) applies to wherever that player sits now */
  const sk=(s,v)=>{if(!ROSTER_GONE.includes(s)||k_in(o,s)||!v)return s;const f=Object.keys(o).find(k=>o[k]===v);return f||s};
  for(const t of list){
    if(!t.fc&&t.fs){   /* trades made when they were one for one */
      const fs=sk(t.fs,t.give),ts=sk(t.ts,t.want);
      if(t.from===uid&&o[fs]===t.give)o[fs]=t.want;else if(t.to===uid&&o[ts]===t.want)o[ts]=t.give;continue}
    const ch=t.from===uid?t.fc:t.to===uid?t.tc:null;
    if(ch)for(const c of ch){const s=sk(c.s,c.o);if((o[s]||'')===(c.o||'')&&!(c.n&&!c.o&&Object.values(o).includes(c.n)))o[s]=c.n||null}   /* v981: never a second copy of a player the team already has (a later move or the bench fill) */
  }
  return luMig(g,o);
}
/* the saved lineup before trades and the v973 spot move: draft picks with the team's own changes on top */
const lineupRaw=(gid,uid)=>{
  const own=((S.lineups[uid]||{}).g||{})[gid]||{},g=S.groups[gid],pk=g&&g.draft&&g.draft.picks;
  if(!pk)return own;
  const base={};for(const x of Object.values(pk))if(x&&x.uid===uid&&x.slot)base[x.slot]=x.key;
  return Object.assign(base,own);
};
/* lineupOf0: before the v981 bench fill (trades are planned on it); lineupOf: what everyone sees and what scores */
const lineupOf0=(gid,uid,w)=>{const g=S.groups[gid];
  const wk=w==null?CURW():w;   /* v1000: won waiver claims on top (wvApply) */
  if((w==null||w>=CURW())&&CURW()>=trW0()&&trTeam(g,uid)){const h=lineupHist(gid,uid),m=h&&lhTop(h);if(m!=null)return wvApply(g,uid,applyTrades(g,uid,h[m],w,m),wk,null)}   /* v984 */
  return wvApply(g,uid,applyTrades(g,uid,lineupRaw(gid,uid),w),wk,null)};
const lineupOf=(gid,uid,w)=>{const cw=CURW(),live=w==null||w>=cw;return afFill(S.groups[gid],uid,lineupOf0(gid,uid,w),live?cw:w,live?Infinity:w)};
/* ---- weekly lineups ----
   Each week is its own matchup: only that week's game for whoever was starting counts, and it starts at 0 until stats come in.
   Weeks that are over are frozen from history (lineups/<uid>.lh[<league>][<week>] = the lineup after a change made that week,
   key 0 = what it was before the first change). The current and later weeks use the live lineup. */
const lineupHist=(gid,uid)=>((S.lineups[uid]||{}).lh||{})[gid]||null;
function lineupAt(gid,uid,w){
  const cur=lineupOf(gid,uid);if(w>=CURW())return cur;
  const h=lineupHist(gid,uid);if(!h)return lineupOf(gid,uid,w);
  let best=-1;for(const k of Object.keys(h)){const n=+k;if(n<=w&&n>best)best=n}
  return best<0?lineupOf(gid,uid,w):afFill(S.groups[gid],uid,wvApply(S.groups[gid],uid,applyTrades(S.groups[gid],uid,h[best],w,String(best)),w,best),w,w);
}
/* ---- kickoff times (Pacific) ----
   Every game's kickoff from games.js: its time (basketball 't' "HH:MM", or 'time' "7:00 PM") on its date, else 7pm football / 6pm basketball. */
let _ptF=null;
function ptWall(ms){if(!_ptF)_ptF=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const o={};_ptF.formatToParts(ms).forEach(x=>o[x.type]=x.value);return{d:o.year+'-'+o.month+'-'+o.day,ms:Date.UTC(+o.year,+o.month-1,+o.day,+o.hour%24,+o.minute)}}
function ptMs(d,hm){const [y,m,dd]=d.split('-').map(Number),[h,mi]=hm.split(':').map(Number),want=Date.UTC(y,m-1,dd,h,mi);let t=want;
  for(let i=0;i<2;i++)t+=want-ptWall(t).ms;return t}   /* Pacific wall time -> epoch ms (DST safe) */
const ptDay=(d,n)=>{const [y,m,dd]=d.split('-').map(Number);return new Date(Date.UTC(y,m-1,dd+n)).toISOString().slice(0,10)};
function koHM(x){const t=String(x.t||x.time||'').trim().toLowerCase(),m=t.match(/^(\d{1,2}):(\d{2})\s*(am|pm|a|p)?/);
  if(!m)return FG_SPORT==='bb'?'18:00':'19:00';let h=+m[1];if(m[3]){if(m[3][0]==='p'&&h<12)h+=12;if(m[3][0]==='a'&&h===12)h=0}
  return String(h).padStart(2,'0')+':'+m[2]}
let _ko=null;
function koIdx(){const gs=(GAMES&&GAMES.games)||[];if(_ko&&_ko.n===gs.length)return _ko.m;
  const m={};for(const x of gs){if(!x.d)continue;const ms=ptMs(x.d,koHM(x));for(const t of [x.h,x.a])if(t)(m[t]=m[t]||[]).push({w:x.w,ms})}
  Object.values(m).forEach(a=>a.sort((a,b)=>a.ms-b.ms));_ko={n:gs.length,m};return m}
/* a school's first kickoff in week w (null: no game listed) */
const koWeek=(sc,w)=>{const a=koIdx()[sc];if(!a)return null;const x=a.find(x=>x.w===w);return x?x.ms:null};
/* has the player's first game of week w (default this week) kicked off by time t (default now)? */
const koPast=(p,w,t)=>{if(!p)return false;const k=koWeek(p.school,w==null?CURW():w);return k!=null&&k<=(t==null?NOW():t)};
/* v1000 (owner): a player locks at his game's scheduled kickoff (or once his stats are in, if that comes first) and stays locked until
   next week: he cannot move in or out of a starting spot. The name is kept because every lock check in the app calls statsIn. */
const statsIn=p=>!!(p&&p.games&&(p.games[CURW()-1]||koPast(p)));
const LOCK_MSG=p=>p.name+(p.games&&p.games[CURW()-1]?' already has stats':'’s game has started')+' this week, so they are locked until next week';
const LOCK_IC='<svg class="lk-ic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';

/* ---- waivers (v1000, owner) ----
   Snake leagues after the draft. A player a team drops, and every player once his game kicks off, is on waivers until the first
   3am Pacific at least 24 hours later. Meanwhile teams place claims (optional drop); free agents not on waivers stay an instant add.
   Claims live in each team's own lineups doc: wc[league][id] = {k: player, d: drop or '', at, p: the run (3am) it goes in, w: week, ds: the drop was a starter},
   null = cancelled; drops in wd[league][player] = time. Processing is read-time and pure (like trades): every client replays every
   run whose time has passed, in order, from the same docs, so all get the same result and nobody has to be online at 3am.
   In a run, the team highest in priority with a claim left wins its earliest claim and moves to the back; repeat until none is left.
   Initial priority: worst standings before waivers began first (win %, then points; a new league: reverse draft order).
   A won claim is laid over the team's lineup (wvApply); the team's next save records it as held (wx[league][id] = week), so it applies
   once. tools/sql/league_waivers.sql is the server half (server-stamped times, claims after the run refused). */
const WV_DAY='2026-12-08',WV_HR='03:00',DAYMS=864e5;
const wvNext=ms=>{const d=ptWall(ms).d;let c=ptMs(d,WV_HR);if(c<ms)c=ptMs(ptDay(d,1),WV_HR);return c};
const wvWhen=ms=>new Date(ms).toLocaleDateString('en-US',{weekday:'short',timeZone:'America/Los_Angeles'})+' 3am';
const wvOn=g=>!!(g&&g.members&&lgMode(g)==='draft'&&draftInfo(g).status==='done');
const wvDoc=(uid,k,gid)=>(((S.lineups[uid]||{})[k]||{})[gid])||{};
let _wvW0=null;
function wvW0(){const gs=(GAMES&&GAMES.games)||[];if(_wvW0&&_wvW0.n===gs.length)return _wvW0.w;let w0=Infinity;for(const x of gs)if(x.w&&x.d&&x.d>=WV_DAY&&x.w<w0)w0=x.w;
  _wvW0={n:gs.length,w:w0<Infinity?w0:WEEKS+1};return _wvW0.w}
const _wvP=new Map();
function wvPrio0(g){const ids=Object.keys(g.members).sort(),key=ids.join()+'|'+_rev+'|'+CURW();const c=_wvP.get(g.id);if(c&&c.key===key)return c.v.slice();
  const ord=(draftInfo(g).order||[]).filter(u=>g.members[u]),rk=u=>ord.indexOf(u);
  const rec={};ids.forEach(u=>rec[u]={w:0,g:0,pf:0});
  const end=Math.min(wvW0(),CURW());
  for(let w=startWeek(g);w<end;w++)for(const [a,b] of pairings(ids,w)){if(!a||!b)continue;const sa=lineupWeek(g.id,a,w),sb=lineupWeek(g.id,b,w);
    rec[a].pf+=sa;rec[b].pf+=sb;rec[a].g++;rec[b].g++;rec[a].w+=sa>sb?1:sa===sb?.5:0;rec[b].w+=sb>sa?1:sa===sb?.5:0}
  const pct=u=>rec[u].g?rec[u].w/rec[u].g:0;
  const v=ids.sort((a,b)=>pct(a)-pct(b)||rec[a].pf-rec[b].pf||rk(b)-rk(a)||(a<b?-1:1));
  _wvP.set(g.id,{key,v});return v.slice()}
const _wvR=new Map();let _wvBusy=false;
/* replay every run that has happened: {won:[claim+P], lost:[claim+P+to], prio: order now, pend: claims not run yet} */
function wvRuns(g){
  const ids=Object.keys(g.members).sort(),now=NOW();let sig=CURW()+'|';
  const all=[];for(const u of ids){const o=wvDoc(u,'wc',g.id);sig+=u+JSON.stringify(o);
    for(const [id,c] of Object.entries(o))if(c&&c.k&&c.p&&c.at&&+c.at<+c.p)all.push({id,uid:u,k:c.k,d:c.d||'',ds:!!c.ds,at:+c.at,p:+c.p,w:+c.w||0})}
  const cc=_wvR.get(g.id);if(cc&&cc.sig===sig&&now>=cc.from&&now<cc.to)return cc.v;
  if(_wvBusy)return{won:[],lost:[],prio:ids,pend:[]};
  _wvBusy=true;let v;
  try{
    const prio=wvPrio0(g),won=[],lost=[];
    for(const P of [...new Set(all.filter(c=>c.p<=now).map(c=>c.p))].sort((a,b)=>a-b)){
      const left=all.filter(c=>c.p===P).sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1)),taken=new Set(),gone={};
      for(;;){let hit=null;
        for(const u of prio){const c=left.find(c=>c.uid===u&&!taken.has(c.k)&&!(c.d&&gone[u]&&gone[u].has(c.d))&&!(c.ds&&koPast(pByKey(c.d),c.w,P)));   /* a starter dropped in a claim must not have kicked off by the run */if(c){hit=c;break}}
        if(!hit)break;
        won.push(Object.assign({P},hit));taken.add(hit.k);if(hit.d)(gone[hit.uid]=gone[hit.uid]||new Set()).add(hit.d);
        left.splice(left.indexOf(hit),1);prio.splice(prio.indexOf(hit.uid),1);prio.push(hit.uid)}
      left.forEach(c=>lost.push(Object.assign({P,to:(won.find(x=>x.P===P&&x.k===c.k)||{}).uid||null},c)))}
    v={won,lost,prio,pend:all.filter(c=>c.p>now)};
  }finally{_wvBusy=false}
  const from=all.filter(c=>c.p<=now).reduce((m,c)=>Math.max(m,c.p),0),to=v.pend.reduce((m,c)=>Math.min(m,c.p),Infinity);
  _wvR.set(g.id,{sig,from,to,v});return v;
}
/* lay team uid's won claims over its lineup o for week w (n = the history snapshot week it comes from, null = the live lineup).
   The claimed player takes the dropped player's spot if he fits, else an open bench spot, else an open starting spot he fits, but
   never a starting spot once his game that week kicked off before the run; a claim whose drop is a starter whose game had kicked
   off by then changes nothing. Same for every viewer. */
function wvApply(g,uid,o,w,n){
  if(_wvBusy||!g||!g.members||!g.members[uid]||!wvOn(g))return o;
  const won=wvRuns(g).won.filter(c=>c.uid===uid&&c.w<=w);if(!won.length)return o;
  const wx=wvDoc(uid,'wx',g.id),SL=slotsOf(g);let r=null;
  for(const c of won){const h=wx[c.id];if(h!=null&&(n==null||+h<=+n))continue;
    const cur=r||o;if(Object.values(cur).includes(c.k))continue;
    const pa=pByKey(c.k);if(!pa)continue;
    const nx=Object.assign({},cur),ds=c.d?SL.find(s=>nx[s.k]===c.d):null;
    if(ds&&!ds.bench&&koPast(pByKey(c.d),w,c.P))continue;
    if(ds)nx[ds.k]=null;
    const kk=koPast(pa,w,c.P),okS=s=>!nx[s.k]&&slotOk(s,pa)&&(s.bench||!kk);
    const to=(ds&&okS(ds)&&ds)||SL.find(s=>s.bench&&!nx[s.k])||SL.find(s=>!s.bench&&okS(s));
    if(!to)continue;nx[to.k]=c.k;r=nx}
  return r||o;
}
/* until when player p is on waivers in league g (0 = not: on a team, or a free agent) */
function wvUntil(g,p,owned){
  if(!p||!wvOn(g))return 0;const now=NOW();
  if((owned||draftedSet(g)).has(p.key))return 0;
  let t=0;
  for(const u of Object.keys(g.members)){const x=+wvDoc(u,'wd',g.id)[p.key]||0;if(x<=now&&x>t)t=x}
  for(const c of wvRuns(g).won)if(c.d===p.key&&c.P<=now&&c.P>t)t=c.P;   /* dropped by a won claim */
  const a=koIdx()[p.school];if(a)for(let i=a.length-1;i>=0;i--)if(a[i].ms<=now){if(a[i].ms>t)t=a[i].ms;break}
  if(!t)return 0;const cl=wvNext(t+DAYMS);return cl>now?cl:0;
}
/* every lineup change also records the resulting lineup for the current week, so past weeks never change */
/* uid: the commissioner setting an absent team's lineup (written through lgCmLineup, js/93).
   After the draft, any player added or dropped goes in the league's transaction log (lgLog, js/30) as txk ('waiver') or add/drop */
async function saveLineup(g,patch,msg,uid,txk){
  uid=uid||ME.uid;
  const cur=lineupOf(g.id,uid),cur0=lineupOf0(g.id,uid),next=Object.assign({},cur,patch),SL=slotsOf(g),snap={},lh={};
  /* v1000: a starting spot cannot change once either player's game has kicked off (callers check too; this is the backstop) */
  if(draftInfo(g).status!=='live')for(const s of SL){if(s.bench||!k_in(patch,s.k))continue;const a=cur[s.k]||null,b=patch[s.k]||null;if(a===b)continue;
    const lp=[pByKey(a),pByKey(b)].find(p=>p&&statsIn(p));if(lp){say(LOCK_MSG(lp));return false}}
  /* v1000: a player on waivers is claimed, not added: the claim sheet opens with the player he would replace as the drop */
  const wv=wvOn(g);
  if(wv){const had=new Set(Object.values(cur).filter(Boolean)),nw=new Set(Object.values(next).filter(Boolean));
    for(const k of nw){if(had.has(k))continue;const until=wvUntil(g,pByKey(k));if(!until)continue;
      if(uid!==ME.uid||typeof wvClaimOpen!=='function'){say((pByKey(k)||{}).name+' is on waivers until '+wvWhen(until));return false}
      const s=SL.find(s=>next[s.k]===k),d=s&&cur[s.k]&&!nw.has(cur[s.k])?cur[s.k]:'';wvClaimOpen(g,k,d);return false}}
  SL.forEach(s=>{snap[s.k]=next[s.k]||null});
  /* v1000: won claims this team has not saved yet: this save holds them (wx), so they are never laid on again */
  const wx=wvDoc(uid,'wx',g.id),wxN={};if(wv)wvRuns(g).won.forEach(c=>{if(c.uid===uid&&wx[c.id]==null)wxN[c.id]=CURW()});
  const wvd=Object.keys(wxN).length>0;
  /* v973: the first save after a spot was removed writes the whole moved lineup and clears the old spot, so a dropped player cannot come back */
  /* v981: the same when the bench fill moved someone, so the filled lineup is kept once the fill stops for this team (afSaved) */
  const raw=lineupRaw(g.id,uid),filled=SL.some(s=>(cur[s.k]||null)!==(cur0[s.k]||null));
  /* v984: a team with an accepted trade saves its whole lineup (trades included) and which trades that lineup already holds (lx) */
  const trd=trTeam(g,uid),tx={};if(trd)Object.entries(g.trades).forEach(([id,t])=>{if(t&&t.status==='accepted'&&(t.from===uid||t.to===uid))tx[id]=1});
  if(trd||filled||wvd||(ROSTER_GONE.some(k=>raw[k]!=null)&&!SL.some(s=>ROSTER_GONE.includes(s.k)))){patch=Object.assign({},snap,patch);ROSTER_GONE.forEach(k=>{if(raw[k]!=null)patch[k]=null})}
  /* before the fill: earlier weeks re-fill from it the same way. v984: and before trades (the saved lineup itself, old spots kept for luMig),
     so earlier weeks still get each trade only from its own week, exactly as they scored before this first save */
  if(!lineupHist(g.id,uid)){const b={};SL.forEach(s=>{b[s.k]=raw[s.k]||null});ROSTER_GONE.forEach(k=>{if(raw[k]!=null)b[k]=raw[k]});lh['0']=b}
  lh[String(CURW())]=snap;
  const doc={g:{[g.id]:patch},lh:{[g.id]:lh}};if(trd)doc.lx={[g.id]:{[String(CURW())]:tx}};   /* not for the baseline '0': earlier weeks keep reading it as before */
  if(wvd)doc.wx={[g.id]:wxN};
  const was=new Set(Object.values(cur).filter(Boolean)),now=new Set(SL.map(s=>snap[s.k]).filter(Boolean)),add=[...now].filter(k=>!was.has(k)),drop=[...was].filter(k=>!now.has(k));
  if(wv&&drop.length){const t=NOW();doc.wd={[g.id]:Object.fromEntries(drop.map(k=>[k,t]))}}   /* v1000: a dropped player goes on waivers */
  const ok=await act(()=>uid===ME.uid?upsert('lineups/'+uid,doc):lgCmLineup(g,uid,doc),msg);
  if(ok&&wv&&typeof lgLog==='function'){
    if(add.length||drop.length)lgLog(g,{k:txk||(add.length?'add':'drop'),u:uid,add,drop});
    wvRuns(g).won.forEach(c=>{if(wxN[c.id]!=null)lgLog(g,{k:'waiver',u:uid,add:[c.k],drop:c.d?[c.d]:[]})})}   /* claims this team won, logged on its first save after the run */
  return ok;
}
/* season total = the weekly scores added up from the week the league started; a number scores just that week */
const k_in=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function slotPts(gid,uid,scope){
  if(scope!=='season')return lineupWeek(gid,uid,scope);
  const sw=startWeek(S.groups[gid]),cw=CURW();let t=0;for(let w=sw;w<=cw;w++)t+=lineupWeek(gid,uid,w);
  return Math.round(t*10)/10;
}
function lineupProj(gid,uid){let t=0;for(const s of slotsFor(gid)){const p=pByKey(lineupOf(gid,uid)[s.k]);if(p)t+=wkProj(p,CURW())}return Math.round(t*10)/10}   /* a starter on a BYE adds nothing */
/* owner (Dec 9): a commissioner can change the league's point values (g.sc overrides PTS, league games only) */
const lgPTS=gid=>{const g=gid&&(typeof gid==='string'?S.groups[gid]:gid),sc=g&&g.sc;return sc&&typeof sc==='object'?Object.assign({},PTS,sc):null};
const lgPts=(gid,s)=>{const T=lgPTS(gid);if(!T)return pts(s);return Math.round(KEYS.reduce((a,k)=>a+((s&&s[k])||0)*(+T[k]||0),0)*10)/10};
function lineupWeek(gid,uid,w){const ro=lineupAt(gid,uid,w);let t=0;for(const s of slotsFor(gid)){const p=pByKey(ro[s.k]);if(p&&p.games[w-1])t+=lgPts(gid,p.games[w-1].stat)}return Math.round(t*10)/10}

/* round-robin: everyone plays someone each week (circle method) */
function pairings(ids,w){
  const a=[...ids].sort();
  if(a.length<2)return[];
  if(a.length%2)a.push(null);
  const n=a.length,r=(w-1)%(n-1),rest=a.slice(1),arr=[a[0]];
  for(let i=0;i<n-1;i++)arr.push(rest[(i+r)%(n-1)]);
  const out=[];
  for(let i=0;i<n/2;i++)out.push([arr[i],arr[n-1-i]]);
  return out;
}
const W1=Date.UTC(2026,7,17);
/* a league only plays weeks from the one it was started in, so a new league starts 0-0 */
const startWeek=g=>{const c=g&&g.createdAt;if(!c)return 1;const d=new Date(c),w=Math.floor((Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-W1)/864e5/7)+1;return Math.max(1,Math.min(w,CURW()))};
function records(g){
  const ids=Object.keys(g.members).sort();
  const rec=Object.fromEntries(ids.map(i=>[i,{w:0,l:0,t:0,pf:0}]));
  const cw=CURW(),endW=poOn(g)?Math.min(cw,PO_W0):cw;
  for(let w=startWeek(g);w<endW;w++){
    for(const [a,b] of pairings(ids,w)){
      if(!a||!b){const x=a||b;if(x)rec[x].pf+=lineupWeek(g.id,x,w);continue}
      const sa=lineupWeek(g.id,a,w),sb=lineupWeek(g.id,b,w);
      rec[a].pf+=sa;rec[b].pf+=sb;
      if(sa>sb){rec[a].w++;rec[b].l++}else if(sb>sa){rec[b].w++;rec[a].l++}else{rec[a].t++;rec[b].t++}
    }
  }
  return rec;
}
const myGroups=()=>Object.values(S.groups).filter(g=>g&&g.members&&g.members[ME.uid]).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
const myFGroups=()=>Object.values(S.fgroups).filter(g=>g&&g.kind!=='pk'&&g.members&&g.members[ME.uid]).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
const curGroup=()=>{const gs=myGroups();return gs.find(g=>g.id===UI.gi)||gs[0]||null};

/* friends board rows for one group */

/* ---------- box-score CSV ---------- */
function parseCSV(t){
  const rows=[];let row=[],f='',q=false;
  const push=()=>{row.push(f);f='';if(row.some(x=>x.trim()!==''))rows.push(row);row=[]};
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===','){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;push()}
    else f+=c;
  }
  push();
  return rows;
}
function csvRecords(t){
  const rows=parseCSV(t.replace(/^﻿/,''));
  if(rows.length<2)return[];
  const h=rows[0].map(x=>x.trim().toLowerCase());
  return rows.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,(r[i]||'').trim()])));
}
function matchRows(recs){
  const reals=Object.entries(S.profiles).filter(([id,p])=>p&&p.role==='player'&&FIELDS[p.pos]);
  const mine=myProfile();
  return recs.map((r,i)=>{
    const name=(r.name||r.player||'').trim(),school=(r.school||'').trim(),wk=parseInt(r.week,10);
    const out={line:i+2,name,school,week:wk};
    if(!name)return{...out,why:'Missing name'};
    if(!(wk>=1&&wk<=WEEKS))return{...out,why:'Week must be 1 to '+WEEKS};
    const stat=blank();let bad=null;
    for(const h of Object.keys(r)){const k=KM[h];if(!k||r[h]==='')continue;const n=Number(r[h]);if(!Number.isInteger(n)||n<0){bad=h;break}stat[k]=n}
    if(bad)return{...out,why:'Bad number in '+bad};
    const m=reals.filter(([id,p])=>(p.name||'').trim().toLowerCase()===name.toLowerCase()&&(!school||(p.school||'').toLowerCase()===school.toLowerCase()));
    if(!m.length)return{...out,why:'No player with that name and school has joined'};
    if(m.length>1)return{...out,why:'More than one player matches'};
    const [pid,pr]=m[0];
    if(!ME.admin&&(!mine||pr.school!==mine.school))return{...out,why:'Not a player at your school'};
    return{...out,ok:true,pid,stat,pos:pr.pos,school:pr.school};
  });
}
const CSV_TEMPLATE='name,school,week,passYd,passTD,int,rushYd,rushTD,rec,recYd,recTD,fumLost,tkl,sack,dInt,ff,fr,dTD\nJordan Example,Helix,10,0,0,0,112,1,2,14,0,0,,,,,,\nSam Sample,Helix,10,,,,,,,,,,9,1,0,1,0,0\n';

/* ---------- approvals ---------- */
function pendingItems(){
  const out=[],seenKey=new Set();
  const ve=(uid,w)=>((S.verified[uid]||{}).weeks||{})[w];
  const unresolved=(uid,w,stat)=>{const e=ve(uid,w);return !e||!same(e.stat,stat)};
  const isPlayer=uid=>S.profiles[uid]&&S.profiles[uid].role==='player';
  for(const [sub,d] of Object.entries(S.queue)){
    for(const [id,it] of Object.entries((d&&d.items)||{})){
      if(!isPlayer(it.pid)||!unresolved(it.pid,it.week,it.stat))continue;
      const k=it.pid+':'+it.week+':'+JSON.stringify(S0(it.stat));
      if(seenKey.has(k))continue;seenKey.add(k);
      out.push({id:'q:'+sub+':'+id,uid:it.pid,week:it.week,stat:S0(it.stat),source:(it.source||'Box score')+' · '+nm(sub),at:it.at||0,kind:'queue'});
    }
  }
  for(const [uid,d] of Object.entries(S.games)){
    if(!isPlayer(uid))continue;
    for(const [w,stat] of Object.entries((d&&d.weeks)||{})){
      if(!unresolved(uid,w,stat))continue;
      const k=uid+':'+w+':'+JSON.stringify(S0(stat));
      if(seenKey.has(k))continue;seenKey.add(k);
      out.push({id:'g:'+uid+':'+w,uid,week:+w,stat:S0(stat),source:'Reported by the player',at:0,kind:'self'});
    }
  }
  return out.sort((a,b)=>(a.week-b.week)||nm(a.uid).localeCompare(nm(b.uid)));
}
const hasApproved=(uid,w)=>{const e=((S.verified[uid]||{}).weeks||{})[w];return !!e&&e.status==='approved'};
function mySubmissions(){
  const d=S.queue[ME.uid];
  return Object.entries((d&&d.items)||{}).map(([id,it])=>{
    const e=((S.verified[it.pid]||{}).weeks||{})[it.week];
    const st=e&&same(e.stat,it.stat)?e.status:'pending';
    return{id,...it,st};
  }).sort((a,b)=>(b.at||0)-(a.at||0));
}

/* ---------- notifications (worked out when the page opens) ---------- */
function fgRanks(){
  const out={};
  for(const g of myFGroups()){
    const rows=Object.keys(g.members).map(uid=>pByKey(uid)).filter(Boolean).map(p=>({uid:p.uid,v:agg(p,'season')})).filter(x=>x.v.n>0).sort((a,b)=>b.v.v-a.v.v);
    const i=rows.findIndex(r=>r.uid===ME.uid);
    if(i>=0)out[g.id]=i+1;
  }
  return out;
}
function memberSets(){const o={};[...myGroups(),...myFGroups()].forEach(g=>{o[g.id]=Object.keys(g.members).sort()});return o}
function computeNotes(){
  const seen=S.seen;
  if(!seen||!ME.uid)return[];
  const notes=[],at=seen.at||0;
  const ve=(S.verified[ME.uid]||{}).weeks||{};
  for(const [w,e] of Object.entries(ve)){
    if((e.at||0)>at)notes.push({c:'verified',t:e.at,k:e.status==='approved'?'ok':'rejected',text:e.status==='approved'?`Week ${w} stat line verified: ${f1(pts(e.stat))} points.`:`Week ${w} stat line was not approved. Check the numbers and enter it again.`});
  }
  const ranks=fgRanks();
  for(const g of myFGroups()){
    const old=(seen.ranks||{})[g.id],cur=ranks[g.id];
    if(old&&cur&&old!==cur)notes.push({c:'ranks',t:NOW(),k:cur<old?'up':'dn',text:cur<old?`You moved up to #${cur} in ${g.name}.`:`You dropped to #${cur} in ${g.name}.`});
  }
  for(const g of [...myGroups(),...myFGroups()]){
    const old=(seen.members||{})[g.id];
    if(!old)continue;
    Object.keys(g.members).filter(u=>!old.includes(u)).forEach(u=>notes.push({c:'members',t:g.members[u]||NOW(),k:'join',text:`${nm(u)} joined ${g.name}.`}));
  }
  const cw=CURW();
  for(const g of myGroups()){
    for(let w=Math.max(1,seen.week||cw);w<cw;w++){
      const pr=lgPairs(g,w).find(([a,b])=>a===ME.uid||b===ME.uid);
      if(!pr)continue;
      const opp=pr[0]===ME.uid?pr[1]:pr[0];
      if(!opp)continue;
      if(w>=PO_W0){const gx=poGameOf(poBuild(g),ME.uid,w);if(!gx||!gx.done)continue;notes.push({c:'results',t:NOW(),k:gx.win===ME.uid?'up':'dn',text:`${g.name} playoffs, week ${w}: ${gx.win===ME.uid?'you beat':'you lost to'} ${nm(opp)}, ${f1(lineupWeek(g.id,ME.uid,w))} to ${f1(lineupWeek(g.id,opp,w))}${gx.win===ME.uid?(gx.round===poBuild(g).rounds.length-1?'. You are the league champion.':'. You advance.'):'.'}`});continue}
      const a=lineupWeek(g.id,ME.uid,w),b=lineupWeek(g.id,opp,w);
      notes.push({c:'results',t:NOW(),k:a>b?'up':a<b?'dn':'join',text:`Week ${w} in ${g.name}: ${a>b?'you beat':a<b?'you lost to':'you tied with'} ${nm(opp)}, ${f1(a)} to ${f1(b)}.`});
    }
  }
  /* new stat lines: your own (claimed) player profile, and every player on your fantasy teams.
     seen.st holds what each of those players had the last time you marked notifications read. */
  const old=seen.st;
  if(old){const mine=new Set(meKeys()),team=teamKeys();
    for(const k of new Set([...mine,...Object.keys(team)])){
      const p=pByKey(k);if(!p||!old[k])continue;const cur=statSig(p),o=old[k];
      const ch=Object.keys(cur).filter(w=>o[w]!==cur[w]).map(Number).sort((a,b)=>b-a);if(!ch.length)continue;   /* one note per player: the newest line, and how many more */
      const w=ch[0],st=p.games[w-1].stat,upd=o[w]!==undefined,more=ch.length>1?` (+${ch.length-1} more)`:'';
      if(/x$/.test(k)&&!pts(st))continue;   /* a two-way player's empty other-side card */
      if(mine.has(k))notes.push({c:'mystats',t:NOW()+1,k:'up',text:`${upd?'Your stat line was updated':'New stat line for you'}: Week ${w}, ${line(p.pos,st)}. ${f1(pts(st))} fantasy points${more}.`});
      else notes.push({c:'team',t:NOW(),k:'up',text:`${p.name} (${team[k]}) ${upd?'had a stat line updated':'got a new stat line'}: Week ${w}, ${f1(pts(st))} fantasy points${more}.`,_p:p.name,_v:pts(st),_w:w});
    }
    /* v294: stats arrive in one batch, so 4+ player notes become one summary */
    const tn=notes.filter(x=>x.c==='team');if(tn.length>3){const top=tn.slice().sort((a,b)=>b._v-a._v)[0],wk=Math.max(...tn.map(x=>x._w));
      for(const x of tn)notes.splice(notes.indexOf(x),1);
      notes.push({c:'team',t:NOW(),k:'up',text:`Week ${wk} stats are in for ${tn.length} of your players. Top scorer: ${top._p}, ${f1(top._v)} pts. Check your matchups.`})}}
  /* league chat: messages from others since you last looked */
  for(const g of myGroups()){const n=Object.values(g.chat||{}).filter(m=>m&&m.t&&m.u!==ME.uid&&(m.at||0)>at).length;
    if(n)notes.push({c:'chat',t:Math.max(...Object.values(g.chat).filter(m=>m&&m.at).map(m=>m.at)),k:'join',text:`${n} new ${n===1?'message':'messages'} in ${g.name} chat.`})}
  try{notes.push(...extraNotes(at))}catch(_){}
  return notes.sort((x,y)=>y.t-x.t);
}
