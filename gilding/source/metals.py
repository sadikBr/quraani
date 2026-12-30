"""The gold of the pieces turned to other metals: the same leaf under the same light, its tones laid along silver's or rose gold's. Writes `silver/` and `copper/` beside the gold ones, and the table that finds them."""
import os, re, sys, numpy as np; from PIL import Image
D = '/home/claude/quraani/assets/gilding/'; OUT = '/home/claude/quraani/src/components/gilding/metal-pictures.ts'
hexes = lambda *a: np.array([[int(x[i:i + 2], 16) for i in (0, 2, 4)] for x in a], float)
# by the brightness of the gold: its shadow, its body, its lights
AT = np.array([0, .16, .36, .56, .74, .9, 1.])
TONES = dict(silver=hexes('0B0E12', '333B45', '6E7986', 'A3AEBA', 'D3DAE1', 'F6F9FC', 'FFFFFF'), copper=hexes('180704', '55210F', '9A4B2D', 'CC7B58', 'EFAC90', 'FFE0D0', 'FFF6F0'))
GOLD = re.compile(r'^(?!theme-|card-).*-gold(-\d+)?\.webp$|^(seal-full|rope|star|khatam|ring|gold-star|flower|bloom)\.webp$|^misbaha-(gold|bead)\.webp$|^month-(moon|day)\.webp$|^rosette-\d+\.webp$|-(fixed|edges)\.webp$')
# the chest's frame is gold wire among mother-of-pearl and dark wood, a board's gold lies among its shadows: only what is as yellow as gold is turned
INLAID = re.compile(r'^(chest-frame|card-square)\.webp$')
def turn(a, tones):
    v = (a[..., :3] / 255.) @ np.array([.34, .5, .16]); v = np.clip(v / .93, 0, 1); return np.stack([np.interp(v, AT, tones[:, c]) for c in range(3)], -1)
def main(q=74):
    names = sorted(n for n in os.listdir(D) if GOLD.search(n) or INLAID.search(n)); total = 0
    for m, tones in TONES.items():
        os.makedirs(D + m, exist_ok=True)
        for f in os.listdir(D + m): os.remove(D + m + '/' + f)
        for n in names:
            im = Image.open(D + n).convert('RGBA'); w, h = im.size; im = im.resize((max(1, round(w * .82)), max(1, round(h * .82))), Image.LANCZOS) if w * h > 9000 else im; a = np.asarray(im).astype(float); c = turn(a, tones)
            if INLAID.search(n): rgb = a[..., :3]; hi, lo = rgb.max(2), rgb.min(2); w = np.clip(((hi - lo) / np.maximum(hi, 1) - .3) / .22, 0, 1) * (rgb[..., 0] >= rgb[..., 1] - 4) * (rgb[..., 1] > rgb[..., 2]); w = w[..., None]; c = c * w + rgb * (1 - w)
            o = np.dstack([c, a[..., 3]]).round().astype(np.uint8)
            Image.fromarray(o, 'RGBA').save(D + m + '/' + n, quality=q, alpha_quality=70, method=6, exact=True); total += os.path.getsize(D + m + '/' + n)
    rows = ''.join(f"  [require('@/assets/gilding/{n}'), {{ silver: require('@/assets/gilding/silver/{n}'), copper: require('@/assets/gilding/copper/{n}') }}],\n" for n in names)
    open(OUT, 'w').write("import type { ImageProps } from 'expo-image';\n\ntype Source = ImageProps['source'];\n/** The pictures of gold leaf, and the same in silver and in rose gold. Written by `gilding/source/metals.py` in the `design-library` branch. */\nexport const metalPictures = new Map<Source, { silver: Source; copper: Source }>([\n" + rows + ']);\n')
    print(len(names), total // 1024, 'KB')
if __name__ == '__main__': main()
