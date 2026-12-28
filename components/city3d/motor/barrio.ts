import * as THREE from "three";
import type { Ciudad } from "./ciudad";
import * as G from "./glsl";
import { CAB, VIENTO, arbol, azar, lamina, nuevo, type Buf } from "./vegetacion";

const M = { x: -232, z: -264, w: 464, d: 444 };
/** Alturas de los edificios de la avenida [x0, x1, z0, z1, alto]: también dan sombra a las calles vecinas. */
const AVENIDA = [[8, 40, 31], [-12, 8, 8.5], [-38, -12, 40], [-70, -50, 31.5], [-88, -70, 8.2], [-116, -88, 52], [-146, -128, 9], [-182, -146, 46.5]].map(([a, b, h]) => [-34, -17, a, b, h]).concat([[6, 40, 28.5], [-14, 6, 6.5], [-38, -14, 37.5], [-66, -50, 11], [-90, -66, 40], [-116, -90, 27], [-152, -128, 28.5], [-164, -152, 8], [-182, -164, 43]].map(([a, b, h]) => [17, 34, a, b, h]));
/** Curvas de los senderos del malecón. */
const SENDA = [(x: number) => -(226 + 9 * Math.sin(x * .035) + 4 * Math.sin(x * .11)), (x: number) => -(243 + 6 * Math.sin(x * .05 + 2))];
const borde = (x: number) => (Math.abs(x) < 64 ? 0 : 7 * Math.sin(x * .021 + 1) + 4 * Math.sin(x * .057));

