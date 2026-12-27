import sys, time; from scene import *; from a_today import clasp
N, PX, GAPX, YT = 5, 33.6, 8, 122; EDGE = 312; R1 = [394, 450, 506]; R2 = [618, 674]; CL = 766
def khatam(s, cx, cy, R):
    a = R * math.cos(math.pi / 4); u, v = s.X - cx, s.Y - cy; c = math.sqrt(.5); return np.maximum(a - np.maximum(np.abs(u), np.abs(v)), a - np.maximum(np.abs(u + v), np.abs(u - v)) * c)
def cell(col, row): return (195 + GAPX / 2 + PX * (N - col - .5) if col < N else 195 - GAPX / 2 - PX * (col - N + .5)), YT + PX * (row + .5)     # col 0 at the far right
def slot(s, x0, y0, x1, y1, r=9):
    d = s.rect(x0, y0, x1, y1, r); s.z -= 1.5 * sm(d, -.2, 1.6); s.al *= 1 - .16 * sm(d, 0, 1.2)
def plate(s, x0, y0, x1, y1, r=7):
    d = s.rect(x0, y0, x1, y1, r); m = d > 0; s.z = np.where(m, np.median(s.z[m]) + 2.4 * edge_round(d, 1.8) - .35 * np.exp(-((d - 3.4) / .35) ** 2), s.z); s.only(m, g=1., gr=0.); s.p[m] = 1; s.keep[m] = 1
def build(k, spp, name='talqin'):
    s = Scene(k=k, ss=2); t0 = time.time(); K = s.K; board(s, s.rect(-60, -60, 450, EDGE, 0), base=1., thick=6, r=1.6)
    d = EDGE - s.Y; marquetry(s, d, s.X, 9.5, 5.2, 390 / 45)
    for r_ in range(N):
        for c in range(2 * N):
            cx, cy = cell(c, r_); w = s.win(cx - 19, cy - 19, cx + 19, cy + 19); side = c < N; i = c if side else c - N; q = (N - 1 - r_)
            on = (i >= q) if side else (i <= r_); dd = khatam(s, cx, cy, PX / 2 - .7) if not on else khatam(s, cx, cy, PX / 2 - .5)
            if on: inlay(s, (dd > 0) & (dd < 1.05), 'g', lift=.35); inlay(s, dd > 1.55, 'g' if side else 'p', lift=.25, seed=20 + c + 11 * r_)
            else: s.z -= .9 * np.exp(-((dd - .7) / .6) ** 2)
    for y in (R1[2], R2[0]): pass
    slot(s, 20, R1[2] - 21, 176, R1[2] + 21); plate(s, 99, R1[2] - 18, 173, R1[2] + 18)
    slot(s, 20, R2[0] - 21, 212, R2[0] + 21); plate(s, 85, R2[0] - 18, 147, R2[0] + 18)
    x0, y0 = 20, R2[1] - 15; slot(s, x0, y0, x0 + 56, y0 + 30, 15); d = s.rect(x0 + 1.5, y0 + 1.5, x0 + 54.5, y0 + 28.5, 13.5); m = d > 0; s.only(m, en=1., al=.30 * (.7 + .3 * sm(d, 0, 6)), ro=.4)
    rr = np.hypot(s.X - x0 - 15, s.Y - y0 - 15); m = rr < 12; s.z = np.where(m, float(np.median(s.z[m])) + 3.2 * np.sqrt(np.clip(1 - (rr / 12) ** 4, 0, 1)) - .5 * np.exp(-((rr - 7) / .5) ** 2), s.z); s.only(m, g=1., ro=-1.); s.keep[m] = 1
    clasp(s, CL, a=100); print('built', round(time.time() - t0)); s.render(name, spp, dome=lambda x, y: -7 * ((x - 195) / 195) ** 2)
if __name__ == '__main__': build(float(sys.argv[1]), int(sys.argv[2]))
