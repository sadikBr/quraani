"""The crown from above. usage: crown.py <name> <width px> <spp> <state: memo|all> [zoom]"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
name, W, spp, state = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; zoom = float(sys.argv[5]) if len(sys.argv) > 5 else 1
clear()
order = [1] + list(range(114, 1, -1)); GA = math.radians(137.50776)
gold = set(range(1, 115)) if state == 'all' else {1} | set(range(72, 115)) | {66}
M = Mesh(); tmax, tmin = math.log(TOTAL[2]), math.log(TOTAL[108]); tips = {}
for k, s in enumerate(order):
    x = (k + .6) / 114.6; size = (math.log(TOTAL[s]) - tmin) / (tmax - tmin); n = COUNT[s]
    R = .085 + 1.0 * x ** .60 * (.84 + .22 * size) if k else .088
    th = -k * GA + math.pi / 2 - math.radians(78.2);   # turned so that an-Naba looks down to its words
    dirh = np.array([math.cos(th), math.sin(th), 0]); z = np.array([0, 0, 1.])
    q = np.linspace(0, 1, 36)[:, None]
    h = .34 * (1 - x) ** 1.3                                   # younger fronds spring from higher up the heart
    path = dirh * (.008 + (R - .008) * q ** .95) + z * (h + R * (.50 * (1 - x) + .10) * (q - 1.05 * q ** 2.3) * 1.5)
    if state == 'memo' and s == 78: path[:, 2] += .22 * np.sin(np.pi * np.clip(q[:, 0] * .75 + .1, 0, 1)); path[:, :2] *= 1.10   # the one that asks for care comes forward
    T = nrm(np.gradient(path, axis=0)); side = np.cross(z, dirh); up = np.cross(T, side); up = np.where((up @ z)[:, None] < 0, -up, up)
    pairs = max((n + 1) // 2, 1); stalk = .30 if n < 12 else .24 + .24 * x; pair = R * (1 - stalk) / pairs
    L = (R * (.36 - .15 * x) + .018) * (1.15 if n < 12 else 1)
    care = np.zeros(n)
    if state == 'memo' and s == 78: care[30:40] = 1                        # page 583: an-Naba from 31, and the first of an-Nazi'at
    f = frond(M, path, up, lens_of(s), L, 1. if s in gold else 0., s, tone=care, width=float(np.clip(.34 * pair, .0028, .0120)), stalk=stalk, a0=60, a1=24, lift=24, droop=.30, fold=.95, r0=.0055, r1=.0016, m=6, jitter=1.6)
    tips[s] = (path[-1].tolist(), path[24].tolist()); 
    if s == 78: tips[s] = ((path[-1] * .55 + path[27] * .45).tolist(), path[-1].tolist())
leaf = mat('leaf', .11, 0, .42, Specular_IOR_Level=.62); au = mat('gold', .80, 1, .36)
M.build('crown', [leaf, au])
world(.30, .01); area((-2.6, 2.6, 1.5), (0, 0, .05), 1.1, 150); area((2.8, 1.0, .8), (0, 0, .1), .7, 34); area((.6, -2.6, 1.1), (0, 0, .1), .9, 26); area((0, 0, 5), (0, 0, 0), 1.4, 22)
camera((0, 0, 6), (0, 0, 0), ortho=2.34 / zoom)
frame(W, W); json.dump({s: project([p[0], p[1]]) for s, p in tips.items()}, open(f'{WORK}/{name}.json', 'w'))
passes(name, W, W, spp, keys=('lit', 'tone') if state == 'memo' else ('lit',), power=6)
if '--all-ids' in sys.argv: ids(f'{WORK}/{name}_sid.exr', W, W, 'sid'); ids(f'{WORK}/{name}_pos.exr', W, W, 'pos')
