# Helper notes for the 3D Varsity Bowl chat (Dec 25, 2026)

Prep so you can skip the research and library scanning. Branch only: take what helps, don't merge this file into main.

## 1. The main cause: every sprint is a jog in fast forward
I measured 1,409 of the 2,548 CMU recordings, including all but one of those labelled run or jog. The fastest clean run is **127_08 at 4.9 m/s (11 mph)**. 78_12 is 4.5 to 4.6 m/s.
- 141 and 143 really are 60 frames a second, not 120. Read at 120, a man in the air falls at about -45 m/s². Read at 60 it is about -11, close to gravity. So **143_01 is 3.1 m/s, not 6 to 7**, and 141_01 is 3.0.
- **139 is 60 too** (falls at -43 as filed, about -11 at half speed). Your 139_01 and 139_02 idles probably play at double speed.
- 78_12 sped up to 9 m/s (20 mph) takes 6.1 steps a second. A real runner takes 4.4, with a much bigger thigh swing.
- **Check this first:** log each player's playback rate (his speed / the speed of the tape he is on). Anything over about 1.15 looks like fast forward.

**Fix, ready to use: `tools/gridiron/real_run.py`.** `real_run(X, v)` takes one looping stride in the 49-number layout and returns a stride for speed v. Use it instead of `faster(k=1.24)`.

| 78_12 | steps/s (study) | thigh forward (study) | foot slide | jerk |
|---|---|---|---|---|
| as recorded, 4.5 m/s | 3.04 (2.97) | 56 (42) | 14% | 28k |
| sped up to 9 | 6.10 (4.37) | 56 (68) | 14% | 114k |
| real_run at 7 | 3.75 (3.75) | 56 (57) | 4% | 19k |
| real_run at 9 | 4.37 (4.37) | 67 (68) | 3% | 25k |

How to plug it in (I only saw parts of make_moves.py, so check the names):
```python
for v in (6, 7, 8, 9):                       # below 5 m/s keep the real tapes
    Y, fps, metres = real_run(X, v)          # X = the 78_12 stride from gait()
    Y[:, 0] = ...                            # your own hips()/footlow(): it does NOT solve hip height
    st = metres * LEG / .86                  # metres to your stride units
```
Tested on strides I converted from the BVH files, not inside the game. Known miss: the thigh goes about 7 degrees further back than the study at push-off. Trunk lean is untouched: upright at top speed, more lean while speeding up.

## 2. Targets
**Running at any speed v in m/s** (154 runs, 3.1 to 10 m/s) [1]: steps/s = 0.31v + 1.58. Step length = 0.72 v^0.49 m. Thigh forward = 5.8v + 15.6 degrees, back = 1.1v + 21. Foot on the ground = 0.78 v^-0.89 s. (Two exponents were garbled in the text I read; these fit, because step length x steps/s gives v back.)

| m/s | mph | steps/s | step m | thigh fwd/back | foot down s |
|---|---|---|---|---|---|
| 3 | 6.7 | 2.5 | 1.23 | 33/24 | .29 |
| 4.5 | 10 | 3.0 | 1.50 | 42/26 | .21 |
| 7 | 15.7 | 3.7 | 1.87 | 56/29 | .14 |
| 9 | 20 | 4.4 | 2.11 | 68/31 | .11 |

**Speed by position:** scale from combine 40 averages [2]: CB 4.50, WR 4.52, S 4.57, RB 4.59, LB 4.71, TE 4.76, QB 4.82, edge 4.83, DT 5.11, OL 5.26. So OL run at about 86% of a WR, DT 88%, QB 94%. These are NFL prospects: keep the ratios and lower the top speed for high school.

**Route cuts**
- 90 degree cut, 61 athletes [3]: 4.6 m/s in, 3.5 at the plant, 3.3 out. Plant foot down 0.31 s, the step before it 0.20 s. Plant foot 0.31 m out to the side. Knee bends to 62 degrees, trunk tilts sideways 15 to 27.
- Braking starts on the step BEFORE the plant [3]. A cut with no slow-down is wrong.
- 45 degree cut at 5 m/s, 40 NCAA players [4]: hip 50, knee 53. Linemen are stiffer: 43 and 45.
- Hard shuffle [4]: hip 59, knee 65. RB knee 73, linemen 61. (Bend is measured from standing.)

