// Cielo azul de dia: atmosfera con dispersion multiple + cumulos trazados por caminos. cielo_dia ancho alto muestras salida.raw [semilla]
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
static inline v3 lv(v3 a,v3 b,float t){return ad(mu(a,1-t),mu(b,t));}
static inline v3 ex(v3 a){return V(expf(-a.x),expf(-a.y),expf(-a.z));}
typedef struct{uint32_t s;}rn;static inline float U(rn*r){uint32_t x=r->s;x^=x<<13;x^=x>>17;x^=x<<5;r->s=x;return (x>>8)*(1.f/16777216.f);}
static uint32_t h3(int x,int y,int z,int s){uint32_t h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
// ---------- atmosfera (transmitancia, dispersion multiple, vista)
#define PI 3.14159265f
static const float RE=6371,RA=6471;static const v3 BR={5.802e-3f,13.558e-3f,33.1e-3f},OZ={.650e-3f,1.881e-3f,.085e-3f};static float BMS=2.3e-3f,BMA=.26e-3f,HMI=1.1f,GM=.78f,ALB=.14f;static v3 S;
#define TW 256
#define TH 64
static v3 LT[TH][TW];
#define MW 32
static v3 LM[MW][MW];
static inline float esf(float r,float m,float R){float d=r*r*(m*m-1)+R*R;return d<0?-1:-r*m+sqrtf(d);}
static inline int piso(float r,float m){return m<0&&r*r*(m*m-1)+RE*RE>=0;}
static void coef(float h,v3*sr,float*sm,v3*et){float a=expf(-h/8.f),b=expf(-h/HMI),o=fmaxf(0,1-fabsf(h-25)/15);*sr=mu(BR,a);*sm=BMS*b;*et=ad(ad(*sr,V((BMS+BMA)*b,(BMS+BMA)*b,(BMS+BMA)*b)),mu(OZ,o));}
static v3 tlut(float r,float m){float h=cl((r-RE)/(RA-RE),0,1);float y=sqrtf(h)*(TH-1),x=(m*.5f+.5f)*(TW-1);int i=(int)cl(x,0,TW-2),j=(int)cl(y,0,TH-2);x-=i;y-=j;return lv(lv(LT[j][i],LT[j][i+1],x),lv(LT[j+1][i],LT[j+1][i+1],x),y);}
static inline v3 tsol(float r,float ms){if(piso(r,ms))return V(0,0,0);return tlut(r,ms);}
static v3 mlut(float r,float ms){float x=(ms*.5f+.5f)*(MW-1),y=cl((r-RE)/(RA-RE),0,1)*(MW-1);int i=(int)cl(x,0,MW-2),j=(int)cl(y,0,MW-2);x-=i;y-=j;return lv(lv(LM[j][i],LM[j][i+1],x),lv(LM[j+1][i],LM[j+1][i+1],x),y);}
static void tablas(void){
 for(int j=0;j<TH;j++)for(int i=0;i<TW;i++){float q=(float)j/(TH-1),r=RE+q*q*(RA-RE)+1e-3f,m=(float)i/(TW-1)*2-1;v3 od=V(0,0,0);float t=esf(r,m,RA);if(t<0)t=0;int n=60;float d=t/n;for(int k=0;k<n;k++){float u=(k+.5f)*d,rr=sqrtf(r*r+u*u+2*r*u*m);v3 a,e;float b;coef(fmaxf(0,rr-RE),&a,&b,&e);od=ad(od,mu(e,d));}LT[j][i]=ex(od);}
#pragma omp parallel for
 for(int j=0;j<MW;j++)for(int i=0;i<MW;i++){float r=RE+(float)j/(MW-1)*(RA-RE)*.999f+1e-3f,ms=(float)i/(MW-1)*2-1;v3 s=V(sqrtf(fmaxf(0,1-ms*ms)),ms,0),L2=V(0,0,0),F=V(0,0,0);int N=8;for(int a=0;a<N;a++)for(int b=0;b<N;b++){float ct=1-2*(a+.5f)/N,ph=2*PI*(b+.5f)/N,st=sqrtf(1-ct*ct);v3 w=V(st*cosf(ph),ct,st*sinf(ph));int g=piso(r,w.y);float t=g?-r*w.y-sqrtf(r*r*(w.y*w.y-1)+RE*RE):esf(r,w.y,RA);int n=24;float d=t/n;v3 T=V(1,1,1);for(int k=0;k<n;k++){float u=(k+.4f)*d;v3 p=ad(V(0,r,0),mu(w,u));float rr=sqrtf(dt(p,p));v3 sr,et;float sm;coef(fmaxf(0,rr-RE),&sr,&sm,&et);v3 sc=ad(sr,V(sm,sm,sm)),st_=ex(mu(et,d));v3 ts=tsol(rr,dt(p,s)/rr);
    v3 in=V((1-st_.x)/fmaxf(et.x,1e-9f),(1-st_.y)/fmaxf(et.y,1e-9f),(1-st_.z)/fmaxf(et.z,1e-9f));L2=ad(L2,mu(mm(T,mm(mm(sc,ts),in)),1/(4*PI)));F=ad(F,mm(T,mm(sc,in)));T=mm(T,st_);}
   if(g){v3 p=ad(V(0,r,0),mu(w,t));float c=dt(p,s)/RE;if(c>0)L2=ad(L2,mu(mm(T,tsol(RE+1e-3f,c)),ALB*c/PI));}}
  float k=1.f/(N*N);L2=mu(L2,k);F=mu(F,k);LM[j][i]=V(L2.x/(1-F.x),L2.y/(1-F.y),L2.z/(1-F.z));}}
// radiancia del cielo para irradiancia solar 1 fuera de la atmosfera
static v3 atmos(v3 d,float tmax,v3*tr){float r=RE+.03f;int g=piso(r,d.y);float t=g?-r*d.y-sqrtf(r*r*(d.y*d.y-1)+RE*RE):esf(r,d.y,RA);if(tmax>0&&tmax<t)t=tmax;int n=80;float a=0,c=dt(d,S),pr=3/(16*PI)*(1+c*c),pm=3/(8*PI)*((1-GM*GM)*(1+c*c))/((2+GM*GM)*powf(1+GM*GM-2*GM*c,1.5f));v3 L=V(0,0,0),T=V(1,1,1);
 for(int i=0;i<n;i++){float b=t*powf((i+1.f)/n,2.2f),ds=b-a,u=.5f*(a+b);a=b;v3 p=ad(V(0,r,0),mu(d,u));float rr=sqrtf(dt(p,p));v3 sr,et;float sm;coef(fmaxf(0,rr-RE),&sr,&sm,&et);v3 st=ex(mu(et,ds)),in=V((1-st.x)/fmaxf(et.x,1e-9f),(1-st.y)/fmaxf(et.y,1e-9f),(1-st.z)/fmaxf(et.z,1e-9f));float ms=dt(p,S)/rr;v3 q=ad(mm(ad(mu(sr,pr),V(sm*pm,sm*pm,sm*pm)),tsol(rr,ms)),mm(ad(sr,V(sm,sm,sm)),mlut(rr,ms)));L=ad(L,mm(T,mm(q,in)));T=mm(T,st);}
 if(tr)*tr=T;return L;}
// ---------- ruidos
#define NV 128
static float*NP,*NW;
static float perlin(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float fx=x-i,fy=y-j,fz=z-k,r=0;for(int c=0;c<8;c++){int a=c&1,b=(c>>1)&1,d=c>>2;uint32_t h=h3(((i+a)%p+p)%p,((j+b)%p+p)%p,((k+d)%p+p)%p,s);float t=(h&0xffff)/65536.f*6.2831853f,u=(h>>16)/32768.f-1,w=sqrtf(fmaxf(0,1-u*u));float g=cosf(t)*w*(fx-a)+sinf(t)*w*(fy-b)+u*(fz-d);float ux=fx*fx*fx*(fx*(fx*6-15)+10),uy=fy*fy*fy*(fy*(fy*6-15)+10),uz=fz*fz*fz*(fz*(fz*6-15)+10);r+=g*(a?ux:1-ux)*(b?uy:1-uy)*(d?uz:1-uz);}return r*1.5f;}
static float worley(float x,float y,float z,int p,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float m=9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){uint32_t h=h3(((i+a)%p+p)%p,((j+b)%p+p)%p,((k+c)%p+p)%p,s);float dx=i+a+(h&1023)/1024.f-x,dy=j+b+((h>>10)&1023)/1024.f-y,dz=k+c+((h>>20)&1023)/1024.f-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return sqrtf(m);}
static void ruidos(void){NP=malloc(NV*NV*NV*4);NW=malloc(NV*NV*NV*4);
#pragma omp parallel for
 for(int k=0;k<NV;k++)for(int j=0;j<NV;j++)for(int i=0;i<NV;i++){float x=(float)i/NV,y=(float)j/NV,z=(float)k/NV,p=0,a=1,f=4;for(int o=0;o<4;o++){p+=a*perlin(x*f,y*f,z*f,(int)f,11+o);a*=.5f;f*=2;}NP[(k*NV+j)*NV+i]=p;float w=0;a=.55f;f=5;for(int o=0;o<3;o++){w+=a*worley(x*f,y*f,z*f,(int)f,51+o);a*=.5f;f*=2;}NW[(k*NV+j)*NV+i]=w;}}
static inline float tex(const float*N,float x,float y,float z){x*=NV;y*=NV;z*=NV;int i=floorf(x),j=floorf(y),k=floorf(z);float fx=x-i,fy=y-j,fz=z-k;i&=NV-1;j&=NV-1;k&=NV-1;int i1=(i+1)&(NV-1),j1=(j+1)&(NV-1),k1=(k+1)&(NV-1);
#define T_(a,b,c) N[((c)*NV+(b))*NV+(a)]
 return mx(mx(mx(T_(i,j,k),T_(i1,j,k),fx),mx(T_(i,j1,k),T_(i1,j1,k),fx),fy),mx(mx(T_(i,j,k1),T_(i1,j,k1),fx),mx(T_(i,j1,k1),T_(i1,j1,k1),fx),fy),fz);}
// ---------- modelos de cumulo: racimos de esferas que brotan unas de otras, base plana y borde erosionado
#define NX 320
#define NY 176
#define BL 8
typedef struct{float*d;float mxb[NX/BL*(NY/BL)*(NX/BL)];float vox;}Mod;
static float*SD;
static void esfera(float*G,float vox,float x,float y,float z,float r){float m=r+vox*7;int i0=cl((x-m)/vox+NX/2,0,NX-1),i1=cl((x+m)/vox+NX/2+1,0,NX-1),j0=cl((y-m)/vox+12,0,NY-1),j1=cl((y+m)/vox+13,0,NY-1),k0=cl((z-m)/vox+NX/2,0,NX-1),k1=cl((z+m)/vox+NX/2+1,0,NX-1);for(int k=k0;k<=k1;k++)for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){float a=(i-NX/2)*vox-x,b=(j-12)*vox-y,c=(k-NX/2)*vox-z,d=sqrtf(a*a+b*b+c*c)-r;float*q=&G[(k*NY+j)*NX+i];if(d<*q)*q=d;}}
static void brota(float*G,float vox,rn*R,float x,float y,float z,float r,int niv){esfera(G,vox,x,y,z,r);if(!niv||r<vox*2.2f)return;int n=niv==3?15:niv==2?13:9;for(int k=0;k<n;k++){float u=U(R)*1.35f-.35f,a=U(R)*6.2832f,w=sqrtf(fmaxf(0,1-u*u)),q=r*(.30f+.22f*U(R)),e=r*(.74f+.22f*U(R));float nx=x+w*cosf(a)*e,ny=y+u*e*.92f,nz=z+w*sinf(a)*e;if(ny<-.02f)continue;brota(G,vox,R,nx,ny,nz,q,niv-1);}}
static Mod*modela(int sem,float ancho,float fondo,float alto){Mod*M=malloc(sizeof(Mod));rn R={sem*7919u+13};for(int i=0;i<9;i++)U(&R);float vox=M->vox=fmaxf(ancho*1.42f/NX,alto*1.42f/(NY-14));size_t N=(size_t)NX*NY*NX;float*G=malloc(N*4);for(size_t i=0;i<N;i++)G[i]=vox*7;int nt=9+(int)(U(&R)*7);
 for(int t=0;t<nt;t++){float a=U(&R)*6.2832f,q=sqrtf(U(&R));float x=cosf(a)*q*ancho*.40f,z=sinf(a)*q*fondo*.40f,c=1-q*q*.80f,h=alto*c*(.45f+.55f*U(&R)),r=fminf(alto*.34f,.13f*ancho)*(.62f+.5f*U(&R))*(.55f+.45f*c);for(float y=r*.35f;y<fmaxf(h-r,r*.4f);y+=r*.62f){brota(G,vox,&R,x,y,z,r,3);x+=(U(&R)-.5f)*r*.9f;z+=(U(&R)-.5f)*r*.9f;r*=.90f;}}
 for(int t=0;t<10;t++){float a=U(&R)*6.2832f,q=.55f+.45f*U(&R),r=alto*(.07f+.09f*U(&R));brota(G,vox,&R,cosf(a)*q*ancho*.47f,r*.5f,sinf(a)*q*fondo*.47f,r,2);}
 M->d=malloc(N*4);
#pragma omp parallel for schedule(dynamic,4)
 for(int k=0;k<NX;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){float x=(i-NX/2)*vox,y=(j-12)*vox,z=(k-NX/2)*vox;float o=sem*.173f;
  float w1=tex(NP,x*.55f+o,y*.55f,z*.55f),w2=tex(NP,x*.55f+.37f,y*.55f+o,z*.55f+.61f),w3=tex(NP,x*.55f+.71f,y*.55f+.13f,z*.55f+o);float A=.085f*alto;float gx=(x+w1*A)/vox+NX/2,gy=(y+w2*A*.6f)/vox+12,gz=(z+w3*A)/vox+NX/2;int a=cl(gx,0,NX-2),b=cl(gy,0,NY-2),c=cl(gz,0,NX-2);float fx=cl(gx-a,0,1),fy=cl(gy-b,0,1),fz=cl(gz-c,0,1);
#define G_(p,q,r) G[((c+r)*NY+(b+q))*NX+(a+p)]
  float s=mx(mx(mx(G_(0,0,0),G_(1,0,0),fx),mx(G_(0,1,0),G_(1,1,0),fx),fy),mx(mx(G_(0,0,1),G_(1,0,1),fx),mx(G_(0,1,1),G_(1,1,1),fx),fy),fz);
  float bi=tex(NW,x*1.9f+o,y*1.9f,z*1.9f),fi=tex(NW,x*5.3f,y*5.3f+o,z*5.3f);s+=(bi-.42f)*.062f*alto*1.15f+(fi-.42f)*.030f*alto;
  float ba=.018f*alto+.045f*alto*tex(NP,x*.8f,o,z*.8f);s=fmaxf(s,(ba-y)*1.2f);float suave=vox*mx(1.5f,5.5f,ss(.42f*alto,.02f*alto,y));float d=cl(-s/suave,0,1);d*=mx(1.f,.55f+.45f*ss(.25f,.55f,bi),ss(.35f*alto,.0f,y));M->d[(k*NY+j)*NX+i]=(i<2||j<1||k<2||i>NX-3||j>NY-3||k>NX-3)?0:d;}
 int BX=NX/BL,BY=NY/BL;for(int k=0;k<BX;k++)for(int j=0;j<BY;j++)for(int i=0;i<BX;i++){float m=0;for(int c=-1;c<=BL;c++)for(int b=-1;b<=BL;b++)for(int a=-1;a<=BL;a++){int p=i*BL+a,q=j*BL+b,r=k*BL+c;if(p<0||q<0||r<0||p>=NX||q>=NY||r>=NX)continue;float v=M->d[(r*NY+q)*NX+p];if(v>m)m=v;}M->mxb[(k*BY+j)*BX+i]=m;}
 free(G);return M;}
