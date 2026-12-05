"""Playwright harness for the Varsity Bowl. Usage: from base import *; b,pg,errs=await open_page(p)
Opens tools/gridiron/varsity-bowl.html with the test driver (drv.js) injected. Needs /usr/bin/google-chrome."""
import asyncio,sys,os
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
BOWL='file://'+os.path.abspath(os.path.join(HERE,'..','varsity-bowl.html'))
async def open_page(p,w=960,h=500):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':w,'height':h})
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('C:'+m.text[:200]))
    await pg.goto(BOWL);await pg.wait_for_timeout(800)
    await pg.evaluate('(()=>{'+open(os.path.join(HERE,'drv.js')).read()+'})()')
    return b,pg,errs
