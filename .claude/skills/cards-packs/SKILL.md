---
name: cards-packs
description: Work on player cards, packs and reveals in the Varsity app.
---

# Cards and packs (js/ + css/: find files in docs/CODEMAP.md: grep these)
- Pack reveals: `packShow`, `packShow1`, `packShow0`; waiting packs `lkPacksWaiting`; card stats `pkStat`, `pcStats`; players `pByKey`, `goneByKey`; logos `logoFor` (aliases).
- Rules: pack card backs never glow; Epic+ cards get the full-screen reveal. First-pack screen must tell people cards feed My Team in the Bowl.
- "Player"/old-design cards mean the player is missing from the roster map: check `goneByKey` and `bb_gone_extra.json` (see `/data-audit`).
- Card fonts live in cardfonts.css (250 KB): never open. Card school colors: `tools/cards/school_colors.py`.
- After changes run make_basketball (cards are shared) and test a pack open in a preview. Ship with `/ship-release`.
