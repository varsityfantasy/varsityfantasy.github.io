---
name: onboarding-tutorial
description: Work on sign-up, the tutorial and first-time user flow.
---

# Onboarding
- Functions: `tutNeed`, `tpTutMaybe`, `tpPromoMaybe`, `TUT`. Sign-up has a 13+ box. Signed-out visitors only see sign-in on the real site (previews run in demo mode).
- Test with `python3 tools/preview/make_newuser_preview.py /tmp/nu` (fake Supabase, "Fill demo answers").
- First-pack screen must explain that cards feed My Team in the Bowl.
- Declined ideas (do not do without asking): intro shown once ever, hiding Admin sign in, bigger tap targets.
- Goal is growth: every extra tap before the first pack costs users. Measure by counting taps from sign-up to first card.
