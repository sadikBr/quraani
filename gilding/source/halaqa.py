"""The halaqa: the board its circle hangs on (flowers of twelve petals set side by side as people sit, round an open ring whose seats the app sets), and the lawh, a board of walnut washed with clay to be written on."""
import sys, scene_p; from scene_p import *
import month as Mo, goals
from goals import plate, CX, CY, RI, RO
def flowers12(n, m, tri=67.5, kk=3):
    """circles of twelve side by side, a triangle between every three"""
    a = .5; t = 2 * a * math.tan(math.pi / 12); seg = []; v = math.sqrt(3) / 2
    for j in range(-m, m + 1):
        for i in range(-n, n + 1):
            c = np.array((i + (j % 2) * .5, j * v)); P = ngon(c, 12, a, 0); seg += star(P, 67.5 * D, kk)
            for s_ in (1, -1):
                q = c + np.array((.5, s_ * v / 3)); r = t / math.sqrt(3) * .5; T = [q + 2 * r * np.array((math.cos(math.pi / 2 * s_ + 2 * math.pi * h / 3), math.sin(math.pi / 2 * s_ + 2 * math.pi * h / 3))) for h in range(3)]; seg += star(T, tri * D, 1) if tri else []
    return clean(seg)
def ring(gold, k=3., spp=24, name=None, P=(2.6, lambda n, m: flowers12(n, m, None, 5), 100.)):
    def clip_of(s, inside): r = np.hypot(s.X - CX, s.Y - CY); return inside & (r > RO + 1.4), r < RI
    def extra(s, d, inside, full, one):
        X, Y = s.X, s.Y; r = np.hypot(X - CX, Y - CY); ch = (r > RI) & (r < RO); s.gr = np.where(ch, .5, s.gr); base = float(np.median(s.z[(d > 9) & (d < 11)])); s.z = np.where(ch, base - .5 * sm(np.minimum(r - RI, RO - r), 0, 2.), s.z)
        for c in (RI, RO): s.line(np.where(inside, c + 5 - r, -99), 5, 1.5, gold=full, hgt=1.5)
        s.line(RI - r, 4.2, .45, gold=full)
    plate(gold, P[0], P[1](4, 5), P[2], (-.5, 0), clip_of, extra, name or 'p_halaqa_' + 'bg'[gold], spp, k, rise=.8, pillow=.9, pearls=(1.8, 2.4, .52), flowers=4.8, fmax=8.6, petals=12)
LW, LH, BODY_, FACE = 390, 300, (8, 42, 382, 288, 9), (22, 56, 368, 274, 7)
def lawh_shape(s):
    x0, y0, x1, y1, r = BODY_; b = s.rect(x0, y0, x1, y1, r); nx = np.abs(s.X - 195); u = np.clip((s.Y - 27) / 19, 0, 1); hw = 8.5 + 74 * u ** 3.4
    neck = np.minimum(np.minimum(hw - nx, s.Y - 24), 54 - s.Y); knob = 15.5 - np.hypot(nx, s.Y - 20); return np.minimum(np.maximum(np.maximum(b, neck), knob), np.hypot(nx, s.Y - 20) - 5.6)
def lawh(k=3., spp=24, name='p_lawh'):
    s = Scene(W0=LW, H0=LH, k=k, ss=2); m = lawh_shape(s) > 0; d = sdf(m) / s.K; board(s, d, base=1., thick=5.2, r=2.6, seed=11)
    f = s.rect(*FACE); face = f > 0; one = np.ones_like(f); rim = np.abs(f + 2.4) < 4.2
    s.z -= np.where(face, 1.5 * sm(f, 0, 1.4), 0); s.only(face, pa=1.); s.p[face] = 1; s.z += np.where(face, .10 * cv2.resize(cloud(s.H // s.ss, s.W // s.ss, 26 * k, 5, 3), (s.W, s.H)), 0)
    s.line(np.where(f > -20, -f, -99), 1.2, .8, gold=1., hgt=.7); s.line(np.hypot(s.X - 195, s.Y - 20) - 5.6, 1.6, 1.1, gold=1., hgt=1.)
    s.render(name, spp, dome=lambda x, y: -7 * ((x - 195) / 195) ** 2 - 4 * ((y - 150) / 150) ** 2)
def export(names):
    sys.path.insert(0, '/tmp/craft'); import export as E; from PIL import Image
    if 'halaqa' in names: E.goals(('halaqa',))
    if 'lawh' in names:
        d = E.load('lawh'); k = 3.; H, W = d['L'].shape; y, x = (np.mgrid[0:H, 0:W] + .5).astype(np.float32) / k
        class G: X, Y = x, y
        def rect(x0, y0, x1, y1, r=0): cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r; dx, dy = np.abs(x - cx) - a, np.abs(y - cy) - b; return r - (np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0))
        G.rect = staticmethod(rect); b = np.clip(lawh_shape(G) * k + .5, 0, 1); L = d['L']; gold = np.clip(d['m1'][..., 0], 0, 1)[..., None]; face = np.clip(rect(*FACE) * k + .5, 0, 1)[..., None]
        clay = [(0, '#6E5836'), (.3, '#C9B48A'), (.5, '#EADCBD'), (.7, '#F6ECD4'), (1, '#FFFBF0')]; c = E.ramp(E.level(L * 1.7, 'wood'), E.R_['wood']); fm = np.median(L[(face[..., 0] > .9)]); pc = E.ramp(np.clip(.54 * (L / fm) ** .6, 0, 1), clay)
        c = c * (1 - face) + pc * face; c = c * (1 - gold) + E.ramp(E.level(L, 'gold'), E.R_['gold']) * gold; p = int(12 * k); bb = np.pad(b, p); sh = E.cast(bb, k, dy=4., soft=5., dark=.36); a = np.maximum(bb, (1 - bb) * sh); rgb = np.pad(c, ((p, p), (p, p), (0, 0)), mode='edge') * bb[..., None]
        img = np.dstack([rgb * bb[..., None] + 0 * (1 - bb[..., None]), a]); h = H / k + 24; w = W / k + 24; n_ = int(14 * k); q = np.linspace(0, 1, n_)[:, None, None]; y_ = int(170 * k); f_ = int(272 * k); img[y_ - n_:y_] = img[y_ - n_:y_] * (1 - q) + img[f_ - n_:f_] * q
        for n, y0, y1 in (('top', 0, 110), ('mid', 110, 170), ('foot', 272, h)): q = np.s_[int(y0 * k):int(y1 * k)]; E.save('lawh-' + n, img[q][..., :3], img[q][..., 3], w, y1 - y0, 2.5, q=82)
    E.total()
if __name__ == '__main__':
    a = sys.argv
    if a[1] == 'ring': ring(int(a[2]), float(a[3]), int(a[4]), a[5] if len(a) > 5 else None)
    elif a[1] == 'lawh': lawh(float(a[2]), int(a[3]), a[4] if len(a) > 4 else 'p_lawh')
    else: export(a[2:])
