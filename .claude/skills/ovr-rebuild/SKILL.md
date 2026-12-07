---
name: ovr-rebuild
description: Rebuild player overalls (ovr.js) for football or basketball.
---

# OVR
- `ovr.js` = `window.OVR_ALL`, values `[OVR, 4 percentiles]`. Football: `python3 tools/ovr/update_ovr.py` (NEVER copy make_ovr.py football output over ovr.js). Basketball: `tools/ovr/update_ovr_bb.py`. Copy/rebuild ovr.js after.
- STATE (v933, Dec 5): shipped. Weights 25% fantasy ppg / 10% season total / 65% position key stats (z/percentile within position, then ranked section-wide). Opponent strength 90% vs section average + 10% vs own team. QB +3, DB +3.0 flat. `ovr/*.json` and `tools/data/ovr_state.json` are committed with each rebuild.
- Dec 6 rules (in the scripts, see CLAUDE.md OVERALL STANDARD): 99 earned + 6 games + max ceil(players/500) per section (bb ceil(players/400), v961); every state has ovr/<sec>.json (dump_all waits for data/sections/index.json); a new section's first run goes straight to target; 6/8/9-man left out; bb before Nov 1 dropped; guards in tools/ovr/clean.py; health check tools/ovr/health.py -> ovr/health.json. Rebuild locally: dump once (`dump_all.py <dir> fb|bb`), then `update_ovr.py <dir>` / `update_ovr_bb.py <dir>`; restore ovr.js, ovr/ and both state files from git before a second local run (state makes a rerun look like 'next week').
- Never print ovr.js. Check results with a few grep/python lookups of named players.
- Bump version and ship with ship-release; `.github/workflows/overalls.yml` also exists.
