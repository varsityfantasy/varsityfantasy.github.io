---
name: design-review
description: Review UI/screens for consistency and clarity before shipping visual changes.
---

# Design review
- First read the varsity-design skill: check the change against its tokens and its list of AI-made tells.
- Check: text size (owner declined a 12 px minimum: do not force it), tap target size (bigger targets declined for now), color consistency (cyan header buttons), card rarity visuals, empty states, small-phone width (390 px).
- Compare against screenshots from before the change (`tools/cleanup/shots.py` + `diff.py` for big changes).
- Output: a short list of concrete issues with screen names; no redesign unless asked. Declined ideas stay declined.
