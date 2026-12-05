---
name: bug-triage
description: Debug a reported Varsity bug fast and cheaply.
---

# Bug triage
1. Restate the bug in one line. Find the feature in the map (`/big-file-navigation`; Bowl skills list function names).
2. Reproduce in Playwright (Bowl: `tools/gridiron/qa/base.py`; app: previews). If you cannot reproduce, say so and ask for the exact steps once.
3. Find the cause with grep and 20-line reads, not file dumps. State cause in one sentence before editing.
4. Fix minimal; test the fix AND the neighbors (the hidden connections in the map).
5. Ship with `/ship-release`. Reply in 1-2 sentences: cause and fix.
