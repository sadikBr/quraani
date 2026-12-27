"""Writes the six screens. Colours are roles on the root; pictures are light layers graded for the theme shown."""
import os, sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from grade import T
OUT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def hx(c): return [int(c[i:i+2],16) for i in (1,3,5)]
def mx(a,b,t): return '#'+''.join('%02X'%round(x+(y-x)*t) for x,y in zip(hx(a),hx(b)))
def rgba(c,a): return 'rgba(%d,%d,%d,%s)'%(*hx(c),a)
FONT='family=Aref+Ruqaa:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600'
B='border: 0; background: none; padding: 0; margin: 0; font-family: inherit; color: inherit; cursor: pointer;'
R="font-family: 'Aref Ruqaa', serif;"
def ico(d,size=24,w=1.7): return f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" style="flex: none; display: block">{d}</svg>'
BACK='<path d="M9 5l7 7-7 7"></path>'; GO='<path d="M15 5l-7 7 7 7"></path>'; CHECK='<path d="M5 12.500l4.500 4.500L19 7.500"></path>'; PLAY='<path d="M8 5.500v13l10.500-6.500Z"></path>'; PLUS='<path d="M12 5v14M5 12h14"></path>'
GEAR='<path d="M4 7h9M17 7h3M4 17h3M11 17h9"></path><circle cx="15" cy="7" r="2"></circle><circle cx="9" cy="17" r="2"></circle>'
BOOK='<path d="M12 6.500c-2-1.500-5-2-8.500-2v13c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-13c-3.500 0-6.500.5-8.500 2Z"></path><path d="M12 6.500v13"></path>'
def cart(w,h,r=9):
    """a panel with hollowed corners, as carved doors and plaster panels have them"""
    return f'M{r} 0H{w-r}A{r} {r} 0 0 0 {w} {r}V{h-r}A{r} {r} 0 0 0 {w-r} {h}H{r}A{r} {r} 0 0 0 0 {h-r}V{r}A{r} {r} 0 0 0 {r} 0Z'
def button(label,icon,w,h=50,css='',fill='var(--main)',col='var(--on)',fs=17,line=''):
    st=f' stroke="{line}" stroke-width="1.500"' if line else ''
    return f'<button type="button" style="{B} position: absolute; width: {w}px; height: {h}px; color: {col}; {css}"><svg aria-hidden="true" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="position: absolute; top: 0; right: 0; display: block"><path d="{cart(w,h)}" fill="{fill}"{st}></path></svg><span style="position: relative; height: 100%; display: flex; align-items: center; justify-content: center; gap: 9px; font-size: {fs}px; font-weight: 600">{icon}{label}</span></button>'
