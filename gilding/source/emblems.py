"""The three ways of the tasmee', as solid gold figures on the leather: a microphone, an open mushaf with a question on it, a pair of headphones."""
import sys, time; from scene_p import *
from PIL import Image, ImageDraw, ImageFont
S = 100; FONT = '/home/claude/quraani/assets/fonts/NotoNaskhArabic-Bold.ttf'
def tube(d, w, h): t = np.abs(d) / w; return np.where(t < 1, h * np.sqrt(np.clip(1 - t ** 2.2, 0, 1)), 0)
def seg(X, Y, a, b): v = np.array(b, float) - a; L = np.hypot(*v); v /= L; t = np.clip((X - a[0]) * v[0] + (Y - a[1]) * v[1], 0, L); return np.hypot(X - a[0] - t * v[0], Y - a[1] - t * v[1])
def rrect(X, Y, cx, cy, hw, hh, r): x, y = np.abs(X - cx) - hw + r, np.abs(Y - cy) - hh + r; return r - np.hypot(np.maximum(x, 0), np.maximum(y, 0)) - np.minimum(np.maximum(x, y), 0)
def dome(d, r, h): return h * edge_round(d, r)
def mic(X, Y):
    z = np.zeros_like(X); cx = 50
    d = rrect(X, Y, cx, 35, 14.5, 25, 14.5); body = dome(d, 13, 9.)
    u, v = (X - cx) + (Y - 35), (X - cx) - (Y - 35); q = 5.2; mesh = np.minimum(np.abs((u / q) % 1 - .5), np.abs((v / q) % 1 - .5)) * q
    grid = (Y < 37) & (d > 2.4); body -= np.where(grid, 1.5 * sm(mesh, .5, 1.15), 0)
    band = np.abs(Y - 39.5); body += np.where((d > 0) & (band < 2.6), 1.5 * np.sqrt(np.clip(1 - (band / 2.6) ** 2, 0, 1)), 0); body = np.where(d > 0, body, 0)
    for y in (47., 52.): body -= np.where(d > 1.6, .9 * sm(-np.abs(Y - y), -.9, -.35), 0)
    r = np.hypot(X - cx, Y - 39.); arc = np.where(Y > 39, np.abs(r - 24.2), np.hypot(np.abs(X - cx) - 24.2, Y - 39.)); arc = np.where((Y <= 39) & (Y > 31), np.abs(np.abs(X - cx) - 24.2), np.where(Y <= 31, np.hypot(np.abs(X - cx) - 24.2, Y - 31), arc))
    z = np.maximum(z, tube(arc, 3.3, 4.6)); z = np.maximum(z, tube(seg(X, Y, (cx, 64), (cx, 83)), 3.5, 4.6)); z = np.maximum(z, dome(rrect(X, Y, cx, 86.5, 19, 4.6, 4.6), 4.4, 5.4)); z = np.maximum(z, dome(5.6 - np.hypot(X - cx, (Y - 65.5)), 5, 6.2))
    return np.maximum(z, body)
def phones(X, Y):
    cx, cy = 50, 51.; R = 33.; r = np.hypot(X - cx, Y - cy); top = Y < cy + 2
    z = np.where(top, tube(r - R, 4.4, 5.2), 0); z = np.maximum(z, np.where(top & (Y < cy - 13), tube(r - R + .0, 6.4, 6.6), 0))
    z -= np.where(top & (Y < cy - 14.5) & (np.abs(r - R) < 6), 1.3 * sm(-np.abs(np.abs(r - R) - 2.6), -.8, -.3), 0)
    for s in (-1, 1):
        x = cx + s * R; z = np.maximum(z, tube(seg(X, Y, (x, cy - 2), (x, cy + 10)), 4.4, 5.2)); d = rrect(X, Y, x - s * 5.5, cy + 19, 8.6, 17, 8.2); cup = dome(d, 7.4, 9.4)
        cup -= np.where(d > 0, 1.6 * sm(-np.abs(d - 4.4), -.95, -.35), 0); z = np.maximum(z, np.where(d > 0, cup, 0)); d = rrect(X, Y, x + s * 5.2, cy + 19, 5.2, 11.4, 4.6); z = np.maximum(z, dome(d, 4.4, 6.8))
    return z
def ask(X, Y):
    """an open mushaf: its boards, the block of its pages rising from the spine, lines on the right page, the question on the left"""
    cx = 50.; ax = np.abs(X - cx); w = 41.; top = 25 - 6.4 * np.sin(np.clip(ax / w, 0, 1) ** .72 * math.pi) + 2.; h = 51.
    dy = np.minimum(Y - top, top + h - Y); d = np.minimum(dy, w - ax); d0 = np.minimum(np.minimum(Y - top + 4.4, top + h + 6 - Y), w + 4.6 - ax); z = dome(d0, 2.6, 2.8) * (d0 > 0)
    curl = 4.6 + 4.2 * np.sin(np.clip(ax / w, 0, 1) ** .6 * math.pi) - 3.4 * np.exp(-(ax / 3.2) ** 2); z = np.where(d > 0, np.maximum(z, 2.4 + curl * edge_round(d, 1.8)), z)
    f = np.where((d > 4.2) & (ax > 4.5), 1., 0); z -= np.where(d > 0, .9 * sm(-np.abs(d - 4.2), -.6, -.2) * (ax > 4.5), 0); u = Y - top
    for i in range(6): y = 11.2 + i * 5.7; z -= f * 1.25 * sm(-np.abs(u - y), -1.05, -.4) * ((X - cx) > 8.4 + (0)) * ((X - cx) < w - 7.6) * ((X - cx) > (8.4 if i < 5 else 20))
    k = X.shape[0] / (S + 12.); im = Image.new('L', X.shape[::-1]); g = ImageDraw.Draw(im); fo = ImageFont.truetype(FONT, int(44 * k)); b = g.textbbox((0, 0), '؟', font=fo); px, py = (cx - w / 2 - 1.2 + 6) * k, (50.5 + 6) * k; g.text((px - (b[0] + b[2]) / 2, py - (b[1] + b[3]) / 2), '؟', font=fo, fill=255); m = np.asarray(im) > 127; dq = dist_in(m) / k
    z -= f * 0; z += np.where(m, 3.2 * edge_round(dq, 2.2), 0); return np.where(d0 > 0, z, 0)
def build(name, gold, k=4., spp=28):
    s = Scene(W0=S, H0=S, k=k, ss=2); s.skin(s.rect(-60, -60, 160, 160), base=1.); m = dict(mic=mic, ask=ask, phones=phones)[name](s.X, s.Y); m = blur(m.astype(np.float32), .35 * s.K); on = m > .25
    m = m * (1. if gold else .8); s.z += np.where(on, m, 0); s.g = np.where(on, 1. if gold else 0., s.g); s.p = np.maximum(s.p, blur(on.astype(np.float32), .8 * s.K)); s.render(f'p_{name}_' + 'bg'[int(gold)], spp, worn=.06)
if __name__ == '__main__':
    for n in sys.argv[1].split(','):
        for g in (0, 1): build(n, g)
