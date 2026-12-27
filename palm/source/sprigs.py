"""Talqin: five stages, five sprigs. Stage k has k pairs: the reciter's leaflet on the right, the listener's on the left. usage: sprigs.py <name> <W> <H> <spp>"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
name, W, H, spp = sys.argv[1], *map(int, sys.argv[2:5]); clear(); M = Mesh()
v = LET[78][:5] ** .5; ln = .80 + .20 * (v - v.min()) / (v.max() - v.min()); foot = {}; tops = {}
for k in range(1, 6):
    x = .80 - (k - 1) * .39; tall = .10 + .168 * k; q = np.linspace(0, 1, 50)[:, None]
    path = np.concatenate([x + .035 * np.sin(q * 2.6 + k) - .035 * math.sin(k), -.12 * q ** 2, tall * q], 1)
    pair = np.repeat(np.arange(k), 2); side = np.tile([1., 0.], k)
    lens = np.repeat(ln[:k], 2)
    f = frond(M, path, np.repeat(np.array([[0, -1., .1]]), 50, 0), lens, .372 + .008 * k, side, k, width=.0240, stalk=.22 if k > 1 else .42, a0=38, a1=25, lift=16, droop=.36, tone=1 - side, fold=.9, r0=.0085, r1=.004, m=20, jitter=0, sharp=.95, taper=1.05, side0=1,
              env=lambda s: 1 - .26 * s, grav=(0, -.3, -1), bud=True)
    foot[k] = [x, 0, 0]; tops[k] = path[-1].tolist()
leaf = mat('leaf', .11, 0, .42, Specular_IOR_Level=.62); au = mat('gold', .80, 1, .34); M.build('sprigs', [leaf, au])
world(.30, .02); area((2.6, -1.9, 2.4), (0, 0, .4), 1.2, 170); area((-2.8, -1.2, 1.8), (0, 0, .4), .8, 90); area((.6, -1.2, -2.0), (0, 0, .4), .9, 16); area((0, 2.8, 2.0), (0, 0, .5), 1.2, 70)
u = 2.0; zmid = u * H / W / 2 - .06
camera((0, -7, zmid + .3), (0, 0, zmid), ortho=u); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'
frame(W, H); json.dump(dict(foot={k: project([p])[0] for k, p in foot.items()}, tops={k: project([p])[0] for k, p in tops.items()}), open(f'{WORK}/{name}.json', 'w'))
passes(name, W, H, spp, keys=('lit', 'tone'))
