import * as THREE from "three";
import type { Ciudad } from "./ciudad";
import { COMUN, ENTORNO } from "./glsl";
import { azar, sondas } from "./vegetacion";

/* Carrocerías adaptadas de Slop New York, (c) 2026 Mr.doob, licencia MIT. Ver public/city/CREDITOS.txt */
interface Pieza { n: number; i: number; p: [number, number]; q: [number, number]; c: [number, number]; x: [number, number] }
interface Tipo { t: string; rueda: [number, number, number]; largo: [number, number]; luz: [[number, number], [number, number]]; u: number[]; cuerpo: Pieza; lejos: Pieza; llanta: Pieza }

const CAB = "precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler3D;";
const V = CAB + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform sampler3D uSondas,uSondasB;uniform vec3 uSonO,uSonT;
in vec4 aP;in vec3 aN;in vec2 aS;in vec4 iPos;in vec4 iCol;in vec2 iRue;
out vec3 vP,vN,vO,vM;out vec2 vS;flat out int vT;flat out vec4 vCol;out vec4 vL;out float vR;
void main(){
  vec3 o=aP.xyz/4000.,n=aN;vT=int(aP.w+.5);vS=vec2((aS.x*255.-20.)/100.,aS.y*255./160.);vCol=iCol;vO=o;vM=n;
  #ifdef RUEDA
  float lado=iRue.y;if(lado<0.){o.x=-o.x;n.x=-n.x;}float r=iRue.x,cr=cos(r),sr=sin(r);o.yz=vec2(cr*o.y-sr*o.z,sr*o.y+cr*o.z);n.yz=vec2(cr*n.y-sr*n.z,sr*n.y+cr*n.z);
  #endif
  float c=cos(iPos.w),s=sin(iPos.w);vP=vec3(c*o.x+s*o.z,o.y,-s*o.x+c*o.z)+iPos.xyz;vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  vec3 q=(iPos.xyz+vec3(0.,.9,0.)+(vP-iPos.xyz)*.5-uSonO)*uSonT;q.y=clamp(q.y,.03,.97);vL=texture(uSondas,q);vR=texture(uSondasB,q).r;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const F = CAB + COMUN + ENTORNO + /* glsl */ `
uniform vec4 uD[9];uniform vec4 uEsc;uniform float uEscR,uFoco,uFaros;in vec3 vP,vN,vO,vM;in vec2 vS;flat in int vT;flat in vec4 vCol;in vec4 vL;in float vR;out vec4 sal;
float franja(float x,float a,float w){float f=fwidth(x);return 1.-smoothstep(w,w+f+.0015,abs(x-a));}
float dentro(float x,float a,float b){float f=fwidth(x)*.8+1e-4;return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
void main(){
  vec3 n=normalize(vN),V=normalize(cameraPosition-vP),m=normalize(vM);if(dot(n,V)<0.&&vT!=1)n=normalize(n+V*.02);
  vec3 b=vCol.rgb,em=vec3(0.);float ru=.22,met=.0,laca=1.;float ax=abs(vO.x),y=vO.y,z=vO.z;
  float zF=uD[0].x,zR=uD[0].y,roF=uD[0].z,roR=uD[0].w,glE=uD[1].x,cow=uD[1].y,dec=uD[1].z,cla=uD[1].w;
  if(vT==1){
    float g=0.;float s=vS.x,k=vS.y;bool carga=uD[7].w>.5;
    if(abs(m.x)>.5&&s<1.02){g=dentro(s,.07,.90)*dentro(z,carga?roR+.05:glE,cow-.10-.62*clamp(s,0.,1.)*(cow-roF));g*=1.-max(franja(z,uD[2].x,.035),franja(z,uD[2].y,.035));if(z<uD[2].x)g*=1.;}
    else if(z>roF-.03){g=dentro(k,-1.,.90)*dentro(z,roF-.01,cow-.035);}
    else if(z<roR+.02&&!carga){g=dentro(k,-1.,.86)*dentro(z,dec+.03,roR);}
    float borde=(z>roF-.06||z<roR+.05||abs(m.x)>.5)&&s<1.25?1.:0.;b=mix(b,vec3(.012),borde*.92*step(.03,g+borde*.03));
    if(m.y>.8&&z<roF&&z>roR&&vCol.a>.72)b=vec3(.012);
    if(g>.5){b=vec3(.010,.013,.015);ru=.03;laca=1.7;float as=smoothstep(.0,.35,.35-abs(fract(z*.9+.2)-.5))*step(.25,1.-s)*.5;b+=as*.012;if(uD[6].w>.5&&z<uD[2].x)b*=.5;}
  }else if(vT==0){
    float w=fwidth(y)+fwidth(z);
    if(abs(m.x)>.45){float d=max(max(franja(z,uD[7].x,.004),franja(z,uD[7].y,.004)),franja(z,uD[7].z,.004))*step(cla>.0?cla:.30,y);b*=1.-.75*d*(1.-smoothstep(.0,.05,w));float mz=min(abs(z-uD[7].y-.12),abs(z-uD[7].z-.12));b*=1.-.55*step(mz,.075)*step(abs(y-uD[8].w-.02),.012);}
    float bajo=max(cla,.27);if(y<bajo){b=mix(vec3(.016),b,smoothstep(bajo-.012,bajo,y));if(y<bajo-.006){ru=.7;laca=.25;}}
    if(z>zF-.62&&m.z>.10){
      float t=(ax-uD[3].x)/(uD[3].w-uD[3].x);float y0=mix(uD[3].y,uD[4].x,t),y1=mix(uD[3].z,uD[4].y,t);float l=dentro(ax,uD[3].x,uD[3].w)*dentro(y,y0,y1);
      float gr=step(ax,uD[6].x)*dentro(y,uD[6].y,uD[6].z);if(gr>.5){float ba=smoothstep(.25,.5,abs(fract(y*28.)-.5)*2.);b=mix(vec3(.012),vec3(.10),ba);ru=.35;}
      float in_=step(ax,uD[8].x)*dentro(y,uD[8].y,uD[8].z);if(in_>.5){b=vec3(.014);ru=.6;laca=.3;}
      if(l>.5){b=vec3(.05);ru=.05;laca=1.5;float c=(y0+y1)*.5,hh=(y1-y0)*.5;vec2 q=vec2((ax-mix(uD[3].x,uD[3].w,.36))*1.,y-c);float pr=1.-smoothstep(.45*hh,.95*hh,length(q));float dr=franja(y,y1-.016,.007);em+=vec3(1.,.95,.86)*(pr*9.*uFaros+dr*(1.2+4.*uFaros));}
      if(ax<.26&&abs(y-uD[2].z)<.072&&m.z>.4){b=vec3(.72);ru=.5;laca=.3;if(ax<.215&&abs(y-uD[2].z+.008)<.030)b*=mix(.12,1.,step(.52,fract((vO.x+.215)*13.9)));if(y>uD[2].z+.046)b=vec3(.50,.03,.03);}
    }
    if(z<zR+.60&&m.z<-.10){
      float t=(ax-uD[4].z)/(uD[5].y-uD[4].z);float y0=mix(uD[4].w,uD[5].z,t),y1=mix(uD[5].x,uD[5].w,t);float l=dentro(ax,uD[4].z,uD[5].y)*dentro(y,y0,y1);
      if(l>.5){b=vec3(.20,.008,.010);ru=.06;laca=1.4;float c=(y0+y1)*.5;float an=max(franja(y,y1-.018,.008),franja(y,y0+.018,.008));em+=vec3(1.,.035,.02)*(.25+an*(1.+3.4*uFaros)+.7*uFaros);}
      if(ax<.26&&abs(y-uD[2].w)<.072&&m.z<-.4){b=vec3(.72);ru=.5;laca=.3;if(ax<.215&&abs(y-uD[2].w+.008)<.030)b*=mix(.12,1.,step(.52,fract((vO.x+.215)*13.9)));if(y>uD[2].w+.046)b=vec3(.50,.03,.03);}
    }
  }else if(vT==2){b=vec3(.016,.016,.017);ru=.85;laca=.12;}
  else if(vT==3){float r=length(vO.yz),a=atan(vO.z,vO.y);float ra=smoothstep(.16,.30,abs(fract(a*5./6.2832)-.5));b=mix(vec3(.46,.47,.48),vec3(.012),ra*step(.075,r)*step(r,.215));ru=.28;met=.8;laca=.4;}
  else if(vT==4){b=vec3(.014);ru=.65;laca=.3;}
  vec4 L=vL*vL*uEsc;vec3 E=luzBase(L,vR*vR*uEscR)*(.55+.55*n.y+.15*abs(n.z));float oc=smoothstep(.0,.55,y);E*=.35+.65*oc;
  float nl=dot(n,uSolDir);float so=nl>0.?sombra(vP,n):0.;vec3 c=b*(E+uSolCol*max(nl,0.)*so)*(1.-met*.6);
  float cv=max(dot(n,V),0.);float f=(.045+.955*pow(1.-cv,5.))*laca+met*.4;vec3 r=reflect(-V,n);vec3 en=textureLod(uEnv,corrige(vP,r),ru*7.+.4).rgb;en*=mix(1.,.25+.75*smoothstep(-.25,.12,r.y),.8)*(.4+.6*oc);
  c+=en*f*(1.-ru*.6);vec3 hv=normalize(V+uSolDir);if(so>0.)c+=uSolCol*so*pow(max(dot(n,hv),0.),420.)*4.*laca;
  sal=vec4(niebla(c+em,vP),1.);
}`;
const PLANO = CAB + /* glsl */ `uniform mat4 projectionMatrix,viewMatrix;in vec3 position;in vec4 iPos;in vec4 iDim;out vec2 vQ;out vec3 vP;flat out vec4 vD;
void main(){vQ=position.xz;vD=iDim;vec3 o=vec3(position.x*iDim.x,0.,position.z*iDim.y+iDim.z);float c=cos(iPos.w),s=sin(iPos.w);vP=vec3(c*o.x+s*o.z,o.y,-s*o.x+c*o.z)+iPos.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const SOM_F = CAB + `in vec2 vQ;flat in vec4 vD;out vec4 sal;void main(){vec2 q=abs(vQ)*vec2(1.35,1.16);vec2 d=max(q-vec2(.72,.80),0.);float a=1.-smoothstep(0.,.42,length(d*vec2(1.,2.2)));a*=a;sal=vec4(0.,0.,0.,a*.86);}`;
const HAZ_F = CAB + `uniform float uFaros;in vec2 vQ;out vec4 sal;void main(){float z=vQ.y*.5+.5;float a=exp(-pow((abs(vQ.x)-.30*(1.-z*.3))/(.16+.34*z),2.));a*=smoothstep(0.,.10,z)*exp(-z*2.6)*(1.-smoothstep(.8,1.,z));sal=vec4(vec3(1.,.90,.72)*a*.42*uFaros,1.);}`;
const DES_V = CAB + /* glsl */ `uniform mat4 projectionMatrix,viewMatrix;in vec3 position;in vec4 iLuz;out vec2 vQ;flat out float vC;out float vA;void main(){vQ=position.xy;vC=iLuz.w;vec4 c=viewMatrix*vec4(iLuz.xyz,1.);float d=-c.z;vA=smoothstep(1.,6.,d);c.xy+=position.xy*(iLuz.w>.0?.62:.34)*(.7+d*.016);c.z+=.35;gl_Position=projectionMatrix*c;}`;
const DES_F = CAB + `uniform float uFaros;in vec2 vQ;flat in float vC;in float vA;out vec4 sal;void main(){float r=length(vQ);if(r>1.)discard;float g=pow(1.-r,3.);sal=vec4((vC>0.?vec3(1.,.92,.78)*1.5:vec3(1.,.06,.03)*.75)*g*uFaros*abs(vC)*vA,1.);}`;

const PINTURAS: [number, number, number, number][] = [[.62, .62, .61, .2], [.74, .74, .72, .2], [.018, .019, .021, .2], [.085, .09, .095, .3], [.30, .31, .32, .3], [.23, .012, .014, .2], [.025, .055, .12, .2], [.12, .14, .13, .9], [.42, .40, .36, .2], [.05, .075, .065, .2]];
interface Auto { tipo: number; col: number[]; x: number; z: number; y: number; g: number; s: number; v: number; via: number; rue: number; vm: number; quieto: boolean }

/** Recorrido de cada carril: avenida, giro en el malecón y salida lateral. */
function via(lado: number, x: number) {
  const zc = -188 + (x > 8 ? 1.9 : -1.9) * lado * 0 + (lado > 0 ? 1.8 : -1.8), R = Math.max(2.4, Math.abs(x) * .0 + 4.2), z0 = zc + R, L1 = 118 - z0, La = Math.PI / 2 * R, L2 = 70;
  return { largo: L1 + La + L2, en(s: number) { // lado>0: va al mar y gira a la derecha (x crece); lado<0: viene del malecón y sube por la avenida
    const q = lado > 0 ? s : this.largo - s; let px, pz, gi; if (q < L1) { px = x; pz = 118 - q; gi = Math.PI; } else if (q < L1 + La) { const a = (q - L1) / R; px = x + R * (1 - Math.cos(a)); pz = z0 - R * Math.sin(a); gi = Math.PI - a; } else { px = x + R + (q - L1 - La); pz = zc; gi = Math.PI / 2; }
    return lado > 0 ? [px, pz, gi] : [-px, pz, gi === Math.PI ? 0 : gi === Math.PI / 2 ? Math.PI / 2 : Math.PI - gi];
  } };
}

export async function montaAutos(c: Ciudad, buf: ArrayBuffer, capaVista: number) {
  const n = new DataView(buf).getUint32(4, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))) as { tipos: Tipo[] }, B = 8 + n + ((4 - (n % 4)) % 4), r = azar(77), son = sondas(c), alta = c.calidad !== "low";
  const uF = { value: 1 }; c.u.uFaros = uF; const autos: Auto[] = []; const nuevo = (o: Partial<Auto>): Auto => ({ tipo: [0, 0, 1, 1, 1, 2, 3, 4][Math.floor(r() * 8)], col: PINTURAS[Math.floor(r() * PINTURAS.length)], x: 0, z: 0, y: 0, g: 0, s: 0, v: 0, via: -1, rue: r() * 6, vm: 0, quieto: true, ...o });
  for (const [x, z, s] of c.datos.autos) { const a = nuevo({ x, z: z + (r() - .5) * .3, g: s > 0 ? Math.PI : 0 }); if (a.tipo === 4) a.tipo = 1; a.x += (r() - .5) * .12; autos.push(a); }
  const vias = [via(1, 6.72), via(1, 9.72), via(-1, 6.72), via(-1, 9.72)]; const por = alta ? 4 : 2; vias.forEach((v, i) => { for (let k = 0; k < por; k++) { const vm = 7.2 + r() * 2.4 - (i % 2 ? 1.4 : 0); autos.push(nuevo({ via: i, s: (k + r() * .55) / por * v.largo, v: vm, vm, quieto: false })); } });
  const N = autos.length, grupo = new THREE.Group(); const at = (a: ArrayLike<number> & ArrayBufferView, k: number, nz: boolean) => new THREE.BufferAttribute(a as unknown as Int16Array, k, nz);
  const lee = (p: Pieza) => ({ aP: at(new Int16Array(buf, B + p.p[0], p.n * 4), 4, false), aN: at(new Int8Array(buf.slice(B + p.q[0], B + p.q[0] + p.n * 4)), 4, true), aS: at(new Uint8Array(buf, B + p.c[0], p.n * 4), 4, true), ix: at(new Uint16Array(buf, B + p.x[0], p.i), 1, false) });
  interface Lote { g: THREE.InstancedBufferGeometry; pos: THREE.InstancedBufferAttribute; col: THREE.InstancedBufferAttribute; rue: THREE.InstancedBufferAttribute }
  const lote = (p: Pieza, tipo: number, m: THREE.Material, max: number): Lote => { const q = lee(p), g = new THREE.InstancedBufferGeometry(); g.setAttribute("aP", q.aP); g.setAttribute("aN", q.aN); g.setAttribute("aS", q.aS); g.setIndex(q.ix); const pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, rue = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; g.setAttribute("iPos", pos); g.setAttribute("iCol", col); g.setAttribute("iRue", rue); g.instanceCount = 0; const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.matrixAutoUpdate = false; x.name = `auto${tipo}`; grupo.add(x); return { g, pos, col, rue }; };
  const lotes = J.tipos.map((t, i) => { const D = { uD: { value: Array.from({ length: 9 }, (_, k) => new THREE.Vector4(...(t.u.slice(k * 4, k * 4 + 4) as [number, number, number, number]))) } }, m = c.mat(V, F, { ...son.uniformes, ...D }), mr = c.mat(V, F, { ...son.uniformes, ...D }, { defines: { RUEDA: 1 } }); c.conEntorno(m, 1); c.conEntorno(mr, 1); return { cerca: lote(t.cuerpo, i, m, N), lejos: lote(t.lejos, i, m, N), rueda: lote(t.llanta, i, mr, N * 4) }; });
  const plano = (fs: string, o: THREE.ShaderMaterialParameters, y: number) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const p = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, d = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; g.setAttribute("iPos", p); g.setAttribute("iDim", d); const m = new THREE.Mesh(g, c.mat(PLANO, fs, {}, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...o })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 2; m.layers.set(capaVista); m.position.y = y; grupo.add(m); return { g, p, d }; };
  const som = plano(SOM_F, {}, 0), haz = plano(HAZ_F, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }, 0);
  const mov = autos.filter(a => !a.quieto).length, dg = new THREE.InstancedBufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); dg.setIndex([0, 1, 2, 0, 2, 3]); const dl = new THREE.InstancedBufferAttribute(new Float32Array(mov * 16), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; dg.setAttribute("iLuz", dl); const dm = new THREE.Mesh(dg, c.mat(DES_V, DES_F, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation })); dm.frustumCulled = false; dm.renderOrder = 9; grupo.add(dm);
  c.escena.add(grupo); const fr = new THREE.Frustum(), mx = new THREE.Matrix4(), es = new THREE.Sphere(new THREE.Vector3(), 3.2), q = new THREE.Vector3();
  const mueve = (dt: number) => {
    const cam = c.camara; uF.value = Math.min(1, (c.u.uFoco.value as number) / 6); cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const a of autos) { if (a.quieto) continue; const v = vias[a.via]; // conserva distancia con el de adelante
      let hueco = 1e9; for (const b of autos) if (b !== a && b.via === a.via) { let d = b.s - a.s; if (d < 0) d += v.largo; if (d < hueco) hueco = d; } const meta = hueco < 8 ? 0 : Math.min(a.vm, (hueco - 7) * .9); a.v += Math.max(-6 * dt, Math.min(2.2 * dt, meta - a.v)); a.s += a.v * dt; if (a.s > v.largo) a.s -= v.largo; const [x, z, g] = v.en(a.s); a.x = x; a.z = z; a.g = g; a.rue += a.v * dt / .35; }
    const k = lotes.map(() => [0, 0, 0]); let ks = 0, kh = 0, kd = 0;
    for (const a of autos) {
      es.center.set(a.x, .8, a.z); const d = q.set(a.x, 1, a.z).distanceTo(cam.position), l = lotes[a.tipo], t = J.tipos[a.tipo], co = Math.cos(a.g), si = Math.sin(a.g), pone = (o: Lote, i: number, x: number, y: number, z: number) => { o.pos.setXYZW(i, x, y, z, a.g); o.col.setXYZW(i, a.col[0], a.col[1], a.col[2], a.col[3]); };
      if (d > 260 && cam.position.y < 20) continue; const cerca = d < (alta ? 60 : 26);
      if (cerca) { pone(l.cerca, k[a.tipo][0]++, a.x, 0, a.z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * t.rueda[0], lz = sz * t.rueda[2], i = k[a.tipo][2]++; l.rueda.pos.setXYZW(i, a.x + co * lx + si * lz, t.rueda[1], a.z - si * lx + co * lz, a.g); l.rueda.col.setXYZW(i, .1, .1, .1, 0); l.rueda.rue.setXY(i, a.rue, sx); } } else pone(l.lejos, k[a.tipo][1]++, a.x, 0, a.z);
      if (fr.intersectsSphere(es)) { som.p.setXYZW(ks, a.x, .012, a.z, a.g); som.d.setXYZW(ks++, 1.18, (t.largo[0] - t.largo[1]) / 2 * 1.12, (t.largo[0] + t.largo[1]) / 2, 0); }
      if (!a.quieto) { haz.p.setXYZW(kh, a.x, .016, a.z, a.g); haz.d.setXYZW(kh++, 2.5, 5.5, t.largo[0] + 5.2, 0); for (const fro of [0, 1]) for (const sx of [-1, 1]) { const lx = sx * t.luz[0][fro], ly = t.luz[1][fro], lz = fro ? t.largo[1] + .02 : t.largo[0] - .05, dx = si, dz = co, ha = (cam.position.x - a.x) * dx + (cam.position.z - a.z) * dz, f = (fro ? -ha : ha) / Math.max(d, .1), w = Math.max(0, Math.min(1, f * 1.4 - .1)); dl.setXYZW(kd++, a.x + co * lx + si * lz, ly, a.z - si * lx + co * lz, fro ? -w : w); } }
    }
    lotes.forEach((l, i) => { [l.cerca, l.lejos, l.rueda].forEach((o, j) => { o.g.instanceCount = k[i][j]; if (k[i][j]) { o.pos.needsUpdate = o.col.needsUpdate = o.rue.needsUpdate = true; } }); }); som.g.instanceCount = ks; som.p.needsUpdate = som.d.needsUpdate = true; haz.g.instanceCount = kh; haz.p.needsUpdate = haz.d.needsUpdate = true; dg.instanceCount = kd; dl.needsUpdate = true;
  };
  mueve(0); c.actualiza.push(mueve); return { autos };
}
