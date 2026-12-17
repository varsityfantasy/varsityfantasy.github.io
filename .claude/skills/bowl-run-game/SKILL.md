---
name: bowl-run-game
description: Edit Varsity Bowl rushing: scramble, handoff, runs, tackles, jukes, two-back handoffs.
---

# Run game map (tools/gridiron/src/*.js: find names in docs/CODEMAP.md)
- Scramble: `scramble()`; speed `(60+32*q.spd)*SPD*.8`, immunity .35 s, defenders react `S.t+.12` (nerfed v925; owner may retune).
- Handoff: `S.hoT` = .3 s (.55 draw); handoff block in update sets `S.handed`, `S.carrier=S.bc`, defenders' `d.fr` free times. `S.bc=P[pl.bc||'rb']`.
- Runs: `RUNS` built from `base` rows (id, name, route, tr, formations, mirror); `pickRun(fm,bk,notId)`; a second back (`bk='te'`) carries on his own run and the RB leads.
- Pre-snap tap: gesture handler checks RB (`P.rb`) and, in a two-back roster (`CFG.ros.twoBack`), the H-back (`P.te`); `G.runPick` / `G.runPick2` are different runs.
- Moves: `flick` (juke), `special` (double tap), `truckAny` (hold+release), dive on tap. Tackle: `tackleFx`, `tkStep`.
- Defense reaction: pursuit `RUN_PUR`, `d.pen` waits for handoff, `d.fr` free time.
- Test: `stress_plays.py`; balance changes need a drive simulation first (bowl-balance-sim).
