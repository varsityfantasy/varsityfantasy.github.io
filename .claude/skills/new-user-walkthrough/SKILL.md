---
name: new-user-walkthrough
description: Play the app as a brand-new visitor and flag confusing or broken spots (sign-up, first pack, Locker, daily tasks, first Bowl game).
---

# New-user walkthrough
1. `python3 tools/preview/make_newuser_preview.py /tmp/nu` builds `varsity-*-newuser.html`: the real sign-up flow with a fake in-memory Supabase ("Fill demo answers" button). Use `python3 tools/preview/make_previews.py /tmp/p` for the normal demo previews.
2. Drive with Playwright (`/usr/bin/google-chrome --no-sandbox`, mobile viewport 390x844): sign up (13+ box), first pack, Locker, Welcome pack, Me tab starter rewards (only undone ones show), daily tasks (share rank card is first), first Bowl game.
3. For each screen note: what a stranger would not understand, dead ends, text under 12px, errors in console.
4. The first-pack screen must explain that cards feed My Team in the Bowl.
5. Report max 10 findings, ranked. Declined ideas (CLAUDE.md "Rules to keep") are not findings.
