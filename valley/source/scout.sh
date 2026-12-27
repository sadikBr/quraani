i=0
VS=${VS:-'3|.45 .18 90;3|.60 .20 100;11|.60 .20 100;11|.45 .18 90;3|.40 .10 85;11|.62 .10 95;3|.30 .20 80;3|.25 .12 70;11|.35 .12 80;11|.72 .16 105;3|.55 .14 90;11|.52 .13 90'}
IFS=';' ; for q in $VS; do IFS=' |'; set -- $q; i=$((i+1)); s=$1; shift
/tmp/art/march dem=/tmp/art/t$s.f32 w=300 h=420 spp=1 cx=$1 cy=$2 above=${4:-350} yaw=$3 pitch=${5:-5} fov=${FOV:-17} saz=${SAZ:-200} sel=${SEL:-25} srad=2 gaz=140 mistd=6e-4 mist=700 mistn=160 snow=${SNOW:-1500} haze=${HAZE:-2.2e-5} zs=${ZS:-1} out=/tmp/art/s$i.f32 2>/dev/null; done
python3 - <<'P'
import sys; sys.path.insert(0,'.')
from peek import *
ims=[]
for i in range(1,13):
    o=load(f'/tmp/art/s{i}.f32',300,420); h=420; y=np.linspace(0,1,h)[:,None,None]
    sky=lin('#0A2038')*(1-y)+lin('#3b6f9c')*y
    c=o[...,5:6]*sky+o[...,3:4]*lin('#33648f')*.9+o[...,4:5]*lin('#2d5b85')*.8+o[...,0:1]*lin('#4d8fc4')*.7+o[...,1:2]*lin('#F2CD70')*.8+o[...,2:3]*lin('#cfe3f5')*.55
    im=(srgb(c)*255).astype(np.uint8)[...,::-1].copy(); cv2.putText(im,str(i),(10,30),0,1,(255,255,255),2); ims.append(im)
cv2.imwrite('/tmp/art/s.png',np.vstack([np.hstack(ims[:6]),np.hstack(ims[6:])]))
P
