"""Light layers + a colour theme -> picture. Everything theme-dependent is in palette(); a scene only says where its light is."""
import numpy as np, cv2
def lin(c):
    c=np.array([int(c[i:i+2],16) for i in (1,3,5)])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype(np.float32)
def srgb(x):
    x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def mix(a,b,t): return a+(b-a)*t
T=dict(NIGHT=dict(bg='#061526',card='#0C2843',soft='#17395C',text='#ECF8FF',muted='#A5CFEA',main='#5BC4FF',on='#061526',gold='#F2CD70',dark=True),
 SEA=dict(bg='#E8F8F6',card='#FCFFFE',soft='#CFEBE7',text='#123F3A',muted='#43685F',main='#08766D',on='#FFFFFF',gold='#B4762A',dark=False),
 SAND=dict(bg='#F8F0E4',card='#FFFDF8',soft='#EEDFCB',text='#4A382A',muted='#6F5B49',main='#8A4F25',on='#FFF7E8',gold='#A8691F',dark=False),
 EMERALD=dict(bg='#062E25',card='#0D4937',soft='#1B6046',text='#F4F0D6',muted='#B4D1B9',main='#F0C85A',on='#062E25',gold='#F0C85A',dark=True))
def _load(p,w,h,n):
    """float layers at the size asked for, whatever size they were rendered at"""
    v=np.fromfile(p,np.float32)
    if v.size!=w*h*n:
        W=int(round((v.size/n*w/h)**.5)); W=min((q for q in (W-1,W,W+1,546,780,1170) if v.size%(q*n)==0),key=lambda q:abs(v.size/n/q/q-h/w)); v=v.reshape(-1,W,n)
        v=np.concatenate([cv2.resize(v[...,i:i+4],(w,h),interpolation=cv2.INTER_AREA).reshape(h,w,-1) for i in range(0,n,4)],-1)
    v=np.nan_to_num(v.reshape(h,w,n),copy=False,nan=0,posinf=0,neginf=0); return v
