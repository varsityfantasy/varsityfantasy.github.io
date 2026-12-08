# cards-engineer memory
- 'Player' cards: check with tools/cards/owned_scan.py (real app code in previews), not by key lookup: pc:<uid> profile cards break when the profile starts matching a roster player (fixed v983 by cardAlias). Fix at the source (bb_id_alias.json / bb_gone_extra.json), never in users' saved cards.
- Basketball ids before v852 (Nov 30) were list positions: to learn who an old id was, read old basketball.html builds (git fetch --shallow-since) at the date the card was opened (inv.pd / sp2 timestamps).
- tools/data/card_ids.json is append-only; make_basketball keeps lost bb ids (alias or gone), health.py flags lost ids of both sports.
- Packs open only in the Locker (owner Dec 8): Shop buys go to inv.own {'type|how':n} (tokens spent at buy, pkTrack at open); lkPackSrc lists every openable source, lkShelf draws it. New pack sources must be added to lkPackSrc + lkPacksWaiting. Inv saves deep-merge, so zero counts, never delete keys.
