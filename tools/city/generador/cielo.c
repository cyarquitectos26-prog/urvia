// Cielo de la costa de Lima: atmosfera por dispersion simple + nubes volumetricas. cielo modo ancho alto salida.raw
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
typedef struct{float x,y,z;}v3;
static inline v3 V(float x,float y,float z){v3 r={x,y,z};return r;}
static inline v3 ad(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline v3 mu(v3 a,float s){return V(a.x*s,a.y*s,a.z*s);} static inline v3 mm(v3 a,v3 b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dt(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline v3 nm(v3 a){return mu(a,1/sqrtf(dt(a,a)+1e-20f));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);} static inline float mx(float a,float b,float t){return a+(b-a)*t;}
static inline v3 ex(v3 a){return V(expf(-a.x),expf(-a.y),expf(-a.z));}
static uint32_t h3(int x,int y,int z,int s){uint32_t h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float r3(int x,int y,int z,int s){return (h3(x,y,z,s)&0xffffff)/16777216.f;}
#define NV 128
static float*NA,*NB; // base (perlin-worley) y detalle
static float perlin(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float fx=x-i,fy=y-j,fz=z-k;float r=0;for(int c=0;c<8;c++){int a=c&1,b=(c>>1)&1,d=c>>2;int X=((i+a)%p+p)%p,Y=((j+b)%p+p)%p,Z=((k+d)%p+p)%p;float t=r3(X,Y,Z,s)*6.2831853f,u=r3(X,Y,Z,s+7)*2-1,w=sqrtf(1-u*u);float g=(cosf(t)*w)*(fx-a)+(sinf(t)*w)*(fy-b)+u*(fz-d);float ux=fx*fx*fx*(fx*(fx*6-15)+10),uy=fy*fy*fy*(fy*(fy*6-15)+10),uz=fz*fz*fz*(fz*(fz*6-15)+10);r+=g*(a?ux:1-ux)*(b?uy:1-uy)*(d?uz:1-uz);}return r;}
static float worley(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float m=9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){int X=((i+a)%p+p)%p,Y=((j+b)%p+p)%p,Z=((k+c)%p+p)%p;float dx=i+a+r3(X,Y,Z,s)-x,dy=j+b+r3(X,Y,Z,s+1)-y,dz=k+c+r3(X,Y,Z,s+2)-z;float d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return 1-cl(sqrtf(m),0,1);}
static void ruidos(void){NA=malloc(NV*NV*NV*4);NB=malloc(NV*NV*NV*4);
#pragma omp parallel for
 for(int k=0;k<NV;k++)for(int j=0;j<NV;j++)for(int i=0;i<NV;i++){float x=(float)i/NV,y=(float)j/NV,z=(float)k/NV;float p=0,a=1,f=4,n=0;for(int o=0;o<5;o++){p+=a*perlin(x*f,y*f,z*f,(int)f,11+o);n+=a;a*=.55f;f*=2;}p=cl(p/n*1.7f+.5f,0,1);
  float w=.625f*worley(x*4,y*4,z*4,4,31)+.25f*worley(x*8,y*8,z*8,8,32)+.125f*worley(x*16,y*16,z*16,16,33);NA[(k*NV+j)*NV+i]=cl((p-(w-1)*-1.f*0.f)*.55f+w*.55f-.02f,0,1);
  NB[(k*NV+j)*NV+i]=.55f*worley(x*8,y*8,z*8,8,41)+.30f*worley(x*16,y*16,z*16,16,42)+.15f*worley(x*32,y*32,z*32,32,43);}}
static inline float tex(const float*N,float x,float y,float z){x*=NV;y*=NV;z*=NV;int i=floorf(x),j=floorf(y),k=floorf(z);float fx=x-i,fy=y-j,fz=z-k;i&=NV-1;j&=NV-1;k&=NV-1;int i1=(i+1)&(NV-1),j1=(j+1)&(NV-1),k1=(k+1)&(NV-1);
#define T(a,b,c) N[((c)*NV+(b))*NV+(a)]
 return mx(mx(mx(T(i,j,k),T(i1,j,k),fx),mx(T(i,j1,k),T(i1,j1,k),fx),fy),mx(mx(T(i,j,k1),T(i1,j,k1),fx),mx(T(i,j1,k1),T(i1,j1,k1),fx),fy),fz);}
static const float RE=6371,RA=6471,HR=8.5,HM=1.2;static const v3 BR={5.8e-3f,13.5e-3f,33.1e-3f},OZ={.65e-3f*3.f,1.88e-3f*3.f,.085e-3f*3.f};static float BM=6e-3f;static v3 S;static float SI;static int MODO;
static inline float esf(v3 o,v3 d,float R){float b=dt(o,d),c=dt(o,o)-R*R,q=b*b-c;return q<0?-1:-b+sqrtf(q);}
static v3 prof(v3 o,v3 d){float t=esf(o,d,RA);float b=dt(o,d);if(b<0){float q=dt(o,o)-b*b;if(q<(RE-2)*(RE-2))return V(60,60,60);}int n=24;float r=0,m=0,z=0,ds=t/n;for(int i=0;i<n;i++){v3 p=ad(o,mu(d,(i+.5f)*ds));float h=sqrtf(dt(p,p))-RE;if(h<0)h=0;r+=expf(-h/HR)*ds;m+=expf(-h/HM)*ds;z+=fmaxf(0,1-fabsf(h-25)/15)*ds;}return ad(ad(mu(BR,r),V(BM*1.1f*m,BM*1.1f*m,BM*1.1f*m)),mu(OZ,z));}
static v3 atmos(v3 d,float tmax,v3*tr){v3 o=V(0,RE+.07f,0);float t=esf(o,d,RA);if(tmax>0&&tmax<t)t=tmax;int n=48;float a=0;v3 L=V(0,0,0);v3 od=V(0,0,0);float c=dt(d,S);float g=.80f;float pr=.0596831f*(1+c*c),pm=.1193662f*((1-g*g)*(1+c*c))/((2+g*g)*powf(1+g*g-2*g*c,1.5f));
 for(int i=0;i<n;i++){float b=t*powf((i+1.f)/n,2.f);float ds=b-a,tm=.5f*(a+b);a=b;v3 p=ad(o,mu(d,tm));float h=fmaxf(0,sqrtf(dt(p,p))-RE);float r=expf(-h/HR),m=expf(-h/HM),z=fmaxf(0,1-fabsf(h-25)/15);v3 dod=ad(ad(mu(BR,r*ds),V(BM*1.1f*m*ds,BM*1.1f*m*ds,BM*1.1f*m*ds)),mu(OZ,z*ds));v3 T=ex(ad(od,mu(dod,.5f)));od=ad(od,dod);v3 sT=ex(prof(p,S));
  v3 sc=ad(mu(BR,r*pr),V(BM*m*pm,BM*m*pm,BM*m*pm));v3 ms=ad(mu(BR,r),V(BM*m,BM*m,BM*m));float mk=(MODO==0?.040f:.10f)*(.35f+.65f*ss(-.12f,.25f,S.y));v3 am=MODO==0?mm(ms,V(.30f*mk,.27f*mk,.38f*mk)):mm(ms,V(.26f*mk,.30f*mk,.40f*mk));L=ad(L,mm(T,ad(mu(mm(sc,sT),ds),mu(am,ds))));}
 if(tr)*tr=ex(od);return mu(L,SI);}
static float cob,H0,H1,ESC,DEN,LEJ;
static float densidad(v3 p,float h,int fino){float f=(h-H0)/(H1-H0);if(f<0||f>1)return 0;float x=p.x/ESC,y=(h)/ESC,z=p.z/ESC;
 float cv=tex(NA,x*.11f+.13f,.37f,z*.11f+.71f)*.62f+tex(NA,x*.31f,.11f,z*.31f)*.38f;cv=ss(1-cob-.13f,1-cob+.20f,cv);if(cv<=0)return 0;
 float g=ss(0,.18f,f)*ss(1,.35f+.4f*cv,f);float b=tex(NA,x,y*1.25f,z);float d=b*g-(1-cv*.62f);d=(d)/(cv*.62f+1e-3f);if(d<=0)return 0;
 if(fino){float e=.7f*tex(NB,x*3.3f,y*3.3f,z*3.3f)+.3f*tex(NB,x*9.7f,y*9.7f,z*9.7f);e=mx(e,1-e,ss(.0f,.35f,f)*.7f);d-=e*.34f*(1-ss(.0f,.75f,d));if(d<=0)return 0;}
 return cl(d*1.7f,0,1)*DEN;}
static inline float hg(float c,float g){return .0795775f*(1-g*g)/powf(1+g*g-2*g*c,1.5f);}
int main(int c,char**v){MODO=atoi(v[1]);int W=atoi(v[2]),H=atoi(v[3]);ruidos();float*O=malloc(W*H*12);
 float az,el;if(MODO==0){az=-4.3f;el=4.0f;SI=26;cob=.475f;}else if(MODO==1){az=38;el=34;SI=.9f;cob=.42f;}else{az=-140;el=42;SI=17;cob=.44f;}
 az*=.01745329f;el*=.01745329f;S=V(sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el));H0=2.6f;H1=4.3f;ESC=10.5f;DEN=8.f;LEJ=33.f;if(MODO==2){H0=1.6f;H1=3.4f;ESC=11.f;LEJ=4.f;cob=.47f;}if(MODO==1)cob=.505f;BM=MODO==2?3.0e-3f:6e-3f;
 // atmosfera a baja resolucion
 int w=W/16,h=H/8;v3*A=malloc((w+1)*(h+1)*12);
#pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<=h;j++)for(int i=0;i<=w;i++){float vv=(float)j/h;float e=vv*vv*1.5707963f;if(e<.0008f)e=.0008f;float a=((float)i/w-.5f)*6.2831853f;v3 d=V(sinf(a)*cosf(e),sinf(e),-cosf(a)*cosf(e));A[j*(w+1)+i]=atmos(d,-1,0);}
 v3 solN=ex(prof(V(0,RE+3.4f,0),S));v3 cs=mu(solN,SI);v3 cen=atmos(V(0,1,0),-1,0),eo=atmos(nm(V(S.x,.16f,S.z)),-1,0),ee=atmos(nm(V(-S.x,.14f,-S.z)),-1,0);
 printf("sol %.2f %.2f %.2f cenit %.3f %.3f %.3f oeste %.3f %.3f %.3f este %.3f %.3f %.3f\n",cs.x,cs.y,cs.z,cen.x,cen.y,cen.z,eo.x,eo.y,eo.z,ee.x,ee.y,ee.z);
#pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){float vv=(j+.5f)/H;float e=fmaxf(.0004f,vv*vv*1.5707963f);float a=((i+.5f)/W-.5f)*6.2831853f;v3 d=V(sinf(a)*cosf(e),sinf(e),-cosf(a)*cosf(e));
  float fx=(i+.5f)/W*w,fy=vv*h;int x0=fx,y0=fy;if(x0>=w)x0=w-1;if(y0>=h)y0=h-1;fx-=x0;fy-=y0;v3 q=ad(mu(ad(mu(A[y0*(w+1)+x0],1-fx),mu(A[y0*(w+1)+x0+1],fx)),1-fy),mu(ad(mu(A[(y0+1)*(w+1)+x0],1-fx),mu(A[(y0+1)*(w+1)+x0+1],fx)),fy));
  v3 o=V(0,RE+.07f,0);float ct=dt(d,S);
  // disco solar
  if(MODO==0){float an=acosf(cl(ct,-1,1))*57.29578f;v3 t=ex(prof(o,d));q=ad(q,mu(t,SI*(14.f*ss(.42f,.30f,an)+.55f*expf(-an*1.1f))));}
  if(MODO==1){q=mu(q,.10f);q=ad(q,V(.0045f,.0085f,.0205f));float hz=expf(-e*5.5f);q=ad(q,mu(V(.060f,.040f,.026f),hz));q=ad(q,mu(V(.010f,.016f,.030f),expf(-e*1.6f)));
   uint32_t st=h3((int)(a*900/ (1)),(int)(e*900),3,5);if((st&2047)==1&&e>.10f){float b=((st>>12)&255)/255.f;q=ad(q,mu(V(.9f,.95f,1.1f),.16f*b*b*b*ss(.1f,.5f,e)));}}
  // nubes
  float t0=esf(o,d,RE+H0),t1=esf(o,d,RE+H1);float D=t0;if(D<150){int n=110;float ds=(t1-t0)/n;uint32_t sd=h3(i,j,1,9);float jt=((sd&0xffff)/65536.f);float T=1;v3 C=V(0,0,0);float dm=0,wm=0;
   float ph=.62f*hg(ct,.72f)+.30f*hg(ct,-.12f)+.08f*.0795775f*4;float pha=ph*12.566f;
   for(int k=0;k<n&&T>.012f;k++){float t=t0+(k+jt)*ds;v3 p=ad(o,mu(d,t));float r=sqrtf(dt(p,p));float hh=r-RE;v3 pp=V(p.x+LEJ,0,p.z);float dn=densidad(pp,hh,1);if(dn<=0)continue;
    // luz hacia el sol
    float od=0,sl=.07f;v3 l=p;float acc=0;for(int m=0;m<7;m++){float st=sl*powf(1.75f,m);acc+=st;v3 lp=ad(p,mu(S,acc-.5f*st));float lr=sqrtf(dt(lp,lp))-RE;if(lr>H1||lr<H0)break;od+=densidad(V(lp.x+LEJ,0,lp.z),lr,m<4)*st;}
    float f=(hh-H0)/(H1-H0);float be=.62f*expf(-od*1.0f)+.25f*expf(-od*.32f)+.13f*expf(-od*.10f);float pw=1-.55f*expf(-dn*2.2f);
    v3 sun=mu(cs,be*pw*pha*.32f);v3 am;if(MODO==0)am=ad(mu(cen,(.30f+.9f*f)*1.35f),mu(ad(mu(eo,.10f),mu(ee,.55f)),(1.1f-.6f*f)));else if(MODO==1){sun=mu(V(.55f,.66f,.90f),be*pha*.030f);am=ad(mu(V(.0050f,.0075f,.014f),1+f),mu(V(.0235f,.0165f,.0125f),(1.15f-f)*1.15f));}else am=ad(mu(cen,(.45f+1.0f*f)*1.25f),mu(ee,.30f*(1.1f-f)));
    v3 L=ad(sun,am);float st=expf(-dn*ds*1.0f);C=ad(C,mu(L,T*(1-st)));dm+=t*T*(1-st);wm+=T*(1-st);T*=st;}
   if(wm>0){dm/=wm;float cv=1-T;float fg=1-expf(-powf(dm/62.f,1.35f));v3 aq=q;C=ad(mu(C,1-fg),mu(aq,cv*fg));q=ad(mu(q,T),C);}
   }
  // cirros altos
  if(MODO!=1){float tc=esf(o,d,RE+9.5f);if(tc<260){v3 p=ad(o,mu(d,tc));float x=p.x/46+.2f,z=p.z/30;float w1=tex(NA,x*.5f+.3f*tex(NA,x*.3f,.2f,z*.3f),.6f,z*1.6f);float w2=tex(NB,x*2.f+.1f*w1,.3f,z*6.5f);float ci=ss(.50f,.86f,w1)*(.35f+.65f*w2)*.42f*expf(-tc/150);v3 lc=MODO==0?ad(mu(cs,.55f*(.35f+.65f*hg(ct,.55f)*5)),mu(cen,.8f)):ad(mu(cs,.17f),mu(cen,.6f));q=ad(mu(q,1-ci),mu(lc,ci));}}
  float*r=O+3*(j*W+i);r[0]=q.x;r[1]=q.y;r[2]=q.z;}
 FILE*f=fopen(v[4],"wb");fwrite(O,12,W*H,f);fclose(f);return 0;}
