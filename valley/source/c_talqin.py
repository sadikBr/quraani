from c_today import *
WL=306
def talqin(theme,s,out,q=88):
    t=T[theme]; P=palette(t); W,H=int(390*s),int(844*s); o=pt('/tmp/art/talqin_v.f32',W,H); wat=(np.arange(H)/s>WL-1)[:,None]
    d=denoise(o,[0,1,2,3],sn=.4,it=2); o=np.where((wat&(o[...,8]<.03))[...,None],o,d); V=lambda i:o[...,i:i+1]
    y=(np.arange(H,dtype=np.float32)/s)[:,None]; x=(np.arange(W,dtype=np.float32)/s)[None]; mi=vnoise(H,W,150*s,51,5,ax=2.4,ay=.4)
    b=backdrop(P,s,W,H,dy=-46); b=mix(b,P['mist']*.62,(sm(225,300,y+9*mi)*.92)[...,None]); w=(np.clip(V(5),0,1)*(V(8)<.03)*wat[...,None]).astype(np.float32)
    low=np.exp(-((y-WL+6)/9)**2)[...,None]
    land=V(0)*P['amb']*.24+V(1)*P['warm']*.14+V(2)*P['first']*1.9+V(3)*P['lamp']*7
    hz=np.clip(.06+.42*np.exp(-np.maximum(V(7),0)/2.2)+.35*sm(200,300,V(6))*0+np.clip((V(6)-196)/26,0,.80),0,.88); land=mix(land,P['mist']*.55,hz)
    e=np.minimum(V(4),1.3); c=mix(b,land+e*P['flame'],np.clip(V(5),0,1))
    # the pool: gives back the sky, the range and the lamps, and darkens towards us
    my=np.clip((2*WL-np.arange(H)/s)*s,0,H-1).astype(np.int32); rip=vnoise(H,W,26*s,71,4,ax=5,ay=.10)*sm(WL,WL+60,y)*3.2*s; r=blur(b,3*s)
    yy=np.clip(my[:,None]+rip,0,H-1).astype(np.float32); xx=np.repeat(np.arange(W,dtype=np.float32)[None],H,0); r=cv2.remap(r.astype(np.float32),xx,yy,cv2.INTER_LINEAR)
    miss=np.clip((V(0)-.06)/.36,0,1); near=sm(WL,WL+190,y)[...,None]
    wc=r*.70*miss*(1-.45*near)+V(3)*mix(P['lamp'],P['flame'],.35)*1.45+V(2)*P['first']*1.0+V(1)*P['warm']*.10+P['bg']*.55
    c=mix(c,wc,w); shore=np.exp(-((y-WL-1.5)/2.2)**2)[...,None]*w*.10; c+=shore*P['main']*.5
    c=mix(c,P['bg']*.95,(sm(380,440,y)*.35)[...,None])
    el=e[...,0]+.55*np.clip(V(3)[...,0]*w[...,0],0,1.2); c+=(blur(el,1.6*s)*.25+blur(el,5*s)*.42+blur(el,16*s)*.55+blur(el,38*s)*.5)[...,None]*P['lamp']*.9
    # the near quay: two steps that hold the settings, and a last one for the button
    from c_goals import plaster
    qs=denoise(pt('/tmp/art/steps_v.f32',W,H),[0,1,2,3],sn=.14,it=2); Q=lambda i:qs[...,i:i+1]; T_=np.float32([424,609,731,844]); i=np.clip(np.searchsorted(T_,y[:,0],side='right')-1,0,2); u=(y[:,0]-T_[i])/(T_[i+1]-T_[i]); fall=(1.05-.34*sm(.2,1.,u))[:,None,None]
    c=mix(c,plaster(Q,P,y,424,844,s,.55,x,.86)*fall,np.clip(Q(5),0,1))
    im=finish(punch(c),s,.006); print(out,save(im,out,q),'KB')
if __name__=='__main__': talqin(sys.argv[1],float(sys.argv[2]),sys.argv[3])
