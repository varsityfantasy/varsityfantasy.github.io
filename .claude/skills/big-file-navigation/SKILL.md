---
name: big-file-navigation
description: How to find things in Varsity without opening huge files (index.html 1.6 MB, stats.js, games.js, ovr.js, cardfonts.css, HISTORY.md, NOTES.md). Use before reading any code.
---

# Navigate cheaply (owner: credits are tight)
- FIRST open `docs/DOCMAP.md`: it says which doc/section/history line holds what, with the exact `sed -n` command. Read only that.
- NEVER cat/print/Read whole: index.html, basketball.html, stats.js, games.js, ovr.js, logos.js, cardfonts.css, docs/HISTORY.md, docs/NOTES.md.
- Find: `grep -n "name" index.html | cut -c1-200 | head -20`. Read a range: `sed -n 'a,bp' file | cut -c1-300`. Some lines are 32 KB (index.html ~1262): always cut.
- History: `grep -n "v9[0-9][0-9]\|keyword" docs/HISTORY.md | head`. Rules/background: `grep -n "^## " docs/NOTES.md` then read ONE section.
- Bowl: `tools/gridiron/varsity-bowl.html` (3,600 lines): grep function names, read ~20-40 lines.
- Start of any session: read CLAUDE.md and docs/HANDOVER.md only.
- Test once. Short replies.