def page(name,title,theme,body,extra=''):
    t=T[theme]; d=t['dark']
    v=' '.join(f'--{k}: {t[k]};' for k in ('bg','card','soft','text','muted','main','on','gold'))
    v+=f" --title: {t['gold'] if d else mx(t['gold'],t['text'],.38)}; --quiet: {mx(t['muted'],t['text'],.25 if d else .35)}; --panel: {rgba(mx(t['card'],t['soft'],.15),.72)};"
    html=f'''<!doctype html>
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
@font-face{{font-family:Surah;src:url(asset:surah_name.ttf)}}
body{{margin:0}}
a{{color:inherit;text-decoration:none}}a:hover{{color:inherit}}
{extra}</style>
</helmet>
<div dir="rtl" style="{v} position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: var(--bg); color: var(--text); font-family: 'IBM Plex Sans Arabic', sans-serif; line-height: 1.5">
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
    open(f'{OUT}/{name}.dc.html','w').write(html)
def art(src): return f'<img src="asset:{src}" alt="" width="390" height="844" style="position: absolute; top: 0; right: 0; width: 390px; height: 844px; display: block">'
TABS=['اليوم','الصلاة','الأهداف','الأذكار','التسميع','الحلقات']
def nav(on,col='var(--quiet)'):
    s=''.join(f'<button type="button" {"aria-current=page " if 0 else ""}style="{B} flex: 1 1 auto; height: 56px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; font-size: 15px; '+(f'color: var(--text); font-weight: 600"><i style="width: 18px; height: 3px; background: var(--gold); display: block"></i>{x}</button>' if i==on else f'color: {col}"><i style="width: 18px; height: 3px; display: block"></i>{x}</button>') for i,x in enumerate(TABS))
    return f'<nav style="position: absolute; bottom: 12px; right: 12px; left: 12px; display: flex; justify-content: space-between">{s}</nav>'
def txt(x,css): return f'<span style="position: absolute; {css}">{x}</span>'
def today(name,theme,img):
    t=T[theme]
    rows=''
    for cy,ti,su,en in ((591,'أذكار الصباح','اكتملت',ico(CHECK,26,2)),(661,'مراجعة المحفوظ','من النبأ إلى النازعات',f'<span style="{R} font-size: 26px; line-height: 1">40%</span>'),(731,'سورة الملك','الليلة، من 23:00 إلى 01:00','')):
        rows+=f'<button type="button" style="{B} position: absolute; top: {cy-34}px; right: 14px; left: 24px; height: 68px; text-align: right"><span style="position: absolute; right: 66px; top: 8px; font-size: 18px; font-weight: 600; line-height: 1.5">{ti}</span><span style="position: absolute; right: 66px; top: 35px; font-size: 14px; color: var(--quiet)">{su}</span><span style="position: absolute; left: 0; top: 0; height: 68px; display: flex; align-items: center; color: var(--title)">{en}</span></button>'
    body=f'''{art(img)}
<header>
{txt('الأحد 27 دجنبر','top: 40px; right: 24px; font-size: 15px; height: 44px; display: flex; align-items: center')}
<button type="button" aria-label="الإعدادات" style="{B} position: absolute; top: 40px; left: 14px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center">{ico(GEAR)}</button>
</header>
<main>
<h1 aria-label="سورة الكهف" style="position: absolute; top: 88px; right: 20px; margin: 0; font-family: Surah; font-weight: 400; font-size: 98px; line-height: 88px; color: var(--title)">١٨</h1>
{txt('الصفحة 294، الآية 10','top: 178px; right: 24px; font-size: 16px')}
{button('تابع القراءة',ico(BOOK,22,1.8),178,50,'top: 212px; right: 24px')}
<h2 style="position: absolute; top: 519px; right: 24px; margin: 0; {R} font-weight: 700; font-size: 25px; line-height: 1.5">ورد اليوم</h2>
{txt('12 يومًا متتاليًا','top: 530px; left: 24px; font-size: 14px; color: var(--quiet)')}
{rows}
</main>
{nav(0)}'''
    page(name,'اليوم',theme,body)
def back(title,size=32):
    return f'''<button type="button" aria-label="رجوع" style="{B} position: absolute; top: 40px; right: 12px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center">{ico(BACK,24,2)}</button>
<h1 style="position: absolute; top: 34px; right: 58px; margin: 0; {R} font-weight: 700; font-size: {size}px; line-height: 56px">{title}</h1>'''
def goals(name,theme,img):
    top=[128,252,376,500,624]; rows=''
    for k,(ti,su,n) in enumerate((('ختمة','اليوم: الصفحات 372 إلى 381','62%'),('مراجعة المحفوظ','اليوم: من النبأ إلى النازعات','40%'),('حفظ جزء عمّ','اليوم: سورة عبس، 5 آيات','85%'),('سورة الملك','كل ليلة','6 من 7'),('سورة الكهف','كل جمعة','2 من 4'))):
        y=top[k]
        rows+=f'<button type="button" style="{B} position: absolute; top: {y+12}px; right: 0; left: 0; height: 110px; text-align: right"><span style="position: absolute; right: 24px; top: 27px; font-size: 18px; font-weight: 600">{ti}</span><span style="position: absolute; right: 24px; top: 57px; font-size: 14px; color: var(--quiet)">{su}</span><span style="position: absolute; left: 26px; top: 3px; {R} font-size: 26px; line-height: 36px; color: var(--gold)">{n}</span></button>'
    body=f'''{art(img)}
