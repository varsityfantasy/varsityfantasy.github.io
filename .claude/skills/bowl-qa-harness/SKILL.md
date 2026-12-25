---
name: bowl-qa-harness
description: Test the Varsity Bowl in a real browser with the saved Playwright harness and stress scripts. Use after any change to the Bowl (tools/gridiron/src/*.js or bowl.html; build first with tools/gridiron/build_bowl.py).
---

# Bowl QA
Harness lives in `tools/gridiron/qa/` (`base.py` launches `/usr/bin/google-chrome`; on a Mac use the Chrome path in team/testing.md):
- `base.py`: `open_page(p)` returns browser, page, errors; injects `drv.js` (driver helpers).
- `stress_plays.py`: 120 random plays with a 2-RB/2-TE roster, half handed to the second back. Expect `bad:0` and no errors.
- `kick_stability.py [dir]`: kickoff run and screenshots (kk0..kk11.png).
Facts that bite:
- Kicks only advance when `draw()` runs. Loops must call `update(1/60);draw()`; update alone leaves phase 'kick'.
- Drive state directly: `qmGo('school','Carlsbad')`, `choosePlay(pl)`, `snap()`, `koStart(35)`, `koPick('deep')`, `koRes(a,b,false)`.
- After any change: syntax check (inline script), run stress_plays, and for visual changes look at screenshots (montage 6 frames into one image to save credits).
- Never skip the screenshot for animation work; numbers can pass while it still looks wrong.
