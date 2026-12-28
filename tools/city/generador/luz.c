// Calculo de luz de la avenida: trazado de caminos con Embree. Cada muestra guarda 6 grupos separados:
// 0 cielo, 1 poniente (brillo del oeste + rebote del sol bajo), 2 lamparas y ventanas, 3 pantallas LED, 4 rebote del sol de dia, 5 cercania (AO corto)
#include <embree4/rtcore.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
#include <stdio.h>
typedef struct{float x,y,z;}v3;
static inline v3 V(float x,float y,float z){v3 r={x,y,z};return r;}
static inline v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline v3 sub(v3 a,v3 b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline v3 mul(v3 a,float s){return V(a.x*s,a.y*s,a.z*s);}
static inline float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline v3 cross(v3 a,v3 b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline v3 norm(v3 a){float l=1.f/sqrtf(dot(a,a)+1e-30f);return mul(a,l);}
static inline uint32_t hsh(uint32_t x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
static inline float rnd(uint32_t*s){*s=*s*747796405u+2891336453u;uint32_t w=((*s>>((*s>>28)+4))^*s)*277803737u;w=(w>>22)^w;return (w>>8)*(1.f/16777216.f);}
static RTCDevice D;static RTCScene S;static int NQ;static const float*QV;static const float*QA,*QL,*QS;static const uint8_t*QF;
typedef struct{float p[3],d[3],I,cosIn,cosOut,rad;}Lamp; // cosOut<-1 => omni
static const Lamp*LP;static int NL;static v3 SD,SS;static float SDk,SSk;
static int*GC,*GI;static float gx0,gz0,gs;static int gw,gh;
#define MAXL 24
int escena(int nq,const float*qv,const float*alb,const float*lam,const float*scr,const uint8_t*fl,int nl,const Lamp*lp,const float*sun){
 if(S){rtcReleaseScene(S);S=0;} if(!D)D=rtcNewDevice("threads=2");
 S=rtcNewScene(D);NQ=nq;QV=qv;QA=alb;QL=lam;QS=scr;QF=fl;LP=lp;NL=nl;
 SD=norm(V(sun[0],sun[1],sun[2]));SDk=sun[3];SS=norm(V(sun[4],sun[5],sun[6]));SSk=sun[7];
 RTCGeometry g=rtcNewGeometry(D,RTC_GEOMETRY_TYPE_QUAD);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,qv,0,12,(size_t)nq*4);
 unsigned*ix=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT4,16,nq);
 for(int i=0;i<nq*4;i++)ix[i]=i;
 rtcSetGeometryBuildQuality(g,RTC_BUILD_QUALITY_HIGH);rtcCommitGeometry(g);rtcAttachGeometry(S,g);rtcReleaseGeometry(g);
 rtcSetSceneFlags(S,RTC_SCENE_FLAG_ROBUST);rtcCommitScene(S);
 // rejilla de lamparas cercanas (celdas de 8 m)
 free(GC);free(GI);gs=8;gx0=-140;gz0=-330;gw=36;gh=60;GC=calloc(gw*gh,4);GI=malloc(gw*gh*MAXL*4);
 for(int j=0;j<gh;j++)for(int i=0;i<gw;i++){float cx=gx0+(i+.5f)*gs,cz=gz0+(j+.5f)*gs;float bd[MAXL];int n=0;int*o=GI+(j*gw+i)*MAXL;
  for(int k=0;k<nl;k++){float dx=lp[k].p[0]-cx,dz=lp[k].p[2]-cz;float d2=(dx*dx+dz*dz+4)/(lp[k].I+1e-6f);if(dx*dx+dz*dz>34*34)continue;
   int q=n<MAXL?n:MAXL-1;if(n==MAXL&&bd[q]<=d2)continue;while(q>0&&bd[q-1]>d2){bd[q]=bd[q-1];o[q]=o[q-1];q--;}bd[q]=d2;o[q]=k;if(n<MAXL)n++;}
  GC[j*gw+i]=n;}
 return rtcGetDeviceError(D);}
static inline int occ(v3 p,v3 d,float t){struct RTCRay r;r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tnear=0;r.tfar=t;r.mask=-1;r.flags=0;r.time=0;rtcOccluded1(S,&r,0);return r.tfar<0;}
static inline int hit(v3 p,v3 d,float*t,v3*n,float*u,float*v){struct RTCRayHit r;r.ray.org_x=p.x;r.ray.org_y=p.y;r.ray.org_z=p.z;r.ray.dir_x=d.x;r.ray.dir_y=d.y;r.ray.dir_z=d.z;r.ray.tnear=0;r.ray.tfar=1e5f;r.ray.mask=-1;r.ray.flags=0;r.ray.time=0;r.hit.geomID=-1;r.hit.primID=-1;
 rtcIntersect1(S,&r,0);if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID)return -1;*t=r.ray.tfar;*n=norm(V(r.hit.Ng_x,r.hit.Ng_y,r.hit.Ng_z));if(u){*u=r.hit.u;*v=r.hit.v;}return r.hit.primID;}
