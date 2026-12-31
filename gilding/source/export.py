"""lit reliefs -> the app's pictures. Gold, walnut and pearl are coloured here once; leather, enamel and silk become two
alpha pictures each (what shades and what lights a flat colour), which the app tints with the theme."""
import os, re, sys, json, numpy as np, cv2
from PIL import Image
from grade import *
OUT = '/home/claude/quraani/assets/gilding'; os.makedirs(OUT, exist_ok=True); T = 'NIGHT'
R_ = materials(T); SIZES = {}
def load(n): d = np.load(f'/tmp/craft/out/p_{n}.npz'); return {k: d[k] for k in d.files}
def crop(d, x0, y0, x1, y1, k=3.):
    a, b, c, e = (int(round(v * k)) for v in (y0, y1, x0, x1)); return {q: v[a:b, c:e] for q, v in d.items()}
def level(L, kind): v = BODY[kind] * (np.clip(L, 1e-4, None) / REF.get(kind, .5)) ** GAM[kind]; return np.where(v < .8, v, .8 + .2 * (1 - np.exp(-(v - .8) / .2)))
def split(L, kind, body=None):
    v = level(L, kind); b = body or (.60 if kind == 'enamel' else .5); pd, pl = (.55, 2.1) if kind == 'enamel' else (1., 1.6)
    return np.clip((b - v) / b, 0, 1) ** pd, np.clip((v - b) / (1 - b), 0, 1) ** pl