<header>
<h1 style="position: absolute; top: 34px; right: 24px; margin: 0; {R} font-weight: 700; font-size: 34px; line-height: 56px">الأهداف</h1>
{button('هدف جديد',ico(PLUS,20,2.2),132,44,'top: 42px; left: 20px',fs=16)}
</header>
<main>{rows}</main>
{nav(2)}'''
    page(name,'الأهداف',theme,body)
def panel(top,h,inner): return f'<section style="position: absolute; top: {top}px; right: 24px; left: 24px; height: {h}px">{inner}</section>'
def setrow(name,val,h=52): return f'<div style="display: flex; align-items: center; justify-content: space-between; height: {h}px"><span style="font-size: 16px; font-weight: 500">{name}</span>{val}</div>'
def pick(x): return f'<button type="button" style="{B} display: flex; align-items: center; gap: 5px; height: 44px; font-size: 16px; color: var(--gold)">{x}{ico(GO,18,2)}</button>'
def seg(opts,on,ws):
    s=''
    for i,(o,w) in enumerate(zip(opts,ws)):
        bgd=f'<svg aria-hidden="true" width="{w}" height="38" style="position: absolute; top: 3px; right: 0; display: block"><path d="{cart(w,38,7)}" fill="var(--gold)"></path></svg>' if i==on else ''
        s+=f'<button type="button" aria-pressed="{str(i==on).lower()}" style="{B} position: relative; width: {w}px; height: 44px; font-size: 15px; '+('font-weight: 600; color: var(--bg)' if i==on else 'color: var(--quiet)')+f'">{bgd}<span style="position: relative">{o}</span></button>'
    return f'<span style="display: flex; gap: 2px; margin-left: -6px">{s}</span>'
def talqin(name,theme,img):
    cx=[280,222,162,101,38]
    lab=''.join(f'<span dir="ltr" style="position: absolute; top: 281px; left: {x-24}px; width: 48px; text-align: center; {R} font-size: 17px; line-height: 20px; color: var(--text)">{"1" if n==0 else f"1–{n+1}"}</span>' for n,x in enumerate(cx))
    sw=f'<button type="button" role="switch" aria-checked="true" aria-label="وقفة للترديد" style="{B} width: 56px; height: 44px; margin-left: -2px"><svg aria-hidden="true" width="56" height="44" style="display: block"><path transform="translate(2 8)" d="{cart(52,28,6)}" fill="var(--gold)"></path><rect x="7" y="13" width="18" height="18" rx="3" fill="var(--bg)"></rect></svg></button>'
    p1=setrow('الآيات',pick('سورة النبأ، 1 إلى 5'))+setrow('القارئ',pick('محمود خليل الحصري'))+setrow('الرواية',seg(['ورش','حفص'],0,[66,66]))
    p2=setrow('تكرار كل مرحلة',seg(['مرة','مرتان','3 مرات'],0,[52,62,66]))+setrow('وقفة للترديد',sw)
    body=f'''{art(img)}