static inline void onb(v3 n,v3*a,v3*b){float s=copysignf(1,n.z),q=-1.f/(s+n.z),c=n.x*n.y*q;*a=V(1+s*n.x*n.x*q,s*c,-s*n.x);*b=V(c,s+n.y*n.y*q,-n.y);}
static inline v3 cosdir(v3 n,float r1,float r2){v3 a,b;onb(n,&a,&b);float r=sqrtf(r1),p=6.2831853f*r2;return add(add(mul(a,r*cosf(p)),mul(b,r*sinf(p))),mul(n,sqrtf(fmaxf(0,1-r1))));}
static inline float lampE(const Lamp*l,v3 q,v3 n,uint32_t*s,float pdf){ // devuelve E/pi con sombra
 v3 lp=V(l->p[0]+(rnd(s)-.5f)*l->rad,l->p[1]+(rnd(s)-.5f)*l->rad*.3f,l->p[2]+(rnd(s)-.5f)*l->rad);v3 d=sub(lp,q);float d2=dot(d,d),dl=sqrtf(d2);d=mul(d,1/dl);float c=dot(n,d);if(c<=0)return 0;
 float k=1;if(l->cosOut>-1.f){float ca=-(d.x*l->d[0]+d.y*l->d[1]+d.z*l->d[2]);if(ca<=l->cosOut)return 0;k=(ca-l->cosOut)/(l->cosIn-l->cosOut);if(k>1)k=1;k=k*k*(3-2*k);}
 float e=l->I*k*c/(d2+.05f)*.31831f/pdf;if(e<1e-6f)return 0;return occ(q,d,dl-.02f)?0:e;}
static inline float lamps(v3 q,v3 n,uint32_t*s,int m){int i=(q.x-gx0)/gs,j=(q.z-gz0)/gs;if(i<0||j<0||i>=gw||j>=gh)return 0;int c=j*gw+i,k=GC[c];if(!k)return 0;const int*o=GI+c*MAXL;
 // peso por aporte sin sombra
 float w[MAXL],W=0;for(int a=0;a<k;a++){const Lamp*l=&LP[o[a]];v3 d=sub(V(l->p[0],l->p[1],l->p[2]),q);float d2=dot(d,d)+.05f;float cs=dot(n,d);float ww=cs>-.6f*l->rad?l->I/(d2):0;if(l->cosOut>-1.f){float il=1/sqrtf(d2);float ca=-(d.x*l->d[0]+d.y*l->d[1]+d.z*l->d[2])*il;if(ca<l->cosOut-.08f)ww=0;}w[a]=ww;W+=ww;}
 if(W<=0)return 0;float r=0;for(int t=0;t<m;t++){float x=rnd(s)*W;int a=0;while(a<k-1&&x>=w[a]){x-=w[a];a++;}if(w[a]<=0)continue;r+=lampE(&LP[o[a]],q,n,s,w[a]/W*m);}return r;}
static inline void sky(v3 d,float*L){ // 0 cielo, 1 poniente
 if(d.y<=0){L[0]=.12f;float w=fmaxf(0,-d.z);L[1]=d.z<0?.35f*w*w*w:0;return;}
 L[0]=.75f+.5f*d.y;float c=d.x*SS.x+d.z*SS.z;float l=sqrtf(d.x*d.x+d.z*d.z)+1e-6f;c/=l;float az=fmaxf(0,.5f+.5f*c);az=az*az*az;float el=expf(-d.y*3.2f);L[1]=az*el*2.2f+.10f*el;}
// muestras: pos,normal,e1,e2 (12 floats). out 6 floats
void hornea(int ns,const float*sm,int N,int bounces,float*out,int verbose){
 long done=0;
#pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<ns;i++){const float*q=sm+12*i;v3 p0=V(q[0],q[1],q[2]),n0=V(q[3],q[4],q[5]),e1=V(q[6],q[7],q[8]),e2=V(q[9],q[10],q[11]);uint32_t s=hsh(i*2654435761u+17);float A[6]={0,0,0,0,0,0};
  float o1=rnd(&s),o2=rnd(&s);int bad=0;
  for(int k=0;k<N;k++){float r1=fmodf((k+.5f)/N+o1,1.f),r2=fmodf(k*.61803398875f+o2,1.f);
   v3 p=add(add(p0,mul(e1,.06f+.94f*rnd(&s))),mul(e2,.06f+.94f*rnd(&s)));v3 n=n0;p=add(p,mul(n,.004f));float T=1;
   A[2]+=lamps(p,n,&s,1);
   v3 d=cosdir(n,r1,r2);
   for(int b=0;b<=bounces;b++){float t;v3 hn;int id=hit(p,d,&t,&hn,0,0);float L[2];
    if(b==0){A[5]+=id<0?1:(t>1.6f?1:t/1.6f);}
    if(id<0){sky(d,L);A[0]+=T*L[0];A[1]+=T*L[1];break;}
    float fc=dot(hn,d);int fr=fc<0;if(!fr)hn=mul(hn,-1);
    if(QF[id]&2){ // cara simple: si se ve por detras es interior -> negro
      if(!fr){if(b==0)bad++;break;}}
    if(fr||!(QF[id]&2)){A[2]+=T*QL[id];A[3]+=T*QS[id];}
    float a=QA[id];T*=a;if(T<.004f)break;
    v3 h=add(add(p,mul(d,t)),mul(hn,.004f));
    float c=dot(hn,SD);if(c>0&&SDk>0&&!occ(h,SD,1e4f))A[4]+=T*c*SDk;
    c=dot(hn,SS);if(c>0&&SSk>0&&!occ(h,SS,1e4f))A[1]+=T*c*SSk;
    A[2]+=T*lamps(h,hn,&s,1);
    if(b==bounces)break;
    p=h;d=cosdir(hn,rnd(&s),rnd(&s));}
  }
  float k=1.f/N;for(int c=0;c<6;c++)out[6*i+c]=A[c]*k;
  if(verbose){
#pragma omp atomic
   done++;
   if((done&262143)==0){printf("  %ldk/%dk\n",done/1000,ns/1000);fflush(stdout);}}
 }}
