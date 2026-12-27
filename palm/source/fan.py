"""The palm from the front: the mushaf read from right to left; al-Kahf, its middle, stands upright.
usage: fan.py <name> <W> <H> <spp> <surah> <ayah> [units across]   everything before that ayah is gold."""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
name, W, H, spp, S, A = sys.argv[1], *map(int, sys.argv[2:7]); across = float(sys.argv[7]) if len(sys.argv) > 7 else 1.92
clear()
M = Mesh(); tot = sum(TOTAL.values()); cum = 0; tmax, tmin = math.log(TOTAL[2]), math.log(TOTAL[108]); marks = {}
CEN = {}
for s in range(1, 115): CEN[s] = (cum + TOTAL[s] / 2) / tot; cum += TOTAL[s]
half = CEN[18]
def arc(phi, bend, R, lean, dep0, k=56, pw=1.25):
    q = np.linspace(0, 1, k); a = phi - np.sign(math.cos(phi)) * bend * q ** pw
    step = np.stack([np.cos(a), -lean * q, np.sin(a)], -1); p = np.cumsum(step, 0) / k * R; p[:, 1] += dep0; return p
for s in range(1, 115):
    n = COUNT[s]; size = (math.log(TOTAL[s]) - tmin) / (tmax - tmin); c = CEN[s]
    if s < 18: phi = 17 + 68 * (c / half) ** .95
    elif s <= 50: phi = 97 + 66 * ((c - half) / (CEN[50] - half))
    elif s <= 77: phi = 100 + 56 * ((s - 51) / 26)
    else: phi = 6 + 168 * ((s - 78) * .618 % 1)
    if s == 1: phi = 58
    R = .98 + .50 * size ** 1.6 + .10 * ((s * 3) % 5 - 2) / 2 if s <= 50 else .56 + .40 * size if s <= 77 else .15 + .22 * size
    if s == 1: R = .24
    if s == S or (S > 114 and s == 18): phi, R = 91.0, 1.48
    phi = math.radians(phi); bend = math.radians(9 + 42 * abs(math.cos(phi)) ** .9)
    if s == S or (S > 114 and s == 18): bend = math.radians(15)
    if s > 77: bend *= .55
    dep0 = (.10 - .30 * ((s * 5) % 8) / 8) if s <= 50 else (-.26 - .16 * ((s * 3) % 7) / 7) if s <= 77 else -.52 - .12 * (1 - size)
    if s == S or (S > 114 and s == 18): dep0 = -.46
    path = arc(phi, bend, R, .30 + .15 * math.sin(s * 1.7) + (.35 if s > 77 or s == 1 else 0), dep0)
    T = nrm(np.gradient(path, axis=0)); up = np.array([-.35 * math.cos(phi) * -1 * 0, -1., .30])
    pairs = max((n + 1) // 2, 1); stalk = .24 if s <= 50 else .3; pair = R * (1 - stalk) / pairs; lit = np.zeros(n)
    if s < S: lit[:] = 1
    if s == S: lit[:A] = 1
    f = frond(M, path, np.repeat(up[None], len(path), 0), lens_of(s), R * ((.170 if s != S else .185) if s <= 50 else .24 if s <= 77 else .30) + .02, lit, s, width=float(np.clip(.27 * pair, .0028, .0115)), stalk=stalk, a0=58, a1=20, lift=22, droop=.34,
              fold=.9, r0=.0085 if s == S else .0065, r1=.002, m=7, jitter=1.6, grav=(0, -.25, -1), tone=1. if s == S else 0.)
    if s == S: marks = dict(at=f['mid'][A - 1].tolist(), base=f['p0'][A - 1].tolist(), tip=path[-1].tolist(), end=f['tip'][A - 1].tolist())
leaf = mat('leaf', .11, 0, .42, Specular_IOR_Level=.62); au = mat('gold', .80, 1, .36)
full = S > 114; trunk(M, y=-.06, depth=.70 if not full else 1.3, lit=1. if full else 0., fade=(9, 10)); M.build('fan', [leaf, au, bark() if not full else goldbark()])
world(.24, .01); area((-2.6, -1.7, 3.1), (0, 0, .5), 1.1, 170); area((2.8, -.9, 1.6), (0, 0, .5), .7, 40); area((.6, -1.2, -2.0), (0, 0, .5), .9, 20); area((0, -5, .9), (0, 0, .6), 1.4, 9); area((-2.4, 2.4, 1.6), (-.4, 0, .6), 1.0, 230); area((.6, 2.8, 2.6), (0, 0, .8), 1.0, 90)
zmid = across * H / W / 2 - (float(sys.argv[8]) if len(sys.argv) > 8 else .468)
camera((0, -7, zmid + .5), (0, 0, zmid), ortho=across * max(1, H / W), up='Y')
frame(W, H); json.dump({k: project([p])[0] for k, p in marks.items()} | dict(root=project([[0, 0, 0]])[0]), open(f'{WORK}/{name}.json', 'w'))
passes(name, W, H, spp, keys=('lit', 'tone') if S < 115 else ('lit',), gold=S < 115)
