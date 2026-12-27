"""Writes the six screens."""
import os, json
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/..'
def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def mix(a, b, t): return '#' + ''.join('%02X' % round(x + (y - x) * t) for x, y in zip(rgb(a), rgb(b)))
NIGHT = dict(bg='#061526', card='#0C2843', soft='#17395C', text='#ECF8FF', muted='#A5CFEA', main='#5BC4FF', on='#061526', gold='#F2CD70')
SEA = dict(bg='#E8F8F6', card='#FCFFFE', soft='#CFEBE7', text='#123F3A', muted='#43685F', main='#08766D', on='#FFFFFF', gold='#B4762A')
INK = dict(night='#F2CD70', sea='#8A5715')            # gold for small words: dark enough on a light page
CARE = dict(night='#FFB08F', sea='#A8432A')
T = 'night'
def css(p): return ' '.join(f'--{k}:{x};' for k, x in dict(p, care=CARE[T], ink=INK[T], ground=mix(p['bg'], p['card'], .72)).items())
B = 'border: 0; background: none; padding: 0; margin: 0; font-family: inherit; color: inherit; cursor: pointer;'
R = "font-family: 'Aref Ruqaa', serif;"
def ico(d, size=24, w=1.6, style=''): return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block; {style}">{d}</svg>'
GEAR = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"></path><circle cx="16" cy="7" r="2.600"></circle><circle cx="8" cy="17" r="2.600"></circle>'
BACK = '<path d="M5 12h14M13 6l6 6-6 6"></path>'
GO = '<path d="M14.500 6l-6 6 6 6"></path>'
CHECK = '<path d="M5 12.500l4.500 4.500L19 7.500"></path>'
def num(x): return f'<span dir="ltr" style="unicode-bidi: isolate">{x}</span>'
def img(src, w, h, style='', alt=''): return f'<img src="asset:{src}" alt="{alt}" width="{w}" height="{h}" style="display: block; {style}">'
def leaf(w, h):
    """The outline of one leaflet: its foot on the right, its long point on the left."""
    m = h / 2; f = lambda *a: ' '.join(f'{x:.1f}' for x in a)
    return f'M{f(w, m)} C {f(w - .035 * w, m - .30 * h)} {f(w - .13 * w, 0)} {f(w * .62, 0)} C {f(w * .34, 0)} {f(w * .13, h * .24)} {f(0, m)} C {f(w * .13, h * .76)} {f(w * .34, h)} {f(w * .62, h)} C {f(w - .13 * w, h)} {f(w - .035 * w, m + .30 * h)} {f(w, m)} Z'
def leafbtn(label, w=216, h=52, fs=18, style='', fill='var(--main)', ink='var(--on)', attrs=''):
    """One calm tone, one even shape, the words in its middle."""
    return f'<button type="button" {attrs} style="{B} width: {w}px; height: {max(h, 44)}px; display: flex; align-items: center; justify-content: center; flex: none; {style}"><span style="width: 100%; height: {h}px; border-radius: {h / 2:g}px; background: {fill}; color: {ink}; display: flex; align-items: center; justify-content: center; font-size: {fs}px; font-weight: 700">{label}</span></button>'
MARK = '<img src="asset:mark-%s.webp" alt="" width="27" height="18" style="display: block">'
def nav(on):
    items = ['اليوم', 'الصلاة', 'الأهداف', 'الأذكار', 'التسميع', 'الحلقات']; s = ''
    for i, x in enumerate(items):
        a = i == on
        s += f'<button type="button"{" aria-current=" + chr(34) + "page" + chr(34) if a else ""} style="{B} height: 60px; min-width: 52px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: 14px; ' + ('color: var(--ink); font-weight: 700' if a else 'color: var(--muted)') + f'">{MARK % T if a else "<i style=" + chr(34) + "height: 18px" + chr(34) + "></i>"}<span>{x}</span></button>'
    return f'  <nav aria-label="أقسام التطبيق" style="position: absolute; bottom: 8px; right: 10px; left: 10px; display: flex; justify-content: space-between">{s}</nav>'
def page(name, title, var, body):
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Almarai:wght@400;700&family=Aref+Ruqaa:wght@400;700&display=swap">
<style>
@font-face{{font-family:SurahName;src:url(asset:surah_name.ttf)}}
body{{margin:0}}
a{{color:inherit;text-decoration:none}}a:hover{{color:inherit}}
</style>
</helmet>
<div dir="rtl" style="{var} position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: var(--bg); color: var(--text); font-family: 'Almarai', sans-serif; line-height: 1.5">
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
def surah(n, size, style=''):
    ar = ''.join('٠١٢٣٤٥٦٧٨٩'[int(c)] for c in str(n)); return f'<span aria-hidden="true" style="font-family: SurahName; font-size: {size}px; line-height: 1; {style}">{ar}</span>'
