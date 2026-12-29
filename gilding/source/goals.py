"""The goals' boards: a ring of the thirty ajza' in the pattern of the goal's kind, and, for a surah one returns to, its title frame over the days."""
import sys, scene_p; from scene_p import *
import month as Mo
W, TOP, FOOT = 390, 60, 342; CX, CY, RI, RO, RR = Mo.CX, Mo.CY, Mo.RI, Mo.RO, Mo.RR
def grid8(n, m): s = math.tan(22.5 * D) / 2; return clean([g for i in range(-n, n) for j in range(-m, m) for g in star(ngon((i + .5, j + .5), 8, .5, 0), 67.5 * D, 2) + star(ngon((i, j), 4, s, math.pi / 4), 67.5 * D, 1)])
def grid6(n, m):
    a = .5 * math.cos(math.pi / 6); return clean([g for j in range(-m, m + 1) for i in range(-n, n + 1) for g in star(ngon((i * 2 * a + (j % 2) * a, j * .75), 6, a, 0), 60 * D, 1)])
def plate(gold, sw_, segs, S, off, clip_of, extra, name, spp, k, **kw):
    s = Scene(H0=386, k=k, ss=2); X, Y, K = s.X, s.Y, s.K; one = 1. if gold else 0.; full = np.full_like(X, one); xg = -1e9 if gold else 1e9
    s.skin(s.rect(-60, -60, 450, FOOT)); d = s.rect(0, TOP, W, FOOT); F = 15.; inside = d > F + .8; field, free = clip_of(s, inside); s.gr = np.where((d > 0) & ~inside, .15, s.gr); s.z -= np.where(inside & ~free, .3, 0)
    M = np.array([[S, 0, CX + off[0] * S], [0, S, CY + off[1] * S]]); s.strapwork(segs, M, sw_, field, gilt_x=xg, **kw); extra(s, d, inside, full, one)
    horiz = np.abs(Y - (TOP + FOOT) / 2) / (FOOT - TOP) > np.abs(X - CX) / W; u = np.where(horiz, np.abs(X - CX), Y - TOP)
    s.rope(d, u, 4.6, 11.6, 7.6, gold=full, hgt=.65); s.line(d, 2.6, .55, gold=full); s.line(d, F, .6, gold=full); mid = 8.1; base = float(np.median(s.z[(d > 3.4) & (d < 4.2)]))
    for bx, by in [(mid, TOP + mid), (W - mid, TOP + mid), (mid, FOOT - mid), (W - mid, FOOT - mid)]:
        q = np.hypot(X - bx, Y - by) < 7.2; s.z = np.where(q, base, s.z); s.g[q] = 0; s.stamp(rosette(6.6, 8, K), bx, by, one, 1.5)
    s.render(name, spp, dome=lambda x, y: -12 * ((x - 195) / 195) ** 2 - 6 * ((y - 210) / 300) ** 2)
def ring(kind, gold, k=3., spp=24, name=None):
    def clip_of(s, inside): r = np.hypot(s.X - CX, s.Y - CY); return inside & (r > RO + 1.4), r < RI
    def extra(s, d, inside, full, one):
        X, Y, K = s.X, s.Y, s.K; r = np.hypot(X - CX, Y - CY); ch = (r > RI) & (r < RO); s.gr = np.where(ch, .5, s.gr); base = float(np.median(s.z[(d > 9) & (d < 11)])); s.z = np.where(ch, base - .5 * sm(np.minimum(r - RI, RO - r), 0, 2.), s.z)
        for c in (RI, RO): s.line(np.where(inside, c + 5 - r, -99), 5, 1.5, gold=full, hgt=1.5)
        s.line(RI - r, 4.2, .45, gold=full)
        for i in range(30): x, y = Mo.place(i); s.rosette_mark(x, y, RR, 0, hgt=2.0); q = np.hypot(X - x, Y - y) < RR + .8; s.g[q] = 0
    P = dict(khatma=(3.4, star12(67.5, 3, (-3, 4), (-3, 4)), 104., (-.5, -.5), dict(rise=.8, pillow=.9, pearls=(2., 2.6, .54), flowers=6., fmax=9.6, petals=12)),
             revision=(3.2, grid8(7, 6), 47., (0, 0), dict(rise=.8, pillow=.9, pearls=(1.7, 2.3, .5), flowers=4.6, fmax=8., petals=8)),
             memorization=(3.3, grid6(8, 9), 54., (0, 0), dict(rise=.8, pillow=.9, pearls=(1.9, 2.5, .54), flowers=4.8, fmax=8., petals=6)))[kind]
    plate(gold, P[0], P[1], P[2], P[3], clip_of, extra, name or f'p_{kind}_' + 'bg'[gold], spp, k, **P[4])
FRAME = (195, 143, 106, 44, 42); LINE = 211
def surah(gold, k=3., spp=24, name=None):
    def of(s): fx, fy, a, e, b = FRAME; c = cartouche(s.H, s.W, fx + s.pad, fy + s.pad, a, e, b, s.K); return c, s.Y - LINE
    def clip_of(s, inside): c, r = of(s); return inside & (c < -5.4) & (r < -1.2), (c > 0) | (r > 0)
    def extra(s, d, inside, full, one):
        c, r = of(s); s.z += np.where(c > 0, .9 * sm(c, 0, 2.4), 0); s.gr = np.where((c > 0) | (r > 0), .8, s.gr)
        for q, w, h in ((-c, 1.7, 1.7),): s.line(np.where(inside, q + 5, -99), 6.8, w, gold=full, hgt=h)
        s.line(c, 4.2, .55, gold=full); s.line(c, 6.6, .4, gold=full); rr = np.where(inside, r + 5, -99); s.line(rr, 5, .8, gold=full, hgt=.8); s.line(rr, 8, .4, gold=full)
    plate(gold, 3.3, plait_grid(), 34., (0, .12), clip_of, extra, name or 'p_surah_' + 'bg'[gold], spp, k, rise=.8, pillow=.9, pearls=None, flowers=3.8, fmax=5., petals=8)
def plait_grid():
    """squares set in squares, corner to corner: the pattern that returns to where it set out"""
    seg = []
    for i in range(-9, 9):
        for j in range(-8, 8): seg += star(ngon((i + .5, j + .5), 4, .5, 0), 67.5 * D, 1)
    return clean(seg)
if __name__ == '__main__':
    a = sys.argv; kind = a[1]; g = int(a[2]); kw = dict(k=float(a[3]), spp=int(a[4])); kw.update(name=a[5]) if len(a) > 5 else None
    surah(g, **kw) if kind == 'surah' else ring(kind, g, **kw)
