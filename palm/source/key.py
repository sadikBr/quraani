"""Two leaflets for the legend: the reciter's and the listener's. usage: key.py <scale> <spp>"""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from palm import *
K, spp = float(sys.argv[1]), int(sys.argv[2]); w, h = 40, 18
for name, lit in (('key_gold', 1.), ('key_blue', 0.)):
    clear(); M = Mesh(); q = np.linspace(0, 1, 4)[:, None]; path = np.array([.44, -.04, 0]) + np.array([-1., .0, 0]) * q * .02
    frond(M, path, np.repeat(np.array([[0, 0, 1.]]), 4, 0), np.ones(1), .88, lit, 5, tone=1 - lit, width=.125, stalk=0, lift=0, droop=.02, fold=.8, r0=.002, r1=.002, m=24, sharp=.80, taper=1.0, env=lambda s: 1 + 0 * s, grav=(0, 1, 0))
    leaf = mat('leaf', .11, 0, .42, Specular_IOR_Level=.62); au = mat('gold', .80, 1, .34); M.build(name, [leaf, au]); world(.45, .05); area((-1.6, 2.6, 1.6), (0, 0, .05), 1.4, 120); area((2.8, 1.0, .8), (0, 0, .05), .7, 30); area((0, 0, 5), (0, 0, 0), 1.6, 40)
    camera((0, 0, 6), (0, 0, 0), ortho=1.0); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'; passes(name, int(w * K), int(h * K), spp, gold=False, keys=('lit', 'tone'))
