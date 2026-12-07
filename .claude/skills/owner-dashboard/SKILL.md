---
name: owner-dashboard
description: Understand and extend Varsity's existing admin dashboard and owner_brief totals (sign-ups, active users, minutes, tabs, packs, errors, leagues). Use when the owner asks for stats about users or wants a new metric.
---

# Owner dashboard (already exists)
- In-app admin dashboard (js/34-admin-dashboard.js .. js/37-admin-render-router.js, see docs/CODEMAP.md; `DASH`, `dashLoad`, `admAll`): users, time on the app, sponsor videos, games, opened packs (`inv.pk`/`inv.ph`, v571). Terminal look (v526). Reads Supabase `docs` rows: `usage` collections `data/users/*` and `bb_data/users/*` (days, ses, ads, as, hr, ann).
- `tools/sql/owner_brief.sql`: read-only function `public.owner_brief(token)` returning totals only (no names/emails/ids): accounts_total, players vs fans, signups yesterday/today, active yesterday (football, basketball), minutes, app opens, sponsor videos, top tabs by minutes, Field Goal / Hoops daily players, 5 Card Draw hands, top errors, leagues, top schools by members. Needs a secret token (hash stored in `brief_keys`); admin emails excluded from every number.
- Rules: never touch or print real user data; SQL changes are files the OWNER runs in the Supabase editor; counts only, no personal data (many users are minors); admin accounts excluded.
- To add a metric: (1) check whether usage data already records it (grep `useOn`, the usage writer near line 11105), (2) if not, add the event counter in the app, (3) add it to owner_brief.sql / dashboard view, (4) test in demo mode (`ME.mode==='demo'` returns empty data), (5) ship with ship-release and tell the owner to re-run the SQL.
- Funnel ideas that need new counters: first pack opened, first Bowl game started/finished, day-1 and day-7 return, sign-up step abandon.
