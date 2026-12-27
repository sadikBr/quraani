"""Colours the grey renders for a theme and writes the pictures the pages use. usage: art.py <theme> [jobs…]"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from tone import *
OUT = WORK + '../assets/'; NIGHT['halo'] = '#0c2c4a'
def smooth(e): e = np.clip(e, 0, 1); return e * e * e * (e * (e * 6 - 15) + 10)
def ground(H, W, T, cy, amount=1.):
    """The page behind the picture: the theme's own colour, a breath lighter around the crown, and exactly the page's at top and bottom."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); y = y / W; x = x / W; a, b = lin(hexc(T['bg'])), lin(hexc(T['halo']))
    d = np.sqrt((x - .5) ** 2 + ((y - cy) * 1.05) ** 2); g = np.exp(-(d / .42) ** 2) * amount * smooth(y / .16) * smooth((H / W - y) / .22)
    return a + (b - a) * g[..., None]
def shut(L, y0, half):
    """Behind the scars of the stem there is wood, not sky."""
    H, w = L['a'].shape; k = w / 390; ys, xs = slice(int(y0 * k), H), slice(int((195 - half) * k), int((195 + half) * k)); a = L['a'][ys, xs]
    on = a > .6; idx = np.arange(a.shape[1])[None]; lo = np.where(on, idx, 10 ** 6).min(1)[:, None]; hi = np.where(on, idx, -1).max(1)[:, None]
    b = np.where((idx > lo) & (idx < hi), 1., a).astype(np.float32); gap = np.clip(b - a, 0, 1)          # only between its own two edges
    v = L['v'][ys, xs]; L['v'][ys, xs] = (v * a + .015 * gap) / np.maximum(b, 1e-3); L['a'][ys, xs] = b
    for key in ('lit', 'tone', 'glow'):
        if key in L: q = L[key][ys, xs]; L[key][ys, xs] = np.where(a > .5, q, cv2.dilate(q, np.ones((31, 31), np.uint8)) if key == 'lit' else 0)
def hero(t, name, cy, q=88, trunk=None, wood=None, **k):
    T = THEMES[t]; L = layers(name)
    for z in wood or (): shut(L, *z)
    if trunk:                                                   # the light falls away down the stem
        H, w = L['a'].shape; y = np.arange(H) / w * 390; x = np.abs(np.arange(w) / w * 390 - 195); L['a'] = L['a'] * (1 - smooth((y - trunk[0]) / (trunk[1] - trunk[0]))[:, None] * (1 - smooth((x - trunk[2]) / 14))[None])
    c, al = colour(L, T, hold=(1, 0), **k); H, w = al.shape; o = over(c, al, ground(H, w, T, cy))
    f = f'{name}-{t}.jpg'; save(OUT + f, o, q); print(f, os.path.getsize(OUT + f) // 1024, 'KB', o.shape)
def strip(t, name, q=88, top=0, **k):
    L = layers(name); c, al = colour(L, THEMES[t], **k)
    if top: e = smooth((np.arange(al.shape[0]) + .5) / (top * 3))[:, None]; al = al * e; c = c * e[..., None]
    f = f'{name}-{t}.webp'; save_alpha(OUT + f, c, al, q); print(f, os.path.getsize(OUT + f) // 1024, 'KB', al.shape)
JOBS = dict(today=lambda t: hero(t, 'today', .80, wood=((362, 14), (378, 27)), trunk=(362, 420, 30)), crown=lambda t: hero(t, 'crown', .5, care=True, kl=(1.3, 2.), kg=(1.7, 3.), bloom=.075), khatma=lambda t: hero(t, 'khatma', .75, wood=((386, 16), (398, 30)), kg=(1.25, 2.6), bloom=.07), sprigs=lambda t: strip(t, 'sprigs', hold=(1, 1), kg=(1.7, 3.), bloom=.03),
  branch=lambda t: [strip(t, n, hold=(0, 1), care=n == 'b_j30', top=16 if n in ('b_adhkar', 'b_j30') else 0) for n in ('b_adhkar', 'b_review', 'b_mulk', 'b_j30', 'b_j29', 'b_j28')], mark=lambda t: [strip(t, n, bloom=0) for n in ('mark', 'key_gold', 'key_blue')], strips=lambda t: [strip(t, n) for n in 'g_khatma g_review g_amma g_mulk g_kahf'.split()])
def boxes(names):
    """Where each frond begins and ends in its picture, so that the words above all keep the same distance."""
    import json; o = {}
    for n in names: a = layers(n)['a']; r = np.where((a > .25).sum(1) > 3)[0]; o[n] = [r[0] / a.shape[1] * 390, r[-1] / a.shape[1] * 390]
    json.dump(o, open(WORK + 'boxes.json', 'w')); print(o)
if __name__ == '__main__':
    for n in sys.argv[2:] or JOBS: JOBS[n](sys.argv[1])
    boxes('g_khatma g_review g_amma g_mulk g_kahf'.split())
