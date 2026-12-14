"""Jersey colours for the prop cards (owner Dec 13: "take the team colours from the logo, as exact as possible").
For each San Diego logo (logos/*.webp via logos.js): drops transparent and anti-aliased edge pixels, groups the flat
pixels into colours (Lab k-means), and takes the exact median colour of the biggest groups.
main = the biggest coloured (non white/black/grey) group; black only when true black is over half of the logo itself (background removed).
A black / grey main from a line-art logo gives way to the school's MaxPreps colour (SCH_COL) when that is a real colour (El Capitan gold).
second = the next clearly different colour (coloured first, then white or black).
Writes the JER_COL line between the markers in js/20b-props-jersey.js and a swatch sheet to check by eye:
  python3 tools/cards/jersey_colors.py [--sheet out.png]"""
import re, os, sys, json, colorsys
import numpy as np
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')

def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]])
    xyz = c @ M.T / np.array([.95047, 1., 1.08883])
    f = np.where(xyz > .008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)

def logo_mask(rgb, a, tol=40):
    """Pixels that belong to the logo itself (owner Dec 13: the background never counts): transparent pixels and the solid
    area connected to the image border in the border's own colour are background."""
    H, W = a.shape
    bg = a < 128
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])[np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]) >= 128]
    if len(edge) > W:                                   # opaque border: flood-fill its main colour from the edges
        vals, cnt = np.unique((edge // 16).astype(int), axis=0, return_counts=True)
        ref = vals[cnt.argmax()] * 16 + 8
        near = (np.abs(rgb - ref).sum(2) < tol * 3) & ~bg
        seen = np.zeros_like(near); st = [(y, x) for y in range(H) for x in (0, W - 1)] + [(y, x) for x in range(W) for y in (0, H - 1)]
        while st:
            y, x = st.pop()
            if 0 <= y < H and 0 <= x < W and near[y, x] and not seen[y, x]:
                seen[y, x] = True; st += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
        bg = bg | seen
    return ~bg

def black_share(path):
    im = np.asarray(Image.open(path).convert('RGBA').resize((128, 128), Image.LANCZOS)).astype(int)
    px = im[..., :3][logo_mask(im[..., :3], im[..., 3])]
    if not len(px): return 0
    mx, mn = px.max(1), px.min(1)
    return ((mx < 45) & (mx - mn < 20)).sum() / len(px)

def groups(path, k=7):
    im = np.asarray(Image.open(path).convert('RGBA').resize((128, 128), Image.LANCZOS)).astype(float)
    rgb, a = im[..., :3], im[..., 3]
    a = np.where(logo_mask(rgb, a), a, 0)
    d = np.zeros(a.shape)                               # edge test: colour jump to any 4-neighbour
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        d = np.maximum(d, np.abs(rgb - np.roll(np.roll(rgb, dy, 0), dx, 1)).sum(2))
    keep = (a > 250) & (d < 60)
    px = rgb[keep]
    if len(px) < 50: return []
    L = lab(px)
    rng = np.random.default_rng(1)
    C = L[rng.choice(len(L), k, replace=False)]
    for _ in range(25):
        lab_i = np.argmin(((L[:, None] - C[None]) ** 2).sum(2), 1)
        C = np.array([L[lab_i == j].mean(0) if (lab_i == j).any() else C[j] for j in range(k)])
    out = []
    for j in range(k):
        m = lab_i == j
        if m.sum() < len(px) * .02: continue
        col = np.median(px[m], 0)
        Lj, aj, bj = C[j]; ch = (aj * aj + bj * bj) ** .5
        kind = 'c' if ch > 14 else ('w' if Lj > 80 else 'k' if Lj < 22 else 'g')
        out.append({'rgb': col, 'lab': C[j], 'n': int(m.sum()), 'kind': kind})
    out.sort(key=lambda g: -g['n'])
    merged = []                                          # join near-duplicate groups
    for g in out:
        t = next((h for h in merged if np.linalg.norm(h['lab'] - g['lab']) < 12), None)
        if t: t['n'] += g['n']
        else: merged.append(g)
    return sorted(merged, key=lambda g: -g['n'])

# owner Dec 13: these teams' main colour (hue range in degrees), when the logo's pixel count says otherwise
OWNER_MAIN = {'Helix': (90, 170), 'Cathedral Catholic': (340, 15)}

hexc = lambda c: '#%02x%02x%02x' % tuple(int(round(v)) for v in c)

def pick(G, bshare=0):
    col = [g for g in G if g['kind'] == 'c']
    blk = [g for g in G if g['kind'] == 'k']
    wht = [g for g in G if g['kind'] == 'w']
    if not col:
        if blk: return [hexc(blk[0]['rgb']), '#ffffff']
        return None
    main = next((g for g in col if g['lab'][0] < 82), col[0])      # a pale tint (skin, cream) is never the main colour if a real one exists
    if blk and bshare > .5: main = blk[0]          # owner Dec 13: black only when true black is most of the logo itself
    rest = [g for g in col + blk + wht if g is not main and np.linalg.norm(g['lab'] - main['lab']) > 28]
    sec = next((g for g in rest if g['kind'] == 'c'), None) or next((g for g in rest if g['n'] > 0), None)
    return [hexc(main['rgb']), hexc(sec['rgb']) if sec else '#ffffff']

def dark_plain(h):
    """black or grey: no real colour (low saturation) or almost no light"""
    _, sat, v = colorsys.rgb_to_hsv(*[int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return sat < .25 or v < .12

def main():
    MP = json.loads(re.search(r'const SCH_COL=(\{.*?\});', open(os.path.join(ROOT, 'js', '13-card-ovr-trade-portal.js')).read()).group(1))
    s = open(os.path.join(ROOT, 'logos.js')).read()
    logos = dict(re.findall(r'"([^"]+)":"(logos/[^"]+)"', s))
    res, sheet = {}, []
    for name, p in sorted(logos.items()):
        fp = os.path.join(ROOT, p)
        if not os.path.exists(fp): continue
        G = groups(fp); c = pick(G, black_share(fp))
        if name in OWNER_MAIN:                          # owner said the team's main colour: take that hue from the logo itself
            lo, hi = OWNER_MAIN[name]
            hit = [g for g in G if g['kind'] == 'c' and (lambda h: lo <= h <= hi or (lo > hi and (h >= lo or h <= hi)))(colorsys.rgb_to_hsv(*(g['rgb'] / 255))[0] * 360)]
            if hit: m = hexc(hit[0]['rgb']); c = [m, c[0] if c and c[0] != m and not c[0].startswith('#0') else (c[1] if c and c[1] != m else '#ffffff')]
        elif c and name in MP and dark_plain(c[0]) and not dark_plain(MP[name][0]):
            # owner Dec 13 ("El Capitan is a majority yellow school"): a black / grey result from a black line-art logo is ink, not the
            # school colour, so the school's MaxPreps colour (SCH_COL in js/13) is the main one; trim stays the logo's, never black on it
            L1 = lambda h: lab(np.array([[int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]], float))[0]
            m0, t = MP[name][0], c[1]
            if colorsys.rgb_to_hsv(*[int(t[i:i + 2], 16) / 255 for i in (1, 3, 5)])[2] < .2 or np.linalg.norm(L1(t) - L1(m0)) < 28:   # trim too close to the new main: the logo's black if it had one, else white
                t = c[0] if colorsys.rgb_to_hsv(*[int(c[0][i:i + 2], 16) / 255 for i in (1, 3, 5)])[2] < .2 else '#ffffff'
            c = [m0, t]
        if c: res[name] = c; sheet.append((name, fp, c))
    js = os.path.join(ROOT, 'js', '20b-props-jersey.js')
    t = open(js).read()
    line = 'const JER_COL=' + json.dumps(res, separators=(',', ':'), sort_keys=True) + ';'
    t2 = re.sub(r'/\*JER_COL\*/.*?/\*/JER_COL\*/', '/*JER_COL*/' + line + '/*/JER_COL*/', t, flags=re.S)
    if t2 == t and '/*JER_COL*/' not in t: sys.exit('markers /*JER_COL*/ ... /*/JER_COL*/ missing in js/20b-props-jersey.js')
    open(js, 'w').write(t2)
    print(len(res), 'schools')
    if '--sheet' in sys.argv:
        out = sys.argv[sys.argv.index('--sheet') + 1]; cols = 4; W, H = 300, 70
        img = Image.new('RGB', (cols * W, ((len(sheet) + cols - 1) // cols) * H), (11, 23, 48)); dr = ImageDraw.Draw(img)
        for i, (n, fp, c) in enumerate(sheet):
            x, y = (i % cols) * W, (i // cols) * H
            lg = Image.open(fp).convert('RGBA').resize((60, 60)); img.paste(lg, (x + 5, y + 5), lg)
            dr.rectangle([x + 70, y + 8, x + 120, y + 62], fill=c[0]); dr.rectangle([x + 124, y + 8, x + 150, y + 62], fill=c[1])
            dr.text((x + 156, y + 28), n[:20], fill=(230, 235, 245))
        img.save(out)

if __name__ == '__main__':
    main()
