"""Shared pieces of the leather relief. All sizes in pt; k = pixels per pt."""
import numpy as np, cv2, math, json, subprocess, os
from noise import *; from girih import *; from pic import *
D = math.pi / 180
def star12(th=67.5, kk=4, ni=(-1, 2), nj=(-1, 2)):
    """pattern of regular 12-gons, squares and triangles on a unit square lattice; one star in every cell"""
    a = .5; s = 2 * a * math.tan(math.pi / 12); seg = []; th *= D
    for i in range(*ni):
        for j in range(*nj):
            seg += star(ngon((i, j), 12, a, 0), th, kk); q = (i + .5, j + .5); sq = ngon(q, 4, s / 2, math.pi / 2)
            seg += star(sq, th, 1)
            for m in range(4):
                A, B = sq[m], sq[(m + 1) % 4]; mid = (A + B) / 2; o = mid - np.array(q); o /= np.linalg.norm(o)
                seg += star([A, B, mid + o * s * math.sqrt(3) / 2], th, 1)
    return clean(seg)
def dist_in(m): return cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE).astype(np.float32)
def sdf(m): return dist_in(m) - dist_in(~m)          # >0 inside, px
def sm(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def poly_mask(H, W, pts, k):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(np.array(pts) * k * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m > 127
def edge_round(d, r):                                # height 0..1 of a rounded edge, d px inside, r px radius
    t = np.clip(d / r, 0, 1); return np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
def strap_profile(q):                                # flat strap, soft shoulders, two fine incised lines
    h = np.clip(1 - np.clip((q - .55) / .45, 0, 1) ** 2.2, 0, 1) ** .8
    return h
def dots_along(H, W, dist, d0, step, r, k, keep=None):
    """a row of round punches that follows the contour at distance d0 inside every field"""
    m = (dist > d0 * k).astype(np.uint8); cs, _ = cv2.findContours(m, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); out = np.zeros((H, W), np.float32); mk = np.zeros((H, W), bool); R = int(r * k + 3)
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
    for c in cs:
        c = c[:, 0, :].astype(np.float32)
        if len(c) < 12: continue
        c = np.vstack([c, c[:1]]); pad = 9; e = np.vstack([c[-pad - 1:-1], c, c[1:pad + 1]]); e = cv2.GaussianBlur(e, (1, 0), 0, sigmaY=2.2) if len(e) > 20 else e; c = e[pad:-pad]
        L = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; n = max(3, int(round(L[-1] / (step * k))))
        for t in np.arange(n) * L[-1] / n:
            x = np.interp(t, L, c[:, 0]); y = np.interp(t, L, c[:, 1]); X, Y = int(x), int(y)
            if X < R or Y < R or X >= W - R or Y >= H - R: continue
            if keep is not None and not keep[Y, X]: continue
            dd = np.hypot(xx - (x - X), yy - (y - Y)) / (r * k); h = np.sqrt(np.clip(1 - dd ** 2, 0, 1)); s = np.s_[Y - R:Y + R + 1, X - R:X + R + 1]
            out[s] = np.maximum(out[s], h); mk[s] |= dd < 1
    return out, mk
def glyph(name, H, W, cx, cy, width, k):
    g = cv2.imread(f'/tmp/craft/glyph/{name}.png', 0).astype(np.float32) / 255; ys, xs = np.where(g > .1); g = g[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    s = width * k / g.shape[1]; g = cv2.resize(g, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); o = np.zeros((H, W), np.float32)
    y0, x0 = int(cy * k - g.shape[0] / 2), int(cx * k - g.shape[1] / 2); o[y0:y0 + g.shape[0], x0:x0 + g.shape[1]] = g; return np.clip(o, 0, 1)
def gold_leaf(H, W, k, seed):
    """hand laid leaf: roughness, crinkle height, and a slow field that says where it has thinned"""
    c = cloud(H, W, 60 * k, seed, 3); f = cloud(H, W, 5 * k, seed + 1, 4); fine = cloud(H, W, 1.3 * k, seed + 2, 2)
    ro = np.clip(.25 + .05 * c + .03 * f, .15, .5); cr = .022 * f + .008 * fine + .09 * cloud(H, W, 22 * k, seed + 3, 2)
    return ro, cr, .9 * cloud(H, W, 46 * k, seed + 4, 2) + .45 * f + .35 * fine
def stage(name, z, m1, m2, ro, al, gv=None, **meta):
    """hands the relief over in slabs: slab files are lit one after another by light.py once this process has let go of its memory"""
    os.makedirs('/tmp/craft/out', exist_ok=True); H, W = z.shape; k = 1 / meta['px']; W0, H0 = meta['view']; pad = (H / k - H0) / 2; gv = np.full_like(z, .86) if gv is None else gv; n = meta.pop('slabs', 1); ov = 6; mg = 46
    for i in range(n):
        a = H0 * i / n - (ov if i else 0); b = H0 * (i + 1) / n + (ov if i < n - 1 else 0); r0 = max(0, int(round((a - mg + pad) * k))) if i else 0; r1 = min(H, int(round((b + mg + pad) * k))) if i < n - 1 else H
        mid = ((a + b) / 2 + pad) * k - (r0 + r1 - 1) / 2 - .5            # how far the slab's view lies from the middle of its mesh, in px
        f = lambda q: q[r0:r1].astype(np.float32); np.savez(f'/tmp/craft/out/{name}.{i}.in.npz', z=f(z), m1=f(m1), m2=f(m2), ro=f(ro), al=f(al), gv=f(gv), meta=json.dumps({**meta, 'view': [W0, b - a], 'shift': mid / k, 'span': [a, b], 'H0': H0}))
    open(f'/tmp/craft/out/{name}.todo', 'w').write(str(n))

def down(a, H, W): return cv2.resize(a.astype(np.float32), (W, H), interpolation=cv2.INTER_AREA)
def centroid_x(pid, mask, X):
    n = int(pid.max()) + 1; f = pid.ravel(); m = mask.ravel().astype(np.float32); c = np.bincount(f, m, n); return np.bincount(f, X.ravel() * m, n) / np.maximum(c, 1), c
def rosette(R, n=8, k=3.):
    """a small finishing tool: a flower of n petals round a bead ; returns height 0..1 (0 = nothing)"""
    r = int(R * k + 2); y, x = np.mgrid[-r:r + 1, -r:r + 1].astype(np.float32) / k / R; rr = np.hypot(x, y); a = np.arctan2(y, x); ph = (a * n / (2 * math.pi)) % 1 - .5
    w = np.abs(ph) * 2 * math.pi / n * rr; t = (rr - .34) / .60; width = .34 * np.sqrt(np.clip(t, 0, 1)) * np.sqrt(np.clip(1.02 - t, 0, 1)) * 1.55 * (4.2 / n) ** .5
    pet = np.sqrt(np.clip(1 - (w / np.maximum(width, 1e-4)) ** 2, 0, 1)) * (t > 0) * (t < 1); bead = np.sqrt(np.clip(1 - (rr / .24) ** 2, 0, 1)); return np.maximum(pet * .8, bead).astype(np.float32)
def put(dst, m, x, y, mode=np.maximum):
    h, w = m.shape; x0, y0 = int(round(x - w / 2)), int(round(y - h / 2)); X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + w, dst.shape[1]), min(y0 + h, dst.shape[0])
    if X1 > X0 and Y1 > Y0: dst[Y0:Y1, X0:X1] = mode(dst[Y0:Y1, X0:X1], m[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0])
def cartouche(H, W, cx, cy, a, e, b, k):
    """title field with ogee ends: straight part 2a, ends e, half height b ; returns signed distance in pt"""
    s = np.linspace(0, 1, 40); up = b * ((1 - s) * .42 + .58 * (.5 + .5 * np.cos(math.pi * s))); xs = a + e * s
    q = [(cx + x, cy - y) for x, y in zip(xs, up)] + [(cx + x, cy + y) for x, y in zip(xs[::-1], up[::-1])]; q += [(2 * cx - x, 2 * cy - y) for x, y in q]
    return sdf(poly_mask(H, W, q, k)) / k
