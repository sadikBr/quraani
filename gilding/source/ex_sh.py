"""the medallions as the app's pictures: the leather's shade and light, the rim that is always gold, and a sheet of the parts' gold, each part cut along the pattern's own pieces"""
import sys, json, math; ARG=sys.argv[1:]; sys.argv=['x']; from export import *
import export as E
OUTJ='/tmp/craft/out/shamsa.json'; ALL=json.load(open(OUTJ)) if os.path.exists(OUTJ) else {}
REFW=None
def one(kind, n):
    big=kind=='sh'; W0=350 if big else 110; k=3. if big else 4.; sc=2.5 if big else 3.; g=load(f'{kind}{n}_g'); b=load(f'{kind}{n}_b'); H,W=b['L'].shape; yy,xx=(np.mgrid[0:H,0:W].astype(np.float32)+.5)/k-W0/2; rr=np.hypot(xx,yy)
    ref=np.median(load('cover_b')['L'][141:168]); w=rr<(80 if big else 20); b['L']=b['L']*ref/np.median(b['L'][w]); ad,al=split(b['L'],'leather'); name=('shamsa' if big else 'mark')+f'-{n}'
    if big:
        paper=np.clip(b['m2'][...,2],0,1); skin=1-paper; sh=cast(skin,k); lo=lambda a:a
        E.save(f'{name}-shade',None,np.clip(ad*skin+sh*paper,0,1),350,350,2.2,aq=95); E.save(f'{name}-light',None,al*skin,350,350,2.2,aq=72); E.save(f'{name}-skin',None,skin,350,350,1.6)
    else:
        m=np.clip((51.8-rr)/1.2,0,1)*np.clip((rr-22.5)/1.5,0,1); E.save(f'{name}-shade',None,ad*m,110,110,3.,aq=80); E.save(f'{name}-light',None,al*m,110,110,3.,aq=80)
    rim=(96+11.2) if big else 28.35; c,a=gold(g); c=bleed(c,a); inner=rr<rim
    if n in (30,10): E.save(('shamsa' if big else 'mark')+'-rim',c,a*inner,W0,W0,sc)
    mp=np.load(f'/tmp/craft/out/p_{kind}{n}_g.map.npz'); cx=mp['cx'].astype(np.float32)-W0/2; cy=mp['cy'].astype(np.float32)-W0/2
    ang=(np.arctan2(cx,-cy)/(2*math.pi)-.08/n)%1; idx=np.minimum((ang*n).astype(int),n-1); a=np.where(inner,0,a); ga=a>.02; box=[]; cuts=[]
    for i in range(n):
        m=cv2.GaussianBlur((idx==i).astype(np.float32),(0,0),.7); ai=np.where(ga,a*np.clip(m*1.6-.3,0,1),0); ys,xs=np.where(ai>.03); q=int(k*2)
        x0,x1,y0,y1=max(0,xs.min()//q*q),min(W,(xs.max()//q+1)*q),max(0,ys.min()//q*q),min(H,(ys.max()//q+1)*q); box.append((x0/k,y0/k,(x1-x0)/k,(y1-y0)/k)); cuts.append((c[y0:y1,x0:x1],ai[y0:y1,x0:x1]))
    # the sheet: rows of parts, a little apart
    cols=max(1,round(math.sqrt(n))); x=y=rowh=0; SW=0; pos=[]
    for i,(bx,by,bw,bh) in enumerate(box):
        if i%cols==0 and i: y+=rowh+2; x=rowh=0
        pos.append((x,y)); x+=bw+2; SW=max(SW,x); rowh=max(rowh,bh)
    SH=y+rowh; sw,shh=math.ceil(SW/2)*2,math.ceil(SH/2)*2; C=np.zeros((int(shh*k),int(sw*k),3),np.float32)+np.array([.7,.52,.22],np.float32); A=np.zeros(C.shape[:2],np.float32)
    for (px_,py_),(cc,aa) in zip(pos,cuts): Y,X=int(round(py_*k)),int(round(px_*k)); C[Y:Y+aa.shape[0],X:X+aa.shape[1]]=cc; A[Y:Y+aa.shape[0],X:X+aa.shape[1]]=aa
    E.save(f'{name}-gold',C,A,sw,shh,sc); r=lambda v:round(float(v),2); ALL[f'{kind}{n}']=dict(sheet=[sw,shh],parts=[[r(b_[0]),r(b_[1]),r(b_[2]),r(b_[3]),r(p_[0]),r(p_[1])] for b_,p_ in zip(box,pos)]); json.dump(ALL,open(OUTJ,'w'))
def seats():
    """the halaqa's board: like the others, its gold all in one picture"""
    d=load('seats'); k=3.; paper=np.clip(d['m2'][...,2],0,1); skin=1-paper; H,W=skin.shape; yy,xx=(np.mgrid[0:H,0:W].astype(np.float32)+.5)/k-175; w=np.hypot(xx,yy)<80
    c,a=gold(d); c=bleed(c,a); L=d['L']*np.median(load('cover_b')['L'][141:168])/np.median(d['L'][w]); m=cv2.dilate((a>.05).astype(np.uint8),np.ones((5,5))); L=cv2.inpaint((np.clip(L,0,1)*255).astype(np.uint8),m,4,cv2.INPAINT_TELEA).astype(np.float32)/255*m+L*(1-m)
    ad,al=split(L,'leather'); sh=cast(skin,k); E.save('seats-shade',None,np.clip(ad*skin+sh*paper,0,1),350,350,2.2,aq=95); E.save('seats-light',None,al*skin,350,350,2.2,aq=80); E.save('seats-skin',None,skin,350,350,1.6); E.save('seats-gold',c,a,350,350,2.5)
if 'seats' in ARG: seats(); ARG.remove('seats')
for a in ARG: one(a[:2],int(a[2:]))
print({k:v//1024 for k,v in E.SIZES.items()})
