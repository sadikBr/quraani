// Landscape light renderer. Ray-marches a heightfield and writes LIGHT LAYERS (float32), not colours:
// 0 amb  sky light on the ground (16-azimuth horizon map)   1 glow light from the bright part of the horizon
// 2 key  direct sun/moon with soft shadow                   3 haze far air (0..1)   4 mist valley fog (0..1)
// 5 sky  how much of the pixel is sky (after the air)       6 snow   7 log depth
// gcc -O3 -march=native -ffast-math -fopenmp march.c -lm -o march ;  ./march key=value ...
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#define PI 3.14159265f
#define NA 16
static int ac_;static char**av_;
static float P(const char*k,float d){int l=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,l)&&av_[i][l]=='=')return atof(av_[i]+l+1);return d;}
static const char*S(const char*k,const char*d){int l=strlen(k);for(int i=1;i<ac_;i++)if(!strncmp(av_[i],k,l)&&av_[i][l]=='=')return av_[i]+l+1;return d;}
static uint32_t HH(int x,int y,uint32_t s){uint32_t h=s*374761393u+x*668265263u+y*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float R(int x,int y,uint32_t s){return (HH(x,y,s)&0xffffff)/16777216.f;}
static float vn(float x,float y,uint32_t s){int i=floorf(x),j=floorf(y);float u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 float a=R(i,j,s),b=R(i+1,j,s),c=R(i,j+1,s),d=R(i+1,j+1,s);return (a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1;}
static float fbm(float x,float y,int o,uint32_t s){float a=.5,r=0;for(int k=0;k<o;k++){r+=a*vn(x,y,s+k*7);float X=1.6f*x+1.2f*y;y=-1.2f*x+1.6f*y;x=X;a*=.5;}return r;}
static float v3n(float x,float y,float z,uint32_t s){int k=floorf(z);float w=z-k;w=w*w*(3-2*w);return vn(x,y,s+k*131)*(1-w)+vn(x,y,s+(k+1)*131)*w;}
static float fbm3(float x,float y,float z,int o,uint32_t s){float a=.5,r=0;for(int k=0;k<o;k++){r+=a*v3n(x,y,z,s+k*7);float X=1.6f*x+1.2f*y;y=-1.2f*x+1.6f*y+3;x=X;z=z*2.03f+5;a*=.5;}return r;}
static float sm(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static int N;static float DX,INV,*h,*nx,*ny;static uint8_t*hz;static int HN;static float HI_;
static inline float hb(const float*a,float x,float y){float u=x*INV-.5f,v=y*INV-.5f;int i=(int)floorf(u),j=(int)floorf(v);if(i<0||j<0||i>=N-1||j>=N-1){i=i<0?0:i>N-2?N-2:i;j=j<0?0:j>N-2?N-2:j;u=u<0?0:u>N-1?N-1:u;v=v<0?0:v>N-1?N-1:v;}
 u-=i;v-=j;const float*p=a+(long)j*N+i;return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[N]*(1-u)+p[N+1]*u)*v;}
static float L_;static float maxh;
static inline int in(float x,float y){return x>0&&y>0&&x<L_&&y<L_;}
static float march(float ox,float oy,float oz,float dx,float dy,float dz,float t,float tmax,float pix){
 float pt=t,pd=0;int first=1;
 while(t<tmax){float x=ox+dx*t,y=oy+dy*t,z=oz+dz*t;if(z>maxh&&dz>=0)return -1;
  if(!in(x,y)){if((x<=0&&dx<=0)||(y<=0&&dy<=0)||(x>=L_&&dx>=0)||(y>=L_&&dy>=0))return -1;t+=60;first=1;continue;}
  float d=z-hb(h,x,y);
  if(d<0){if(first)return t;float a=pt,b=t;for(int k=0;k<9;k++){float m=.5f*(a+b);if(oz+dz*m-hb(h,ox+dx*m,oy+dy*m)<0)b=m;else a=m;}return .5f*(a+b);}
  pt=t;pd=d;first=0;float st=d*.42f,mn=pix*t*.6f+DX*.10f;t+=st>mn?st:mn;}
 (void)pd;return -1;}
int main(int ac,char**av){ac_=ac;av_=av;
 N=P("n",3072);L_=P("L",30720);DX=L_/N;INV=1/DX;long NN=(long)N*N;float zs=P("zs",1);
 h=malloc(4*NN);FILE*f=fopen(S("dem",""),"rb");if(!f||fread(h,4,NN,f)!=NN)return 1;fclose(f);
 for(long c=0;c<NN;c++){h[c]*=zs;if(h[c]>maxh)maxh=h[c];}
 nx=malloc(4*NN);ny=malloc(4*NN);
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){int a=i?i-1:0,b=i<N-1?i+1:i,c=j?j-1:0,d=j<N-1?j+1:j;nx[(long)j*N+i]=(h[(long)j*N+b]-h[(long)j*N+a])/((b-a)*DX);ny[(long)j*N+i]=(h[(long)d*N+i]-h[(long)c*N+i])/((d-c)*DX);}
 // horizon map
 HN=N/3;HI_=HN/L_;hz=malloc((long)HN*HN*NA);
 char cf[512];snprintf(cf,512,"%s.hz%.2f",S("dem",""),zs);FILE*cc=fopen(cf,"rb");int have=0;if(cc){have=fread(hz,1,(long)HN*HN*NA,cc)==(size_t)HN*HN*NA;fclose(cc);}
 if(!have)
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<HN;j++)for(int i=0;i<HN;i++){float x=(i+.5f)/HI_,y=(j+.5f)/HI_,z=hb(h,x,y)+4;
  for(int a=0;a<NA;a++){float ca=cosf(a*2*PI/NA),sa=sinf(a*2*PI/NA),m=0;for(float t=DX*2;t<9000;t*=1.17f){float X=x+ca*t,Y=y+sa*t;if(!in(X,Y))break;float e=(hb(h,X,Y)-z)/t;if(e>m)m=e;}
   hz[((long)j*HN+i)*NA+a]=(uint8_t)(atanf(m)/(PI/2)*255);}}
 if(!have){cc=fopen(cf,"wb");fwrite(hz,1,(long)HN*HN*NA,cc);fclose(cc);}
 int W=P("w",390),Hh=P("h",844),spp=P("spp",4);float cx=P("cx",.5)*L_,cy=P("cy",.05)*L_,cz=P("cz",1200),yaw=P("yaw",90)*PI/180,pit=P("pitch",0)*PI/180,fov=P("fov",30)*PI/180;
 float x0=P("ox",0),y0=P("oy",0); // lens shift, in picture heights
 if(P("above",0)>0)cz=hb(h,cx,cy)+P("above",0);
 float sa=P("saz",90)*PI/180,se=P("sel",4)*PI/180,sr=P("srad",.6)*PI/180;
 float ga=P("gaz",90)*PI/180,gw=P("gw",1.6);
 float hd=P("haze",1.1e-5),hh=P("hazeh",2600),mt=P("mist",600),md=P("mistd",1.2e-3),mn=P("mistn",260),mf=P("mistf",90),ms=P("mists",1700);
 float ss0=P("ss0",44),ss1=P("ss1",62);float snow=P("snow",2300),veg=P("veg",1300);uint32_t sd=P("seed",5);
 float fx=cosf(yaw)*cosf(pit),fy=sinf(yaw)*cosf(pit),fz=sinf(pit),rx=sinf(yaw),ry=-cosf(yaw),ux=ry*fz,uy=-rx*fz,uz=rx*fy-ry*fx;ux=-(-ry*fz);uy=-(rx*fz);uz=(rx*fy*0+cosf(pit));
 {float a=cosf(yaw),b=sinf(yaw);ux=-a*sinf(pit);uy=-b*sinf(pit);uz=cosf(pit);}
 float k=2*tanf(fov/2)/Hh,pix=k;
 int C=8;float*o=calloc((long)W*Hh*C,4);
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<Hh;j++)for(int i=0;i<W;i++){float ac8[8]={0};
  for(int s=0;s<spp;s++){
   float jx=fmodf((s+.5f)*.7548777f+R(i,j,1),1),jy=fmodf((s+.5f)*.5698403f+R(i,j,2),1);
   float px=(i+jx-W*.5f)*k+x0*k*Hh,py=(Hh*.5f-j-jy)*k+y0*k*Hh;
   float dx=fx+rx*px+ux*py,dy=fy+ry*px+uy*py,dz=fz+uz*py,l=1/sqrtf(dx*dx+dy*dy+dz*dz);dx*=l;dy*=l;dz*=l;
   float t=march(cx,cy,cz,dx,dy,dz,P("near",20),70000,pix*l);
   float T=t<0?70000:t;
   // air: far haze (exponential in height) and valley mist (noise-lifted top)
   float od=0,om=0;int ns=40;float prev=0,jj=R(i*3+s,j*7,9);
   for(int q=0;q<ns;q++){float u=(q+jj)/ns;float tt=T*u*u;float x=cx+dx*tt,y=cy+dy*tt,z=cz+dz*tt;float dt=T*(((q+1.f)/ns)*((q+1.f)/ns)-(q/(float)ns)*(q/(float)ns));
     od+=dt*hd*expf(-(z>0?z:0)/hh);
     float top=mt+mn*fbm(x/ms,y/ms,4,sd+3)*2;float e=(top-z)/mf;float dn=e>4?1:e<-6?0:1/(1+expf(-e*1.7f));if(dn>1e-3f){float c=.55f+.9f*(fbm(x/420,y/420+z/300,4,sd+4)+.35f);om+=dt*md*dn*(c>.05f?c:.05f);}}
   (void)prev;float Th=expf(-od),Tm=expf(-om);
   ac8[3]+=(1-Th);ac8[4]+=(1-Tm)*(.35f+.65f*Th);
   if(t<0){ac8[5]+=Th*Tm;ac8[7]+=logf(70000);continue;}
   float x=cx+dx*t,y=cy+dy*t,z=cz+dz*t,a=hb(nx,x,y),b=hb(ny,x,y);
   // detail normal that fades with the footprint
   float fp=pix*t,bm=0;{float w1=1/(1+fp/6),w2=1/(1+fp/1.5f);float e=1.5f;
     #define D(X,Y) (w1*7*fbm((X)/34,(Y)/34,3,sd+11)+w2*1.6f*fbm((X)/7,(Y)/7,3,sd+12))
     float d0=D(x,y);a+=(D(x+e,y)-d0)/e;b+=(D(x,y+e)-d0)/e;bm=d0;}
   float nl=1/sqrtf(a*a+b*b+1),n0=-a*nl,n1=-b*nl,n2=nl;
   float slope=acosf(n2)*180/PI,na=fbm3(x/900,y/900,z/900,4,sd+21),nb=fbm3(x/95,y/95,z/95,4,sd+22);
   float sn=sm(-160,260,z-snow-na*500-nb*160)*(1-sm(ss0,ss1,slope+nb*18-na*8));
   sn=sn*(.92f+.08f*nb);if(sn<0)sn=0;
   float strata=fbm(z/46+na*1.5f,x/2600,3,sd+23)*.5f+.5f;
   float rock=.13f+.10f*strata+.05f*nb,gr=.055f+.045f*(nb+.5f);
   float vg=(1-sm(veg-300,veg+500,z-na*500))*(1-sm(30,44,slope+nb*10));
   float al=rock+(gr-rock)*vg;al=al+(.86f-al)*sn;
   // sky light by azimuth sector above the local horizon
   float u=x*HI_-.5f,v=y*HI_-.5f;int I=u<0?0:u>HN-2?HN-2:u,J=v<0?0:v>HN-2?HN-2:v;u-=I;v-=J;u=u<0?0:u>1?1:u;v=v<0?0:v>1?1:v;
   uint8_t*p=hz+((long)J*HN+I)*NA,*q=p+(long)HN*NA;float am=0,gl=0;
   for(int A=0;A<NA;A++){float ho=((p[A]*(1-u)+p[A+NA]*u)*(1-v)+(q[A]*(1-u)+q[A+NA]*u)*v)/255*PI/2;float az=A*2*PI/NA,ca=cosf(az),s_=sinf(az);
     float g=cosf(az-ga);g=powf(.5f+.5f*g,gw*2);
     for(int e=0;e<4;e++){float el=ho+(PI/2-ho)*(e+.5f)/4,ce=cosf(el),se_=sinf(el);float nd=n0*ca*ce+n1*s_*ce+n2*se_;if(nd<0)continue;float w=nd*ce*(PI/2-ho)/4*(2*PI/NA)/PI;am+=w*(.55f+.45f*se_);gl+=w*g*expf(-el*2.6f)*2.2f;}}
   float ky=0;{float r1=R(i*5+s,j,31)*2-1,r2=R(i,j*5+s,32)*2-1;float aa=sa+r1*sr,ee=se+r2*sr;float lx=cosf(aa)*cosf(ee),ly=sinf(aa)*cosf(ee),lz=sinf(ee);float nd=n0*lx+n1*ly+n2*lz;
     if(nd>0){float o_=3+fp*1.5f;if(march(x+n0*o_,y+n1*o_,z+n2*o_,lx,ly,lz,o_,26000,.004f)<0)ky=nd;}}
   float ao=1+bm*.035f;ao=ao<.6f?.6f:ao>1.3f?1.3f:ao;
   float TT=Th*Tm;ac8[0]+=TT*al*am*ao;ac8[1]+=TT*al*gl*ao;ac8[2]+=TT*al*ky*ao;ac8[6]+=TT*sn;ac8[7]+=logf(t);
  }
  for(int c=0;c<C;c++)o[((long)j*W+i)*C+c]=ac8[c]/spp;}
 f=fopen(S("out","o.f32"),"wb");fwrite(o,4,(long)W*Hh*C,f);fclose(f);fprintf(stderr,"cam z %.0f ground %.0f max %.0f\n",cz,hb(h,cx,cy),maxh);return 0;}
