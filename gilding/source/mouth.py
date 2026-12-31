"""Where the letters come from, as solid gold on the leather: the head cut down its middle (the hollow of the mouth and throat, the palate, the tongue, the teeth in mother-of-pearl), the same mouth close to at the front teeth, and the tongue from above within the upper teeth."""
import sys; from scene_p import *
from scipy.interpolate import CubicSpline
from emblems import tube
def curve(pts, closed=False, n=40):
    """a smooth line through points; a point given twice is a corner"""
    P = [np.array(p, float) for p in pts]; runs = [[P[0]]]
    if closed: P = P + [P[0]]
    for a, b in zip(P, P[1:]):
        if np.allclose(a, b): runs.append([b])
        else: runs[-1].append(b)
    out = []
    for i, r in enumerate(r for r in runs if len(r) > 1):
        r = np.array(r)
        if len(r) == 2: out.append(np.linspace(r[0], r[1], n)); continue
        t = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(r, axis=0).T)))]; c = CubicSpline(t, r, bc_type='periodic' if closed and len(runs) == 1 else 'natural'); out.append(c(np.linspace(0, t[-1], n * (len(r) - 1))))
    return np.vstack(out)
class View:
    """a figure's own units laid at scale k0 from the corner (x0, y0)"""
    def __init__(v, s, k0=1., x0=0., y0=0.): v.s, v.k, v.x0, v.y0 = s, k0, x0, y0
    def at(v, P): return (np.asarray(P, float) - [v.x0, v.y0]) * v.k
    def shape(v, pts, closed=True, smooth=True): return v.s.poly(v.at(curve(pts, True) if smooth else pts))
    def path(v, pts, smooth=True):
        """distance to an open line, pt"""
        s = v.s; P = np.round((v.at(curve(pts) if smooth else pts) + s.pad) * s.K * 16).astype(np.int32); m = np.full((s.H, s.W), 255, np.uint8); cv2.polylines(m, [P], False, 0, 1, cv2.LINE_8, 4); return cv2.distanceTransform(m, cv2.DIST_L2, cv2.DIST_MASK_PRECISE) / s.K
def plate(z, d, h, r, rim=0.): return np.maximum(z, np.where(d > 0, h * edge_round(d, r), 0))
def groove(z, d, w, h, where): return z - np.where(where, h * np.clip(1 - (d / w) ** 2, 0, 1), 0)
# ---- the head, cut down its middle, facing left; 346 x 290
FACE = [(96, -14), (86, 14), (70, 44), (52, 68), (38, 80), (36, 90), (46, 97), (60, 98), (61, 106), (55, 116), (46, 124), (43, 131), (48, 137), (58, 137)]
LOWER = [(60, 149), (50, 149), (44, 155), (47, 164), (56, 172), (55, 184), (50, 198), (56, 214), (74, 224), (104, 232), (136, 242), (152, 262), (156, 304)]
PALATE = [(78, 118), (86, 121), (94, 114), (104, 98), (124, 84), (150, 77), (178, 79), (204, 88), (226, 104), (240, 126), (244, 142), (250, 144), (253, 134), (249, 112), (236, 90), (214, 74), (184, 65), (150, 62), (118, 66), (96, 76), (80, 92), (72, 106)]
TONGUE = [(90, 142), (97, 131), (114, 119), (138, 108), (166, 106), (194, 114), (215, 132), (226, 156), (229, 182), (222, 206), (204, 218), (170, 216), (134, 206), (106, 188), (92, 166)]
EPI = [(233, 216), (236, 200), (244, 184), (256, 176), (258, 182), (251, 196), (244, 212), (240, 222)]
UTOOTH = [(74, 114), (85, 116), (84, 130), (77, 146), (73, 147), (70, 134)]; LTOOTH = [(75, 152), (79, 151), (86, 164), (91, 184), (83, 188), (76, 172)]
BACKWALL = [(272, -14), (280, 30), (283, 80), (283, 130), (278, 180), (270, 226), (264, 262), (262, 304)]
LARYNX = [(224, 226), (218, 240), (214, 254), (212, 304)]
FOLD = [(213, 250), (224, 247), (236, 252), (224, 257), (213, 258)]; REAR = [(262, 236), (256, 232), (250, 240), (249, 252), (253, 266), (254, 304)]
CONCHA = [[(112, 50), (138, 44), (170, 44), (200, 50), (212, 58), (206, 63), (198, 59)], [(118, 28), (146, 21), (178, 21), (206, 28), (216, 37), (209, 42), (201, 38)], [(128, 6), (156, 0), (184, 1), (206, 8), (214, 16), (208, 21), (201, 17)]]
def head(v, line=3.2):
    s = v.s; X = s.X; z = np.zeros_like(X); pe = np.zeros_like(X, bool); u = v.k
    for p in (FACE, LOWER, BACKWALL, LARYNX, REAR): z = np.maximum(z, tube(v.path(p), line, line * 1.25))
    for p in CONCHA: z = np.maximum(z, tube(v.path(p), line * .7, line * .85))
    d = v.shape(PALATE); z = plate(z, d, 4.6, 3.4); z = groove(z, np.abs(d - 3.2 * u ** .5), .8, .9, d > 0)
    d = v.shape(TONGUE); body = 7.4 * edge_round(d, 15 * u ** .6); body = groove(body, np.abs(d - 4.2 * u ** .5), .85, 1.0, d > 0)
    for q in range(1, 6):                                                          # the muscle's fibres, fanned from its root
        a = np.array([176, 212.]); e = [(112, 146), (134, 128), (160, 122), (186, 130), (208, 152)][q - 1]; f = v.path([a + (np.array(e) - a) * .28, a + (np.array(e) - a) * .62 + (2.5 * (q - 3), -3), e]); body = groove(body, f, .8, .8, d > 8 * u ** .5)
    z = np.maximum(z, np.where(d > 0, body, 0)); z = plate(z, v.shape(EPI), 4.4, 3.); z = plate(z, v.shape(FOLD), 4., 2.6)
    for t in (UTOOTH, LTOOTH): d = v.shape(t); z = np.where(d > 0, np.maximum(z, 5.6 * edge_round(d, 4. * u ** .6)), z); pe |= d > .15
    return z, pe
