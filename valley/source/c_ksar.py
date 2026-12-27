from grade import *
from c_today import palette
from cam import KS
import ksar, sys, json
def world(k,s,cam=KS):
    h,w=k.shape[:2]; X=(np.arange(w)+.5)/s-cam.w/2+cam.ox*cam.h; Y=cam.h/2-(np.arange(h)+.5)/s+cam.oy*cam.h
    d=cam.f[None,None]+cam.r[None,None]*(X[None,:,None]*cam.k)+cam.u[None,None]*(Y[:,None,None]*cam.k); d/=np.linalg.norm(d,axis=-1,keepdims=True)
    return cam.e+d*k[...,6:7]/np.maximum(k[...,5:6],1e-3)
def ksarpic(theme,s,out,q=88,vill='/tmp/art/ks_v.f32',mt='/tmp/art/ks_m.f32'):
    t=T[theme]; P=palette(t); W,H=int(390*s),int(844*s); mh=int(560*s); m=march(mt,W,mh); k=pt(vill,W,H); k=denoise(k,[0,1,2,3])
    y=(np.arange(H,dtype=np.float32)/s)[:,None]; x=(np.arange(W,dtype=np.float32)/s)[None]
    sky=mix(P['zen'],P['sky'],sm(20,200,y)[...,None]*.8); sky=mix(sky,P['hor'],(sm(90,300,y)**1.4)[...,None]*.8)
    d_=np.maximum(0,205-y); qg=np.clip(np.exp(-d_/46)*(.25+.55*np.exp(-((x-70)/120)**2)),0,1)*sm(60,180,y)*.8
    sky=ramp(qg,[(0,sky),(.45,mix(P['hor'],P['main'],.17)),(.80,mix(P['warm'],P['main'],.30)*.62),(1.05,P['warm']*1.05)])
    st=stars(H,W,s,1000,12,.32,.5)*(1-sm(90,215,y))*(1-np.clip(qg*2.2,0,1)); c=sky+P['text']*st[...,None]*.95
    M=lambda i:m[...,i:i+1]; land=M(0)*P['amb']*.42+M(1)*P['warm']*.5+M(2)*P['key']*.90+M(3)*P['air']*.75+M(4)*P['mist']*.75; c[:mh]=c[:mh]*M(5)+land
    mi=vnoise(H,W,170*s,61,5,ax=2.4,ay=.5); mi2=vnoise(H,W,90*s,62,5,ax=2.2,ay=.6)
    # the air between the range and the village is pale, so the village stands out against it
    c=mix(c,P['mist']*.60,(np.clip(sm(215,430,y+22*mi),0,1)*.88)[...,None])
    V=lambda i:k[...,i:i+1]; a=np.clip(V(5),0,1); w=world(k,s); g=ksar.ground(w[...,0],w[...,1]).astype(np.float32); up=np.where(a[...,0]>.02,w[...,2]-g,99)
    depth=np.clip((w[...,1]+20)/110,0,1)
    vc=V(0)*P['amb']*.070+V(2)*P['key']*.76+V(1)*P['warm']*.06+V(3)*P['lamp']*120.0
    feet=np.exp(-np.maximum(up,0)/3.4)*(.26+.16*mi2)*sm(-34,2,w[...,1]); far=.02+.17*depth+.06*mi2*depth
    hz=np.clip(1-(1-np.clip(feet,0,1))*(1-np.clip(far,0,1)),0,.85)[...,None]
    vc=mix(vc,P['mist']*.52,hz)
    e=np.minimum(V(4),1.3); vc=vc*(1-np.minimum(e,1)*.6)+e*P['flame']*1.15*(1-.3*hz); c=mix(c,vc,a)
    # the palm grove sinks into the dark, where the words are
    lo=sm(548,690,y+14*mi); c=mix(c,P['bg']*1.0,(lo*.90)[...,None]); band=np.exp(-((y-572-10*mi2)/26)**2)*.42; c=mix(c,P['mist']*.62,np.clip(band,0,1)[...,None])
    el=e[...,0]*a[...,0]; c+=(blur(el,1.1*s)*.45+blur(el,3.2*s)*1.0+blur(el,9*s)*2.7+blur(el,30*s)*3.9)[...,None]*P['lamp']
    c=punch(c,1.12,1.22,.10); im=finish(c,s,.0065); print(out,save(im,out,q),'KB')
