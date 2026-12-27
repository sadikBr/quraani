import numpy as np, math
class Cam:
    """the same camera as pt.c, for placing labels over the picture (in 1x pixels)"""
    def __init__(s,eye,at,w,h,k,ox=0.,oy=0.): s.e=np.array(eye,float); f=np.array(at,float)-s.e; s.f=f/np.linalg.norm(f); r=np.cross(s.f,[0,0,1]); s.r=r/np.linalg.norm(r); s.u=np.cross(s.r,s.f); s.w,s.h,s.k,s.ox,s.oy=w,h,k,ox,oy
    def fov(s): return 2*math.degrees(math.atan(s.k*s.h/2))
    def px(s,p):
        d=np.asarray(p,float)-s.e; z=d@s.f; x=(d@s.r)/z/s.k-s.ox*s.h; y=(d@s.u)/z/s.k-s.oy*s.h; return np.stack([s.w/2+x,s.h/2-y],-1)
    def args(s,sc): return f"w={int(s.w*sc)} h={int(s.h*sc)} fov={s.fov():.5f} cx={s.e[0]} cy={s.e[1]} cz={s.e[2]} tx={s.e[0]+s.f[0]*100} ty={s.e[1]+s.f[1]*100} tz={s.e[2]+s.f[2]*100} ox={s.ox} oy={s.oy}"
KS=Cam((104,-312,56),(3.5,10,41),390,844,1/(3.86*336),oy=.0)
TV=Cam((-100,-318,44),(2,12,38),390,844,1/(2.62*338)) # the village of «اليوم», seen from the left
if __name__=='__main__':
    import json,sys
    i=json.load(open(sys.argv[1])); print((TV if len(sys.argv)>3 and sys.argv[3]=='TV' else KS).args(float(sys.argv[2])))
    if len(sys.argv)>3 and sys.argv[3]=='v':
        for j in (30,27,16,4,1): print(j,KS.px(i[str(j)]['base']).round(),KS.px(i[str(j)]['top']).round(), file=sys.stderr)
