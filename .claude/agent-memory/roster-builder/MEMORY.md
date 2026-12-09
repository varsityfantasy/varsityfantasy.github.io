# roster-builder lessons
- Bowl runs applyTeam() before the app's init message (demo pool), so never prune/write CFG.lu inside curLineup(); filter only the return value (Dec 7 lost-lineup bug).
- Repro of the embed: serve ~/varsity, fake the parent page via page.route, post {vb:'init',pool} on 'ready'; run python -u with set_default_timeout.
