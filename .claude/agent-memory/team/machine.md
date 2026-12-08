# Owner's Mac (team lessons)
- Node is installed (v26, /usr/local/bin/node, Dec 7): `python3 tools/preview/check_syntax.py` and `node tools/cleanup/jsdead.js` work. No Homebrew.
- jsdead.js needs acorn + acorn-walk in tools/cleanup/node_modules (local only, git-ignored). If missing: `cd tools/cleanup && npm install --no-save acorn acorn-walk`.
