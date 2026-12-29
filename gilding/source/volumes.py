"""The goals as bound volumes: small mushafs with gilt edges, each tooled in the pattern of its kind round a lobed medallion (a title frame for a surah). Drawn twice the size they are shown."""
import sys, scene_p; from scene_p import *
from goals import grid8, grid6, plait_grid
W0, H0 = 260, 328; L, T, R, B = 30, 22, 230, 286; J = 207; CX, CY = (L + J) / 2, (T + B) / 2     # the book, its joint, the middle of its board
def volume(kind, gold, k=3., spp=24, name=None):
    s = Scene(W0=W0, H0=H0, k=k, ss=2); X, Y, K = s.X, s.Y, s.K; one = 1. if gold else 0.; full = np.full_like(X, one); xg = -1e9 if gold else 1e9
    # the leaves, gilt at their edges, showing past the board at the fore-edge and the foot
    pg = s.rect(L - 7, T + 9, R - 5, B + 9, 2); m = pg > 0; ridge = .5 * np.sin(np.where(Y > B, Y, X) * 2 * math.pi / 1.5); s.z = np.where(m, 2.2 + 1.2 * edge_round(pg, 1.5) + .28 * ridge * (pg > .8), s.z); s.only(m, g=1.); s.p[m] = 1; s.cxm[m] = -1000
    d = s.rect(L, T, R, B, 5); s.skin(d, base=6.5, thick=3.2, r=4.2); on = d > 0; s.cxm[on] = X[on]; s.g[on] = 0
    s.z -= np.where(on, 2.4 * np.exp(-((X - J) / 2.6) ** 2), 0)                                          # the joint
    for y in (T + 34, CY - 44, CY + 44, B - 34):                                                          # the cords under the spine
        q = on & (X > J + 4); s.z += np.where(q, 1.7 * np.exp(-((Y - y) / 3.2) ** 2), 0)
        for e in (-7, 7): t = np.abs(Y - y - e) < .75; s.g = np.where(q & t & (d > 1.5), one, s.g); s.p = np.maximum(s.p, q & t)
    b = np.where(on, s.rect(L + 5, T + 5, J - 6, B - 5), -99); F = 11.; inside = b > F + .8; r = np.hypot(X - CX, Y - CY)
    if kind == 'recurring': c = cartouche(s.H, s.W, CX + s.pad, CY + s.pad, 46, 22, 30, K); w = -c
    else:
        m = r < 40
        for i in range(12): a = 30 * i * D; m |= np.hypot(X - CX - 39 * math.cos(a), Y - CY - 39 * math.sin(a)) < 11.6
        w = -sdf(m) / K
    s.gr = np.where((b > 0) & ~inside, .15, s.gr); field = inside & (w > 8.2)
    P = dict(khatma=(3.4, star12(67.5, 3, (-3, 4), (-3, 4)), 88., (0, 0), dict(pearls=(1.9, 2.5, .54), flowers=5., fmax=9., petals=12)),
             wird=(3.6, star12(67.5, 3, (-3, 4), (-3, 4)), 62., (-.5, -.5), dict(pearls=(1.7, 2.3, .5), flowers=4.4, fmax=8., petals=10)),
             revision=(3.4, grid8(7, 7), 45., (0, 0), dict(pearls=(1.7, 2.3, .5), flowers=4.4, fmax=8., petals=8)),
             memorization=(3.5, grid6(8, 9), 52., (0, 0), dict(pearls=(1.9, 2.5, .54), flowers=4.6, fmax=8., petals=6)),
             recurring=(3.5, plait_grid(), 33., (0, 0), dict(pearls=None, flowers=3.6, fmax=5., petals=8)))[kind]
    M = np.array([[P[2], 0, CX + P[3][0] * P[2]], [0, P[2], CY + P[3][1] * P[2]]]); s.strapwork(P[1], M, P[0], field, gilt_x=xg, rise=.9, pillow=.9, **P[4])
    # the medallion's moulding
    t = np.abs(w - 3.6) / 2.6; q = (t < 1) & inside; s.z += np.where(q, 1.7 * np.sqrt(np.clip(1 - t ** 2.4, 0, 1)), 0); s.g = np.where(q, one, s.g); s.p = np.maximum(s.p, inside & (w > 0) & (w < 7.4)); s.line(np.where(inside, w, -99), 7.6, .6, gold=full); s.line(np.where(inside, -w, -99), 3.4, .5, gold=full)
    horiz = np.abs(Y - CY) / (B - T) > np.abs(X - CX) / (J - L); u = np.where(horiz, np.abs(X - CX), Y - T); s.rope(b, u, 2.6, 8.4, 6.8, gold=full, hgt=.7); s.line(b, 1., .6, gold=full); s.line(b, F, .7, gold=full)
    s.render(name or f'p_vol_{kind}_' + 'bg'[gold], spp, dome=lambda x, y: -7 * ((x - 130) / 130) ** 2 - 5 * ((y - 150) / 160) ** 2)
if __name__ == '__main__': a = sys.argv; volume(a[1], int(a[2]), float(a[3]), int(a[4]), a[5] if len(a) > 5 else None)
