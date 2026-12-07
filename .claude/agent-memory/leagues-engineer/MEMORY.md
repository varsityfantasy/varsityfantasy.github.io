# leagues-engineer lessons
- GAMES lists real weekly games: a starter whose school has no game in week w should project 0 (proj() alone still projects them). Basketball weeks have 2-3 games per school.
- Fantasy home check: sum of compact-lineup "pts" rows must equal lineupWeek(g.id,ME.uid,CURW()) and the gold scoreboard number (tested via Playwright, Dec 6).
- index.html has bare global CSS on .rk/.pt (grid-area), .sl, .nm: prefix new class names (the draft room uses dx-*) or grids break.
- Demo previews hold render() during the intro: in Playwright set sessionStorage vs-intro=1 with add_init_script before goto.
- Draft room (step 2) is #dx, mounted by dxMount() at the end of render(); league + mock share dxModel(). Queue = localStorage vs-dq:<uid>:<lg|mk>:<id>.
- v972: league page = header + tabs (UI.lgTab matchup|lineup|standings|league); New league = steps inside one #create-form (data-step 1/2, UI.cl state), invite screen via UI.lgNew={k:'g'|'pk',id}.
