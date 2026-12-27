"""The one thing to press: a single leaflet, large. usage: button.py <scale> <spp>"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
K, spp = float(sys.argv[1]), int(sys.argv[2])
for name, w, h in (('btn_l', 340, 64), ('btn_m', 252, 64), ('btn_s', 148, 52)):
    clear(); M = Mesh(); U, H = w / 195, h / 195; nu, nv = 260, 81
    uu = np.linspace(0, 1, nu); vv = np.linspace(-1, 1, nv); L = U * .955; x = U / 2 - .045 * 0 - .03 - L * uu
    e = 58 / 195 / 2 * (h - 8) / 56; soft = lambda x: x / (1 + x ** 5) ** .2
    prof = soft((uu * L / (e * 1.5)) ** .62) * soft(np.clip((1 - uu) * L / (e * 3.4), 0, None) ** .80); prof = prof / prof.max(); prof[0] = .07; prof[-1] = 0
    P, V = np.meshgrid(prof, vv, indexing='ij'); X = np.repeat(x[:, None], nv, 1); Y = V * P * e
    a = np.abs(V); Z = P * e * (.42 * np.sqrt(a ** 2 + .0016) - .10 * a ** 3) + .0011 * np.sin(a * 26) * P - .05 * ((uu - .5) ** 2)[:, None] * 0
    v = np.stack([X, Y, Z], -1); i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij')
    F = np.stack([i * nv + j, i * nv + j + 1, (i + 1) * nv + j + 1, (i + 1) * nv + j], -1).reshape(-1, 4); M.add(v, F, lit=1., sid=0, pos=0., kind=0, tone=0.)
    # its short stalk
    q = np.linspace(0, 1, 12)[:, None]; seg = 10; an = np.linspace(0, 2 * np.pi, seg, endpoint=False); cx = U / 2 - .034 + q[:, 0] * .06
    ring = np.stack([np.repeat(cx[:, None], seg, 1), .0085 * np.cos(an)[None] + 0 * q, .0085 * np.sin(an)[None] + 0 * q], -1); i, k = np.meshgrid(np.arange(11), np.arange(seg), indexing='ij'); k2 = (k + 1) % seg
    M.add(ring, np.stack([i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k], -1).reshape(-1, 4), lit=1., sid=0, pos=0., kind=1, tone=0.)
    leaf = mat('leaf', .5, 0, .34, Specular_IOR_Level=.6); M.build(name, [leaf])
    world(.55, .1); area((-1.2, 2.8, 2.2), (0, 0, 0), 1.6, 90); area((1.6, -2.4, 1.6), (0, 0, 0), .8, 20); area((0, 0, 5), (0, 0, 0), 1.5, 40)
    camera((0, 0, 6), (0, 0, 0), ortho=U); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'; passes(name, int(w * K), int(h * K), spp, gold=False, keys=())
