# Team lessons (index, all agents read this)

## How every agent works
- CLAUDE.md holds the owner's rules. Your own MEMORY.md loads by itself. Read the `team/` topic files below that fit the job; working in another agent's area (docs/ROUTING.md), read its MEMORY.md too.
- Find code in `docs/CODEMAP.md` and docs in `docs/DOCMAP.md`; open only that file or section. Never open big files whole (skill big-file-navigation).
- Do only the job you were given. If a decision is missing, ask through whoever sent you. Don't ship unless told: report back, release-manager ships.
- Final report: max 5 lines (what changed, what you tested, risks).
- When done, save only durable lessons (an owner correction, a trap that bit you, a fix that worked): 1-2 lines each, no session logs. Delete lessons that are no longer true. Did the same manual steps twice? Use the skillify skill.
- The repo is public: no names, emails, logins or private details in any memory file.

## Topic files (lessons more than one agent needs)
- `team/code.md`: where code lives, load order, the basketball build, deleting unused code, class-name collisions. Read for any code change.
- `team/shipping.md`: tools/ship.sh, worktrees, the collaborator, what GitHub refuses. Read before committing or shipping.
- `team/testing.md`: Playwright on this Mac, ports, mocking Supabase, demo-preview traps, the pixel check. Read before testing in a browser.
- `team/machine.md`: what is (not) installed on the owner's Mac. Read before running tools.

New lesson: the right topic file, or a new `team/<topic>.md` plus a line here. Owner rules go in CLAUDE.md, agent-only lessons in `<agent>/MEMORY.md`. memory-steward keeps every file under ~30 lines. The owner reads and edits these in Obsidian: never undo his edits.
