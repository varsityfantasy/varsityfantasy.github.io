---
name: leagues-lineups
description: Work on leagues, weekly lineups and scoring in the Varsity app.
---

# Leagues and lineups (js/ + css/: find files in docs/CODEMAP.md)
- Functions: `lineupAt`, `lineupWeek`, `lineupProj`, `slotsFor`; league size is `g.size` (2-32, default 12; `lgCap`, enforced by `tools/sql/league_size.sql`).
- Scoring rules: two-way players score only the side of the card they are on. Defense: tackle 1.25, TFL 2, sack 3, INT 5, PBU 2, FF 4, FR 3, def TD 6.
- Leagues live in Supabase: never touch real user data from a script; schema changes go through `tools/sql/` files the owner runs.
- Test with demo preview; check both football and basketball builds.
