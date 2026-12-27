"""the card an ayah is sent on: a small binding, its field left plain for the words, its corners filled with gold strapwork"""
import sys, time, numpy as np, math, cv2
import scene_p; from scene_p import *
SPEC = dict(status=dict(H=944, m=11, rope=(5, 14.5), F=34., S=292 / 3, sw=3.4, per=9.5, apex=43, side=212, flower=11),
            square=dict(H=745, m=7, rope=(4, 11.5), F=26., S=77., sw=2.7, per=7.7, apex=29, side=128, flower=7.5))
def bez(p, n=40):
    t = np.linspace(0, 1, n)[:, None]; a, b, c, d = map(np.array, p); return ((1 - t) ** 3) * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d
def outline(sp):
    """the field: an ogee point at the head and the foot, a cusp on each shoulder, straight sides"""
    F, A, B, H = sp['F'], sp['apex'], sp['side'], sp['H']; h = B - A; w = 180 - F; x = lambda u: 180 - w * u; y = lambda v: A + h * v
    c = [bez([(x(0), y(0)), (x(.03), y(.17)), (x(.15), y(.235)), (x(.34), y(.27))]), bez([(x(.34), y(.27)), (x(.42), y(.285)), (x(.47), y(.33)), (x(.485), y(.405))]), bez([(x(.485), y(.405)), (x(.67), y(.40)), (x(.83), y(.50)), (x(.865), y(.70))]), bez([(x(.865), y(.70)), (x(.955), y(.73)), (x(1), y(.82)), (x(1), y(1))])]
    L = np.vstack(c); R = L[::-1] * [-1, 1] + [360, 0]; top = np.vstack([R, L]); bot = top[::-1] * [1, -1] + [0, H]; return np.vstack([top, bot])
def build(kind, k=3., spp=24):
    sp = SPEC[kind]; H = sp['H']; F = sp['F']; s = Scene(W0=360, H0=H, k=k, ss=2); t0 = time.time(); X, Y, K = s.X, s.Y, s.K; s.skin(s.rect(-60, -60, 420, H + 60), base=1.)
    d = s.rect(sp['m'], sp['m'], 360 - sp['m'], H - sp['m'], 1.5); inn = s.rect(F, F, 360 - F, H - F, 0); fld = s.poly(outline(sp)); corner = (inn > .6) & (fld < -1.2)
    # the frame: a fine line, a twisted cord, two lines
    hor = np.minimum(Y - sp['m'], H - sp['m'] - Y) < np.minimum(X - sp['m'], 360 - sp['m'] - X); u = np.where(hor, X - 180, Y - H / 2)
    c0, c1 = sp['rope']; s.rope(d, u, c0, c1, sp['per']); s.line(d, 1.2, .75); s.line(d, c1 + 2.7, .55); s.line(inn, 0, .85); mid = sp['m'] + (c0 + c1) / 2; base = float(np.median(s.z[(d > 2.4) & (d < c0 - .6)]))
    r = (c1 - c0) * .80
    for bx in (mid, 360 - mid):
        for by in (mid, H - mid): q = np.hypot(X - bx, Y - by) < r + .5; s.z = np.where(q, base, s.z); s.g[q] = 0; s.stamp(rosette(r, 8, K), bx, by, 1., 1.5)
    # the corners, sunk a little and laced with stars of twelve
    s.z -= np.where(corner, .5, 0); o = sp.get('o', .5) * sp['S']; M = np.array([[sp['S'], 0, F + o], [0, sp['S'], F + o]]); n = int(round((H - 2 * F) / sp['S'])); nx = int(round((360 - 2 * F) / sp['S']))
    s.strapwork(star12(67.5, 3, (-2, nx + 2), (-2, n + 2)), M, sp['sw'], corner & (fld < -4.6) & (inn > 1.4), rise=.8, pillow=.9, pearls=(1.9, 2.5, .5), flowers=5.2, fmax=9.5, petals=12)
    # its edge: a raised gold fillet, a finer one within, a row of points in the field
    s.line(fld, -2.6, 1.5, hgt=1.3); s.line(fld, 1.9, .55); dh, dm = dots_along(s.H, s.W, np.where(fld > 0, fld * K, 0).astype(np.float32), 5.6, 5.2, .95, K); keep = (inn > 7); s.z += dh * .55 * keep; s.g = np.maximum(s.g, dm * keep * 1.); s.p = np.maximum(s.p, dm * keep * 1.)
    a = sp['flower']; ay = sp['apex'] + a * 2.05
    for y in (ay, H - ay): s.stamp(rosette(a, 12, K), 180, y, 1., 1.8)
    s.cym = np.where(corner | ((d > 1.2) & (d < c1 + 2.7)), 1., 0.).astype(np.float32); print('built', round(time.time() - t0)); s.render('p_card_' + kind, spp)
if __name__ == '__main__': build(sys.argv[1], float(sys.argv[2]), int(sys.argv[3]))
