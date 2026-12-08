# ui-designer memory
- CSS font shorthand with !important resets font-style: write `font:italic 800 18px/1.1 ...`, not a separate font-style (bit v968).
- `.pv` is the podium-value class (big display font); never reuse short class names without grepping first (privacy text bug, v968).
- Full-screen audit: /home/claude/theme-tools/audit.py pattern (create league via #new-name, finish draft with autoChoice, then visit hashes); tools/cleanup/shots.py covers tab states.
- Audit at 400px: tools/cleanup/shots.py works in WebKit (swap launch to p.webkit.launch()), ~15 min; it stretches the viewport to page height, so fixed sheets/modals land mid-page: shoot those with your own 400x860 script.
- Header Shop/Locker pills (.hdr-shop/.hdr-lkb) are hidden on purpose by css/16-nav.css:9; Shop and Locker are only reachable from Me rows, the Get tokens sheet and the tutorial.
- Minigame screens are restyled under `.mg-v2` (viewMini wraps every game screen; rules at end of css/18). Old global rules use !important on h3 size and chips: override with !important inside .mg-v2.
- Never symlink ~/varsity/.git into a copy to build previews: build_index writes .git/build_index_last.html and a later real build may 3-way merge stale code into sources. For a clean preview copy use its own `git init` + commit, then build_index --force.
- Preview builds (tools/preview/make_previews.py) already sign in as a WR at Bishop's, so Me-tab ranks render without faking; shoot cards with Playwright element screenshots + a PIL montage (cheap to review).
