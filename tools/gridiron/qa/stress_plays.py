"""120 random plays with a 2-RB / 2-TE roster, half of them handed to the second back. Expect {'bad':0} and no errors.
Run: python3 tools/gridiron/qa/stress_plays.py"""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from base import *
JS="""()=>{const mk=(s,n,o)=>({slot:s,n,o,g:11,s:{},sc:'X',key:'k'+n});
 const L=[mk('QB','Q',80),mk('RB','R1',80),mk('RB','R2',70),mk('TE','T1',75),mk('TE','T2',65),mk('WR','W1',85),mk('WR','W2',80),mk('WR','W3',70),mk('K','K',60),
 ...['D1','D2','D3','D4'].map(n=>mk('DL',n,70)),...['L1','L2','L3'].map(n=>mk('LB',n,70)),...['B1','B2','B3','B4'].map(n=>mk('DB',n,70))];
 qmGo('school','Carlsbad');CFG.ros=buildRoster(L,L.map(x=>x.key));let n=0,bad=0;
 for(let t=0;t<120;t++){G.phase='presnap';G.score=[0,0];G.los=EZ+40*YD;setFD();G.q=2;G.clock=900;G.down=1;G.over=false;G.half=false;
  const pl=pbAuto(null);choosePlay(pl);for(let i=0;i<3;i++)update(1/60);
  if(Math.random()<.5){const tb=Math.random()<.5,run=tb?(G.runPick2||pickRun(pl.fm,'te')):(G.runPick||pickRun(pl.fm));setupPlay(run);G.curPlay=run;if(tb&&run.bc!=='te')bad+=100}
  snap();let k=0;while(G.phase==='play'&&k++<2000)update(1/60);if(G.phase==='play')bad++;n++}
 return {n,bad}}"""
async def main():
    async with async_playwright() as p:
        b,pg,errs=await open_page(p);print(await pg.evaluate(JS),errs[:3]);await b.close()
asyncio.run(main())
