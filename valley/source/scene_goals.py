"""«الأهداف»: five houses, one below the other on the slope. A house has a window for each part of its goal."""
import numpy as np, sys, math
from mesh import Mesh, place, noise
from cam import Cam
S=24.; D=150.; A=math.radians(12)
CAM=Cam((0,-D*math.cos(A),20+D*math.sin(A)),(0,0,20),390,844,1/(S*D))
def un(px,py,Y):
    """the point of the plane y=Y seen at a screen position"""
    x=(px-195)*CAM.k; y=(422-py)*CAM.k; d=CAM.f+CAM.r*x+CAM.u*y; t=(Y-CAM.e[1])/d[1]; return CAM.e+d*t
TOP=[128,252,376,500,624,748]; PITCH=124
F0=((0,0,0),0.)
def smallwin(M,rng,px,py,Y,w,h,em,panes=(2,3),depth=.20,fr=.05,sill=True,head=True):
    """window centred on a pixel; sizes in screen pixels"""
    c=un(px,py,Y); w/=S; h/=S; cx=c[0]; z0=c[2]-h/2; sp=.035; j=lambda: rng.uniform(-.006,.006); pr=.045
    def slab(x0,x1,a,b,y0,y1,mat): M.boxl(F0,x0+j(),x1+j(),Y+y0,Y+y1,a+j(),b+j(),mat)
    slab(cx-w/2-sp-fr,cx-w/2-sp,z0-sp,z0+h+sp,-pr,.05,5); slab(cx+w/2+sp,cx+w/2+sp+fr,z0-sp,z0+h+sp,-pr,.05,5); slab(cx-w/2-sp-fr,cx+w/2+sp+fr,z0+h+sp,z0+h+sp+fr,-pr,.05,5)
    if head: slab(cx-w*.24,cx+w*.24,z0+h+sp+fr,z0+h+sp+fr*1.9,-pr,.05,5)
    slab(cx-w/2-sp-fr*1.5,cx+w/2+sp+fr*1.5,z0-sp-.06,z0-sp,-.10,.05,9 if sill else 5)
    o=[(cx-w/2-sp,z0-sp),(cx+w/2+sp,z0-sp),(cx+w/2+sp,z0+h+sp),(cx-w/2-sp,z0+h+sp)]; i=[(cx-w/2,z0),(cx+w/2,z0),(cx+w/2,z0+h),(cx-w/2,z0+h)]
    for k in range(4):
        a,b=o[k],o[(k+1)%4]; c_,d=i[(k+1)%4],i[k]; M.quad((a[0],Y,a[1]),(b[0],Y,b[1]),(c_[0],Y+depth,c_[1]),(d[0],Y+depth,d[1]),5)
    M.quad((cx-w/2,Y+depth,z0),(cx+w/2,Y+depth,z0),(cx+w/2,Y+depth,z0+h),(cx-w/2,Y+depth,z0+h),2 if em>0 else 3,int(px),em)
    b=.018; a_,b_=panes
    for k in range(1,a_): x=cx-w/2+w*k/a_; M.boxl(F0,x-b,x+b,Y+depth-.05,Y+depth-.01,z0,z0+h,4)
    for k in range(1,b_): z=z0+h*k/b_; M.boxl(F0,cx-w/2,cx+w/2,Y+depth-.05,Y+depth-.01,z-b,z+b,4)
    return (cx-w/2-sp,cx+w/2+sp,z0-sp,z0+h+sp)
