"""The village: thirty houses on a hill, one for each juz'; every house has a window for each of its pages."""
import numpy as np, json, sys
from mesh import Mesh, place, noise
ROWS=[(-1,[30,29,28,27],20.6,0.),(0,[26,25,24,23,22],17.6,-2.),(1,[21,20,19,18,17],17.2,2.5),(2,[16,15,14,13,12,11],14.6,-1.),(3,[10,9,8,7,6,5],13.2,1.),(4,[4,3,2,1],13.4,-1.5)]
PAGES={j:20 for j in range(1,31)}; PAGES[1]=21; PAGES[30]=23
STEP_Y,STEP_Z=15.5,13.4
def ground(x,y):
    t=np.clip((np.asarray(y,float)+24)/ (STEP_Y*5.6),0,1.15); z=t*STEP_Z*5.35
    x=np.asarray(x,float); w=70-26*t; f=np.exp(-np.maximum(0,np.abs(x+3*t)-w*.62)**2/(2*(19-4*t)**2))
    return z*f+ (1-f)*(-2) + 1.6*noise(x/16,y/16,4)+.5*noise(x/4,y/4,9)
def lit_state(state):
    """which windows are lit: {juz: [brightness per page]}"""
    r=np.random.default_rng(5); s={j:np.zeros(n) for j,n in PAGES.items()}
    if state=='full': return {j:r.uniform(.72,1.12,n) for j,n in PAGES.items()}
    if state=='none': return s
    s[30][:]=r.uniform(.8,1.12,23); s[30][1]=.34; s[29][:10]=r.uniform(.75,1.05,10); s[28][:3]=[.95,.8,.9]
    return s
