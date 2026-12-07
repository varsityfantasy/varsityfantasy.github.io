# Agent live feed (owner, Dec 5)

The owner's artifact "Varsity agent system" (slug `97967e95-ac01-441a-a011-fd3c2b1f094d`) shows agent work live. Report with the claude-artifacts `db_write` tool (find it with ToolSearch `db_write`), one set op, path `events/e<unix seconds>`, data `{kind, t, ts}` (ts = unix ms):
- task start: `kind:"task"`, `t:` the task in under 80 chars, `agents:["exact-agent-name",...]` (the ones you are sending). The page launches a rocket and the ships.
- big step or handoff (optional, max 3 per task): `kind:"step"`, `t`, `agent`.
- after the push: `kind:"done"`, `t:` the commit subject, `agent:"release-manager"`.

If the tool is missing or refuses (e.g. the other contributor, who does not own the page), skip silently: never block work on it, never mention it in chat.
