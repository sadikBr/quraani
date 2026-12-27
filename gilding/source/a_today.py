import sys, time; from scene import *
TOP, SIDE, TIP = 60, 398, 462; F2 = 27.5; S = (390 - 2 * F2) / 3; CY = TOP + F2 + 1.5 * S; LIST = [580, 645, 710]
def hexes(R):
    """two hexagons laced through each other: a star of twelve"""
    seg = []
    for a0 in (0, 30):
        P = [R * np.array([math.cos((a0 + 60 * i) * D), math.sin((a0 + 60 * i) * D)]) for i in range(6)]; seg += [(P[i], P[(i + 1) % 6]) for i in range(6)]
    return seg
def frame(s, d, xg, u, c0=11.5, c1=21, gold_all=False):
    gr = np.where(s.X > xg, 1., 0.); s.rope(d, u, c0, c1, 9.5, gold=gr); s.line(d, 7.6, .7); s.line(d, 24.6, .5); s.line(d, F2, .7)
def cover(s, done, title, size=152):
    X, Y, K = s.X, s.Y, s.K; s.skin(s.poly([(-60, -60), (450, -60), (450, SIDE - 21.6), (195, TIP), (-60, SIDE - 21.6)]))
    d = s.poly([(0, TOP), (390, TOP), (390, SIDE), (195, TIP), (0, SIDE)]); inner = d > F2 + .8; xg = 390 * (1 - done); s.gr = np.where((d > 0) & ~inner, .15, s.gr)
    s.z += np.where((d > 0) & ~inner, .5, 0) - np.where(inner, .3, 0); R = 114; w = 7.2; hx = lambda r, a0: np.minimum.reduce([r * math.cos(30 * D) - ((X - 195) * math.cos((a0 + 60 * i) * D) + (Y - CY) * math.sin((a0 + 60 * i) * D)) for i in range(6)])
    win = np.maximum(hx(R, 0), hx(R, 30)); field = inner & (win < -w / 2 - 1.6)
    M = np.array([[S, 0, 195], [0, S, CY]]); s.strapwork(star12(67.5, 3, (-2, 3), (-2, 3)), M, 3.5, field, gilt_x=xg, rise=.8, pillow=.9, pearls=(2.1, 2.7, .55), flowers=6.2, fmax=10.5, petals=12)
    zone = inner & ~field; s.z += np.where(zone, .5, 0); s.strapwork(hexes(R), np.array([[1., 0, 195], [0, 1., CY]]), w, zone, gilt_x=xg, rise=1.0, pillow=.2, pearls=None, flowers=None)
    inn = np.minimum(hx(R, 0), hx(R, 30)); keep = zone & (np.abs(inn - w / 2 - 4.2) < 3); dh, dm = dots_along(s.H, s.W, np.where(inn > w / 2, (inn - w / 2) * K, 0).astype(np.float32), 4.2, 4.1, .8, K); s.z += dh * .5; s.g = np.maximum(s.g, dm * np.where(X > xg, 1., 0.)); s.p = np.maximum(s.p, dm)
    slope = (TIP - SIDE) / 195; hy = math.hypot(1, slope); horiz = np.abs(cv2.Sobel(d, cv2.CV_32F, 1, 0, ksize=3)) < np.abs(cv2.Sobel(d, cv2.CV_32F, 0, 1, ksize=3)) * 1.2; u = np.where(horiz, np.abs(X - 195) * np.where(Y > 200, hy, 1), Y - TOP)
    frame(s, d, xg, u); mid = 16.25; base = float(np.median(s.z[(d > 9) & (d < 11)]))
    for bx, by in [(mid, TOP + mid), (390 - mid, TOP + mid), (mid, SIDE + slope * mid - mid * hy), (390 - mid, SIDE + slope * mid - mid * hy)]:
        m = np.hypot(X - bx, Y - by) < 8.2; s.z = np.where(m, base, s.z); s.g[m] = 0; s.stamp(rosette(7.6, 8, K), bx, by, 1. if bx > xg else 0., 1.6)
    s.words(title, 195, CY - 13, size)
def clasp(s, cy, cx=195, a=74, e=36, b=27.5, lift=4.6): s.jewel(cartouche(s.H, s.W, cx + s.pad, cy + s.pad, a, e, b, s.K), lift=lift)
def leather_dome(x, y): f = sm(TIP + 14 - y, 0, 30); return f * 0 + -12 * ((x - 195) / 195) ** 2 - 9 * ((y - 330) / 422) ** 2
def build(k, spp, name='today'):
    s = Scene(k=k, ss=2); t = time.time(); cover(s, .487, 'kahf'); clasp(s, TIP - 4)
    for y, n in zip(LIST, (10, 4, 0)): s.rosette_mark(390 - 40, y, 20, n, hgt=2.8)
    s.nav(0); print('built', round(time.time() - t)); s.render(name, spp, dome=leather_dome)
if __name__ == '__main__': build(float(sys.argv[1]), int(sys.argv[2]))
