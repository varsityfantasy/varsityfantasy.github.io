/* Runs the Season Wrapped story over real players (node, no browser).
   node tools/wrapped/check_story.js                      every player of every section: how many get each slide, and rules that must never break
   node tools/wrapped/check_story.js san-diego "Zed Hornby"   one player's slides as JSON */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','..'),J=f=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'));
const {wrStory,wsSum}=require('../../js/23d-wrapped-story.js');
const IX=J('data/sections/index.json').sections,_c={},W=n=>{if(!(n in _c)){try{_c[n]=J('data/wrapped/'+n+'.json')}catch(_){_c[n]=null}}return _c[n]};
const OFF={QB:1,RB:1,WR:1,TE:1,K:1},DEF={DL:1,LB:1,DB:1};
function load(sec){const D=J(`data/players/${sec}.fb.json`),wk={};J(`api/v1/sections/${sec}/fb/weekly.json`).players.forEach(r=>wk[r[0]]=r);
  const roster=Object.entries(D.players).map(([id,p])=>Object.assign(p,{id,n:(wk[id]||[])[1]||p.n}));
  const posOf=r=>{const w=wk[r.id],t=wsSum(r),o=OFF[w&&w[3]]?w[3]:OFF[w&&w[7]]?w[7]:'',d=DEF[w&&w[5]]?w[5]:DEF[w&&w[7]]?w[7]:'',ho=['passYd','rushYd','recYd','rec','rushTD','recTD','passTD'].some(k=>t[k]),hd=['tkl','tfl','sack','dInt','pbu','ff','fr','dTD'].some(k=>t[k]);
    return {o:o||(ho?((t.passYd||0)>(t.rushYd||0)+(t.recYd||0)?'QB':(t.rushYd||0)>=(t.recYd||0)?'RB':'WR'):''),d:d||(hd?'LB':'')}};
  const m=IX[sec]||{},ab=m.state||'CA',st=W(ab),ca=ab==='CA',nm=m.name||sec;
  const teams={},team=i=>{if(!(i in teams)){try{teams[i]=J(`api/v1/sections/${sec}/fb/teams/${i.replace(':','-')}.json`)}catch(_){teams[i]=null}}return teams[i]};
  return {roster,posOf,run:me=>{const P=posOf(me),g=P.o||P.d;const T=team(me.i);return wrStory({me,roster,posOf,team:T,city:T&&T.team&&T.team.city,sec:{name:nm,label:ca?nm+' section':nm===st.name?nm:nm+', '+ab},st,tin:W(ab+'-'+g),tout:st.nb.slice(0,3).map(n=>({name:W(n).name,d:W(n+'-'+g)}))})}}}
module.exports={load};
if(require.main===module){const [,,sec,name]=process.argv;
  if(name){const L=load(sec);L.roster.filter(r=>r.n===name).forEach(r=>console.log(JSON.stringify(L.run(r),null,1)))}
  else{const secs=sec?[sec]:Object.keys(IX).filter(s=>fs.existsSync(path.join(R,`data/players/${s}.fb.json`))),step=+process.env.STEP||1,C={},K={};let n=0,z=0,bad=[];
    for(const s of secs){const L=load(s);L.roster.forEach((r,i)=>{if(i%step)return;const x=L.run(r);if(!x.g){z++;return}n++;const S=x.slides;for(const k in S)C[k]=(C[k]||0)+1;K[Object.keys(S).length]=(K[Object.keys(S).length]||0)+1;
      const j=JSON.stringify(S);if(/undefined|NaN|null|Infinity/.test(j))bad.push([s,r.n,'bad value',j.match(/.{40}(undefined|NaN|null|Infinity).{10}/)]);
      if(S.quiz&&(new Set(S.quiz.o).size!==3||!S.quiz.o.includes(S.quiz.a)||Math.min(...S.quiz.o)<0))bad.push([s,r.n,'quiz',S.quiz]);
      if(S.team&&S.team.pc&&parseInt(S.team.pc)>100)bad.push([s,r.n,'share',S.team]);if(S.link&&S.link.txt.length>150)bad.push([s,r.n,'long',S.link.txt])})}
    console.log({players:n,noGames:z});console.log('slides',Object.fromEntries(Object.entries(C).map(([k,v])=>[k,(v/n*100).toFixed(1)+'%'])));console.log('slides per player',K);console.log('problems',bad.length,JSON.stringify(bad.slice(0,8)))}}