def rays(m,cx,cy,W,H,ln=.9):
    """light shafts: the bright sky smeared away from the sun (at quarter size)"""
    f=4; a=cv2.resize(m,(W//f,H//f),interpolation=cv2.INTER_AREA); R=int(np.hypot(W,H)/f); p=cv2.warpPolar(a,(R,900),(cx/f,cy/f),R,cv2.WARP_POLAR_LINEAR|cv2.WARP_FILL_OUTLIERS)
    o=np.zeros_like(p); acc=np.zeros(p.shape[0],np.float32); d=np.float32(1-1/(R*.16*ln))
    for i in range(R): acc=acc*d+p[:,i]*(1-d); o[:,i]=acc
    o=cv2.GaussianBlur(o,(1,0) if 0 else (0,0),.8); r=cv2.warpPolar(o,(W//f,H//f),(cx/f,cy/f),R,cv2.WARP_POLAR_LINEAR|cv2.WARP_INVERSE_MAP|cv2.WARP_FILL_OUTLIERS); return cv2.resize(cv2.GaussianBlur(r,(0,0),1.2),(W,H),interpolation=cv2.INTER_CUBIC)
def dawn(theme,s,out,q=88,sx=229,sy=182):
    """the end of a khatma: every window alight, and the sun over the range"""
    t=T[theme]; P=palette(t); W,H=int(390*s),int(844*s); mh=int(560*s); m=march('/tmp/art/kh_m.f32',W,mh); k=denoise(pt('/tmp/art/ks_f.f32',W,H),[0,1,2,3])
    y=(np.arange(H,dtype=np.float32)/s)[:,None]; x=(np.arange(W,dtype=np.float32)/s)[None]; r=np.sqrt((x-sx)**2+(y-sy)**2); rz=np.sqrt(((x-sx)/1.9)**2+(y-sy)**2)
    warm=P['first']; pale=mix(P['warm'],P['text'],.55); rose=warm*np.float32([1.02,.70,.64])
    blend=lambda a,b,q: mix(mix(a,mix(a,rose*.62,.62),sm(0,.5,q)),b,sm(.38,1.,q)) # from the blue of night to gold by way of rose, never through grey
    sky=mix(P['zen'],P['sky'],sm(-20,140,y)[...,None]); sky=mix(sky,P['hor'],(sm(40,230,y)**1.2)[...,None])
    wv=vnoise(H,W,150*s,41,5,ax=4.5,ay=.20); wv2=vnoise(H,W,60*s,42,5,ax=6,ay=.16)
    qg=np.clip(1.08*np.exp(-(rz/86)**1.15)+.50*np.exp(-np.maximum(0,sy+8-y)/34)*np.exp(-np.abs(x-sx)/260)+.05*wv*sm(60,170,y),0,1.15)*sm(-10,130,y)
    sky=ramp(qg,[(0,sky),(.24,mix(P['hor'],P['main'],.16)),(.46,mix(mix(P['hor'],P['main'],.25),rose*.75,.60)),(.74,warm*np.float32([1.04,.90,.80])),(1.10,pale*1.35)])
    # thin cloud, lit from below
    cl=np.clip(sm(.5,2.0,wv+.55*wv2),0,1)*sm(70,150,y)*(1-sm(205,240,y)); sky=mix(sky,mix(warm*1.15,P['text'],.18*np.exp(-r/90)[...,None]),(cl*(.15+.75*np.exp(-r/170)))[...,None])
    st=stars(H,W,s,500,12,.2,.5)*(1-sm(40,130,y))*(1-np.clip(qg*2.6,0,1)); c=sky+P['text']*st[...,None]*.8
    sun=np.exp(-(r/10)**2)*7+np.exp(-r/22)*1.5; skymask=np.zeros((H,W),np.float32); skymask[:mh]=m[...,5]; skymask[mh:]=0
    c+=(sun*1.0)[...,None]*pale
    M=lambda i:m[...,i:i+1]; g=np.exp(-(r[:mh]/150)**1.3)[...,None]
    land=M(0)*P['amb']*.62+M(1)*warm*1.3+M(2)*warm*2.0+M(3)*blend(P['air'],warm*.95,.95*g*sm(60,190,y[:mh])[...,None])*1.1+M(4)*blend(P['mist'],warm,.85*g)*1.0; c[:mh]=c[:mh]*M(5)+land
    mi=vnoise(H,W,170*s,61,5,ax=2.4,ay=.5); mi2=vnoise(H,W,90*s,62,5,ax=2.2,ay=.6); gl=np.exp(-(r/150)**1.3)[...,None]
    fogc=blend(P['mist']*.74,warm*.66,gl*.92); c=mix(c,fogc,(np.clip(sm(225,430,y+22*mi),0,1)*.80)[...,None])
    V=lambda i:k[...,i:i+1]; a=np.clip(V(5),0,1); w=world(k,s); gr=ksar.ground(w[...,0],w[...,1]).astype(np.float32); up=np.where(a[...,0]>.02,w[...,2]-gr,99); dep=np.clip((w[...,1]+20)/110,0,1)
    sunup=(.22+.78*sm(18,70,w[...,2]))[...,None]
    vc=V(0)*P['amb']*.20+V(2)*warm*2.6*sunup+V(1)*warm*.22+V(3)*P['lamp']*9
    hz=np.clip(np.exp(-np.maximum(up,0)/3.4)*(.24+.16*mi2)*sm(-34,2,w[...,1])+.03+.18*dep,0,.8)[...,None]; vc=mix(vc,fogc*.9,hz)
    e=np.minimum(V(4),1.3); vc=vc*(1-np.minimum(e,1)*.6)+e*P['flame']*1.15*(1-.3*hz); c=mix(c,vc,a)
    ry=rays(skymask*np.clip(np.exp(-r/75)*1.6,0,1.2),sx*s,sy*s,W,H); c+=(ry*(1.05*(1-.6*sm(420,700,y)))*sm(sy-40,sy+60,y))[...,None]*warm
    c+=(blur(np.exp(-r/16)*skymask,14*s)*.55)[...,None]*pale
    lo=sm(560,735,y+14*mi); c=mix(c,P['bg'],(lo*.90)[...,None])
    el=e[...,0]*a[...,0]; c+=(blur(el,1.1*s)*.35+blur(el,3.2*s)*.65+blur(el,10*s)*.75+blur(el,32*s)*.75)[...,None]*P['lamp']
    im=finish(punch(c,1.16,1.16,.12),s,.0055); print(out,save(im,out,q),'KB')
if __name__=='__main__': (dawn if len(sys.argv)>4 else ksarpic)(sys.argv[1],float(sys.argv[2]),sys.argv[3])
