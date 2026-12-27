"""The adhkar's medallion: a round board of leather, one part of its pattern (and one flower) for every dhikr."""
import sys; from scene_p import *
SW = 3.2
def build(n, gold, k=1.5, spp=12, R=168, win=96, name=None):
    s = Scene(W0=350, H0=350, k=k, ss=2); cx = cy = 175; x, y = s.X - cx, s.Y - cy; rr = np.hypot(x, y); a = np.arctan2(x, -y); one = 1. if gold else 0.; g1 = np.full_like(rr, one); p = 2 * math.pi / n
    lobe = np.abs(np.cos(a * n / 2)); e0 = (R - 7 + 7 * lobe ** .75) - rr; edge = sdf(e0 > 0) / s.K                      # a soft scallop, a lobe a part
    s.skin(edge, base=1.2, thick=3.4, r=4.); d = edge
    s.line(d, 4.2, .75, gold=g1)
    m_ = n if n > 18 else 2 * n; p = 2 * math.pi / m_; ro, ri = R - 16, win + 15; q = lambda r, t: np.array([r * math.sin(t), -r * math.cos(t)]); seg = []
    ex = 1.5
    for i in range(m_):
        for sgn in (1, -1): seg.append((q(ro, p * i), q(ri, p * (i + sgn * ex))))
    s.z -= .9 * (sm(ro + 3 - rr, 0, 2) * sm(rr - ri + 3, 0, 2)); zone = (rr < ro + 1.5) & (rr > ri - 1.5)
    for r in (ro + 3.2, ri - 3.2): s.line(r - rr, 0, .7, gold=g1)
    s.strapwork(seg, np.array([[1., 0, cx], [0, 1., cy]]), SW, zone, gilt_x=-9999 if gold else 9999, rise=1., pillow=1.2, pearls=(2.6, 3., .6), flowers=4.6, fmax=10., petals=8)
    # round the window: a rope between two lines, as a turned rim
    c = rr - win; s.rope(c, a * (win + 6), 1.6, 9.4, 2 * math.pi * (win + 6) / (n * 3), gold=one); s.line(c, .4, .7, gold=g1); s.line(c, 10.6, .6, gold=g1)
    s.z -= 1.2 * sm(-c, 0, 2.5)
    s.render(name or f'p_sh{n}_' + 'bg'[gold], spp)
if __name__ == '__main__': build(int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]))
