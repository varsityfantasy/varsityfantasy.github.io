---
name: bowl-balance-sim
description: Tune Varsity Bowl difficulty/balance with data instead of guesses (scramble, runs, defense, scoring).
---

# Balance by simulation
1. Use the harness (`tools/gridiron/qa/base.py`) to run hundreds of drives headless in the page: loop `choosePlay`, `snap`, `update(1/60)` until phase leaves 'play', record yards, result, turnovers, time.
2. Run BEFORE and AFTER the change with the same seeds/roster; report yards per play, scramble yards/attempt, points per drive, sack/INT rate.
3. Targets: ask the owner; defaults: scrambles should not beat designed runs on average; no single move should dominate.
4. Change one number at a time. Document the change in HISTORY.