const SUELO_V = CAB + `uniform mat4 projectionMatrix,viewMatrix;in vec3 position;out vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position.z-=3e-5*gl_Position.w;}`;
const SUELO_F = CAB + G.COMUN + G.LEJOS + /* glsl */ `
uniform sampler2D uPlano,uRuido;in vec3 vP;out vec4 sal;
void main(){
  vec2 q=enPlano(vP.xz);vec3 k=texture(uPlano,q).rgb*(.80+.40*texture(uRuido,vP.xz*.09).r);float g=texture(uAlt,q).g,oc=1./(1.+textureLod(uAlt,q,4.6).r*63.75*.062);
  vec3 luz=uCielo*oc*1.1+uPoniente*oc*.30+uRebote*.22*oc+uLampara*g*1.7+uSolCol*uSolDir.y*sombraLejos(vP);sal=vec4(niebla(k*luz,vP),1.);
}`;
const TERRENO_V = CAB + `uniform mat4 projectionMatrix,viewMatrix;in vec3 position,aN;out vec3 vP,vN;void main(){vP=position;vN=aN;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const TERRENO_F = CAB + G.COMUN + /* glsl */ `
uniform sampler2D uRuido;in vec3 vP,vN;out vec4 sal;
void main(){
  vec3 n=normalize(vN);float d=length(vP-cameraPosition),a=texture(uRuido,vP.xz*.011).r,b=texture(uRuido,vP.xz*.063+vP.y*.03).g,f=texture(uRuido,vP.xz*.41).r,c=texture(uRuido,vec2(vP.x*.05,vP.y*.13)).b,e=texture(uRuido,vec2(vP.x*.21,vP.y*.045+vP.z*.03)).r;
  float ce=1.-smoothstep(30.,160.,d);
  vec3 pasto=mix(vec3(.060,.088,.030),vec3(.125,.135,.058),clamp(a*.7+b*.5-.1,0.,1.))*mix(1.,.62+.76*f,ce*.8+.2);
  vec3 roca=mix(vec3(.235,.185,.135),vec3(.40,.325,.240),c)*(.58+.62*e);roca*=.88+.24*smoothstep(-.3,.3,sin(vP.y*1.15+c*7.));
  vec3 grava=mix(vec3(.22,.21,.20),vec3(.34,.33,.31),b)*(.7+.6*f);
  float pend=smoothstep(.86,.62,n.y);vec3 k=mix(pasto,roca,pend);k=mix(k,mix(vec3(.05,.072,.028),vec3(.10,.115,.05),b),pend*smoothstep(.50,.64,a*.7+e*.35)*.9);k=mix(k,grava,smoothstep(-53.5,-56.5,vP.y)*(1.-pend));
  if(vP.y>-3.2&&vP.z>-262.){float s=abs(vP.z+226.+9.*sin(vP.x*.035)+4.*sin(vP.x*.11)),w=fwidth(s)+.05;k=mix(k,vec3(.37,.345,.31)*(.85+.3*f),1.-smoothstep(1.35-w,1.35+w,s));s=abs(vP.z+243.+6.*sin(vP.x*.05+2.));k=mix(k,vec3(.25,.125,.095)*(.85+.3*f),1.-smoothstep(1.15-w,1.15+w,s));}
  float r=abs(vP.z+312.+5.*sin(vP.x*.012));if(vP.y<-52.){float v=1.-smoothstep(8.2,8.9,r);k=mix(k,vec3(.070),v);k=mix(k,vec3(.55),v*(1.-smoothstep(.10,.24,min(abs(r-.25),abs(r-7.6))))*.7);k=mix(k,vec3(.42,.40,.36),smoothstep(8.9,9.2,r)*(1.-smoothstep(11.,11.3,r)));}
  vec3 luz=uCielo*(.60+.38*n.y)+uPoniente*(.14+.60*max(0.,-n.z))+uRebote*.16+uLampara*(vP.y>-3.2?.10*exp(-abs(vP.z+226.)*.05):vP.y<-50.?.16*exp(-r*.06):.006);float nl=dot(n,uSolDir);if(nl>0.)luz+=uSolCol*nl*(uSimple>.5?1.:sombra(vP,n));
  sal=vec4(niebla(k*luz,vP),1.);
}`;
const HOJA_V = CAB + "uniform vec3 uSolDir,uSolCol;" + G.LEJOS.replace("#ifdef LIGERO", "#if 1") + VIENTO + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform float uTiempo;in vec3 position;in vec2 uv;in vec3 aN;in vec4 aLuz;in vec2 aRF;in vec4 aPos;in vec3 aGT;out vec3 vP,vN;out vec2 vUv;out float vL,vS;flat out vec3 vC;
void main(){float c=cos(aGT.x),s=sin(aGT.x);vec3 p=position*vec3(aPos.w,aPos.w*aGT.z,aPos.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+aPos.xyz;vP=p+viento(p,aRF.y*2.,uTiempo);vN=vec3(c*aN.x+s*aN.z,aN.y,-s*aN.x+c*aN.z);vUv=uv;vL=aLuz.x;
vS=aPos.y<-.5||aPos.z<-190.?1.:sombraLejos(aPos.xyz+vec3(0.,4.5,0.));vC=aGT.y<.5?mix(vec3(.80,.92,.70),vec3(1.,1.,.88),aGT.y*2.):mix(vec3(1.,1.,.88),vec3(1.28,1.10,.72),aGT.y*2.-1.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const HOJA_F = CAB + G.COMUN + /* glsl */ `
uniform sampler2D uHojas;in vec3 vP,vN;in vec2 vUv;in float vL,vS;flat in vec3 vC;out vec4 sal;
void main(){vec4 t=texture(uHojas,vUv);float a=(t.a-.36)/max(fwidth(t.a),.0001)+.5;if(a<.35)discard;vec3 b=t.rgb*.92*vC,n=normalize(vN),V=normalize(cameraPosition-vP);
  vec3 E=(uCielo*.80+uPoniente*.34+uRebote*.24+uLampara*.05)*(.35+.65*vL)*(.70+.30*n.y);float nl=dot(n,uSolDir);vec3 c=b*E*1.12+b*uSolCol*vS*max(nl*.55+.35,0.)*.72*vL+b*vec3(1.25,1.12,.55)*uSolCol*vS*pow(max(dot(-V,uSolDir),0.),3.)*.6;sal=vec4(niebla(c,vP),clamp(a,0.,1.));}`;
const TRONCO_V = CAB + `uniform mat4 projectionMatrix,viewMatrix;in vec3 position,aN;in vec4 aPos;in vec3 aGT;out vec3 vP,vN;void main(){float c=cos(aGT.x),s=sin(aGT.x);vec3 p=position*vec3(aPos.w,aPos.w*aGT.z,aPos.w);vP=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+aPos.xyz;vN=vec3(c*aN.x+s*aN.z,aN.y,-s*aN.x+c*aN.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const TRONCO_F = CAB + G.COMUN + `in vec3 vP,vN;out vec4 sal;void main(){vec3 n=normalize(vN),b=vec3(.165,.135,.105);sal=vec4(niebla(b*(uCielo*.5+uPoniente*(.15+.4*max(0.,-n.z))+uRebote*.2+uLampara*.05),vP),1.);}`;

type Planta = [x: number, y: number, z: number, escala: number, giro: number, tono: number, alto: number];
function instancia(c: Ciudad, g: THREE.BufferGeometry, m: THREE.Material, l: Planta[], capa: number, orden = 1) {
  const q = new THREE.InstancedBufferGeometry(); for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); q.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(p => p.slice(0, 4))), 4)); q.setAttribute("aGT", new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap(p => p.slice(4))), 3)); q.instanceCount = l.length;
  const x = new THREE.Mesh(q, m); x.frustumCulled = false; x.matrixAutoUpdate = false; x.layers.set(capa); x.renderOrder = orden; c.escena.add(x); c.desecha(q); return x;
}
const deBuf = (b: Buf) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute("aN", new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute("aLuz", new THREE.Float32BufferAttribute(b.l, 4)); g.setAttribute("aRF", new THREE.Float32BufferAttribute(b.rf, 2)); g.setIndex(b.ix); return g; };

