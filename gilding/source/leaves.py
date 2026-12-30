import sys,os,io; os.environ['SC']='4'; sys.path.insert(0,'/tmp')
from shot import run
from PIL import Image; import numpy as np
D='/home/claude/quraani/assets/gilding/'
V={'maghribi':dict(riwayah='warsh',warshScript='maghribi'),'mashriqi':dict(riwayah='warsh',warshScript='mashriqi'),'hafs':dict(riwayah='hafs')}
sheet=[]
for name,pr in V.items():
    def f(pg,go):
        go('/bake',None,3500); pg.wait_for_selector('#page'); pg.evaluate("document.querySelectorAll('#page div, #page span').forEach(e=>e.style.textAlignLast='center')"); pg.wait_for_timeout(1500)
        for k in('page','flowing','ayah'):
            im=Image.open(io.BytesIO(pg.locator('#'+k).screenshot())).convert('RGB'); a=np.asarray(im).astype(int); ink=255-a[...,0]; gold=np.clip(a[...,0]-a[...,1],0,255)
            for part,m in(('ink',ink),('gold',gold)):
                o=np.zeros(m.shape+(4,),np.uint8); o[...,3]=m; Image.fromarray(o,'RGBA').save(f'{D}leaf-{name}-{k}-{"marks" if part=="gold" else part}.webp',quality=60,alpha_quality=88,method=6)
            sheet.append(im)
    run(f,extra={'reader:preferences:v1':dict(appearance='light',mode='text',**pr)})
o=Image.new('RGB',(sum(i.width+20 for i in sheet[:3]),900*3),'#ccc')
for n,i in enumerate(sheet): o.paste(i,(sum(x.width+20 for x in sheet[:n%3]),n//3*900))
o.resize((o.width//2,o.height//2)).save('/tmp/shots/bake.png')
