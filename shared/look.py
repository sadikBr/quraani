"""python3 look.py <your folder> [scale]  -> renders every *.dc.html in it to <folder>/shots/<name>.png and one sheet, <folder>/shots/_all.png.
asset:NAME in the html is read from <folder>/assets/NAME or from ../shared/NAME."""
import sys, os, re, glob
from playwright.sync_api import sync_playwright
from PIL import Image
d = os.path.abspath(sys.argv[1]); scale = float(sys.argv[2]) if len(sys.argv) > 2 else 2
shared = os.path.join(os.path.dirname(d), 'shared'); os.makedirs(d + '/shots', exist_ok=True)
def asset(m):
    n = m[1]; p = f'{d}/assets/{n}'
    if not os.path.exists(p): p = f'{shared}/{n}'
    if not os.path.exists(p): print('MISSING ASSET', n)
    return 'file://' + p
files = sorted(glob.glob(d + '/*.dc.html')); shots = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
    c = b.new_context(viewport=dict(width=390, height=844), device_scale_factor=scale); pg = c.new_page()
    pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    for f in files:
        s = open(f).read(); n = os.path.basename(f)[:-8]
        style = re.search(r'<helmet>(.*?)</helmet>', s, re.S)[1]; body = re.search(r'</helmet>(.*)</x-dc>', s, re.S)[1]
        h = re.sub(r'asset:([\w.-]+)', asset, f'<!doctype html><html dir="rtl"><head><meta charset="utf-8">{style}</head><body>{body}</body></html>')
        t = f'{d}/shots/.{n}.html'; open(t, 'w').write(h); pg.goto('file://' + t); pg.wait_for_timeout(500)
        p = f'{d}/shots/{n}.png'; pg.screenshot(path=p); shots.append(p); os.remove(t)
        bad = pg.evaluate("""()=>{const o=[];document.querySelectorAll('span,h1,h2,h3,p,button,b').forEach(e=>{const r=e.getBoundingClientRect(),t=e.textContent.trim();if(t&&r.width&&(r.left<-1||r.right>391||r.bottom>845))o.push('outside: '+t.slice(0,30));if(t&&!e.children.length&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!='inline')o.push('clipped: '+t.slice(0,30));const f=parseFloat(getComputedStyle(e).fontSize);if(t&&!e.children.length&&f<12)o.push('tiny '+f+': '+t.slice(0,30))});return [...new Set(o)].slice(0,8)}""")
        if bad: print(n, bad)
    b.close()
W, H = 390, 844
o = Image.new('RGB', ((W + 20) * len(shots), H), '#777')
for i, p in enumerate(shots): o.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (i * (W + 20), 0))
o.save(d + '/shots/_all.png'); print(len(shots), 'screens:', ', '.join(os.path.basename(p)[:-4] for p in shots))
