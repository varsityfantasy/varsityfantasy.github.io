# economy-guardian memory
- Referrals (v975): old refs (no v) = 500, first 25 counted among OLD refs only; v2 refs = 1,000 + Player + Team pack, no cap. Never change old-ref math (paid balances are derived, any change moves real balances).
- Reward packs: derive the owed list from shared data and mark opened ids in inv.fr.<key> (per sport: picks vs bb_picks), like cupPrizes/refPacks. Demo preview testing: write test profiles with upsert (S.profiles gets replaced from the demo DB); `mustSetup` is a const, bypass with ME.email='x@admin.varsity.invalid'.
