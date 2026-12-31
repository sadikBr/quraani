"""The goals as bindings opened out flat: on the left the front board, tooled in the pattern of its goal's kind round a lobed medallion (a title frame for a surah); then the spine; and on the right the back board, plain within its gold frame, where the goal is written."""
import sys, scene_p; from scene_p import *
from goals import grid8, grid6, plait_grid
W0, H0 = 430, 236; L, T, R, B = 12, 12, 418, 212; J, J2 = 190, 214; CX, CY = (L + J) / 2, (T + B) / 2     # the whole, the spine's two joints, the middle of the front board
def binding(kind, gold, k=3., spp=24, name=None):
    s = Scene(W0=W0, H0=H0, k=k, ss=2); X, Y, K = s.X, s.Y, s.K; one = 1. if gold else 0.; full = np.full_like(X, one); xg = -1e9 if gold else 1e9
    d = s.rect(L, T, R, B, 6); s.skin(d, base=5.5, thick=3., r=4.2); on = d > 0; s.cxm[on] = X[on]
    sp = on & (X > J) & (X < J2); u = (X - (J + J2) / 2) / ((J2 - J) / 2); s.z += np.where(sp, 2.6 * np.sqrt(np.clip(1 - np.abs(u) ** 2.6, 0, 1)), 0)                                     # the spine, rounded
    for j in (J, J2): s.z -= np.where(on, 1.9 * np.exp(-((X - j) / 1.9) ** 2), 0)                                                                                                # its joints
    for y in (T + 30, CY - 34, CY + 34, B - 30):                                                                                                                                 # the cords under it
        q = sp & (np.abs(u) < .86); s.z += np.where(q, 1.5 * np.exp(-((Y - y) / 3.) ** 2), 0)
        for e in (-6.6, 6.6): t = np.abs(Y - y - e) < .7; s.g = np.where(q & t, one, s.g); s.p = np.maximum(s.p, q & t)
    def frame(b, F, x0, x1):
        cx = (x0 + x1) / 2; horiz = np.abs(Y - CY) / (B - T) > np.abs(X - cx) / (x1 - x0); s.rope(b, np.where(horiz, np.where(Y < CY, -(X - cx), X - cx), np.where(X > cx, Y - CY, CY - Y)) + 2000, 2.6, 8.4, 6.8, gold=full, hgt=.7); s.line(b, 1., .6, gold=full); s.line(b, F, .7, gold=full)
    F = 11.; b = np.where(on, s.rect(L + 5, T + 5, J - 6, B - 5), -99); inside = b > F + .8; r = np.hypot(X - CX, Y - CY)
    if kind == 'recurring': c = cartouche(s.H, s.W, CX + s.pad, CY + s.pad, 40, 22, 31, K); w = -c
    else:
        m = r < 34
        for i in range(12): a = 30 * i * D; m |= np.hypot(X - CX - 33 * math.cos(a), Y - CY - 33 * math.sin(a)) < 10.6
        w = -sdf(m) / K
    s.gr = np.where((b > 0) & ~inside, .15, s.gr); field = inside & (w > 8.2)
    P = dict(khatma=(3.4, star12(67.5, 3, (-3, 4), (-3, 4)), 88., (0, 0), dict(pearls=(1.9, 2.5, .54), flowers=5., fmax=9., petals=12)),
             wird=(3.6, star12(67.5, 3, (-3, 4), (-3, 4)), 62., (-.5, -.5), dict(pearls=(1.7, 2.3, .5), flowers=4.4, fmax=8., petals=10)),
             revision=(3.4, grid8(7, 7), 45., (0, 0), dict(pearls=(1.7, 2.3, .5), flowers=4.4, fmax=8., petals=8)),
             memorization=(3.5, grid6(8, 9), 52., (0, 0), dict(pearls=(1.9, 2.5, .54), flowers=4.6, fmax=8., petals=6)),
             tajweed=(3.3, star12(75, 4, (-3, 4), (-3, 4)), 74., (-.5, 0), dict(pearls=(1.8, 2.4, .52), flowers=4.8, fmax=9., petals=12)),
             recurring=(3.5, plait_grid(), 33., (0, 0), dict(pearls=None, flowers=3.6, fmax=5., petals=8)))[kind]
    M = np.array([[P[2], 0, CX + P[3][0] * P[2]], [0, P[2], CY + P[3][1] * P[2]]]); s.strapwork(P[1], M, P[0], field, gilt_x=xg, rise=.9, pillow=.9, **P[4])
    t = np.abs(w - 3.6) / 2.6; q = (t < 1) & inside; s.z += np.where(q, 1.7 * np.sqrt(np.clip(1 - t ** 2.4, 0, 1)), 0); s.g = np.where(q, one, s.g); s.p = np.maximum(s.p, inside & (w > 0) & (w < 7.4)); s.line(np.where(inside, w, -99), 7.6, .6, gold=full); s.line(np.where(inside, -w, -99), 3.4, .5, gold=full)
    frame(b, F, L, J); bb = np.where(on, s.rect(J2 + 6, T + 5, R - 5, B - 5), -99); frame(bb, F, J2, R)
    s.cxm[on & (X > J)] = -1000                                                                                                                                                    # gold from the first: the spine's, and the frame of what is written
    s.render(name or f'p_bind_{kind}_' + 'bg'[gold], spp, dome=lambda x, y: -7 * ((x - 215) / 215) ** 2 - 4 * ((y - 112) / 112) ** 2)
if __name__ == '__main__': a = sys.argv; binding(a[1], int(a[2]), float(a[3]), int(a[4]), a[5] if len(a) > 5 else None)