/** Calles, veredas, patios y autos estacionados alrededor de la avenida; y el mapa de alturas que da sus sombras. */
export function montaBarrio(c: Ciudad, capa: number, hojas: THREE.Texture) {
  const r = azar(71), lado = c.calidad === "low" ? 1024 : 2048, k = lado / M.w, W = lado, H = Math.round(M.d * k), F = c.datos.fondo; const lienzo = (w: number, h: number) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; };
  const cp = lienzo(W, H), g = cp.getContext("2d")!, X = (x: number) => (x - M.x) * k, Z = (z: number) => (z - M.z) * k, rect = (x0: number, x1: number, z0: number, z1: number, col: string) => { g.fillStyle = col; g.fillRect(X(Math.min(x0, x1)), Z(z0), Math.abs(x1 - x0) * k, (z1 - z0) * k); };
  const ha = 1024 / M.w, ca = lienzo(1024, Math.round(M.d * ha)), a = ca.getContext("2d")!; a.fillStyle = "#000"; a.fillRect(0, 0, ca.width, ca.height); const luces: [number, number][] = [], arboles: Planta[] = [], bandas: [number, number][] = [[-40.4, 112], [-118.4, -47.6], [-184.4, -125.6]];
  rect(M.x, M.x + M.w, M.z, M.z + M.d, "#8f877b"); const tonos = ["#8f877b", "#9a9184", "#7f786e", "#8a6a55", "#56633a", "#4d5a35", "#a09789", "#5d6a40"];
  for (let x = M.x; x < 232; x += 7.5) for (let z = -190; z < 180; z += 6.5) rect(x, x + 7.6, z, z + 6.6, tonos[Math.floor(r() * tonos.length)]);
  for (const s of [-1, 1]) {
    const oc = F.filter(f => (f[0] + f[1]) * s > 0 && f[3] < 115).map(f => [Math.min(Math.abs(f[0]), Math.abs(f[1])), Math.max(Math.abs(f[0]), Math.abs(f[1]))]).sort((p, q) => p[0] - q[0]); let fin = 34; const calles: [number, number][] = [];
    for (const [p, q] of oc) { if (p - fin > 8.4) calles.push([fin, p]); fin = Math.max(fin, q); }
    rect(s * 34, s * 38.6, -184, 112, "#6d675f");
    for (const [p, q] of calles) for (const [z0, z1] of bandas) {
      rect(s * p, s * q, z0, z1, "#a49c8f"); const u0 = p + 2.1, u1 = q - 2.1; rect(s * u0, s * u1, z0, z1, "#454548"); for (let z = z0; z < z1; z += 3.1) { g.fillStyle = `rgba(20,20,24,${.05 + r() * .12})`; g.fillRect(X(Math.min(s * u0, s * u1)), Z(z), (u1 - u0) * k, 3 * k); }
      for (let z = z0 + 5; z < z1 - 5; z += 6) rect(s * (p + q) / 2 - .07, s * (p + q) / 2 + .07, z, z + 2.6, "#c9c5ba"); for (const e of [z0 + 1, z1 - 3.4]) for (let x = u0 + .4; x < u1 - .5; x += 1.05) rect(s * x, s * (x + .52), e, e + 2.4, "#cfccc4");
      for (const u of [u0 + 1.15, u1 - 1.15]) for (let z = z0 + 7; z < z1 - 9; z += 5.7) { if (r() < .36) continue; const t = ["#d9dbdc", "#b9bdc0", "#2d2f33", "#5c6166", "#7c2f2a", "#2f4458", "#e4e2dc", "#8b8f92"][Math.floor(r() * 8)], x = s * u; g.fillStyle = "rgba(10,10,14,.5)"; g.fillRect(X(x - 1.12), Z(z - .15), 2.24 * k, 4.75 * k); g.fillStyle = t; g.fillRect(X(x - .9), Z(z), 1.8 * k, 4.4 * k); g.fillStyle = "#15191e"; g.fillRect(X(x - .78), Z(z + .95), 1.56 * k, 2.6 * k); g.fillStyle = t; g.fillRect(X(x - .7), Z(z + 1.55), 1.4 * k, 1.35 * k); }
      for (const [u, d] of [[p + .95, 0], [q - .95, 4]]) for (let z = z0 + 6 + d; z < z1 - 5; z += 10.5) if (r() < .84) { arboles.push([s * u, .15, z + r() * 2, .74 + r() * .5, r() * 6.28, r(), .9 + r() * .3]); g.fillStyle = "rgba(18,20,14,.45)"; g.beginPath(); g.arc(X(s * u), Z(z + 1), 1.7 * k, 0, 7); g.fill(); }
      for (let z = z0 + 9; z < z1 - 4; z += 21) luces.push([s * (u0 + .3), z], [s * (u1 - .3), z + 10.5]);
    }
  }
  // árboles en patios y corredores
  for (let i = 0; i < 520 && arboles.length < 330; i++) { const x = (40 + r() * 170) * (r() < .5 ? -1 : 1), z = -178 + r() * 280; if (F.some(f => x > f[0] - 1.6 && x < f[1] + 1.6 && z > f[2] - 1.6 && z < f[3] + 1.6) || [[-52, -36], [-130, -114]].some(q => z > q[0] && z < q[1])) continue; arboles.push([x, .15, z, .5 + r() * .45, r() * 6.28, r(), .9 + r() * .3]); }
  for (const f of [...F, ...AVENIDA]) { const v = Math.min(255, Math.round(f[4] * 4)); a.fillStyle = `rgb(${v},0,0)`; a.fillRect((f[0] - M.x) * ha, (f[2] - M.z) * ha, (f[1] - f[0]) * ha, (f[3] - f[2]) * ha); }
  a.globalCompositeOperation = "lighter"; for (const [x, z] of [...luces, ...[-44, -122, -188].flatMap(z => [-1, 1].flatMap(s => Array.from({ length: 8 }, (_, i) => [s * (42 + i * 24), z] as [number, number])))]) { const u = (x - M.x) * ha, v = (z - M.z) * ha, q = 9 * ha, d = a.createRadialGradient(u, v, 0, u, v, q); d.addColorStop(0, "rgba(0,190,0,1)"); d.addColorStop(.35, "rgba(0,80,0,1)"); d.addColorStop(1, "rgba(0,0,0,1)"); a.fillStyle = d; a.fillRect(u - q, v - q, q * 2, q * 2); }
  const tex = (q: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(q); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; c.desecha(t); return t; };
  c.u.uAlt = { value: tex(ca, false) }; const p: number[] = [], ix: number[] = []; for (const s of [-1, 1]) for (const [z0, z1] of bandas) { const b = p.length / 3, x0 = Math.min(s * 34.4, s * 230), x1 = Math.max(s * 34.4, s * 230); p.push(x0, .165, z1, x1, .165, z1, x1, .165, z0, x0, .165, z0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const gs = new THREE.BufferGeometry(); gs.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); gs.setIndex(ix); const ms = new THREE.Mesh(gs, c.mat(SUELO_V, SUELO_F, { uPlano: { value: tex(cp, true) } })); ms.frustumCulled = false; ms.matrixAutoUpdate = false; ms.layers.set(capa); ms.renderOrder = 1.5; ms.name = "barrio"; c.escena.add(ms); c.desecha(gs);

  // parque del malecón: árboles y matas al borde del acantilado
  const parque: Planta[] = [], matas: Planta[] = [], libre = (x: number, z: number, m: number) => SENDA.every(f => Math.abs(z - f(x)) > m);
  for (const s of [-1, 1]) { for (let x = 62; x < 420; x += 5.4 + r() * 5) { const z = -204 - r() * 46, q = s * (x + r() * 3); if (libre(q, z, 2.8) && z > -(257 - borde(q))) parque.push([q, alto(q, z) - .05, z, .75 + r() * .75, r() * 6.28, r() * .9, .85 + r() * .4]); }
    for (let i = 0; i < (c.calidad === "low" ? 130 : 330); i++) { const x = s * (r() < .16 ? r() * 62 : 62 + r() * r() * 380), t = r(), zb = -(263 - borde(x)), z = Math.abs(x) < 62 ? zb - 1 - t * 7 : zb + 5 - t * t * 17; if (z > zb && !libre(x, z, 1.8)) continue; matas.push([x, alto(x, z) - .1, z, .8 + r() * 1.5, r() * 6.28, r(), .7 + r() * .6]); } }
  const hoja = c.mat(HOJA_V, HOJA_F, { uHojas: { value: hojas } }, { side: THREE.DoubleSide, alphaToCoverage: true }), tronco = c.mat(TRONCO_V, TRONCO_F), b = nuevo(), t = { p: [] as number[], n: [] as number[], l: [] as number[], ix: [] as number[] }; arbol(b, t, 0, 0, 0, 1, 0, () => [1, 1, 1, 1, 1]);
  const gh = deBuf(b), gt = new THREE.BufferGeometry(); gt.setAttribute("position", new THREE.Float32BufferAttribute(t.p, 3)); gt.setAttribute("aN", new THREE.Float32BufferAttribute(t.n, 3)); gt.setIndex(t.ix); const bm = nuevo(), O = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(); for (let i = 0; i < 4; i++) { const q = i * .785; lamina(bm, O.set(Math.cos(q * 3) * .25, -.05, Math.sin(q * 3) * .25), U.set(Math.cos(q) * 1.25, 0, Math.sin(q) * 1.25), V.set(-Math.sin(q) * .12, 1.0, Math.cos(q) * .12), 7, [1, 1, 1, 1, 1], i % 2 > 0); } const gm = deBuf(bm); c.desecha(gh, gt, gm);
  const lejos = [instancia(c, gh, hoja, c.calidad === "low" ? arboles.filter((_, i) => i % 2) : arboles, capa), instancia(c, gt, tronco, arboles, capa)], mar = [instancia(c, gh, hoja, parque, capa), instancia(c, gt, tronco, parque, capa), instancia(c, gm, hoja, matas, capa)];
  c.actualiza.push(() => { const q = c.camara.position; lejos.forEach(m => { m.visible = q.y > 8; }); mar.forEach(m => { m.visible = q.y > 8 || q.z < -70; }); });
}

