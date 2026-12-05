---
name: social-posts
description: Make Instagram/TikTok carousels from the app's real stats.
---

# Social posts
- `python3 tools/social/make_posts.py [out_dir]`: 1080x1350 PNG carousel from real football stats (top 100 by season fantasy points plus last week's best). Needs playwright + chrome and fonts Anton + Barlow Condensed (`FONT_DIR`, default /tmp/fonts). Numbers come only from `stats.js`; no source credit on slides.
- Read its docstring first. Output goes to `social_out/` (do not commit images).
- Captions: short, local, hype, name the school; always check names against the data. Never post anything publicly yourself: hand the files to the owner.
- Photos of minors: use stats and graphics only, no scraped photos.
