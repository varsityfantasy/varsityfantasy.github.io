---
name: varsity-design
description: Varsity's visual identity and the rules that keep screens from looking AI-made or templated. Use before designing or restyling any screen, card, modal, share image, Bowl HUD, social post or marketing page, and when reviewing a visual change.
---

# Varsity design guide

Varsity is a fantasy app for San Diego high school sports. It should feel like **Friday night under the stadium lights**: a dark night sky, a gold scoreboard and condensed type you'd see on a jersey. Every visual choice should come from that world (stadiums, jerseys, scoreboards, trading cards, the local school), not from generic app templates.

## The tokens (already in css/02-base.css and css/01-head.css: reuse them, never invent new ones)
- Night: `--bg #050C1A`, surfaces `--surface #0B1730`, `--surface2 #0F1E3B`, `--tint #142748`, lines `--line #1A2D52`
- Text: `--ink #EEF3FB`, secondary `--muted #93A3BF`
- Gold (scoreboard, main actions, wins): `--accent #FFC23D` with `--accent-ink #1E1400`
- Electric blue (selection, live, links): `#2F6BFF` / `--bar #3D7BFF`
- Up and down: `--pos #3DDC97`, `--neg #FF6B6B`
- Position colors (cards, rosters, Bowl): QB `--qb #FF8A4C`, RB `--rb #35D0B5`, WR `--wr #6FA8FF`, TE `--te #C690FF`, DEF `--df #9AA8BF`
- Type: display `--f-display` (Barlow Condensed, 800 to 900, uppercase, can go italic for headlines), body `--f-body` (Jost 400 to 600). No other families. Card fonts live in cardfonts.css (never open it).
- The site is always dark. Do not add a light theme.
- Find any token with `grep -n "\-\-accent\|--f-display" css/*.css | cut -c1-200`.

## What makes it look like Varsity
1. **One loud thing per screen.** Usually a score, a rank, a player card or a big gold number. Everything around it stays quiet: muted text, thin lines, no extra glows.
2. **Real content, real names.** Use actual schools, players and scores from the data, never "Player Name" or lorem ipsum. A screen is judged with real data in it.
3. **Jersey type.** Condensed uppercase is for things that shout (scores, ranks, buttons, card names). Body text and explanations stay in Jost, sentence case.
4. **Gold means "do this" or "you won".** Gold goes on one primary action per screen and on wins and records. Blue means selected, live or a link. Don't use gold for decoration.
5. **Cards are trading cards, not SaaS tiles.** Rarity, position color and school logo carry the design. Plain info boxes don't need card chrome.
6. **Motion answers the player.** A pack opening, a score ticking up or a rank changing earns an animation. Nothing slides in or pulses just because the page loaded. Respect `prefers-reduced-motion`.

## AI-made tells to avoid (check every change against this list)
- Rows of identical rounded boxes with the same soft shadow, each one a heading plus a sentence.
- A gradient wash or glow added only to fill space.
- A small tracked-out label above every heading, or "A · B · C" meta lines on everything.
- Highlighting one word of a headline in a different color or italic.
- Numbered markers (01, 02, 03) on things that aren't actually steps.
- Emoji as icons, or "→" stuck on the end of button text.
- Vague or salesy copy ("Unlock your potential!"). Write like a coach: short, plain, specific. "Pick your 5 starters before Friday 7pm."
- Generic stock layouts: a big centered headline, three feature boxes, then a call to action.

## Copy rules
- Sentence case for body and explanations, plain verbs, no filler. Buttons say exactly what happens ("Open pack", "Save lineup"), and the result uses the same word ("Lineup saved").
- Errors say what went wrong and how to fix it, with no apologies. Empty screens tell the player what to do next.

## Hard limits (owner decisions, see CLAUDE.md "Rules to keep")
- Don't force a 12 px minimum text size or bigger tap targets: both were declined.
- No real-money prices, "Coming soon" purchase buttons or gambling language.
- Pack card backs never glow. Epic and better cards get the full-screen reveal.
- Test at 390 px wide (small phones) and on the generated basketball.html after `python3 tools/make_basketball.py`.

## Before you ship a visual change
1. Write the plan in 3 lines: the one loud thing, which tokens you use, what you removed.
2. Check the plan against the tells list above. If any part is a default you'd use on any app, change it and say why.
3. Build it, take a before and after screenshot (Playwright at 390x844 and 1280x800) and look at them yourself.
4. Take one thing away before you finish. If the screen still works without it, leave it out.
