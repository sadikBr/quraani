"""The day's arch: a hanging of tooled leather with a lobed arch in it, six rosettes round it, one for each time of the day."""
import sys, time, scene_p; from scene_p import *
W, FOOT, TOP = 390, 326, 60; CX, CY = 195, 60 + 170; RM, RHO, N, A0 = 98., 21.5, 9, 14.; RR = 141.; SPAN = 6.
ANG = [-SPAN + (180 + 2 * SPAN) * i / 5 for i in range(6)]
def at(deg, r): return CX + r * math.cos(deg * D), CY - r * math.sin(deg * D)
def day(gold, k=3., spp=24, name=None):
    s = Scene(H0=370, k=k, ss=2); X, Y, K = s.X, s.Y, s.K; one = 1. if gold else 0.; full = np.full_like(X, one); xg = -1e9 if gold else 1e9
    s.skin(s.rect(-60, -60, 450, FOOT))
    d = s.rect(0, TOP, W, FOOT); F = 15.
    # the opening: nine lobes round the arc, then straight down to the foot
    n = N; m = np.hypot(X - CX, Y - CY) < RM * math.cos(math.pi / n / 2 * 1.2)
    for i in range(n): x, y = at(-A0 + (180 + 2 * A0) * i / (n - 1), RM); m |= np.hypot(X - x, Y - y) < RHO
    jx = at(-A0, RM)[0] - CX + RHO * .62; m |= (np.abs(X - CX) < jx) & (Y > CY + 20) & (Y < FOOT + 40)
    w = -sdf(m) / K                                                  # distance outside the opening
    inside = d > F + .8; zone = (w > 0) & (w < 9.2) & inside; field = inside & (w > 13.6)
    s.gr = np.where((d > 0) & ~inside, .15, s.gr); s.z -= np.where(inside & (w > 0), .3, 0)
    rose = np.zeros_like(m); 
    for a in ANG: x, y = at(a, RR); rose |= np.hypot(X - x, Y - y) < 16.4
    S = 78.; M = np.array([[S, 0, CX], [0, S, CY - S * 1.5]]); s.strapwork(star12(67.5, 3, (-4, 5), (-4, 5)), M, 3.0, field & ~rose, gilt_x=xg, rise=.7, pillow=.8, pearls=(1.9, 2.5, .52), flowers=5.2, fmax=8.6, petals=10)
    for a in ANG:
        x, y = at(a, RR); r = np.hypot(X - x, Y - y); base = float(np.median(s.z[(r > 15.6) & (r < 16.4)])); s.z = np.where(rose & (r < 16.4), base * .0 + np.median(s.z[(d > 9) & (d < 11)]), s.z)
        s.line(16.4 - r, 1.1, .8, gold=full, hgt=.8); s.rosette_mark(x, y, 13.2, 10 if gold else 0, hgt=2.4)
        q = r < 16.4; s.cxm[q] = x; s.cym[q] = y
    # the moulding of the arch: a raised strap between two lines, a row of pearls outside it
    t = np.abs(w - 4.6) / 3.0; q = (t < 1) & inside; s.z += np.where(q, 1.9 * np.sqrt(np.clip(1 - t ** 2.4, 0, 1)), 0); s.g = np.where(q, one, s.g); s.p = np.maximum(s.p, zone * 1.)
    lim = lambda v: np.where(inside, v, -99); s.line(lim(w), .7, .45, gold=full); s.line(lim(w), 12.9, .55, gold=full)
    dh, dm = dots_along(s.H, s.W, np.where((w > 8) & inside, (w - 8) * K, 0).astype(np.float32), 2.4, 3.5, .8, K); keep = (np.abs(w - 10.4) < 2.2) & inside; s.z += dh * .55 * keep; s.g = np.maximum(s.g, dm * keep * one); s.p = np.maximum(s.p, dm * keep)
    # the edge: a cord between two lines
    horiz = np.abs(Y - (TOP + FOOT) / 2) / (FOOT - TOP) > np.abs(X - CX) / W; u = np.where(horiz, np.abs(X - CX), Y - TOP)
    s.rope(d, u, 4.6, 11.6, 7.6, gold=full, hgt=.65); s.line(d, 2.6, .55, gold=full); s.line(d, F, .6, gold=full)
    mid = 8.1; base = float(np.median(s.z[(d > 3.4) & (d < 4.2)]))
    for bx, by in [(mid, TOP + mid), (W - mid, TOP + mid), (mid, FOOT - mid), (W - mid, FOOT - mid)]:
        q = np.hypot(X - bx, Y - by) < 7.2; s.z = np.where(q, base, s.z); s.g[q] = 0; s.stamp(rosette(6.6, 8, K), bx, by, one, 1.5)
    s.render(name or 'p_day_' + 'bg'[int(gold)], spp, dome=lambda x, y: -12 * ((x - 195) / 195) ** 2 - 6 * ((y - 210) / 300) ** 2)
if __name__ == '__main__': t = time.time(); a = sys.argv; day(int(a[1]), float(a[2]), int(a[3]), a[4] if len(a) > 4 else None); print('modelled', round(time.time() - t))
