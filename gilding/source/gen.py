"""writes the six screens"""
import os, sys, math
from icons import svg
from grade import THEMES, rgb, mix
OUT = '/home/claude/masters/craft'
hx = lambda c: '#' + ''.join('%02X' % round(max(0, min(1, v)) * 255) for v in c)
FONT = 'family=Amiri:wght@400;700&family=Markazi+Text:wght@400;500;600;700'
AM = "font-family: Amiri, serif;"; B = 'border: 0; background: none; padding: 0; margin: 0; font-family: inherit; color: inherit; cursor: pointer;'
def css(t):
    T = THEMES[t]; r = {k: rgb(v) for k, v in T.items() if isinstance(v, str)}; v = {k: T[k] for k in ('bg', 'card', 'soft', 'text', 'muted', 'main', 'on', 'gold')}
    # what is written on leather, on the leaf, and in gold
    if T['dark']: v.update(hide='#ECF8FF', hidemuted='#B5D8EE', foil='#F2CD70', leaf=v['text'], leafmuted=v['muted'], leafgold='#F2CD70')
    else: v.update(hide='#FFFFFF', hidemuted=hx(mix(r['main'], 1, .82)), foil='#F8DC94', leaf=v['text'], leafmuted=v['muted'], leafgold=hx(mix(r['gold'], 0, .22)))
    v['wood'] = '#EADBBC' if T['dark'] else '#F6EBD2'      # on walnut
    return ' '.join(f'--{k}: {x};' for k, x in v.items())
def page(name, title, theme, art, body, style=''):
    html = f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{FONT}&display=swap">
<style>
body{{margin:0}}
a{{color:inherit;text-decoration:none}}a:hover{{color:inherit}}
{style}
</style>
</helmet>
<div dir="rtl" style="{css(theme)} position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: var(--bg); color: var(--leaf); font-family: 'Markazi Text', serif; font-size: 18px; line-height: 1.3">
<img src="asset:{art}" alt="" width="390" height="844" style="position: absolute; top: 0; left: 0; width: 390px; height: 844px">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":390,"height":844}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
    open(f'{OUT}/{name}.dc.html', 'w').write(html)
def box(x, y, w, h, inner, more='', tag='div', extra=''):       # x from the right edge
    return f'<{tag}{extra} style="position: absolute; right: {x}px; top: {y}px; width: {w}px; height: {h}px; box-sizing: border-box; {more}">{inner}</{tag}>'
def btn(x, y, w, h, inner, more='', label=''): return box(x, y, w, h, inner, B + more, 'button', ' type="button"' + (f' aria-label="{label}"' if label else ''))
import re
NF = "font-family: 'Markazi Text', serif;"
def n(t, size=1.08, w=600): return re.sub(r'([0-9]+(?:%)?)', lambda m: f'<span dir="ltr" style="{NF} font-weight: {w}; font-size: {size}em">{m[1]}</span>', t)      # one face for every number
NAVS = ['اليوم', 'الصلاة', 'الأهداف', 'الأذكار', 'التسميع', 'الحلقات']
def nav(on):
    s = ''.join(f'<button type="button" style="{B} width: 65px; height: 76px; padding-top: 45px; box-sizing: border-box; font-size: 17px; line-height: 20px; ' + ('font-weight: 700; color: var(--foil)' if i == on else 'font-weight: 500; color: var(--hidemuted)') + f'">{t}</button>' for i, t in enumerate(NAVS))
    return f'<nav aria-label="أقسام التطبيق" style="position: absolute; right: 0; bottom: 0; width: 390px; height: 76px; display: flex">{s}</nav>'
