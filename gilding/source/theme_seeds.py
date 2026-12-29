import re, math
# id: page(L,C,h) leather enamel metal text-hue accent(dark only)
LIGHT = dict(
 sand=((.945,.034,82),(.44,.085,62),(.47,.085,198),'gold',55),
 rose=((.957,.018,8),(.40,.145,10),(.42,.085,155),'copper',5),
 olive=((.952,.030,112),(.41,.075,120),(.40,.125,25),'gold',120),
 sea=((.957,.017,195),(.43,.078,192),(.42,.115,255),'silver',200),
 lavender=((.955,.018,305),(.40,.145,300),(.48,.15,348),'silver',300),
 porcelain=((.985,.006,240),(.45,.095,245),(.36,.135,265),'gold',245),
 apricot=((.950,.040,62),(.35,.062,200),(.55,.145,45),'gold',45),
 manuscript=((.950,.028,85),(.35,.12,275),(.42,.145,20),'gold',275),
 marble=((.962,.003,240),(.45,.165,25),(.32,.012,250),'silver',250),
 glacier=((.960,.015,238),(.39,.15,260),(.50,.10,225),'silver',250),
 coralMint=((.968,.046,95),(.46,.145,38),(.40,.14,305),'gold',30),
 mint=((.962,.018,155),(.43,.105,150),(.50,.11,62),'gold',155),
 dates=((.978,.010,75),(.29,.048,45),(.49,.10,50),'copper',45),
 almond=((.957,.020,18),(.44,.042,158),(.48,.14,5),'copper',150),
 cloud=((.940,.008,250),(.40,.032,255),(.46,.105,250),'silver',250),
 purple=((.957,.016,330),(.36,.135,328),(.40,.10,165),'gold',325),
 cedar=((.955,.020,98),(.34,.058,165),(.41,.14,18),'gold',165),
 ivory=((.988,.007,88),(.900,.042,84),(.40,.085,163),'gold',60),
 ink=((.925,.026,78),(.235,.010,60),(.49,.165,32),'gold',60),
 jujube=((.962,.022,85),(.32,.105,18),(.38,.075,250),'gold',20),
)
DARK = dict(
 emerald=((.205,.036,168),(.42,.095,162),(.49,.115,158),'gold',(.86,.10,95)),
 garnet=((.185,.045,12),(.37,.135,14),(.50,.185,18),'gold',(.83,.09,10)),
 midnight=((.185,.042,268),(.33,.090,264),(.49,.145,262),'silver',(.82,.07,262)),
 andalus=((.225,.042,245),(.455,.130,38),(.46,.085,178),'gold',(.84,.09,50)),
 aurora=((.185,.055,292),(.38,.145,292),(.50,.105,168),'silver',(.86,.10,170)),
 copper=((.195,.022,42),(.36,.070,38),(.48,.070,185),'copper',(.83,.08,45)),
 turquoise=((.195,.020,55),(.46,.082,200),(.50,.135,45),'gold',(.86,.08,195)),
 lapis=((.170,.055,272),(.37,.175,267),(.49,.085,205),'gold',(.82,.08,270)),
 pearl=((.200,.032,215),(.36,.058,218),(.50,.13,2),'copper',(.86,.06,205)),
 ruby=((.160,.006,350),(.25,.012,350),(.45,.18,18),'copper',(.82,.09,10)),
 coralMintNight=((.190,.052,318),(.40,.140,345),(.53,.15,45),'copper',(.83,.10,50)),
 forest=((.190,.022,145),(.37,.058,132),(.50,.105,68),'copper',(.86,.08,120)),
 mauve=((.205,.018,305),(.45,.062,312),(.48,.135,350),'silver',(.84,.05,305)),
 glacierNight=((.215,.040,242),(.45,.092,235),(.38,.15,262),'silver',(.86,.07,230)),
 dunes=((.185,.048,275),(.455,.062,42),(.43,.145,276),'silver',(.86,.05,50)),
 amber=((.185,.022,100),(.41,.082,108),(.52,.125,62),'gold',(.86,.12,85)),
 silver=((.185,.010,255),(.33,.016,250),(.48,.045,240),'silver',(.86,.03,245)),
 saffron=((.190,.038,335),(.50,.120,60),(.40,.14,318),'gold',(.86,.10,70)),
 fig=((.185,.020,128),(.33,.095,335),(.48,.095,130),'gold',(.86,.08,130)),
 kohl=((.150,.014,268),(.285,.050,262),(.50,.115,42),'copper',(.84,.07,40)),
)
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
def darken(c,against,least):
    L,C,h=c
    while cr(hx(L,C,h),against)<least: L-=.004
    return hx(L,C,h)
