# ui-designer memory
- CSS font shorthand with !important resets font-style: write `font:italic 800 18px/1.1 ...`, not a separate font-style (bit v968).
- Full-screen audit: create league via #new-name, finish draft with autoChoice, then visit hashes; tools/cleanup/shots.py covers tab states.
- Audit at 400px: shots.py works in WebKit (swap launch to p.webkit.launch()), ~15 min; it stretches the viewport to page height, so fixed sheets/modals land mid-page: shoot those with your own 400x860 script.
- Minigame screens are restyled under `.mg-v2` (viewMini wraps every game screen; rules in css/19-minigames-shop-polish.css). Old global rules use !important on h3 size and chips: override with !important inside .mg-v2.
- Shoot cards with Playwright element screenshots + a PIL montage (cheap to review).
