# Overalls (OVR): owner rules (moved from the root CLAUDE.md in v993)

- OVERALL STANDARD (owner, Dec 5, v933): every football section's overalls come from `tools/ovr/update_ovr.py` with 65% position key stats per game / 25% fantasy ppg / 10% fantasy season total (all within position, then ranked section-wide); opponent strength 90% vs section average + 10% vs the player's own team; QB +3, DB +3.0 flat (equal points, not a percent).
- 99s (owner, Dec 6): only if earned (the standard's score rounds to 99) with 6+ games, at most 1 per 500 players per section in football and 1 per 400 in basketball, rounded UP (200 -> 1, 501 -> 2, 4,000 -> 8; v961; a max, never a quota). Every state's sections use this engine (basketball: `update_ovr_bb.py`).
- Also Dec 6: no overall for 6/8/9-man football (MaxPreps league labels); basketball games before Nov 1 do not count; listed roster positions win, otherwise an estimate from dominant stats shown with a quiet 'est.'; fake/duplicate rows skipped (`tools/ovr/clean.py`). Do not change without asking.
- `ovr.js` holds `window.OVR_ALL` (each value `[OVR, 4 percentiles]` since v439). Football (v788): `update_ovr.py` (never copy make_ovr.py football output over it). Basketball (v789): `update_ovr_bb.py`.
- `.github/workflows/overalls.yml` rebuilds automatically after every data workflow plus weekly; `tools/ovr/health.py` writes `ovr/health.json` and blocks publishing on hard problems.
- Playoff divisions are read from `PO_DEFS` in the app code through `tools/appsrc.py` (`read_app()`), since v993 the source is app.html + css/ + js/.