# ---- the tongue from above, its tip upward, within the upper teeth; 300 x 260
def above(v):
    s = v.s; z = np.zeros_like(s.X); pe = np.zeros_like(s.X, bool); cx = 150.
    d = v.shape([(150, 58), (172, 62), (192, 80), (206, 112), (214, 152), (217, 200), (216, 280), (84, 280), (83, 200), (86, 152), (94, 112), (108, 80), (128, 62)]); body = 8.2 * edge_round(d, 24); body = groove(body, np.abs(s.X - cx), 1.1, 1.5, (d > 14) & (s.Y > 78)); body = groove(body, np.abs(d - 5), .85, 1.0, d > 0); z = np.maximum(z, np.where(d > 0, body, 0))
    # the arch of the upper teeth: from the middle outwards, two incisors, the canine, two premolars, three molars
    along = [(8.6, 6.4, 9.4), (8, 5.4, 8), (7, 6.8, 8.6), (7.6, 6.6, 9.6), (7.6, 6.8, 9.8), (10.6, 9., 11.2), (10.4, 9., 11.2), (9.2, 8.4, 10)]; arch = curve([(150, 30), (174, 34), (198, 50), (218, 78), (233, 116), (243, 156), (250, 200), (253, 236)]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(arch, axis=0).T))]; at = 0
    for hw, _, hh in along:
        hw, hh = hw * 1.3, hh * 1.26
        c = np.array([np.interp(at + hw, L, arch[:, i]) for i in (0, 1)]); q = np.array([np.interp(at + hw + 1, L, arch[:, i]) for i in (0, 1)]) - c; q /= np.linalg.norm(q); at += 2 * hw + 1.6
        for m in (1, -1):
            C = np.array([cx + m * (c[0] - cx), c[1]]); T = np.array([m * q[0], q[1]]); N_ = np.array([-T[1], T[0]]); x, y = s.X - C[0], s.Y - C[1]; a = (x * T[0] + y * T[1]) / hw; b = (x * N_[0] + y * N_[1]) / hh; e = (np.abs(a) ** 3 + np.abs(b) ** 3) ** (1 / 3); d = (1 - e) * min(hw, hh); big = hw > 11.4 or 9.7 < hw < 10.2
            t = 5.4 * edge_round(d, 5.2)
            if big: t = t - np.where(d > 0, 1.5 * np.exp(-((e * 2.6) ** 2)), 0)
            z = np.where(d > 0, np.maximum(z, t), z); pe |= d > .1
    z = np.maximum(z, np.where(pe, z, tube(v.path([(20, 270), (23, 200), (33, 144), (50, 96), (75, 53), (109, 21), (150, 9), (191, 21), (225, 53), (250, 96), (267, 144), (277, 200), (280, 270)]), 2.6, 3.4)))
    return z, pe
FIGURES = dict(head=(290, 290, lambda s: head(View(s, 1., 18, 0))), front=(346, 250, lambda s: head(View(s, 2.55, 34, 78), 4.6)), tongue=(300, 262, lambda s: above(View(s))))
def build(name, k=3.4, spp=28, preview=False):
    W0, H0, f = FIGURES[name]; s = Scene(W0=W0, H0=H0, k=k, ss=2); s.skin(s.rect(-60, -60, W0 + 60, H0 + 60), base=1.); m, pe = f(s); m = blur(m.astype(np.float32), .35 * s.K); on = m > .25
    if preview:
        q = blur(m, .5 * s.K); gy, gx = np.gradient(q * s.K); l = np.clip((.62 * gx + .62 * gy + 1.) / np.sqrt(1 + gx ** 2 + gy ** 2) , 0, 2) * .5; im = np.where(on[..., None], np.where(pe[..., None], [215, 225, 232], [90, 175, 225]), [38, 40, 70]) * l[..., None] * 1.5; cv2.imwrite(f'/tmp/mouth_{name}.png', cv2.resize(np.clip(im, 0, 255), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)); return
    s.z += np.where(on, m, 0); s.g = np.where(on & ~pe, 1., 0.); s.pe = np.where(on & pe, 1., 0.); s.al = np.where(on & pe, .62, s.al); s.ro = np.where(on & pe, .28, s.ro); s.p = np.maximum(s.p, blur(on.astype(np.float32), .8 * s.K)); s.render(f'p_mouth_{name}_g', spp, worn=.06)
if __name__ == '__main__':
    for n in sys.argv[1].split(','): build(n, preview='-p' in sys.argv)
