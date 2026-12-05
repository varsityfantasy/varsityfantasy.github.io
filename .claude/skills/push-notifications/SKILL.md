---
name: push-notifications
description: Work on phone push notifications (currently turned off).
---

# Push
- `tools/push/` (send.mjs, plan.mjs, fakes.mjs, tests), workflow `.github/workflows/push.yml` is DISABLED (owner Nov 26): it failed every run because repo secrets (SUPABASE_URL, SUPABASE_SERVICE_KEY, VAPID keys) were never added, and each failure emailed the owner.
- To re-enable: owner adds the secrets, then run a dry run first (workflow_dispatch input `dry`). Never enable a schedule without a dry run.
- Notifications are a growth lever (win-back, game-day): design copy short, opt-in only, nothing that targets minors with marketing.
