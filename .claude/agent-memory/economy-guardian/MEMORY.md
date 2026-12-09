# economy-guardian memory
- Referrals (v975): old refs (no v) = 500, first 25 counted among OLD refs only; v2 refs = 1,000 + Player + Team pack, no cap. Never change old-ref math (paid balances are derived, any change moves real balances).
- v980: v2 invite pack only in ref.sp's sport (legacy no-sp: profiles.joined, else fb; skip if opened in other sport via refOther). Each app sees only its own picks; read your own other-sport doc with SB.from('docs').eq('coll','picks'|'bb_picks') (other users' cannot be checked).
- Reward packs: derive the owed list from shared data and mark opened ids in inv.fr.<key> (per sport: picks vs bb_picks), like cupPrizes/refPacks. Stub SB in page.evaluate to test SB-only paths, then restore. Demo-preview traps: team/testing.md.
