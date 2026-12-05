---
name: tokens-economy
description: Work on tokens, wagers, referrals and prizes. Guardrails for anything money-like.
---

# Economy
- Functions: `tokRows`, `bkRank`, `bkPrizes`, `bkTokDue`, `refBonus`, `refBuild`.
- HARD RULES: tokens have no cash value; no real-money prices; no purchases; no gambling. Wagers are final once saved (no Remove); All in asks once to confirm. Pay-for-tokens was NOT built (v459).
- Many users are minors: do not add anything that looks like gambling or spending.
- Any new reward must be explained in-app and tested for double-grant (reload the page and re-check).
