// Small path tracer for earth buildings, lamps and water. Greyscale LIGHT LAYERS, so that a colour theme can tint each one:
// 0 amb sky  1 glow (bright horizon)  2 key (moon/sun)  3 lamp light on things  4 lamps seen directly  5 alpha (hit)
// 6 depth  7 world z  8 albedo  9-11 normal
// scene.bin: int32 nt, then nt * {float v[9]; int32 mat; int32 id; float emit}
// gcc -O3 -march=native -ffast-math -fopenmp pt.c -lm -o pt
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#include <float.h>
#define PI 3.14159265f
typedef struct{float x,y,z;}V;
static inline V v3(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}static inline V nrm(V a){return mul(a,1/sqrtf(dot(a,a)+1e-20f));}
static int ac_;static char**av_;
static float P(const char*k,float d){int l=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,l)&&av_[i][l]=='=')return atof(av_[i]+l+1);return d;}
static const char*S(const char*k,const char*d){int l=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,l)&&av_[i][l]=='=')return av_[i]+l+1;return d;}
static uint32_t HH(int x,int y,int z,uint32_t s){uint32_t h=s*374761393u+x*668265263u+y*2246822519u+z*3266489917u;h=(h^(h>>15))*2246822519u;h=(h^(h>>13))*3266489917u;return h^(h>>16);}
static inline float RR(int x,int y,int z,uint32_t s){return (HH(x,y,z,s)&0xffffff)/16777216.f;}
static float vn(float x,float y,float z,uint32_t s){int i=floorf(x),j=floorf(y),k=floorf(z);float u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 float r=0;for(int c=0;c<2;c++){float a=RR(i,j,k+c,s),b=RR(i+1,j,k+c,s),d=RR(i,j+1,k+c,s),e=RR(i+1,j+1,k+c,s);float q=a+(b-a)*u+(d-a)*v+(a-b-d+e)*u*v;r+=q*(c?w:1-w);}return r*2-1;}
static float fbm(float x,float y,float z,int o,uint32_t s){float a=.5,r=0;for(int k=0;k<o;k++){r+=a*vn(x,y,z,s+k*7);x=x*2.03f+11.3f;y=y*2.03f+3.7f;z=z*2.03f+5.1f;a*=.5f;}return r;}
static float sm(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
typedef struct{V a,e1,e2,n;int mat,id;float em;}T;
typedef struct{float lo[3],hi[3];int l,c;}B; // c>0 leaf: l first, c count ; else l = left child, right = l+1
static T*tr;static int nt;static B*bv;static int nb;static int*ix;static float*cn,*bb;
static void bnd(B*n,int a,int c){for(int k=0;k<3;k++){n->lo[k]=FLT_MAX;n->hi[k]=-FLT_MAX;}for(int i=a;i<a+c;i++){float*q=bb+6*ix[i];for(int k=0;k<3;k++){if(q[k]<n->lo[k])n->lo[k]=q[k];if(q[k+3]>n->hi[k])n->hi[k]=q[k+3];}}}
static float ar(const float*l,const float*h){float a=h[0]-l[0],b=h[1]-l[1],c=h[2]-l[2];return a*b+b*c+c*a;}
static void build(int ni,int a,int c,int d){B*n=bv+ni;bnd(n,a,c);n->l=a;n->c=c;if(c<=3||d>50)return;
 float lo[3]={FLT_MAX,FLT_MAX,FLT_MAX},hi[3]={-FLT_MAX,-FLT_MAX,-FLT_MAX};for(int i=a;i<a+c;i++)for(int k=0;k<3;k++){float q=cn[3*ix[i]+k];if(q<lo[k])lo[k]=q;if(q>hi[k])hi[k]=q;}
 float best=ar(n->lo,n->hi)*c;int bx=-1,bi=0;
 for(int k=0;k<3;k++){if(hi[k]-lo[k]<1e-6f)continue;enum{M=16};struct{float l[3],h[3];int c;}b[M];for(int i=0;i<M;i++){b[i].c=0;for(int q=0;q<3;q++){b[i].l[q]=FLT_MAX;b[i].h[q]=-FLT_MAX;}}
  float s=M/(hi[k]-lo[k])*.9999f;for(int i=a;i<a+c;i++){int t=(cn[3*ix[i]+k]-lo[k])*s;b[t].c++;float*q=bb+6*ix[i];for(int w=0;w<3;w++){if(q[w]<b[t].l[w])b[t].l[w]=q[w];if(q[w+3]>b[t].h[w])b[t].h[w]=q[w+3];}}
  float ra[M];int rc[M];float l[3]={FLT_MAX,FLT_MAX,FLT_MAX},h[3]={-FLT_MAX,-FLT_MAX,-FLT_MAX};int cc=0;
  for(int i=M-1;i>0;i--){cc+=b[i].c;for(int w=0;w<3;w++){if(b[i].l[w]<l[w])l[w]=b[i].l[w];if(b[i].h[w]>h[w])h[w]=b[i].h[w];}ra[i]=cc?ar(l,h):0;rc[i]=cc;}
  for(int w=0;w<3;w++){l[w]=FLT_MAX;h[w]=-FLT_MAX;}cc=0;
  for(int i=0;i<M-1;i++){cc+=b[i].c;for(int w=0;w<3;w++){if(b[i].l[w]<l[w])l[w]=b[i].l[w];if(b[i].h[w]>h[w])h[w]=b[i].h[w];}if(!cc||!rc[i+1])continue;float co=ar(l,h)*cc+ra[i+1]*rc[i+1];if(co<best){best=co;bx=k;bi=i;}}}
 if(bx<0)return;{enum{M=16};float s=M/(hi[bx]-lo[bx])*.9999f;int i=a,j=a+c-1;while(i<=j){int t=(cn[3*ix[i]+bx]-lo[bx])*s;if(t<=bi)i++;else{int q=ix[i];ix[i]=ix[j];ix[j]=q;j--;}}
  int m=i-a;if(!m||m==c)return;int L=nb;nb+=2;n->l=L;n->c=0;build(L,a,m,d+1);build(L+1,a+m,c-m,d+1);}}
static inline float box(const B*n,V o,V i,float tm){float a=(n->lo[0]-o.x)*i.x,b=(n->hi[0]-o.x)*i.x,c=(n->lo[1]-o.y)*i.y,d=(n->hi[1]-o.y)*i.y,e=(n->lo[2]-o.z)*i.z,f=(n->hi[2]-o.z)*i.z;
 float t0=fmaxf(fmaxf(fminf(a,b),fminf(c,d)),fmaxf(fminf(e,f),0)),t1=fminf(fminf(fmaxf(a,b),fmaxf(c,d)),fminf(fmaxf(e,f),tm));return t0<=t1?t0:FLT_MAX;}
static int hit(V o,V d,float tm,int any,float*to){V i=v3(1/(fabsf(d.x)<1e-9f?1e-9f:d.x),1/(fabsf(d.y)<1e-9f?1e-9f:d.y),1/(fabsf(d.z)<1e-9f?1e-9f:d.z));int st[80],sp=0,h=-1;float t=tm;int n=0;
 if(box(bv,o,i,t)==FLT_MAX)return -1;
 for(;;){B*q=bv+n;if(q->c){for(int k=q->l;k<q->l+q->c;k++){T*r=tr+ix[k];V p=cross(d,r->e2);float de=dot(r->e1,p);if(fabsf(de)<1e-12f)continue;float f=1/de;V s=sub(o,r->a);float u=dot(s,p)*f;if(u<0||u>1)continue;V w=cross(s,r->e1);float v=dot(d,w)*f;if(v<0||u+v>1)continue;float tt=dot(r->e2,w)*f;if(tt>1e-4f&&tt<t){t=tt;h=ix[k];if(any)return h;}}
   if(!sp)break;n=st[--sp];}
  else{float a=box(bv+q->l,o,i,t),b=box(bv+q->l+1,o,i,t);if(a==FLT_MAX&&b==FLT_MAX){if(!sp)break;n=st[--sp];}else if(b==FLT_MAX)n=q->l;else if(a==FLT_MAX)n=q->l+1;else if(a<b){st[sp++]=q->l+1;n=q->l;}else{st[sp++]=q->l;n=q->l+1;}}}
 *to=t;return h;}
typedef struct{uint32_t s;}Rn;static inline float rn(Rn*r){r->s=r->s*747796405u+2891336453u;uint32_t w=((r->s>>((r->s>>28)+4))^r->s)*277803737u;w=(w>>22)^w;return (w>>8)/16777216.f;}
static void basis(V n,V*a,V*b){*a=fabsf(n.z)<.99f?nrm(cross(v3(0,0,1),n)):v3(1,0,0);*b=cross(n,*a);}
static V cosd(V n,Rn*r){float u=rn(r),v=rn(r)*2*PI,q=sqrtf(u);V a,b;basis(n,&a,&b);return nrm(add(add(mul(a,q*cosf(v)),mul(b,q*sinf(v))),mul(n,sqrtf(1-u))));}
static float gaz,gwid,gel;static V sund;static float srad;static float wamp,wsc;
static float envA(V d){return d.z>0?.52f+.48f*d.z:.10f;}
static float envG(V d){float el=asinf(d.z<-1?-1:d.z>1?1:d.z);if(el<-.05f)return 0;float g=cosf(atan2f(d.y,d.x)-gaz);g=.5f+.5f*g;return powf(g,gwid)*expf(-fabsf(el)*gel)*3;}
// relief height of the wall face (metres), for bump and dark joints
static float wallh(float s,float z,float dd,uint32_t sd){float h=.020f*fbm(s*1.3f,z*1.3f,dd,3,sd)+.009f*fbm(s*7,z*7,dd*3,3,sd+4);
 float L=.82f,zz=z+.16f*fbm(s*.33f,z*.3f,dd,3,sd+8);float f=zz/L-floorf(zz/L);float j=fminf(f,1-f)*L;h-=.014f*expf(-j*j/(2*.026f*.026f))*sm(-.25f,.35f,fbm(s*.9f,z*.6f,dd,3,sd+9));
 int r=floorf(zz/L);float ps=1.9f,u=s/ps+(r&1)*.5f;float fu=(u-floorf(u)-.5f)*ps,fz=(f-.18f)*L;float q=fu*fu+fz*fz;int c=floorf(u);if(RR(c,r,3,sd)>.42f)h-=.07f*expf(-q/(2*.045f*.045f));return h;}
typedef struct{float al;V n;}M_;
static M_ shade(T*t,V p,V n,V d,float fp){M_ m;m.n=n;m.al=.3f;(void)d;int k=t->mat;uint32_t sd=17;
 if(k==0||k==5||k==10){V a,b;basis(n,&a,&b);if(fabsf(n.z)<.7f){float s=dot(p,a),z=p.z,dd=dot(p,n)*.3f;float e=.012f+fp*.5f;float h0=wallh(s,z,dd,sd),hs=wallh(s+e,z,dd,sd),hz_=wallh(s,z+e,dd,sd);
    float g=k==5?.35f:1;m.n=nrm(add(n,add(mul(a,-(hs-h0)/e*g),v3(0,0,-(hz_-h0)/e*g))));
    float st=fbm(s*2.2f,z*.22f,dd,3,sd+30),la=fbm(s*.35f,z*.35f,dd,3,sd+40);float hue=.33f*(1+.30f*la+.24f*st);hue*=1+fmaxf(-.6f,fminf(0,h0+.012f)*12);
    float hv=t->id?.74f+.62f*RR(t->id,5,9,3):1;hue*=hv;m.al=k==0?hue:k==10?hue*1.35f:.66f*(1+.12f*la+.14f*st);}
   else{float g=fbm(p.x*.9f,p.y*.9f,p.z,4,sd+50);m.al=.24f*(1+.5f*g);m.n=nrm(add(n,v3(.25f*fbm(p.x*2,p.y*2,1,3,sd+51),.25f*fbm(p.x*2,p.y*2,9,3,sd+52),0)));}}
 else if(k==1){float g=fbm(p.x*.12f,p.y*.12f,p.z*.12f,5,sd+60),q=fbm(p.x*1.4f,p.y*1.4f,p.z*1.4f,4,sd+61);m.al=.17f*(1+.6f*g+.5f*q);
   float e=.05f+fp;float a0=fbm(p.x*.8f,p.y*.8f,p.z*.8f,4,sd+62);V nn=v3((fbm((p.x+e)*.8f,p.y*.8f,p.z*.8f,4,sd+62)-a0)/e,(fbm(p.x*.8f,(p.y+e)*.8f,p.z*.8f,4,sd+62)-a0)/e,(fbm(p.x*.8f,p.y*.8f,(p.z+e)*.8f,4,sd+62)-a0)/e);
   m.n=nrm(sub(n,mul(sub(nn,mul(n,dot(nn,n))),.45f)));}
 else if(k==3)m.al=.025f;else if(k==4)m.al=.10f*(1+.5f*fbm(p.x*3,p.y*3,p.z*9,3,sd+70));
 else if(k==6)m.al=.075f*(1+.7f*fbm(p.x*1.3f,p.y*1.3f,p.z*1.3f,3,sd+80));
 else if(k==8){m.al=.26f*(1+.35f*fbm(p.x*9,p.y*9,p.z*9,3,sd+90));}
 else if(k==9){ // cut stone rim
   float g=fbm(p.x*5,p.y*5,p.z*5,5,sd+95),q=fbm(p.x*22,p.y*22,p.z*22,3,sd+96);m.al=.34f*(1+.45f*g+.22f*q);float e=.004f+fp*.5f;
   #define SH(X,Y,Z) (.016f*fbm((X)*6,(Y)*6,(Z)*6,4,sd+97)+.0035f*fbm((X)*30,(Y)*30,(Z)*30,2,sd+98))
   float a0=SH(p.x,p.y,p.z);V nn=v3((SH(p.x+e,p.y,p.z)-a0)/e,(SH(p.x,p.y+e,p.z)-a0)/e,(SH(p.x,p.y,p.z+e)-a0)/e);m.n=nrm(sub(n,sub(nn,mul(n,dot(nn,n)))));}
 else if(k==11){ // close earth wall: straw, trowel, hairline cracks
   V a,b;basis(n,&a,&b);float s=dot(p,a),z=dot(p,b);
   #define WL(S,Z) ({float zz=(Z)+.10f*fbm((S)*.5f,(Z)*.4f,3,3,sd+110);float f=zz/.95f-floorf(zz/.95f);float j=fminf(f,1-f)*.95f;expf(-j*j/(2*.016f*.016f))*sm(-.15f,.4f,fbm((S)*1.1f,(Z)*.8f,5,3,sd+111));})
   #define WH(S,Z) (.030f*fbm((S)*.55f,(Z)*.8f,2,3,sd+100)+.0075f*fbm((S)*2.4f+(Z)*.8f,(Z)*3.6f,2,3,sd+101)+.0030f*fbm((S)*11,(Z)*19,2,3,sd+102)+.0011f*fbm((S)*45,(Z)*70,2,2,sd+106)-.0035f*WL(S,Z))
   float e=.003f+fp*.5f,h0=WH(s,z);m.n=nrm(add(n,add(mul(a,-(WH(s+e,z)-h0)/e),mul(b,-(WH(s,z+e)-h0)/e))));m.al=.40f*(1+.20f*fbm(s*.5f,z*.5f,1,4,sd+104)+.13f*fbm(s*9,z*14,1,4,sd+105));}
 if(m.al<.01f)m.al=.01f;if(m.al>.9f)m.al=.9f;return m;}
static V watern(V p){float a=0,b=0;float am=wamp;float fr=wsc;for(int o=0;o<5;o++){float e=.02f/fr;float n0=vn(p.x*fr*.55f+o*7,p.y*fr,o*3.1f,77+o),n1=vn((p.x+e)*fr*.55f+o*7,p.y*fr,o*3.1f,77+o),n2=vn(p.x*fr*.55f+o*7,(p.y+e)*fr,o*3.1f,77+o);a+=(n1-n0)/e*am;b+=(n2-n0)/e*am;fr*=1.9f;am*=.42f;}return nrm(v3(-a,-b,1));}
int main(int ac,char**av){ac_=ac;av_=av;FILE*f=fopen(S("scene",""),"rb");if(!f)return 1;if(fread(&nt,4,1,f)!=1)return 1;
 typedef struct{float v[9];int m,id;float em;}In;In*in=malloc(sizeof(In)*(long)nt);if(fread(in,sizeof(In),nt,f)!=(size_t)nt)return 1;fclose(f);
 tr=malloc(sizeof(T)*(long)nt);ix=malloc(4l*nt);cn=malloc(12l*nt);bb=malloc(24l*nt);int nl=0;int*li=malloc(4l*nt);float*la=malloc(4l*nt);float tot=0;
 for(int i=0;i<nt;i++){float*q=in[i].v;tr[i].a=v3(q[0],q[1],q[2]);tr[i].e1=v3(q[3]-q[0],q[4]-q[1],q[5]-q[2]);tr[i].e2=v3(q[6]-q[0],q[7]-q[1],q[8]-q[2]);V n=cross(tr[i].e1,tr[i].e2);float A=.5f*sqrtf(dot(n,n));tr[i].n=nrm(n);tr[i].mat=in[i].m;tr[i].id=in[i].id;tr[i].em=in[i].em;ix[i]=i;
  for(int k=0;k<3;k++){float a=q[k],b=q[3+k],c=q[6+k];bb[6*i+k]=fminf(a,fminf(b,c));bb[6*i+3+k]=fmaxf(a,fmaxf(b,c));cn[3*i+k]=(a+b+c)/3;}
  if(in[i].em>0){li[nl]=i;tot+=A*in[i].em;la[nl++]=A*in[i].em;}}
 free(in);bv=malloc(sizeof(B)*2l*nt+64);nb=1;build(0,0,nt,0);
 float*cdf=malloc(4l*(nl+1));cdf[0]=0;for(int i=0;i<nl;i++)cdf[i+1]=cdf[i]+la[i]/(tot>0?tot:1);
 int W=P("w",390),H=P("h",844),spp=P("spp",16),bmax=P("bounce",3);float fov=P("fov",20)*PI/180;V eye=v3(P("cx",0),P("cy",-200),P("cz",40)),at=v3(P("tx",0),P("ty",0),P("tz",20));
 float ap=P("ap",0),fd=P("fd",0);gaz=P("gaz",90)*PI/180;gwid=P("gw",3);gel=P("gel",3);float sa=P("saz",200)*PI/180,se=P("sel",35)*PI/180;srad=P("srad",1)*PI/180;sund=v3(cosf(sa)*cosf(se),sinf(sa)*cosf(se),sinf(se));wamp=P("wamp",.010);wsc=P("wsc",3);
 int ox0=P("x0",0),oy0=P("y0",0);float shy=P("oy",0),shx=P("ox",0);int ris=P("ris",12);
 V fw=nrm(sub(at,eye)),rt=nrm(cross(fw,v3(0,0,1))),up=cross(rt,fw);float k=2*tanf(fov/2)/H;if(fd<=0)fd=sqrtf(dot(sub(at,eye),sub(at,eye)));
 fprintf(stderr,"%d tris %d nodes %d lights\n",nt,nb,nl);
 enum{C=12};float*o=calloc((long)W*H*C,4);
 #pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float A[C]={0};Rn r={HH(i+ox0,j+oy0,7,1)};float r0=RR(i,j,1,5),r1=RR(i,j,2,5);
  for(int s=0;s<spp;s++){float jx=fmodf((s+.5f)*.75487767f+r0,1),jy=fmodf((s+.5f)*.56984029f+r1,1);
   float px=(i+jx-W*.5f)*k+shx*k*H,py=(H*.5f-j-jy)*k+shy*k*H;V d=add(fw,add(mul(rt,px),mul(up,py)));V oo=eye;
   if(ap>0){V fp=add(eye,mul(d,fd));float a=rn(&r)*2*PI,q=sqrtf(rn(&r))*ap;oo=add(eye,add(mul(rt,q*cosf(a)),mul(up,q*sinf(a))));d=sub(fp,oo);}d=nrm(d);
   float th=1;float dist=0;int spec=1;float fa=0,fg=0,fk=0,fw_=0;
   for(int b=0;b<=bmax;b++){float t;int h=hit(oo,d,1e6,0,&t);
    if(h<0){float mx=1;(void)mx;if(b==0)break;fa+=th*envA(d);fg+=th*envG(d);break;}
    T*q=tr+h;V p=add(oo,mul(d,t));V n=q->n;if(dot(n,d)>0)n=mul(n,-1);dist+=t;
    if(b==0){A[5]+=1;A[6]+=t;A[7]+=p.z;}
    if(q->mat==2||q->em>0){if(b==0){A[4]+=q->em;}else if(spec)fw_+=th*q->em;break;}
    if(q->mat==7){V wn=watern(p);if(b==0){A[8]+=.02f;A[9]+=0;A[10]+=0;A[11]+=1;}float c=-dot(wn,d);if(c<0)c=.01f;float F=.02f+.98f*powf(1-c,5);V rd=sub(d,mul(wn,2*dot(wn,d)));if(rd.z<.002f)rd.z=.002f;rd=nrm(rd);fa+=th*(1-F)*.010f;th*=F;d=rd;oo=add(p,v3(0,0,1e-3f));spec=1;if(b==bmax)break;continue;}
    float fp=dist*k;M_ m=shade(q,p,n,d,fp);V sn=m.n;if(dot(sn,n)<.05f)sn=n;if(b==0){A[8]+=m.al;A[9]+=sn.x;A[10]+=sn.y;A[11]+=sn.z;}
    th*=m.al;V po=add(p,mul(n,2e-3f+fp*.02f));
    // moon / sun
    {V u,v;basis(sund,&u,&v);float a=rn(&r)*2*PI,w=sqrtf(rn(&r))*srad;V l=nrm(add(sund,add(mul(u,w*cosf(a)),mul(v,w*sinf(a)))));float nd=dot(sn,l);if(nd>0&&dot(n,l)>0){float tt;if(hit(po,l,1e6,1,&tt)<0)fk+=th*nd;}}
    // lamps: resampled importance over the emitters
    if(nl){float ws=0,wb=0;V lb=n;float db=0;for(int c=0;c<ris;c++){float u=rn(&r);int lo=0,hi=nl;while(hi-lo>1){int mm=(lo+hi)/2;if(cdf[mm]<=u)lo=mm;else hi=mm;}T*e=tr+li[lo];float a=rn(&r),bq=rn(&r);if(a+bq>1){a=1-a;bq=1-bq;}V lp=add(e->a,add(mul(e->e1,a),mul(e->e2,bq)));V l=sub(lp,po);float d2=dot(l,l),dl=sqrtf(d2);l=mul(l,1/dl);float c1=dot(sn,l),c2=fabsf(dot(e->n,l));if(c1<=0||dot(n,l)<=0)continue;float w=c1*c2/(d2+1e-3f)*tot/PI;ws+=w;if(rn(&r)*ws<w){wb=w;lb=l;db=dl;}}
      if(wb>0){float tt;if(hit(po,lb,db*.9995f-1e-3f,1,&tt)<0||tr[0].mat<0)fw_+=fminf(th*ws/ris,30);}}
    spec=0;if(b==bmax)break;
    if(b>0){float pc=fminf(.95f,m.al+.25f);if(rn(&r)>pc)break;th/=pc;}
    d=cosd(sn,&r);if(dot(d,n)<=0)d=cosd(n,&r);oo=po;}
   A[0]+=fa;A[1]+=fg;A[2]+=fk;A[3]+=fw_;}
  float*O=o+((long)j*W+i)*C;for(int c=0;c<C;c++)O[c]=A[c]/spp;}
 f=fopen(S("out","v.f32"),"wb");fwrite(o,4,(long)W*H*C,f);fclose(f);return 0;}
