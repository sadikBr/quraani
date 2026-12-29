"""The medallions: a round board of leather for `n` parts, each with its share of one pattern; and the small ones, struck
into the leather, with a petal a part. Parts run from the top toward the right."""
import sys; from scene_p import *
WIN = 96; R0 = 168; SW = 3.2; ROPE = 69
def per(n): return n * math.ceil(20 / n)                      # vertices of the pattern: a whole number for every part
def big(n, gold, k=3., spp=24, R=R0, win=WIN, name=None):
    s = Scene(W0=350, H0=350, k=k, ss=2); cx = cy = 175; x, y = s.X - cx, s.Y - cy; rr = np.hypot(x, y); a = np.arctan2(x, -y); one = 1. if gold else 0.; g1 = np.full_like(rr, one)
    lobes = n if n >= 13 else per(n); lobe = np.abs(np.sin(a * lobes / 2)); edge = sdf((R - 7 + 7 * lobe ** .75) - rr > 0) / s.K                      # a soft scallop
    s.skin(edge, base=1.2, thick=3.4, r=4.); s.line(edge, 4.2, .75, gold=g1)
    m = per(n); p = 2 * math.pi / m; ro, ri = R - 16, win + 15; q = lambda r, t: np.array([r * math.sin(t), -r * math.cos(t)]); seg = [(q(ro, p * i), q(ri, p * (i + e))) for i in range(m) for e in (1.5, -1.5)]
    s.z -= .9 * (sm(ro + 3 - rr, 0, 2) * sm(rr - ri + 3, 0, 2)); zone = (rr < ro + 1.5) & (rr > ri - 1.5)
    for r in (ro + 3.2, ri - 3.2): s.line(r - rr, 0, .7, gold=g1)
    s.strapwork(seg, np.array([[1., 0, cx], [0, 1., cy]]), SW, zone, gilt_x=-9999 if gold else 9999, rise=1., pillow=1.2, pearls=(2.6, 3., .6), flowers=4.6, fmax=10., petals=8)
    c = rr - win; s.rope(c, a * (win + 6), 1.6, 9.4, 2 * math.pi * (win + 6) / ROPE, gold=1.); s.line(c, .4, .7, gold=1.); s.line(c, 10.4, .6, gold=1.); s.z -= 1.2 * sm(-c, 0, 2.5)
    s.render(name or f'p_sh{n}_' + 'bg'[gold], spp)
def weave(gold, k=3., spp=24, name=None, R=R0, win=92, n=24, ways=(2.5, -2.5), sw=2.7):
    """the adhkar's medallion: rays woven close about its window, twenty-four parts to gild from the top toward the right"""
    s = Scene(W0=350, H0=350, k=k, ss=2); cx = cy = 175; x, y = s.X - cx, s.Y - cy; rr = np.hypot(x, y); a = np.arctan2(x, -y); one = 1. if gold else 0.; g1 = np.full_like(rr, one)
    lobe = np.abs(np.sin(a * n / 2)); edge = sdf((R - 7 + 7 * lobe ** .75) - rr > 0) / s.K; s.skin(edge, base=1.2, thick=3.4, r=4.); s.line(edge, 4.2, .75, gold=g1)
    p = 2 * math.pi / n; ro, ri = R - 15.5, win + 14.5; q = lambda r, t: np.array([r * math.sin(t), -r * math.cos(t)]); seg = [(q(ro, p * (i + .5)), q(ri, p * (i + .5 + e))) for i in range(n) for e in ways]
    s.z -= .9 * (sm(ro + 3 - rr, 0, 2) * sm(rr - ri + 3, 0, 2)); zone = (rr < ro + 1.5) & (rr > ri - 1.5)
    for r in (ro + 3.2, ri - 3.2): s.line(r - rr, 0, .7, gold=g1)
    s.strapwork(seg, np.array([[1., 0, cx], [0, 1., cy]]), sw, zone, gilt_x=-9999 if gold else 9999, rise=1., pillow=1., pearls=(1.9, 2.5, .54), flowers=3.8, fmax=8., petals=8)
    c = rr - win; s.rope(c, a * (win + 6), 1.6, 9.4, 2 * math.pi * (win + 6) / ROPE, gold=1.); s.line(c, .4, .7, gold=1.); s.line(c, 10.4, .6, gold=1.); s.z -= 1.2 * sm(-c, 0, 2.5)
    s.render(name or 'p_adhkar_' + 'bg'[gold], spp)
def small(n, gold, k=4., spp=28):
    s = Scene(W0=110, H0=110, k=k, ss=2); s.skin(s.rect(-60, -60, 170, 170), base=1.); cx = cy = 55; x, y = s.X - cx, s.Y - cy; rr = np.hypot(x, y); one = 1. if gold else 0.; g1 = np.full_like(rr, one)
    m = n * (2 if n < 10 else 1); p = 2 * math.pi / m; ro, ri = 47., 30.; q = lambda r, t: np.array([r * math.sin(t), -r * math.cos(t)]); seg = [(q(ro, p * i), q(ri, p * (i + e))) for i in range(m) for e in (1, -1)]
    s.z -= 1. * (sm(ro + 3 - rr, 0, 2) * sm(rr - ri + 3, 0, 2)); s.line(ro + 3.4 - rr, 0, 1., gold=g1, hgt=.9)
    s.strapwork(seg, np.array([[1., 0, cx], [0, 1., cy]]), 3., (rr < ro + 1.6) & (rr > ri - 1.4), gilt_x=-9999 if gold else 9999, rise=1.1, pillow=1.5, pearls=None, flowers=1.7, fmax=6.4, petals=8)
    s.line(27. - rr, 0, 1.15, gold=1., hgt=1.1); s.line(24.4 - rr, 0, .5, gold=1., hgt=.5)
    s.render(f'p_sm{n}_' + 'bg'[gold], spp, worn=.08)
def seats(k=3., spp=24, R=R0, win=WIN):
    """the board the halaqa sits round: bare leather between the rim and the edge, a shallow trough for the seats"""
    s = Scene(W0=350, H0=350, k=k, ss=2); x, y = s.X - 175, s.Y - 175; rr = np.hypot(x, y); a = np.arctan2(x, -y); lobe = np.abs(np.sin(a * 24 / 2)); edge = sdf((R - 7 + 7 * lobe ** .75) - rr > 0) / s.K
    s.skin(edge, base=1.2, thick=3.4, r=4.); s.line(edge, 4.2, .75, gold=1.); ro, ri = R - 14, win + 13
    s.z -= 1.1 * (sm(ro - rr, 0, 2.2) * sm(rr - ri, 0, 2.2)); s.line(ro + 1.6 - rr, 0, .6, gold=1.); c = rr - win
    s.rope(c, a * (win + 6), 1.6, 9.4, 2 * math.pi * (win + 6) / ROPE, gold=1.); s.line(c, .4, .7, gold=1.); s.line(c, 10.4, .6, gold=1.); s.z -= 1.2 * sm(-c, 0, 2.5); s.render('p_seats', spp)
if __name__ == '__main__': {'big': big, 'small': small, 'seats': lambda *a: seats()}[sys.argv[1]](int(sys.argv[2]), int(sys.argv[3]), *(float(v) for v in sys.argv[4:5]), *(int(v) for v in sys.argv[5:6]))
