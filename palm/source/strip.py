"""Single fronds lying across the page, one leaflet for each thing counted. usage: strip.py <scale> <spp> [names…]"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
K, spp, want = float(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
def L78(): return np.r_[lens_of(78), lens_of(79)]
def pages(a, b):                                     # letters on each page
    r = ROWS; return np.array([r[r[:, 2] == p][:, 5].sum() for p in range(a, b + 1)], float)
def hizb():                                          # letters in each quarter, by hizb
    return np.array([ROWS[(ROWS[:, 4] - 1) // 4 == h][:, 5].sum() for h in range(60)], float)
rel = lambda v, lo=.62: lo + (1 - lo) * (v - v.min()) / max(v.max() - v.min(), 1)
#        name          leaflets                      gold  w    h   bend  lift of the tip
SPEC = dict(
  g_khatma =(rel(hizb()),                              37, 390, 104,  .05,  1),
  g_review =(L78(),                                    34, 390, 104,  .05, -1),
  g_amma   =(rel(pages(582, 604))[::-1],               20, 390, 104,  .05,  1),
  g_mulk   =(np.array([.94, 1, .97, 1, .95, .98, .92]), 6, 390, 104,  .05, -1),
  g_kahf   =(np.array([.96, 1, .98, .94]),              2, 390, 104,  .05,  1),
  m_adhkar =(np.linspace(.9, 1, 23),                   23, 104, 44,  .12,  1),
  m_review =(L78(),                                    34, 104, 44,  .12,  1),
  m_mulk   =(lens_of(67),                               0, 104, 44,  .12,  1),
  m_days   =(np.linspace(.9, 1, 12),                   12, 60,  30,  .12,  1),
)
for name, (ln, gold, w, h, bend, sg) in SPEC.items():
    if want and name not in want: continue
    clear(); M = Mesh(); n = len(ln); u = w / 195; big = w > 200
    x0, x1 = (u / 2 + .06, -u / 2 + float(np.interp(n, [4, 7, 23], [.42, .34, .16]))) if big else (u / 2 - .02, -u / 2 + .10); q = np.linspace(0, 1, 60)[:, None]
    H = h / 195; y0 = -H * .16 * sg
    path = np.concatenate([x0 + (x1 - x0) * q, y0 + sg * bend * u * .55 * np.sin(np.pi * (.04 + .66 * q)) - 0 * q - (0 if sg > 0 else -.02) - .0, .10 * np.sin(np.pi * q * .9)], 1)
    path[:, 1] -= (path[:, 1].max() + path[:, 1].min()) / 2
    pairs = max(n / 2, 1); stalk = .13 if big else .10; pair = u * (1 - stalk) / pairs
    L = float(np.interp(n, [4, 7, 12, 23, 60, 85], [.52, .45, .36, .315, .275, .262])) if big else H * float(np.interp(n, [12, 23, 30, 85], [.78, .72, .72, .70]))
    a0 = float(np.interp(n, [4, 7, 12, 23, 60], [18, 22, 34, 42, 50])); a1 = float(np.interp(n, [4, 7, 23, 60], [9, 11, 17, 19]))
    lit = np.zeros(n); lit[:gold] = 1
    frond(M, path, np.repeat(np.array([[0, 0, 1.]]), 60, 0), ln, L, lit, 5, width=float(min(.25 * pair, .044 * L)) if n > 12 else .054 * L, stalk=stalk, a0=a0, a1=a1, lift=22, droop=.34, fold=.95, r0=.0088 if big else .0065, r1=.0028, m=20 if n < 12 else 9, jitter=1.2,
          sharp=.80 if n < 30 else .62, taper=1.0 if n < 30 else .80, env=lambda s: (.60 + .40 * np.sin(np.pi * np.clip(.2 + s * .62, 0, 1))) * (1 - .30 * s ** 3))
    leaf = mat('leaf', .11, 0, .42, Specular_IOR_Level=.62); au = mat('gold', .80, 1, .34); M.build(name, [leaf, au])
    world(.30, .01); area((-1.6, 2.6, 1.3), (0, 0, .05), 1.1, 130); area((2.8, 1.0, .8), (0, 0, .05), .7, 26); area((.6, -2.6, 1.1), (0, 0, .05), .9, 22); area((0, 0, 5), (0, 0, 0), 1.4, 22)
    camera((0, 0, 6), (0, 0, 0), ortho=u); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'
    passes(name, int(w * K), int(h * K), spp, gold=0 < gold < n)
