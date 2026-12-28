import * as THREE from "three";
import type { Ciudad } from "./ciudad";

/** Azar repetible: la ciudad es la misma en cada visita. */
export function azar(s: number) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const CAB = /* glsl */ `precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler3D;`;
export const VIENTO = /* glsl */ `
vec3 viento(vec3 p,float f,float t){float a=sin(t*1.15+p.x*.35+p.z*.27)+.5*sin(t*2.3+p.z*.8);return vec3(a*.035+sin(t*5.1+p.y*3.+p.x*2.)*.008,sin(t*3.7+p.x*2.3)*.006,cos(t*1.02+p.z*.31)*.026)*f;}`;
const HOJA_V = CAB + VIENTO + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform float uTiempo;in vec3 position;in vec2 uv;in vec3 aN;in vec4 aLuz;in vec2 aRF;out vec3 vP,vN;out vec2 vUv;out vec4 vL;out float vR;
void main(){vP=position+viento(position,aRF.y*2.,uTiempo);vN=aN;vUv=uv;vL=aLuz;vR=aRF.x;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const hojaF = (comun: string) => CAB + comun + /* glsl */ `
uniform sampler2D uHojas;uniform vec4 uEsc;uniform float uEscR;in vec3 vP,vN;in vec2 vUv;in vec4 vL;in float vR;out vec4 sal;
void main(){
  vec4 t=texture(uHojas,vUv);float a=(t.a-.42)/max(fwidth(t.a),.0001)+.5;if(a<.35)discard;
  vec3 b=t.rgb*.92;vec4 L=vL*vL*uEsc;vec3 E=luzBase(L,vR*vR*uEscR);vec3 n=normalize(vN),V=normalize(cameraPosition-vP);
  float s=uSolCol.r+uSolCol.g>.001?sombra(vP,vec3(0.,1.,0.)):0.;float nl=dot(n,uSolDir);
  vec3 c=b*E*1.15+b*uSolCol*s*(max(nl*.6+.4,0.)*.75)+b*vec3(1.25,1.12,.55)*uSolCol*s*pow(max(dot(-V,uSolDir),0.),3.)*.9;
  sal=vec4(niebla(c,vP),clamp(a,0.,1.));
}`;
const HOJA_SF = CAB + `uniform sampler2D uHojas;in vec2 vUv;out vec4 sal;void main(){if(texture(uHojas,vUv).a<.4)discard;sal=vec4(1.);}`;

export type Buf = { p: number[]; uv: number[]; n: number[]; l: number[]; rf: number[]; ix: number[] };
export const nuevo = (): Buf => ({ p: [], uv: [], n: [], l: [], rf: [], ix: [] });
/** Lámina de follaje: centro inferior, vectores ancho y alto, celda del atlas. */
export function lamina(b: Buf, o: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, cel: number, luz: number[], inv = false, flexAb = 0, flexAr = 1, blando = .55) {
  const i = b.p.length / 3, cx = cel % 4, cy = 1 - (cel >> 2), n = new THREE.Vector3().crossVectors(x, y).normalize().multiplyScalar(1 - blando); n.y += blando;
  for (const [u, v] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { b.p.push(o.x + x.x * u + y.x * v, o.y + x.y * u + y.y * v, o.z + x.z * u + y.z * v); const e = .012; b.uv.push((cx + e + (1 - 2 * e) * (inv ? .5 - u : u + .5)) / 4, (cy + e + (1 - 2 * e) * v) / 2); b.n.push(n.x, n.y, n.z); b.l.push(luz[0], luz[1], luz[2], luz[3]); b.rf.push(luz[4], v > .5 ? flexAr : flexAb); }
  b.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
function malla(b: Buf, m: THREE.Material) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute("aN", new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute("aLuz", new THREE.Float32BufferAttribute(b.l, 4)); g.setAttribute("aRF", new THREE.Float32BufferAttribute(b.rf, 2)); g.setIndex(b.ix); g.computeBoundingSphere(); return new THREE.Mesh(g, m);
}

/** Palmera pinnada con foliolos reales. `fino` controla cuántos. */
function palmera(sem: number, fino: number) {
  const r = azar(sem), p: number[] = [], n: number[] = [], d: number[] = [], ix: number[] = []; const v = (a: THREE.Vector3, b: THREE.Vector3, t: number, f: number, k: number) => { p.push(a.x, a.y, a.z); n.push(b.x, b.y, b.z); d.push(t, f, k); return p.length / 3 - 1; };
  const H = 8.7, L = 11, S = fino > 1 ? 10 : 7, cx = (r() - .5) * .5, cz = (r() - .5) * .5, eje = (t: number) => new THREE.Vector3(cx * t * t, H * t, cz * t * t);
  for (let j = 0; j <= L; j++) { const t = j / L, c = eje(t), ra = .135 + .13 * Math.exp(-t * 9) + .03 * (1 - t) + (t > .93 ? .03 : 0); for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, q = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); v(c.clone().addScaledVector(q, ra), q, 0, 0, i / S); if (j && i) { const b = p.length / 3 - 1; ix.push(b - S - 2, b - 1, b - S - 1, b - S - 1, b - 1, b); } } }
  const cop = eje(1), F = 22;
  for (let k = 0; k < F; k++) {
    const e0 = 1.42 - 1.75 * Math.pow(k / F, .85), az = k * 2.39996 + r() * .3, largo = 2.55 + r() * .55 - .35 * Math.abs(e0 - .5), cae = 1.15 + r() * .35 + .25 * (k / F), N = 9; const pts: THREE.Vector3[] = [], tan: THREE.Vector3[] = []; const q = cop.clone().add(new THREE.Vector3(Math.cos(az) * .1, .1 + .25 * (1 - k / F), Math.sin(az) * .1));
    for (let i = 0; i <= N; i++) { const t = i / N, e = e0 - cae * Math.pow(t, 1.35), dir = new THREE.Vector3(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)); pts.push(q.clone()); tan.push(dir); q.addScaledVector(dir, largo / N); }
    const en = (t: number) => { const x = Math.min(N - 1e-3, t * N), i = Math.floor(x), f = x - i; return [pts[i].clone().lerp(pts[i + 1], f), tan[i].clone().lerp(tan[i + 1], f).normalize()] as const; };
    // raquis
    for (let i = 0; i <= N; i++) { const lado = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az)), w = .034 * (1 - i / N * .85), up = new THREE.Vector3().crossVectors(lado, tan[i]).multiplyScalar(-1); const f = i / N; v(pts[i].clone().addScaledVector(lado, w), up, 2, f, f); v(pts[i].clone().addScaledVector(lado, -w), up, 2, f, f); if (i) { const b = p.length / 3 - 1; ix.push(b - 3, b - 2, b - 1, b - 1, b - 2, b); } }
    const M = fino > 1 ? 27 : 13, gr = fino > 1 ? .030 : .062;
    for (let j = 0; j < M; j++) for (const s of [-1, 1]) {
      const t = .10 + .90 * (j + (s > 0 ? .5 : 0) * .5) / M, [c, tg] = en(Math.min(.995, t)), lado = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az)).multiplyScalar(s), up = new THREE.Vector3().crossVectors(lado, tg).multiplyScalar(-s); const l = .74 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .80 + .16)), .65) * (.9 + r() * .2), dir = lado.clone().multiplyScalar(.80).addScaledVector(tg, .52 + .35 * t).addScaledVector(up, .30 - .1 * r()).normalize(); const an = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(gr * .5), nr = up.clone().multiplyScalar(.75).add(new THREE.Vector3(0, .5, 0)).normalize(), me = c.clone().addScaledVector(dir, l * .52), pu = c.clone().addScaledVector(dir, l * .97); me.y -= l * .05; pu.y -= l * (.24 + .16 * r()); const f = .35 + .65 * t;
      const a = v(c.clone().add(an), nr, 1, f, t), b = v(c.clone().sub(an), nr, 1, f, t), m1 = v(me.clone().addScaledVector(an, 1.15), nr, 1, f + .1, t), m2 = v(me.clone().addScaledVector(an, -1.15), nr, 1, f + .1, t), z = v(pu, nr, 1, f + .3, t); ix.push(a, b, m1, m1, b, m2, m1, m2, z);
    }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aN", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("aD", new THREE.Float32BufferAttribute(d, 3)); g.setIndex(ix); return g;
}
const PALMA_V = CAB + VIENTO + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform float uTiempo;uniform sampler3D uSondas;uniform sampler3D uSondasB;uniform vec3 uSonO,uSonT;in vec3 position,aN,aD;in vec4 aPos;in float aRot;out vec3 vP,vN,vD;out vec4 vL;out float vR,vH;
void main(){float c=cos(aRot),s=sin(aRot);vec3 p=position*aPos.w;vH=position.y;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vN=vec3(c*aN.x+s*aN.z,aN.y,-s*aN.x+c*aN.z);vP=p+aPos.xyz;float h=clamp(position.y/9.,0.,1.);vP+=viento(aPos.xyz,h*h*3.2,uTiempo)+(aD.x>.5?viento(vP,aD.y*2.6,uTiempo*1.35):vec3(0.));vD=aD;
vec3 q=(vP-uSonO)*uSonT;q.y=clamp(q.y,0.02,.98);vL=texture(uSondas,q);vR=texture(uSondasB,q).r;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const palmaF = (comun: string) => CAB + comun + /* glsl */ `
uniform vec4 uEsc;uniform float uEscR,uFoco;in vec3 vP,vN,vD;in vec4 vL;in float vR,vH;out vec4 sal;
void main(){
  vec3 n=normalize(vN),V=normalize(cameraPosition-vP);bool hoja=vD.x>.5;if(hoja&&!gl_FrontFacing)n=mix(n,-n,.35);
  vec3 b;if(!hoja){float a=fract(vH*8.5+sin(vD.z*6.28)*.06);b=mix(vec3(.27,.225,.175),vec3(.165,.132,.10),smoothstep(.72,.95,a)+.25*sin(vD.z*40.)*.3);b*=.72+.36*fract(sin(floor(vH*8.5)*7.1)*43.);b*=.82+.26*fract(sin(floor(vD.z*31.)*3.3+floor(vH*8.5))*91.7);if(vH>8.15)b=vec3(.13,.19,.06);}
  else b=vD.x>1.5?vec3(.17,.20,.075):mix(vec3(.050,.105,.026),vec3(.095,.155,.040),vD.z);
  vec4 L=vL*vL*uEsc;vec3 E=luzBase(L,vR*vR*uEscR)*(.72+.38*n.y);float s=uSolCol.r+uSolCol.g>.001?sombra(vP,n):0.;float nl=dot(n,uSolDir);
  vec3 c=b*E+b*uSolCol*s*max(hoja?nl*.6+.35:nl,0.)*.85;if(hoja)c+=b*vec3(1.5,1.25,.5)*uSolCol*s*pow(max(dot(-V,uSolDir),0.),4.)*1.1;
  float ab=exp(-max(vH-.3,0.)*.26);c+=b*uFoco*vec3(1.,.66,.36)*ab*(hoja?(.35+.65*max(-n.y,0.))*.50:.23);
  if(hoja){vec3 h=normalize(V+uSolDir);c+=uSolCol*s*pow(max(dot(n,h),0.),30.)*.05;}
  sal=vec4(niebla(c,vP),1.);
}`;
const PALMA_SF = CAB + `out vec4 sal;void main(){sal=vec4(1.);}`;

/** Árbol de vereda: tronco ramificado y copa de láminas. */
export function arbol(b: Buf, tr: { p: number[]; n: number[]; l: number[]; ix: number[] }, x: number, y: number, z: number, e: number, rot: number, luz: (x: number, y: number, z: number) => number[]) {
  const r = azar(Math.round(x * 31 + z * 57) + 9999), tubo = (a: THREE.Vector3, c: THREE.Vector3, r0: number, r1: number) => { const d = c.clone().sub(a).normalize(), u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize(), w = new THREE.Vector3().crossVectors(d, u), S = 7, i0 = tr.p.length / 3; for (const [q, rr] of [[a, r0], [c, r1]] as const) for (let i = 0; i <= S; i++) { const t = i / S * 6.2832, m = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); tr.p.push(q.x + m.x * rr, q.y + m.y * rr, q.z + m.z * rr); tr.n.push(m.x, m.y, m.z); tr.l.push(...luz(q.x, q.y, q.z)); } for (let i = 0; i < S; i++) tr.ix.push(i0 + i, i0 + i + S + 1, i0 + i + 1, i0 + i + 1, i0 + i + S + 1, i0 + i + S + 2); };
  const O = new THREE.Vector3(x, y, z), h = 2.5 * e, T = O.clone().add(new THREE.Vector3((r() - .5) * .2, h, (r() - .5) * .2)); tubo(O, T, .13 * e, .095 * e); const puntas: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) { const a = rot + i * 1.047 + r() * .4, q = T.clone().add(new THREE.Vector3(Math.cos(a) * (.7 + r() * .5), .75 + r() * .7, Math.sin(a) * (.7 + r() * .5)).multiplyScalar(e)); tubo(T, q, .06 * e, .035 * e); puntas.push(q); for (let k = 0; k < 2; k++) { const w = q.clone().add(new THREE.Vector3((r() - .5) * 1.1, .35 + r() * .6, (r() - .5) * 1.1).multiplyScalar(e)); tubo(q, w, .032 * e, .012 * e); puntas.push(w); } }
  const C = O.clone().add(new THREE.Vector3(0, 4.35 * e, 0));
  for (let i = 0; i < 190; i++) { const u = r() * 2 - 1, a = r() * 6.283, rr = Math.pow(r(), .42), q = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(a) * 1.75, u * 1.35, Math.sqrt(1 - u * u) * Math.sin(a) * 1.75).multiplyScalar(rr * e); if (q.y < -.95 * e) continue; const P = C.clone().add(q), nr = q.clone().normalize(); nr.y += .35; const g = r() * 6.283, X = new THREE.Vector3(Math.cos(g), (r() - .5) * .5, Math.sin(g)).multiplyScalar(.95 * e), Y = nr.clone().multiplyScalar(.62).add(new THREE.Vector3((r() - .5) * .8, .3 + r() * .35, (r() - .5) * .8)).normalize().multiplyScalar(.85 * e); const li = luz(P.x, P.y, P.z), oc = .45 + .55 * rr * (.6 + .4 * (u * .5 + .5)); lamina(b, P.addScaledVector(Y, -.35), X, Y, 0, li.map(v => v * oc), r() > .5, .5, 1, .6); }
}

