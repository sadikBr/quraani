from c_today import *
def plaster(V,P,y,y0,y1,s,deep=.30,x=None,ex=1.):
    """clay in the last of the night: raking light on the relief, a sky-blue shade, falling off away from the dawn"""
    c=V(0)*P['wallamb']*.42+V(2)*P['wallkey']*2.5+V(3)*P['lamp']*3.0; c=c*ex
    if x is not None: c=c*(1.22-.62*sm(-40,400,x))[...,None]
    return mix(c,mix(c,P['bg'],deep),sm(y0,y1,y)[...,None])
def goals(theme,s,out,q=88):
    t=T[theme]; P=palette(t); W,H=int(390*s),int(844*s); o=denoise(pt('/tmp/art/goals_v.f32',W,H),[0,1,2,3],sn=.16,it=2); V=lambda i:o[...,i:i+1]
    y=(np.arange(H,dtype=np.float32)/s)[:,None]
    c=backdrop(P,s,W,H,dy=-139); mi=vnoise(H,W,150*s,51,5,ax=2.2,ay=.5); c=mix(c,P['mist']*.45,(sm(112,150,y+6*mi)*.8)[...,None])
    a=np.clip(V(5),0,1); x=(np.arange(W,dtype=np.float32)/s)[None]; T_=np.float32([128,259,383,507,631,755,844]); i=np.clip(np.searchsorted(T_,y[:,0]+0,side='right')-1,0,5); u=(y[:,0]-T_[i])/(T_[i+1]-T_[i]); fall=(1.10-.38*sm(.25,1.,u))[:,None,None]; wc=plaster(V,P,y,120,820,s,.45,x)*fall; e=np.minimum(V(4),1.3); c=mix(c,wc+e*P['flame'],a); el=e[...,0]
    c+=(blur(el,1.4*s)*.28+blur(el,5*s)*.40+blur(el,17*s)*.55+blur(el,40*s)*.45)[...,None]*P['lamp']*.9
    im=finish(punch(c),s,.006); print(out,save(im,out,q),'KB')
if __name__=='__main__': goals(sys.argv[1],float(sys.argv[2]),sys.argv[3])
