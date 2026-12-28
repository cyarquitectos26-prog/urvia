/** Sombreadores de la avenida. La luz indirecta llega calculada en los datos; aquí solo se combina según la hora. */

const CABECERA = /* glsl */ `precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp sampler3D;
precision highp sampler2DShadow;
`;

const OCTA = /* glsl */ `
vec3 octa(vec2 e){e=e*(255./254.)*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
`;

/** Uniformes compartidos: luz por grupos, sol, sombra y bruma. */
export const COMUN = /* glsl */ `
uniform vec3 cameraPosition;
uniform vec3 uCielo,uPoniente,uLampara,uPantalla,uRebote;
uniform vec3 uSolDir,uSolCol;
uniform sampler2DShadow uSombra;
uniform mat4 uSombraM;
uniform float uSombraT;
uniform vec3 uNieblaE,uNieblaO;
uniform vec2 uNieblaAz;
uniform float uNieblaD;
uniform float uSimple;
uniform sampler2DShadow uSombraC;
uniform mat4 uSombraCM;
uniform float uSombraCT,uHayCerca,uSombraN;
float sombraLargo(vec3 p,vec3 n){
  vec4 q=uSombraM*vec4(p+n*uSombraN,1.);vec3 s=q.xyz/q.w;
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;
  if(uSimple>.5)return texture(uSombra,s);
  vec2 f=vec2(uSombraT,uSombraT*2.)*.55;
  #ifdef LIGERO
  return (texture(uSombra,vec3(s.xy+f,s.z))+texture(uSombra,vec3(s.xy-f,s.z)))*.5;
  #else
  vec2 e=vec2(f.x,-f.y);return (texture(uSombra,vec3(s.xy+f,s.z))+texture(uSombra,vec3(s.xy-f,s.z))+texture(uSombra,vec3(s.xy+e,s.z))+texture(uSombra,vec3(s.xy-e,s.z)))*.25;
  #endif
}
float sombra(vec3 p,vec3 n){
  if(uSolCol.r+uSolCol.g<.001)return 0.;
  if(uHayCerca<.5||uSimple>.5)return sombraLargo(p,n);
  vec3 c=(uSombraCM*vec4(p+n*.018,1.)).xyz;vec2 b=min(c.xy,1.-c.xy);float w=c.z<1.?smoothstep(.004,.07,min(b.x,b.y)):0.;
  if(w<=0.)return sombraLargo(p,n);
  float t=uSombraCT,k;
  #ifdef LIGERO
  t*=.8;k=(texture(uSombraC,vec3(c.xy+vec2(t,t),c.z))+texture(uSombraC,vec3(c.xy+vec2(-t,t),c.z))+texture(uSombraC,vec3(c.xy+vec2(t,-t),c.z))+texture(uSombraC,vec3(c.xy-vec2(t,t),c.z)))*.25;
  #else
  k=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*t*1.25;k+=texture(uSombraC,vec3(c.xy+o,c.z));}k/=9.;
  #endif
  return w<1.?mix(sombraLargo(p,n),k,w):k;
}
vec3 niebla(vec3 c,vec3 p){
  vec3 d=p-cameraPosition;float l=length(d);float f=1.-exp(-l*uNieblaD);
  float w=.5+.5*dot(normalize(d.xz+1e-5),uNieblaAz);
  return mix(c,mix(uNieblaE,uNieblaO,w*w*w),f);
}
vec3 luzBase(vec4 L,float r){return L.x*uCielo+L.y*uPoniente+L.z*uLampara+L.w*uPantalla+r*uRebote;}
float hash1(float n){return fract(sin(n*12.9898)*43758.5453);}
`;

/** Sombras y cielo visible de la ciudad vecina: se leen de un mapa de alturas, sin dibujar otra vez los edificios. */
export const LEJOS = /* glsl */ `
uniform sampler2D uAlt;
vec2 enPlano(vec2 p){return (p-vec2(-232.,-264.))/vec2(464.,444.);}
float sombraLejos(vec3 p){
  float k=length(uSolDir.xz);if(k<1e-4||uSolCol.r+uSolCol.g<.001)return 1.;vec2 d=uSolDir.xz/k;float tg=uSolDir.y/k,l=min((58.-p.y)/max(tg,.02),300.),s=1.;
  #ifdef LIGERO
  const int N=9;
  #else
  const int N=20;
  #endif
  for(int i=1;i<=N;i++){float t=l*pow(float(i)/float(N),1.7)+.8;vec2 q=enPlano(p.xz+d*t);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;s=min(s,1.-clamp((textureLod(uAlt,q,0.).r*63.75-p.y-tg*t)*.6,0.,1.));}
  return s;
}
`;

