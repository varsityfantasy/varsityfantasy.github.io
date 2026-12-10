"""v1038 alert look: iPhone lock screen vs Android shade, with real school logos and buttons. Run with ~/.cache/varsity-venv/bin/python."""
import pathlib, html
from playwright.sync_api import sync_playwright
D = pathlib.Path(__file__).parent; R = D.parents[2]
L = lambda s: (R/'logos'/s).as_uri()
APP = (D/'icon.png').as_uri()
N = [  # title, body, logo or None, button, time
 ("Draft in 1 hour","Hoop Dreams drafts at 7:00 pm. Open Varsity for the countdown.",None,"Open draft","now"),
 ("Game day: La Jolla vs Westview","Tip-off 7:00 pm, at home.","la-jolla.webp","See scores","2m"),
 ("La Jolla wins 57-55","Final vs Westview.","la-jolla.webp","See scores","1h"),
 ("Marcus Lee: 41.3 fantasy pts","28 pts, 9 reb, 4 ast for La Jolla vs Westview.","la-jolla.webp","See scores","1h"),
 ("Cathedral Catholic: your pick won","Final: Cathedral Catholic 64, Torrey Pines 51.","cathedral-catholic.webp","Make picks","2h"),
 ("Trade offer","Jake sent you a trade in Hoop Dreams.",None,"Review trade","3h"),
]
base = "*{box-sizing:border-box;margin:0}body{width:390px;height:844px;font-family:-apple-system,'Helvetica Neue',Roboto,sans-serif;color:#fff;overflow:hidden}"
ios = base + """body{background:radial-gradient(120% 60% at 30% 10%,#23407a 0%,#0b1730 45%,#050c1a 100%)}
.top{text-align:center;padding-top:58px}.d{font-size:19px;font-weight:600;opacity:.9}.t{font-size:92px;font-weight:700;letter-spacing:-2px;line-height:1}
.l{position:absolute;left:10px;right:10px;bottom:70px;display:flex;flex-direction:column;gap:8px}
.n{display:flex;gap:10px;padding:11px 13px;border-radius:22px;background:rgba(40,52,78,.62)}.n img{width:38px;height:38px;border-radius:9px}
.b{flex:1;min-width:0}.h{display:flex;justify-content:space-between;font-size:15px}.h b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:8px}.h span{opacity:.55;font-size:13.5px}.x{font-size:15px;line-height:1.28;opacity:.95}
.tag{position:absolute;top:14px;width:100%;text-align:center;font-size:12px;opacity:.55}"""
andr = base + """body{background:#0e1116}.sb{display:flex;justify-content:space-between;padding:14px 22px 6px;font-size:14px;opacity:.9}.sb svg{vertical-align:-2px}
.tag{text-align:center;font-size:12px;opacity:.55;padding:6px 0 12px}.l{padding:0 10px;display:flex;flex-direction:column;gap:3px}
.n{background:#1f242c;padding:12px 14px;border-radius:6px}.n:first-child{border-radius:22px 22px 6px 6px}.n:last-child{border-radius:6px 6px 22px 22px}
.h{display:flex;align-items:center;gap:6px;font-size:12px;opacity:.75}.h i{width:16px;height:16px;border-radius:50%;background:#FFC23D;display:grid;place-items:center}
.r{display:flex;gap:12px;margin-top:6px}.r .b{flex:1;min-width:0}.r b{font-size:15px;font-weight:600;display:block}.x{font-size:14px;opacity:.8;line-height:1.3;margin-top:2px}
.r img{width:44px;height:44px;border-radius:50%;background:#fff;object-fit:contain;padding:3px}.a{margin-top:10px;font-size:14px;font-weight:600;color:#9ec3ff}"""
img = lambda lg: f'<img src="{L(lg)}">' if lg else ''
V = '<svg width="10" height="10" viewBox="0 0 96 96"><path d="M14 16h20l14 42 14-42h20L58 82H38z" fill="#1E1400"/></svg>'
with sync_playwright() as pw:
    b = pw.webkit.launch(); pg = b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
    rows = "".join(f'<div class="n"><img src="{APP}"><div class="b"><div class="h"><b>{html.escape(t)}</b><span>{w if w=="now" else w+" ago"}</span></div><div class="x">{html.escape(x)}</div></div></div>' for t,x,lg,btn,w in N)
    (D/'v2-ios.html').write_text(f'<meta charset="utf-8"><style>{ios}</style><div class="tag">iPhone: app icon only, no buttons (Apple limit)</div><div class="top"><div class="d">Friday, January 16</div><div class="t">6:02</div></div><div class="l">{rows}</div>')
    rows = "".join(f'<div class="n"><div class="h"><i>{V}</i>Varsity · {w}</div><div class="r"><div class="b"><b>{html.escape(t)}</b><div class="x">{html.escape(x)}</div></div>{img(lg)}</div><div class="a">{btn}</div></div>' for t,x,lg,btn,w in N)
    (D/'v2-android.html').write_text(f'<meta charset="utf-8"><style>{andr}</style><div class="sb"><span>6:02</span><span>{V.replace("1E1400","fff")} 5G 82%</span></div><div class="tag">Android: school logo, gold V badge, a button on each</div><div class="l">{rows}</div>')
    for n in ("v2-ios","v2-android"):
        pg.goto((D/f"{n}.html").as_uri()); pg.wait_for_timeout(200); pg.screenshot(path=str(D/f"{n}.png"))
    b.close()
print("ok")
