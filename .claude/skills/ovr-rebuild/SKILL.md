---
name: ovr-rebuild
description: Rebuild player overalls (ovr.js) for football or basketball.
---

# Overalls (OVR)
- Owner rules (weights, 99 limits, who gets no overall, basketball formula): `tools/ovr/CLAUDE.md`. Read it first; change nothing in it without asking.
- `ovr.js` = `window.OVR_ALL`, values `[OVR, 4 percentiles]`; other sections in `ovr/<section>.json` (`bb-` for basketball). Never print ovr.js.
- Football: `python3 tools/ovr/update_ovr.py` (never copy make_ovr.py's football output over ovr.js). Basketball: `python3 tools/ovr/update_ovr_bb.py` (no `--reset` without asking).
- Locally: dump once (`python3 tools/ovr/dump_all.py <dir> fb|bb`), then pass `<dir>` to the update script. Before EVERY rerun restore ovr.js, ovr/ and tools/data/ovr_state*.json from git, or the state makes it look like "next week".
- `.github/workflows/overalls.yml` rebuilds after every data workflow and weekly. `tools/ovr/health.py` blocks publishing on hard problems: a changed rule number must change there too.
- Check results by looking up a few named players. Ship with ship-release and add `ovr/*.json ovr.js tools/data/ovr_state*.json` to the file list.
