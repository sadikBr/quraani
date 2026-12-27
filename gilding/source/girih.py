"""Weave a line pattern: merge, find crossings, alternate over/under exactly, raster to a height map and an id map."""
import numpy as np, math, cv2
from collections import defaultdict, deque
def key(p): return (round(p[0] * 2e4), round(p[1] * 2e4))
def clean(segs):
    """unique, then join pieces lying on one line that share an end point where the line goes straight on"""
    S = {}
    for a, b in segs:
        if np.linalg.norm(a - b) < 1e-6: continue
        k = tuple(sorted((key(a), key(b)))); S[k] = (np.array(a, float), np.array(b, float))
    segs = list(S.values()); at = defaultdict(list)
    for i, (a, b) in enumerate(segs): at[key(a)].append((i, 0)); at[key(b)].append((i, 1))
    par = list(range(len(segs)))
    nxt = {}
    for k, L in at.items():
        for x in range(len(L)):
            for y in range(x + 1, len(L)):
                i, ei = L[x]; j, ej = L[y]
                di = segs[i][1 - ei] - segs[i][ei]; dj = segs[j][1 - ej] - segs[j][ej]
                c = np.dot(di, dj) / np.linalg.norm(di) / np.linalg.norm(dj)
                if c < -1 + 1e-7: nxt[(i, ei)] = (j, ej); nxt[(j, ej)] = (i, ei)
    seen = set(); out = []
    for i in range(len(segs)):
        if i in seen: continue
        ends = []
        for e in (0, 1):
            cur = (i, e); seen.add(i)
            while cur in nxt:
                j, ej = nxt[cur]
                if j == i: break
                seen.add(j); cur = (j, 1 - ej)
            ends.append(segs[cur[0]][cur[1]])
        out.append((ends[0], ends[1]))
    return out
def weave(segs):
    n = len(segs); A = np.array([s[0] for s in segs]); B = np.array([s[1] for s in segs]); d = B - A; L = np.linalg.norm(d, axis=1)
    cross = []; per = [[] for _ in range(n)]
    for i in range(n):
        r = d[i]; q = A - A[i]; det = -r[0] * d[:, 1] + r[1] * d[:, 0]
        with np.errstate(all='ignore'):
            t = (-q[:, 0] * d[:, 1] + q[:, 1] * d[:, 0]) / det; u = (r[0] * q[:, 1] - r[1] * q[:, 0]) / det
        for j in np.where((abs(det) > 1e-9) & (t > 1e-5) & (t < 1 - 1e-5) & (u > 1e-5) & (u < 1 - 1e-5))[0]:
            if j > i: c = len(cross); cross.append((i, int(j))); per[i].append((t[j], c)); per[j].append((u[j], c))
    for p in per: p.sort()
    ends = defaultdict(list)
    for i in range(n): ends[key(A[i])].append((i, 0)); ends[key(B[i])].append((i, 1))
    # links between neighbouring crossings along a strand
    link = defaultdict(list)
    for i in range(n):
        for (t0, c0), (t1, c1) in zip(per[i], per[i][1:]): link[(c0, i)].append((c1, i)); link[(c1, i)].append((c0, i))
    for k, Lk in ends.items():
        if len(Lk) == 2:
            (i, ei), (j, ej) = Lk
            if per[i] and per[j]:
                a = (per[i][0 if ei == 0 else -1][1], i); b = (per[j][0 if ej == 0 else -1][1], j)
                link[a].append(b); link[b].append(a)
    over = {}; bad = 0
    for c0 in range(len(cross)):
        if (c0, cross[c0][0]) in over: continue
        i, j = cross[c0]; over[(c0, i)] = True; over[(c0, j)] = False; Q = deque([(c0, i), (c0, j)])
        while Q:
            x = Q.popleft()
            for y in link[x]:
                w = not over[x]
                if y in over: bad += over[y] != w; continue
                c, s = y; o = cross[c][0] if cross[c][1] == s else cross[c][1]
                over[y] = w; over[(c, o)] = not w; Q.append(y); Q.append((c, o))
    return per, over, bad, len(cross), ends
