"""One grey render, any theme: the ramps are worked out from the theme's own roles. Writes shots/themes.jpg."""
import sys; sys.path.insert(0, '/home/claude/masters/living/tools')
from tone import *
from art import shut
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def hx(c): return '#' + ''.join('%02x' % int(round(x)) for x in np.clip(c, 0, 255))
def mix(a, b, t): return hx(rgb(a) + (rgb(b) - rgb(a)) * t)
def derive(p):
    dark = rgb(p['bg']).mean() < 90; k, w = '#000000', '#FFFFFF'; g = p['gold']; m = p['main'] if np.abs(rgb(p['main']) - rgb(g)).sum() > 120 else mix(p['soft'], p['muted'], .6)
    if dark: leaf = [mix(p['bg'], k, .45), mix(p['bg'], m, .17), mix(p['bg'], m, .40), mix(m, p['bg'], .24), mix(m, w, .48), p['text']]; now = [mix(p['bg'], m, .08), mix(p['bg'], m, .40), mix(m, p['bg'], .18), mix(m, w, .45), w]
    else: leaf = [mix(m, k, .45), mix(m, w, .14), mix(m, p['bg'], .42), mix(m, p['bg'], .66), mix(p['bg'], w, .3), w]; now = [mix(m, k, .60), mix(m, k, .22), mix(m, w, .10), mix(m, w, .40), w]
    gold = [mix(g, '#120800', .93), mix(g, '#1a0c00', .70 if dark else .46), mix(g, '#2a1400', .36 if dark else .05), mix(g, '#3a2000', .08) if dark else mix(g, w, .28), mix(g, w, .36 if dark else .62), mix(g, w, .88)]
    return dict(bg=p['bg'], halo=mix(p['bg'], p['card'], 1.0), leaf=list(zip((0, .18, .36, .56, .78, 1), leaf)), now=list(zip((0, .18, .36, .56, 1), now)), gold=list(zip((0, .22, .42, .62, .80, 1), gold)), glow=g, bloom=1. if dark else 0., care=[(0, k), (1, w)], careglow=g)
P = dict(NIGHT=dict(bg='#061526', card='#0C2843', soft='#17395C', text='#ECF8FF', muted='#A5CFEA', main='#5BC4FF', gold='#F2CD70'), EMERALD=dict(bg='#062E25', card='#0D4937', soft='#1B6046', text='#F4F0D6', muted='#B4D1B9', main='#F0C85A', gold='#F0C85A'),
         SAND=dict(bg='#F8F0E4', card='#FFFDF8', soft='#EEDFCB', text='#4A382A', muted='#6F5B49', main='#8A4F25', gold='#A8691F'), SEA=dict(bg='#E8F8F6', card='#FCFFFE', soft='#CFEBE7', text='#123F3A', muted='#43685F', main='#08766D', gold='#B4762A'),
         ROSE=dict(bg='#FFF1F4', card='#FFFFFF', soft='#F7DCE6', text='#512F40', muted='#765263', main='#9C3A65', gold='#B25A2E'), BLACK=dict(bg='#0A0A0A', card='#171717', soft='#262626', text='#FAFAFA', muted='#A1A1A1', main='#E5E5E5', gold='#D8B875'))
if __name__ == '__main__':
    L = layers('today'); shut(L, 362, 14); shut(L, 378, 27); L = {k: cv2.resize(v, (585, 660), interpolation=cv2.INTER_AREA) for k, v in L.items()}; o = []
    for n, p in P.items(): T = derive(p); c, al = colour(L, T, hold=(1, 0)); o.append(over(c, al, lin(hexc(T['bg']))))
    save(WORK + '../shots/themes.jpg', np.vstack([np.hstack(o[:3]), np.hstack(o[3:])]), 88)
