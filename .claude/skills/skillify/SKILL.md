---
name: skillify
description: Turn the owner's workflow or request into a new or improved skill, agent or script. Use when the owner says "make a skill for X", "remember how to do X", or "/skillify"; and on your own when a task repeats (done 2+ times), the owner corrects how you work, or a job needed many manual steps.
---

# Skillify: make the team better at a repeated job

## 1. Find the workflow (cheap, no rereading whole chats)
- The owner's request in their own words, plus what you just did in this session (commands run, files touched, mistakes fixed).
- Recent history: `git log --oneline -30 --author="Zed Hornby"` and `tail -20 docs/HISTORY.md`.
- Lessons already written: `grep -ril "<topic>" .claude/agent-memory .claude/skills .claude/agents | head`.

## 2. Pick the right shape (smallest that works)
| The job is... | Make |
|---|---|
| A fixed list of commands | A script in `tools/` (like `tools/ship.sh`, `tools/preview/smoke.py`) plus one line in the matching skill that calls it |
| Steps + judgement for one area | A skill: `.claude/skills/<name>/SKILL.md` |
| A whole area someone should own (many files, own memory) | An agent: `.claude/agents/<name>.md`, and add it to `docs/ROUTING.md` and the TEAMS map in `tools/obsidian/make_vault.py` |
| One fact or owner preference | A memory line (agent memory or team/ file), not a skill |

**Before making anything new, check for overlap** (`ls .claude/skills .claude/agents`). If one covers most of it, improve that one instead. Never two skills for one job.

## 3. Write it
- Frontmatter: `name` (kebab-case) and `description` that says WHAT it does and WHEN to use it (the trigger words the owner actually uses).
- Body under ~60 lines: the exact commands, the order, the traps that bit us before (with version numbers), and the owner's hard rules that apply. Plain words, no filler.
- Point to files and scripts; never paste big code into a skill.
- If a step is mechanical, write the script first and make the skill call it.

## 4. Test it
- Run any new script once for real. For a skill, read it as a fresh session would: could it do the job from this file alone?

## 5. Install and record
1. Source of truth is `~/varsity/.claude/` (skills, agents, agent-memory). Copy to `~/Downloads/.claude/` too: `cp -R ~/varsity/.claude/skills/<name> ~/Downloads/.claude/skills/` (same for an agent file). Sessions run from Downloads read that copy.
2. If an agent should use it, add the skill name to that agent's `.md` file.
3. `python3 tools/obsidian/make_vault.py` so it shows in the owner's Obsidian.
4. Commit with a subject starting `Tooling:` (kept out of the Work summary), then pull and push. No version bump unless app files changed.
5. Tell the owner in one line: what you made and when it will be used.

## Rules
- Don't make a skill for a one-off task.
- Keep skills current: when a skill turns out wrong or a script replaces steps, fix the skill in the same change.