def march(p,w,h): return _load(p,w,h,8)
def pt(p,w,h): v=_load(p,w,h,12); v[...,:5]=np.clip(v[...,:5],0,8); a=v[...,3].copy(); dry=v[...,8]>.03; v[...,3]=np.where(dry,np.minimum(a,2.2*cv2.medianBlur(a,5)+.0015),a); return v # stray samples out
def sm(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def blur(x,s):
    """wide blurs at quarter size"""
    if s<6: return cv2.GaussianBlur(x,(0,0),s)
    f=4 if s<60 else 8; h,w=x.shape[:2]; y=cv2.resize(x,(w//f,h//f),interpolation=cv2.INTER_AREA); y=cv2.GaussianBlur(y,(0,0),s/f,borderType=cv2.BORDER_REPLICATE); return cv2.resize(y,(w,h),interpolation=cv2.INTER_CUBIC)
def vnoise(h,w,s,seed,o=5,ax=1.,ay=1.):
    """smooth fractal noise for clouds and mist, s = size of the largest shape in pixels"""
    r=np.random.default_rng(seed); out=np.zeros((h,w),np.float32); a=1.;t=0
    for k in range(o):
        gh,gw=int(h/(s*ay))+4,int(w/(s*ax))+4; g=r.normal(0,1,(gh,gw)).astype(np.float32); M=np.float32([[s*ax,0,-s*ax*r.uniform(1,2)],[0,s*ay,-s*ay*r.uniform(1,2)]])
        out+=a*cv2.warpAffine(g,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); t+=a*a; a*=.55; s=max(1.5,s/2.1)
    return out/np.sqrt(t)
def stars(h,w,px,n,seed,top=1.,milky=0.):
    """real magnitude distribution: many faint, few bright; drawn as tiny soft points"""
    r=np.random.default_rng(seed); im=np.zeros((h,w),np.float32); m=vnoise(h,w,220*px,seed+1,4)
    for _ in range(n):
        x,y=r.uniform(3,w-4),r.uniform(3,h*top); b=.055*r.pareto(1.25)+.04; b=min(b,1.5)
        if milky and r.random()>.45+.5*np.clip(m[int(y),int(x)],-1,1): continue
        s=.34*px*(1+.22*min(b,1.6)); R=int(3*s)+1; X,Y=int(x),int(y); yy,xx=np.mgrid[-R:R+1,-R:R+1]; g=np.exp(-((xx-(x-X))**2+(yy-(y-Y))**2)/(2*s*s))*b
        y0,y1,x0,x1=Y-R,Y+R+1,X-R,X+R+1
        if y0<0 or x0<0 or y1>h or x1>w: continue
        im[y0:y1,x0:x1]+=g
    return im
def grain(h,w,px,seed=1,amt=.010):
    r=np.random.default_rng(seed); g=r.normal(0,1,(h,w)).astype(np.float32); g=.72*g+.9*cv2.GaussianBlur(g,(0,0),.55*px)*1.6; return g*amt
def finish(c,px,amt=.0085,seed=1,tone=.62):
    """to sRGB, with grain laid in display space (keeps dark gradients from banding in 8 bits)"""
    m=np.maximum(c.max(-1,keepdims=True),1e-6); k=tone; m2=np.where(m>k,k+(1-k)*(1-np.exp(-(m-k)/(1-k))),m); c=c*(m2/m); o=np.clip((m-1.0)/3.5,0,.45); c=c*(1-o)+o*m2 # bright light keeps its colour, then pales
    h,w=c.shape[:2]; y=srgb(c).astype(np.float32); L=y.mean(-1,keepdims=True); y=y+grain(h,w,px,seed,amt)[...,None]*(.55+.9*np.sqrt(np.clip(L,0,1))*(1-L*.6)); return (np.clip(y,0,1)*255+np.random.default_rng(seed+9).random((h,w,1))).clip(0,255).astype(np.uint8)
def save(im,p,q=88):
    b=im[...,::-1]; cv2.imwrite(p,b,[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_OPTIMIZE,1,cv2.IMWRITE_JPEG_PROGRESSIVE,1] if p.endswith('.jpg') else [cv2.IMWRITE_WEBP_QUALITY,q] if p.endswith('.webp') else [])
    import os; return os.path.getsize(p)//1024
def denoise(V,ch,sig=1.0,sn=.25,sd=.02,it=2):
    """edge-stopping a-trous filter guided by normal, depth and albedo; runs on light divided by albedo"""
    al=np.maximum(V[...,8],.02); N=V[...,9:12]; D=np.log(np.maximum(V[...,6],1e-3)+1); out=V.copy(); al=np.where(V[...,5]>.5,al,1)
    x=V[...,ch]/al[...,None]
    for k in range(it):
        st=1<<k; num=x.copy()*1.0; den=np.ones(al.shape,np.float32)
        for dy,dx in ((0,st),(st,0),(0,-st),(-st,0),(st,st),(-st,st),(st,-st),(-st,-st)):
            sh=lambda a: np.roll(a,(dy,dx),(0,1)); w=np.exp(-((N-sh(N))**2).sum(-1)/(sn**2)-np.abs(D-sh(D))/sd-((al-sh(al))**2)/.05)*(.6 if dx*dy==0 else .4)
            w=w*np.exp(-((np.log(x.mean(-1)+.02)-np.log(sh(x).mean(-1)+.02))**2)/(2*sig**2)); num+=sh(x)*w[...,None]; den+=w
        x=num/den[...,None]
    out[...,ch]=x*al[...,None]; return out

def ramp(q,stops):
    """colour along a list of (position, colour) with smooth joints; colours may be pictures"""
    c=stops[0][1]
    for (a,_),(b,cb) in zip(stops,stops[1:]): c=mix(c,cb,sm(a,b,q)[...,None])
    return c

def punch(c,sat=1.14,con=1.10,piv=.085):
    """a little more colour and contrast, the last touch"""
    L=(c@np.float32([.2126,.7152,.0722]))[...,None]; c=np.maximum(L+(c-L)*sat,0); L2=np.where(L>1e-6,piv*(np.maximum(L,1e-6)/piv)**con,0); return c*(L2/np.maximum(L,1e-6))
