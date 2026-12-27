import sys, cv2, numpy as np; from grade import *
def out(npz, theme, name, q=84, **kw):
    o = grade(npz, theme, **kw); h, w = o.shape[:2]
    if w < 1170: o = cv2.resize(o.astype(np.float32), (1170, 2532), interpolation=cv2.INTER_CUBIC)
    o = o + np.random.default_rng(3).normal(0, .5 / 255, o.shape[:2])[..., None]; p = f'/home/claude/masters/craft/assets/{name}.webp'
    cv2.imwrite(p, (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q]); import os; print(name, o.shape, os.path.getsize(p) // 1024, 'KB')
PAGES = [('today', 'NIGHT', dict(vig=(215, 250, 330, .30), gam=dict(paper=1.), boost=[(112, 205, 278, 275, 1.7), (336, 776, 380, 814, 2.)])), ('goals', 'NIGHT', dict(vig=(210, 330, 400, .35), boost=[(206, 776, 250, 814, 2.)])), ('talqin', 'NIGHT', dict(vig=(195, 220, 330, .28))), ('chest', 'NIGHT', dict(vig=(170, 300, 400, .22), gam=dict(leather=.95), ref=dict(leather=.43), boost=[(18, 426, 232, 496, 1.45)])), ('khatma', 'NIGHT', dict(vig=(195, 350, 250, .62))), ('today', 'SEA', dict(vig=(215, 250, 420, .10), halo=.25, gam=dict(paper=.8), boost=[(112, 205, 278, 275, 1.7), (336, 776, 380, 814, 2.)]))]
if __name__ == '__main__':
    import os
    for a, b, kw in PAGES:
        if os.path.exists(f'out/{a}.npz') and (len(sys.argv) < 2 or a in sys.argv[1:]): out(f'out/{a}.npz', b, f'{a}-{b.lower()}', **kw)
