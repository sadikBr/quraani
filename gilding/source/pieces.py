"""The separate pieces the app is built from: each object once blind and once gilded, under the same light."""
import sys, time, numpy as np, math, cv2
import scene_p; from scene_p import *
import a_today as A, b_goals as B, c_talqin as C, d_memorized as Dm, e_khatma as E
for m in (A, B, C, Dm, E): m.Scene = Scene
SPP = 24; Kk = 3.
def cover(gold):
    s = Scene(H0=470, k=Kk, ss=2); X = s.X
    real = Scene.words; Scene.words = lambda *a, **k: None
    A.cover(s, 1.2 if gold else -.2, 'kahf'); Scene.words = real
    s.render('p_cover_' + 'bg'[gold], SPP, dome=A.leather_dome)
def bands(gold):
    """five friezes, a rope, and the small tools, on one skin"""
    s = Scene(W0=430, H0=560, k=Kk, ss=2); s.skin(s.rect(-60, -60, 490, 640), base=1.); xg = -999 if gold else 9999; one = 1. if gold else 0.
    for i in range(4):
        y0 = 10 + 68 * i; y1 = y0 + 52; d = s.rect(-60, y0, 490, y1); gx = np.full_like(s.X, one)
        s.z -= 1.1 * sm(d, 0, 2.2); s.line(d, -2.6, .7, gold=gx); s.line(d, 2.6, .5, gold=gx)
        a = y0 + 4.4; b = y1 - 4.4; sc = b - a; clip = d > 3.9
        if i == 0: segs = star12(67.5, 3, (-1, 11), (-1, 2)); M = np.array([[sc, 0, sc / 2], [0, sc, (a + b) / 2]]); sw = 2.5; kw = dict(pearls=(1.6, 2.2, .46), flowers=4.4, fmax=6.5, petals=8)
        if i == 1: segs = stars8(int(430 / sc) + 3); M = np.array([[sc, 0, 0], [0, sc, a]]); sw = 3.0; kw = dict(pearls=(1.8, 2.4, .5), flowers=4.4, fmax=7.5)
        if i == 2: segs, p = stars6(int(430 / sc / .866) + 3); M = np.array([[sc, 0, sc * p / 2], [0, sc, a]]); sw = 3.3; kw = dict(pearls=(2.0, 2.6, .55), flowers=4.4, fmax=7.5, petals=6)
        if i == 3: segs = plait(int(860 / sc) + 4, 2); M = np.array([[sc, 0, 0], [0, sc, a]]); sw = 4.2; kw = dict(pearls=None, flowers=3.6, fmax=4.6, petals=6)
        s.strapwork(segs, M, sw, clip, gilt_x=xg, rise=.75, amp=.5, pillow=.9, **kw)
    # a rope for small progress
    y0 = 284; d = s.rect(-60, y0, 490, y0 + 16); s.z -= .8 * sm(d, 0, 1.6); s.line(d, 1.2, .5, gold=np.full_like(s.X, one)); s.rope(d, s.X, 3, 13, 9.5, gold=one)
    # the tools: the star, the rosette, the plain star, the ring of twelve, a corner flower
    s.stamp(B.star_tool(26, s.K), 40, 340, gold=one, hgt=1.8); s.rosette_mark(110, 340, 20, 10 if gold else 0, hgt=2.8)
    R = 22; a_ = R * math.cos(math.pi / 4); c = math.sqrt(.5); u, v = s.X - 180, s.Y - 340; w = s.win(150, 310, 210, 370); dd = np.maximum(a_ - np.maximum(np.abs(u), np.abs(v)), a_ - np.maximum(np.abs(u + v), np.abs(u - v)) * c)
    s.line(dd, 1.3, 1.1, gold=np.full_like(s.X, one), hgt=1.1); s.line(dd, 3.9, .5, gold=np.full_like(s.X, one))
    s.stamp(rosette(7.6, 8, s.K), 230, 340, one, 1.6); s.stamp(rosette(5.6, 8, s.K), 255, 340, one, 1.2)
    cx, cy, R = 90, 470, 66; X, Y = s.X, s.Y; hx = lambda r, a0: np.minimum.reduce([r * math.cos(30 * D) - ((X - cx) * math.cos((a0 + 60 * i) * D) + (Y - cy) * math.sin((a0 + 60 * i) * D)) for i in range(6)])
    win = np.maximum(hx(R, 0), hx(R, 30)); zone = win > -6; s.z += np.where(zone, .5, 0); s.strapwork(A.hexes(R), np.array([[1., 0, cx], [0, 1., cy]]), 5.2, zone, gilt_x=xg, rise=1.0, pillow=.2, pearls=None, flowers=None)
    s.stamp(bloom(48, s.K), 235, 470, one, 3.4)
    # a gold plate (what is chosen), and a knob
    if gold:
        C.plate(s, 310, 320, 384, 356); rr = np.hypot(s.X - 330, s.Y - 400); m = rr < 12; s.z = np.where(m, float(np.median(s.z[m])) + 3.2 * np.sqrt(np.clip(1 - (rr / 12) ** 4, 0, 1)) - .5 * np.exp(-((rr - 7) / .5) ** 2), s.z); s.only(m, g=1., ro=-1.); s.keep[m] = 1
    s.render('p_bands_' + 'bg'[gold], SPP)
