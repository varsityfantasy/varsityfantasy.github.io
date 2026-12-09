# stats-ranks-engineer memory
- Players tab is the 5B t2 renderer (`listHTML` -> `t2Hero`/`t2Row`), not old `rowHTML`/`podiumHTML`; tags (T10/POTWT) only live in the old ones.
- `myRanks` rank 0 = no value (no game last week / no overall); every display of `.rank` must handle 0 (`rkNone()`).
- Preview test: set `S.profiles[ME.uid]={name,school,pos,role:'player',sport:FG_SPORT}` then `#me` to get a rank card; `cardBlob(myRanks(meP()),meP())` gives the PNG. Deep Stats: inject sbOverall(HOME_SEC) HTML rather than trusting the visible view.
- Owner (Dec 8): 8-man football teams stay off Stats and Deep Stats (detect with sb8Mark/SB8 in js/25, no name lists); Cooling off skips players whose last game was 0, still exactly 5.
