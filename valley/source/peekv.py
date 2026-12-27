import numpy as np, cv2, sys
from peek import lin, srgb
def loadv(p,w,h): return np.fromfile(p,np.float32).reshape(h,w,12)
def quickv(o,ex=1.):
    h=o.shape[0]; y=np.linspace(0,1,h)[:,None,None]
    sky=lin('#071A30')*(1-y)+lin('#2A5B86')*y
    a=np.clip(o[...,5:6],0,1); c=(1-a)*sky+lin('#3f7fb4')*(o[...,0:1]*1.0+o[...,2:3]*1.3)+lin('#F2CD70')*(o[...,1:2]*.5+o[...,3:4]*1.0*ex)+lin('#FFE3A0')*np.minimum(o[...,4:5],1.5)
    return (srgb(c)*255).astype(np.uint8)[...,::-1]
if __name__=='__main__':
    w,h=int(sys.argv[2]),int(sys.argv[3]); cv2.imwrite(sys.argv[4],quickv(loadv(sys.argv[1],w,h),float(sys.argv[5]) if len(sys.argv)>5 else 1))
