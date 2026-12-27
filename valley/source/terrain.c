// Mountain building by the stream-power law (uplift against river incision, FastScape implicit solver),
// then refined at 4x resolution so gullies and aretes are carved, not noised. Writes float32 heights in metres.
// gcc -O3 -march=native -fopenmp terrain.c -lm -o terrain ; ./terrain out.f32 seed
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
static uint32_t H(int x,int y,uint32_t s){uint32_t h=s*374761393u+x*668265263u+y*2246822519u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float R(int x,int y,uint32_t s){return (H(x,y,s)&0xffffff)/16777216.f;}
static float vn(float x,float y,uint32_t s){int i=floorf(x),j=floorf(y);float u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 float a=R(i,j,s),b=R(i+1,j,s),c=R(i,j+1,s),d=R(i+1,j+1,s);return (a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1;}
static float fbm(float x,float y,int o,uint32_t s){float a=.5,r=0;for(int k=0;k<o;k++){r+=a*vn(x,y,s+k*7);float X=1.6f*x+1.2f*y;y=-1.2f*x+1.6f*y;x=X;a*=.5;}return r;}
static float smooth(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}

typedef struct{int n;float dx;float*h,*u;int*rec,*st,*nd,*don;float*area,*dl;float ac;}G;
static const int DX[8]={1,1,0,-1,-1,-1,0,1},DY[8]={0,1,1,1,0,-1,-1,-1};
static void erode(G*g,int it,float dt,float K,float m,float sc,float kd){
 int n=g->n,N=n*n;float dx=g->dx;float*h=g->h;
 for(int t=0;t<it;t++){
  #pragma omp parallel for schedule(static)
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){int c=j*n+i;g->rec[c]=c;g->dl[c]=dx;
   if(j==0||j==n-1||i==0||i==n-1)continue; // base level: the edges, where the rivers leave
   float best=0;for(int k=0;k<8;k++){int a=i+DX[k],b=j+DY[k];if(a<0||b<0||a>=n||b>=n)continue;float l=(k&1)?dx*1.41421f:dx;
     float s=(h[c]-h[b*n+a])/l*(.72f+.56f*R(c,k,t+991));if(s>best){best=s;g->rec[c]=b*n+a;g->dl[c]=l;}}}
  // stack order by donors
  int*cnt=g->nd;memset(cnt,0,(N+1)*sizeof(int));
  for(int c=0;c<N;c++)if(g->rec[c]!=c)cnt[g->rec[c]+1]++;
  for(int c=0;c<N;c++)cnt[c+1]+=cnt[c];
  int*fill=malloc(N*sizeof(int));memcpy(fill,cnt,N*sizeof(int));
  for(int c=0;c<N;c++)if(g->rec[c]!=c)g->don[fill[g->rec[c]]++]=c;
  free(fill);
  int sp=0;for(int c=0;c<N;c++)if(g->rec[c]==c)g->st[sp++]=c;
  for(int q=0;q<sp;q++){int c=g->st[q];for(int k=cnt[c];k<cnt[c+1];k++)g->st[sp++]=g->don[k];}
  float ca=dx*dx;
  #pragma omp parallel for
  for(int c=0;c<N;c++)g->area[c]=ca;
  for(int q=sp-1;q>=0;q--){int c=g->st[q];if(g->rec[c]!=c)g->area[g->rec[c]]+=g->area[c];}
  #pragma omp parallel for
  for(int c=0;c<N;c++){int i=c%n,j=c/n;if(j&&j<n-1&&i&&i<n-1)h[c]+=g->u[c]*dt;}
  for(int q=0;q<sp;q++){int c=g->st[q],r=g->rec[c];if(r==c)continue;
    float A=g->area[c]-g->ac;float f=A>0?K*dt*powf(A,m)/g->dl[c]:0;h[c]=(h[c]+f*h[r])/(1+f);
    float mx=h[r]+sc*g->dl[c];if(h[c]>mx)h[c]=mx+(h[c]-mx)*.35f;}
  if(kd>0){ // hillslope creep
   float*b=g->area;
   #pragma omp parallel for
   for(int j=1;j<n-1;j++)for(int i=1;i<n-1;i++){int c=j*n+i;b[c]=h[c]+kd*(h[c-1]+h[c+1]+h[c-n]+h[c+n]-4*h[c]);}
   #pragma omp parallel for
   for(int j=1;j<n-1;j++)for(int i=1;i<n-1;i++)h[j*n+i]=b[j*n+i];}
 }}
static G mk(int n,float dx){G g;int N=n*n;g.n=n;g.dx=dx;g.h=malloc(4l*N);g.u=malloc(4l*N);g.ac=0;g.rec=malloc(4l*N);g.st=malloc(4l*N);g.nd=malloc(4l*(N+1));g.don=malloc(4l*N);g.area=malloc(4l*N);g.dl=malloc(4l*N);return g;}
static float cub(float a,float b,float c,float d,float t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
int main(int ac,char**av){
 uint32_t seed=ac>2?atoi(av[2]):3;int n=768;float L=30720;G g=mk(n,L/n);
 for(int j=0;j<n;j++)for(int i=0;i<n;i++){float x=i/(float)n,y=j/(float)n;
  float w=fbm(x*3,y*3,4,seed+50)*.10f;
  // a long range across the far half, higher to the left of centre, foothills before it, an open valley to the viewer
  float d=y+w-.62f-.05f*sinf(x*5);
  float range=expf(-d*d/(2*.13f*.13f));
  float mass=.72f+.45f*expf(-((x-.42f)*(x-.42f))/(2*.11f*.11f))+.30f*fbm(x*5+9,y*5,4,seed+9);
  float foot=.26f*smooth(.02f,.45f,y)*(1-.75f*expf(-((x+w*.8f-.52f)*(x+w*.8f-.52f))/(2*.07f*.07f)));
  float back=0;
  float u=range*mass+foot+back*.4f;u=u<.02f?.02f:u;
  g.u[j*n+i]=u*1.6e-3f;g.h[j*n+i]=20*fbm(x*20,y*20,5,seed)+R(i,j,seed)*2+y*150;}
 g.ac=6e4f;erode(&g,360,2.0e4f,1.5e-5f,.44f,.86f,.05f);
 int f=4,M=n*f;G q=mk(M,L/M);
 #pragma omp parallel for schedule(static)
 for(int j=0;j<M;j++)for(int i=0;i<M;i++){float x=(i+.5f)/f-.5f,y=(j+.5f)/f-.5f;int a=floorf(x),b=floorf(y);float u=x-a,v=y-b,r[4];
  for(int k=-1;k<3;k++){int yy=b+k;yy=yy<0?0:yy>=n?n-1:yy;float p[4];for(int l=-1;l<3;l++){int xx=a+l;xx=xx<0?0:xx>=n?n-1:xx;p[l+1]=g.h[yy*n+xx];}r[k+1]=cub(p[0],p[1],p[2],p[3],u);}
  float h=cub(r[0],r[1],r[2],r[3],v);
  float hi=smooth(200,1800,h);
  float rd=1-fabsf(vn(x*.42f,y*.42f,seed+77));float rd2=1-fabsf(vn(x*1.1f+5,y*1.1f,seed+78));
  q.h[j*M+i]=h+(26*(rd-.6f)+11*(rd2-.6f)+9*fbm(x*.9f,y*.9f,5,seed+31))*(.25f+.9f*hi);
  int ui=(j/f)*n+i/f;q.u[j*M+i]=g.u[ui];}
 q.ac=2.2e3f;erode(&q,18,2.2e3f,1.5e-5f,.44f,1.25f,.05f);
 float mn=1e9,mx=-1e9;for(int c=0;c<M*M;c++){if(q.h[c]<mn)mn=q.h[c];if(q.h[c]>mx)mx=q.h[c];}
 fprintf(stderr,"n %d min %.0f max %.0f m\n",M,mn,mx);
 FILE*o=fopen(av[1],"wb");fwrite(q.h,4,(long)M*M,o);fclose(o);return 0;}
