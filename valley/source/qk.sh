set -e
cd /home/claude/masters/light/art
python3 ksar.py ${ST:-now} /tmp/art/ksar_t.bin
/tmp/art/pt scene=/tmp/art/ksar_t.bin w=780 h=900 spp=${SPP:-8} fov=20.5 cx=-14 cy=-275 cz=46 tx=0 ty=10 tz=35 gaz=90 saz=205 sel=30 out=/tmp/art/k.f32
python3 - <<'P'
import sys; sys.path.insert(0,'/home/claude/masters/light/art')
from peekv import *
o=loadv('/tmp/art/k.f32',780,900); h=900; y=np.linspace(0,1,h)[:,None,None]
sky=lin('#071A30')*(1-y)+lin('#2A5B86')*y; a=np.clip(o[...,5:6],0,1)
c=(1-a)*sky+lin('#3f7fb4')*(o[...,0:1]*.55+o[...,2:3]*2.0)+lin('#F2CD70')*(o[...,1:2]*.7+o[...,3:4]*1.2)+lin('#FFD98A')*np.minimum(o[...,4:5],1.5)
cv2.imwrite('/tmp/art/k.png',(srgb(c)*255).astype(np.uint8)[...,::-1])
P
