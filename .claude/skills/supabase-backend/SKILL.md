---
name: supabase-backend
description: Work on accounts, leagues, policies and SQL (Supabase) without risking user data.
---

# Backend
- Files: `tools/sql/*.sql` (admin pin login, league cap, security, push), `tools/functions/admin-pin-login`, `api/v1`. App talks to Supabase from js/03-auth-setup.js and others (`grep -ln "DB\." js/*.js`).
- Rules: never touch accounts or Supabase data from automated tasks; never post anything publicly; SQL changes are written as files for the OWNER to run, not run by Claude. Never put keys in the repo (publishable anon key already there is fine; service keys never).
- Privacy: many users are minors (13+ sign-up). Collect the minimum.
- Orphaned handlers `gschool` / `cupGo` exist: check before deleting.