def jewels():
    """the clasp and the round stone, once on leather and once bare (for its shadow)"""
    s = Scene(W0=390, H0=170, k=Kk, ss=2); s.skin(s.rect(-60, -60, 450, 260), base=1.); A.clasp(s, 48, cx=195, a=110, e=36)
    s.jewel(cartouche(s.H, s.W, 120 + s.pad, 125 + s.pad, 60, 20, 18.5, s.K), rim=2., lift=2.); s.jewel(26 - np.hypot(s.X - 300, s.Y - 125), rim=2.4, lift=3.); s.render('p_jewels', SPP)
def leather():
    s = Scene(W0=430, H0=560, k=2., ss=2); s.skin(s.rect(-60, -60, 490, 640), base=1.); s.render('p_leather', SPP)
def paper():
    s = Scene(W0=430, H0=932, k=2., ss=2); s.render('p_paper', SPP)
def wood():
    s = Scene(W0=430, H0=932, k=2., ss=2); board(s, s.rect(-60, -60, 490, 1000), base=0., thick=1, seed=12); s.render('p_wood', SPP)
def inlays():
    """what is set into the walnut: the border, the stars, their empty places"""
    s = Scene(W0=430, H0=150, k=Kk, ss=2); board(s, s.rect(-60, -60, 490, 134, 0), base=1., thick=6, r=1.6, seed=12); C.marquetry(s, 134 - s.Y, s.X, 9.5, 5.2, 430 / 50)
    for i in range(8):
        cx, cy = 30 + 44 * i, 40; dd = C.khatam(s, cx, cy, 16.3); g = i < 3
        if i == 7: s.z -= .9 * np.exp(-((dd - .7) / .6) ** 2); continue
        inlay(s, (dd > 0) & (dd < 1.05), 'g', lift=.35); inlay(s, dd > 1.55, 'g' if g else 'p', lift=.25, seed=20 + 7 * i)
    s.render('p_inlays', SPP)
def chest(gold):
    Dm.STATE = {j: 1.0001 for j in range(1, 31)} if gold else {}
    s = Scene(H0=530, k=Kk, ss=2); real = lifting, Scene.jewel; keep = {}
    Dm.lifting = lambda *a, **k: None if a[1] == Dm.SPOT[0] else lifting(*a, **k); Dm.LENS = (1104, 618, 48); Dm.clasp = lambda *a, **k: None
    Dm.Scene = lambda **k: s; Dm.build(Kk, SPP, 'p_chest_' + 'bg'[gold])
def lens():
    """page seen close: the leaf has begun to lift"""
    s = Scene(W0=120, H0=120, k=Kk, ss=2); s.skin(s.rect(-60, -60, 200, 200), base=1.); LX = LY = 60; LR = 48; z_ = Dm.ZOOM; q = z_ * Dm.P; dl = LR - np.hypot(s.X - LX, s.Y - LY); m = dl > 0; s.z[m] = 1.4; s.only(m, al=.30, gr=1.); s.p[m] = 0; s.ro[m] = -1; s.gv[m] = .90
    s.strapwork(star12(67.5, 3, (-1, 2), (-1, 2)), np.array([[q, 0, LX - 23 * z_], [0, q, LY + 17 * z_]]), 2.5 * z_, dl > .8, pearls=None, flowers=None, leafed=True, pillow=1.6, tilt=.02); lifting(s, LX, LY, 6.5 * z_ * .8, 9., seed=8, lift=3.)
    t = np.abs(dl - .6) / 1.9; m = t < 1; s.z = np.where(m, 7.5 + 2.2 * np.sqrt(np.clip(1 - t ** 2, 0, 1)), s.z); s.only(m, g=1., ro=-1.); s.gv[m] = 1.; s.keep[m] = 1; s.p[m] = 1; s.render('p_lens', SPP)
def book():
    s = Scene(H0=844, k=Kk, ss=2); E.Scene = lambda **k: s; E.clasp = lambda *a, **k: None; E.build(Kk, SPP, 'p_book')
JOBS = dict(cover_g=lambda: cover(1), cover_b=lambda: cover(0), bands_g=lambda: bands(1), bands_b=lambda: bands(0), jewels=jewels, leather=leather, paper=paper, wood=wood, inlays=inlays, chest_g=lambda: chest(1), chest_b=lambda: chest(0), lens=lens, book=book)
if __name__ == '__main__': t = time.time(); JOBS[sys.argv[1]](); print(sys.argv[1], 'modelled', round(time.time() - t), 's', flush=True)