export interface Vegetacion { grupo: THREE.Group }
export function montaVegetacion(c: Ciudad, hojas: THREE.Texture, comun: string, capaVista: number): Vegetacion {
  const d = c.datos, grupo = new THREE.Group(); grupo.matrixAutoUpdate = false; const uH = { uHojas: { value: hojas } }; const alta = c.calidad !== "low";
  const m = c.mat(HOJA_V, hojaF(comun), uH, { side: THREE.DoubleSide, alphaToCoverage: true }), ms = c.mat(HOJA_V, HOJA_SF, uH, { side: THREE.DoubleSide }); const son = sondas(c);
  // plantas por tramos de 45 m
  const tr = new Map<number, Buf>(), P = d.plantas, X = new THREE.Vector3(), Y = new THREE.Vector3(), O = new THREE.Vector3();
  for (let i = 0; i < P.length; i += 12) {
    const t = P[i] | 0, x = P[i + 1], y = P[i + 2], z = P[i + 3], e = P[i + 4], a = P[i + 5], va = P[i + 6] | 0, l = Array.from(P.subarray(i + 7, i + 12)); if (!alta && i % 24 && t !== 5) continue; const k = Math.floor((z + 264) / 45); let b = tr.get(k); if (!b) tr.set(k, b = nuevo());
    const cruz = (n: number, w: number, h: number, cel: number, dy = 0, inc = .12) => { for (let q = 0; q < n; q++) { const g = a + q * Math.PI / n; X.set(Math.cos(g) * w, 0, Math.sin(g) * w); Y.set(-Math.sin(g) * inc * h, h, Math.cos(g) * inc * h); lamina(b!, O.set(x, y + dy, z), X, Y, cel, l, (va + q) % 2 > 0); } };
    if (t === 0) cruz(3, .95 * e, .82 * e, va === 2 ? 6 : 1, -.03); else if (t === 1) cruz(3, 1.05 * e, 1.0 * e, 2, -.02); else if (t === 2) cruz(3, .72 * e, .72 * e, 3, -.02); else if (t === 3) { cruz(3, .95 * e, .95 * e, 7, -.05, .0); X.set(Math.cos(a) * .8 * e, 0, Math.sin(a) * .8 * e); Y.set(-Math.sin(a) * .8 * e, .25 * e, Math.cos(a) * .8 * e); lamina(b, O.set(x + Math.sin(a) * .4 * e, y + .42 * e, z - Math.cos(a) * .4 * e), X, Y, 7, l); }
    else if (t === 4) { X.set(Math.cos(a) * .75 * e, 0, -Math.sin(a) * .75 * e); Y.set(0, .85 * e, 0); lamina(b, O.set(x, y - .82 * e, z), X, Y, 4, l, va % 2 > 0, 1, 0, .2); } else cruz(3, 1.25 * e, 1.25 * e, 5, -.62 * e, .15);
  }
  // árboles
  const tb = { p: [] as number[], n: [] as number[], l: [] as number[], ix: [] as number[] };
  for (const [x, y, z, e, r] of d.arboles) { const k = Math.floor((z + 264) / 45); let b = tr.get(k); if (!b) tr.set(k, b = nuevo()); arbol(b, tb, x, y, z, e, r, son.lee); }
  for (const b of tr.values()) { const q = malla(b, m); q.renderOrder = 1; q.matrixAutoUpdate = false; grupo.add(q); const s = new THREE.Mesh(q.geometry, ms); s.matrixAutoUpdate = false; c.sombraExtra(s); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.Float32BufferAttribute(tb.p, 3)); tg.setAttribute("aN", new THREE.Float32BufferAttribute(tb.n, 3)); tg.setAttribute("aLuz", new THREE.Float32BufferAttribute(tb.l, 5)); tg.setIndex(tb.ix);
  const TV = CAB + `uniform mat4 projectionMatrix,viewMatrix;in vec3 position,aN;in vec4 aLuz;out vec3 vP,vN;out vec4 vL;void main(){vP=position;vN=aN;vL=aLuz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`, TF = CAB + comun + `uniform vec4 uEsc;in vec3 vP,vN;in vec4 vL;out vec4 sal;void main(){vec3 n=normalize(vN);vec4 L=vL*vL*uEsc;vec3 b=vec3(.185,.15,.118)*(.75+.5*fract(sin(floor(vP.y*23.)*3.7+floor((n.x+n.z)*4.))*43.));float nl=max(dot(n,uSolDir),0.);sal=vec4(niebla(b*(luzBase(L,.2)+uSolCol*nl*(nl>0.?sombra(vP,n):0.)),vP),1.);}`;
  tg.setAttribute("aLuz", new THREE.Float32BufferAttribute(tb.l.filter((_, i) => i % 5 < 4), 4)); const tm = new THREE.Mesh(tg, c.mat(TV, TF)); tm.frustumCulled = false; grupo.add(tm);
  // palmeras: dos niveles de detalle repartidos según la distancia
  const inst = d.palmeras.map(([x, y, z, e, r]) => ({ x, y, z, e, r })), pm = c.mat(PALMA_V, palmaF(comun), son.uniformes, { side: THREE.DoubleSide }), ps = c.mat(PALMA_V, PALMA_SF, son.uniformes, { side: THREE.DoubleSide });
  const niv = [palmera(11, 2), palmera(11, 1)].map((g, i) => { g.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(inst.length * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aRot", new THREE.InstancedBufferAttribute(new Float32Array(inst.length), 1).setUsage(THREE.DynamicDrawUsage)); const q = new THREE.Mesh(g, pm); q.frustumCulled = false; q.name = `palmeras${i}`; q.matrixAutoUpdate = false; grupo.add(q); return g; });
  const llena = (g: THREE.InstancedBufferGeometry, l: typeof inst) => { const a = g.attributes.aPos as THREE.InstancedBufferAttribute, r = g.attributes.aRot as THREE.InstancedBufferAttribute; l.forEach((q, i) => { a.setXYZW(i, q.x, q.y, q.z, q.e); r.setX(i, q.r); }); a.needsUpdate = r.needsUpdate = true; g.instanceCount = l.length; };
  const sg = palmera(11, 1); sg.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(inst.length * 4), 4)); sg.setAttribute("aRot", new THREE.InstancedBufferAttribute(new Float32Array(inst.length), 1)); llena(sg, inst); const sm = new THREE.Mesh(sg, ps); sm.frustumCulled = false; c.sombraExtra(sm);
  // sombra cercana: la palmera completa, solo para las que están a la vista
  if (alta) { const cg = palmera(11, 2); cg.setAttribute("aPos", new THREE.InstancedBufferAttribute(new Float32Array(inst.length * 4), 4)); cg.setAttribute("aRot", new THREE.InstancedBufferAttribute(new Float32Array(inst.length), 1)); const cm = new THREE.Mesh(cg, ps); cm.frustumCulled = false; cm.visible = false; c.sombraExtra(cm); c.antesCerca.push(q => { cm.visible = !!q; sm.visible = !q; if (q) llena(cg, inst.filter(i => Math.hypot(i.x - q.x, i.z - q.z) < 46)); }); }
  let ult = new THREE.Vector3(1e9, 0, 0); const fr = new THREE.Frustum(), mx = new THREE.Matrix4(), es = new THREE.Sphere(new THREE.Vector3(), 6.5);
  c.actualiza.push(() => { const q = c.camara; if (ult.distanceToSquared(q.position) < .25 && c.tiempo - reparto < .25) return; ult = q.position.clone(); reparto = c.tiempo; q.updateMatrixWorld(); fr.setFromProjectionMatrix(mx.multiplyMatrices(q.projectionMatrix, q.matrixWorldInverse)); const n: typeof inst = [], f: typeof inst = [], lim = alta ? 42 : 18; for (const i of inst) { es.center.set(i.x, i.y + 5, i.z); if (!fr.intersectsSphere(es)) { continue; } (Math.hypot(i.x - q.position.x, i.y - q.position.y, i.z - q.position.z) < lim ? n : f).push(i); } llena(niv[0], n); llena(niv[1], f); }); let reparto = -1;
  void capaVista; c.escena.add(grupo); return { grupo };
}

/** Sondas de luz: la misma luz calculada, disponible en el aire para lo que se mueve. */
export function sondas(c: Ciudad) {
  const s = c.datos.sondas, nx = s.x[2], ny = s.y.length, nz = s.z[2], D = s.datos, NY = 9, a = new Uint8Array(nx * NY * nz * 4), b = new Uint8Array(nx * NY * nz * 4);
  // la altura va con pasos desiguales: se remuestrea a pasos parejos de 1.5 m
  for (let k = 0; k < nz; k++) for (let j = 0; j < NY; j++) { const y = .6 + j * 1.425; let q = 0; while (q < ny - 2 && s.y[q + 1] < y) q++; const f = Math.min(1, Math.max(0, (y - s.y[q]) / (s.y[q + 1] - s.y[q]))); for (let i = 0; i < nx; i++) { const o0 = ((k * ny + q) * nx + i) * 5, o1 = ((k * ny + q + 1) * nx + i) * 5, w = ((k * NY + j) * nx + i) * 4; for (let e = 0; e < 4; e++) a[w + e] = D[o0 + e] * (1 - f) + D[o1 + e] * f; b[w] = D[o0 + 4] * (1 - f) + D[o1 + 4] * f; } }
  const t = (d: Uint8Array) => { const x = new THREE.Data3DTexture(d, nx, NY, nz); x.format = THREE.RGBAFormat; x.type = THREE.UnsignedByteType; x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; };
  const O = new THREE.Vector3(s.x[0] - s.x[1] / 2, .6 - .7125, s.z[0] - s.z[1] / 2), T = new THREE.Vector3(1 / (nx * s.x[1]), 1 / (NY * 1.425), 1 / (nz * s.z[1]));
  const lee = (x: number, y: number, z: number) => { const i = Math.min(nx - 1, Math.max(0, Math.round((x - s.x[0]) / s.x[1]))), j = Math.min(NY - 1, Math.max(0, Math.round((y - .6) / 1.425))), k = Math.min(nz - 1, Math.max(0, Math.round((z - s.z[0]) / s.z[1]))), w = ((k * NY + j) * nx + i) * 4; return [a[w] / 255, a[w + 1] / 255, a[w + 2] / 255, a[w + 3] / 255, b[w] / 255]; };
  return { uniformes: { uSondas: { value: t(a) }, uSondasB: { value: t(b) }, uSonO: { value: O }, uSonT: { value: T } }, lee };
}
