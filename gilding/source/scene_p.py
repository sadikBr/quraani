"""A page of the design as one relief: geometry is drawn at K = k*ss px per pt, finished at k."""
from relief import *; from grade import *
from icons import I as ICONS
ROOM = dict(key=30, keydir=(-.66, .6, .46), ceil=.42, fill=.05, glint=3.2)
NAV = ['today', 'pray', 'goals', 'dhikr', 'recite', 'circle']; NAVY = 768
class Scene:
    def __init__(s, W0=390, H0=844, k=2., ss=2, pad=6):
        s.W0, s.H0, s.k, s.ss, s.pad = W0, H0, k, ss, pad; s.K = K = k * ss; s.W, s.H = int(round((W0 + 2 * pad) * k)) * ss, int(round((H0 + 2 * pad) * k)) * ss
        y, x = np.mgrid[0:s.H, 0:s.W].astype(np.float32); s.X = x / K - pad; s.Y = y / K - pad; z = lambda v=0.: np.full((s.H, s.W), v, np.float32)
        s.z = z(); s.g = z(); s.p = z(); s.en = z(); s.pe = z(); s.si = z(); s.wo = z(); s.pa = z(1.); s.al = z(.5); s.gr = z(); s.ro = z(-1.); s.keep = z(); s.gv = z(.90); s.cxm = s.X.copy(); s.cym = s.Y.copy()      # gr = how much leather grain
    def poly(s, pts): return sdf(poly_mask(s.H, s.W, [(x + s.pad, y + s.pad) for x, y in pts], s.K)) / s.K
    def rect(s, x0, y0, x1, y1, r=0):
        cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r; dx, dy = np.abs(s.X - cx) - a, np.abs(s.Y - cy) - b
        return r - (np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0))
    def win(s, x0, y0, x1, y1): f = lambda v, n: int(np.clip((v + s.pad) * s.K, 0, n)); return np.s_[f(y0, s.H):f(y1, s.H), f(x0, s.W):f(x1, s.W)]
    def only(s, m, **k):                                   # set a material
        for n in ('g', 'en', 'pe', 'si', 'wo', 'pa'): a = getattr(s, n); a[m] = 0
        for n, v in k.items(): a = getattr(s, n); a[m] = v[m] if isinstance(v, np.ndarray) else v
    def skin(s, d, base=1., thick=1.9, r=2.6):             # a piece of leather, d = signed distance to its edge
        m = d > 0; s.z = np.where(m, base + thick * edge_round(d, r), s.z); s.only(m, al=.30, gr=1.); s.p[m] = 0
    def line(s, d, c, w, gold=1., hgt=.55):
        t = np.abs(d - c) / w; m = t < 1; s.z += np.where(m, hgt * np.sqrt(np.clip(1 - t ** 2, 0, 1)), 0); s.g = np.where(m, gold, s.g); s.p = np.maximum(s.p, sm(1 - t, -1.2, 0))
    def rope(s, d, u, c0, c1, per, gold=1., hgt=.75, where=True):
        c = (d - (c0 + c1) / 2) / ((c1 - c0) / 2); best = np.full_like(c, -9.)
        for ph in (0, math.pi):
            w = 2 * math.pi * u / per + ph; hh = 1 - ((c - .5 * np.sin(w)) / .42) ** 2; cand = np.where((hh > 0) & (np.abs(c) < 1), hgt * np.sqrt(np.clip(hh, 0, 1)) + .44 * np.cos(w), -9); best = np.maximum(best, cand)
        m = (best > -5) & where; s.z = np.where(m, s.z + .5 + best, s.z); s.g = np.where(m, gold, s.g); s.p = np.maximum(s.p, ((np.abs(c) < 1.1) & where) * 1.)
    def stamp(s, m, x, y, gold=1., hgt=1.2, press=True):   # m: tool face 0..1
        t = np.zeros((s.H, s.W), np.float32); put(t, m, (x + s.pad) * s.K, (y + s.pad) * s.K); on = t > .04; s.z += t * hgt; s.g = np.where(on, gold, s.g); s.cxm[on] = x; s.cym[on] = y
        if press: s.p = np.maximum(s.p, blur(on.astype(np.float32), .8 * s.K))
    def strapwork(s, segs, M, sw, clip, gilt_x=None, amp=.42, rise=1.05, pearls=(3.9, 4.3, .92), flowers=11.5, pillow=1.4, calm=None, gilt=None, tilt=.055, petals=8, fmax=9.5, split=None, leafed=False):
        """segs in pattern units, M pattern -> pt (2x3), sw strap width pt, clip where it may lie; gold right of gilt_x (or by function of piece centre)"""
        Mp = M.copy() * s.K; Mp[:, 2] += s.pad * s.K; z, q, al, bad, nc, pid = raster(segs, Mp, (s.H, s.W), sw * s.K, amp=amp, ids=True); assert bad == 0, bad
        st = (z > -5) & clip
        if split is not None: pid = np.where(st, pid + split * (int(pid.max()) + 1), 0); u_, inv = np.unique(pid, return_inverse=True); pid = inv.reshape(pid.shape).astype(np.int32)
        cx, _ = centroid_x(pid, st, s.X); cy, _ = centroid_x(pid, st, s.Y); on = gilt(cx, cy) if gilt else cx > (-1e9 if gilt_x is None else gilt_x); G = on[pid] & st
        f = clip & ~st; dist = dist_in(f) / s.K; dist2 = dist if calm is None else np.where(calm, 0, dist); q1 = np.where(st, q, 1.); inc = np.exp(-((q1 - .60) / .085) ** 2) * (1 if sw > 5 else 0)
        s.z += np.where(f, pillow * (1 - np.exp(-dist / (3.2 * pillow))), 0); s.z = np.where(st, s.z + .8 * rise + rise * np.where(st, z, 0) + rise * strap_profile(q1) - .30 * inc, s.z)
        rr_ = rnd(17); ta = rr_.normal(0, tilt, (2, len(cx))).astype(np.float32); s.z += np.where(st, np.clip((s.X - cx[pid]) * ta[0][pid] + (s.Y - cy[pid]) * ta[1][pid], -.5, .5), 0)
        s.g = np.where(st, G & (inc < .55), s.g); s.p = np.maximum(s.p, st)
        nl, lab, stt, cen = cv2.connectedComponentsWithStats(f.astype(np.uint8), connectivity=4); cc = cen / s.K - s.pad; side = gilt(cc[:, 0], cc[:, 1]) if gilt else cc[:, 0] > (-1e9 if gilt_x is None else gilt_x); fl = side[lab]
        if pearls: dh, dm = dots_along(s.H, s.W, (dist2 * s.K).astype(np.float32), *pearls, s.K); s.z += dh * .6 * pearls[2]; s.g = np.maximum(s.g, (dm & fl) * 1.); s.p = np.maximum(s.p, dm)
        if flowers:
            pk = np.zeros((s.H, s.W), np.float32)
            for i in range(1, nl):
                x0, y0, ww, hh = stt[i][:4]; sub = np.where(lab[y0:y0 + hh, x0:x0 + ww] == i, dist2[y0:y0 + hh, x0:x0 + ww], 0); m = sub.max()
                if m > flowers: yy, xx = np.where(sub > m - .25); put(pk, rosette(min(m * .5, fmax), petals if m > 1.25 * flowers else 6, s.K), x0 + xx.mean(), y0 + yy.mean())
            s.z += pk * .8; s.g = np.maximum(s.g, ((pk > .04) & fl) * 1.); s.p = np.maximum(s.p, blur((pk > 0).astype(np.float32), s.K))
        if leafed:                                                  # the field itself is laid with gold, every piece at its own slight angle
            tb = rr_.normal(0, .05, (2, nl)).astype(np.float32); fg = f & fl & (True if calm is None else ~calm) & (dist > .35); s.z += np.where(f, np.clip((s.X - cc[:, 0].astype(np.float32)[lab]) * tb[0][lab] + (s.Y - cc[:, 1].astype(np.float32)[lab]) * tb[1][lab], -.5, .5), 0); s.g = np.where(fg, 1., s.g); s.p = np.maximum(s.p, fg); s.gv = np.where(fg, .60, s.gv)
        s.gr = np.where(f, .3 + .7 * sm(dist, .2, 3.2), s.gr); s.al = np.where(f, s.al * (.70 + .30 * sm(dist, .2, 3.2)), s.al); s.cxm = np.where(st, cx[pid].astype(np.float32), np.where(f, cc[:, 0].astype(np.float32)[lab], s.cxm)); s.cym = np.where(st, cy[pid].astype(np.float32), np.where(f, cc[:, 1].astype(np.float32)[lab], s.cym)); return st, f, dist
    def words(s, name, cx, cy, width, gold=1., fat=-.02, hgt=1.7):
        t = glyph(name, s.H, s.W, cx + s.pad, cy + s.pad, width, s.K); t = np.clip(blur(t, .30 * s.K) * 2.4 - fat, 0, 1); td = dist_in(t > .5) / s.K; m = td > 0; s.keep[m] = 1; s.gv[m] = 1.; s.z += hgt * (1 - np.exp(-td / .55)); s.g = np.where(m, gold, s.g); s.p = np.maximum(s.p, m)
    def jewel(s, c, rim=2.8, lift=5., al=.34):
        """translucent enamel, ground flat, in a gold setting ; c = signed distance inside its outline"""
        t = np.clip((c - rim / 2) / (rim / 2), -1, 1); inr = sm(c, rim - .15, rim + .15); m = c > 0; z0 = float(np.median(s.z[m])) + lift
        zr = z0 + rim * .6 * np.sqrt(np.clip(1 - t ** 2, 0, 1)); ze = z0 + rim * .28 + .55 * (1 - np.exp(-np.clip(c - rim, 0, 99) / 1.6)); deep = .62 + .38 * sm(c, rim, rim + 13)
        n = cv2.resize(cloud(s.H // s.ss, s.W // s.ss, 2.4 * s.k, 77, 3), (s.W, s.H)); s.only(m, g=1 - inr, en=inr, al=al * deep * (1 + .035 * n), gr=0., ro=np.where(inr > .5, .5, -1)); s.z = np.where(m, zr * (1 - inr) + ze * inr, s.z); s.p[m] = 1
    def icon(s, n, cx, cy, size, gold=1., hgt=1.1):
        g = cv2.imread(f'/tmp/craft/glyph/i_{n}.png', 0).astype(np.float32) / 255; w = int(size * s.K); g = cv2.resize(g, (w, w), interpolation=cv2.INTER_AREA); m = g > .5; d = dist_in(m) / s.K
        t = np.where(m, 1 - np.exp(-d / .6), 0).astype(np.float32); s.stamp(t * .999 + .05 * m, cx, cy, 1., hgt, press=True)
        if not gold: q = np.zeros((s.H, s.W), np.float32); put(q, m.astype(np.float32), (cx + s.pad) * s.K, (cy + s.pad) * s.K); s.g[q > .5] = 0; s.pe[q > .5] = 1; s.al[q > .5] = .16; s.ro[q > .5] = .45
    def rosette_mark(s, cx, cy, R, done, hgt=2.2):
        m, g = marker(R, s.K, 10, done); s.stamp(m, cx, cy, 0., hgt, press=False); q = np.zeros((s.H, s.W), np.float32); put(q, g, (cx + s.pad) * s.K, (cy + s.pad) * s.K); s.only(q > .5, g=1.); s.ro[q > .5] = -1
    def nav(s, active):
        d = s.rect(-40, NAVY, 430, 920); s.skin(d, base=float(np.median(s.z[s.win(0, NAVY + 4, 390, NAVY + 40)])) + 2.2, thick=2.2, r=2.8); s.line(d, 5.2, .6)
        for i, n in enumerate(NAV): s.icon(n, 390 - 65 * (i + .5), NAVY + 28, 25, gold=1. if i == active else 0., hgt=1.3)
    def render(s, name, spp=32, dome=None, worn=.40, seed=70, view=None, room=None):
        k, h, w = s.k, s.H // s.ss, s.W // s.ss; dn = lambda a: down(a, h, w); z = dn(s.z); g, p, en, pe, si, wo, pa, al, gr = (dn(a) for a in (s.g, s.p, s.en, s.pe, s.si, s.wo, s.pa, s.al, s.gr)); rr = dn(np.where(s.ro < 0, 0, s.ro)); has = dn((s.ro >= 0) * 1.)
        x, y = dn(s.X), dn(s.Y); grain = goat(h, w, k); ro, cr, wear = gold_leaf(h, w, k, seed); lo = cloud(h, w, 80 * k, 40, 3); g0 = g; hi = z - blur(z, 1.1 * k); edge = sm(hi, .02, .30) + .5 * sm(g - blur(g, .8 * k), .1, .5); wear_ = sm(wear + 1.0 * edge, 2.3, 3.7) * worn * (1 - dn(s.keep)); g = g * (1 - wear_)
        z += .42 * grain * gr * (.10 + .90 * (1 - np.clip(p, 0, 1))) + .4 * lo * (gr > 0) + g0 * cr * (1 - has) * (1 - .75 * dn(s.keep)) + pa * (.035 * cloud(h, w, 1.6 * k, 90, 3) + .05 * cloud(h, w, 30 * k, 91, 2))
        al = al * (1 + pa * .022 * cloud(h, w, 9 * k, 95, 4) + pa * .03 * cloud(h, w, 120 * k, 96, 2)); rough = np.where(g > .3, ro, .47 - .13 * p * (gr > 0) + .28 * pa); rough = np.where(has > .5, rr, rough)
        if dome is not None: z += dome(x, y)
        o_ = s.ss // 2; q_ = int(round(s.pad * k)); np.savez_compressed(f'out/{name}.map.npz', cx=s.cxm[o_::s.ss, o_::s.ss][q_:h - q_, q_:w - q_].astype(np.float16), cy=s.cym[o_::s.ss, o_::s.ss][q_:h - q_, q_:w - q_].astype(np.float16), g0=g0[q_:h - q_, q_:w - q_].astype(np.float16))
        g = blur(g, .35); tot = np.maximum(1, g + en + pe + si + wo + pa); m1 = np.stack([g, en, pe], -1) / tot[..., None]; m2 = np.stack([si, wo, pa], -1) / tot[..., None]
        stage(name, z, m1, m2, rough, np.clip(al, .02, .95), gv=dn(s.gv), px=1 / k, view=view or (s.W0, s.H0), out=k, spp=spp, room=room or ROOM, slabs=3 if k > 2 else 1)
def lamp(x, y): return -10 * ((x - 195) / 195) ** 2 - 26 * ((y - 330) / 422) ** 2      # the page swells a little, so the light falls off towards the edges
# ---- friezes: exact line patterns for a long band of height 1, period along x given back
def marker(R, K, n=10, done=10):
    """the illuminator's marginal rosette: n petals, one for every tenth ; returns (tool, gilded part)"""
    r = int(R * K + 3); y, x = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32) / K / R; rr = np.hypot(x, y); a = np.arctan2(x, -y)       # 0 at the top, then toward the right
    t = (a / (2 * math.pi)) % 1 * n; i = np.floor(t); w = np.abs(t - i - .5) * 2 * math.pi / n * rr; s_ = (rr - .36) / .52; width = .165 * np.sqrt(np.clip(s_ * 1.5, 0, 1)) * np.sqrt(np.clip((1 - s_) * 3.2, 0, 1)) * (.72 + .5 * s_)
    pet = np.sqrt(np.clip(1 - (w / np.maximum(width, 1e-4)) ** 2, 0, 1)) * (s_ > 0) * (s_ < 1); ring = np.sqrt(np.clip(1 - ((rr - .955) / .042) ** 2, 0, 1)) * .8; ri = np.sqrt(np.clip(1 - ((rr - .27) / .035) ** 2, 0, 1)) * .6
    bead = np.sqrt(np.clip(1 - (rr / .15) ** 2, 0, 1)); m = np.maximum.reduce([pet, ring, ri, bead]).astype(np.float32); g = np.where((s_ > -.02) | (rr > .9), i < done, done >= n); return m, (g & (m > .04)).astype(np.float32)
def plait(n, rows=2):
    """a mat of 2*rows strands that bounce between the edges at 45 degrees"""
    seg = []; p = 1. / rows
    for i in range(-rows - 1, n + rows + 1):
        a = np.array([i * p, 0.]); seg += [(a, a + [1, 1]), (np.array([i * p, 1.]), np.array([i * p + 1, 0.]))]
    return clean(seg)
def stars8(n, k=2, th=67.5):
    seg = []
    for i in range(-1, n + 1): seg += star(ngon((i + .5, .5), 8, .5, 0), th * D, k)
    return clean(seg)
def stars6(n):
    """hexagons side by side, corner up: stars of six and the rhombs between them"""
    seg = []; a = math.cos(math.pi / 6) * .5774 / 1.1547 * 1.0; a = .5 * math.cos(math.pi / 6)
    for i in range(-1, n + 2): seg += star(ngon((i * 2 * a, .5), 6, a, 0), 60 * D, 1)
    return clean(seg), 2 * a
def timber(H, W, k, seed=5):
    """fine straight-grained walnut, grain along x: returns (tone about 0, pores 0..1)"""
    st = lambda cx, cy, sd, o=2: (lambda a: a / a.std())(cv2.resize(cloud(int(H / (cy * k)) + 8, int(W / (cx * k)) + 8, 3, sd, o), (W, H), interpolation=cv2.INTER_CUBIC))
    warp = 2.2 * k * st(60, 16, seed); y = np.mgrid[0:H, 0:W][0].astype(np.float32) + warp; r = rnd(seed); nz = r.standard_normal(H + int(80 * k)).astype(np.float32)[:, None]; g = lambda q: (lambda a: np.interp(y + 40 * k, np.arange(len(a)), a / a.std()).astype(np.float32))(blur(nz, q * k)[:, 0])
    fib = cv2.GaussianBlur(rnd(seed + 1).standard_normal((H, W)).astype(np.float32), (0, 0), sigmaX=9 * k, sigmaY=.25 * k); fib /= fib.std(); por = sm(cv2.GaussianBlur(rnd(seed + 2).standard_normal((H, W)).astype(np.float32), (0, 0), sigmaX=3.2 * k, sigmaY=.20 * k) / cv2.GaussianBlur(rnd(seed + 2).standard_normal((H, W)).astype(np.float32), (0, 0), sigmaX=3.2 * k, sigmaY=.20 * k).std(), 1.9, 2.9)
    return .38 * g(.35) + .42 * g(1.3) + .26 * g(4.5) * (1 + .3 * st(40, 20, seed + 4)) + .42 * fib + .10 * st(50, 30, seed + 5), por
def nacre(H, W, K, seed=9):
    """mother of pearl: slow bands of light, faint growth lines"""
    a = cloud(H, W, 16 * K, seed, 3); b = np.sin(a * 5 + cloud(H, W, 7 * K, seed + 1, 2) * 1.4); return .62 + .16 * b + .08 * np.sin(a * 26)
def board(s, d, base=1., thick=3.2, r=1.6, seed=5):
    """a wooden board, d = signed distance to its edge"""
    m = d > 0; t, po = timber(s.H // s.ss, s.W // s.ss, s.k, seed); t = cv2.resize(t, (s.W, s.H)); po = cv2.resize(po, (s.W, s.H)); s.z = np.where(m, base + thick * edge_round(d, r) - .10 * po + .03 * t, s.z); s.only(m, wo=1., al=np.clip(.17 * (1 + .26 * t) * (1 - .55 * po), .03, .6), ro=.42, gr=0.); s.p[m] = 0
def inlay(s, m, kind, lift=.10, al=None, seed=9):
    """a flush piece of gold or mother-of-pearl with a soft edge"""
    d = dist_in(m) / s.K; s.z = np.where(m, s.z + .10 + lift + .28 * (1 - np.exp(-d / .35)) - .28, s.z)
    if kind == 'g': s.only(m, g=1., ro=-1., gr=0.); s.p[m] = 1; s.keep[m] = 1; s.gv[m] = .74
    else: s.only(m, pe=1., al=np.clip(nacre(s.H, s.W, s.K, seed) if al is None else al, .1, .95), ro=.26, gr=0.)
def marquetry(s, d, u, c, w, unit, phase=0., where=True):
    """khatam work: diamonds of mother-of-pearl and gold in turn, a gold bead in every notch, a wire on each side"""
    v = (d - c) / w; q = u / unit + phase; t = (q % 1) - .5; odd = (np.floor(q) % 2) == 1; dia = np.abs(t) * unit + np.abs(v) * w * .62 < unit * .43; ed = where & (np.abs(v) < .72)
    inlay(s, dia & ~odd & ed, 'p', al=np.clip(.50 * nacre(s.H, s.W, s.K, 3) / .62, .1, .8)); core = np.abs(t) * unit + np.abs(v) * w * .62; inlay(s, (core < unit * .43) & (core > unit * .29) & odd & ed, 'g'); inlay(s, (core < unit * .15) & odd & ed, 'g')
    b = np.minimum(np.hypot((np.abs(t) - .5) * unit, (np.abs(v) - .52) * w), 9); inlay(s, (b < .48) & where, 'g')
    for e in (-1, 1): inlay(s, (np.abs(d - c - e * w * .92) < .40) & where, 'g')
def ribbon(s, pts, width, lift=1.3, tail=9.):
    """a silk ribbon laid along points (pt); it rides over whatever lies under it"""
    P = np.array(pts, float); n = 160; from scipy.interpolate import CubicSpline; cl = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; C = CubicSpline(cl, P)(np.linspace(0, cl[-1], n)); best = np.full((s.H, s.W), 1e9, np.float32); U = np.zeros_like(best); V = np.zeros_like(best); acc = 0
    for a, b in zip(C, C[1:]):
        v = b - a; L = np.hypot(*v); v /= L; w = s.win(min(a[0], b[0]) - width, min(a[1], b[1]) - width, max(a[0], b[0]) + width, max(a[1], b[1]) + width); x, y = s.X[w] - a[0], s.Y[w] - a[1]; t = np.clip(x * v[0] + y * v[1], 0, L); q = np.hypot(x - t * v[0], y - t * v[1]); side = x * -v[1] + y * v[0]; m = q < best[w]; best[w] = np.where(m, q, best[w]); U[w] = np.where(m, acc + x * v[0] + y * v[1], U[w]); V[w] = np.where(m, side, V[w]); acc += L
    m = (np.abs(V) < width / 2) & (best < width / 2 + .2) & (U > 0) & (U < acc - tail * (1 - np.abs(V) / (width / 2))); under = cv2.dilate(s.z, np.ones((int(3 * s.K),) * 2)); under = blur(under, 2.2 * s.K); fold = 1.5 * np.sin(U / 11 + V / width * 1.5) + .9 * np.sin(U / 6.1 + 1) * (V / width) + .5 * np.cos(V / width * math.pi)
    rib = .035 * np.sin(U * 2 * math.pi / .9); hem = .22 * np.exp(-((np.abs(V) - width * .42) / .35) ** 2); s.z = np.where(m, np.maximum(under + lift + fold, s.z + .4) + rib + hem, s.z); s.only(m, si=1., al=.42 * (1 + .10 * np.sin(U * 2 * math.pi / .9)), ro=.42, gr=0.); s.p[m] = 0
def lifting(s, x, y, R, cellsize, seed=3, lift=1.):
    """leaf that has begun to come away: it cracks, the scales curl at the edge, a few are gone"""
    w = s.win(x - 1.7 * R, y - 1.7 * R, x + 1.7 * R, y + 1.7 * R); h, W_ = s.X[w].shape; wp = [cloud(h, W_, cellsize * 2 * s.K, seed + 5, 2) * .25] * 2; f1, f2, idm = voronoi(h, W_, cellsize * s.K, seed, .95, wp); ids, inv = np.unique(idm, return_inverse=True); inv = inv.reshape(idm.shape); r = rnd(seed)
    q = np.hypot(s.X[w] - x, s.Y[w] - y) / R + .22 * cloud(h, W_, R * .5 * s.K, seed + 8, 2); n = np.bincount(inv.ravel()); qc = np.bincount(inv.ravel(), q.ravel()) / n; gone = qc < r.uniform(.15, .75, len(ids)); amt = np.clip(1.15 - qc, 0, 1)[inv]
    had = s.g[w] > .5; crack = (f2 - f1 < .10 * np.clip(amt * 1.6, 0, 1)); g = had & ~gone[inv] & ~crack; s.z[w] += np.where(g, lift * amt * (.12 + 1.5 * f1 ** 2), 0); s.g[w] = np.where(had, g * 1., s.g[w]); s.keep[w] = 1; s.gr[w] = np.where(had & ~g, .5, s.gr[w])
def bloom(R, k, n=12):
    """the great rosette: two rings of petals with an engraved rib, and a pearl"""
    r = int(R * k + 2); y, x = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32) / k / R; rr = np.hypot(x, y); a = np.arctan2(x, -y); out = np.zeros_like(rr)
    for m, r0, r1, wd, hh, off in ((2 * n, .60, 1.0, .85, .62, 0.), (n, .26, .80, .98, .92, .5)):
        ph = (a * m / (2 * math.pi) + off) % 1 - .5; t = np.clip((rr - r0) / (r1 - r0), 0, 1); wmax = math.pi / m * (r0 + (r1 - r0) * .62) * wd; wv = wmax * np.sin(np.clip(t, 0, 1) ** .8 * math.pi) ** .62; dd = np.abs(ph) * 2 * math.pi / m * rr / np.maximum(wv, 1e-4); on = (dd < 1) & (t > 0) & (t < 1); p = hh * (np.clip(1 - dd ** 2.6, 0, 1) ** .55 * (.75 + .25 * np.sin(t * math.pi)) - .22 * np.exp(-(dd / .13) ** 2)); out = np.where(on, np.maximum(p, .05), out)
    b = rr / .20; out = np.where(b < 1.18, 0, out); return np.maximum(out, np.where(b < 1, np.sqrt(np.clip(1 - b ** 2, 0, 1)), 0)).astype(np.float32)
