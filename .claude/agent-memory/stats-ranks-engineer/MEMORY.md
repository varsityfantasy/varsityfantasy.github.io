# stats-ranks-engineer memory
- Players tab is the 5B t2 renderer (`listHTML` -> `t2Hero`/`t2Row`), not old `rowHTML`/`podiumHTML`; tags (T10/POTWT) only live in the old ones.
- `.t2-pw` is already the POTW aside class: grep any new t2-* class before using it (v974 collision).
- `myRanks` rank 0 = no value (no game last week / no overall); every display of `.rank` must handle 0 (`rkNone()`).
- Preview test: set `S.profiles[ME.uid]={name,school,pos,role:'player',sport:FG_SPORT}` then `#me` to get a rank card; `cardBlob(myRanks(meP()),meP())` gives the PNG.
