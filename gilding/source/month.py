"""Ramadan: a hanging of tooled leather with a round opening, a crescent in it, and a ring of thirty rosettes, one for each day."""
import sys, time, scene_p; from scene_p import *
W, TOP, FOOT = 390, 60, 342; CX, CY = 195, 201; RI, RO, RD, RR = 97., 121.5, 109.2, 9.7; MOON = (195, 146, 14.5)
def place(i): a = (90 - 12 * (i + .5)) * D; return CX + RD * math.cos(a), CY - RD * math.sin(a)      # from the top, down on the right, up on the left
def month(gold, k=3., spp=24, name=None):
    s = Scene(H0=386, k=k, ss=2); X, Y, K = s.X, s.Y, s.K; one = 1. if gold else 0.; full = np.full_like(X, one); xg = -1e9 if gold else 1e9
    s.skin(s.rect(-60, -60, 450, FOOT)); d = s.rect(0, TOP, W, FOOT); F = 15.; r = np.hypot(X - CX, Y - CY); inside = d > F + .8; field = inside & (r > RO + 1.4)
    s.gr = np.where((d > 0) & ~inside, .15, s.gr); s.z -= np.where(inside & (r > RI), .3, 0)
    S = 70.5; M = np.array([[S, 0, CX - S / 2], [0, S, CY]]); s.strapwork(star12(67.5, 3, (-4, 6), (-4, 5)), M, 2.9, field, gilt_x=xg, rise=.75, pillow=.85, pearls=(1.8, 2.4, .5), flowers=5., fmax=8.2, petals=10)
    # the channel of the days: sunk between two mouldings
    ch = (r > RI) & (r < RO); s.gr = np.where(ch, .5, s.gr); base = float(np.median(s.z[(d > 9) & (d < 11)])); s.z = np.where(ch, base - .5 * sm(np.minimum(r - RI, RO - r), 0, 2.), s.z)
    for c, w in ((RI, 1.5), (RO, 1.5)): s.line(np.where(inside, c + 5 - r, -99), 5, w, gold=full, hgt=1.5)
    s.line(RI - r, 4.2, .45, gold=full)
    for i in range(30):
        x, y = place(i); s.rosette_mark(x, y, RR, 10 if gold else 0, hgt=2.0); q = np.hypot(X - x, Y - y) < RR + .8; s.cxm[q] = -1000 - i
    mx, my, mr = MOON; m = (np.hypot(X - mx, Y - my) < mr) & (np.hypot(X - mx + mr * .36, Y - my + mr * .30) > mr * .80); dm = dist_in(m) / K; s.z += np.where(m, 1.9 * (1 - np.exp(-dm / 1.1)), 0); s.g = np.where(m, one, s.g); s.p = np.maximum(s.p, blur(m.astype(np.float32), .5 * K)); s.keep[m] = 1; s.cxm[np.hypot(X - mx, Y - my) < mr + 2] = -2000
    horiz = np.abs(Y - (TOP + FOOT) / 2) / (FOOT - TOP) > np.abs(X - CX) / W; u = np.where(horiz, np.abs(X - CX), Y - TOP)
    s.rope(d, u, 4.6, 11.6, 7.6, gold=full, hgt=.65); s.line(d, 2.6, .55, gold=full); s.line(d, F, .6, gold=full); mid = 8.1; base = float(np.median(s.z[(d > 3.4) & (d < 4.2)]))
    for bx, by in [(mid, TOP + mid), (W - mid, TOP + mid), (mid, FOOT - mid), (W - mid, FOOT - mid)]:
        q = np.hypot(X - bx, Y - by) < 7.2; s.z = np.where(q, base, s.z); s.g[q] = 0; s.stamp(rosette(6.6, 8, K), bx, by, one, 1.5)
    s.render(name or 'p_month_' + 'bg'[int(gold)], spp, dome=lambda x, y: -12 * ((x - 195) / 195) ** 2 - 6 * ((y - 210) / 300) ** 2)
if __name__ == '__main__': a = sys.argv; month(int(a[1]), float(a[2]), int(a[3]), a[4] if len(a) > 4 else None)
