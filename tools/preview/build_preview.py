import re, base64, sys
root = sys.argv[1]; out = sys.argv[2]
def b64(p, mime):
    return f"data:{mime};base64," + base64.b64encode(open(f"{root}/{p}", 'rb').read()).decode()
sys.path.insert(0, f"{root}/tools"); import appsrc   # v993: inline the split css/ + js/ files (single-file previews)
html = appsrc.strip_markers(appsrc.read_app(root, sys.argv[3] if len(sys.argv)>3 else 'index.html'))
css = open(f"{root}/fonts.css", encoding='utf-8').read()
css = re.sub(r'url\(["\']?(?:\./)?(fonts/[^)"\']+\.woff2)["\']?\)', lambda m: f'url({b64(m.group(1), "font/woff2")})', css)
html = html.replace('<link rel="stylesheet" href="fonts.css">', '<style>' + css + '</style>')
html = html.replace('<link rel="stylesheet" href="cardfonts.css">', '<style id="edfonts">' + open(f"{root}/cardfonts.css", encoding='utf-8').read() + '</style>')
logo = b64('logo.png', 'image/png')
html = html.replace('src="logo.png"', f'src="{logo}"').replace("g.src='logo.png'", f"g.src='{logo}'")
for js in ('logos.js', 'games.js', 'stats.js', 'ovr.js'):
    src = open(f"{root}/{js}", encoding='utf-8').read().replace('</script', '<\\/script')
    if js == 'logos.js':   # logos are files in logos/ since the size cut; previews are single files, so put them back as data URLs
        src = re.sub(r'"(logos/[^"]+\.webp)"', lambda m: '"' + b64(m.group(1), 'image/webp') + '"', src)
    html = re.sub(r'<script src="' + re.escape(js) + r'"[^>]*></script>', lambda m: '<script>' + src + '</script>', html, count=1)
html = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>', '', html)
open(out, 'w', encoding='utf-8').write(html)
print(len(html))
