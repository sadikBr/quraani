import numpy as np, cv2, sys
def load(p,w,h): return np.fromfile(p,np.float32).reshape(h,w,8)
def lin(c): c=np.array([int(c[i:i+2],16) for i in (1,3,5)])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(x): x=np.clip(x,0,1); return np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def quick(o):
    h=o.shape[0]; y=np.linspace(0,1,h)[:,None,None]
    hz=lin('#2A5B86'); top=lin('#071A30'); gold=lin('#F2CD70')
    sky=top*(1-y)+hz*y
    c=o[...,5:6]*sky+o[...,3:4]*hz*.8+o[...,4:5]*lin('#3a6f9c')*.8+o[...,0:1]*lin('#4d8fc4')*1.6+o[...,1:2]*gold*1.0+o[...,2:3]*gold*1.4
    return (srgb(c)*255).astype(np.uint8)[...,::-1]
if __name__=='__main__':
    w,h=int(sys.argv[2]),int(sys.argv[3]); cv2.imwrite(sys.argv[4],quick(load(sys.argv[1],w,h)))
