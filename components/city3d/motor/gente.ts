import * as THREE from "three";
import type { Ciudad } from "./ciudad";
import { COMUN } from "./glsl";
import { azar, sondas } from "./vegetacion";

/* Personas: Microsoft Rocketbox, licencia MIT. Ver public/city/CREDITOS.txt */
interface Dato { n: string; v: number; i: number; esc: number; huesos: number; cuadros: number[]; pos: [number, number]; nor: [number, number]; uv: [number, number]; h: [number, number]; w: [number, number]; ix: [number, number]; m: [number, number] }
const CAB = "precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler3D;";
const V = CAB + /* glsl */ `
uniform mat4 projectionMatrix,viewMatrix;uniform highp sampler2D uHuesos;uniform float uEscP;uniform sampler3D uSondas,uSondasB;uniform vec3 uSonO,uSonT;
in vec3 aP,aN;in vec2 aU;in vec4 aH,aW;in vec4 iPos;in vec4 iAni;out vec3 vP,vN;out vec2 vU;out vec4 vL;out float vR;
mat4x3 M(float h,float f){int x=int(h+.5)*3,y=int(f+.5);vec4 a=texelFetch(uHuesos,ivec2(x,y),0),b=texelFetch(uHuesos,ivec2(x+1,y),0),c=texelFetch(uHuesos,ivec2(x+2,y),0);return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w);}
void main(){
  mat4x3 m=mat4x3(0.);for(int k=0;k<4;k++){if(aW[k]>0.)m+=(M(aH[k],iAni.x)*(1.-iAni.z)+M(aH[k],iAni.y)*iAni.z)*aW[k];}
  vec3 p=(m*vec4(aP*uEscP,1.))*iAni.w,n=normalize(mat3(m)*aN);float c=cos(iPos.w),s=sin(iPos.w);vP=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+iPos.xyz;vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vU=aU;
  vec3 q=(vP+vN*.25-uSonO)*uSonT;q.y=clamp(q.y,.03,.97);vL=texture(uSondas,q);vR=texture(uSondasB,q).r;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const F = CAB + COMUN + /* glsl */ `
