---
name: bowl-defense-ai
description: Edit how Varsity Bowl defenders move, cover, rush and tackle.
---

# Defense AI
- Constants: `RUN_PUR=.94` pursuit speed on runs/scrambles. Roles `d.role` in dl, lb, cb, s; modes `d.man`, `d.zone`, `d.pen` (penetrator waits for the handoff then closes), `d.brk` (double team), `d.fr` (free time: when he is allowed to chase).
- Pursuit takes angles: aims where the carrier will be, leading up to 0.8 s (owner Nov 25).
- After a handoff the defense reacts within ~0.5 s: DL .15-.45, others .05-.35 (owner Nov 28: no free run). Scramble reaction is `S.t+.12`.
- Fumbles about half as common (owner Nov 28). TFL chance `RUNT.tfl[CFG.lvl]`.
- Defense scoring is fixed (points: skill leagues-lineups).
- Change one number at a time and measure with `/bowl-balance-sim`.