def rs(a, w, h): return cv2.resize(a.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
def save(name, rgb, a, w, h, scale, q=84, aq=88):
    """w, h in pt; written at `scale` pixels per pt"""
    W, H = int(round(w * scale)), int(round(h * scale)); a = np.clip(rs(a, W, H), 0, 1)
    if rgb is None: im = np.zeros((H, W, 4), np.uint8)
    else:
        c = np.clip(rgb, 0, 1).astype(np.float32); c = rs(c, W, H); im = np.zeros((H, W, 4), np.uint8); im[..., :3] = c * 255 + .5
    im[..., 3] = a * 255 + .5; p = f'{OUT}/{name}.webp'
    if a.min() > .999: Image.fromarray(im[..., :3]).save(p, quality=q, method=6)
    else: Image.fromarray(im).save(p, quality=q, alpha_quality=aq, method=6, exact=rgb is not None)
    SIZES[name] = os.path.getsize(p)
def bleed(rgb, a, n=6):
    """colour carried past the edge, so that scaling never draws a dark rim"""
    c = rgb.astype(np.float32).copy(); w = (a > .25).astype(np.float32)
    s = cv2.GaussianBlur(c * w[..., None], (0, 0), n); t = cv2.GaussianBlur(w, (0, 0), n)[..., None]; f = np.where(t > 1e-4, s / np.maximum(t, 1e-4), np.array([.7, .52, .22])); return np.where((a > .25)[..., None], c, f)
def gold(d, boost=1.): v = level(d['L'] * boost, 'gold'); return ramp(v, R_['gold']), np.clip(d['m1'][..., 0], 0, 1)
def total(): print({k: v // 1024 for k, v in SIZES.items()}, sum(SIZES.values()) // 1024, 'KB')
def relief(name, d, w, h, scale, kind='leather', mask=None):
    ad, al = split(d['L'], kind); m = 1. if mask is None else mask; save(name + '-shade', None, ad * m, w, h, scale); save(name + '-light', None, al * m, w, h, scale)
def leaf(name, d, w, h, scale, mask=None, boost=1.): c, a = gold(d, boost); a = a if mask is None else a * mask; save(name, bleed(c, a), a, w, h, scale)
def cord():
    """after bands(): the gold of the cord had worn off in places, so one sound length of its turns is laid all along it"""
    p = f'{OUT}/rope.webp'; a = np.asarray(Image.open(p).convert('RGBA')); a = a[:, 740 + (np.arange(a.shape[1]) - 740) % 285]; Image.fromarray(a, 'RGBA').save(p, quality=86, alpha_quality=88, method=6, exact=True)
def bands():
    g = load('bands_g'); b = load('bands_b')
    for i, n in enumerate(('khatma', 'revision', 'memorization', 'wird')):
        y0 = 10 + 68 * i - 4; q = (0, y0, 430, y0 + 60); leaf(f'band-{n}', crop(g, *q), 430, 60, 2.5); relief(f'band-{n}', crop(b, *q), 430, 60, 2.5)
    q = (0, 282, 430, 302); leaf('rope', crop(g, *q), 430, 20, 2.5); relief('rope', crop(b, *q), 430, 20, 2.5)
    for n, x, y, r in (('star', 40, 340, 28), ('khatam', 180, 340, 25), ('flower', 230, 340, 9)):
        q = (x - r, y - r, x + r, y + r); leaf(n, crop(g, *q), 2 * r, 2 * r, 3)
        if n != 'flower': relief(n, crop(b, *q), 2 * r, 2 * r, 3, mask=halo(crop(g, *q)['m1'][..., 0]))
    x, y, r = 110, 340, 21.5; q = (x - r, y - r, x + r, y + r); d = crop(g, *q); relief('rosette', crop(b, *q), 43, 43, 3, mask=halo(d['m1'][..., 0])); H = d['L'].shape[0]; yy, xx = (np.mgrid[0:H, 0:H] + .5) / H * 43 - 21.5; ang = (np.arctan2(xx, -yy) / (2 * math.pi)) % 1; rr = np.hypot(xx, yy)
    for k in range(1, 11):
        m = np.ones_like(rr) if k == 10 else cv2.GaussianBlur((((ang < k / 10) & (rr > 6.4))).astype(np.float32), (0, 0), .7); leaf(f'rosette-{k}', d, 43, 43, 3, m)
    x, y, r = 90, 470, 72; q = (x - r, y - r, x + r, y + r); leaf('ring', crop(g, *q), 144, 144, 2.5); relief('ring', crop(b, *q), 144, 144, 2.5, mask=halo(crop(g, *q)['m1'][..., 0]))
    x, y, r = 235, 470, 51; leaf('bloom', crop(g, x - r, y - r, x + r, y + r), 102, 102, 2.5)

def rosette():
    """the rosette again, from its larger strike"""
    g = load('ros_g'); b = load('ros_b'); k = 3.2; H = int(86 * k); q = (7, 7, 93, 93); d = crop(g, *q, k=k); f = crop(b, *q, k=k); H, W = d['L'].shape; yy, xx = (np.mgrid[0:H, 0:W] + .5) / H * 43 - 21.5; rr = np.hypot(xx, yy); ang = (np.arctan2(xx, -yy) / (2 * math.pi)) % 1
    f['L'] = f['L'] * np.median(load('cover_b')['L'][141:168]) / np.median(load('ros_b')['L'][:20]); edge = np.clip((21.4 - rr) / 1.5, 0, 1) ** 1.4; relief('rosette', f, 43, 43, 6, mask=edge)
    for i in range(1, 11):
        m = np.ones_like(rr) if i == 10 else cv2.GaussianBlur((((ang < i / 10) & (rr > 6.4))).astype(np.float32), (0, 0), 1.2); leaf(f'rosette-{i}', d, 43, 43, 6, m)
def halo(a, reach=4, k=3.):
    """where a stamp has marked the leather: its silhouette, closed, with a soft edge"""
    m = (a > .1).astype(np.uint8); r = int(6 * k); m = cv2.morphologyEx(cv2.copyMakeBorder(m, r, r, r, r, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r | 1, r | 1)))[r:-r, r:-r]
    m = cv2.dilate(m, np.ones((int(1.6 * k) | 1,) * 2)); return cv2.GaussianBlur(m.astype(np.float32), (0, 0), .6 * k)
def cast(m, k, dx=1.5, dy=5., soft=5., dark=.34):
    """the shadow of a flat piece on the page: even, falling a little below it, darker close to its edge"""
    p = int(40 * k); q = cv2.copyMakeBorder(m.astype(np.float32), p, p, p, p, cv2.BORDER_REPLICATE); q[-p - int(2 * k):] = 0; H, W = q.shape
    f = lambda x, y, s: cv2.GaussianBlur(cv2.warpAffine(q, np.float32([[1, 0, x * k], [0, 1, y * k]]), (W, H), borderMode=cv2.BORDER_REPLICATE), (0, 0), s * k)[p:-p, p:-p]
    return 1 - (1 - f(dx, dy, soft) * dark) * (1 - f(.5, 1.4, 1.2) * dark * .8)
def cover():
    """the hanging cover: its skin, what shades and lights it, and the gold cut in slices along the pattern's own pieces"""
    g = load('cover_g'); b = load('cover_b'); mp = np.load('/tmp/craft/out/p_cover_g.map.npz')['cx'].astype(np.float32); H, W = b['L'].shape; k = 3.; Y0 = 46
    paper = np.clip(b['m2'][..., 2], 0, 1); skin = 1 - paper; cut = np.s_[int(Y0 * k):]; h = H / k - Y0
    ad, al = split(b['L'], 'leather'); yy = np.mgrid[0:H, 0:W][0] / k; sh = cast(skin, k) * np.clip((468 - yy) / 14, 0, 1); print('cover tone', np.median(level(b['L'][int(47*k):int(56*k)], 'leather')))
    save('cover-shade', None, (ad * skin + sh * paper)[cut], 390, h, 2.5)
    if '--shade' in sys.argv: return
    save('cover-skin', None, skin[cut], 390, h, 2.); save('cover-light', None, (al * skin)[cut], 390, h, 2.5)
    c, a = gold(g); c = bleed(c, a); a = a * (np.mgrid[0:H, 0:W][0] > Y0 * k); a[a < .02] = 0
    ga = a > .02; lab = np.where(mp > 0, mp, 0); N = 16; lo, hi = 5., 385.; idx = np.clip(((hi - lab) / (hi - lo) * N).astype(int), 0, N - 1); out = []      # slice 0 is the first gilded, on the right
    for i in range(N):
        m = (idx == i).astype(np.float32); m = cv2.GaussianBlur(m, (0, 0), .8); ai = np.where(ga, a * np.clip(m * 1.6 - .3, 0, 1), 0); ys, xs = np.where(ai > .03)
        x0, x1, y0, y1 = xs.min() // 6 * 6, min(W, (xs.max() // 6 + 1) * 6), ys.min() // 6 * 6, min(H, (ys.max() // 6 + 1) * 6)
        save(f'cover-gold-{i}', c[y0:y1, x0:x1], ai[y0:y1, x0:x1], (x1 - x0) / k, (y1 - y0) / k, 2.5); out.append([x0 / k, y0 / k - Y0, (x1 - x0) / k, (y1 - y0) / k])
    json.dump(out, open('/tmp/craft/out/cover.json', 'w')); print('cover', h, out)
def day():
    """the day's arch: its skin, what shades and lights it, and its gold cut along the arch from the foot, up on the right, over and down: two pieces for Fajr, three for each stretch to the next time (the last with its rosette), two for the end"""
    import day as Dy
    g = load('day_g'); b = load('day_b'); z = np.load('/tmp/craft/out/p_day_g.map.npz'); H, W = b['L'].shape; k = 3.; Y0, Y1 = 46, 352; cut = np.s_[int(Y0 * k):int(Y1 * k)]; h = Y1 - Y0
    paper = np.clip(b['m2'][..., 2], 0, 1); skin = 1 - paper; ad, al = split(b['L'], 'leather'); yy = np.mgrid[0:H, 0:W][0] / k; sh = cast(skin, k) * np.clip((Y1 - 2 - yy) / 12, 0, 1)
    save('day-shade', None, (ad * skin + sh * paper)[cut], 390, h, 2.5); save('day-skin', None, skin[cut], 390, h, 1.5); save('day-light', None, (al * skin)[cut], 390, h, 2.5)
    c, a = gold(g); c = bleed(c, a); a = a * (yy > Y0); a[a < .02] = 0; ga = a > .02
    th = np.degrees(np.arctan2(Dy.CY - z['cy'].astype(np.float32), z['cx'].astype(np.float32) - Dy.CX)); th = np.where(th < -90, th + 360, th); hw = 7.6; A = Dy.ANG; e = [-90, -45, A[0] + hw]
    for i in range(5): p, q = A[i] + hw, A[i + 1] - hw; e += [(p + q) / 2, q, A[i + 1] + hw]
    e += [225, 271]; N = len(e) - 1; idx = np.clip(np.searchsorted(e, th, side='right') - 1, 0, N - 1); out = []
    for i in range(N):
        m = cv2.GaussianBlur((idx == i).astype(np.float32), (0, 0), .8); ai = np.where(ga, a * np.clip(m * 2.3, 0, 1), 0); ys, xs = np.where(ai > .03); x0, x1, y0, y1 = xs.min() // 6 * 6, min(W, (xs.max() // 6 + 1) * 6), ys.min() // 6 * 6, min(H, (ys.max() // 6 + 1) * 6)
        save(f'day-gold-{i}', c[y0:y1, x0:x1], ai[y0:y1, x0:x1], (x1 - x0) / k, (y1 - y0) / k, 2.5); out.append([x0 / k, y0 / k - Y0, (x1 - x0) / k, (y1 - y0) / k])
    f = lambda v: f'{v:g}'
    open('/home/claude/quraani/src/components/gilding/day-slices.ts', 'w').write("import type { ImageProps } from 'expo-image';\n\n/**\n * The gold of the day's arch, piece by piece from its foot, up on the right, over and down (see `DAY`): two for\n * Fajr, three for each stretch to the next time (the last with that time's rosette), and two for the end.\n * Written by `gilding/source/export.py` in the `design-library` branch.\n */\nexport const daySlices: readonly { source: ImageProps['source']; x: number; y: number; w: number; h: number }[] = [\n" + ''.join(f"  {{ source: require('@/assets/gilding/day-gold-{i}.webp'), x: {f(x)}, y: {f(y)}, w: {f(w)}, h: {f(h_)} }},\n" for i, (x, y, w, h_) in enumerate(out)) + '];\n')
def month():
    """Ramadan's ring: its skin, what shades and lights it, the gold round it cut from the right, its crescent, and the gold of one of its thirty rosettes"""
    import month as Mo
    g = load('month_g'); b = load('month_b'); cx = np.load('/tmp/craft/out/p_month_g.map.npz')['cx'].astype(np.float32); H, W = b['L'].shape; k = 3.; Y0, Y1 = 46, 368; cut = np.s_[int(Y0 * k):int(Y1 * k)]; h = Y1 - Y0
    paper = np.clip(b['m2'][..., 2], 0, 1); skin = 1 - paper; ad, al = split(b['L'], 'leather'); yy = np.mgrid[0:H, 0:W][0] / k; sh = cast(skin, k) * np.clip((Y1 - 2 - yy) / 12, 0, 1)
    save('month-shade', None, (ad * skin + sh * paper)[cut], 390, h, 2.5); save('month-skin', None, skin[cut], 390, h, 1.5); save('month-light', None, (al * skin)[cut], 390, h, 2.5)
    c, a = gold(g); c = bleed(c, a); a = a * (yy > Y0); a[a < .02] = 0; N = 12; idx = np.clip(((385. - cx) / 380. * N).astype(int), 0, N - 1); idx = np.where(cx < -1900, 98, np.where(cx < -900, 99, idx)); out = []
    def piece(name, i):
        m = cv2.GaussianBlur((idx == i).astype(np.float32), (0, 0), .8); ai = np.where(a > .02, a * np.clip(m * 2.3, 0, 1), 0); ys, xs = np.where(ai > .03); x0, x1, y0, y1 = xs.min() // 6 * 6, min(W, (xs.max() // 6 + 1) * 6), ys.min() // 6 * 6, min(H, (ys.max() // 6 + 1) * 6)
        save(name, c[y0:y1, x0:x1], ai[y0:y1, x0:x1], (x1 - x0) / k, (y1 - y0) / k, 2.5); return [x0 / k, y0 / k - Y0, (x1 - x0) / k, (y1 - y0) / k]
    out = [piece(f'month-gold-{i}', i) for i in range(N)]; moon = piece('month-moon', 98)
    x, y = Mo.place(3); r = 11; q = (x - r, y - r, x + r, y + r); d = crop(dict(a=a, c=c), *q); n = d['a'].shape[0]; e = np.hypot(*((np.mgrid[0:n, 0:n] + .5) / n * 2 * r - r)); save('month-day', d['c'], d['a'] * np.clip((Mo.RR + .9 - e) * 2, 0, 1), 2 * r, 2 * r, 3.)
    f = lambda v: f'{v:g}'; line = lambda n, q: f"{{ source: require('@/assets/gilding/{n}.webp'), x: {f(q[0])}, y: {f(q[1])}, w: {f(q[2])}, h: {f(q[3])} }}"
    open('/home/claude/quraani/src/components/gilding/month-slices.ts', 'w').write("import type { ImageProps } from 'expo-image';\n\ntype Piece = { source: ImageProps['source']; x: number; y: number; w: number; h: number };\n/**\n * The gold of Ramadan's ring (see `MONTH`), piece by piece from the right, its crescent, and one of its thirty\n * rosettes. Written by `gilding/source/export.py` in the `design-library` branch.\n */\nexport const monthSlices: readonly Piece[] = [\n" + ''.join('  ' + line(f'month-gold-{i}', q) + ',\n' for i, q in enumerate(out)) + '];\nexport const monthMoon: Piece = ' + line('month-moon', moon) + ";\nexport const monthDay: ImageProps['source'] = require('@/assets/gilding/month-day.webp');\n")
def goals(names=('khatma', 'revision', 'memorization', 'surah')):
    """the goals' boards: each its skin, what shades and lights it, and its gold cut from the right"""
    rows = []
    for name in names:
        g = load(f'{name}_g'); b = load(f'{name}_b'); cx = np.load(f'/tmp/craft/out/p_{name}_g.map.npz')['cx'].astype(np.float32); H, W = b['L'].shape; k = 3.; Y0, Y1 = 46, 368; cut = np.s_[int(Y0 * k):int(Y1 * k)]; h = Y1 - Y0
        paper = np.clip(b['m2'][..., 2], 0, 1); skin = 1 - paper; ad, al = split(b['L'], 'leather'); yy = np.mgrid[0:H, 0:W][0] / k; sh = cast(skin, k) * np.clip((Y1 - 2 - yy) / 12, 0, 1)
        save(f'goal-{name}-shade', None, (ad * skin + sh * paper)[cut], 390, h, 2.5, aq=66); save(f'goal-{name}-skin', None, skin[cut], 390, h, 1.5); save(f'goal-{name}-light', None, (al * skin)[cut], 390, h, 2.5, aq=66)
        c, a = gold(g); c = bleed(c, a); a = a * (yy > Y0); a[a < .02] = 0; N = 12; idx = np.clip(((385. - cx) / 380. * N).astype(int), 0, N - 1); out = []
        for i in range(N):
            m = cv2.GaussianBlur((idx == i).astype(np.float32), (0, 0), .8); ai = np.where(a > .02, a * np.clip(m * 2.3, 0, 1), 0); ys, xs = np.where(ai > .03); x0, x1, y0, y1 = xs.min() // 6 * 6, min(W, (xs.max() // 6 + 1) * 6), ys.min() // 6 * 6, min(H, (ys.max() // 6 + 1) * 6)
            save(f'goal-{name}-gold-{i}', c[y0:y1, x0:x1], ai[y0:y1, x0:x1], (x1 - x0) / k, (y1 - y0) / k, 2.5, q=80); out.append([x0 / k, y0 / k - Y0, (x1 - x0) / k, (y1 - y0) / k])
        f = lambda v: f'{v:g}'; req = lambda n: f"require('@/assets/gilding/goal-{name}-{n}.webp')"
        rows.append(f"  {name}: {{\n    pictures: {{ skin: {req('skin')}, shade: {req('shade')}, light: {req('light')} }},\n    slices: [\n" + ''.join(f"      {{ source: {req(f'gold-{i}')}, x: {f(x)}, y: {f(y)}, w: {f(w)}, h: {f(h_)} }},\n" for i, (x, y, w, h_) in enumerate(out)) + '    ],\n  },\n')
    p = '/home/claude/quraani/src/components/gilding/goal-slices.ts'
    if len(names) < 4: s = open(p).read(); s = re.sub(''.join(rf'(?s)  {n}: \{{\n    pictures.*?\n  \}},\n|' for n in names).strip('|'), '', s); open(p, 'w').write(s.replace('} satisfies', ''.join(rows) + '} satisfies')); return
    open('/home/claude/quraani/src/components/gilding/goal-slices.ts', 'w').write("import type { ImageProps } from 'expo-image';\n\ntype Source = ImageProps['source'];\ninterface Board { pictures: { skin: Source; shade: Source; light: Source }; slices: readonly { source: Source; x: number; y: number; w: number; h: number }[] }\n/** The goals' boards, one for each kind of goal, and the gold of each piece by piece from the right (see `GOAL`). Written by `gilding/source/export.py` in the `design-library` branch. */\nexport const goalBoards = {\n" + ''.join(rows) + '} satisfies Record<string, Board>;\n')
def books(pre, src, x0, span, out_scale, extra, aq=80, N=10, names=('khatma', 'wird', 'memorization', 'revision', 'recurring')):
    """bindings of the five kinds: each its leather, what shades and lights it, its gold there from the first (or its gilt edges), and the rest cut from the right"""
    rows = []; k = 3.
    for name in names:
        g = load(f'{src}_{name}_g'); b = load(f'{src}_{name}_b'); cx = np.load(f'/tmp/craft/out/p_{src}_{name}_g.map.npz')['cx'].astype(np.float32); H, W = b['L'].shape; w, h = W / k, H / k
        paper = np.clip(b['m2'][..., 2], 0, 1); skin = 1 - paper; ad, al = split(b['L'], 'leather'); y, x = np.mgrid[0:H, 0:W] / k; edge = np.clip(np.minimum.reduce([x, w - x, y, h - y]) / 12, 0, 1); sh = cast(skin, k, dx=-2.5, dy=6., soft=7., dark=.42) * edge
        save(f'{pre}-{name}-shade', None, ad * skin + sh * paper, w, h, out_scale, aq=80); save(f'{pre}-{name}-skin', None, skin, w, h, min(1.2, out_scale)); save(f'{pre}-{name}-light', None, al * skin, w, h, out_scale, aq=aq)
        c, a = gold(g); c = bleed(c, a); a[a < .02] = 0; idx = np.clip(((x0 - cx) / span * N).astype(int), 0, N - 1); idx = np.where(cx < -900, 99, idx)
        def piece(n, i):
            m = cv2.GaussianBlur((idx == i).astype(np.float32), (0, 0), .8); ai = np.where(a > .02, a * np.clip(m * 2.3, 0, 1), 0); ys, xs = np.where(ai > .03); l, r, t, d = xs.min() // 6 * 6, min(W, (xs.max() // 6 + 1) * 6), ys.min() // 6 * 6, min(H, (ys.max() // 6 + 1) * 6)
            save(f'{pre}-{name}-{n}', c[t:d, l:r], ai[t:d, l:r], (r - l) / k, (d - t) / k, out_scale, q=82); f = lambda v: f'{v:g}'; return f"{{ source: require('@/assets/gilding/{pre}-{name}-{n}.webp'), x: {f(l / k)}, y: {f(t / k)}, w: {f((r - l) / k)}, h: {f((d - t) / k)} }}"
        req = lambda n: f"require('@/assets/gilding/{pre}-{name}-{n}.webp')"
        rows.append(f"  {name}: {{\n    pictures: {{ skin: {req('skin')}, shade: {req('shade')}, light: {req('light')} }},\n    {extra}: {piece(extra, 99)},\n    slices: [\n" + ''.join(f"      {piece(f'gold-{i}', i)},\n" for i in range(N)) + '    ],\n  },\n')
    return ''.join(rows)
def slices(file, name, about, book, rows): open(f'/home/claude/quraani/src/components/gilding/{file}-slices.ts', 'w').write("import type { ImageProps } from 'expo-image';\n\ntype Source = ImageProps['source'];\ninterface Piece { source: Source; x: number; y: number; w: number; h: number }\ninterface Book { pictures: { skin: Source; shade: Source; light: Source }; " + book + f": Piece; slices: readonly Piece[] }}\n/** {about} Written by `gilding/source/export.py` in the `design-library` branch. */\nexport const {name} = {{\n" + rows + '} satisfies Record<string, Book>;\n')
def volumes(): slices('volume', 'volumes', "The goals' volumes, small, one for each kind of goal: its gilt edges, and its gold piece by piece from the right (see `VOLUME`).", 'edges', books('volume', 'vol', 231., 202., 1., 'edges', N=1))
def bindings(): slices('binding', 'bindings', "The goals' bindings opened out, one for each kind of goal: the gold there from the first, and its board's piece by piece from the spine (see `BINDING`).", 'fixed', books('binding', 'bind', 190., 178., 2.4, 'fixed', 45))
def adhkar():
    """the adhkar's medallion: its leather, what shades and lights it, the cord round its window, and its gold in twenty-four parts from the top toward the right"""
    g = load('adhkar_g'); b = load('adhkar_b'); k = 3.; P = 16; n = 24; f = lambda v: f'{v:g}'; size = 350 + 2 * P
    pad = lambda v, how='edge': np.pad(v, [(int(P * k),) * 2, (int(P * k),) * 2] + [(0, 0)] * (v.ndim - 2), mode=how) if how == 'edge' else np.pad(v, [(int(P * k),) * 2, (int(P * k),) * 2] + [(0, 0)] * (v.ndim - 2))
    H = W = int(size * k); y, x = (np.mgrid[0:H, 0:W] + .5) / k - size / 2; r = np.hypot(x, y); a = np.arctan2(x, -y) % (2 * np.pi)
    skin = np.clip((168 - 7 + 7 * np.abs(np.sin(a * n / 2)) ** .75 - r) * k + .5, 0, 1).astype(np.float32); ad, al = split(pad(b['L']), 'leather'); edge = np.clip((size / 2 - np.maximum(np.abs(x), np.abs(y))) / 10, 0, 1); sh = cast(skin, k, dx=-2.5, dy=6., soft=7., dark=.42) * edge
    save('adhkar-shade', None, ad * skin + sh * (1 - skin), size, size, 2.4, aq=76); save('adhkar-skin', None, skin, size, size, 1.5); save('adhkar-light', None, al * skin, size, size, 2.4, aq=60)
    c, m = gold({q: pad(v) for q, v in g.items()}); c = bleed(c, m); m = m * skin; m[m < .02] = 0; idx = np.where(r < 92 + 11.6, 99, np.clip((a / (2 * np.pi) * n).astype(int), 0, n - 1))
    def piece(name, i):
        w = cv2.GaussianBlur((idx == i).astype(np.float32), (0, 0), .8); ai = np.where(m > .02, m * np.clip(w * 2.3, 0, 1), 0); ys, xs = np.where(ai > .03); x0, x1, y0, y1 = xs.min() // 6 * 6, min(W, (xs.max() // 6 + 1) * 6), ys.min() // 6 * 6, min(H, (ys.max() // 6 + 1) * 6)
        save(name, c[y0:y1, x0:x1], ai[y0:y1, x0:x1], (x1 - x0) / k, (y1 - y0) / k, 2.4, q=82); return f"{{ source: require('@/assets/gilding/{name}.webp'), x: {f(x0 / k)}, y: {f(y0 / k)}, w: {f((x1 - x0) / k)}, h: {f((y1 - y0) / k)} }}"
    fixed = piece('adhkar-fixed', 99); rows = ''.join(f"  {piece(f'adhkar-gold-{i}', i)},\n" for i in range(n))
    open('/home/claude/quraani/src/components/gilding/adhkar-slices.ts', 'w').write("import type { ImageProps } from 'expo-image';\n\ntype Piece = { source: ImageProps['source']; x: number; y: number; w: number; h: number };\n/**\n * The adhkar's medallion (see `SHAMSA`): the cord round its window, gold from the first, and the gold of\n * its rays in twenty-four parts, from the top toward the right. Written by `gilding/source/export.py`\n * in the `design-library` branch.\n */\nexport const adhkarCord: Piece = " + fixed + ";\nexport const adhkarSlices: readonly Piece[] = [\n" + rows + "];\n")
def door():
    """the door of the ayah's sciences: its skin, what shades and lights it, its gold; and the star an action is struck on, its edge gilded, and gold all over"""
    k = 3.; P = 14; q = (20 - P, 20 - P, 220 + P, 450 + P); b = crop(load('door_b'), *q); g = crop(load('door_g'), *q); H, W = b['L'].shape; w, h = W / k, H / k; y, x = (np.mgrid[0:H, 0:W] + .5) / k; dx, dy = np.abs(x - w / 2) - 95, np.abs(y - h / 2) - 210
    skin = np.clip((5 - np.hypot(np.maximum(dx, 0), np.maximum(dy, 0))) * k + .5, 0, 1).astype(np.float32); edge = np.clip(np.minimum.reduce([x, w - x, y, h - y]) / 9, 0, 1); tone = np.median(load('cover_b')['L'][141:168]) / np.median(b['L'][int(200 * k):int(330 * k), int(70 * k):int(150 * k)]); ad, al = split(b['L'] * tone, 'leather'); sh = cast(skin, k, dx=-2.5, dy=5., soft=5., dark=.4) * edge
    save('door-shade', None, ad * skin + sh * (1 - skin), w, h, 1.9, aq=78); save('door-skin', None, skin, w, h, 1.2); save('door-light', None, al * skin, w, h, 1.9, aq=62); c, a = gold(g); a = a * skin; a[a < .02] = 0; save('door-gold', bleed(c, a), a, w, h, 2.2, q=84)
    k = 4.; b = load('seal_b'); H, W = b['L'].shape; import door as Do; s = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(s, [np.round(np.array(Do.khatam(65, 65, 54)) * k * 4).astype(np.int32)], 255); skin = cv2.resize(s, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; y, x = (np.mgrid[0:H, 0:W] + .5) / k; edge = np.clip(np.minimum.reduce([x, 130 - x, y, 130 - y]) / 7, 0, 1)
    tone = np.median(load('cover_b')['L'][141:168]) / np.median(b['L'][int(50 * k):int(80 * k), int(50 * k):int(80 * k)]); ad, al = split(b['L'] * tone, 'leather'); sh = cast(skin, k, dx=-1.5, dy=4., soft=3.4, dark=.44) * edge; save('seal-shade', None, ad * skin + sh * (1 - skin), 130, 130, 1.7); save('seal-skin', None, skin, 130, 130, 1.7); save('seal-light', None, al * skin, 130, 130, 1.7)
    for n, o in (('g', 'seal-gold'), ('f', 'seal-full')): c, a = gold(load('seal_' + n)); a = a * skin; a[a < .02] = 0; save(o, bleed(c, a), a, 130, 130, 1.8, q=88)
def emblems():
    """the ways of the tasmee': each a solid figure of gold, and the shadow it casts"""
    k = 4.
    for n in ('mic', 'ask', 'phones'):
        d = load(f'{n}_g'); c, a = gold(d); a[a < .02] = 0; s = d['L'].shape[0] / k; y, x = (np.mgrid[0:a.shape[0], 0:a.shape[1]] + .5) / k; edge = np.clip(np.minimum.reduce([x, s - x, y, s - y]) / 5, 0, 1)
        sh = cast(a.astype(np.float32), k, dx=-1.6, dy=4., soft=3.4, dark=.5) * edge; save(f'emblem-{n}-gold', bleed(c, a), a, s, s, 2.6, q=88); save(f'emblem-{n}-shade', None, sh * (1 - a), s, s, 1.6)
def mouth():
    """the places of the letters: the head, the mouth at the front teeth, the tongue from above; each its gold, its teeth of mother-of-pearl, and the shadow they cast"""
    k = 3.4
    for n in ('head', 'front', 'tongue'):
        d = {q: np.nan_to_num(v) for q, v in load(f'mouth_{n}_g').items()}; c, a = gold(d); a[a < .02] = 0; H, W = a.shape; w, h = W / k, H / k; pe = np.clip(d['m1'][..., 2], 0, 1); pe[pe < .02] = 0
        v = np.clip(1 - np.exp(-np.clip(d['L'], 0, None) * 2.1), 0, 1) ** .8; tone = ramp(v, [(0, '#1B1512'), (.3, '#7A7068'), (.6, '#CFC8BE'), (.85, '#F5F0E7'), (1, '#FFFFFF')])
        full = np.clip(a + pe, 0, 1); sh = cast(full.astype(np.float32), k, dx=-1.2, dy=3.2, soft=3., dark=.55)
        save(f'mouth-{n}-gold', bleed(c, a), a, w, h, 2.4, q=84); save(f'mouth-{n}-shade', None, sh * (1 - full), w, h, 1.4); ys, xs = np.where(pe > .03); x0, x1, y0, y1 = max(0, xs.min() - 6), min(W, xs.max() + 7), max(0, ys.min() - 6), min(H, ys.max() + 7)
        t = np.where((pe > .25)[..., None], tone, np.array([.9, .87, .82])); save(f'mouth-{n}-teeth', t[y0:y1, x0:x1], pe[y0:y1, x0:x1], (x1 - x0) / k, (y1 - y0) / k, 2.4); print(n, w, h, 'teeth', [round(q / k, 2) for q in (x0, y0, x1 - x0, y1 - y0)])
def misbaha():
    """the misbaha: its stones and its silk (each tinted by the app), what shades and lights them, its gold, and a counted stone in gold"""
    def look(d): L = np.clip(np.nan_to_num(d['L']), 0, None); return np.clip(1 - np.exp(-L * 1.25), 0, 1) ** .72, np.clip(d['a'], 0, 1), np.clip(d['m'], 0, 1)
    AT = [0, .1, .24, .42, .62, .85, 1]; GR = np.array([[int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] for h in ('120A05', '40290F', '94692B', 'D3A64C', 'F2CD70', 'FFF3CF', 'FFFFFF')]); leaf_ = lambda v: np.stack([np.interp(v, AT, GR[:, c]) for c in range(3)], -1)
    d = dict(np.load('/tmp/craft/out/mis.npz')); v, a, m = look(d); w, h = 290, 446; k = 3.; S = m.sum(-1); q = m / np.maximum(S, 1e-3)[..., None]; stone, silk, au = a * q[..., 1], a * q[..., 2], a * q[..., 0]
    mid = np.where(q[..., 2] > .5, .55, .5); ad = np.clip(1 - (v / mid), 0, 1) ** 1.05; al = np.clip((v - mid) / (1 - mid), 0, 1) ** 1.2; body = np.clip(stone + silk, 0, 1); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]] / k; sh = cast(a.astype(np.float32), k, dx=-3., dy=6., soft=6., dark=.5) * np.clip(np.minimum.reduce([xx, w - xx, yy, h - yy]) / 9, 0, 1)
    save('misbaha-stones', None, stone, w, h, 2.); save('misbaha-silk', None, silk, w, h, 2.); save('misbaha-shade', None, ad * body + sh * (1 - a), w, h, 2.4); save('misbaha-light', None, al * body, w, h, 2.4); c = leaf_(v); save('misbaha-gold', bleed(c, au), au, w, h, 2.4)
    d = dict(np.load('/tmp/craft/out/mis_gold.npz')); v, a, m = look(d); o = 4 * 6; v, a = np.roll(v, -o, 0), np.roll(a, -o, 0); s = a.shape[0] / 6.; save('misbaha-bead', bleed(leaf_(v), a), a, s, s, 5.); print('bead', s)
def chest():
    """the chest of thirty volumes: its frame, their skins, and the gold of all of them in five steps"""
    g = load('chest_g'); b = load('chest_b'); mp = np.load('/tmp/craft/out/p_chest_g.map.npz')['cx'].astype(np.float32); k = 3.; X0, Y0, V, P = 22, 78, 66, 70; q = (X0 - 19, Y0 - 19, X0 + 346 + 19, Y0 + 416 + 23); w, h = q[2] - q[0], q[3] - q[1]
    B = crop(b, *q); G = crop(g, *q); M = crop(dict(m=mp), *q)['m']; H, W = B['L'].shape; y, x = np.mgrid[0:H, 0:W] / k; x += q[0]; y += q[1]
    ins = lambda r: ((x > X0 - r) & (x < X0 + 346 + r) & (y > Y0 - r) & (y < Y0 + 416 + r)).astype(np.float32); cx, cy = (x - X0) % P, (y - Y0) % P; vol = cv2.GaussianBlur(((cx < V) & (cy < V) & (ins(0) > 0)).astype(np.float32), (0, 0), .8)
    full = grade(B, T); outer = np.clip((np.minimum.reduce([x - (X0 - 15), X0 + 346 + 15 - x, y - (Y0 - 15), Y0 + 416 + 15 - y]) * k + .5), 0, 1); wall = B['L'] / np.median(B['L'][:int(3 * k)]); shadow = np.clip(1 - cv2.GaussianBlur(wall, (0, 0), k) - .06, 0, 1) * .7 * (1 - outer) * np.clip(np.minimum.reduce([x - q[0], q[2] - x, y - q[1], q[3] - y]) / 3.5, 0, 1)
    fr = np.where((ins(1.5) > 0)[..., None], np.array([.012, .02, .035]), full); a = np.maximum(outer, shadow); fr = np.where(outer[..., None] > .5, fr, 0); save('chest-frame', fr, a, w, h, 2.)
    ad, al = split(B['L'], 'leather'); save('chest-skin', None, vol, w, h, 1.5); save('chest-shade', None, ad * vol, w, h, 2.); save('chest-light', None, al * vol, w, h, 2.)
    c, a = gold(G); c = bleed(c, a); a = a * vol; cc = (M - X0) % P; st = np.clip(((V - cc) / V * 5).astype(int), 0, 4)
    for i in range(5): m = np.clip(cv2.GaussianBlur((st == i).astype(np.float32), (0, 0), .8) * 1.6 - .3, 0, 1); save(f'chest-gold-{i}', c, a * m, w, h, 2.)
def inlays():
    """the border of the walnut, the gold and pearl stars and their empty places"""
    d = load('inlays'); o = grade(d, T); H, W = d['L'].shape; k = 3.; c = lambda x0, y0, x1, y1: np.s_[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)]
    q = c(0, 116, 430, 134); save('border', o[q], np.ones(o[q].shape[:2], np.float32), 430, 18, 2.5, q=88)
    s = np.clip(d['m1'].sum(-1), 0, 1)
    for n, i in (('gold-star', 1), ('pearl-star-0', 3), ('pearl-star-1', 4), ('pearl-star-2', 6)):
        x = 30 + 44 * i; q = c(x - 18, 22, x + 18, 58); save(n, bleed(o[q], s[q]), s[q], 36, 36, 3)
    x = 30 + 44 * 7; q = c(x - 18, 22, x + 18, 58); L = d['L'][q]; sm_ = cv2.GaussianBlur(L, (0, 0), 14); r = L / sm_; save('empty-star', None, np.clip((1 - r) * 1.3 - .06, 0, 1), 36, 36, 3)
