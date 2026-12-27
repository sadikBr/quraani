import sys; sys.argv=['x']; from export import *
import export as E, math
E.OUT='/home/claude/quraani/assets/gilding'
def shamsa(n, part=None):
    g=load(f'sh{n}_g'); b=load(f'sh{n}_b'); k=3.; H,W=b['L'].shape
    paper=np.clip(b['m2'][...,2],0,1); skin=1-paper; sh=cast(skin,k)
    ref=np.median(load('cover_b')['L'][141:168]); w=b['L'][int(150*k):int(200*k),int(150*k):int(200*k)]; f=ref/np.median(w); b['L']=b['L']*f
    ad,al=split(b['L'],'leather'); save(f'shamsa-{n}-shade',None,ad*skin+sh*paper,350,350,2.5); save(f'shamsa-{n}-skin',None,skin,350,350,2.); save(f'shamsa-{n}-light',None,al*skin,350,350,2.5)
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/k-175; a=(np.arctan2(xx,-yy)/(2*math.pi)+.5/n)%1; m=None
    if part: m=((a*n<part)|(np.hypot(xx,yy)<96+13.2)).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),.6)
    leaf(f'shamsa-{n}'+(f'-{part}' if part else ''),g,350,350,2.5,m)
shamsa(23,9); print({k:v//1024 for k,v in SIZES.items()})
