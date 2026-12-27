import sys, time; from scene import *
ROWS = [74, 208, 342, 476, 610]; BH = 52; OFF = 60
def bandy(i): return ROWS[i] + OFF
def star_tool(R, K):
    """an eight-pointed star with a flower in it, one strike of the tool"""
    r = int(R * K + 3); y, x = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32) / K; a = R * math.cos(math.pi / 4); sq = lambda u, v: a - np.maximum(np.abs(u), np.abs(v)); c = math.sqrt(.5)
    d = np.maximum(sq(x, y), sq((x + y) * c, (x - y) * c)); rim = np.clip(1 - (np.abs(d - 1.5) / 1.25) ** 2, 0, 1) ** .5; ro = rosette(R * .52, 8, K); f = np.zeros_like(d); put(f, ro, r + .5, r + .5); rr = np.hypot(x, y)
    pts = np.zeros_like(d); 
    for i in range(8): t = math.pi / 8 + i * math.pi / 4; q = np.hypot(x - R * .69 * math.cos(t + math.pi / 8), y - R * .69 * math.sin(t + math.pi / 8)); pts = np.maximum(pts, np.sqrt(np.clip(1 - (q / 1.05) ** 2, 0, 1)) * .7)
    return np.maximum.reduce([np.where(d > .2, rim, 0), f, pts]).astype(np.float32)
def build(k, spp, name, gilt=1.):
    s = Scene(k=k, ss=2); s.skin(s.rect(-60, -60, 450, 960), base=1.)
    prog = [.62, .40, .85]; t0 = time.time()
    for i in range(3):
        y0 = bandy(i); y1 = y0 + BH; d = s.rect(-60, y0, 450, y1); ch = d > 0; xg = 390 * (1 - prog[i]); gx = np.where(s.X > xg, 1., 0.)
        s.z -= 1.1 * sm(d, 0, 2.2); s.line(np.where(s.X > -999, d, d), -2.6, .7, gold=gx); s.line(d, 2.6, .5, gold=gx)
        a = y0 + 4.4; b = y1 - 4.4; sc = b - a; clip = d > 3.9; shift = (390 - sc * round(390 / sc)) / 2
        if i == 0: segs = star12(67.5, 3, (-1, 10), (-1, 2)); M = np.array([[sc, 0, 195], [0, sc, (a + b) / 2]]); M[0, 2] -= 4 * sc; sw = 2.5; kw = dict(pearls=(1.6, 2.2, .46), flowers=4.4, fmax=6.5, petals=8)
        if i == 1: segs = stars8(int(390 / sc) + 3); M = np.array([[sc, 0, 195 - sc * 4.5], [0, sc, a]]); sw = 3.0; kw = dict(pearls=(1.8, 2.4, .5), flowers=4.4, fmax=7.5)
        if i == 2: segs, p = stars6(int(390 / sc / .866) + 3); M = np.array([[sc, 0, 195 - sc * p * 5], [0, sc, a]]); sw = 3.3; kw = dict(pearls=(2.0, 2.6, .55), flowers=4.4, fmax=7.5, petals=6)
        s.strapwork(segs, M, sw, clip, gilt_x=xg, rise=.75, amp=.5, pillow=.9, **kw)
    for i, (n, on) in enumerate(((7, 6), (4, 2))):
        cy = bandy(3 + i) + BH / 2
        for j in range(n): s.stamp(star_tool(26, s.K), 390 - 20 - 26 - j * 49.67, cy, gold=1. if j < on else 0., hgt=1.8)
    c = cartouche(s.H, s.W, 88 + s.pad, 36 + s.pad, 48, 24, 22, s.K); s.jewel(c, rim=2.2, lift=2.2)
    s.nav(2); print('built', round(time.time() - t0)); s.render(name, spp, dome=lamp)
if __name__ == '__main__': build(float(sys.argv[1]), int(sys.argv[2]), 'goals')
