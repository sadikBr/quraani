"""grey light + masks -> colours of a theme. Every material is one ramp (dark, body, light) made from the theme's roles."""
import numpy as np, cv2
THEMES = dict(NIGHT=dict(bg='#061526', card='#0C2843', soft='#17395C', text='#ECF8FF', muted='#A5CFEA', main='#5BC4FF', on='#061526', gold='#F2CD70', dark=True),
 SEA=dict(bg='#E8F8F6', card='#FCFFFE', soft='#CFEBE7', text='#123F3A', muted='#43685F', main='#08766D', on='#FFFFFF', gold='#B4762A', dark=False),
 SAND=dict(bg='#F8F0E4', card='#FFFDF8', soft='#EEDFCB', text='#4A382A', muted='#6F5B49', main='#8A4F25', on='#FFF7E8', gold='#A8691F', dark=False))
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def mix(a, b, t): return a + (b - a) * t
def ramp(L, stops):                      # stops: (light, hex or rgb) in display space
    x = [s[0] for s in stops]; c = np.array([rgb(s[1]) if isinstance(s[1], str) else s[1] for s in stops]); return np.stack([np.interp(L, x, c[:, i]) for i in range(3)], -1)
def tone(L, exposure, knee=.8):          # linear light -> 0..1 display value with a soft shoulder
    v = np.clip(L * exposure, 0, None); v = np.where(v < knee * .6, v, knee * .6 + (1 - knee * .6) * (1 - np.exp(-(v - knee * .6) / (1 - knee * .6)))); return srgb(np.clip(v, 0, 1))