def wood():
    d = load('wood'); o = grade(d, T); H, W = d['L'].shape; save('walnut', o, np.ones((H, W), np.float32), 430, 932, 2., q=80)
def leather():
    d = load('leather'); print('leather tone', np.median(level(d['L'], 'leather')), np.median(level(load('cover_b')['L'][141:168], 'leather'))); d['L'] = d['L'] * (np.median(load('cover_b')['L'][141:168]) / np.median(d['L'])); ad, al = split(d['L'], 'leather'); save('leather-shade', None, ad, 430, 560, 1.8, aq=45); save('leather-light', None, al, 430, 560, 1.8, aq=45)
def lens():
    d = crop(load('lens'), 8, 8, 112, 116); w, h = 104, 108; c, a = gold(d); H, W = a.shape; y, x = np.mgrid[0:H, 0:W] / 3. + 8; r = np.hypot(x - 60, y - 60); inn = np.clip((48.4 - r) * 3, 0, 1); ad, al = split(d['L'], 'leather'); ref = np.median(d['L'][:20, :20]); sh = np.clip(1 - cv2.GaussianBlur(d['L'], (0, 0), 3) / ref - .06, 0, 1) * .8 * (1 - inn) * np.clip((55.5 - np.hypot(x - 61, y - 62)) / 6, 0, 1)
    save('lens-gold', bleed(c, a), a * inn, w, h, 3); save('lens-shade', None, ad * inn + sh, w, h, 3); save('lens-light', None, al * inn, w, h, 3)
