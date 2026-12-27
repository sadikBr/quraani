"""Today's portion: three fronds on one hanging stem, a picture for each row; the pictures join. usage: branch.py <scale> <spp>"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
K, spp = float(sys.argv[1]), int(sys.argv[2]); w, h = 124, 60; u, H = w / 195, h / 195
rel = lambda v, lo=.7: lo + (1 - lo) * (v - v.min()) / max(v.max() - v.min(), 1)
def pages(a, b): return rel(np.array([ROWS[ROWS[:, 2] == p][:, 5].sum() for p in range(a, b + 1)], float))
#             leaflets                          gold  stem done, row, last row, leaflet that asks for care
ROW = dict(b_adhkar=(np.linspace(.92, 1, 23),     23, 1., 0, 2, None), b_review=(np.r_[lens_of(78), lens_of(79)], 34, .062, 1, 2, None), b_mulk=(lens_of(67), 0, 0., 2, 2, None),
           b_j30=(pages(582, 604),                23, 1., 0, 2, 1),    b_j29=(pages(562, 581)[::-1], 10, 1., 1, 2, None),              b_j28=(pages(542, 561)[::-1], 2, 1., 2, 2, None))
want = sys.argv[3:]
def tube(M, path, r, lit, seg=9):
    T = nrm(np.gradient(path, axis=0)); N = np.cross(T, [0, 0, 1.]); N = nrm(N); Bn = np.cross(T, N); a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    ring = path[:, None] + np.reshape(r, (-1, 1, 1)) * (np.cos(a)[None, :, None] * N[:, None] + np.sin(a)[None, :, None] * Bn[:, None]); i, k = np.meshgrid(np.arange(len(path) - 1), np.arange(seg), indexing='ij'); k2 = (k + 1) % seg
    F = np.stack([i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k], -1).reshape(-1, 4); M.add(ring, F, lit=np.repeat(np.broadcast_to(lit, len(path) - 1), seg), sid=0, pos=0., kind=1, tone=0.)
for name, (ln, gold, stem, i, lastrow, care) in ROW.items():
    if want and name not in want: continue
    clear(); M = Mesh(); n = len(ln); xs = u / 2 - .072; q = np.linspace(0, 1, 60)[:, None]
    # the frond leaves the stem downwards and opens to the left
    sway = lambda y: .015 * np.sin((y - i * H) * 2 * np.pi / (2.3 * H) + .5)                        # the stem bends a little, as one line through the rows
    a = np.radians(-122 - 74 * q[:, 0] ** .42 + 22 * q[:, 0] ** 2.4); st = np.stack([np.cos(a), np.sin(a), 0 * a], 1); R = u - .135
    path = np.cumsum(st, 0) / 60 * R; path[:, 0] += xs + sway(.062); path[:, 1] += .062; path[:, 2] = .06 * np.sin(np.pi * q[:, 0])
    pair = R * .86 / (n / 2); L = H * float(np.interp(n, [23, 30, 85], [.50, .50, .47])); lit = np.zeros(n); lit[:gold] = 1; tn = np.zeros(n)
    if care is not None: tn[care] = 1
    frond(M, path, np.repeat(np.array([[0, 0, 1.]]), 60, 0), ln, L, lit, 5, tone=tn, width=float(min(.30 * pair, .062 * L)), stalk=.17, a0=54, a1=24, lift=22, droop=.22, fold=.95, r0=.0052, r1=.0022, m=7, jitter=1.4, env=lambda s: (.60 + .40 * np.sin(np.pi * np.clip(.2 + s * .62, 0, 1))) * (1 - .30 * s ** 3))
    top, end = H / 2 + .02, (-H / 2 - .02 if i < lastrow else .062); yy = np.linspace(top, end, 40); thick = np.interp(yy - i * H, [-H * (lastrow + .3), H / 2], [.0044, .0092]) * (1 + .16 * np.exp(-((yy - .062) / .012) ** 2))
    done = stem if stem in (0., 1.) else (yy[:-1] > stem).astype(float)
    tube(M, np.stack([xs + sway(yy), yy, 0 * yy], 1), thick, done)
    leaf = mat('leaf', .11, 0, .42, Specular_IOR_Level=.62); au = mat('gold', .80, 1, .34); M.build(name, [leaf, au])
    world(.30, .01); area((-1.6, 2.6, 1.3), (0, 0, .05), 1.1, 130); area((2.8, 1.0, .8), (0, 0, .05), .7, 26); area((.6, -2.6, 1.1), (0, 0, .05), .9, 22); area((0, 0, 5), (0, 0, 0), 1.4, 22)
    camera((0, 0, 6), (0, 0, 0), ortho=u); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'; passes(name, int(w * K), int(h * K), spp, gold=0 < gold < n, keys=('lit', 'tone') if care is not None else ('lit',))
