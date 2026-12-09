# locker-shop-engineer lessons
- Header (owner, Dec 8): Shop + Locker are round icon buttons beside the token chip on every tab (css/16-nav.css), gold .hdr-dot = free pack / Locker waiting. At <=419px the logo drops so the tab title fits; re-measure .mast-ttl scrollWidth vs clientWidth at 375 if anything is added to the header.
- Shop/Locker pages (owner, Dec 8, v1005): masthead names them (TAB_TTL in js/37), no visible page title (h2 sr-only), (i) right of "< Me" in .hd-row; Shop gift/invite/ad = one .sh-free card; Locker stats = slim .lk-prog bar, no tokens. New Me sub-pages follow this.
- Invite card (refBanner, .inv6) sits right under the Me profile card and owns the screen's gold button; rank-card Save steps down to outline via .me5:has(.inv6).
- Legacy free Rookie pack (fr.st) is labelled "Free Rookie pack" so only the pick-a-team pack is called Welcome pack; goShop opens #shop.