def build(state='now',seed=8,far=False):
    rng=np.random.default_rng(seed); M=Mesh(); lit=lit_state(state); info={}
    # ground
    gx=np.linspace(-190,190,381); gy=np.linspace(-300,170,471); X,Y=np.meshgrid(gx,gy); M.grid(X,Y,ground(X,Y),1)
    def horns(F,cx,cy,w,z,s=1.):
        for a in (-1,1):
            for b in (-1,1):
                x,y=cx+a*(w/2-.42*s),cy+b*(w/2-.42*s); M.boxl(F,x-.42*s,x+.42*s,y-.42*s,y+.42*s,z,z+.62*s,0,.05,.05,jit=.04,rng=rng); M.boxl(F,x-.24*s+a*.12*s,x+.24*s+a*.12*s,y-.24*s+b*.12*s,y+.24*s+b*.12*s,z+.55*s,z+1.15*s,0,.06,.06,jit=.05,rng=rng)
        for a in (-1,1): # the step between two horns
            M.boxl(F,cx-.3*s,cx+.3*s,cy+a*(w/2-.3)-.2,cy+a*(w/2-.3)+.2,z,z+.42*s,0,.04,.04,jit=.03,rng=rng); M.boxl(F,cx+a*(w/2-.3)-.2,cx+a*(w/2-.3)+.2,cy-.3*s,cy+.3*s,z,z+.42*s,0,.04,.04,jit=.03,rng=rng)
    def roof(F,cx,cy,w,d,h):
        """what stands on a flat roof: a stair room, an open gallery on posts, a low wall"""
        q=rng.random()
        if q<.42: a,b,c=rng.uniform(1.8,2.8),rng.uniform(1.8,2.6),rng.uniform(1.6,2.4); X_=cx+rng.uniform(-.3,.3)*(w-a); block(F,X_,cy+d*.45,a,b,h+c,.10,False); q_=place(F,[[X_-.38,cy+d*.45+.02,h],[X_+.38,cy+d*.45+.02,h],[X_+.38,cy+d*.45+.02,h+1.35],[X_-.38,cy+d*.45+.02,h+1.35]]); M.quad(*q_,3)
        elif q<.74:
            a=w*rng.uniform(.4,.62); X_=cx+rng.choice([-1,1])*(w-a)*.4; n_=int(a/1.1)+1
            for i_ in range(n_): x_=X_-a/2+a*i_/(n_-1); M.boxl(F,x_-.13,x_+.13,cy+d*.34,cy+d*.34+.26,h-.1,h+1.75,0,.02,.02)
            M.boxl(F,X_-a/2-.3,X_+a/2+.3,cy+d*.34-.3,cy+d*.8,h+1.7,h+2.0,0,jit=.05,rng=rng); M.boxl(F,X_-a/2,X_+a/2,cy+d*.72,cy+d*.8,h-.1,h+1.8,0)
    def window(F,cx,z,ww,hh,yf,em,wid,trim):
        if em<=0: cx+=rng.normal(0,.05); z+=rng.normal(0,.07); ww*=rng.uniform(.82,1.12); hh*=rng.uniform(.85,1.1)

        # frame of lime wash, a recess, the pane, and a small lattice in front
        t=.13; d=.17
        for x0,x1,z0,z1 in ((cx-ww/2-t,cx-ww/2,z-t,z+hh+t),(cx+ww/2,cx+ww/2+t,z-t,z+hh+t),(cx-ww/2,cx+ww/2,z+hh,z+hh+t),(cx-ww/2-t,cx+ww/2+t,z-t,z)):
            M.boxl(F,x0,x1,yf-d,yf+.1,z0,z1,trim,id=wid)
        q=place(F,[[cx-ww/2,yf-.075,z],[cx+ww/2,yf-.075,z],[cx+ww/2,yf-.075,z+hh],[cx-ww/2,yf-.075,z+hh]]); M.quad(*q,2 if em>0 else 3,wid,em)
        M.boxl(F,cx-.028,cx+.028,yf-.13,yf-.09,z,z+hh,4); M.boxl(F,cx-ww/2,cx+ww/2,yf-.13,yf-.09,z+hh*.52,z+hh*.52+.055,4)
        return place(F,[cx,yf-.13,z+hh/2])
    def lattice(F,x0,x1,yf,z0,z1,lean):
        # raised brick courses: a band of lozenges between two strings, as on the towers of the Dades
        w=x1-x0; n=max(2,int(round(w/.95))); c=w/n; b=.13; o=.10
        yy=lambda z: yf+lean*z
        for z in (z0,z1-.12): M.boxl(F,x0,x1,yy(z)-o,yy(z)+.1,z,z+.12,0)
        hh=(z1-z0-.12); st=6
        for k in range(n):
            for a in range(st):
                t=(a+.5)/st; dx=abs(t*2-1)*c/2
                for sg in (-1,1):
                    X_=x0+c*(k+.5)+sg*(c/2-dx)*.86; Z=z0+.12+hh*a/st; M.boxl(F,X_-b/2,X_+b/2,yy(Z)-o,yy(Z)+.1,Z,Z+hh/st*.98,0)
            Z=z0+.12+hh*.42; q=place(F,[[x0+c*(k+.5)-.09,yy(Z)-.015,Z],[x0+c*(k+.5)+.09,yy(Z)-.015,Z],[x0+c*(k+.5)+.09,yy(Z)-.015,Z+.3],[x0+c*(k+.5)-.09,yy(Z)-.015,Z+.3]]); M.quad(*q,3)
    def block(F,cx,cy,w,d,h,tp,rim=True):
        """a tapered earth volume; returns the y of its front face as a function of height, and its width at a height"""
        k=(h+9)/h; M.boxl(F,cx-w/2,cx+w/2,cy,cy+d,-9,h,0,tp*k,tp*k,jit=.05,rng=rng); t=tp*k
        if rim:
            for a,b,c,e in ((cx-w/2+t,cx+w/2-t,cy+t,cy+t+.38),(cx-w/2+t,cx+w/2-t,cy+d-t-.38,cy+d-t),(cx-w/2+t,cx-w/2+t+.38,cy+t,cy+d-t),(cx+w/2-t-.38,cx+w/2-t,cy+t,cy+d-t)): M.boxl(F,a,b,c,e,h-.05,h+rng.uniform(.38,.6),0,.05,.05,jit=.07,rng=rng)
            for q in range(int(w/1.05)-1): bx=cx-w/2+1.1+q*1.05; M.boxl(F,bx-.075,bx+.075,cy+t-.36,cy+t+.1,h-.62,h-.47,4)
        return lambda z: cy+t*(z+9)/(h+9)
    def tower(F,yaw,cx,cy,w,h,deco=True):
        tp=.52; k=(h+9)/h; Ft=(tuple(place(F,[cx,cy+w/2,0])),yaw); M.boxl(Ft,-w/2,w/2,-w/2,w/2,-9,h,0,tp*k,tp*k,jit=.04,rng=rng); lean=tp*k/(h+9); yf=-w/2+lean*9; tw=w-2*tp*k
        horns(Ft,0,0,tw+.14,h-.05,.84); M.boxl(Ft,-tw/2-.11,tw/2+.11,-tw/2-.11,tw/2+.11,h-.3,h-.06,0)
        if deco: lattice(Ft,-tw/2+.02,tw/2-.02,yf,h-1.95,h-.5,lean); M.boxl(Ft,-tw/2-.16,tw/2+.16,-tw/2-.16-0*lean,tw/2+.16,h-2.25,h-2.08,0)
        return Ft,(lambda z: yf+lean*z)
    def house(j,x,y,wide,kind):
        n=PAGES[j]; M.cur=1000+j; hs=0. if j>=28 else rng.uniform(-.7,1.5); yaw=rng.uniform(-.17,.17)+(-x/60)*.14 if j<28 else rng.uniform(-.06,.06); z=float(ground(x,y))-.5; F=((x,y,z),yaw); G=3.3+hs; W=[]
        wd=lambda top: (rng.uniform(.66,.74),1.22) if top else (rng.uniform(.50,.58),.98)
        if kind==0: # tighremt: a low body held by four towers
            c=n-8; cols=c//3; w=wide*.88; tw=3.55; h=G+7.6+rng.uniform(-.2,.3); th=h+rng.uniform(1.6,3.6)
            yf=block(F,0,.9,w-1.6,8.2,h,.22); roof(F,0,1.4,w-2*tw-.4,7.,h); T=[tower(F,yaw,s*(w/2-tw/2+.1),0.,tw,th+rng.uniform(-.7,.7)) for s in (1,-1)]
            for s in (1,-1): tower(F,yaw,s*(w/2-tw/2-.1),7.6,tw,th+rng.uniform(-.1,.7),False)
            inner=w-2*tw-.15; cw=inner/cols
            for r in range(3):
                for q in range(cols): a,b=wd(r==0); W.append((F,inner/2-cw*(q+.5),h-1.95-r*2.35-.25,a if cols<5 else a*.9,b,yf))
            for e in range(c-3*cols): W.append((F,0,h-1.95-3*2.35-.1,.5,.8,yf))
            for Ft,yt in T:
                for r in range(4): W.append((Ft,0,th-3.75-r*2.35,.5,.95,yt))
            top=th; DX=0.
        elif kind==1: # a tall tower house with a long lower wing
            s=rng.choice([-1,1]); w=wide*.88; tw=w*.44; h=G+5.1+rng.uniform(-.2,.4); th=h+rng.uniform(3.6,4.6)
            yf=block(F,-s*(w-w*.60)/2,.7,w*.62,7.8,h,.20); roof(F,-s*(w-w*.60)/2,1.,w*.5,7.,h); Ft,yt=tower(F,yaw,s*(w/2-tw/2),0.,tw,th); tower(F,yaw,-s*(w/2-1.7),6.4,3.2,h+2.4,False)
            c=n-8; cols=c//2 if c//2<=5 else 4; inner=w-tw-.5; cx=-s*(w-inner)/2+s*.1
            a4=[]; 
            for r in range(4):
                for q in (1,-1): a4.append((Ft,q*tw*.17,th-3.75-r*2.3,.5,1.0,yt))
            rows=3; cols=int(np.ceil(c/rows)); cw=inner/cols; k=0; b3=[]
            for r in range(rows):
                for q in range(cols):
                    if k<c: a,b=wd(r==0); b3.append((F,cx+inner/2-cw*(q+.5),h-1.8-r*2.2-.2,min(a,cw*.42),b*.92,yf)); k+=1
            W=(a4+b3) if s>0 else (b3+a4); top=th; DX=cx
        else: # stepped: three volumes, each higher than the one before it
            s=rng.choice([-1,1]); w=wide*.88; h1=G+3.0; h2=G+5.4+rng.uniform(-.2,.3); h3=h2+rng.uniform(2.6,3.2); tw=3.7
            Y2=block(F,-s*w*.04,1.5,w*.60,8,h2+1.2,.22); roof(F,-s*w*.04,2.,w*.5,7.,h2+1.2); Y1=block(F,-s*(w/2-w*.17),.2,w*.36,6,h1+1.1,.16); Ft,yt=tower(F,yaw,s*(w/2-tw/2),0.,tw,h3+1.2)
            t=[(Ft,0,h3+1.2-3.7-r*2.3,.5,.95,yt) for r in range(4)]; x1=-s*(w/2-w*.17); lo=[(F,x1+q*w*.095,h1+1.1-1.75-r*2.1,.5,.9,Y1) for r in range(2) for q in (1,-1)]
            c=n-8; cols=4; inner=w*.50; x2=s*(w*.5-tw-inner/2-.15) ; mid=[]
            for r in range(3):
                for q in range(cols): a,b=wd(r==0); mid.append((F,x2+inner/2-inner/cols*(q+.5),h2+1.2-1.85-r*2.15-.15,min(a,.56),b*.9,Y2))
            W=(t+mid+lo) if s>0 else (lo+mid+t)
            if n>20: W=W+[(F,x2,h2+1.2+.0-1.85-3*2.15,.5,.8,Y2)]
            W=W[:n]; top=h3+1.2; DX=x2
        trim=5 if rng.random()<.72 else 10; pts=[]
        for p,(FF,cx,zz,a,b,yy) in enumerate(W): pts.append(window(FF,cx,zz,a,b,yy(zz+.5),float(lit[j][p]),j*100+p,trim).tolist())
        assert len(W)==n,(j,kind,len(W),n)
        info[j]=dict(door=place(F,[DX,-.3,1.75]).tolist(),base=place(F,[0,-1.2,1.5]).tolist(),top=place(F,[0,0,top]).tolist(),win=pts,w=wide)
    def shed(x,y,w,d,h,yaw,door=True):
        M.cur=2000+int(rng.integers(900)); F=((x,y,float(ground(x,y))-.3),yaw); M.boxl(F,-w/2,w/2,0,d,-7,h,0,.22,.22,jit=.12,rng=rng)
        for a,b,c,e in ((-w/2+.15,w/2-.15,.15,.5),(-w/2+.15,w/2-.15,d-.5,d-.15),(-w/2+.15,-w/2+.5,.15,d-.15),(w/2-.5,w/2-.15,.15,d-.15)): M.boxl(F,a,b,c,e,h-.05,h+rng.uniform(.3,.5),0,.04,.04,jit=.06,rng=rng)
        if door and w>3.4: q=place(F,[[-.5,.02,-.2],[.5,.02,-.2],[.5,.08,1.75],[-.5,.08,1.75]]); M.quad(*(q-np.array([0,.05,0])),3); M.boxl(F,-.75,.75,-.15,.2,1.72,1.92,4)
        for k in range(int(w/.9)): bx=-w/2+.6+k*.9; M.boxl(F,bx-.06,bx+.06,-.25,.2,h-.5,h-.38,4)
    kinds=[0,1,2,0,2,1,0]
    for ri,(r,js,sp,sh) in enumerate(ROWS):
        n=len(js); y=r*STEP_Y+STEP_Y*.6
        for k,j in enumerate(js):
            x=((n-1)/2-k)*sp+sh+rng.uniform(-.06,.06)*sp; kind=0 if PAGES[j]>20 or j==29 else kinds[(j*5+ri)%7]
            house(j,x,y+(rng.uniform(-3.2,3.2) if j<28 else 0),sp,kind); M.cur=0
            if rng.random()<.85: shed(x+sp*.5+rng.uniform(-1.,1.),y-rng.uniform(3.,5.),rng.uniform(3.4,5.6),rng.uniform(3.5,5),rng.uniform(2.3,3.6),rng.uniform(-.25,.25))
            if rng.random()<.6: shed(x+sp*.5+rng.uniform(-1.4,1.4),y+rng.uniform(3,6),rng.uniform(4,6),rng.uniform(4,6),rng.uniform(4.5,8.5),rng.uniform(-.2,.2),False)
        # terrace wall in front of the row
        x0,x1=-(n/2+.35)*sp+sh,(n/2+.35)*sp+sh; xs=np.arange(x0,x1,3.1)
        for x in xs:
            yy=y-6.3+rng.uniform(-.25,.25); g=float(ground(x,yy)); 
            if rng.random()<.13: continue
            M.boxl(((x,yy,g),rng.uniform(-.05,.05)),-1.62,1.62,-.35,.35,-3,rng.uniform(.7,1.25),0,.08,.08,jit=.07,rng=rng)
    # houses that lead the eye out at the foot and on the flanks
    for k in range(26):
        s=rng.choice([-1,1]); x=s*rng.uniform(40,60); y=rng.uniform(-22,8 if s<0 else 40); shed(x,y,rng.uniform(4,8),rng.uniform(4,7),rng.uniform(2.6,6.5),rng.uniform(-.3,.3))
    def palm(x,y,h,s=1.):
        z=float(ground(x,y))-.2; lean=rng.normal(0,.05,2); segs=9; pr=None
        for k in range(segs+1):
            t=k/segs; c=np.array([x+lean[0]*h*t*t,y+lean[1]*h*t*t,z+h*t]); r=(.24-.07*t)*s*(1+.12*(k%2)); a=np.linspace(0,2*np.pi,8)[:-1]; ring=np.stack([c[0]+r*np.cos(a),c[1]+r*np.sin(a),np.full(7,c[2])],-1)
            if pr is not None:
                n_=np.roll(np.arange(7),-1); M.tris(np.concatenate([np.stack([pr,pr[n_],ring[n_]],1),np.stack([pr,ring[n_],ring],1)]).reshape(-1,9),4)
            pr=ring
        top=c; nf=34
        for f in range(nf):
            az=f*2.399+rng.uniform(-.2,.2); up=rng.uniform(-.55,1.25); L=rng.uniform(3.0,4.1)*s; dirh=np.array([np.cos(az),np.sin(az),0]); side=np.array([-np.sin(az),np.cos(az),0]); ns=15; pts=[]
            p=top.copy(); an=up
            for q in range(ns+1): pts.append(p.copy()); p=p+(dirh*np.cos(an)+np.array([0,0,1])*np.sin(an))*L/ns; an-=(.085+.045*(up>.5))*1.35
            pts=np.array(pts); tr=[]
            for q in range(1,ns):
                d_=pts[q+1]-pts[q]; d_/=np.linalg.norm(d_); ll=.62*s*np.sin(np.pi*(q/ns)**.62)**.8+.05
                for sg in (-1,1):
                    for o in (0,.5):
                        b=pts[q]+(pts[q+1]-pts[q])*o; tip=b+side*sg*ll*.86+d_*ll*.62-np.array([0,0,.20*ll]); wd=d_*.045*s; tr.append([b-wd,b+wd,tip])
            M.tris(np.array(tr).reshape(-1,9),6)
    pl=[(-45,-22,11),(-41,-27,9),(-49,-14,12),(44,-24,10),(49,-18,12.5),(39,-30,8.5),(53,-8,10.5),(-55,-3,11),(-37,-32,8),(33,-33,9.5),(-51,-30,10),(56,-28,11.5),(-30,-34,7.5),(27,-36,7),(-60,-20,12),(61,-14,12)]
    r2=np.random.default_rng(77)
    pl+=[(r2.uniform(-85,85),r2.uniform(-70,-34),r2.uniform(6.5,11.5)) for _ in range(64)]
    for x,y,h in pl: palm(x,y,h,rng.uniform(.9,1.2))
    return M,info
if __name__=='__main__':
    st=sys.argv[1]; M,info=build(st); print(M.save(sys.argv[2])); json.dump(info,open(sys.argv[2]+'.json','w'))
