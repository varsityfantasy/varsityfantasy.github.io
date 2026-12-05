"""Stability + screenshots for kicks. Kicks only advance through draw(), so every step calls update(1/60);draw().
Run: python3 tools/gridiron/qa/kick_stability.py [shots_dir]  -> kickoff frames kk0..kk11.png in shots_dir (default /tmp)"""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from base import *
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
async def main():
    async with async_playwright() as p:
        b,pg,errs=await open_page(p)
        await pg.evaluate("()=>{qmGo('school','Carlsbad');G.score=[7,0];G.q=2;G.clock=500;koStart(35);koPick('deep');G.ko.qp=.5}")
        await pg.wait_for_timeout(400);await pg.evaluate("()=>{koRes(.5,.5,false)}")
        for i in range(12):
            await pg.wait_for_timeout(700);await pg.screenshot(path=os.path.join(OUT,'kk%d.png'%i))
        print('errors:',errs[:3]);await b.close()
asyncio.run(main())