**Linemen, drive block** [5]: flat back, head up. First step about 6 inches with arms cocked. Second step about 6 inches, hands hit the chest on that step. Then wide base, hips sink, feet keep driving. Both men must move as one: lock the hands to the defender's chest and solve the arms from there.

**Tackle:** head up, first contact with the near shoulder, wrap, drive the legs. In 1,000 college attempts 90% were head up; those worked 76% of the time, head down 55%. Near-shoulder hits worked 93%, arm-only tackles 42%: good odds for broken tackles [6].

**Backpedal:** trunk pitched about 50 degrees by that study's measure (5 college players), the same fast or slow [7].

**Catch** (coaching guides) [8]: eyes on the ball from release into the hands, thumbs and index fingers in a diamond above the waist, away from the body, then tuck high and tight without breaking stride.

## 3. Best recordings by need
| Need | Use | Measured |
|---|---|---|
| WR or RB sinking to brake | 127_05 | 4.6 m/s to a stop, hips drop to 75% of leg length |
| Stop and go, hitch | 127_19, 127_20 | 3.7 to 3.9 m/s, brakes, goes again |
| Speed-up from standing | 104_53 | 0 to 3.9 m/s, 40 degree lean |
| Easy stop after the whistle | 104_56, 104_57 | stays upright |
| Sharp cut | 16_51 to 16_54 | 54 to 59 degrees at 3 m/s |
| Juke | 78_19, 78_16 | 45 and 34 degrees |
| Shuffle, DB or LB | 78_29, 78_30 | 2.7 to 3.1 m/s, hips low |
| Zigzag in coverage | 78_28 | 80 degree change |
| Driving a man | 82_07, 82_06, 81_05 | slow, deep push: lower body only |

102_xx looks like a copy of 78_xx (every pair I compared matched), so skip it. **Not in what I measured:** real blocking contact, tackling a person, a true backpedal (fastest football-like one is 1.4 m/s), any cut above 4 m/s. Those need to be built to the targets above.

## 4. Better player models: look at the lacrosse game first
The owner says his lacrosse game looks much better. It's on his Mac at `~/Downloads/VarsityLacrosse` (ask for read access). In `blender/`: `helmet.py`, `garments.py` + `cloth.c` (jersey folds from a small cloth solver), `limbs.py`, `pack_gear.py`, `build_gear.sh`. In `src/render/`: `athlete.ts`, `bones.ts` (all poses in one upload), `post.ts` (full and light phone versions). `src/app/pace.ts` holds the frame rate. Its README reports 55 fps on an iPhone 16e at its lowest sharpness. I read the README and file list, not the code.

## 5. Order I'd work in
1. Playback rate log, then real_run loops at 6, 7, 8 and 9.
2. Braking step before every cut.
3. Block contact.
4. Tackle and catch.
5. Player model.

## Sources
1. Clark et al. 2020, Biology Open: https://pmc.ncbi.nlm.nih.gov/articles/PMC7595692
2. https://www.nfl.com/news/2026-nfl-combine-best-and-average-40-yard-dash-times-by-position
3. Dos'Santos et al. 2021, Sports Medicine: https://pmc.ncbi.nlm.nih.gov/articles/PMC8363537
4. NCAA hip and knee study: https://pmc.ncbi.nlm.nih.gov/articles/PMC4555604
5. USA Football: https://blogs.usafootball.com/blog/714/11-basic-fundamentals-every-offensive-lineman-should-know
6. https://www.orthobullets.com/evidence/37457046
7. https://www.shobix.co.jp/jssf/contents/supplement/files/P-181.pdf
8. https://www.viqtorysports.com/how-to-coach-different-types-of-catches/ and https://www.xandolabs.com/?p=6642