def clasp(cy, a, e, text, size=23, icon=''): return btn(195 - a - e, cy - 28, 2 * (a + e), 56, (icon and svg(icon, 20, 2, 'margin-left: 9px')) + f'<span>{text}</span>', f'display: flex; align-items: center; justify-content: center; padding-bottom: 2px; font-size: {size}px; font-weight: 600; line-height: 30px; color: #FFFFFF')
def head(t, c='var(--hide)'): return btn(8, 8, 48, 48, svg('back', 26, 2), f'display: flex; align-items: center; justify-content: center; color: {c}', 'رجوع') + box(60, 8, 300, 48, f'<h1 style="margin: 0; {AM} font-size: 28px; font-weight: 700; line-height: 46px; color: {c}">{t}</h1>')
def today(name, theme, art):
    b = box(20, 6, 280, 52, f'<h1 style="margin: 0; {AM} font-weight: 700; font-size: 22px; line-height: 30px; color: var(--hide)">{n("الأحد 27 دجنبر")}</h1><span style="display: block; font-size: 18px; line-height: 20px; color: var(--foil)">12 يومًا متتاليًا</span>', 'padding-top: 2px')
    b += btn(330, 8, 48, 48, svg('user', 24, 1.7), 'display: flex; align-items: center; justify-content: center; color: var(--hide)', 'الحساب والإعدادات')
    b += box(95, 281, 200, 26, 'الصفحة 294، الآية 10', 'text-align: center; font-size: 19px; font-weight: 500; color: var(--hide)')
    b += clasp(458, 74, 36, 'تابع القراءة')
    b += box(20, 508, 350, 32, f'<h2 style="margin: 0; {AM} font-size: 20px; font-weight: 700; line-height: 32px">وردك اليوم</h2>')
    rows = [('أذكار الصباح', 'اكتملت', ''), ('مراجعة المحفوظ', 'من النبأ إلى النازعات', '40%'), ('سورة الملك', 'الليلة، من 23:00 إلى 01:00', '')]
    for (a, c, e), y in zip(rows, (580, 645, 710)):
        e = f'<span dir="ltr" style="font-size: 25px; font-weight: 600; color: var(--leafgold)">{e}</span>' if e else ''
        b += btn(0, y - 31, 390, 62, f'<span style="flex: 1"><span style="display: block; {AM} font-size: 21px; font-weight: 700; line-height: 30px">{a}</span><span style="display: block; font-size: 18px; line-height: 21px; color: var(--leafmuted)">{c}</span></span>{e}', 'display: flex; align-items: center; text-align: right; padding: 0 76px 0 20px')
    page(name, 'اليوم', theme, art, b + nav(0))
def goals(name, theme, art):
    b = box(20, 8, 200, 52, f'<h1 style="margin: 0; {AM} font-size: 28px; font-weight: 700; line-height: 50px; color: var(--hide)">الأهداف</h1>')
    b += btn(230, 8, 144, 56, svg('plus', 18, 2.2, 'margin-left: 6px') + 'هدف جديد', 'display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 600; color: #FFFFFF')
    rows = [('ختمة', 'اليوم: الصفحات 372 إلى 381', '62%'), ('مراجعة المحفوظ', 'اليوم: من النبأ إلى النازعات', '40%'), ('حفظ جزء عمّ', 'اليوم: سورة عبس، 5 آيات', '85%'), ('سورة الملك', 'كل ليلة', '6 من 7'), ('سورة الكهف', 'كل جمعة', '2 من 4')]
    for (a, c, e), y in zip(rows, (74, 208, 342, 476, 610)):
        b += btn(0, y, 390, 116, f'<span style="flex: 1"><span style="display: block; {AM} font-size: 21px; font-weight: 700; line-height: 30px; color: var(--hide)">{a}</span><span style="display: block; font-size: 18px; line-height: 20px; color: var(--hidemuted)">{c}</span></span><span dir="{"ltr" if "%" in e else "rtl"}" style="font-size: 28px; line-height: 34px; font-weight: 600; color: var(--foil); padding-top: 8px">{e}</span>', 'display: flex; align-items: flex-start; text-align: right; padding: 0 20px')
    page(name, 'الأهداف', theme, art, b + nav(2))
def talqin(name, theme, art):
    from c_talqin import N, cell, R1, R2, CL
    b = head('التلقين') + box(20, 56, 350, 24, 'تسمع آية ثم ترددها، ثم آيتين، حتى تكتمل الخمس.', 'font-size: 18px; color: var(--wood)')
    lab = lambda x, t: box(x, 88, 168, 28, t, f'{AM} font-size: 20px; font-weight: 700; line-height: 28px; text-align: center; color: var(--hide)')
    b += lab(23, 'القارئ') + lab(199, 'دورك')
    for r in range(N):
        for c in range(2 * N):
            q = c - (N - 1 - r) if c < N else c - N
            if (c < N and q >= 0) or (c >= N and q <= r): x, y = cell(c, r); b += f'<span style="position: absolute; left: {x - 15:.1f}px; top: {y - 13:.1f}px; width: 30px; text-align: center; font-size: 20px; line-height: 26px; font-weight: 700; color: {"#2B1A08" if c < N else "#122539"}">{q + 1}</span>'
    h2 = lambda y, t: box(20, y, 350, 32, f'<h2 style="margin: 0; {AM} font-size: 20px; font-weight: 700; line-height: 32px">{t}</h2>')
    row = lambda y, t: box(20, y - 24, 200, 48, t, 'font-size: 20px; font-weight: 500; line-height: 48px')
    val = lambda y, t: btn(120, y - 24, 254, 48, t + svg('go', 18, 2, 'margin-right: 6px; color: var(--leafmuted)'), 'display: flex; align-items: center; justify-content: flex-end; font-size: 20px; font-weight: 500; color: var(--leafgold)')
    opt = lambda y, L, w, t, on: f'<button type="button" aria-pressed="{"true" if on else "false"}" style="position: absolute; left: {L}px; top: {y - 22}px; width: {w}px; height: 44px; {B} font-size: 19px; line-height: 44px; text-align: center; ' + ('font-weight: 700; color: #2B1A08' if on else 'font-weight: 500; color: var(--leaf)') + f'">{t}</button>'
    b += h2(330, 'ماذا تسمع؟') + row(R1[0], 'الآيات') + val(R1[0], 'سورة النبأ، 1 إلى 5') + row(R1[1], 'القارئ') + val(R1[1], 'محمود خليل الحصري') + row(R1[2], 'الرواية') + opt(R1[2], 99, 74, 'ورش', 1) + opt(R1[2], 23, 76, 'حفص', 0)
    b += h2(554, 'كيف يتكرر؟') + row(R2[0], 'تكرار كل مرحلة') + opt(R2[0], 147, 62, 'مرة', 0) + opt(R2[0], 85, 62, 'مرتان', 1) + opt(R2[0], 23, 62, '3 مرات', 0) + row(R2[1], 'وقفة للترديد')
    b += f'<button type="button" role="switch" aria-checked="true" aria-label="وقفة للترديد" style="{B} position: absolute; left: 16px; top: {R2[1] - 22}px; width: 64px; height: 44px"></button>'
    b += clasp(CL, 100, 36, 'ابدأ التلقين', icon='play')
    page(name, 'التلقين', theme, art, b)