static inline float lee(const Mod*M,float x,float y,float z){int a=(int)x,b=(int)y,c=(int)z;if(a<0||b<0||c<0||a>=NX-1||b>=NY-1||c>=NX-1)return 0;float fx=x-a,fy=y-b,fz=z-c;const float*q=M->d+((size_t)c*NY+b)*NX+a;const float*r=q+(size_t)NY*NX;return mx(mx(mx(q[0],q[1],fx),mx(q[NX],q[NX+1],fx),fy),mx(mx(r[0],r[1],fx),mx(r[NX],r[NX+1],fx),fy),fz);}
typedef struct{Mod*m;float x,y,z,c,s,e,dist;}Inst;static Inst IN[400];static int NI;static float SIG=70;
// recorre la rejilla gruesa con cota local; devuelve distancia de choque (en voxeles) o -1
static float choca(const Mod*M,v3 o,v3 d,float sg,rn*R,float tmax){ // sg: extincion por voxel a densidad 1
 const int BX=NX/BL,BY=NY/BL;float t=0,t1=1e9f;const float lim[3]={NX,NY,NX},oo[3]={o.x,o.y,o.z},dd[3]={d.x,d.y,d.z};for(int a=0;a<3;a++){if(fabsf(dd[a])<1e-7f){if(oo[a]<0||oo[a]>=lim[a])return -1;continue;}float u=(0.001f-oo[a])/dd[a],v=(lim[a]-.001f-oo[a])/dd[a];if(u>v){float w=u;u=v;v=w;}if(u>t)t=u;if(v<t1)t1=v;}if(t1>tmax)t1=tmax;if(t>=t1)return -1;
 int st[3],ip[3];float tn[3],dl[3];for(int a=0;a<3;a++){float p=(oo[a]+dd[a]*t)/BL;int m=(int)(lim[a]/BL)-1;ip[a]=(int)cl(floorf(p),0,m);if(dd[a]>1e-7f){st[a]=1;dl[a]=BL/dd[a];tn[a]=((ip[a]+1)*BL-oo[a])/dd[a];}else if(dd[a]<-1e-7f){st[a]=-1;dl[a]=-BL/dd[a];tn[a]=(ip[a]*BL-oo[a])/dd[a];}else{st[a]=0;dl[a]=1e9f;tn[a]=1e9f;}}
 float od=-logf(1-U(R)*.999999f);while(t<t1){int a=tn[0]<tn[1]?(tn[0]<tn[2]?0:2):(tn[1]<tn[2]?1:2);float te=fminf(tn[a],t1),mb=M->mxb[(ip[2]*BY+ip[1])*BX+ip[0]];if(mb>0){float k=mb*sg;for(;;){float q=od/k;if(t+q>te){od-=(te-t)*k;break;}t+=q;float dn=lee(M,o.x+d.x*t,o.y+d.y*t,o.z+d.z*t);if(U(R)*mb<dn)return t;od=-logf(1-U(R)*.999999f);}}t=te;tn[a]+=dl[a];ip[a]+=st[a];int m=(int)(lim[a]/BL);if(ip[a]<0||ip[a]>=m)break;}
 return -1;}
