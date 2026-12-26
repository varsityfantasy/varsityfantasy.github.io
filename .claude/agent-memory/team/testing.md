# Testing (team lessons)
## Browser
- Playwright lives in ~/.cache/varsity-venv/bin/python3. Launch Chrome with executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' (bundled headless shell may be missing); WebKit is installed. Wait ~5 s before screenshots (basketball renders at ~3.4 s).
- Serve on a random high port: 8765/8766 are often held by other sessions' stale servers (old files). If a local server is blocked, open file://.../app.html.
- Mock Supabase with page.route('**/*supabase.co/**') (never hit prod); sync route handlers that sleep serialize ALL requests, so use async Playwright or an in-page fetch wrapper (add_init_script) for delays.
- inner_text is uppercased where CSS says so: match names case-insensitively. The #tut overlay (new-user preview) blocks clicks: remove it or click via JS.
- Pixel check for "nothing changed": tools/cleanup/shots.py on before + after previews, then diff2.py (~127 screens, noise-aware). Set CHROME to the path above; it needs ~15 min, and fixed sheets land mid-page (shoot those with your own 400x860 script).
- Other agents edit the tree mid-task: build the "before" from `git archive HEAD` or `git worktree` in scratchpad; never symlink ~/varsity/.git into a copy (build_index may later 3-way merge stale code).
## Demo previews (make_previews.py)
- Set sessionStorage vs-intro=1 with add_init_script before goto, or the intro holds render() and blocks taps.
- In-memory DB resets on reload: snapshot profiles+inv to localStorage, reload, re-upsert. S.settings/S.profiles are overwritten from the demo DB: change the week with upsert('config/settings',{week:n}), add profiles with upsert.
- Skip the setup gate (mustSetup is a const): ME.email to any address ending in `@admin.varsity.invalid`; wpTick/tutMaybe need ME.mode='live'. A cached vs-me profile needs ob>=OB_V.
- Previews sign in as a WR at Bishop's (Me ranks render). They do not bundle the Bowl (copy tools/gridiron/ next to them) and Deep Stats needs real fetches (serve the repo).
