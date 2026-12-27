"""«التلقين»: five towers beside still water. Tower n holds ayahs 1..n, one window each; the water gives them back."""
import numpy as np, sys, math
from mesh import Mesh, place, noise
from cam import Cam
S=11.6; D=190.; A=math.radians(5.2); WL=306
CAM=Cam((0,-D*math.cos(A),(WL-422)/S*-1*-1+D*math.sin(A)+0.),(0,0,0),390,844,1/(S*D))
# aim so that the water line (z=0,y=0) falls on WL
CAM.oy=0.; _p=CAM.px([0,0,0]); CAM.oy=(WL-_p[1])/844
CX=[280,222,162,101,38]; FL=2.95; W0=3.75
def build(out,seed=5,lit=True):
    rng=np.random.default_rng(seed); M=Mesh(); info=[]
    xw=lambda px: (px-195)/S
    # bank
    gx=np.linspace(-60,60,241); gy=np.linspace(-1.6,80,164); X,Y=np.meshgrid(gx,gy); t=np.clip((Y+1.6)/1.3,0,1); Z=-.5+t*(.95+.25*noise(X/3,Y/3,4))+np.clip(Y-8,0,99)*.10+1.2*noise(X/14,Y/14,5)*np.clip((Y-9)/10,0,1); M.grid(X,Y,Z,1)
    M.quad((-400,-400,0),(400,-400,0),(400,1.5,0),(-400,1.5,0),7)
    def bx(F,*a,**k): M.boxl(F,*a,rng=rng,**k)
    for n in range(1,6):
        M.cur=1300+n*11; F=((xw(CX[n-1]),0.,.25),rng.uniform(.24,.32)); w=W0+.06*n-.25; h=2.75+n*FL+1.35; tp=.075*(h+1)/2.2*.55; tw=w-2*tp; lean=tp/(h+1)
        M.boxl(F,-w/2,w/2,0,w,-1,h,0,tp,tp,jit=.03,rng=rng); yf=lambda z: lean*(z+1)
        # head: string courses, lozenges, horns
        for z in (h-.24,h-1.05): bx(F,-tw/2-.09,tw/2+.09,yf(z)-.09,yf(z)+.2,z,z+.10,0)
        m=4; c=tw/m
        for k in range(m):
            for q in range(6):
                u=(q+.5)/6; dx=(1-abs(2*u-1))*c*.5; z=h-.95+q*.118
                for s in (-1,1): bx(F,-tw/2+c*(k+.5)+s*dx-.055,-tw/2+c*(k+.5)+s*dx+.055,yf(z)-.07,yf(z)+.1,z,z+.118,0)
        for a in (-1,1):
            for y0 in (tp,w-tp-.8):
                for r_,z0,z1 in ((.80,0,.40),(.52,.36,.78),(.27,.74,1.2)):
                    xa=a*tw/2; bx(F,min(xa,xa-a*r_),max(xa,xa-a*r_),y0+(.8-r_)*(y0>1),y0+(.8-r_)*(y0>1)+r_,h-.03+z0,h+z1,0,tx=.02,ty=.02,jit=.02)
        bx(F,-.32,.32,tp,tp+.4,h-.03,h+.36,0)
        # low buildings that lean on it, without windows
        if n in (2,3,4,5):
            s=1; ww=(CX[n-2]-CX[n-1])/S-w+.2; M.cur=1300+n*11+3; hh=rng.uniform(1.7,2.5)+.25*n; X0=w/2-.3; M.boxl(F,X0,X0+ww,1.3,5,-1,hh,0,.05,.10,jit=.06,rng=rng); bx(F,X0+.1,X0+ww,1.36,1.7,hh-.03,hh+.30,0,jit=.05)
            for q in range(int(ww/.55)): bx(F,X0+.35+q*.55,X0+.45+q*.55,1.05,1.5,hh-.45,hh-.35,4)
            M.cur=1300+n*11
        # windows: ayah 1 at the bottom, the new one on top
        for k in range(1,n+1):
            z=2.62+(k-1)*FL; ww_,hh_=.92,1.42; y=yf(z+.7); f=.16; em=1.12 if k==n else .60; em*=lit
            for a,b,c_,d in ((-ww_/2-f,-ww_/2,z-f,z+hh_+f),(ww_/2,ww_/2+f,z-f,z+hh_+f),(-ww_/2-f,ww_/2+f,z+hh_,z+hh_+f),(-ww_/2-f*1.5,ww_/2+f*1.5,z-f*1.2,z)): bx(F,a,b,y-.20,y+.2,c_,d,5)
            bx(F,-.22,.22,y-.20,y+.2,z+hh_+f,z+hh_+f*1.8,5)
            M.quad(*place(F,[[-ww_/2,y-.075,z],[ww_/2,y-.075,z],[ww_/2,y-.075,z+hh_],[-ww_/2,y-.075,z+hh_]]),2 if em else 3,n*10+k,em)
            for q in (-1,1): bx(F,q*ww_/6-.028,q*ww_/6+.028,y-.135,y-.095,z,z+hh_,4)
            for q in (1,2,3): bx(F,-ww_/2,ww_/2,y-.135,y-.095,z+hh_*q/4-.028,z+hh_*q/4+.028,4)
        info.append(dict(base=place(F,[0,0,1.1]).tolist(),top=place(F,[0,0,h]).tolist()))
    M.cur=0
    from ksar_palm import palm
    for x,y,h in ((xw(352),13,8.8),(xw(384),9,10.2),(xw(402),16,8),(xw(306),17,8.5),(xw(250),16,9),(xw(192),17,10),(xw(130),18,10.5),(xw(330),22,9)): palm(M,rng,x,y,.6+max(0,(y-8)*.1),h,.95)
    M.save(out); return info
if __name__=='__main__':
    import json; i=build(sys.argv[1]); print(CAM.args(float(sys.argv[2])),file=open('/tmp/art/talqin.cam','w'))
    for q in i: print(CAM.px(q['base']).round(1),CAM.px(q['top']).round(1))
