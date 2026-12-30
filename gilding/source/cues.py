"""The five kinds of question as leaves of the mushaf: what is shown in ink, what is recited or chosen as gold on the page. Each two alpha pictures, tinted by the app."""
import io, numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
A = '/home/claude/quraani/assets/'; W, H = 64, 78
T1, T2 = 'مَلِكِ ٱلنَّاسِ ٢', 'إِلَٰهِ ٱلنَّاسِ ٣'
line = lambda t, y, x=32, s=11.4, anchor='middle': f'<text x="{x}" y="{y}" font-size="{s}" text-anchor="{anchor}" direction="rtl">{t}</text>'
bar = lambda x0, x1, y: f'<rect class="m" x="{x0}" y="{y-1.5}" width="{x1-x0}" height="3" rx="1.5"/>'
def frame(y, h, inner='', x0=6., x1=58.): m = y + h / 2; e = 5; return f'<path class="f" d="M {x0} {m} C {x0+e*.4} {m-1} {x0+e*.5} {y} {x0+e} {y} H {x1-e} C {x1-e*.5} {y} {x1-e*.4} {m-1} {x1} {m} C {x1-e*.4} {m+1} {x1-e*.5} {y+h} {x1-e} {y+h} H {x0+e} C {x0+e*.5} {y+h} {x0+e*.4} {m+1} {x0} {m} Z"/>' + inner
q = lambda y: f'<text class="q" x="32" y="{y}" text-anchor="middle">؟</text>'
LEAVES = dict(
    complete=line('مَلِكِ', 25, 57, s=14, anchor='start') + bar(7, 29, 21.5) + bar(7, 57, 38) + bar(7, 57, 52) + bar(26, 57, 66),
    next=line(T1, 25, s=13) + bar(7, 57, 39) + bar(7, 57, 53) + bar(26, 57, 67),
    previous=bar(7, 57, 14) + bar(7, 57, 28) + bar(7, 57, 42) + line(T2, 65, s=13),
    surah=frame(8, 21, q(24.2)) + line(T1, 47.5, s=13) + line(T2, 66.5, s=13),
    similar=line('مَلِكِ ٱلنَّاسِ', 23.5, s=14) + frame(33, 15, bar(17, 47, 40.5)) + frame(54, 15, bar(23, 41, 61.5)))
page = f'''<style>@font-face{{font-family:q;src:url(file://{A}fonts/UthmanicHafs_V22.ttf)}}@font-face{{font-family:n;src:url(file://{A}fonts/NotoNaskhArabic-Bold.ttf)}}body{{margin:0;background:#fff}}svg{{display:block}}text{{font-family:q;fill:#000;stroke:#000;stroke-width:.32px}}.q{{stroke:none;font-family:n;font-size:15px;fill:#f00}}.m{{fill:#f00;opacity:.62}}.f{{fill:none;stroke:#f00;stroke-width:1.1}}</style>''' + ''.join(f'<svg id="{n}" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{b}</svg>' for n, b in LEAVES.items())
open('/tmp/craft/out/cues.html', 'w').write(page)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(device_scale_factor=5); pg.goto('file:///tmp/craft/out/cues.html'); pg.wait_for_timeout(900); ims = []
    for n in LEAVES:
        a = np.asarray(Image.open(io.BytesIO(pg.locator('#' + n).screenshot())).convert('RGB')).astype(int); ink = 255 - a[..., 0]; gold = np.clip(a[..., 0] - a[..., 1], 0, 255); ims.append(a)
        for part, m in (('ink', ink), ('marks', gold)):
            o = np.zeros(m.shape + (4,), np.uint8); o[..., 3] = m; Image.fromarray(o, 'RGBA').resize((W * 4, H * 4), Image.LANCZOS).save(f'{A}gilding/cue-{n}-{part}.webp', quality=60, alpha_quality=88, method=6)
    b.close(); Image.fromarray(np.hstack(ims).astype(np.uint8)).save('/tmp/shots/cues.png')
