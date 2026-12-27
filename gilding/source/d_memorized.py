import sys, time; from scene import *
X0, Y0, V, G = 22, 78, 66, 4; P = V + G                        # inner corner of the chest, volume, gap, pitch
CARE = 616; LENS = (104, 618, 48); ZOOM = 5.4; SPOT = (22 + 33 + 23, 78 + 33 + 5 * 70 - 17); CL = 752
STATE = {30: 1., 29: .5, 28: .2}
def place(j): i = j - 1; return X0 + V / 2 + (4 - i % 5) * P, Y0 + V / 2 + (i // 5) * P     # 1 at the top right, 30 at the bottom left
def build(k, spp, name='chest'):
    s = Scene(k=k, ss=2); t0 = time.time(); K = s.K; x1, y1 = X0 + 5 * V + 4 * G, Y0 + 6 * V + 5 * G; F = 15
    o = s.rect(X0 - F, Y0 - F, x1 + F, y1 + F, 2.5); board(s, o, base=1., thick=11, r=1.8); inn = s.rect(X0 - 1.5, Y0 - 1.5, x1 + 1.5, y1 + 1.5, 1); mid = F / 2 - .5
    hor = (s.Y < Y0 - 1.5) | (s.Y > y1 + 1.5); ver = (s.X < X0 - 1.5) | (s.X > x1 + 1.5); band = (o > 0) & (inn < 0)
    marquetry(s, o, s.X - X0, mid, 5.2, 346 / 40, 0, band & hor & ~ver); marquetry(s, o, s.Y - Y0, mid, 5.2, 416 / 48, 0, band & ver & ~hor)
    for cx in (X0 - F + mid + .5, x1 + F - mid - .5):
        for cy in (Y0 - F + mid + .5, y1 + F - mid - .5): s.stamp(rosette(5.6, 8, K), cx, cy, 1., 1.0)
    m = inn > 0; s.z = np.where(m, -9., s.z); s.only(m, al=.10, gr=0., ro=.8)
    r = rnd(4); box_ = {}
    for j in range(1, 31):
        cx, cy = place(j); d = s.rect(cx - V / 2, cy - V / 2, cx + V / 2, cy + V / 2, 2.4); w = s.win(cx - V / 2 - 1, cy - V / 2 - 1, cx + V / 2 + 1, cy + V / 2 + 1); q = d[w] > 0; tx, ty = r.normal(0, .022, 2); h = 8.5 + r.normal(0, .45)
        s.z[w] = np.where(q, h - 5 + 5 * edge_round(d[w], 2.6) + tx * (s.X[w] - cx) + ty * (s.Y[w] - cy), s.z[w]); s.al[w] = np.where(q, .30 * (1 + r.normal(0, .07)), s.al[w]); s.gr[w] = np.where(q, 1., s.gr[w]); s.ro[w] = np.where(q, -1, s.ro[w]); box_[j] = (cx, cy)
    vx = np.abs((s.X - X0) % P - V / 2); vy = np.abs((s.Y - Y0) % P - V / 2); on = (inn > 0) & (s.X > X0) & (s.X < x1) & (s.Y > Y0) & (s.Y < y1); dv = V / 2 - np.maximum(vx, vy); dv = np.where(on, dv, -9)
    vol = (np.clip((s.Y - Y0 + G / 2) // P, 0, 5) * 5 + np.clip((s.X - X0 + G / 2) // P, 0, 4)).astype(np.int32)
    def gilt(cx, cy):
        c = np.clip(((cx - X0 + G / 2) // P), 0, 4); rw = np.clip((cy - Y0 + G / 2) // P, 0, 5); j = (rw * 5 + (4 - c) + 1).astype(int); right = X0 + c * P + V; f = np.vectorize(lambda a: STATE.get(int(a), 0.))(j); return (right - cx) < f * V
    fr = np.zeros((s.H, s.W), np.float32)
    for j, f in STATE.items(): cx, cy = place(j); a = (np.abs(s.Y - cy) < V / 2) & (np.abs(s.X - cx) < V / 2) & (s.X > cx + V / 2 - f * V); fr[a] = 1
    s.line(dv, 3., .55, gold=fr, hgt=.5); calm = np.hypot((s.X - X0) % P - V / 2, (s.Y - Y0) % P - V / 2) < .207 * P - .5
    M = np.array([[P, 0, X0 + V / 2], [0, P, Y0 + V / 2]]); s.strapwork(star12(67.5, 3, (-1, 6), (-1, 7)), M, 2.5, dv > 3.8, gilt=gilt, calm=calm, rise=.95, pillow=.7, amp=.5, pearls=None, flowers=None, split=vol, leafed=True)
    # the page that needs care: there the leaf has begun to lift ; the ribbon leads to a glass that shows it close
    sx, sy = SPOT; lifting(s, sx, sy, 6.5, 2.4, lift=.9); LX, LY, LR = LENS; q = ZOOM * P; ccx, ccy = place(30); dl = LR - np.hypot(s.X - LX, s.Y - LY)
    m = dl > 0; s.z[m] = 1.4; s.only(m, al=.30, gr=1.); s.p[m] = 0; s.ro[m] = -1; s.gv[m] = .90
    s.strapwork(star12(67.5, 3, (-1, 2), (-1, 2)), np.array([[q, 0, LX + (ccx - sx) * ZOOM], [0, q, LY + (ccy - sy) * ZOOM]]), 2.5 * ZOOM, dl > .8, pearls=None, flowers=None, leafed=True, pillow=1.6, tilt=.02); lifting(s, LX, LY, 6.5 * ZOOM * .8, 9., seed=8, lift=3.)
    t = np.abs(dl - .6) / 1.9; m = t < 1; s.z = np.where(m, 7.5 + 2.2 * np.sqrt(np.clip(1 - t ** 2, 0, 1)), s.z); s.only(m, g=1., ro=-1.); s.gv[m] = 1.; s.keep[m] = 1; s.p[m] = 1
    clasp(s, CL, a=92); print('built', round(time.time() - t0)); s.render(name, spp)
from a_today import clasp
if __name__ == '__main__': build(float(sys.argv[1]), int(sys.argv[2]))