def book():
    """the finished mushaf on the walnut"""
    d = load('book'); q = (30, 150, 372, 666); d = crop(d, *q); w, h = q[2] - q[0], q[3] - q[1]; c, a = gold(d); wood_ = np.clip(d['m2'][..., 1], 0, 1); silk = np.clip(d['m2'][..., 0], 0, 1); hide = np.clip(1 - wood_ - silk, 0, 1)
    H, W = hide.shape; y, x = np.mgrid[0:H, 0:W] / 3.; obj = np.clip(hide + silk, 0, 1); sh = cast(obj, 3., dx=-2., dy=5., soft=6., dark=.45) * np.clip(np.minimum.reduce([x, w - x, y, h - y]) / 8, 0, 1) * wood_      # smooth, so that it can lie on paper too
    ad, al = split(d['L'], 'leather'); sd, sl = split(d['L'], 'silk', .6)
    save('book-skin', None, hide, w, h, 1.5); save('book-silk', None, silk, w, h, 2.); save('book-shade', None, ad * hide + sd * silk + sh, w, h, 2.); save('book-light', None, al * hide + sl * silk, w, h, 2.); save('book-gold', bleed(c, a), a, w, h, 2.5)
def over(d, dark=.92, light=.9):
    """the whole piece as one picture to lay on a flat colour: what shades it, what lights it, and its gold"""
    ad, al = split(d['L'], 'leather'); c, g = gold(d); c = bleed(c, g); ad = ad * dark; al = al * light * (1 - ad); r = ad + al; w = np.where(r > 1e-4, al / np.maximum(r, 1e-4), .5); w = np.where(cv2.GaussianBlur(np.maximum(g, r), (0, 0), 3) > .28, w, cv2.GaussianBlur(w.astype(np.float32), (0, 0), 1.2))[..., None]
    calm = cv2.GaussianBlur((g > .1).astype(np.float32), (0, 0), 14); r = r * (.72 + .28 * np.clip(calm * 5, 0, 1)); a = g + r * (1 - g); body = np.array([.13, .07, .025]); return np.clip((c * g[..., None] + (body + (1 - body) * w) * (r * (1 - g))[..., None]) / np.maximum(a, 1e-4)[..., None], 0, 1), a