def raster(segs, M, shape, w, amp=.35, ids=False):
    """M: 2x3 pattern->pixel (similarity); w: strap width in px. returns z (strap height, -inf outside), dist to centre (0..1), t-phase"""
    per, over, bad, nc, ends = weave(segs); H, W = shape
    z = np.full((H, W), -9., np.float32); q = np.ones((H, W), np.float32); along = np.zeros((H, W), np.float32)
    P = lambda p: M[:, :2] @ p + M[:, 2]
    pid = np.zeros((H, W), np.int32); up_ = {}
    def find(a):
        while up_.setdefault(a, a) != a: a = up_[a]
        return a
    nu = [sum(not over[(c, i)] for _, c in per[i]) for i in range(len(segs))]
    for k, Lk in ends.items():
        if len(Lk) == 2: (i, ei), (j, ej) = Lk; up_[find(i * 64 + (nu[i] if ei else 0) + 1)] = find(j * 64 + (nu[j] if ej else 0) + 1)
    for i, (a, b) in enumerate(segs):
        pa, pb = P(a), P(b); L = np.linalg.norm(pb - pa); u = (pb - pa) / L
        ext = [0, 0]
        for e, pt in ((0, a), (1, b)):
            Lk = [x for x in ends[key(pt)] if x[0] != i]
            if len(Lk) == 1:
                j, ej = Lk[0]; o = segs[j][1 - ej] - segs[j][ej]; me = (segs[i][1 - e] - segs[i][e])
                c = np.dot(o, me) / np.linalg.norm(o) / np.linalg.norm(me); ang = math.acos(max(-1, min(1, c)))  # inner angle
                ext[e] = min(w / 2 / math.tan(max(ang, .2) / 2), w * 3)
        lo = np.minimum(pa, pb) - w - max(ext); hi = np.maximum(pa, pb) + w + max(ext)
        x0, y0 = max(0, int(lo[0])), max(0, int(lo[1])); x1, y1 = min(W, int(hi[0]) + 2), min(H, int(hi[1]) + 2)
        if x1 <= x0 or y1 <= y0: continue
        Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32); X = X - pa[0]; Y = Y - pa[1]
        t = X * u[0] + Y * u[1]; d = np.abs(-X * u[1] + Y * u[0]) / (w / 2)
        kt = [x[0] * L for x in per[i]]; kv = [1. if over[(x[1], i)] else -1. for x in per[i]]
        if not kt: kt, kv = [0], [0]
        kt = [min(-ext[0], kt[0] - 1)] + kt + [max(L + ext[1], kt[-1] + 1)]; kv = [0.] + kv + [0.]
        s = np.interp(t, kt, np.arange(len(kt))); f = s - np.floor(s); f = f * f * (3 - 2 * f); k0 = np.floor(s).astype(int); kv = np.array(kv + [kv[-1]], np.float32)
        lift = kv[k0] * (1 - f) + kv[k0 + 1] * f
        zz = lift * amp + 1
        inside = (d <= 1) & (t >= -ext[0]) & (t <= L + ext[1])
        cz, cq, ca = z[y0:y1, x0:x1], q[y0:y1, x0:x1], along[y0:y1, x0:x1]
        up = inside & (zz > cz + .02); same = inside & (np.abs(zz - cz) <= .02) & (d < cq)
        m = up | same; cz[m] = np.where(same, np.maximum(zz, cz), zz)[m]; cq[m] = d[m]; ca[m] = t[m]
        if ids:
            uk = np.array([x[0] * L for x in per[i] if not over[(x[1], i)]] or [1e9]); root = np.array([find(i * 64 + n_ + 1) for n_ in range(len(uk) + 1)]); pid[y0:y1, x0:x1][m] = root[np.searchsorted(uk, t[m])]
    return (z, q, along, bad, nc, pid) if ids else (z, q, along, bad, nc)
