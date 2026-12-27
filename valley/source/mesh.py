"""Triangle collector for pt.c. Materials: 0 earth wall 1 soil 2 lit window 3 dark opening 4 wood 5 lime-washed trim 6 leaves 7 water 8 clay 9 stone 10 pale earth 11 close wall"""
import numpy as np
QUADS=np.array([[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
TRI=np.array([[0,1,2],[0,2,3]])
class Mesh:
    cur=0 # default id: the house being built, so that each has its own earth
    def __init__(s): s.v=[];s.m=[];s.i=[];s.e=[]
    def tris(s,t,mat,id=0,em=0.):
        t=np.asarray(t,np.float32).reshape(-1,9); n=len(t); s.v.append(t); s.m.append(np.full(n,mat,np.int32)); s.i.append(np.full(n,id or s.cur,np.int32)); s.e.append(np.broadcast_to(np.float32(em),n).copy())
    def quad(s,a,b,c,d,mat,id=0,em=0.): s.tris([[a,b,c],[a,c,d]],mat,id,em)
    def boxl(s,F,x0,x1,y0,y1,z0,z1,mat,tx=0.,ty=0.,id=0,jit=0.,rng=None):
        """box in a local frame F=(origin,yaw), narrowing by tx, ty (metres on each side) towards the top"""
        p=np.array([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0+tx,y0+ty,z1],[x1-tx,y0+ty,z1],[x1-tx,y1-ty,z1],[x0+tx,y1-ty,z1]],float)
        if jit: p[4:]+=rng.normal(0,jit,(4,3))
        p=place(F,p); q=p[QUADS]; s.tris(q[:,TRI].reshape(-1,9),mat,id)
    def grid(s,X,Y,Z,mat):
        p=np.stack([X,Y,Z],-1); a,b,c,d=p[:-1,:-1],p[:-1,1:],p[1:,1:],p[1:,:-1]
        s.tris(np.concatenate([np.stack([a,b,c],-2),np.stack([a,c,d],-2)]).reshape(-1,9),mat)
    def lathe(s,c,prof,mat,n=40,em=0.,id=0):
        prof=np.array(prof,float); a=np.linspace(0,2*np.pi,n+1); X=c[0]+prof[:,0:1]*np.cos(a); Y=c[1]+prof[:,0:1]*np.sin(a); Z=c[2]+np.repeat(prof[:,1:2],n+1,1)
        p=np.stack([X,Y,Z],-1); q,b,cc,d=p[:-1,:-1],p[:-1,1:],p[1:,1:],p[1:,:-1]
        s.tris(np.concatenate([np.stack([q,b,cc],-2),np.stack([q,cc,d],-2)]).reshape(-1,9),mat,id,em)
    def save(s,p):
        v=np.concatenate(s.v);n=len(v); d=np.zeros(n,np.dtype([('v','<f4',9),('m','<i4'),('i','<i4'),('e','<f4')])); d['v']=v; d['m']=np.concatenate(s.m); d['i']=np.concatenate(s.i); d['e']=np.concatenate(s.e)
        with open(p,'wb') as f: np.int32(n).tofile(f); d.tofile(f)
        return n
def place(F,p):
    (ox,oy,oz),yaw=F; p=np.asarray(p,float); c,s=np.cos(yaw),np.sin(yaw); q=p.copy(); q[...,0]=ox+c*p[...,0]-s*p[...,1]; q[...,1]=oy+s*p[...,0]+c*p[...,1]; q[...,2]=oz+p[...,2]; return q
def noise(x,y,seed,o=5):
    """value-noise fbm on arrays"""
    def h(i,j,s): 
        n=(i.astype(np.int64)*374761393+j.astype(np.int64)*668265263+s*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffffff)/16777216.
    r=0;a=.5;x=np.asarray(x,float);y=np.asarray(y,float)
    for k in range(o):
        i,j=np.floor(x),np.floor(y);u,v=x-i,y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);s=seed+k*13
        r=r+a*((h(i,j,s)*(1-u)+h(i+1,j,s)*u)*(1-v)+(h(i,j+1,s)*(1-u)+h(i+1,j+1,s)*u)*v*1.)-a*.5
        x,y=x*2.03+7.1,y*2.03+3.3;a*=.5
    return r*2