def back(title, sub=''):
    s = f'<span style="font-size: 15px; color: var(--muted)">{sub}</span>' if sub else ''
    return f'<header style="position: absolute; top: 30px; right: 8px; left: 20px; display: flex; gap: 4px; align-items: flex-start"><button type="button" aria-label="رجوع" style="{B} width: 48px; height: 48px; display: flex; align-items: center; justify-content: center">{ico(BACK, 24, 1.8)}</button><div style="display: flex; flex-direction: column; padding-top: 1px"><h1 style="{R} margin: 0; font-size: 30px; font-weight: 700; line-height: 1.5">{title}</h1>{s}</div></header>'
def heading(x, style=''): return f'<h2 style="{R} margin: 0; font-size: 21px; font-weight: 700; line-height: 1.5; {style}">{x}</h2>'
def branch(pic, title, sub, state='', tone='var(--ink)', h=60):
    """A row of the hanging stem: its frond points at its words."""
    return f'<button type="button" style="{B} width: 100%; height: {h}px; display: flex; align-items: center; text-align: right">{img(pic, 124, 60, "flex: none")}<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; padding-right: 14px"><span style="font-size: 17px; font-weight: 700">{title}</span><span style="font-size: 14px; color: var(--muted)">{sub}</span></span><span style="font-size: 16px; font-weight: 700; color: {tone}">{state}</span></button>'

def today(name, P, t):
    global T; T = t
    rows = branch(f'b_adhkar-{t}.webp', 'أذكار الصباح', 'اكتملت', ico(CHECK, 22, 2)) + branch(f'b_review-{t}.webp', 'مراجعة المحفوظ', 'من النبأ إلى النازعات', num('40%')) + branch(f'b_mulk-{t}.webp', 'سورة الملك', 'الليلة، من 23:00 إلى 01:00')
    page(name, 'النخلة: اليوم', css(P), f'''  {img(f'today-{t}.jpg', 390, 440, 'position: absolute; top: 10px; left: 0')}
  <header style="position: absolute; top: 28px; right: 20px; left: 8px; display: flex; justify-content: space-between; align-items: flex-start">
    <div style="display: flex; flex-direction: column; gap: 2px; padding-top: 4px"><span style="font-size: 17px; font-weight: 700">الأحد 27 دجنبر</span><span style="font-size: 14px; color: var(--muted)">12 يومًا متتاليًا</span></div>
    <button type="button" aria-label="الإعدادات" style="{B} width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; color: var(--muted)">{ico(GEAR)}</button>
  </header>
  <section style="position: absolute; top: 424px; right: 0; left: 0; display: flex; flex-direction: column; align-items: center">
    <h1 aria-label="سورة الكهف" style="margin: 0; color: var(--gold); height: 62px; display: flex; align-items: center">{surah(18, 64)}</h1>
    <span style="font-size: 16px; margin-top: 2px">الصفحة 294، الآية 10</span>
    {leafbtn('تابع القراءة', style='margin-top: 10px')}
  </section>
  <section aria-label="وردك اليوم" style="position: absolute; top: 597px; right: 0; left: 20px">
    {rows}
  </section>
{nav(0)}''')

