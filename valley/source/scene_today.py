"""The near wall for «اليوم». 48 px (at 1x) = 1 m; z=0 is the bottom edge of the screen."""
import numpy as np, sys
from mesh import Mesh, place, noise
from wall import window, wallwith
S=48.; H=844
def X(px): return (px-195)/S
def Z(py): return (H-py)/S
def head(M,rng,F,Y,zt,x0=-6.,x1=6.,k=1.):
    from ksar import noise as n2
    xs=np.linspace(x0,x1,int((x1-x0)*90)); t=np.linspace(0,1,26); ang=np.radians(-62+t*200)
    ry,rz=.17*k,.135*k; w=.030*noise(xs*.7,xs*0+3,4)[None]
    lump=.016*n2(np.repeat(xs[None]*2.1,26,0),np.repeat(t[:,None]*2.2,len(xs),1),5,4)+.004*n2(np.repeat(xs[None]*9,26,0),np.repeat(t[:,None]*7,len(xs),1),8,3)
    yy=Y+.03-(ry+lump)*np.cos(ang)[:,None]; zz=zt-.10*k+(rz+lump)*np.sin(ang)[:,None]+w; X_=np.repeat(xs[None],26,0); M.grid(X_,yy,zz,11)
    M.quad((x0,Y+.15,zt-.02),(x1,Y+.15,zt-.02),(x1,Y+.6,zt-.02),(x0,Y+.6,zt-.02),11)
    x=x0
    while x<x1:
        l=rng.uniform(.22,.62); th=rng.uniform(.028,.042); z=zt-.262*k+rng.uniform(-.006,.006); M.boxl(F,x+.006,x+l-.006,Y-rng.uniform(.115,.165),Y+.06,z-th,z,9,.004,.004,jit=.004,rng=rng); x+=l
    x=x0-.2
    while x<x1:
        l=rng.uniform(.25,.6); z=zt-.226*k+rng.uniform(-.004,.004); M.boxl(F,x+.005,x+l-.005,Y-rng.uniform(.13,.18),Y+.06,z-.032,z,9,.004,.004,jit=.004,rng=rng); x+=l
def build(out, wins, top=497, tower=None, seed=4, horn=False):
    rng=np.random.default_rng(seed); M=Mesh(); F=((0,0,0),0.); holes=[]; sp=.07
    w,h=.44,.76
    for cx,cy,n in wins:
        x,z0=X(cx),Z(cy)-h/2-.04; holes.append((x-w/2-sp,x+w/2+sp,z0-sp,z0+h+sp)); window(M,F,x,z0,w,h,n,rng)
    zt=Z(top); wallwith(M,F,-6,6,-1,zt-.24,holes)
    # the head of the wall: rounded earth, laid by hand, over a course of thin slates
    head(M,rng,F,0.,zt)
    for k in (): # roof beams (off: their shadows fall behind the heading)
        x=k*1.17+.3; r=.075; M.boxl(F,x-r,x+r,-.42+rng.uniform(-.05,.05),.1,zt-.62-r,zt-.62+r,4,jit=.01,rng=rng)
    if tower:
        x0,x1,ty=X(tower[0]),X(tower[1]),Z(tower[2]); cx=(x0+x1)/2; hw=(x1-x0)/2; d=.55; tp=.16; zb=-1
        def half(z): return hw-tp*(z-Z(844))/(ty)
        def yf(z): return -d+.10*(z/ty)
        # front, right side
        n=24; zz=np.linspace(zb,ty,n+1)
        for a,b in zip(zz,zz[1:]):
            M.quad((cx-half(a),yf(a),a),(cx+half(a),yf(a),a),(cx+half(b),yf(b),b),(cx-half(b),yf(b),b),11); M.quad((cx+half(a),yf(a),a),(cx+half(a)-.03,2.2,a),(cx+half(b)-.03,2.2,b),(cx+half(b),yf(b),b),11)
        M.quad((cx-hw,yf(ty),ty-.1),(cx+hw,yf(ty),ty-.1),(cx+hw,2.2,ty-.1),(cx-hw,2.2,ty-.1),11)
        def bar(xa,xb,za,zb_,o=.055,mat=11): M.boxl(F,xa,xb,yf((za+zb_)/2)-o,yf((za+zb_)/2)+.1,za,zb_,mat,jit=.004,rng=rng)
        W=half(ty)
        for za in (ty-.26,ty-1.36,ty-1.98): bar(cx-W-.05,cx+W+.05,za,za+.085,.09)
        # a band of lozenges and one of steps, laid in brick
        def loz(z0,z1,c,st=7,b=.06):
            m=int(round(2*W/c)); c=2*W/m
            for k in range(m):
                xc=cx-W+c*(k+.5)
                for q in range(st):
                    t=(q+.5)/st; dx=(1-abs(2*t-1))*c*.5
                    for s in (-1,1): bar(xc+s*dx-b/2,xc+s*dx+b/2,z0+(z1-z0)*q/st,z0+(z1-z0)*(q+1)/st)
                za=(z0+z1)/2; M.quad((xc-.055,yf(za)-.004,za-.08),(xc+.055,yf(za)-.004,za-.08),(xc+.055,yf(za)-.004,za+.08),(xc-.055,yf(za)-.004,za+.08),3)
        loz(ty-1.275,ty-.26,.62)
        m=int(round(2*W/.31)); c=2*W/m
        for k in range(m):
            xc=cx-W+c*(k+.5)
            for q in range(4): bar(xc-c*.46+q*c*.115,xc+c*.46-q*c*.115,ty-1.88+q*.12,ty-1.88+(q+1)*.12,.05)
        # stepped horns on the corners
        for s in (-1,1):
            for (a,b,z0,z1) in ((0,.52,0,.30),(0,.36,.28,.58),(0,.20,.56,.88)):
                xa,xb=(cx+s*W-s*b,cx+s*W-s*a); M.boxl(F,min(xa,xb),max(xa,xb),yf(ty),yf(ty)+.5-.1*(z0>0),ty-.02+z0,ty+z1,11,.015,.015,jit=.012,rng=rng)
        M.boxl(F,cx-W,cx+W,yf(ty),yf(ty)+.25,ty-.05,ty+.14,11,0,0,jit=.01,rng=rng)
    # the ledge at the foot of the wall, where the way to the other parts stands
    zl=Z(768); M.quad((-6,-.22,-1),(6,-.22,-1),(6,-.22,zl-.2),(-6,-.22,zl-.2),11); head(M,rng,F,-.22,zl,k=.72)
    if horn: # the stepped corner of the roof wall, at the left end
        for a,b,z0,z1 in ((-6,X(74),-.05,.42),(-6,X(50),.38,.80),(-6,X(27),.76,1.18)): M.boxl(F,a,b,-.02,.46,zt+z0,zt+z1,11,.012,.012,jit=.012,rng=rng)
    M.save(out)
if __name__=='__main__': build(sys.argv[1],[(336,591,10),(336,661,4),(336,731,0)])
