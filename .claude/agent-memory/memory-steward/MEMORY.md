# memory-steward lessons
- Two trees existed: ~/Downloads/.claude/agent-memory (where agents auto-write, harness index+file format) and ~/varsity/.claude/agent-memory (repo, Obsidian). Dec 8: Downloads lessons merged into the repo; replacing Downloads with a symlink needs owner approval (auto-mode blocked it). Until then fold Downloads lessons into the repo each tidy.
- Building from a git worktree used to re-point the owner's Obsidian "Agent memory" link at that worktree (it broke when the worktree was removed). make_vault.py --quiet now skips worktrees; run make_vault.py from ~/varsity to repair the link.
- Agent files say only what is special to that agent; shared working rules live once in TEAM.md "How every agent works".
- Repo style: lessons inline in MEMORY.md, 1-2 lines each; agent-written frontmatter files are fine but fold them in when tidying. Shared test traps go to team/testing.md, not each agent.