static float pasa(const Mod*M,v3 o,v3 d,float sg,rn*R){return choca(M,o,d,sg,R,1e9f)<0?1.f:0.f;}
#define AW 256
#define AH 96
static v3 CI[AH+1][AW+1];static v3 SUELO;
static v3 cielo(v3 d){if(d.y<0)return ad(mu(SUELO,ss(0,-.12f,d.y)),mu(CI[0][(int)((atan2f(d.x,-d.z)/6.2831853f+.5f)*(AW-1))],1-ss(0,-.12f,d.y)));float a=(atan2f(d.x,-d.z)/6.2831853f+.5f)*AW,v=sqrtf(asinf(cl(d.y,0,1))/1.5707963f)*AH;int i=(int)cl(a,0,AW-1),j=(int)cl(v,0,AH-1);a-=i;v-=j;return lv(lv(CI[j][i],CI[j][i+1],a),lv(CI[j+1][i],CI[j+1][i+1],a),v);}
static inline float hg(float c,float g){float q=1+g*g-2*g*c;return (1-g*g)/(4*PI*q*sqrtf(q));}
static inline v3 gira(v3 w,float ct,float ph){float st=sqrtf(fmaxf(0,1-ct*ct));v3 u=fabsf(w.y)<.99f?nm(V(w.z,0,-w.x)):V(1,0,0),v=V(w.y*u.z-w.z*u.y,w.z*u.x-w.x*u.z,w.x*u.y-w.y*u.x);return nm(ad(mu(w,ct),ad(mu(u,st*cosf(ph)),mu(v,st*sinf(ph)))));}
static inline v3 aloc(const Inst*I,v3 d){return V(I->c*d.x+I->s*d.z,d.y,-I->s*d.x+I->c*d.z);} static inline v3 amun(const Inst*I,v3 d){return V(I->c*d.x-I->s*d.z,d.y,I->s*d.x+I->c*d.z);}
static v3 ESOL;
// camino dentro de una nube desde el primer choque
static v3 camino(const Inst*I,v3 p,v3 w,rn*R){const Mod*M=I->m;float sg=SIG*M->vox*I->e;v3 L=V(0,0,0),sl=aloc(I,S);v3 d=w;for(int b=0;b<90;b++){float g=b<2?.80f:b<5?.55f:.0f,k=b<2?1.f:b<5?.44f:.20f;float c=dt(d,sl);float ph=b<2?.72f*hg(c,.80f)+.28f*hg(c,-.18f):b<5?hg(c,g):1/(4*PI);
  if(pasa(M,p,sl,sg*k,R)>0)L=ad(L,mu(ESOL,ph));
  float ct;if(b<2&&U(R)<.28f){float q=-.18f,u=U(R),t=(1-q*q)/(1-q+2*q*u);ct=(1+q*q-t*t)/(2*q);}else if(g>.01f){float t=(1-g*g)/(1-g+2*g*U(R));ct=(1+g*g-t*t)/(2*g);}else ct=1-2*U(R);d=gira(d,cl(ct,-1,1),6.2831853f*U(R));float t=choca(M,p,d,sg*k,R,1e9f);if(t<0)return ad(L,cielo(amun(I,d)));p=ad(p,mu(d,t));}
 return L;}