def close(a, h, k, f=24):
    """the board brought down to `h`: its head and its foot, melted into one another across the middle, where the cord's strands meet"""
    n = int(round(h * k)); m = n // 2; f = int(f * k); top, bot = a[:n].astype(np.float32), a[-n:].astype(np.float32); y = np.arange(n); w = np.clip((y - (m - f)) / (2 * f), 0, 1); w = (w * w * (3 - 2 * w)).reshape((n,) + (1,) * (a.ndim - 1)); return top * (1 - w) + bot * w
def card():
    """the card an ayah is sent on, tall and square, and each small as it is chosen from"""
    ref = np.median(load('cover_b')['L'][141:168])
    for n, h in (('status', 640), ('square', 360)):
        d = load('card_' + n); d = {q: close(v, h, 3.) for q, v in d.items()}; H, W = d['L'].shape; mid = d['L'][int(H * .4):int(H * .6), int(W * .2):int(W * .8)]; d['L'] = d['L'] * ref / np.median(mid); c, a = over(d)
        save('card-' + n, c, a, 360, h, 3., q=Q[0], aq=Q[1]); save(f'card-{n}-small', c, a, 360, h, .45)
Q = (72, 55)
import math
if __name__ == '__main__':
    for f in sys.argv[1:]: f.startswith('--') or globals()[f]()
    total()
