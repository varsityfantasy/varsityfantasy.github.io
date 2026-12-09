"""Lock-screen mockups of every Varsity phone alert (Dec 9 2026). Run: ~/.cache/varsity-venv/bin/python tools/preview/notif/make.py"""
import pathlib, html
from playwright.sync_api import sync_playwright
D = pathlib.Path(__file__).parent
SCREENS = [
 ("Draft and league", "Friday, January 9", "6:02", [
  ("now","Draft in 1 hour","Hoop Dreams drafts at 7:00 pm. Open Varsity for the countdown."),
  ("1m ago","Your draft started","Hoop Dreams: the draft is live. Open Varsity to pick."),
  ("2m ago","You’re on the clock","Hoop Dreams, round 3. Make your pick."),
  ("8m ago","New team in Hoop Dreams","Maya joined. 8 teams so far."),
  ("12m ago","Mentioned in Hoop Dreams","Jake: @Tomas you’re not winning this year"),
  ("1h ago","Empty lineup spot","Hoop Dreams: 1 starter spot is empty. Fill before kickoff.")]),
 ("Trades, waivers, wagers, results", "Monday, January 12", "8:14", [
  ("now","Trade offer","Jake sent you a trade in Hoop Dreams."),
  ("3m ago","Trade accepted","Maya accepted your trade in Hoop Dreams."),
  ("5h ago","Waiver claim won","Hoop Dreams: you got Marcus Lee."),
  ("5h ago","Waiver claim lost","Hoop Dreams: Andre Cole went to another team."),
  ("1d ago","Wager offer","Jake offered a 100-token wager on week 10 in Hoop Dreams."),
  ("1d ago","You won","Week 9 in Hoop Dreams: you beat Jake, 112.4 to 98.1. You won the 100-token wager.")]),
 ("Your school and picks", "Friday, January 16", "3:30", [
  ("now","Game day","La Jolla hosts Westview at 7:00 pm."),
  ("2h ago","La Jolla wins","Final: La Jolla 57, Westview 55."),
  ("2h ago","Big game","Marcus Lee (La Jolla) put up 41.3 fantasy points vs Westview: 28 pts, 9 reb, 4 ast."),
  ("2h ago","Your pick won","La Jolla 57, Westview 55. You picked La Jolla."),
  ("1d ago","Player of the Week","Marcus Lee (La Jolla) is #1 for week 9 with 88.2 fantasy points."),
  ("1d ago","Up to #12","You moved up from #18 to #12 among San Diego PGs after week 9.")]),
 ("Cards, gifts and reminders", "Saturday, January 17", "4:00", [
  ("now","Free pack ready","Your free pack is waiting. Open it in the Shop."),
  ("20m ago","You were outbid","The top bid on a card you wanted is now 450 tokens. Bid again before it ends."),
  ("1h ago","Your card sold","It went for 600 tokens."),
  ("2h ago","Card trade offer","Jake wants to trade cards with you."),
  ("3h ago","Gift from Maya","Maya sent you 100 tokens. \"for the draft help\""),
  ("1d ago","Keep your streak","Play today to keep your 6-day streak.")]),
]
CSS = """*{box-sizing:border-box;margin:0}body{width:390px;height:844px;font-family:-apple-system,'SF Pro Text','Helvetica Neue',sans-serif;color:#fff;overflow:hidden;
background:radial-gradient(120% 60% at 30% 10%,#23407a 0%,#0b1730 45%,#050c1a 100%)}
.wrap{position:relative;height:100%;padding:0 10px}
.top{text-align:center;padding-top:62px}.date{font-size:19px;font-weight:600;opacity:.9}.time{font-size:96px;font-weight:700;letter-spacing:-2px;line-height:1;margin-top:2px;opacity:.95}
.list{position:absolute;left:10px;right:10px;bottom:84px;display:flex;flex-direction:column;gap:8px}
.n{display:flex;gap:10px;padding:11px 13px;border-radius:22px;background:rgba(40,52,78,.62);backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);box-shadow:0 1px 0 rgba(255,255,255,.06) inset}
.n img{width:38px;height:38px;border-radius:9px;flex:none;margin-top:1px}.b{flex:1;min-width:0}
.h{display:flex;justify-content:space-between;font-size:15px}.h b{font-weight:600}.h span{opacity:.55;font-size:13.5px}
.t{font-size:15px;line-height:1.28;opacity:.95;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.bar{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px;background:#fff;opacity:.9}
.tag{position:absolute;top:14px;left:0;right:0;text-align:center;font-size:12px;opacity:.5}"""
with sync_playwright() as pw:
    b = pw.webkit.launch(); pg = b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
    for i,(name,date,tm,ns) in enumerate(SCREENS,1):
        cards = "".join(f'<div class="n"><img src="icon.png"><div class="b"><div class="h"><b>{html.escape(t)}</b><span>{w}</span></div><div class="t">{html.escape(x)}</div></div></div>' for w,t,x in ns)
        f = D/f"lock{i}.html"; f.write_text(f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><div class="wrap"><div class="tag">{html.escape(name)}</div><div class="top"><div class="date">{date}</div><div class="time">{tm}</div></div><div class="list">{cards}</div><div class="bar"></div></div>')
        pg.goto(f.as_uri()); pg.wait_for_timeout(150); pg.screenshot(path=str(D/f"lock{i}.png"))
    b.close()
print("ok")
