from grade import *
import sys
def palette(t):
    L={k:lin(v) for k,v in t.items() if k!='dark'}
    return dict(zen=L['bg']*.62,sky=mix(L['bg'],L['card'],.9),hor=mix(L['soft'],L['main'],.13),air=mix(L['soft'],L['main'],.07)*.80,mist=mix(L['soft'],L['main'],.16)*.72,amb=mix(L['soft'],L['main'],.62)*np.float32([.7,.95,1.05]),key=mix(L['main'],L['text'],.13),glow=L['gold'],warm=mix(L['gold'],L['text'],.18),first=mix(L['gold'],L['text'],.12)*np.float32([1.12,.90,.80]),lamp=L['gold']*np.float32([1.16,.80,.42]),flame=mix(L['gold'],np.float32([1,1,1]),.10)*np.float32([1.40,1.12,.86]),wallamb=mix(L['card'],L['soft'],.8)*2.6,wallkey=mix(L['soft'],L['main'],.28)*1.25,bg=L['bg'],text=L['text'],main=L['main'],card=L['card'],soft=L['soft'])
def backdrop(P,s,W,H,dy=0,mp='/tmp/art/today_m.f32',stars_=1.):
    """sky, first light and the range; dy moves it up or down (1x pixels)"""
    mh=int(600*s); m=march(mp,W,mh); H0=H; H=max(H,int((844+abs(dy))*s))
    y=(np.arange(H,dtype=np.float32)/s)[:,None]; x=(np.arange(W,dtype=np.float32)/s)[None]
    # sky. The first light comes up at the left end of the range, where nothing of the interface stands
    sky=mix(P['zen'],P['sky'],sm(-30,170,y)[...,None]); sky=mix(sky,P['hor'],(sm(90,330,y)**1.15)[...,None])
    wv=vnoise(H,W,150*s,41,5,ax=4,ay=.22); d_=np.maximum(0,292-y); side=.10+.98*np.exp(-(np.maximum(0,x-10)/185)**2)
    qg=np.clip(np.exp(-d_/82)*side*(1+.09*wv*sm(120,230,y)),0,1)*sm(20,190,y)
    sky=ramp(qg,[(0,sky),(.40,mix(P['hor'],P['main'],.20)),(.72,mix(P['warm'],P['main'],.28)*.66),(1.0,P['first']*1.08)])
    st=stars(H,W,s,1200,3,.40,.5)*(1-sm(130,290,y))*(1-np.clip(qg*2.4,0,1)); c=sky+P['text']*st[...,None]*.95
    M=lambda i: m[...,i:i+1]
    # snow and rock: blue air everywhere, gold only where the sun already reaches
    ya=y[:mh]; hw=(.55*np.exp(-(np.maximum(0,x)/150)**2)*sm(180,250,ya)*(1-sm(300,420,ya)))[...,None]
    land=M(0)*P['amb']*.66+M(1)*P['warm']*.55+M(2)*P['first']*2.3+M(3)*mix(P['air'],P['warm'],hw)*.90+M(4)*P['mist']*.80
    c[:mh]=c[:mh]*M(5)+land
    c=c.astype(np.float32); return cv2.warpAffine(c,np.float32([[1,0,0],[0,1,dy*s]]),(W,H0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def today(theme,s,out,q=88):
    t=T[theme]; P=palette(t); W,H=int(390*s),int(844*s); k=pt('/tmp/art/today_k.f32',W,H); w=pt('/tmp/art/today_w.f32',W,H)
    k=denoise(k,[0,1,2,3]); w=denoise(w,[0,1,2,3],sn=.14,it=2)
    y=(np.arange(H,dtype=np.float32)/s)[:,None]; x=(np.arange(W,dtype=np.float32)/s)[None]
    c=backdrop(P,s,W,H)
    mi=vnoise(H,W,150*s,51,5,ax=2.2,ay=.5); mi2=vnoise(H,W,70*s,52,5,ax=2.2,ay=.6)
    c=mix(c,P['mist']*.80,(np.clip(sm(360,500,y+20*mi),0,1)*.84)[...,None])
    # village, shifted into place
    from cam import TV; import ksar; from c_ksar import world
    wd=world(k,s,TV); g=ksar.ground(wd[...,0],wd[...,1]).astype(np.float32); a0=np.clip(k[...,5:6],0,1); up=np.where(a0[...,0]>.02,wd[...,2]-g,99)
    sy,sx=int(VY*s),int(VX*s); sh=lambda a: cv2.warpAffine(a.astype(np.float32),np.float32([[1,0,sx],[0,1,sy]]),(W,H),flags=cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)
    a=sh(a0[...,0]); up=sh(up); Z=sh(wd[...,2]); Yw=sh(wd[...,1]); K=[sh(k[...,i])[...,None] for i in range(5)]
    al=a*(1-sm(486,520,y+9*mi))*sm(20,110,x+12*mi+sm(330,480,y)*0)
    al=a*(1-sm(472,506,y+9*mi))*np.maximum(sm(60,130,x+14*mi),sm(2,10,up)*sm(30,60,x))
    first=sm(40,74,Z)[...,None]; dep=np.clip((Yw+20)/110,0,1)
    bare=(.35+.65*sm(.4,1.6,up))[...,None]; vc=K[0]*P['amb']*.19+K[1]*P['warm']*.12+K[2]*P['first']*first*2.6*bare+K[2]*P['key']*.30+K[3]*P['lamp']*34
    hz=np.clip(np.exp(-np.maximum(up,0)/3.2)*(.30+.18*mi2)+.05+.16*dep+.5*sm(430,504,y+12*mi),0,.9)[...,None]
    vc=mix(vc,P['mist']*.72,hz); e=np.minimum(K[4],1.3); vc=vc*(1-np.minimum(e,1)*.6)+e*P['flame']*1.45*(1-.35*hz)
    c=mix(c,vc,al[...,None]); el=e[...,0]*al; c+=((blur(el,1.4*s)*.5+blur(el,4*s)*1.2+blur(el,14*s)*1.8+blur(el,40*s)*2.2)[...,None])*P['lamp']
    # the near wall: clay under a raking light, as sharp as the valley behind it
    from c_goals import plaster
    a=np.clip(w[...,5:6],0,1); V=lambda i:w[...,i:i+1]; e=np.minimum(V(4),1.3)
    wc=plaster(V,P,y,540,844,s,.38,x,1.0)+e*P['flame']; c=mix(c,wc,a); el=e[...,0]
    c+=(blur(el,1.4*s)*.26+blur(el,6*s)*.45+blur(el,20*s)*.80+blur(el,46*s)*.65)[...,None]*P['lamp']*.85
    c=punch(c); im=finish(c,s,.0062); print(out,save(im,out,q),'KB'); return im
def day_palette(t):
    L={k:lin(v) for k,v in t.items() if k!='dark'}; W_=np.float32([1,1,1]); cream=mix(W_,mix(L['gold'],np.float32([1.,.72,.38]),.6),.20)
    return dict(L,zen=mix(L['bg'],L['main'],.52),sky=mix(L['bg'],L['main'],.22),hor=mix(L['card'],cream,.35),air=mix(L['bg'],L['main'],.24),mist=mix(L['bg'],L['card'],.5),
        shade=mix(mix(mix(L['main'],L['text'],.22),L['bg'],.16)*1.15,mix(L['muted'],L['bg'],.25),.42),sun=cream*np.float32([1.06,1,.96]),wall=mix(L['card'],L['bg'],.45),wshade=mix(L['soft'],L['main'],.10),earth=mix(mix(L['gold'],np.float32([1.,.60,.30]),.45),L['card'],.36),
        lamp=mix(L['gold'],np.float32([1.,.62,.16]),.6),flame=mix(L['gold'],np.float32([1.,.60,.13]),.8)*1.02,dark=mix(L['text'],L['muted'],.12))
def today_day(theme,s,out,q=88):
    t=T[theme]; P=day_palette(t); W,H=int(390*s),int(844*s); mh=int(600*s); m=march('/tmp/art/day_m.f32',W,mh); k=denoise(pt('/tmp/art/day_k.f32',W,H),[0,1,2,3]); w=denoise(pt('/tmp/art/day_w.f32',W,H),[0,1,2,3],sn=.4,it=2)
    y=(np.arange(H,dtype=np.float32)/s)[:,None]; x=(np.arange(W,dtype=np.float32)/s)[None]
    sky=mix(P['zen'],P['sky'],sm(-60,170,y)[...,None]); sky=mix(sky,P['hor'],np.clip(sm(90,290,y)*(.72+.4*np.exp(-(x/170)**2)),0,1)[...,None]); wv=vnoise(H,W,140*s,41,6,ax=4.2,ay=.22); wv2=vnoise(H,W,50*s,42,5,ax=5,ay=.2)
    cl=np.clip(sm(.2,2.1,wv+.5*wv2),0,1)*sm(40,150,y)*(1-sm(250,300,y)); c=mix(sky,P['card']*1.02,(cl*.40)[...,None]); c=mix(c,P['sun'],(np.exp(-(x/190)**2)*np.exp(-np.maximum(0,285-y)/70)*.75)[...,None])
    M=lambda i:m[...,i:i+1]; rk=mix(np.float32([1,1,1]),P['earth']/P['earth'].max(),(.62*(1-M(6)/np.maximum(1-M(5),.05)).clip(0,1))); land=(M(0)*P['shade']*3.3+M(1)*P['sun']*.3+M(2)*P['sun']*1.75)*rk+M(3)*P['air']*.98+M(4)*P['mist']*.92; c[:mh]=c[:mh]*M(5)+land
    mi=vnoise(H,W,150*s,51,5,ax=2.2,ay=.5); mi2=vnoise(H,W,70*s,52,5,ax=2.2,ay=.6); c=mix(c,P['mist']*.93,(np.clip(sm(350,500,y+20*mi),0,1)*.80)[...,None])
    from cam import TV; import ksar; from c_ksar import world
    wd=world(k,s,TV); g=ksar.ground(wd[...,0],wd[...,1]).astype(np.float32); a0=np.clip(k[...,5:6],0,1); up=np.where(a0[...,0]>.02,wd[...,2]-g,99)
    sy,sx=int(VY*s),int(VX*s); sh=lambda a: cv2.warpAffine(a.astype(np.float32),np.float32([[1,0,sx],[0,1,sy]]),(W,H),flags=cv2.INTER_NEAREST,borderMode=cv2.BORDER_REPLICATE)
    a=sh(a0[...,0]); up=sh(up); Yw=sh(wd[...,1]); K=[sh(k[...,i])[...,None] for i in range(5)]; al=a*(1-sm(472,506,y+9*mi))*np.maximum(sm(60,130,x+14*mi),sm(2,10,up)*sm(30,60,x)); dep=np.clip((Yw+20)/110,0,1)
    tone=P['earth']; vc=(K[0]*P['shade']*3.0+K[1]*.25+K[2]*P['sun']*3.5)*mix(np.float32([1,1,1]),tone/tone.max(),.92)
    hz=np.clip(np.exp(-np.maximum(up,0)/3.2)*(.26+.16*mi2)+.06+.18*dep+.55*sm(430,504,y+12*mi),0,.9)[...,None]; vc=mix(vc,P['mist']*.90,hz); e=np.minimum(K[4],1.2); vc=vc*(1-np.minimum(e,1)*.9)+e*P['flame']*1.0; c=mix(c,vc,al[...,None])
    el=e[...,0]*al; g_=(blur(el,1.4*s)*.5+blur(el,5*s)*.9+blur(el,18*s)*.9)[...,None]; c=mix(c,P['flame'],np.clip(g_*.55,0,.6))
    a=np.clip(w[...,5:6],0,1); V=lambda i:w[...,i:i+1]; wc=V(0)*P['wshade']*1.55+V(2)*P['sun']*P['wall']*3.15+V(3)*P['lamp']*1.0; wc=mix(wc*1.08,P['wall']*.96,.34*np.clip(V(8)/.3,0,1)*(V(8)<.55)); e=np.minimum(V(4),1.2); wc=wc*(1-np.minimum(e,1))+e*P['flame']
    f=sm(700,844,y)[...,None]; wc=mix(wc,P['bg'],.35*f); c=mix(c,wc,a); el=e[...,0]; g_=(blur(el,1.6*s)*.4+blur(el,6*s)*.55+blur(el,20*s)*.45)[...,None]*a; c=mix(c,P['flame'],np.clip(g_*.55,0,.6)*(1-np.minimum(e,1)))
    im=finish(punch(c,1.10,1.0,.3),s,.0045,tone=.86); print(out,save(im,out,q),'KB')
VX,VY=18,-4
if __name__=='__main__': (today if T[sys.argv[1]]['dark'] else today_day)(sys.argv[1],float(sys.argv[2]),sys.argv[3])