def rows():
    for id,(pg,le,en,me,th) in LIGHT.items():
        L,C,h=pg; page=hx(*pg); deep=min(C*1.9+.012,.075)
        leather=hx(*le) if le[0]>.8 else darken(le,'#FFFFFF',6.4)
        acc=darken((min(le[0],.46),le[1],le[2]) if le[0]<.8 else (.44,.07,62),page,5.6)
        yield id,dict(background=page,paper=hx(min(.995,L+.022),C*.5,h),text=hx(.27,.045 if C>.004 else .015,th),muted=darken((.47,.04 if C>.004 else .018,th),hx(L-.05,C+.01,h),4.9),accent=acc,accentSoft=hx(L-.055,deep*.75,h),border=hx(L-.105,deep*.85,h),ornament=ON_PAPER[me],selected=hx(L-.075,deep,h),warning='#A3382B',leather=leather,enamel=hx(*en),metal=me)
    for id,(pg,le,en,me,ac) in DARK.items():
        L,C,h=pg
        yield id,dict(background=hx(*pg),paper=hx(L+.062,C*1.3,h),text=hx(.965,.012,ac[2]),muted=hx(.79,.03,h),accent=hx(*ac),accentSoft=hx(L+.13,C*1.6+.01,h),border=hx(L+.21,C*1.7+.012,h),ornament=FOIL[me],selected=hx(L+.185,C*1.8+.012,h),warning='#F2B18C',leather=darken(le,'#FFFFFF',6.4),enamel=hx(*en),metal=me)
if __name__=='__main__':
    f='/home/claude/quraani/src/features/quran-reader/theme.ts'; t=open(f).read()
    out=''
    for id,s in rows():
        q=lambda *ks:' '.join(f"{k}: '{s[k]}'," for k in ks)
        out+=f"  {id}: {{\n    {q('background','paper','text','muted')}\n    {q('accent','accentSoft','border','ornament')}\n    {q('selected','warning')}\n    {q('leather','enamel','metal')}\n  }},\n"
    i=t.index('const themeSeeds = {\n')+len('const themeSeeds = {\n'); j=t.index('} as const satisfies Record<string, ThemeSeed>'); t=t[:i]+out+t[j:]
    order=dict(l='light ivory manuscript apricot rose glacier mint jujube lavender dates sea coralMint cloud olive marble porcelain sand purple almond cedar ink'.split(),d='dark emerald garnet midnight saffron aurora copper turquoise lapis ruby andalus fig pearl coralMintNight forest glacierNight kohl mauve amber dunes silver'.split())
    assert len(order['l'])==21==len(order['d'])==len(LIGHT)+1==len(DARK)+1, (len(order['l']),len(LIGHT),len(order['d']),len(DARK))
    o="  { id: 'system', get label() { return t('themes.system'); }, dark: false },\n"+''.join(f"  {{ id: '{x}', get label() {{ return t('themes.{x}'); }}, dark: {'true' if k=='d' else 'false'} }},\n" for k in 'ld' for x in order[k])
    i=t.index('export const readerThemeOptions = [\n')+len('export const readerThemeOptions = [\n'); j=t.index('] as const satisfies readonly { id'); t=t[:i]+o+t[j:]
    open(f,'w').write(t)
