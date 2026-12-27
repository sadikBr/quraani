import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
W = int(sys.argv[1]); spp = int(sys.argv[2])
clear()
order = [1] + list(range(114, 1, -1))     # the opening in the heart, then from the last surah outwards to al-Baqarah
gold = set([1]) | set(range(78, 115)) | set(range(72, 78)) | {66}
M = Mesh(); GA = math.radians(137.50776)
tmax = math.log(TOTAL[2]); tmin = math.log(TOTAL[108])
for k, s in enumerate(order):
    x = (k + .6) / 114.6; size = (math.log(TOTAL[s]) - tmin) / (tmax - tmin)
    R = .055 + 1.0 * x ** .62 * (.86 + .22 * size) if k else .075
    th = -k * GA + math.pi / 2
    el = math.radians(78 - 74 * x ** .55)                    # the young stand up, the old lie open
    dirh = np.array([math.cos(th), math.sin(th), 0]); z = np.array([0, 0, 1.])
    q = np.linspace(0, 1, 36)[:, None]
    # leaves the heart rising and bends out under its own weight; ends at R
    rise = math.tan(el) * R * .55
    path = dirh * (.012 + (R - .012) * q ** .92) + z * (rise * (q - .9 * q ** 2.2) * 1.2 + .22 * (1 - x) * (1 - .3 * q))
    T = nrm(np.gradient(path, axis=0)); side = np.cross(z, dirh); up = np.cross(T, side)
    up = np.where((up @ z)[:, None] < 0, -up, up)
    n = COUNT[s]; ln = lens_of(s)
    L = R * (.34 - .12 * x) * (1.25 if n < 12 else 1) + .02
    pair = R * .9 / max((n + 1) // 2, 1)
    frond(M, path, up, ln, L, 1. if s in gold else 0., s, width=min(.0145, max(.42 * pair, .0032)) , stalk=.25 + .2 * x, a0=62, a1=22, lift=20, droop=.28, fold=.6, r0=.0065, r1=.0018, m=6, jitter=2)
leaf = mat('leaf', .16, 0, .38, Coat_Weight=.3); au = mat('gold', .78, 1, .27)
M.build('crown', [leaf, au])
world(.5, .02); area((-2.2, 2.4, 2.6), (0, 0, 0), 1.6, 160); area((2.6, -1.2, 1.4), (0, 0, 0), 1.0, 40); area((0, 0, 4), (0, 0, 0), .8, 18)
camera((0, 0, 6), (0, 0, 0), ortho=2.3)
render(WORK + '/crown_t.exr', W, W, spp); ids(WORK + '/crown_t_lit.exr', W, W, 'lit')
