# leagues-engineer memory
- index.html has bare global CSS on .rk/.pt (grid-area), .sl, .nm: prefix new class names (the draft room uses dx-*) or grids break.
- Demo previews hold render() during the intro: in Playwright set sessionStorage vs-intro=1 with add_init_script before goto.
- Draft room (step 2) is #dx, mounted by dxMount() at the end of render(); league + mock share dxModel(). Queue = localStorage vs-dq:<uid>:<lg|mk>:<id>.
