---
name: ovr-rebuild
description: Rebuild player overalls (ovr.js) for football or basketball.
---

# OVR
- `ovr.js` = `window.OVR_ALL`, values `[OVR, 4 percentiles]`. Football: `python3 tools/ovr/update_ovr.py` (NEVER copy make_ovr.py football output over ovr.js). Basketball: `tools/ovr/update_ovr_bb.py`. Copy/rebuild ovr.js after.
- STATE (v933, Dec 5): shipped. Weights 25% fantasy ppg / 10% season total / 65% position key stats (z/percentile within position, then ranked section-wide). Opponent strength 90% vs section average + 10% vs own team. QB +3, DB +3.0 flat. `ovr/*.json` and `tools/data/ovr_state.json` are committed with each rebuild.
- Never print ovr.js. Check results with a few grep/python lookups of named players.
- Bump version and ship with ship-release; `.github/workflows/overalls.yml` also exists.
