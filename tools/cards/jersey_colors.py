"""Jersey colours for the prop cards (owner Dec 13: "take the team colours from the logo, as exact as possible").
For each San Diego logo (logos/*.webp via logos.js): drops transparent and anti-aliased edge pixels, groups the flat
pixels into colours (Lab k-means), and takes the exact median colour of the biggest groups.
main = the biggest coloured (non white/black/grey) group; if the logo is mostly black with one accent, main = black.
second = the next clearly different colour (coloured first, then white or black).
Writes the JER_COL line between the markers in js/20b-props-jersey.js and a swatch sheet to check by eye:
  python3 tools/cards/jersey_colors.py [--sheet out.png]"""
import re, os, sys, json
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

def groups(path, k=7):
    im = np.asarray(Image.open(path).convert('RGBA').resize((128, 128), Image.LANCZOS)).astype(float)
    rgb, a = im[..., :3], im[..., 3]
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

hexc = lambda c: '#%02x%02x%02x' % tuple(int(round(v)) for v in c)

def pick(G):
    col = [g for g in G if g['kind'] == 'c']
    blk = [g for g in G if g['kind'] == 'k']
    wht = [g for g in G if g['kind'] == 'w']
    if not col:
        if blk: return [hexc(blk[0]['rgb']), '#ffffff']
        return None
    main = col[0]
    if blk and blk[0]['n'] > main['n'] * 2.2: main = blk[0]          # mostly-black logo with an accent
    rest = [g for g in col + blk + wht if g is not main and np.linalg.norm(g['lab'] - main['lab']) > 28]
    sec = next((g for g in rest if g['kind'] == 'c'), None) or next((g for g in rest if g['n'] > 0), None)
    return [hexc(main['rgb']), hexc(sec['rgb']) if sec else '#ffffff']

def main():
    s = open(os.path.join(ROOT, 'logos.js')).read()
    logos = dict(re.findall(r'"([^"]+)":"(logos/[^"]+)"', s))
    res, sheet = {}, []
    for name, p in sorted(logos.items()):
        fp = os.path.join(ROOT, p)
        if not os.path.exists(fp): continue
        G = groups(fp); c = pick(G)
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
