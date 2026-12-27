"""a date palm"""
import numpy as np
def palm(M,rng,x,y,z,h,s=1.):
    lean=rng.normal(0,.05,2); segs=9; pr=None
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