def lum(c): c = lin(np.asarray(c)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
def deepen(c, want=5.7):
    """the theme's main colour taken down, richer rather than greyer, until white reads on it"""
    import colorsys; h, l, s = colorsys.rgb_to_hls(*c)
    while 1.05 / (lum(colorsys.hls_to_rgb(h, l, s)) + .05) < want: l -= .005; s = min(s, .78)
    return np.array(colorsys.hls_to_rgb(h, l, s))
def materials(t):
    T = THEMES[t]; r = {k: rgb(v) for k, v in T.items() if isinstance(v, str)}
    if T['dark']:
        leather = [(0, mix(r['bg'], 0, .75)), (.25, mix(r['bg'], r['card'], .35)), (.5, mix(r['card'], r['soft'], .55)), (.75, mix(r['soft'], r['main'], .35)), (1, mix(r['main'], r['text'], .55))]
        paper = [(0, mix(r['bg'], 0, .5)), (.5, mix(r['bg'], r['card'], .75)), (.8, mix(r['card'], r['soft'], .7)), (1, r['soft'])]
        gold = [(0, '#120A05'), (.2, '#40290F'), (.42, '#94692B'), (.62, '#D3A64C'), (.80, r['gold']), (1, '#FFF3CF')]
        w = r['gold'] * [.30, .235, .20]; wood = [(0, w * .10), (.45, w * .55), (.75, w * 1.35), (1, mix(w * 2.4, 1, .35))]
    else:
        m = r['main']; leather = [(0, mix(m, 0, .82)), (.25, mix(m, 0, .55)), (.5, mix(m, 0, .22)), (.72, mix(m, 1, .08)), (1, mix(m, 1, .72))]
        paper = [(0, mix(r['soft'], r['text'], .55)), (.36, mix(r['soft'], r['muted'], .22)), (.5, mix(r['bg'], r['card'], .35)), (.62, r['card']), (1, np.ones(3))]
        gold = [(0, '#2A1405'), (.2, '#5C3512'), (.45, '#A8712C'), (.7, '#E0B050'), (.88, '#F6D683'), (1, '#FFF8E0')]
        w = r['gold'] * [.62, .50, .46]; wood = [(0, w * .15), (.45, w * .72), (.75, w * 1.35), (1, mix(w * 1.8, 1, .4))]
    e = r['main']; b = deepen(e); enamel = [(0, mix(b, 0, .85)), (.35, mix(b, 0, .55)), (.60, b), (.85, mix(b, 1, .30)), (1, mix(b, 1, .8))]
    pearl = [(0, '#1D2733'), (.35, '#7F93A4'), (.7, '#D9E4E8'), (1, '#FFFFFF')]
    silk = [(0, mix(e, 0, .85)), (.4, mix(e, 0, .5)), (.7, mix(e, 0, .1)), (1, mix(e, 1, .5))]
    return dict(leather=leather, paper=paper, gold=gold, wood=wood, enamel=enamel, pearl=pearl, silk=silk)
GAM = dict(leather=.72, paper=.7, gold=.42, wood=.5, enamel=.5, pearl=.5, silk=.6)
BODY = dict(leather=.42, paper=.5, gold=.56, wood=.45, enamel=.60, pearl=.62, silk=.55)
REF = dict(leather=.50, gold=.47, paper=.87, wood=.32, enamel=.56, silk=.50)      # the same skin and the same gold on every page
def vignette(L, cx, cy, r, a):
    h, w = L.shape; y, x = np.mgrid[0:h, 0:w].astype(np.float32); s = w / 390; q = np.hypot((x / s - cx) / r, (y / s - cy) / (r * 1.45)); return L * (1 - a * np.clip(q - .35, 0, 1.2) ** 1.6)
def grade(npz, theme, body=dict(), gam=dict(), ref=dict(), out_ref=None, vig=None, halo=.42, boost=()):
    """each material: median light -> the ramp's body; gamma sets its contrast"""
    d = np.load(npz) if isinstance(npz, str) else npz; L = np.clip(d['L'], 1e-4, None); L = vignette(L, *vig) if vig else L; ref = {**REF, **ref}; R = materials(theme); B = {**BODY, **body}; G = {**GAM, **gam}
    M = dict(gold=d['m1'][..., 0], enamel=d['m1'][..., 1], pearl=d['m1'][..., 2], silk=d['m2'][..., 0], wood=d['m2'][..., 1], paper=d['m2'][..., 2]); M = dict(leather=np.clip(1 - sum(M.values()), 0, 1), **M)
    o = np.zeros(L.shape + (3,)); tot = sum(np.clip(m, 0, 1) for m in M.values()) + 1e-6
    for k, m in M.items():
        s = m > .8; Lk = L
        if k == 'gold' and boost:
            h, w = L.shape; q = w / 390; f = np.ones((h, w), np.float32)
            for x0, y0, x1, y1, a in boost: f[int(y0 * q):int(y1 * q), int(x0 * q):int(x1 * q)] = a
            Lk = L * cv2.GaussianBlur(f, (0, 0), 3 * q)
        if m.max() < .02: continue
        med = ref.get(k) or (np.median(L[s]) if s.sum() > 50 else np.median(L)); 
        if out_ref is not None: out_ref[k] = float(med)
        v = B[k] * (Lk / med) ** G[k]; v = np.where(v < .8, v, .8 + .2 * (1 - np.exp(-(v - .8) / .2)))
        col = ramp(v, R[k])
        if k == 'pearl':                                      # the slow play of colour in the shell
            from noise import cloud
            h, w = L.shape; q = w / 390; n = cloud(h // 3, w // 3, 13 * q / 3, 8, 3); n = cv2.resize(n, (w, h)) * 2.2; col = np.clip(col * (1 + .085 * np.stack([np.sin(n), np.sin(n + 2.3), np.sin(n + 4.1)], -1)), 0, 1)
        o += (np.clip(m, 0, 1) / tot)[..., None] * col
        if k == 'gold': glow = np.clip(v - .80, 0, 1) * np.clip(m, 0, 1)
    if 'glow' in locals():                                    # a trace of halation round the brightest gold, as in a photograph
        s = L.shape[1] / 390; hal = (cv2.GaussianBlur(glow.astype(np.float32), (0, 0), 1.6 * s) + .8 * cv2.GaussianBlur(glow.astype(np.float32), (0, 0), 6 * s))[..., None]; o = 1 - (1 - np.clip(o, 0, 1)) * (1 - np.clip(hal * np.array([1., .84, .52]) * halo, 0, 1))
    return o
def save(o, path, q=88, seed=3):
    o = o + np.random.default_rng(seed).normal(0, .6 / 255, o.shape[:2])[..., None]      # a breath of dither, against banding
    cv2.imwrite(path, (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