<header>{back('التلقين')}
<p style="position: absolute; top: 90px; right: 24px; margin: 0; font-size: 15px; line-height: 1.6">يقرأ القارئ، ثم تردد بعده.<br>وكل مرة تزيد آية.</p></header>
<main>
{lab}
<span style="position: absolute; top: 262px; right: 18px; {R} font-weight: 700; font-size: 25px; line-height: 40px">القارئ</span>
<span style="position: absolute; top: 311px; right: 18px; {R} font-weight: 700; font-size: 25px; line-height: 40px; color: var(--gold)">دورك</span>
{panel(438,166,p1)}
{panel(614,114,p2)}
{button('ابدأ التلقين',ico(PLAY,22,2),358,54,'top: 757px; right: 16px',fs=18)}
</main>'''
    page(name,'التلقين',theme,body)
def memorized(name,theme,img):
    import json; from cam import KS
    info=json.load(open('/tmp/art/ksar_now.bin.json')); lab=''
    for j in range(30,0,-1):
        x,y=KS.px(info[str(j)]['door']); x-=13*(j==30); y+=14*(j>=28); on=j>=28; fs=18 if on else 14
        lab+=f'<button type="button" aria-label="الجزء {j}" style="{B} position: absolute; left: {x-22:.0f}px; top: {y-24:.0f}px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; {R} font-size: {fs}px; line-height: 1; text-shadow: 0 0 4px var(--bg), 0 0 9px var(--bg); color: {"var(--gold)" if on else "var(--muted)"}">{j}</button>'
    wx,wy=KS.px(info['30']['win'][1])
    ring=f'<svg aria-hidden="true" width="390" height="844" style="position: absolute; top: 0; left: 0; pointer-events: none"><circle cx="{wx:.1f}" cy="{wy:.1f}" r="9" fill="none" stroke="var(--text)" stroke-width="1.500"></circle><path d="M{wx:.1f} {wy+9:.1f}V650" stroke="var(--text)" stroke-width="1.200" stroke-dasharray="1 4" stroke-linecap="round" fill="none"></path></svg>'
    body=f'''{art(img)}
<header>{back('محفوظك')}
<p style="position: absolute; top: 90px; right: 24px; margin: 0; font-size: 15px; line-height: 1.6">كل بيت جزء، وكل نافذة صفحة.<br>تضيء حين تحفظها.</p></header>
<main>
{ring}{lab}
<section>
<h2 style="position: absolute; top: 655px; right: 24px; margin: 0; {R} font-weight: 700; font-size: 25px; line-height: 40px">نافذة خفت ضوؤها</h2>
{txt('الصفحة 583، سورة النبأ','top: 700px; right: 24px; font-size: 16px')}
{txt('تحتاج إلى مراجعة','top: 726px; right: 24px; font-size: 14px; color: var(--quiet)')}
{button('راجعها',ico(BOOK,22,1.8),124,52,'top: 694px; left: 24px',fs=17)}
</section>
</main>'''
    page(name,'محفوظك',theme,body)
def khatma(name,theme,img):
    body=f'''{art(img)}
<button type="button" aria-label="إغلاق" style="{B} position: absolute; top: 40px; right: 12px; width: 44px; height: 44px; display: flex; align-items: center; justify-content: center">{ico('<path d="M6 6l12 12M18 6L6 18"></path>',24,2)}</button>
<main>
<h1 style="position: absolute; top: 596px; right: 0; left: 0; margin: 0; text-align: center; {R} font-weight: 700; font-size: 48px; line-height: 72px; color: var(--gold)">أتممت الختمة</h1>
{txt('604 صفحات، أضاءت كلها','top: 670px; right: 0; left: 0; text-align: center; font-size: 17px')}
{button('ابدأ ختمة جديدة',ico(BOOK,22,1.8),358,54,'top: 722px; right: 16px',fs=18)}
<button type="button" style="{B} position: absolute; top: 782px; right: 95px; width: 200px; height: 44px; font-size: 16px">العودة إلى اليوم</button>
</main>'''
    page(name,'ختمة',theme,body)
if __name__=='__main__':
    today('A-today','NIGHT','today-night.jpg')
    goals('B-goals','NIGHT','goals-night.jpg')
    talqin('C-talqin','NIGHT','talqin-night.jpg')
    memorized('D-memorized','NIGHT','village-night.jpg')
    khatma('E-signature','NIGHT','khatma-night.jpg')
    today('F-today-light','SEA','today-day.jpg')
