# stats-data-steward memory
- Fake player rows: one rule in tools/fake_players.py (JS mirror isFakeName in index.html: keep them in sync, parity-test with node). Publishers (merge.py, make_basketball.py, build_api.py) move fake rows to `teamx`, never delete their numbers: the Team stats tab sums player rows (Dec 7).
- Roster full name decides fakeness: box scores shorten 'Team Stats' to 'T. Stats'. Raw caches (data/players, data/rosters, tools/data/*.txt) keep raw rows on purpose.
- build_api.py is deterministic: rebuild to /tmp and diff against api/v1 to prove only intended rows changed (32 s). refresh_bb_rosters.py WRITES (no dry run): revert the txt if you only wanted to test.
