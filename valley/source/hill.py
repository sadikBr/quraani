import numpy as np, cv2, sys
n=3072; h=np.fromfile(sys.argv[1],np.float32).reshape(n,n)
gy,gx=np.gradient(h,10.0); nz=1/np.sqrt(1+gx**2+gy**2)
s=np.clip((-gx*-.6+ -gy*.35+ .6)*nz,0,1)
im=(s*230+15*(h-h.min())/(h.max()-h.min())).astype(np.uint8)[::-1]
cv2.imwrite(sys.argv[2],cv2.resize(im,(1400,1400),interpolation=cv2.INTER_AREA))
print(np.percentile(h,[1,25,50,75,95,99.9]))
