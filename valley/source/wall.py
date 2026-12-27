"""The wall of one's own house, close by. A window has 2 x 5 panes: each pane is a tenth of the work done."""
import numpy as np, sys
from mesh import Mesh, place
def window(M,F,cx,z0,w,h,lit,rng,depth=.34):
    """opening w x h (m) at height z0, wall face at y=0; lit = panes alight, from the lowest pair up"""
    sp=.07 # splay
    fr=.105; pr=.055
    # lime-washed surround, hand-made: slightly uneven
    j=lambda: rng.uniform(-.008,.008)
    def slab(x0,x1,z0_,z1,y0,y1,mat): M.boxl(F,x0+j(),x1+j(),y0,y1,z0_+j(),z1+j(),mat)
    slab(cx-w/2-sp-fr,cx-w/2-sp,z0-sp,z0+h+sp,-pr,.05,5); slab(cx+w/2+sp,cx+w/2+sp+fr,z0-sp,z0+h+sp,-pr,.05,5)
    slab(cx-w/2-sp-fr,cx+w/2+sp+fr,z0+h+sp,z0+h+sp+fr,-pr,.05,5)
    slab(cx-w/2-sp-fr*.55,cx+w/2+sp+fr*.55,z0+h+sp+fr,z0+h+sp+fr*1.75,-pr,.05,5); slab(cx-w*.22,cx+w*.22,z0+h+sp+fr*1.75,z0+h+sp+fr*2.5,-pr,.05,5) # stepped head
    slab(cx-w/2-sp-fr*1.5,cx+w/2+sp+fr*1.5,z0-sp-.10,z0-sp,-.15,.05,9) # sill
    # splayed reveals
    o=[(cx-w/2-sp,z0-sp),(cx+w/2+sp,z0-sp),(cx+w/2+sp,z0+h+sp),(cx-w/2-sp,z0+h+sp)]; i=[(cx-w/2,z0),(cx+w/2,z0),(cx+w/2,z0+h),(cx-w/2,z0+h)]
    for k in range(4):
        a,b=o[k],o[(k+1)%4]; c,d=i[(k+1)%4],i[k]; M.quad(*place(F,[[a[0],0,a[1]],[b[0],0,b[1]],[c[0],depth,c[1]],[d[0],depth,d[1]]]),5)
    # panes 2 x 5, wooden bars
    pw,ph=w/2,h/5
    for r in range(5):
        for c in range(2):
            n=r*2+(1-c); on=n<lit; x0=cx-w/2+c*pw; zz=z0+r*ph
            M.quad(*place(F,[[x0,depth,zz],[x0+pw,depth,zz],[x0+pw,depth,zz+ph],[x0,depth,zz+ph]]),2 if on else 3,n,float(rng.uniform(.88,1.1)) if on else 0.)
    b=.022
    for k in range(3): x=cx-w/2+k*pw; M.boxl(F,x-b,x+b,depth-.07,depth-.01,z0,z0+h,4)
    for k in range(6): z=z0+k*ph; M.boxl(F,cx-w/2,cx+w/2,depth-.065,depth-.015,z-b,z+b,4)
def wallwith(M,F,x0,x1,z0,z1,holes,th=.6,mat=11):
    """a wall face with rectangular openings, cut as a grid"""
    xs=sorted({x0,x1,*[v for a in holes for v in a[:2]]}); zs=sorted({z0,z1,*[v for a in holes for v in a[2:]]})
    for a,b in zip(xs,xs[1:]):
        for c,d in zip(zs,zs[1:]):
            mx,mz=(a+b)/2,(c+d)/2
            if any(h[0]<mx<h[1] and h[2]<mz<h[3] for h in holes): continue
            M.quad(*place(F,[[a,0,c],[b,0,c],[b,0,d],[a,0,d]]),mat)