// vista rapida: rayo primario + luz por vertice interpolada (LV: 6 floats por vertice), color por quad
void vista(const float*cam,int W,int H,const float*LV,const float*col,const float*pesos,const float*tint,uint8_t*rgb,float expo){
 v3 e=V(cam[0],cam[1],cam[2]),f=norm(V(cam[3],cam[4],cam[5]));v3 r=norm(cross(f,V(0,1,0))),u=cross(r,f);float ty=cam[6],sh=cam[7];
#pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float C[3]={0,0,0};for(int a=0;a<2;a++){float px=(2*(x+.25f+.5f*a)/W-1)*ty*W/H,py=(1-2*(y+.25f+.5f*(a^1))/H)*ty+sh*ty;v3 d=norm(add(f,add(mul(r,px),mul(u,py))));
   float t,uu,vv;v3 n;int id=hit(e,d,&t,&n,&uu,&vv);float c[3];
   if(id<0){float L[2];sky(d,L);for(int k=0;k<3;k++)c[k]=L[0]*pesos[0]*tint[k]+L[1]*pesos[1]*tint[3+k];}
   else{const float*l=LV+24*id;float w0,w1,w2,w3; // quad embree: (0,1,3) y (2,3,1)
    if(uu+vv<=1){w0=1-uu-vv;w1=uu;w3=vv;w2=0;}else{float u2=1-uu,v2=1-vv;w2=1-u2-v2;w3=u2;w1=v2;w0=0;}
    float L[6];for(int k=0;k<6;k++)L[k]=w0*l[k]+w1*l[6+k]+w2*l[12+k]+w3*l[18+k];
    float sd=0,ss=0;if(dot(n,d)>0)n=mul(n,-1);v3 h=add(add(e,mul(d,t)),mul(n,.01f));float q=dot(n,SD);if(q>0&&pesos[4]>0&&!occ(h,SD,1e4f))sd=q*SDk;q=dot(n,SS);if(q>0&&pesos[1]>0&&!occ(h,SS,1e4f))ss=q*SSk;
    for(int k=0;k<3;k++){float E=L[0]*pesos[0]*tint[k]+(L[1]+ss*.0f)*pesos[1]*tint[3+k]+L[2]*pesos[2]*tint[6+k]+L[3]*pesos[3]*tint[9+k]+(L[4]+sd)*pesos[4]*tint[12+k];
     c[k]=col[3*id+k]*E+QL[id]*pesos[2]*tint[6+k]+QS[id]*pesos[3]*tint[9+k];}
    float fg=1-expf(-t*.0011f);for(int k=0;k<3;k++)c[k]=c[k]*(1-fg)+fg*(pesos[0]*tint[k]*.5f+pesos[1]*tint[3+k]*.35f);}
   for(int k=0;k<3;k++)C[k]+=.5f*c[k];}
  for(int k=0;k<3;k++){float v=C[k]*expo;v=(v*(2.51f*v+.03f))/(v*(2.43f*v+.59f)+.14f);v=v<0?0:v>1?1:v;rgb[3*(y*W+x)+k]=(uint8_t)(255*powf(v,1/2.2f)+.5f);}}
}

// segmentos a->b tapados por la geometria (1) o libres (0)
void tapados(int n,const float*a,const float*b,uint8_t*o){
#pragma omp parallel for schedule(static,512)
 for(int i=0;i<n;i++){v3 p=V(a[3*i],a[3*i+1],a[3*i+2]),q=V(b[3*i],b[3*i+1],b[3*i+2]);v3 d=sub(q,p);float l=sqrtf(dot(d,d));o[i]=occ(p,mul(d,1/l),l-.12f);}}
