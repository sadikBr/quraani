"""worst text contrast against the art really under it"""
import re, sys, glob, numpy as np, cv2
from playwright.sync_api import sync_playwright
sys.argv = ['x', '/home/claude/masters/craft']; d = sys.argv[1]
L = lambda c: (lambda v: .2126 * v[..., 2] + .7152 * v[..., 1] + .0722 * v[..., 0])(np.where((c / 255.) <= .04045, c / 255. / 12.92, ((c / 255. + .055) / 1.055) ** 2.4))
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); pg = b.new_page(viewport=dict(width=390, height=844))
    for f in sorted(glob.glob(d + '/*.dc.html')):
        s = open(f).read(); st = re.search(r'<helmet>(.*?)</helmet>', s, re.S)[1]; body = re.search(r'</helmet>(.*)</x-dc>', s, re.S)[1]; h = re.sub(r'asset:([\w.-]+)', lambda m: f'file://{d}/assets/{m[1]}', f'<!doctype html><html dir="rtl"><head><meta charset="utf-8">{st}</head><body>{body}</body></html>').replace('https://fonts.googleapis.com', 'file:///none')
        open('/tmp/craft/out/c.html', 'w').write(h); pg.goto('file:///tmp/craft/out/c.html'); pg.wait_for_timeout(300)
        T = pg.evaluate("""()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.textContent.trim()||n.parentElement.closest('style'))continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect(),c=getComputedStyle(n.parentElement);o.push([n.textContent.trim(),b.x,b.y,b.width,b.height,c.color,parseFloat(c.fontSize),c.fontWeight])}return o}""")
        B = pg.evaluate("()=>[...document.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim()||e.ariaLabel,r.width,r.height]}).filter(a=>a[1]<44||a[2]<44)")
        art = cv2.imread(d + '/assets/' + re.search(r'asset:([\w.-]+)"', s)[1]); q = art.shape[1] / 390; out = []
        for t, x, y, w, hh, c, fs, fw in T:
            a = art[max(0, int((y + hh * .22) * q)):int((y + hh * .82) * q), max(0, int(x * q)):int((x + w) * q)]; col = np.array([[int(v) for v in re.findall(r'\d+', c)[:3]]])[..., ::-1]; lt = L(col.astype(float))[0]; la = L(cv2.blur(a, (5, 5)).astype(float)); cr = (np.maximum(la, lt) + .05) / (np.minimum(la, lt) + .05); out.append((round(float(np.percentile(cr, 5)), 1), t[:26], fs))
        out.sort(); print(f.split('/')[-1][:-8], out[:4], 'small targets', B)
    b.close()
