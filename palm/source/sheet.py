import sys; sys.path.insert(0,'/home/claude/masters/living/tools')
from tone import *
ims=[]; bg=lin(hexc('#061526'))
for n in sys.argv[2:]:
    L=layers(n); c,al=colour(L,NIGHT); ims.append((np.clip(srgb(over(c,al,bg)),0,1)*255).astype(np.uint8)[...,::-1])
W=max(i.shape[1] for i in ims); o=[cv2.copyMakeBorder(i,2,2,0,W-i.shape[1],cv2.BORDER_CONSTANT,value=(38,21,6)) for i in ims]; cv2.imwrite(sys.argv[1],np.vstack(o))
