"""Grey light, coloured by the theme: a ramp for the leaves that wait, a ramp for the gilded ones, and the gold's own light on both."""
import cv2, numpy as np, OpenEXR, os
WORK = os.path.dirname(os.path.abspath(__file__)) + '/../work/'
def hexc(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32) / 255
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def exr(p):
    ch = OpenEXR.File(p).channels(); a = ch['RGBA'].pixels if 'RGBA' in ch else np.stack([ch[c].pixels for c in 'RGBA'], -1); a = a.astype(np.float32); return a[..., 0], a[..., 3]
def ramp(x, stops):
    xs = [s[0] for s in stops]; cs = lin(np.stack([hexc(s[1]) for s in stops])); return np.stack([np.interp(x, xs, cs[:, i]) for i in range(3)], -1).astype(np.float32)
def curve(v, gain, hold): v = np.maximum(v, 0) * gain; return (v * (1 + v / hold ** 2) / (1 + v)) ** (1 / 2.2)       # film-like: highlights hold
NIGHT = dict(bg='#061526', gold=[(0, '#150a03'), (.22, '#4f310e'), (.42, '#a17328'), (.62, '#e0b256'), (.80, '#F7DE96'), (1, '#FFFBEC')],
             leaf=[(0, '#030d19'), (.18, '#0c2b48'), (.36, '#1c5580'), (.56, '#4b98cc'), (.78, '#a9dcfa'), (1, '#ECF8FF')], now=[(0, '#0a2036'), (.18, '#24628f'), (.36, '#5aa9dc'), (.56, '#a6dcfb'), (1, '#F6FCFF')], glow='#F2B450', bloom=1., care=[(0, '#300a05'), (.20, '#8a2a16'), (.40, '#e0532f'), (.66, '#ff7f56'), (.88, '#ffa582'), (1, '#ffd3c0')], careglow='#ff6a3d')
SEA = dict(bg='#E8F8F6', halo='#FBFFFE', gold=[(0, '#3a1f05'), (.22, '#74440f'), (.42, '#b4762a'), (.62, '#dca24c'), (.80, '#f7d993'), (1, '#fffcee')],
           leaf=[(0, '#0e4741'), (.18, '#2b7b72'), (.36, '#5cada2'), (.56, '#9ad3ca'), (.78, '#d2eeea'), (1, '#ffffff')], now=[(0, '#04332f'), (.18, '#085c55'), (.36, '#148076'), (.56, '#4bb3a7'), (.78, '#a9e0d8'), (1, '#ffffff')],
           glow='#E9B050', bloom=0., care=[(0, '#3a0d05'), (.22, '#7d2413'), (.42, '#c2432a'), (.62, '#e8694a'), (.80, '#f7a890'), (1, '#fff3ec')], careglow='#e8694a')
THEMES = dict(night=NIGHT, sea=SEA)
def layers(name):
    v, a = exr(WORK + name + '.exr'); v = v / np.maximum(a, 1e-3); out = dict(v=v, a=np.clip(a, 0, 1))
    for k in ('lit', 'tone', 'glow', 'care'):
        if os.path.exists(WORK + f'{name}_{k}.exr'):
            x, xa = exr(WORK + f'{name}_{k}.exr'); x = x / np.maximum(xa, 1e-3)
            if x.shape != a.shape: x = cv2.resize(x, a.shape[::-1], interpolation=cv2.INTER_CUBIC)
            out[k] = x
    return out
def blur(x, s):
    """Wide and soft at a quarter of the size."""
    q = cv2.resize(x, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA); q = cv2.GaussianBlur(q, (0, 0), max(s / 4, .8), borderType=cv2.BORDER_CONSTANT); return cv2.resize(q, (x.shape[1], x.shape[0]), interpolation=cv2.INTER_CUBIC)
def colour(L, T, care=False, kg=(1.5, 3.), kl=(1.6, 2.), glow=.05, bloom=.05, hold=(1, 1)):
    """returns premultiplied light and alpha, light-linear."""
    lit = np.clip(L.get('lit', np.zeros_like(L['v'])), 0, 1)[..., None]; now = np.clip(L.get('tone', np.zeros_like(L['v'])), 0, 1)[..., None]
    g = ramp(np.clip(curve(L['v'], *kg), 0, 1), T['gold']); x = np.clip(curve(L['v'], *kl), 0, 1); b = ramp(x, T['leaf']) * (1 - now) + ramp(x, T['now']) * now
    if 'glow' in L: b = b + (np.clip(L['glow'], 0, 4) * glow)[..., None] * lin(hexc(T['glow'])) * .5
    if care: r = ramp(np.clip(curve(L['v'], *kg), 0, 1), T['care']); g = g * (1 - now) + r * now
    c = (g * lit + b * (1 - lit)) * L['a'][..., None]; al = L['a'].copy()
    if bloom and T['bloom']:
        hot = (np.maximum(curve(L['v'], *kg) - .55, 0) * 2.2 * lit[..., 0] * L['a'] * (1 - now[..., 0] if care else 1)).astype(np.float32); W = hot.shape[1] / 390
        halo = sum(w * blur(hot, s * W) for w, s in ((.50, 2.5), (.30, 9), (.20, 34))) * bloom * T['bloom'] * 10
        n = 26 * W; ey, ex = (np.minimum(np.arange(m) + .5, m - np.arange(m) - .5) / n for m in halo.shape); win = lambda e: np.clip(e, 0, 1) ** 2 * (3 - 2 * np.clip(e, 0, 1))
        if care:
            warm = blur((now[..., 0] * lit[..., 0] * L['a']).astype(np.float32), 5 * W) * .55; c = c + warm[..., None] * lin(hexc(T['careglow'])) * (1 - now)
        halo = np.clip(halo * (win(ey)[:, None] if hold[0] else 1) * (win(ex)[None] if hold[1] else 1), 0, 1); h = halo[..., None] * lin(hexc(T['glow'])); c = c + h * (1 - .35 * L['a'][..., None]); al = np.maximum(al, np.clip(halo * .55, 0, 1) * (1 - al) + al)
    return c, al
def over(c, al, bg): return c + bg * (1 - al[..., None])
def dither(x, seed=1): return x + (np.random.default_rng(seed).random(x.shape[:2])[..., None] - .5) * 1.2
def save(path, c, q=90): x = np.clip(dither(srgb(c) * 255), 0, 255).round().astype(np.uint8)[..., ::-1]; cv2.imwrite(path, x, [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_PROGRESSIVE, 1] if path.endswith('jpg') else [])
def save_alpha(path, c, al, q=88):
    """Straight alpha, for a picture laid over the page."""
    al = np.clip(al, 0, 1); rgb = srgb(c / np.maximum(al, 1e-3)[..., None]); x = np.dstack([rgb[..., ::-1], al]) * 255; x[..., 3:] = dither(x[..., 3:]); cv2.imwrite(path, np.clip(x, 0, 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q] if path.endswith('webp') else [])