def goals(name, P, t):
    global T; T = t
    BX = json.load(open(HERE + '/../work/boxes.json'))
    def goal(pic, title, sub, val):
        y = 53 - BX[pic.rsplit('-', 1)[0]][0]
        return f'<button type="button" style="{B} position: relative; width: 390px; height: 126px; display: block; text-align: right">{img(pic, 390, 104, f"position: absolute; top: {y:.1f}px; right: 0")}<span style="position: absolute; top: 0; right: 20px; display: flex; flex-direction: column"><span style="font-size: 18px; font-weight: 700">{title}</span><span style="font-size: 14px; color: var(--muted)">{sub}</span></span><span style="position: absolute; top: 2px; left: 20px; font-size: 20px; font-weight: 700; color: var(--ink)">{val}</span></button>'
    g = goal(f'g_khatma-{t}.webp', 'ختمة', 'اليوم: الصفحات 372 إلى 381', num('62%')) + goal(f'g_review-{t}.webp', 'مراجعة المحفوظ', 'اليوم: من النبأ إلى النازعات', num('40%')) + goal(f'g_amma-{t}.webp', 'حفظ جزء عمّ', 'اليوم: سورة عبس، 5 آيات', num('85%')) + goal(f'g_mulk-{t}.webp', 'سورة الملك', 'كل ليلة', '6 من 7') + goal(f'g_kahf-{t}.webp', 'سورة الكهف', 'كل جمعة', '2 من 4')
    page(name, 'النخلة: الأهداف', css(P), f'''  <header style="position: absolute; top: 28px; right: 20px; left: 16px; display: flex; justify-content: space-between; align-items: center"><h1 style="{R} margin: 0; font-size: 34px; font-weight: 700; line-height: 1.5">الأهداف</h1>{leafbtn('هدف جديد', 116, 42, 15)}</header>
  <main style="position: absolute; top: 104px; right: 0; left: 0; display: flex; flex-direction: column; gap: 8px">{g}</main>
{nav(2)}''')

def seg(opts, on):
    return '<span style="display: flex; gap: 2px">' + ''.join((leafbtn(o, 74, 36, 15, fill='var(--soft)', ink='var(--gold)', attrs='aria-pressed="true"') if i == on else f'<button type="button" aria-pressed="false" style="{B} height: 44px; min-width: 62px; font-size: 15px; color: var(--muted)">{o}</button>') for i, o in enumerate(opts)) + '</span>'
def line(name, value, h=54): return f'<div style="display: flex; align-items: center; justify-content: space-between; height: {h}px"><span style="font-size: 16px">{name}</span>{value}</div>'
def pick(x): return f'<button type="button" style="{B} display: flex; align-items: center; gap: 6px; font-size: 16px; font-weight: 700; height: 44px">{x}{ico(GO, 18, 1.8, "color: var(--muted)")}</button>'
def switch(): return f'<button type="button" role="switch" aria-checked="true" aria-label="وقفة للترديد" style="{B} width: 56px; height: 44px; display: flex; align-items: center"><span style="display: flex; width: 54px; height: 30px; border-radius: 15px; background: var(--main); padding: 4px; box-sizing: border-box; justify-content: flex-end"><i style="width: 22px; height: 22px; border-radius: 11px; background: var(--on)"></i></span></button>'
def hill(top, P, glow=''):
    return f'<svg aria-hidden="true" width="390" height="{844 - top}" viewBox="0 0 390 {844 - top}" style="position: absolute; top: {top}px; left: 0"><defs><linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{mix(P["card"], P["soft"], .45)}"></stop><stop offset=".12" stop-color="{P["card"]}"></stop><stop offset="1" stop-color="{mix(P["bg"], P["card"], .45)}"></stop></linearGradient><radialGradient id="pool" cx="195" cy="8" r="150" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 4) scale(1 .20)"><stop offset="0" stop-color="{mix(P["gold"], "#A85A10", .45)}" stop-opacity=".55"></stop><stop offset=".30" stop-color="{mix(P["gold"], "#A85A10", .45)}" stop-opacity=".20"></stop><stop offset="1" stop-color="{mix(P["gold"], "#A85A10", .45)}" stop-opacity="0"></stop></radialGradient></defs><path d="M0 18 C 110 2 280 2 390 18 V{844 - top} H0 Z" fill="url(#soil)"></path>{glow}</svg>'
POOL = '<path d="M0 18 C 110 2 280 2 390 18 V120 H0 Z" fill="url(#pool)"></path>'
def talqin(name, P, t):
    global T; T = t
    J = json.load(open(HERE + '/../work/sprigs.json')); lab = ''
    for k in range(1, 6): x = J['foot'][str(k)][0] * 390; lab += f'<span style="position: absolute; top: 368px; left: {x - 30:.0f}px; width: 60px; text-align: center; font-size: 15px; font-weight: 700; color: var(--text)">{num("1" if k == 1 else f"1–{k}")}</span>'
    key = lambda c, x: f'<span style="display: flex; align-items: center; gap: 8px">{img(f"key_{c}-{t}.webp", 40, 18)}{x}</span>'
    page(name, 'النخلة: التلقين', css(P), f'''  {back('التلقين')}
  {img(f'sprigs-{t}.webp', 390, 260, 'position: absolute; top: 112px; left: 0', 'خمس مراحل، تزيد كل مرحلة آية')}
  {hill(344, P)}
  <div style="position: absolute; top: 100px; right: 20px; display: flex; flex-direction: column; gap: 6px; font-size: 15px">{key('gold', 'القارئ')}{key('blue', 'دورك')}</div>
  {lab}
  <main style="position: absolute; top: 412px; right: 20px; left: 20px">
    {line('الآيات', pick('سورة النبأ، 1 إلى 5'))}{line('القارئ', pick('محمود خليل الحصري'))}{line('الرواية', seg(['ورش', 'حفص'], 0))}
    <div style="height: 14px"></div>
    {line('تكرار كل مرحلة', seg(['مرة', 'مرتان', '3 مرات'], 1))}{line('وقفة للترديد', switch())}
  </main>
  <div style="position: absolute; bottom: 30px; right: 0; left: 0; display: flex; justify-content: center">{leafbtn('ابدأ التلقين', 272, 56, 18)}</div>''')