def memorized(name, theme, art):
    from d_memorized import place, STATE, CARE, CL, LENS, SPOT, ZOOM
    b = head('محفوظك', 'var(--leaf)')
    for j in range(1, 31):
        x, y = place(j); full = j in STATE; b += f'<button type="button" aria-label="الجزء {j}" style="{B} position: absolute; left: {x - 33}px; top: {y - 33}px; width: 66px; height: 66px; text-align: center; font-size: {21 if full else 19}px; line-height: 66px; font-weight: {700 if full else 500}; color: var(--{"foil" if full else "hidemuted"})">{j}</button>'
    b += box(20, 522, 350, 26, '30 مكتمل، و29 في نصفه، و28 في أوله', 'font-size: 18px; color: var(--leafmuted)')
    b += box(20, CARE - 32, 200, 34, n('الصفحة 583، سورة النبأ'), f'{AM} font-size: 23px; font-weight: 700; line-height: 34px') + box(20, CARE + 4, 200, 26, 'تحتاج إلى مراجعة', 'font-size: 19px; color: var(--leafgold)')
    # the detail call-out of a museum plate: a ring on the place, two tangents, the same place seen close
    (x0, y0), (x1, y1, r1) = SPOT, LENS; r0 = r1 / ZOOM; d_ = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); g = math.acos((r0 - r1) / d_); pt = lambda x, y, r, s: (x + r * math.cos(a + s * g), y + r * math.sin(a + s * g)); L = ''.join('<path d="M%.1f %.1fL%.1f %.1f"></path>' % (*pt(x0, y0, r0, s), *pt(x1, y1, r1 + 1, s)) for s in (1, -1))
    b += f'<svg aria-hidden="true" width="390" height="844" viewBox="0 0 390 844" fill="none" stroke="var(--leaf)" stroke-width="1.3" style="position: absolute; top: 0; left: 0; pointer-events: none"><circle cx="{x0}" cy="{y0}" r="{r0:.1f}"></circle>{L}</svg>'
    b += clasp(CL, 92, 36, 'سمّع الصفحة')
    page(name, 'محفوظك', theme, art, b)
def khatma(name, theme, art):
    b = box(20, 40, 350, 60, f'<h1 style="margin: 0; {AM} font-size: 40px; font-weight: 700; line-height: 60px; color: var(--foil)">أتممت الختمة</h1>', 'text-align: center') + box(20, 104, 350, 28, 'قرأت المصحف كله، من الفاتحة إلى الناس', 'text-align: center; font-size: 20px; color: var(--wood)')
    b += clasp(744, 100, 36, 'ابدأ ختمة جديدة') + btn(95, 779, 200, 46, 'العودة إلى اليوم', 'font-size: 20px; text-align: center; line-height: 46px; color: var(--wood)')
    page(name, 'أتممت الختمة', theme, art, b)
if __name__ == '__main__':
    today('A-today', 'NIGHT', 'today-night.webp'); goals('B-goals', 'NIGHT', 'goals-night.webp'); talqin('C-talqin', 'NIGHT', 'talqin-night.webp'); memorized('D-memorized', 'NIGHT', 'chest-night.webp'); khatma('E-signature', 'NIGHT', 'khatma-night.webp'); today('F-today-light', 'SEA', 'today-sea.webp')
