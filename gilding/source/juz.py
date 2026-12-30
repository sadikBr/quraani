"""One of the thirty parts bound on its own, as a mushaf is parted for reading together: an eight-pointed star in the middle of its board for its number, a pendant over and under it, quarter stars in the corners. Drawn twice the size it is shown."""
import sys, scene_p; from scene_p import *
from volumes import W0, H0, L, T, R, B, J, CX, CY
from door import khatam
def juz(gold, k=3., spp=24, name=None):
    s = Scene(W0=W0, H0=H0, k=k, ss=2); X, Y, K = s.X, s.Y, s.K; one = 1. if gold else 0.; full = np.full_like(X, one)
    pg = s.rect(L - 7, T + 9, R - 5, B + 9, 2); m = pg > 0; ridge = .5 * np.sin(np.where(Y > B, Y, X) * 2 * math.pi / 1.5); s.z = np.where(m, 2.2 + 1.2 * edge_round(pg, 1.5) + .28 * ridge * (pg > .8), s.z); s.only(m, g=1.); s.p[m] = 1; s.cxm[m] = -1000
    d = s.rect(L, T, R, B, 5); s.skin(d, base=6.5, thick=3.2, r=4.2); on = d > 0; s.cxm[on] = X[on]; s.g[on] = 0
    s.z -= np.where(on, 2.4 * np.exp(-((X - J) / 2.6) ** 2), 0)
    for y in (T + 34, CY - 44, CY + 44, B - 34):
        q = on & (X > J + 4); s.z += np.where(q, 1.7 * np.exp(-((Y - y) / 3.2) ** 2), 0)
        for e in (-7, 7): t = np.abs(Y - y - e) < .75; s.g = np.where(q & t & (d > 1.5), one, s.g); s.p = np.maximum(s.p, q & t)
    b = np.where(on, s.rect(L + 5, T + 5, J - 6, B - 5), -99); F = 12.; inside = b > F + .8
    def shape(x, y, r): return s.poly(khatam(x, y, r))
    big = shape(CX, CY, 63); pend = np.maximum(shape(CX, CY - 85, 17), shape(CX, CY + 85, 17)); corner = np.maximum.reduce([shape(x, y, 36) for x in (L + 5 + F, J - 6 - F) for y in (T + 5 + F, B - 5 - F)])
    # the ground is stippled fine, so the pieces stand up from it
    ground = inside & (big < -1.5) & (pend < -1.5) & (corner < -1.5); s.z -= np.where(ground, .55, 0); s.gr = np.where(ground, .5, s.gr)
    a = 6.4; r_ = np.floor(Y / a); u = (X + (r_ % 2) * a / 2) % a - a / 2; v = Y % a - a / 2; dots = ground & (np.hypot(u, v) < 1.25) & (big < -4) & (pend < -4) & (corner < -4) & (b > F + 3); s.z += np.where(dots, .7, 0); s.g = np.where(dots, one, s.g); s.p = np.maximum(s.p, dots)
    # the star: a rounded moulding, a field for the number, a finer line inside
    def mould(w, c, hw, h): t = np.abs(w - c) / hw; q = (t < 1) & inside; s.z += np.where(q, h * np.sqrt(np.clip(1 - t ** 2.4, 0, 1)), 0); s.g = np.where(q, one, s.g); s.p = np.maximum(s.p, q)
    mould(big, 3.2, 2.9, 1.9); s.line(np.where(inside, big, -99), 9., .75, gold=full); s.line(np.where(inside, -big, -99), 3., .6, gold=full); s.gr = np.where(big > 9, .2, s.gr)
    mould(pend, 1.6, 1.5, 1.1); f = np.minimum(np.hypot(X - CX, Y - CY + 85), np.hypot(X - CX, Y - CY - 85)) < 5.2; s.z += np.where(f, 1.2 * np.sqrt(np.clip(1 - (np.minimum(np.hypot(X - CX, Y - CY + 85), np.hypot(X - CX, Y - CY - 85)) / 5.2) ** 2, 0, 1)), 0); s.g = np.where(f, one, s.g)
    mould(np.where(inside, corner, -99), 2., 1.8, 1.4); s.line(np.where(inside, corner, -99), 7., .6, gold=full)
    cr = np.minimum.reduce([np.hypot(X - x, Y - y) for x in (L + 5 + F, J - 6 - F) for y in (T + 5 + F, B - 5 - F)]); q = (cr < 16) & inside; s.z += np.where(q, 1.1 * np.sqrt(np.clip(1 - (cr / 16) ** 4, 0, 1)), 0); s.g = np.where(q, one, s.g)
    horiz = np.abs(Y - CY) / (B - T) > np.abs(X - CX) / (J - L); u = np.where(horiz, np.abs(X - CX), Y - T); s.rope(b, u, 2.8, 9.2, 7.4, gold=full, hgt=.8); s.line(b, 1., .7, gold=full); s.line(b, F, .8, gold=full)
    s.render(name or 'p_juz_' + 'bg'[gold], spp, dome=lambda x, y: -7 * ((x - 130) / 130) ** 2 - 5 * ((y - 150) / 160) ** 2)
def export():
    import export as E
    Q = (13, 12, 243, 310); g = E.crop(E.load('juz_g'), *Q); b = E.crop(E.load('juz_b'), *Q); k = 3.; H, W = b['L'].shape; w, h = W / k, H / k; y, x = np.mgrid[0:H, 0:W] / k
    paper = np.clip(b['m2'][..., 2], 0, 1); skin = 1 - paper; ad, al = E.split(b['L'], 'leather'); edge = np.clip(np.minimum.reduce([x, w - x, y, h - y]) / 8, 0, 1); sh = E.cast(skin, k, dx=-2.5, dy=6., soft=7., dark=.42) * edge; S = 1.5
    E.save('juz-shade', None, ad * skin + sh * paper, w, h, S, aq=80); E.save('juz-skin', None, skin, w, h, S); E.save('juz-light', None, al * skin, w, h, S, aq=76); c, a = E.gold(g); a[a < .02] = 0; E.save('juz-gold', E.bleed(c, a), a, w, h, S, q=86); E.total()
if __name__ == '__main__': export() if sys.argv[1] == 'export' else juz(int(sys.argv[1]), float(sys.argv[2]) if len(sys.argv) > 2 else 3., int(sys.argv[3]) if len(sys.argv) > 3 else 24, sys.argv[4] if len(sys.argv) > 4 else None)