int main(int c,char**v){int W=atoi(v[1]),H=atoi(v[2]),N=atoi(v[3]);int sem=c>5?atoi(v[5]):1,tar=c>6?atoi(v[6]):0;S=nm(tar?V(-.075f,.070f,-1.f):V(-.30f,.80f,.62f));if(tar){BMS=3.6e-3f;BMA=.40e-3f;}tablas();
#pragma omp parallel for
 for(int j=0;j<=AH;j++)for(int i=0;i<=AW;i++){float vv=(float)j/AH,e=fmaxf(vv*vv*1.5707963f,.0006f),a=((float)i/AW-.5f)*6.2831853f;CI[j][i]=atmos(V(sinf(a)*cosf(e),sinf(e),-cosf(a)*cosf(e)),-1,0);}
 v3 Es=V(0,0,0);for(int j=0;j<64;j++)for(int i=0;i<64;i++){float u=(j+.5f)/64,a=(i+.5f)/64*6.2831853f,st=sqrtf(1-u);v3 d=V(st*cosf(a),sqrtf(u),st*sinf(a));Es=ad(Es,mu(cielo(d),1.f/4096));}v3 T0=tsol(RE+.03f,S.y);ESOL=tsol(RE+1.8f,S.y);SUELO=mm(V(.075f,.095f,.115f),ad(mu(T0,S.y/PI),Es));
 printf("cielo medio %.4f %.4f %.4f | sol/pi %.4f %.4f %.4f | cenit %.4f %.4f %.4f\n",Es.x,Es.y,Es.z,T0.x/PI,T0.y/PI,T0.z/PI,CI[AH][0].x,CI[AH][0].y,CI[AH][0].z);
 ruidos();enum{NM=7};Mod*M[NM];float dm[NM][3]={{2.3f,1.6f,.95f},{1.7f,1.3f,.62f},{1.15f,.9f,.42f},{3.0f,1.8f,1.05f},{.75f,.6f,.26f},{2.0f,1.2f,.55f},{1.4f,1.1f,.75f}};
#pragma omp parallel for schedule(dynamic,1) num_threads(2)
 for(int i=0;i<NM;i++)M[i]=modela(i+sem*10,dm[i][0],dm[i][1],dm[i][2]);
 fprintf(stderr,"modelos listos\n");
 // colocacion: azimut (0 = mar), distancia km, modelo, escala
 float P[][5]={{-9.5f,7.0f,0,1.f,20},{8.2f,9.8f,3,.92f,200},{-2.0f,14,1,1.1f,70},{23,5.8f,6,1.05f,310},{-29,7.8f,3,1.05f,120},{-19,5.2f,4,1.0f,60},{13.5f,6.4f,4,.8f,150},{36,12,0,1.1f,45},{3.5f,20,5,1.2f,10},{-20,17,2,1.3f,250},{14.5f,19,6,1.1f,90},{50,7.5f,2,1.f,33},{-48,7.f,6,.95f,140},{-8,24,5,1.3f,190},{27,22,3,1.f,280}};int np=sizeof(P)/sizeof(P[0]);rn R={sem*977u+5};for(int i=0;i<20;i++)U(&R);
 for(int i=0;i<np;i++){Inst*I=&IN[NI++];float a=P[i][0]*.01745329f,D=P[i][1];I->m=M[(int)P[i][2]];I->e=P[i][3];I->x=sinf(a)*D;I->z=-cosf(a)*D;I->y=1.25f-D*D/(2*RE);I->dist=D;float r=P[i][4]*.01745329f;I->c=cosf(r);I->s=sinf(r);}
 for(int i=0;i<130;i++){float D=9+sqrtf(U(&R))*52,a=(U(&R)*2-1)*PI;int fr=fabsf(a)<.95f;if(fr&&D<25)continue;if(!fr&&D<14&&U(&R)<.5f)continue;Inst*I=&IN[NI++];I->m=M[(int)(U(&R)*NM)];I->e=.75f+U(&R)*.6f;I->x=sinf(a)*D;I->z=-cosf(a)*D;I->y=1.2f+U(&R)*.12f-D*D/(2*RE);I->dist=D;float r=U(&R)*6.2832f;I->c=cosf(r);I->s=sinf(r);}
 for(int i=1;i<NI;i++)for(int j=i;j>0&&IN[j].dist<IN[j-1].dist;j--){Inst t=IN[j];IN[j]=IN[j-1];IN[j-1]=t;}
 float*O=malloc((size_t)W*H*12);int he=0;
#pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<H;j++){for(int i=0;i<W;i++){rn R={h3(i,j,7,sem)|1};float u0=(i+.5f)/W,v0=(j+.5f)/H;
#define DIR(uu,vv) ({float q_=((uu)-.5f)*2,s_=q_<0?-1:1,t_=fabsf(q_);t_=t_/(2-t_);float a_=s_*t_*PI,e_=fmaxf(.0004f,(vv)*(vv)*1.5707963f);V(sinf(a_)*cosf(e_),sinf(e_),-cosf(a_)*cosf(e_));})
  v3 tv,d0=DIR(u0,v0),q=atmos(d0,-1,&tv);if(tar){float an=acosf(cl(dt(d0,S),-1,1))*57.29578f;q=ad(q,mu(tv,55.f*ss(.40f,.30f,an)+.35f*expf(-an*1.6f)));}
  // nubes que pueden tocar este pixel
  int li[64],nl=0;for(int k=0;k<NI&&nl<64;k++){Inst*I=&IN[k];float rad=I->m->vox*NX*.72f*I->e;v3 e=V(I->x,I->y+.4f*I->e,I->z);float b=dt(e,d0),dd=dt(e,e)-b*b;if(b>0&&dd<rad*rad)li[nl++]=k;}
  if(nl){v3 C=V(0,0,0);float al=0;v3 AC=V(0,0,0);int n=N,hechos=0;for(int s=0;s<n;s++){hechos++;v3 d=DIR(u0+(U(&R)-.5f)/W,v0+(U(&R)-.5f)/H);for(int m=0;m<nl;m++){Inst*I=&IN[li[m]];float iv=1/(I->m->vox*I->e);v3 o=aloc(I,V(-I->x,-I->y+.03f,-I->z)),w=aloc(I,d);v3 p=V(o.x*iv+NX/2,o.y*iv+12,o.z*iv+NX/2);float t=choca(I->m,p,w,SIG*I->m->vox*I->e,&R,1e9f);if(t<0)continue;v3 L=camino(I,ad(p,mu(w,t)),w,&R);float D=t/iv;
      // perspectiva aerea hasta la nube
      v3 et=ad(mu(BR,.90f),V((BMS+BMA)*.55f,(BMS+BMA)*.55f,(BMS+BMA)*.55f)),T=ex(mu(et,D));v3 inl=V(q.x*(1-T.x),q.y*(1-T.y),q.z*(1-T.z));C=ad(C,ad(mm(L,T),inl));al+=1;break;}
     if(s==15&&al==0)break;if(s==39&&al<1.5f)break;}
   float k=1.f/hechos;q=ad(mu(q,1-al*k),mu(C,k));}
  float*r=O+3*((size_t)j*W+i);r[0]=q.x;r[1]=q.y;r[2]=q.z;}
  int z;
#pragma omp atomic capture
  z=++he;if(z%64==0)fprintf(stderr,"%d/%d\n",z,H);}
 FILE*f=fopen(v[4],"wb");fwrite(O,12,(size_t)W*H,f);fclose(f);return 0;}
