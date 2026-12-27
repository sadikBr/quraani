"""The mark of the place one is in: al-Kawthar, the smallest frond, three leaflets. usage: mark.py <scale> <spp>"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
K, spp = float(sys.argv[1]), int(sys.argv[2]); w, h = 30, 20; clear(); M = Mesh(); u = 1.0; H = u * h / w
for k, (ang, L) in enumerate(((90, .60), (90 - 52, .54), (90 + 52, .54))):
    a = math.radians(ang); d = np.array([math.cos(a), math.sin(a), 0]); q = np.linspace(0, 1, 4)[:, None]; b = np.array([0, -H / 2 + .05, .0])
    path = b + d * q * .02 + np.array([0, 0, .03 * (k == 0)]); frond(M, path, np.repeat(np.array([[0, 0, 1.]]), 4, 0), np.ones(1), L, 1., 5, width=.105, stalk=0, lift=0, droop=.02, fold=.8, r0=.002, r1=.002, m=16, sharp=.72, env=lambda s: 1 + 0 * s)
au = mat('gold', .80, 1, .34); M.build('mark', [au, au]); world(.45, .05); area((-1.6, 2.6, 1.6), (0, 0, .05), 1.4, 120); area((2.8, 1.0, .8), (0, 0, .05), .7, 30); area((0, 0, 5), (0, 0, 0), 1.6, 40)
camera((0, 0, 6), (0, 0, 0), ortho=u); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'; passes('mark', int(w * K), int(h * K), spp, gold=False, keys=('lit',))