uniform sampler2D uPiel;uniform vec4 uEsc;uniform float uEscR;in vec3 vP,vN;in vec2 vU;in vec4 vL;in float vR;out vec4 sal;
void main(){
  vec4 t=texture(uPiel,vU);float d=length(vP.xz-cameraPosition.xz);float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(t.a<.45||r>smoothstep(.75,1.5,d))discard;
  vec3 n=normalize(vN),V=normalize(cameraPosition-vP);vec4 L=vL*vL*uEsc;vec3 E=luzBase(L,vR*vR*uEscR)*(.72+.34*n.y);E*=.62+.38*smoothstep(0.,.8,vP.y);
  float nl=dot(n,uSolDir);float so=uSolCol.r+uSolCol.g>.001?sombra(vP,n):0.;vec3 b=t.rgb*.95;vec3 c=b*(E+uSolCol*max(nl*.85+.15,0.)*so*.9);
  float bo=pow(1.-max(dot(n,V),0.),3.);c+=bo*(uCielo*.10*L.x+uSolCol*so*pow(max(dot(-V,uSolDir),0.),2.)*.55);sal=vec4(niebla(c,vP),1.);
}`;
const SV = CAB + `uniform mat4 projectionMatrix,viewMatrix;in vec3 position;in vec4 iPos;out vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(iPos.x+position.x*.42,iPos.y+.014,iPos.z+position.z*.42,1.);}`;
const SF = CAB + `in vec2 vQ;out vec4 sal;void main(){float a=1.-smoothstep(.1,1.,length(vQ));sal=vec4(0.,0.,0.,a*a*.62);}`;

interface Persona { a: number; clip: number; x: number; z: number; g: number; v: number; t: number; e: number; x0: number; fase: number }
const altura = (z: number) => { for (const [a, b] of [[-50, -38], [-128, -116], [-194, -182]]) if (z > a - .2 && z < b + .2) return .15 * (1 - Math.min(1, Math.max(0, Math.min(z - a, b - z) - .6) / .8)); return .15; };

export function montaGente(c: Ciudad, buf: ArrayBuffer, piel: THREE.Texture, capaVista: number) {
  const n = new DataView(buf).getUint32(4, true), J = (JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))) as { gente: Dato[] }).gente, B = 8 + n, r = azar(31), son = sondas(c), alta = c.calidad !== "low", G: Persona[] = [];
  const anda = (a: number, x: number, z: number, d: number) => G.push({ a, clip: 0, x, x0: x, z, g: d > 0 ? 0 : Math.PI, v: (1.12 + r() * .22) * d, t: r() * 9, e: .97 + r() * .06, fase: r() * 6 });
  const queda = (a: number, x: number, z: number, g: number) => { if (J[a].cuadros.length > 1) G.push({ a, clip: 1, x, x0: x, z, g, v: 0, t: r() * 5, e: 1, fase: 0 }); };
  const L = [[0, 2.75, 14, -1], [6, -2.8, 2, 1], [3, 2.9, -22, 1], [4, -2.75, -30, -1], [5, 2.7, -66, -1], [7, -2.9, -78, 1], [2, 2.8, -98, 1], [1, -2.7, -104, -1], [0, 2.8, -140, -1], [6, -2.8, -150, 1], [4, 15.7, 16, -1], [7, -15.8, 22, -1], [2, 15.9, -20, 1], [5, -15.7, -8, 1], [3, -15.9, -58, -1], [1, 15.8, -72, -1], [0, -15.7, -96, 1], [6, 15.8, -134, 1], [4, -15.8, -152, -1], [7, 15.7, -170, 1]];
  for (const [i, [a, x, z, d]] of L.entries()) if (alta || i % 2 === 0) anda(a, x, z, d);
  queda(2, 14.6, -1.5, .9); queda(5, 15.4, -.6, -2.3); queda(1, -15.4, -30.2, 1.2); queda(3, 1.9, -61.2, 2.4); queda(5, 2.6, -62.2, -.6); queda(2, -14.9, -132, .4); queda(1, -14.2, -131.2, -2.7); queda(3, .9, -178.6, Math.PI); queda(5, -.1, -178.9, Math.PI + .2);
  const grupo = new THREE.Group(); const lotes = J.map((d, i) => {
    const g = new THREE.InstancedBufferGeometry(), A = (T: Int16ArrayConstructor | Int8ArrayConstructor | Uint8ArrayConstructor | Uint16ArrayConstructor, p: [number, number], k: number, nz: boolean) => new THREE.BufferAttribute(new T(buf.slice(B + p[0], B + p[0] + p[1])), k, nz);
    g.setAttribute("aP", A(Int16Array, d.pos, 4, true)); g.setAttribute("aN", A(Int8Array, d.nor, 4, true)); g.setAttribute("aU", A(Uint16Array, d.uv, 2, true)); g.setAttribute("aH", A(Uint8Array, d.h, 4, false)); g.setAttribute("aW", A(Uint8Array, d.w, 4, true)); g.setIndex(A(Uint16Array, d.ix, 1, false));
    const M = G.filter(p => p.a === i).length, ip = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute, ia = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; g.setAttribute("iPos", ip); g.setAttribute("iAni", ia);
    const al = d.cuadros.reduce((x, y) => x + y, 0), t = new THREE.DataTexture(new Uint16Array(buf.slice(B + d.m[0], B + d.m[0] + d.m[1])), d.huesos * 3, al, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    const m = new THREE.Mesh(g, c.mat(V, F, { ...son.uniformes, uHuesos: { value: t }, uPiel: { value: piel }, uEscP: { value: d.esc } }, { side: THREE.DoubleSide })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = "gente"; grupo.add(m); return { g, ip, ia };
  });
  const sg = new THREE.InstancedBufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); const sp = new THREE.InstancedBufferAttribute(new Float32Array(G.length * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; sg.setAttribute("iPos", sp); const sm = new THREE.Mesh(sg, c.mat(SV, SF, {}, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); sm.frustumCulled = false; sm.renderOrder = 2; sm.layers.set(capaVista); grupo.add(sm); c.escena.add(grupo);
  const fr = new THREE.Frustum(), mx = new THREE.Matrix4(), es = new THREE.Sphere(new THREE.Vector3(), 1.6);
  const mueve = (dt: number) => {
    const k = J.map(() => 0), cam = c.camara; let s = 0; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const p of G) {
      const d = J[p.a]; if (p.clip === 0) { p.z += p.v * dt; if (p.z > 58) p.z = -180; if (p.z < -180) p.z = 58; p.t += dt * Math.abs(p.v) / 1.24; p.x = p.x0 + Math.sin(p.z * .11 + p.fase) * .22; p.g = (p.v > 0 ? 0 : Math.PI) + Math.cos(p.z * .11 + p.fase) * .024 * Math.sign(p.v); } else p.t += dt;
      const y = altura(p.z); es.center.set(p.x, .9, p.z); if (!fr.intersectsSphere(es) && Math.abs(p.z - cam.position.z) > 30) continue; if (Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 150) continue;
      const N = d.cuadros[p.clip], base = p.clip ? d.cuadros[0] : 0, f = p.clip ? p.t * 5 : p.t * 15; let a: number, b: number, w = f % 1; if (p.clip) { const q = Math.floor(f) % (2 * N - 2), i = q < N ? q : 2 * N - 2 - q, q2 = (q + 1) % (2 * N - 2), j = q2 < N ? q2 : 2 * N - 2 - q2; a = i; b = j; } else { a = Math.floor(f) % N; b = (a + 1) % N; } w = Math.min(1, w);
      const l = lotes[p.a], i = k[p.a]++; l.ip.setXYZW(i, p.x, y, p.z, p.g); l.ia.setXYZW(i, base + a, base + b, w, p.e); sp.setXYZW(s++, p.x, y, p.z, 0);
    }
    lotes.forEach((l, i) => { l.g.instanceCount = k[i]; l.ip.needsUpdate = l.ia.needsUpdate = true; }); sg.instanceCount = s; sp.needsUpdate = true;
  };
  mueve(0); c.actualiza.push(mueve);
}
