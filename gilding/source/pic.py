"""Exact polygons-in-contact construction. A pattern is a list of straight segments; every corner lies on a mirror axis."""
import numpy as np, math
def ngon(c, n, apo, rot):           # edge normals at rot + k*2pi/n
    R = apo / math.cos(math.pi / n)
    return [np.array([c[0] + R * math.cos(rot + (k - .5) * 2 * math.pi / n), c[1] + R * math.sin(rot + (k - .5) * 2 * math.pi / n)]) for k in range(n)]
def rays(poly, th):
    out = []; n = len(poly); cen = sum(poly) / n
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]; m = (a + b) / 2; e = (b - a) / np.linalg.norm(b - a)
        nrm = np.array([-e[1], e[0]])
        if np.dot(cen - m, nrm) < 0: nrm = -nrm
        out.append((m, math.cos(th) * e + math.sin(th) * nrm, -math.cos(th) * e + math.sin(th) * nrm))
    return out
def meet(p, d, q, e):
    A = np.array([[d[0], -e[0]], [d[1], -e[1]]]); det = np.linalg.det(A)
    if abs(det) < 1e-9: return None
    s, t = np.linalg.solve(A, q - p)
    return (s, t, p + s * d) if s > 1e-6 and t > 1e-6 else None
def star(poly, th, k=1):
    """ray of edge i (towards i+1) meets the mirror ray of edge i+k"""
    R = rays(poly, th); n = len(R); seg = []
    for i in range(n):
        j = (i + k) % n; r = meet(R[i][0], R[i][1], R[j][0], R[j][2])
        if r is None: continue
        seg += [(R[i][0], r[2]), (R[j][0], r[2])]
    return seg
def greedy(poly, th):
    R = rays(poly, th); n = len(R); c = []
    for i in range(n):
        for j in range(n):
            if i == j: continue
            r = meet(R[i][0], R[i][1], R[j][0], R[j][2])
            if r: c.append((r[0] + r[1], i, j, r[2]))
            elif np.dot(R[i][1], R[j][2]) < -1 + 1e-6:   # face to face on one line
                v = R[j][0] - R[i][0]
                if abs(v[0] * R[i][1][1] - v[1] * R[i][1][0]) < 1e-6: c.append((np.linalg.norm(v), i, j, (R[i][0] + R[j][0]) / 2))
    c.sort(key=lambda x: x[0]); ua, ub, seg = set(), set(), []
    for L, i, j, p in c:
        if i in ua or j in ub: continue
        ua.add(i); ub.add(j); seg += [(R[i][0], p), (R[j][0], p)]
    return seg