/** Relieve: el parque del malecón baja en ladera hasta la plaza hundida y termina en el acantilado de la Costa Verde. */
function alto(x: number, z: number) {
  const pasa = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, t = Math.min(1, Math.max(0, (-z - 263 + borde(x)) / 27)), s = t * t * (3 - 2 * t), q = Math.sin(Math.PI * t);
  const hondo = -.02 - 2.95 * Math.min(1, Math.max(0, (-z - 200) / 14.7)), base = hondo + (-.02 - hondo) * pasa(60, 92, Math.abs(x));
  return base - (57 + base) * s - 4.4 * Math.min(1, Math.max(0, (-z - 292) / 50)) + q * (2.3 * Math.sin(x * .35 + z * .22) * Math.sin(x * .13) + 1.5 * Math.sin(x * .83 + 1.3 * Math.sin(z * .4)) * Math.sin(x * .27 + 2) + 1.1 * Math.sin(x * 1.9 + z));
}
/** Línea del acantilado hacia el sur (-1) y hacia el norte (1). */
export const bahia = (s: number, t: number): [number, number] => [s * (455 + 1900 * t), -262 - (s < 0 ? 700 : 1500) * Math.pow(t, 1.5)];
const TIERRA_F = CAB + G.COMUN + /* glsl */ `
uniform sampler2D uRuido;in vec3 vP;out vec4 sal;
void main(){vec2 q=vP.xz;float a=texture(uRuido,q*.0021).r,b=texture(uRuido,q*.011).g,e=texture(uRuido,q*.05).r;vec2 m=abs(fract(q/vec2(47.,63.))-.5),w=fwidth(q/vec2(47.,63.))+.001;float calle=max(smoothstep(.40-w.x,.40+w.x,m.x),smoothstep(.42-w.y,.42+w.y,m.y));
  vec3 k=mix(mix(vec3(.30,.285,.26),vec3(.42,.39,.35),b),mix(vec3(.055,.085,.030),vec3(.12,.14,.06),e),smoothstep(.50,.62,a*.55+b*.45));k=mix(k*(.75+.5*e),vec3(.115),calle*.85);sal=vec4(niebla(k*(uCielo*.72+uPoniente*.28+uRebote*.12+uLampara*.05+uSolCol*uSolDir.y*.72),vP),1.);}`;
