---
name: bowl-playbook-roster
description: Edit Varsity Bowl formations, plays, auto-play-calling and roster building (including two-back / two-TE).
---

# Playbook and roster
- Formations: `PBFM` (positions per formation; `mir()` mirrors R/L). Plays: `PLAYS` (pass) with fm, routes in `r:{wr0,wr1,wr2,te,rb}`; keys order `RK=['wr0','wr1','wr2','te','rb']`.
- `pbAuto(ex)` picks the AI/auto call; when `CFG.ros.twoBack` it prefers SPLIT BACKS / OFFSET 60% of the time.
- `choosePlay(pl)` sets `G.runPick` and `G.runPick2` (second back) for pass calls with a back in the backfield (not EMPTY).
- `buildRoster(list, keys)`: 11 D (4 DL, 3 LB, 4 DB), 1 QB, 1 RB (2 = double back), 1 TE (2 = second TE out wide), 3 WR (each extra RB/TE takes a WR spot), no OL. Second RB becomes `ros.te` (H-back) and `ros.twoBack=true`.
- Cards feed My Team: the first-pack screen must keep saying so.
- Test: `stress_plays.py` (uses a 2RB/2TE roster); also test a 1RB/1TE roster and a roster missing positions.
