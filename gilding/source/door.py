"""The ayah's sciences and what is done with it: a tall door of tooled leather with a lobed arch in it, and the eight-pointed star an action is struck on."""
import sys, time; from scene_p import *
W, H = 200, 430; CX, CY = 100, 111; RM, RHO, N, A0 = 56., 16., 7, 14.; PITCH = 7.6; F = 15.; FOOT = 33.; FLOWER = (100, 63, 14.)
def at(deg, r): return CX + r * math.cos(deg * D), CY - r * math.sin(deg * D)
def door(gold, k=3., spp=24, name=None):
    s = Scene(W0=W + 40, H0=H + 40, k=k, ss=2); X, Y, K = s.X - 20, s.Y - 20, s.K; one = 1. if gold else 0.; full = np.full_like(X, one); xg = -1e9 if gold else 1e9
    d = s.rect(20, 20, 20 + W, 20 + H, 5); s.skin(d, base=1.2, thick=3.4, r=3.4)
    # the opening: seven lobes round the arc, then straight down to a sill
    m = np.hypot(X - CX, Y - CY) < RM * math.cos(math.pi / N / 2 * 1.2)
    for i in range(N): x, y = at(-A0 + (180 + 2 * A0) * i / (N - 1), RM); m |= np.hypot(X - x, Y - y) < RHO
    jx = 70.; m |= (np.abs(X - CX) < jx) & (Y > CY + 12) & (Y < H - FOOT)
    w = -sdf(m) / K; inside = d > F + .8; lim = lambda v: np.where(inside, v, -99)
    s.z -= 1.5 * sm(-w, -.5, 3.) + np.where(inside & (w > 0), .3, 0)                                                            # the leather within lies lower
    field = inside & (w > 12.) & (Y < CY + 46)
    S = 58.; M = np.array([[S, 0, 20 + CX], [0, S, 20 + CY - S * 1.32]]); s.strapwork(star12(67.5, 3, (-4, 5), (-4, 5)), M, 3.2, field, gilt_x=xg, rise=.8, pillow=1., pearls=(1.9, 2.6, .56), flowers=4.6, fmax=8.6, petals=10)
    # the moulding of the arch: a raised strap between two lines
    t = np.abs(w - 4.6) / 3.1; q = (t < 1) & inside; s.z += np.where(q, 2.1 * np.sqrt(np.clip(1 - t ** 2.4, 0, 1)), 0); s.g = np.where(q, one, s.g); s.p = np.maximum(s.p, ((w > 0) & (w < 9.4) & inside) * 1.)
    s.line(lim(w), .6, .5, gold=full); s.line(lim(w), 10.4, .75, gold=full, hgt=.7);
    x, y, R = FLOWER; s.rosette_mark(20 + x, 20 + y, R, 10 if gold else 0, hgt=2.6)
    # the edge: a cord between two lines, a flower in each corner
    horiz = np.minimum(Y, H - Y) < np.minimum(X, W - X); u = np.where(horiz, np.abs(X - CX), Y)
    s.rope(d, u, 4.6, 11.6, PITCH, gold=full, hgt=.65); s.line(d, 2.6, .55, gold=full); s.line(d, F, .7, gold=full); mid = 8.1; base = float(np.median(s.z[(d > 3.4) & (d < 4.2)]))
    for bx, by in [(mid, mid), (W - mid, mid), (mid, H - mid), (W - mid, H - mid)]:
        q = np.hypot(X - bx, Y - by) < 7.2; s.z = np.where(q, base, s.z); s.g[q] = 0; s.stamp(rosette(6.6, 8, K), 20 + bx, 20 + by, one, 1.5)
    s.render(name or 'p_door_' + 'bg'[int(gold)], spp, worn=.2)
def khatam(cx, cy, R): return [(cx + (R if i % 2 == 0 else R * math.cos(45 * D) / math.cos(22.5 * D)) * math.cos(i * 22.5 * D), cy + (R if i % 2 == 0 else R * math.cos(45 * D) / math.cos(22.5 * D)) * math.sin(i * 22.5 * D)) for i in range(16)]
def seal(kind, k=4., spp=28):
    """kind: b the blind strike, g its gilded edge, f gold all over (for one that is on)"""
    s = Scene(W0=130, H0=130, k=k, ss=2); d = s.poly(khatam(65, 65, 54)); one = 0. if kind == 'b' else 1.; full = np.full_like(s.X, one); s.skin(d, base=1.2, thick=4.2, r=4.)
    s.z -= .9 * sm(d, 12.4, 14.4); s.line(d, 4.4, 1.5, gold=full, hgt=1.3); dh, dm = dots_along(s.H, s.W, (np.clip(d, 0, 99) * s.K).astype(np.float32), 8.4, 4.1, 1.25, s.K); keep = (d > 6.6) & (d < 10.4); s.z += dh * .95 * keep; s.g = np.maximum(s.g, dm * keep * one); s.p = np.maximum(s.p, dm * keep); s.line(d, 12.2, .8, gold=full, hgt=.7)
    if kind == 'f': q = d > -.2; s.g = np.where(q, 1., s.g); s.p = np.where(q, 1., s.p); s.gr = np.where(q, 0, s.gr); s.gv = np.where(q & (d > 13), .80, s.gv)
    s.render('p_seal_' + kind, spp, worn=0. if kind == 'f' else .1)
if __name__ == '__main__':
    t = time.time(); a = sys.argv; (door if a[1] == 'door' else seal)(*([int(a[2])] if a[1] == 'door' else [a[2]]), *(float(v) for v in a[3:4]), *(int(v) for v in a[4:5])); print('modelled', round(time.time() - t))
