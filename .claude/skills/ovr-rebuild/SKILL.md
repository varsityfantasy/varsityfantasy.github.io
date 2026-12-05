---
name: ovr-rebuild
description: Rebuild player overalls (ovr.js) for football or basketball.
---

# OVR
- `ovr.js` = `window.OVR_ALL`, values `[OVR, 4 percentiles]`. Football: `python3 tools/ovr/update_ovr.py` (NEVER copy make_ovr.py football output over ovr.js). Basketball: `tools/ovr/update_ovr_bb.py`. Copy/rebuild ovr.js after.
- STATE: the 20/10/70 overall rebuild exists as uncommitted `ovr/*.json` and `tools/data/ovr_state.json`. Do NOT commit them unless the owner says to ship the rebuild.
- Never print ovr.js. Check results with a few grep/python lookups of named players.
- Bump version and ship with ship-release; `.github/workflows/overalls.yml` also exists.
