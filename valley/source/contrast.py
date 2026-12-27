"""Contrast of every text against the pixels really behind it: median and the worst tenth of its box."""
import re,os,glob,io,sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
d='/home/claude/masters/light'; sh='/home/claude/masters/shared'
def asset(m):
    p=f'{d}/assets/{m[1]}'; return 'file://'+(p if os.path.exists(p) else f'{sh}/{m[1]}')
L=lambda c: (np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722]))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files']); g=b.new_context(viewport=dict(width=390,height=844),device_scale_factor=2).new_page()
    g.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') else r.continue_())
    for f in sorted(glob.glob(d+'/*.dc.html')):
        s=open(f).read(); h=re.sub(r'asset:([\w.-]+)',asset,'<!doctype html><html dir=rtl><meta charset=utf-8>'+re.search(r'<helmet>(.*?)</helmet>',s,re.S)[1]+'<body>'+re.search(r'</helmet>(.*)</x-dc>',s,re.S)[1]); t='/tmp/art/.c.html'; open(t,'w').write(h); g.goto('file://'+t); g.wait_for_timeout(300)
        E=g.evaluate("""()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.textContent.trim();if(!t||n.parentElement.closest('style'))continue;const r=document.createRange();r.selectNodeContents(n);const b=r.getBoundingClientRect(),c=getComputedStyle(n.parentElement);o.push([t,b.x,b.y,b.width,b.height,c.color,parseFloat(c.fontSize)])}return o}""")
        g.add_style_tag(content='*{color:transparent!important}'); im=np.asarray(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))/255.
        print('==',os.path.basename(f)); lo=[]
        for t,x,y,w,hh,c,fs in E:
            c=np.array([float(v) for v in re.findall(r'[\d.]+',c)[:3]])/255; a=im[int(max(0,y+hh*.15)*2):int((y+hh*.85)*2),int(max(0,x)*2):int((x+w)*2)].reshape(-1,3)
            if not len(a): continue
            l=L(a); k=L(c[None])[0]; r=(np.maximum(l,k)+.05)/(np.minimum(l,k)+.05); m,wst=np.median(r),np.percentile(r,10); need=3 if fs>=24 else 4.5
            if wst<need or fs<14 or '-v' in sys.argv: print(f'  {t[:26]:28s} {fs:.0f}px  median {m:.1f}  worst tenth {wst:.1f}','' if wst>=need else '<<<')
    b.close()