def coping(M,rng,Y,zt,x0=-10,x1=10,seed=0,scale=1.,mat=11):
    xs=np.linspace(x0,x1,int((x1-x0)*18)+1); e=.05*noise(xs*.8+seed*3.1,xs*0+3,5)+.018*noise(xs*4,xs*0+seed,6)
    prof=[(-.01,-.30),(-.07,-.17),(-.10,-.13),(-.115,-.07),(-.09,-.015),(-.03,.015),(.10,.02),(.24,.0),(.26,-.30)]
    for (a,b),(c,d) in zip(prof,prof[1:]):
        def L(y,z): return np.stack([xs,Y+(y+e*.5)*scale+0*xs,zt+z*scale+e*(1 if z>-.15 else 0)],-1)
        p,q=L(a,b),L(c,d); M.tris(np.concatenate([np.stack([p[:-1],p[1:],q[1:]],1),np.stack([p[:-1],q[1:],q[:-1]],1)]).reshape(-1,9),mat)
    x=x0
    while x<x1: r=rng.uniform(.010,.018)*scale; zc=zt-.19*scale; M.boxl(F0,x-r,x+r,Y-rng.uniform(.10,.17)*scale,Y+.05,zc-r,zc+r,4); x+=r*2+rng.uniform(.003,.03)
def goals():
    """(px,py,w,h,brightness) for each house; every group is centred on the same line, 86 px under its roof, and fills from the right"""
    out=[]; X0,X1=24,190
    def grid(k,cols,rows,lit,w,h,dy,frac=0.):
        dx=(X1-X0)/cols; q=[]
        for i in range(cols*rows): r,c=divmod(i,cols); q.append((X1-dx*(c+.5),TOP[k]+86+(r-(rows-1)/2)*dy,w,h,1. if i<lit else (frac if i==lit else 0.)))
        return q
    return [grid(0,10,3,18,7.6,10.5,18.5,.42),grid(1,5,2,4,11,15,28),grid(2,10,2,17,8.5,15,27),grid(3,7,1,6,12,23,0),grid(4,4,1,2,16,28,0),[]]
def build(out,tops,G,palms=(),horns=(),seed=3,end=900):
    rng=np.random.default_rng(seed); M=Mesh(); from wall import wallwith
    from ksar_palm import palm
    dep=2.3; n=len(tops)
    for k in range(n):
        M.cur=1200+k*7; Y=-dep*k; zt=un(195,tops[k]+9,Y)[2]; nx=tops[k+1]+30 if k+1<n else end; zb=un(195,nx,Y)[2]
        holes=[smallwin(M,rng,px,py,Y,w,h,b*float(rng.uniform(.86,1.1)) if b else 0.,panes=(2,3) if w<13 else (2,4),head=w>9) for px,py,w,h,b in (G[k] if k<len(G) else [])]
        M.cur=1200+k*7; wallwith(M,((0,Y,0),0.),-10,10,zb,zt-.28,holes); coping(M,rng,Y,zt,seed=k)
        M.quad((-10,Y+.2,zt-.22),(10,Y+.2,zt-.22),(10,Y+dep*.42,zt-.20),(-10,Y+dep*.42,zt-.20),0)
        if k<len(horns) and horns[k]:
            s_=horns[k]; hx=un(195+s_*195,0,Y)[0]
            for a,z0,z1 in ((1.15,-.02,.27),(.80,.25,.52),(.45,.50,.78)): M.boxl(F0,min(hx-s_*a,hx+s_*2),max(hx-s_*a,hx+s_*2),Y-.02,Y+.36,zt+z0,zt+z1,11,.012,.012,jit=.012,rng=rng)
    M.cur=0 # palms in the lanes: only their crowns stand above the roofs
    for k,px,up,h,sc in palms: Y=-dep*k+dep*.72; p=un(px,tops[k]-up,Y); palm(M,rng,p[0],Y,p[2]-h,h,sc)
    M.save(out)
PALMS=((1,322,15,9,.46),(1,350,5,8,.38),(2,362,17,8,.44),(3,304,16,9,.48),(3,336,7,8,.42),(4,356,13,9,.44),(4,20,8,9,.40))
if __name__=='__main__':
    if sys.argv[3:]==['steps']: build(sys.argv[1],[424,601,724],[],seed=6)
    else: build(sys.argv[1],TOP,goals(),PALMS,(-1,1,-1,1,-1))
    print(CAM.args(float(sys.argv[2])),file=open('/tmp/art/goals.cam','w'))
