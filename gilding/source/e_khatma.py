import sys, time; from scene import *; from a_today import clasp, hexes
BX0, BY0, BX1, BY1 = 47, 168, 343, 560
def build(k, spp, name='khatma'):
    s = Scene(k=k, ss=2); t0 = time.time(); K = s.K; X, Y = s.X, s.Y; board(s, s.rect(-60, -60, 450, 960), base=0., thick=1, seed=12)
    # lower board, the block of pages with its gilded edge, the ribbon, then the upper board
    s.skin(s.rect(BX0 + 1, BY0 + 6, BX1 + 1, BY1 + 19, 4), base=1., thick=3, r=2); blk = s.rect(BX0 + 5, BY0, BX1 - 3, BY1 + 14.5, 2); m = blk > 0; lines = .20 * blur(rnd(3).standard_normal((s.H, 1)).astype(np.float32) * np.ones((1, s.W), np.float32), .30 * K) * 3.2; s.z = np.where(m, 9 - np.clip((Y - BY1) / 14.5, 0, 1) * 4 + lines * np.clip(blk / 1, 0, 1), s.z); s.only(m, g=1., gr=0.); s.p[m] = 1
    ribbon(s, [(150, BY1 - 6), (150, BY1 + 8), (149, BY1 + 26), (156, BY1 + 52), (150, BY1 + 78)], 13)
    top = s.rect(BX0, BY0, BX1, BY1, 3.5); m = top > 0; s.z = np.where(m, 19 + 3 * edge_round(top, 3), s.z); s.only(m, al=.30, gr=1.); s.p[m] = 0; s.ro[m] = -1
    cx, cy = (BX0 + BX1) / 2, (BY0 + BY1) / 2; d = top - 5; F2 = 27.5; inner = d > F2 + .8; s.gr = np.where(m & ~inner, .15, s.gr); s.z += np.where((d > 0) & ~inner, .5, 0) - np.where(inner, .3, 0)
    iw = BX1 - BX0 - 10 - 2 * F2; S = iw / 2; R = 92; w = 7.; hx = lambda r, a0: np.minimum.reduce([r * math.cos(30 * D) - ((X - cx) * math.cos((a0 + 60 * i) * D) + (Y - cy) * math.sin((a0 + 60 * i) * D)) for i in range(6)])
    win = np.maximum(hx(R, 0), hx(R, 30)); field = inner & (win < -w / 2 - 1.6); s.strapwork(star12(67.5, 3, (-2, 3), (-3, 4)), np.array([[S, 0, cx], [0, S, cy]]), 3.6, field, rise=.8, pillow=.9, pearls=(2.1, 2.7, .55), flowers=6.2, fmax=10.5, petals=12)
    zone = inner & ~field; s.z += np.where(zone, .5, 0); s.strapwork(hexes(R), np.array([[1., 0, cx], [0, 1., cy]]), w, zone, rise=1., pillow=.2, pearls=None, flowers=None)
    r = np.hypot(X - cx, Y - cy)
    for i in range(30): a = 2 * math.pi * i / 30; b = np.sqrt(np.clip(1 - (np.hypot(X - cx - 66 * math.sin(a), Y - cy + 66 * math.cos(a)) / 3.1) ** 2, 0, 1)); s.z += 2.2 * b; s.g[b > 0] = 1; s.p[b > 0] = 1
    s.stamp(bloom(54, K), cx, cy, 1., 3.6); s.line(58.5 - r, 0, .6)
    hor = (np.minimum(Y - BY0, BY1 - Y) < np.minimum(X - BX0, BX1 - X)); s.rope(d, np.where(hor, X - cx, Y - cy), 11.5, 21, 9.5); s.line(d, 7.6, .7); s.line(d, 24.6, .5); s.line(d, F2, .7); mid = 21.25; base = float(np.median(s.z[(d > 9) & (d < 11)]))
    for bx in (BX0 + mid, BX1 - mid):
        for by in (BY0 + mid, BY1 - mid): q = np.hypot(X - bx, Y - by) < 8.2; s.z = np.where(q, base, s.z); s.g[q] = 0; s.stamp(rosette(7.6, 8, K), bx, by, 1., 1.6)
    clasp(s, 744, a=100); print('built', round(time.time() - t0)); s.render(name, spp, worn=.14, dome=lambda x, y: np.where((np.abs(x - 195) < 148) & (y > BY0) & (y < BY1), -7 * ((x - 195) / 148) ** 2 - 9 * ((y - cy) / 196) ** 2, 0))
if __name__ == '__main__': build(float(sys.argv[1]), int(sys.argv[2]))