export function montaCosta(c: Ciudad, capa: number) {
  { const p: number[] = [], ix: number[] = [], q = (v: number[][]) => { const b = p.length / 3; v.forEach(w => p.push(...w)); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    q([[-232, -.12, 520], [232, -.12, 520], [232, -.12, 111], [-232, -.12, 111]]); for (const s of [-1, 1]) { q([[s * 229.5, -.12, 520], [s * 461, -.12, 520], [s * 461, -.12, -194], [s * 229.5, -.12, -194]]); const b = p.length / 3; for (let i = 0; i <= 40; i++) { const [x, z] = bahia(s, i / 40); p.push(x, -4, z + 14, x, -4, 900); if (i) { const k = b + i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, c.mat(G.PLANO_V, TIERRA_F, {}, { side: THREE.DoubleSide })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.set(capa); m.renderOrder = 2; m.name = "tierra"; c.escena.add(m); c.desecha(g); }
  const xs: number[] = [], zs = [-193.9, -203, -212, -222, -232, -242, -249, -253, -256, -258.5, -260.5, -262, -263.5, -265, -266.5, -268, -270, -272, -274, -276, -278.5, -281, -284, -287, -291, -296, -303, -312, -324, -342], p: number[] = [], ix: number[] = []; for (let x = -460; x < 460; x += Math.abs(x) < 240 ? 2.2 : 5) xs.push(x); xs.push(460); const n = xs.length;
  for (const z of zs) for (const x of xs) p.push(x, Math.abs(x) < 60.5 && z > -262.5 ? -6 : alto(x, z), z); for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute("aN", g.attributes.normal); const m = new THREE.Mesh(g, c.mat(TERRENO_V, TERRENO_F)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.layers.set(capa); m.renderOrder = 1; m.name = "costa"; c.escena.add(m); c.desecha(g);
}
