---
name: bowl-kicking
description: Edit Varsity Bowl field goals, extra points and kickoffs: arc, speed, kicker/holder animation, kickoff coverage and return.
---

# Kicking map (tools/gridiron/src/*.js; grep each name, or find its file in docs/CODEMAP.md)
- FG/XP: `doFG` -> phase 'meter' -> `fgTap` -> `fgResolve` builds `G.kick={kind:'fg',from,to,y0,y1,t,T,h,ok,lab,dist,kf}`; `fgArc(k,r)` sets `k.h,k.pu,k.pk,k.pow`; `fgSettle` for restarts; `drawKick()` advances `G.kick.t+=dt*(k.sl||1)` and draws ball (`fball`), z arc, posts (`goalpost()`).
- Current numbers (v925): FG flight T=1.2 (short 0.85), arc height at posts 24-46 px so it clears the crossbar and stays under the tips, ball scale 1.5 after launch, launch hop `k.h*.3*sin`.
- Kicker/holder animation: kf roles 'k','h' use `p.kP`, `p.kneel`, `p.ph`.
- Kickoff (yours): `koStart` -> `koPick` -> `koTap` -> `koRes` builds `G.kick={kind:'ko',sty,from,to,T,h,rd,fin,cov,rt,ks,ret}`; `drawKickoff(k)` runs coverage (steady-speed runners funnel to the returner), tackle block sets `R.rot` and 'reach' poses. Deep: `T=1.6+dd*.025`, `rd=|to-fin|/100+.4`; squib `T=1.3+...`, `h=13`, `rd=1.0`.
- Kick-return view (opponent kicks): real sim `startReturn`/`koStep`/`tackleFx`/`tkStep`/`moveTo`: the reference for how kickoffs should look.
- Test: `kick_stability.py` + `/game-feel-check`. Styles to cover: deep, squib, onside, out of bounds, touchback.
