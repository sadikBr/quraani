import numpy as np, cv2
def rnd(s): return np.random.default_rng(s)
def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_REFLECT)
def cloud(H, W, cell, seed, oct=4, gain=.5):
    """smooth value noise with several octaves, zero mean, about unit spread"""
    r = rnd(seed); o = np.zeros((H, W), np.float32); a = 1.
    for k in range(oct):
        c = max(cell / 2 ** k, 1.01); g = r.standard_normal((int(H / c) + 4, int(W / c) + 4)).astype(np.float32)
        big = cv2.resize(g, None, fx=c, fy=c, interpolation=cv2.INTER_CUBIC); oy, ox = int(c), int(c); o += a * big[oy:oy + H, ox:ox + W]; a *= gain
    return o / o.std()
def voronoi(H, W, cell, seed, jitter=.9, warp=None):
    """F1 and F2 distances to jittered points, in cells"""
    r = rnd(seed); gh, gw = int(H / cell) + 6, int(W / cell) + 6; j = r.random((gh, gw, 2)).astype(np.float32) * jitter + (1 - jitter) / 2
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X = X / cell + 2; Y = Y / cell + 2
    if warp is not None: X += warp[0]; Y += warp[1]
    X = np.clip(X, 1.01, gw - 2.01); Y = np.clip(Y, 1.01, gh - 2.01)
    ix, iy = X.astype(np.int32), Y.astype(np.int32); f1 = np.full((H, W), 9., np.float32); f2 = f1.copy(); idm = np.zeros((H, W), np.int32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            a, b = iy + dy, ix + dx; p = j[a, b]; D = np.hypot(b + p[..., 0] - X, a + p[..., 1] - Y)
            m = D < f1; f2 = np.where(m, f1, np.minimum(f2, D)); f1 = np.where(m, D, f1); idm = np.where(m, a * gw + b, idm)
    return f1, f2, idm
def goat(H, W, k, seed=1):
    """goatskin grain, height about 0..1 ; k = px per pt"""
    w = [cloud(H, W, 14 * k, seed + 5, 2) * .5, cloud(H, W, 14 * k, seed + 6, 2) * .5]
    f1, f2, _ = voronoi(H, W, 2.3 * k, seed, .95, w); peb = np.clip((f2 - f1) * 1.7, 0, 1) ** .55
    g1, g2, _ = voronoi(H, W, 1.05 * k, seed + 9, .95, w); fine = np.clip((g2 - g1) * 1.8, 0, 1) ** .6
    size = .5 + .5 * np.tanh(cloud(H, W, 40 * k, seed + 2, 3))       # the skin is not even: tight here, open there
    g = peb * (.55 + .45 * size) + .35 * fine + .10 * cloud(H, W, 3 * k, seed + 3, 3) + .10 * cloud(H, W, 30 * k, seed + 4, 3)
    return blur(g.astype(np.float32), .28 * k)
