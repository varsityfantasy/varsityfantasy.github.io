---
name: game-feel-check
description: Checklist for how Varsity Bowl plays must LOOK and FEEL (kicks, kickoffs, runs, tackles, handoffs). Run it before showing the owner any animation change.
---

# Game-feel checklist (owner wants it to look like real football)
- Nothing floats. A kicked ball leaves fast, with a visible launch, and travels in the direction it was kicked. FG: passes between the crossbar (height 14) and upright tips (52), ball visibly bigger near the posts.
- Nothing teleports. Players move at believable constant speeds (coverage ~ d.spd*1.3), they run to the ball; positions never jump between frames.
- Every play ends with an actual tackle (rot/pose reach), not a freeze. The returner is brought down.
- Kickoff from YOUR kick should look like the kick-RETURN view the owner already likes (same sim speeds). If they differ, make them share code.
- Timing: nothing drags. If a kick play is over ~7 s total, speed it up.
- Scramble must not be free yards; handoff must not take long (hoT .3 s, .55 draws).
- Check frames: first, mid-flight, catch, mid-run, tackle, result banner. Fix before showing; the owner has rejected floaty/slow/teleporting more than once.
