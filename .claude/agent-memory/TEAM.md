# Team lessons (all agents)
Lessons that matter to more than one agent. One or two lines each; merge duplicates, delete what is no longer true. Agent-specific lessons go in `<agent>/MEMORY.md`. The owner reads and edits these in Obsidian (Varsity Maps vault, Memory folder).

- Code (v993): edit `app.html` + `css/*.css` + `js/*.js`; `index.html` and `basketball.html` are generated. Find code with `docs/CODEMAP.md` or `grep -n "function NAME" js/*.js`, then open only that file.
- Load order: code that runs at once may only use functions from the same or an earlier file (numbered order in app.html).
- make_basketball.py patches strings in the football code and asserts each match count: renaming or deleting code it patches (e.g. spreadFor) breaks the basketball build. Run it after any js/ change.
- Removing "unused" code: remove only what nothing outside the removed code still uses (vbKey was still used by vbCutPx). Prove it with the pixel check (tools/cleanup).
- A collaborator pushes several times a day, often to the big index.html: pull first; build_index.py folds their edits into the small files.
- Node is not installed on the owner's Mac: syntax-check JS in Chrome (or a bundled node), never assume `node` exists.