def memorized(name, P, t):
    global T; T = t
    J = json.load(open(HERE + '/../work/crown.json')); x, y = (.3 * a + .7 * b for a, b in zip(*J['78'])); top = 44; W = 452; px, py = x * W + (390 - W) / 2, y * W + top; ly = 492
    page(name, 'النخلة: محفوظك', css(P), f'''  {img(f'crown-{t}.jpg', W, W, f'position: absolute; top: {top}px; left: {(390 - W) // 2}px; max-width: none', 'نخلة محفوظك: لكل سورة سعفة، ولكل آية وريقة')}
  {back('محفوظك')}
  <svg aria-hidden="true" width="390" height="844" viewBox="0 0 390 844" style="position: absolute; top: 0; left: 0; pointer-events: none"><path d="M{px:.1f} {py + 17:.1f} V {ly}" stroke="var(--care)" stroke-width="1.4" fill="none"></path><circle cx="{px:.1f}" cy="{py:.1f}" r="17" fill="none" stroke="var(--care)" stroke-width="1.600"></circle><circle cx="{px:.1f}" cy="{ly}" r="2.500" fill="var(--care)"></circle></svg>
  <section style="position: absolute; top: 496px; right: 20px; left: 16px; display: flex; align-items: center; justify-content: space-between"><span style="display: flex; flex-direction: column"><span style="font-size: 17px; font-weight: 700">الصفحة 583، سورة النبأ</span><span style="font-size: 14px; color: var(--care)">تحتاج إلى مراجعة</span></span>{leafbtn('سمّعها', 104, 44, 16)}</section>
  <section style="position: absolute; top: 578px; right: 0; left: 20px">{branch(f'b_j30-{t}.webp', 'الجزء 30', 'محفوظ كاملًا')}{branch(f'b_j29-{t}.webp', 'الجزء 29', 'محفوظ نصفه')}{branch(f'b_j28-{t}.webp', 'الجزء 28', 'بدأت حفظه')}</section>
  <p style="position: absolute; bottom: 28px; right: 138px; margin: 0; font-size: 15px; color: var(--muted)">27 جزءًا تنتظر</p>''')

def khatma(name, P, t):
    global T; T = t
    page(name, 'النخلة: اكتملت الختمة', css(P), f'''  {img(f'khatma-{t}.jpg', 390, 510, 'position: absolute; top: 24px; left: 0')}
  {hill(506, P, POOL)}
  <section style="position: absolute; top: 556px; right: 0; left: 0; display: flex; flex-direction: column; align-items: center; text-align: center">
    <h1 style="{R} margin: 0; font-size: 46px; font-weight: 700; line-height: 1.5; color: var(--gold)">ختمت القرآن</h1>
    <span style="font-size: 17px; margin-top: 4px">114 سورة، 604 صفحات</span><span style="font-size: 16px; color: var(--muted); margin-top: 6px">تقبّل الله منك</span>
    {leafbtn('بدء ختمة جديدة', 248, 54, 18, 'margin-top: 24px')}
    <button type="button" style="{B} height: 48px; padding: 0 20px; margin-top: 6px; font-size: 16px; color: var(--muted)">العودة إلى اليوم</button>
  </section>''')
if __name__ == '__main__':
    ex = lambda n: os.path.exists(f'{OUT}/assets/{n}')
    today('A-today', NIGHT, 'night'); goals('B-goals', NIGHT, 'night'); talqin('C-talqin', NIGHT, 'night'); memorized('D-memorized', NIGHT, 'night')
    if ex('khatma-night.jpg'): khatma('E-signature', NIGHT, 'night')
    if ex('today-sea.jpg'): today('F-today-light', SEA, 'sea')
