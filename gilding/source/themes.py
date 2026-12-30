# The app's themes: python3 themes.py <repo> writes them into src/features/quran-reader/theme.ts
import sys,math
ON_PAPER=dict(gold='#7E5016',silver='#4F5D6E',copper='#99482B'); FOIL=dict(gold='#F2CD70',silver='#DCE4EC',copper='#F2B9A1')
def rgb(L,C,h):
    a,b=C*math.cos(math.radians(h)),C*math.sin(math.radians(h)); l,m,s=[(L+x*a+y*b)**3 for x,y in((.3963377774,.2158037573),(-.1055613458,-.0638541728),(-.0894841775,-1.291485548))]
    return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]
def hx(L,C,h):
    L=max(0,min(1,L))
    while C>0 and any(x<-.0005 or x>1.0005 for x in rgb(L,C,h)): C-=.002
    f=lambda x:12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055
    return '#'+''.join('%02X'%round(255*max(0,min(1,f(max(0,x))))) for x in rgb(L,max(C,0),h))
def lum(c):
    v=[int(c[i:i+2],16)/255 for i in(1,3,5)]; v=[x/12.92 if x<=.03928 else((x+.055)/1.055)**2.4 for x in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
def cr(a,b): x,y=sorted((lum(a),lum(b))); return (y+.05)/(x+.05)
def lch(c):
    v=[int(c[i:i+2],16)/255 for i in(1,3,5)]; r,g,b=[x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in v]
    l=(.4122214708*r+.5363325363*g+.0514459929*b)**(1/3);m=(.2119034982*r+.6806995451*g+.1073969566*b)**(1/3);s=(.0883024619*r+.2817188376*g+.6299787005*b)**(1/3)
    L=.2104542553*l+.793617785*m-.0040720468*s;A=1.9779984951*l-2.428592205*m+.4505937099*s;B=.0259040371*l+.7827717662*m-.808675766*s
    return L,math.hypot(A,B),math.degrees(math.atan2(B,A))%360
def shade(L,C,h,against,least,step=-.004):
    while cr(hx(L,C,h),against)<least and 0<L<1: L+=step
    return hx(L,C,h)
# id: page, leather, clasp, metal, name [, accent (dark)]
LIGHT=dict(
 ivory=('#FCF9F1','#EBDCBC','#00704A','gold','عاج وذهب'),
 cedar=('#F5F8EF','#07593B','#0F8A5B','gold','زمرد'),
 manuscript=('#F5F6FC','#1B3A97','#B01C3A','gold','لازورد وياقوت'),
 jujube=('#FDF5F0','#8A1030','#1E3F8F','gold','قرمز'),
 sea=('#EFF8F7','#00646C','#C2452D','copper','فيروز ومرجان'),
 purple=('#F8F4FD','#55289A','#B0307F','gold','بنفسج'),
 rose=('#FDF2F4','#A8325F','#6C1A4B','gold','ورد'),
 sand=('#FBF0DE','#913A14','#0A6068','gold','كهرمان'),
)
DARK=dict(
 emerald=('#06251A','#065A39','#1D58C2','gold','زمرد','#EBCF7E'),
 lapis=('#0B1542','#1A38A8','#B91E42','gold','لازورد','#F0D27E'),
 garnet=('#2B0911','#8C0A2A','#0D6674','gold','ياقوت','#FFB9B4'),
 turquoise=('#04292F','#005962','#D24A2E','copper','فيروز','#8FE3DC'),
 mauve=('#1D103B','#4F229F','#CC2F8E','silver','جمشت','#D9BDFB'),
 roseNight=('#2E0D24','#8F1657','#6A35C4','gold','ورد','#FFB4CE'),
 copper=('#29170C','#642C14','#0A7F86','copper','نحاس','#FFC38A'),
 silver=('#14181F','#2C343F','#1C6FD0','silver','فضة','#BFD8F0'),
)
def light(pg,le,en,me):
    L,C,h=lch(pg); lL,lC,lh=lch(le); pale=lL>.8
    th,tc=(60,.03) if pale else (lh,min(.04,lC*.45)); C2=max(C,.008)
    acc=shade(.44,.07,62,pg,5.6) if pale else shade(min(lL,.47),lC,lh,pg,5.6)
    return dict(background=pg,paper=hx(min(.995,L+.018),C*.5,h),text=hx(.26,tc,th),muted=shade(.48,tc*.9,th,hx(L-.05,C2,h),4.9),accent=acc,accentSoft=hx(L-.05,C2*1.5,h),border=hx(L-.1,C2*1.6,h),ornament=ON_PAPER[me],selected=hx(L-.065,C2*2.1,h),warning='#A3382B',leather=le if pale else shade(lL,lC,lh,'#FFFFFF',6.3),enamel=en,metal=me)
def dark(pg,le,en,me,ac):
    L,C,h=lch(pg)
    return dict(background=pg,paper=hx(L+.045,C*1.08,h),text=hx(.965,.016,85 if me=='gold' else lch(ac)[2]),muted=hx(.8,.03,h),accent=ac,accentSoft=hx(L+.11,C*1.15,h),border=hx(L+.18,C*1.1,h),ornament=FOIL[me],selected=hx(L+.155,C*1.25,h),warning='#F2B18C',leather=shade(*lch(le),'#FFFFFF',5.6),enamel=en,metal=me)
def rows():
    for i,(p,l,e,m,n) in LIGHT.items(): yield i,n,False,light(p,l,e,m)
    for i,(p,l,e,m,n,a) in DARK.items(): yield i,n,True,dark(p,l,e,m,a)
if __name__=='__main__':
    R=sys.argv[1]+'/'
    f=R+'src/features/quran-reader/theme.ts'; t=open(f).read(); out=''
    RS=list(rows())
    for id,n,d,s in RS:
        q=lambda *ks:' '.join(f"{k}: '{s[k]}'," for k in ks)
        out+=f"  {id}: {{\n    {q('background','paper','text','muted')}\n    {q('accent','accentSoft','border','ornament')}\n    {q('selected','warning')}\n    {q('leather','enamel','metal')}\n  }},\n"
    i=t.index('const themeSeeds = {\n')+len('const themeSeeds = {\n'); j=t.index('} as const satisfies Record<string, ThemeSeed>'); t=t[:i]+out+t[j:]
    o="  { id: 'system', get label() { return t('themes.system'); }, dark: false },\n"
    for d,first in((False,'light'),(True,'dark')):
        for x in [first]+[r[0] for r in RS if r[2]==d]: o+=f"  {{ id: '{x}', get label() {{ return t('themes.{x}'); }}, dark: {str(d).lower()} }},\n"
    i=t.index('export const readerThemeOptions = [\n')+len('export const readerThemeOptions = [\n'); j=t.index('] as const satisfies readonly { id'); t=t[:i]+o+t[j:]
    open(f,'w').write(t)
