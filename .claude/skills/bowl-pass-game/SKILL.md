---
name: bowl-pass-game
description: Edit Varsity Bowl passing: throws, routes, catches, QB pressure, play action.
---

# Pass game (tools/gridiron/src/*.js: find names in docs/CODEMAP.md)
- Input: `gesture()` handles drag/flick; pass plays throw via `throwAt(x,y,lob,bul)`; a backward drag only scrambles when released (`ptr.aim`, `scramble()`).
- Routes: `pl.r = {wr0,wr1,wr2,te,rb}` arrays of [dx,dy]; keys order `RK=['wr0','wr1','wr2','te','rb']`; receivers get `r.rt` in setupPlay, speed `(62+32*q.spd)*SPD`. Motion men: `pl.mo`.
- Special passes: flea flicker, shovel, screen, bubble, pa (play action): see `PBTRD` / `PBTRN` and the `tr===` branches (`grep -n "tr===" tools/gridiron/src/*.js`).
- Catch minigame: WR 'CATCH TIMING' ring (tap when it closes; early = drop). Grep `CATCH TIMING`.
- Pressure: `S.pressure`, blitz in defense AI; pass rush uses OL blocking (`OLK`, `o.bp`).
- Test: `stress_plays.py` (random pass calls) + a screenshot of one throw. Run `/game-feel-check`.