export const ENTORNO = /* glsl */ `
uniform samplerCube uEnv;
uniform vec3 uEnvC;
vec3 corrige(vec3 p,vec3 r){
  vec3 lo=vec3(-17.4,-.5,-420.),hi=vec3(17.4,900.,420.);p=clamp(p,lo+.4,hi-.4);
  vec3 t=(step(0.,r)*(hi-lo)+lo-p)/(r+sign(r)*1e-5);float k=min(t.x,min(t.y,t.z));
  return p+r*k-uEnvC;
}
`;

export const OPACO_V = CABECERA + OCTA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;
uniform vec3 uOri;uniform float uPaso;uniform float uEscala[16];
in vec4 aPos,aNor,aTin,aLuz;
out vec3 vP,vN,vTin;out vec2 vUv;out vec4 vL;out float vReb,vRug;flat out int vM,vT;
void main(){
  vP=aPos.xyz*uPaso+uOri;int w=int(aPos.w+.5);vM=w&31;vT=w>>5;
  vN=octa(aNor.xy);vReb=aNor.z;vRug=aNor.w;vTin=aTin.rgb*aTin.rgb*2.;vL=aLuz;
  vec3 a=abs(vN);vUv=(a.y>.6?vP.xz:(a.x>a.z?vP.zy:vP.xy))/uEscala[vM];
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;

export const OPACO_F = CABECERA + COMUN + ENTORNO + /* glsl */ `
uniform sampler2DArray uMat;uniform sampler2D uRuido;
uniform vec4 uEsc;uniform float uEscR;uniform float uFoco,uTiempo,uBaliza;
in vec3 vP,vN,vTin;in vec2 vUv;in vec4 vL;in float vReb,vRug;flat in int vM,vT;
out vec4 sal;
void main(){
  vec3 n=normalize(vN);
  vec3 emi=vec3(0.);if(vT==1||vT==2)emi=vTin*uFoco*(vT==2?.42:1.);
  if(vT==3){float b=.15+.85*pow(max(0.,sin(uTiempo*2.1)),6.);sal=vec4(vec3(1.,.06,.03)*uBaliza*b,1.);return;}
  if(vT==4){sal=vec4(vTin*2.6,1.);return;}
  vec3 alb=vT==1||vT==2?vec3(.64,.62,.58):texture(uMat,vec3(vUv,float(vM))).rgb*vTin;
  vec4 L=vL*vL*uEsc;float r=vReb*vReb*uEscR;
  if(uSimple<.5){
    float g=texture(uRuido,vP.xz*.021+vec2(vP.y*.037,vP.y*.011)).r,g2=texture(uRuido,vec2((vP.x+vP.z)*.11,vP.y*.012)).g;
    float vert=1.-abs(n.y);
    alb*=(.90+.20*g)*mix(1.,.93+.10*g2,vert);
    alb*=mix(.80,1.,smoothstep(0.,.42,L.x));
  }
  vec3 E=luzBase(L,r);
  float nl=dot(n,uSolDir);if(nl>0.)E+=uSolCol*nl*sombra(vP,n);
  vec3 c=alb*E+emi;
  if(vRug<.52&&uSimple<.5){
    vec3 V=normalize(cameraPosition-vP);float f=.05+.95*pow(1.-max(dot(n,V),0.),5.);
    c+=textureLod(uEnv,corrige(vP,reflect(-V,n)),1.5+vRug*6.).rgb*f*(1.-vRug)*smoothstep(0.,.4,L.x+.1);
  }
  sal=vec4(niebla(c,vP),1.);
}`;

/** Ventanas: interior amoblado con paralaje, cortinas y reflejo de la calle. */
export const VIDRIO_V = CABECERA + OCTA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uOri;uniform float uPaso;
in vec4 aPos,aNor,aCua,aLuz;in vec2 aRuv;in float aReb;
out vec3 vP,vN;out vec2 vQ;out vec3 vD;out vec4 vL;out float vReb;flat out int vTipo,vSem,vTin;
void main(){
  vP=aPos.xyz*uPaso+uOri;vN=octa(aNor.xy);vTipo=int(aNor.z*255.+.5);vSem=int(aNor.w*255.+.5);
  vQ=(aRuv*65535.-16384.)/32767.;vD=aCua.xyz*255./20.;vTin=int(aCua.w*255.+.5);vL=aLuz;vReb=aReb;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;

export const VIDRIO_F = CABECERA + COMUN + ENTORNO + /* glsl */ `
uniform sampler2D uInt;uniform sampler2D uRuido;uniform vec4 uEsc;uniform float uEscR;
uniform float uUmbral;uniform vec3 uInterior,uTienda;
in vec3 vP,vN;in vec2 vQ;in vec3 vD;in vec4 vL;in float vReb;flat in int vTipo,vSem,vTin;
out vec4 sal;
void main(){
  vec3 n=normalize(vN),V=normalize(vP-cameraPosition),U=cross(vec3(0.,1.,0.),n);
  vec4 L=vL*vL*uEsc;vec3 E=luzBase(L,vReb*vReb*uEscR);
  float s=float(vSem),h1=hash1(s+float(vTipo)*7.),h2=hash1(s*1.7+3.1),h3=hash1(s*2.3+11.);
  bool local=vSem>=205;bool casa=!local&&vTipo!=4;
  vec3 d=vec3(dot(V,U),V.y,max(-dot(V,n),.03))/vD;
  vec3 o=vec3(vQ,0.);vec3 t3=(step(vec2(0.),d.xy)-o.xy).xyy/vec3(d.xy+sign(d.xy)*1e-5,1.);
  float t=min(min(t3.x,t3.y),1./d.z);vec3 q=o+d*t;
  vec2 im=(q.xy-.5)/(1.+q.z)+.5;if(h2>.5)im.x=1.-im.x;
  im=clamp(im,.006,.994);vec2 celda=vec2(float(vTipo&3),3.-float(vTipo>>2));
  vec2 gx=dFdx(vQ)*.25,gy=dFdy(vQ)*.25;
  vec3 it=textureGrad(uInt,(celda+im)*.25,gx,gy).rgb;
  float enc=local?1.:step(s/205.,uUmbral);
  vec3 fuera=E*.10+uCielo*L.x*.05;
  vec3 dentro=it*(local?uTienda*(.9+.3*h3):uInterior*(.55+.75*h1))*enc+it*fuera*2.2;
  dentro*=mix(vec3(1.),mix(vec3(1.05,.93,.80),vec3(.92,1.,1.12),h3),.55*float(casa));
  if(casa){
    float c=h3<.24?0.:h3<.62?.20+.16*h1:h3<.86?.30+.24*h2:1.;float lado=h1>.5?vQ.x:1.-vQ.x;
    float dob=c<.99&&h2>.6?min(vQ.x,1.-vQ.x):lado;float en=1.-smoothstep(c-.004,c+.004,dob);
    float ple=.72+.28*sin(vQ.x*vD.x*46.+sin(vQ.y*4.+h1*6.)*.7)*(.6+.4*sin(vQ.x*vD.x*17.+h2*9.));
    vec3 tela=mix(vec3(.80,.76,.68),vec3(.60,.58,.55),h2)*ple;float op=c>.99?.70:.93;
    vec3 cor=tela*(uInterior*enc*vec3(.62,.50,.36)*(.45+.45*vQ.y)+E*.34);dentro=mix(dentro,cor,en*op);
  }else if(vTipo==4&&!local){
    float c=h3<.45?0.:h3*.75;float en=step(1.-c,vQ.y);float la=.55+.45*smoothstep(.15,.35,abs(fract(vQ.y*vD.y*22.)-.5)*2.);
    dentro=mix(dentro,vec3(.62,.62,.60)*la*(uInterior*enc*.32+E*.32),en*.9);
  }
  vec3 nn=normalize(n+U*(h1-.5)*.012+vec3(0.,(h2-.5)*.010,0.)+U*(texture(uRuido,vP.yz*.13+vP.x*.11).r-.5)*.012);
  float cv=max(-dot(V,nn),0.);float f=.055+.945*pow(1.-cv,5.);if(vTin==1)f=min(1.,f*1.5+.08);
  vec3 r=reflect(V,nn);r.y=abs(r.y);
  vec3 ref=textureLod(uEnv,corrige(vP,r),.6).rgb*(.25+.75*smoothstep(.02,.40,L.x));
  float sg=pow(max(dot(r,uSolDir),0.),900.);if(sg>.001)ref+=uSolCol*sg*14.*sombra(vP,n);
  vec3 tin=vTin==1?vec3(.62,.74,.76):vec3(.93,.97,.95);
  sal=vec4(niebla(dentro*tin*(1.-f)+ref*f,vP),1.);
}`;

export const BARANDA_V = CABECERA + OCTA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uOri;uniform float uPaso;in vec4 aPos,aNor;out vec3 vP,vN;
void main(){vP=aPos.xyz*uPaso+uOri;vN=octa(aNor.xy);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const BARANDA_F = CABECERA + COMUN + ENTORNO + /* glsl */ `
in vec3 vP,vN;out vec4 sal;
void main(){
  vec3 V=normalize(vP-cameraPosition),n=normalize(vN);if(dot(n,V)>0.)n=-n;
  float f=.05+.95*pow(1.-max(-dot(V,n),0.),5.);vec3 r=reflect(V,n);r.y=abs(r.y);
  vec3 c=textureLod(uEnv,corrige(vP,r),1.).rgb;float a=clamp(f+.05,0.,.92);
  sal=vec4(niebla(c*f/a+vec3(.010,.014,.013)*(uCielo+uPoniente*.3)/a*.4,vP),a);
}`;

/** Suelo: texturas con relieve, mapa de luz, humedad y reflejo plano. */
export const SUELO_V = CABECERA + OCTA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uOri;uniform float uPaso;uniform float uEscS[8];
in vec4 aPos,aNor,aTin;out vec3 vP,vTin;out vec2 vUv;out vec4 vC;flat out int vM;
void main(){vP=aPos.xyz*uPaso+uOri;vM=int(aPos.w+.5);vTin=aTin.rgb*aTin.rgb*2.;vUv=vP.xz/uEscS[vM];vC=projectionMatrix*viewMatrix*vec4(vP,1.);gl_Position=vC;gl_Position.z-=aNor.z*255.*1.6e-6*vC.w;}`;
export const SUELO_F = CABECERA + COMUN + ENTORNO + /* glsl */ `
uniform sampler2DArray uSueC,uSueN;uniform sampler2D uLmA,uLmB,uRuido,uReflejo;
uniform vec4 uLm;uniform vec4 uEsc;uniform float uEscR;uniform float uMojado,uHayReflejo;
in vec3 vP,vTin;in vec2 vUv;in vec4 vC;flat in int vM;out vec4 sal;
void main(){
  int m=vM==7?0:vM;vec3 c=texture(uSueC,vec3(vUv,float(m))).rgb;
  vec4 nr=uSimple<.5?texture(uSueN,vec3(vUv,float(m))):vec4(.5,.5,.6,1.);
  vec4 z=texture(uRuido,vP.xz*.013);float z2=texture(uRuido,vP.xz*.071+.3).r;
  if(vM==7){float d=smoothstep(.20,.52,z2*.55+z.g*.35+c.r*2.2);c=mix(c,vTin*.92,d*.93);}else c*=vTin;
  c*=.86+.28*z.r;
  vec2 uv=vec2((vP.x-uLm.x)/(uLm.y-uLm.x),(vP.z-uLm.z)/(uLm.w-uLm.z));vec4 L;float reb;
  if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){vec4 a=texture(uLmA,uv),b=texture(uLmB,uv);L=vec4(a.xy,b.xy);reb=a.z;L=L*L*uEsc;reb=reb*reb*uEscR;}else{L=vec4(.8,.3,.06,.0);reb=.2;}
  vec3 V=cameraPosition-vP;float dist=length(V);V/=dist;
  float hum=vM==4?0.:clamp((m==0?.62:m==3?.40:.34)+(z.r-.5)*1.5+(z2-.5)*.5,0.,1.)*uMojado;
  float charco=m==0?smoothstep(.60,.70,z.b*.75+z2*.25)*uMojado:0.;hum=max(hum,charco);
  vec3 nt=vec3(nr.x*2.-1.,1.,nr.y*2.-1.);nt.xz*=(m==0?.42:.30)*(1.-.93*charco)*mix(1.,.35,hum);vec3 n=normalize(nt);
  c*=mix(1.,.56,hum*.85);
  vec3 E=luzBase(L,reb);E*=mix(1.,.55+.45*n.y,.8);
  float nl=dot(n,uSolDir),so=nl>0.?sombra(vP,vec3(0.,1.,0.)):0.;E+=uSolCol*max(nl,0.)*so;
  vec3 col=c*E;
  float cv=clamp(dot(V,n),0.,1.);float f=(.028+.972*pow(1.-cv,5.))*mix(.10,1.,hum);
  float ru=mix(nr.z,.10+.25*(1.-charco),hum);
  if(uHayReflejo>.5){
    vec2 su=vC.xy/vC.w*.5+.5;su.x=1.-su.x;su.y+=(vP.y*2.)*1.05/vC.w*.5*step(-.5,vP.y);
    su+=n.xz*vec2(.16,.22)*clamp(6./dist,.12,1.);
    float al=(.004+.050*ru)*clamp(10./dist+.35,.4,1.4);float lod=ru*5.2;
    #ifdef LIGERO
    vec3 r=textureLod(uReflejo,su,lod).rgb*.40+(textureLod(uReflejo,su+vec2(.0008,al*1.4),lod+.7).rgb+textureLod(uReflejo,su-vec2(.0008,al*1.4),lod+.7).rgb)*.30;
    #else
    vec3 r=textureLod(uReflejo,su,lod).rgb*.30;
    r+=textureLod(uReflejo,su+vec2(.0008,al),lod+.4).rgb*.22+textureLod(uReflejo,su-vec2(.0008,al),lod+.4).rgb*.22;
    r+=textureLod(uReflejo,su+vec2(-.0014,al*2.3),lod+1.).rgb*.13+textureLod(uReflejo,su-vec2(-.0014,al*2.3),lod+1.).rgb*.13;
    #endif
    col+=r*f;
  }else{
    vec3 r=reflect(-V,n);r.y=abs(r.y)+.02;col+=textureLod(uEnv,corrige(vP,normalize(r)),1.+ru*5.).rgb*f*.9;
  }
  vec3 hv=normalize(V+uSolDir);float sp=pow(max(dot(n,hv),0.),mix(40.,900.,hum))*mix(.25,6.,hum);col+=uSolCol*sp*so;
  sal=vec4(niebla(col,vP),1.);
}`;

export const CIELO_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;in vec3 position;out vec3 vD;
void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`;
export const CIELO_LEE = /* glsl */ `
uniform sampler2D uCieA,uCieB;uniform float uCieM;uniform vec2 uCieG;
vec3 leeCielo(vec3 d,float lod){
  float t=atan(d.x,-d.z)/3.14159265,az=.5+t/(1.+abs(t)),el=asin(clamp(d.y,-1.,1.))/1.5707963;float v=sqrt(clamp(el,0.,1.));
  vec2 uv=vec2(az,v*.985+.0075);vec3 a=textureLod(uCieA,uv,lod).rgb,b=textureLod(uCieB,uv,lod).rgb;a*=a;b*=b;
  a=a/(1.02-min(a,vec3(1.)))*uCieG.x;b=b/(1.02-min(b,vec3(1.)))*uCieG.y;return mix(a,b,uCieM);
}`;
export const CIELO_F = CABECERA + CIELO_LEE + /* glsl */ `
uniform vec3 uNieblaE,uNieblaO;uniform vec2 uNieblaAz;in vec3 vD;out vec4 sal;
void main(){
  vec3 d=normalize(vD);float t=atan(d.x,-d.z)/3.14159265,az=.5+t/(1.+abs(t)),el=asin(clamp(d.y,-1.,1.))/1.5707963;float v=sqrt(clamp(el,0.,1.));vec2 uv=vec2(az,v*.985+.0075);
  vec2 gx=dFdx(uv),gy=dFdy(uv);if(abs(gx.x)>.5)gx.x=0.;if(abs(gy.x)>.5)gy.x=0.;
  vec3 a=textureGrad(uCieA,uv,gx,gy).rgb,b=textureGrad(uCieB,uv,gx,gy).rgb;a*=a;b*=b;a=a/(1.02-min(a,vec3(1.)))*uCieG.x;b=b/(1.02-min(b,vec3(1.)))*uCieG.y;vec3 c=mix(a,b,uCieM);
  float w=.5+.5*dot(normalize(d.xz+1e-5),uNieblaAz);vec3 nb=mix(uNieblaE,uNieblaO,w*w*w);
  c=mix(c,nb,smoothstep(.035,-.01,d.y)*.85);sal=vec4(c,1.);
}`;

export const MAR_F = CABECERA + COMUN + CIELO_LEE + /* glsl */ `
uniform sampler2D uOlas;uniform float uTiempo;in vec3 vP;out vec4 sal;
void main(){
  vec3 V=vP-cameraPosition;float d=length(V);V/=d;vec2 p=vP.xz;
  vec3 a=texture(uOlas,p*.0125+uTiempo*vec2(.006,.010)).xyz+texture(uOlas,p*.0041-uTiempo*vec2(.003,-.004)).xyz+texture(uOlas,p*.0016+uTiempo*vec2(.0012,.0015)).xyz;
  a=a/1.5-1.;vec3 n=normalize(vec3(a.x*.55,1.6+d*.0009,a.y*.55));
  float f=.02+.98*pow(1.-max(dot(-V,n),0.),5.);f=min(f,.86);vec3 r=reflect(V,n);r.y=abs(r.y);
  vec3 c=mix(vec3(.006,.030,.042)*(uCielo*2.+uPoniente*.4+uSolCol*max(uSolDir.y,0.)*.42),leeCielo(normalize(r),mix(3.,5.2,smoothstep(.1,.6,uSolDir.y))),f);
  float sp=pow(max(dot(r,uSolDir),0.),220.);c+=uSolCol*sp*2.4;
  float esp=smoothstep(.0,1.,1.-abs(vP.z+330.)/34.)*smoothstep(.52,.72,texture(uOlas,p*vec2(.006,.02)+uTiempo*vec2(0.,.012)).x);c=mix(c,vec3(.7)*(uCielo+uPoniente*.5+uRebote*.6+uSolCol*.2),esp*.7);
  sal=vec4(niebla(c,vP),1.);
}`;
export const PLANO_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;in vec3 position;out vec3 vP;
void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;

export const LED_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;in vec3 position;in vec2 uv;out vec2 vUv;out vec3 vP;
void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
export const LED_F = CABECERA + COMUN + ENTORNO + /* glsl */ `
uniform sampler2D uMapa;uniform float uLed,uActiva;uniform vec2 uRes;uniform vec3 uNor;in vec2 vUv;in vec3 vP;out vec4 sal;
void main(){
  vec3 V=normalize(cameraPosition-vP);float c=max(dot(V,uNor),0.);
  vec3 m=texture(uMapa,vUv).rgb;vec2 px=vUv*uRes;float ce=max(fwidth(px.x),fwidth(px.y));
  vec2 g=abs(fract(px)-.5);float pt=1.-smoothstep(.24,.44,max(g.x,g.y));m*=mix(1.55*pt+.12,1.,smoothstep(.22,.55,ce));
  m=max(mix(vec3(dot(m,vec3(.2126,.7152,.0722))),m,1.14),0.);m*=uLed*mix(.62,1.,pow(c,.35))*(1.+.10*uActiva);
  if(uSimple<.5){float f=.04+.96*pow(1.-c,5.);m+=textureLod(uEnv,corrige(vP,reflect(-V,uNor)),3.).rgb*f*.30;}
  sal=vec4(niebla(m,vP),1.);
}`;

/** Letreros de tiendas y del cerco. */
export const LETRA_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;in vec3 position;in vec2 uv;in vec3 aColor;in vec3 aNormal;out vec2 vUv;out vec3 vP,vC,vN;
void main(){vUv=uv;vP=position;vC=aColor;vN=aNormal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const LETRA_F = CABECERA + COMUN + /* glsl */ `
uniform sampler2D uAtlas;uniform float uFoco;in vec2 vUv;in vec3 vP,vC,vN;out vec4 sal;
void main(){vec4 t=texture(uAtlas,vUv);if(t.a<.02)discard;float nl=max(dot(vN,uSolDir),0.);vec3 b=vC*t.rgb*t.rgb;vec3 c=b*(uCielo*.55+uPoniente*.3+uRebote*.2+uSolCol*nl*.4)+b*uFoco*.40;sal=vec4(niebla(c,vP),t.a);}`;

export const HALO_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;in vec3 position;in vec4 aHalo;in float aTipo;uniform float uTiempo;out vec2 vUv;flat out float vT;out float vA;
void main(){vUv=position.xy;vT=aTipo;vec3 h=aHalo.xyz;if(aTipo>1.3&&aTipo<2.5){float v=aTipo<1.8?15.:-13.;h.x=mod(h.x+uTiempo*v+460.,920.)-460.;h.z+=5.*sin(h.x*.012)*-1.;}vec4 c=viewMatrix*vec4(h,1.);float d=-c.z;vA=smoothstep(1.5,7.,d)*max(exp(-d*.006),.16*step(280.,d));c.xy+=position.xy*aHalo.w*(.8+d*.010);c.z+=.25;gl_Position=projectionMatrix*c;}`;
export const HALO_F = CABECERA + /* glsl */ `
uniform float uFoco,uTiempo,uBaliza;in vec2 vUv;flat in float vT;in float vA;out vec4 sal;
void main(){float r=length(vUv);if(r>1.)discard;float g=pow(1.-r,3.2);vec3 c=vT>2.5?vec3(1.,.05,.03)*uBaliza*.5*(.15+.85*pow(max(0.,sin(uTiempo*2.1)),6.)):vT>1.8?vec3(1.,.10,.05)*uFoco*.05:vT>1.3?vec3(1.,.93,.80)*uFoco*.07:vec3(1.,.72,.42)*uFoco*.055;sal=vec4(c*g*vA,1.);}`;

export const SOMBRA_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform vec3 uOri;uniform float uPaso;in vec4 aPos;
void main(){gl_Position=projectionMatrix*viewMatrix*vec4(aPos.xyz*uPaso+uOri,1.);}`;
export const SOMBRA_F = CABECERA + `out vec4 sal;void main(){sal=vec4(1.);}`;

/** Ciudad de fondo: cajas con fachada dibujada por celdas. */
export const FONDO_V = CABECERA + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;in vec3 position,aNormal;in vec4 aDato;out vec3 vP,vN;out vec2 vF;flat out vec2 vE;out float vH;
void main(){vP=position;vN=aNormal;vF=aDato.xy;vE=aDato.zw;vH=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const FONDO_F = CABECERA + COMUN + LEJOS + /* glsl */ `
uniform float uUmbral;uniform vec3 uInterior;uniform sampler2D uRuido;in vec3 vP,vN;in vec2 vF;flat in vec2 vE;in float vH;out vec4 sal;
float caja(vec2 f,vec2 a,vec2 b,vec2 w){vec2 k=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));return k.x*k.y;}
void main(){
  vec3 n=normalize(vN);float se=vE.y;float oc=n.y>.5?1.:.40+.60*smoothstep(0.,20.,vH);
  vec3 luz=uCielo*(.50+.38*n.y)*oc+uPoniente*(.12+.42*max(0.,-n.z))*oc+uLampara*.05*exp(-vH*.15)+uRebote*.20*oc;
  float nl=dot(n,uSolDir);if(nl>0.)luz+=uSolCol*nl*(uSimple>.5?1.:min(sombra(vP,n),sombraLejos(vP+n*1.2)));vec3 c;
  if(n.y>.5){ // azotea: ladrillo pastelero, cemento o impermeabilizante claro
    float t=fract(se*.37),z=texture(uRuido,vP.xz*.05).r,z2=texture(uRuido,vP.xz*.013+se).g;vec3 b=t<.34?vec3(.335,.245,.19):t<.78?vec3(.40,.385,.36):vec3(.50,.47,.42);b*=.62+.62*z;b=mix(b,b*.62,smoothstep(.55,.72,z2)*.6);
    float bo=1.-smoothstep(.25,.42,vE.x*.5-abs(vF.x));b=mix(b,vec3(.55,.53,.49),bo);c=b*luz;
  }else if(vE.x>8.5){vec3 b=vE.x>10.5?vec3(.50,.50,.48):vE.x>9.5?vec3(.035,.035,.04):vec3(.58,.55,.50);c=b*luz;}
  else{
  int e=int(vE.x+.5);vec3 b=e==0?vec3(.72,.70,.66):e==1?vec3(.56,.52,.47):e==2?vec3(.43,.225,.155):e==3?vec3(.62,.54,.41):e==4?vec3(.34,.36,.38):e==5?vec3(.76,.73,.68):e==6?vec3(.27,.30,.33):vec3(.57,.45,.34);
    b*=.88+.24*fract(se*.173);bool muroC=e==4||e==6;float bw=muroC?1.55:2.9+fract(se*.31)*1.1;vec2 g=vec2(vF.x/bw,(vF.y-1.3)/3.05),id=floor(g),f=fract(g),w=fwidth(g)*.75+.002;
    float h=hash1(dot(id,vec2(17.3,91.7))+se*3.7),h2=hash1(h*57.+3.),ciega=step(.86,hash1(id.x*7.1+se));
    vec3 cr=vec3(.022,.028,.033)+0.;float ce=pow(1.-max(dot(n,normalize(cameraPosition-vP)),0.),3.);vec3 rf=(uCielo*.42+uPoniente*.28*max(0.,-n.z)+uRebote*.05)*(.22+.78*ce);
    float enc=step(h,uUmbral*(muroC?.38:.62));vec3 in_=uInterior*mix(vec3(.80,.52,.29),vec3(.72,.66,.56),step(.7,h2))*(.16+.55*h2*h2);
    vec3 vid=cr*luz+rf+in_*enc*mix(1.,.45+.55*smoothstep(.2,.9,f.y),.6);vec3 pared=b*(.90+.16*texture(uRuido,vP.xz*.04+vP.y*.03).r);c=pared*luz;
    if(muroC){float v=caja(f,vec2(.05,.16),vec2(.95,.94),w);c=mix(pared*.6*luz,vid,v);}
    else if(e==0||e==5||e==3||e==7){ // balcones corridos
      float v=caja(f,vec2(.07,.0),vec2(.93,.80),w)*(1.-ciega);float an=1.-smoothstep(.30,.34,f.y);c=mix(c,vid*mix(1.,.55,an*.6),v);c=mix(c,(pared*.75*luz+rf*.4)*.8,v*an*(e==3?.92:.50));float lo=caja(vec2(.5,f.y),vec2(0.,.90),vec2(1.,1.),vec2(1.,w.y));c=mix(c,pared*1.12*luz,lo*.8);c*=1.-.35*smoothstep(.62,.80,f.y)*v;}
    else{float v=caja(f,vec2(.26,.26),vec2(.74,.76),w)*(1.-ciega);float m=caja(f,vec2(.22,.22),vec2(.78,.80),w)*(1.-ciega);c=mix(c,c*1.25,m);c=mix(c,vid,v);}
    float lej=clamp(max(w.x,w.y)*1.4-.35,0.,1.);c=mix(c,mix(pared*luz,vid,.36),lej);if(g.y<0.)c=pared*.8*luz;
  }
  sal=vec4(niebla(c,vP),1.);
}`;

/** Posproceso */
export const PANTALLA_V = CABECERA + `in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const BAJA_F = CABECERA + /* glsl */ `
uniform sampler2D uT;uniform vec2 uP;uniform float uPrim;in vec2 vUv;out vec4 sal;
vec3 s(vec2 o){vec3 c=min(texture(uT,vUv+o*uP).rgb,vec3(60.));if(uPrim>.5){float l=dot(c,vec3(.2126,.7152,.0722));c/=1.+l*.18;}return c;}
void main(){sal=vec4(s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625,1.);}`;
export const SUBE_F = CABECERA + /* glsl */ `
uniform sampler2D uT,uB;uniform vec2 uP;uniform float uK;in vec2 vUv;out vec4 sal;
void main(){vec3 c=texture(uT,vUv+vec2(-1.,0.)*uP).rgb+texture(uT,vUv+vec2(1.,0.)*uP).rgb+texture(uT,vUv+vec2(0.,1.)*uP).rgb+texture(uT,vUv+vec2(0.,-1.)*uP).rgb;c=c*.125+.125*(texture(uT,vUv+uP).rgb+texture(uT,vUv-uP).rgb+texture(uT,vUv+uP*vec2(1.,-1.)).rgb+texture(uT,vUv-uP*vec2(1.,-1.)).rgb);sal=vec4(texture(uB,vUv).rgb+c*uK,1.);}`;
export const FINAL_F = CABECERA + /* glsl */ `
uniform sampler2D uT,uB;uniform vec2 uP;uniform float uExpo,uBri,uTiempo,uVin,uSat,uFade,uCon;uniform vec3 uTono;in vec2 vUv;out vec4 sal;
vec3 agx(vec3 v){
  const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  v=A*v;v=clamp(log2(max(v,1e-10)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;
  v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
  v=pow(max(v,0.),vec3(uCon));v=mix(vec3(dot(v,vec3(.2126,.7152,.0722))),v,uSat);v=B*v;return clamp(v,0.,1.);
}
void main(){
  vec3 c=texture(uT,vUv).rgb;
  vec3 q=(texture(uT,vUv+vec2(uP.x,0.)).rgb+texture(uT,vUv-vec2(uP.x,0.)).rgb+texture(uT,vUv+vec2(0.,uP.y)).rgb+texture(uT,vUv-vec2(0.,uP.y)).rgb)*.25;
  vec3 kc=c/(1.+c),kq=q/(1.+q);kc=clamp(kc+(kc-kq)*.22,0.,.985);c=kc/(1.-kc);
  c=mix(c,texture(uB,vUv).rgb,uBri)*uExpo*uTono;
  vec2 v=vUv-.5;c*=1.-uVin*dot(v,v)*1.5;
  c=agx(c);
  float g=fract(sin(dot(gl_FragCoord.xy+fract(uTiempo)*61.,vec2(12.9898,78.233)))*43758.5453);c+=(g-.5)*.018*(1.-c*.6);
  sal=vec4(c*uFade,1.);
}`;
