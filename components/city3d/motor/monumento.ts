import * as THREE from "three";
import type { Ciudad } from "./ciudad";
import { COMUN, ENTORNO } from "./glsl";

const CAB = "precision highp float;precision highp int;precision highp sampler2DShadow;";
const V = CAB + /* glsl */ `uniform mat4 projectionMatrix,viewMatrix,modelMatrix;in vec3 position,normal;out vec3 vP,vN;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`;
const ORO_F = CAB + COMUN + ENTORNO + /* glsl */ `
uniform float uFoco,uLuna,uBlanco;uniform sampler2D uRuido;in vec3 vP,vN;out vec4 sal;
void main(){
  vec3 n=normalize(vN),V=normalize(cameraPosition-vP);float g=texture(uRuido,vP.xy*.06+vP.z*.05).r;n=normalize(n+(vec3(g,texture(uRuido,vP.yx*.05+.4).g,g)-.5)*.03);
  float cv=max(dot(n,V),0.),h=clamp((vP.y+2.8)/20.,0.,1.);vec3 r=reflect(-V,n);vec3 e=textureLod(uEnv,r,uBlanco>.5?4.5:2.1).rgb;e=mix(e,uCielo*1.1+uPoniente*max(0.,-r.z)*.6,.35);
  float ab=exp(-max(vP.y+2.4,0.)*.10)*max(.18,.55-.45*n.y)*uFoco*.16;
  float nl=dot(n,uSolDir);vec3 s=nl>0.?uSolCol*sombra(vP,n):vec3(0.);vec3 hv=normalize(V+uSolDir);vec3 c;
  if(uBlanco>.5){vec3 b=vec3(.90,.88,.84);c=b*(uCielo*(.6+.4*n.y)+uPoniente*(.25+.55*max(0.,-n.z))+uRebote*.35+s*max(nl,0.)*.8+vec3(1.,.80,.58)*ab)+e*(.04+.96*pow(1.-cv,5.))+vec3(1.,.93,.82)*uLuna*uFoco*.16;}
  else{vec3 f0=vec3(1.0,.70,.36);vec3 f=f0+(1.-f0)*pow(1.-cv,5.);c=e*f*1.15+f0*(uCielo*.12+uPoniente*.10+uRebote*.10)+f0*vec3(1.,.82,.60)*ab*1.5+s*f*(pow(max(dot(n,hv),0.),60.)*2.2+max(nl,0.)*.22);}
  sal=vec4(niebla(c,vP),1.);
}`;
const AGUA_F = CAB + COMUN + ENTORNO + /* glsl */ `
uniform sampler2D uMono,uOlas;uniform float uTiempo,uFoco,uLuna,uZ;uniform vec4 uCaja;in vec3 vP,vN;out vec4 sal;
void main(){
  vec3 V=normalize(vP-cameraPosition);vec2 a=texture(uOlas,vP.xz*.07+uTiempo*.012).xy+texture(uOlas,vP.zx*.043-uTiempo*.009).xy-1.;vec3 n=normalize(vec3(a.x*.055,1.,a.y*.055));vec3 r=reflect(V,n);r.y=abs(r.y);
  float f=.03+.97*pow(1.-max(dot(-V,n),0.),5.);f=min(f*1.35+.10,.95);vec3 e=textureLod(uEnv,r,1.2).rgb;
  float t=(uZ-vP.z)/r.z;if(t>0.){vec3 q=vP+r*t;vec2 u=(q.xy-uCaja.xy)/(uCaja.zw-uCaja.xy);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 m=texture(uMono,u);float al=max(m.r,m.g);vec3 oro=vec3(1.,.66,.32)*(uCielo*.55+uPoniente*.45+uRebote*.35+uFoco*.14*exp(-q.y*.10))*1.1,bl=vec3(.9)*(uCielo*.6+uPoniente*.4+uRebote*.4)+vec3(1.,.93,.82)*uLuna*uFoco*.15;e=mix(e,m.g>m.r?bl:oro,al);}}
  vec3 fondo=vec3(.05,.10,.11)*(uCielo+uPoniente*.4+uRebote*.6)+vec3(.9,.62,.34)*uFoco*.012;sal=vec4(niebla(mix(fondo,e,f),vP),1.);
}`;

/** La luna dorada y la esfera del logotipo, a 20 m de altura, sobre un espejo de agua. */
export function montaMonumento(c: Ciudad, capaVista: number) {
  const m = c.datos.monumento, forma = new THREE.Shape(m.contorno.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(forma, { depth: m.esp - .24, bevelEnabled: true, bevelThickness: .12, bevelSize: .10, bevelOffset: -.10, bevelSegments: 3, curveSegments: 2 }); g.translate(0, 0, m.z - m.esp / 2 + .12);
  const oro = c.mat(V, ORO_F, { uBlanco: { value: 0 } }), bl = c.mat(V, ORO_F, { uBlanco: { value: 1 } }); c.conEntorno(oro, 2); c.conEntorno(bl, 2);
  const a = new THREE.Mesh(g, oro), [ex, ey, er] = m.esfera, b = new THREE.Mesh(new THREE.SphereGeometry(er, 40, 28), bl); b.position.set(ex, ey, m.z); for (const x of [a, b]) { x.updateMatrixWorld(); x.matrixAutoUpdate = false; x.name = "monumento"; c.escena.add(x); }
  // silueta para el reflejo en el agua
  const l = document.createElement("canvas"); l.width = l.height = 512; const k = l.getContext("2d")!, X0 = -14, X1 = 14, Y0 = -3, Y1 = 25, px = (x: number) => (x - X0) / (X1 - X0) * 512, py = (y: number) => 512 - (y - Y0) / (Y1 - Y0) * 512; k.fillStyle = "#000"; k.fillRect(0, 0, 512, 512); k.fillStyle = "#f00"; k.beginPath(); m.contorno.forEach(([x, y], i) => (i ? k.lineTo(px(x), py(y)) : k.moveTo(px(x), py(y)))); k.fill(); k.fillStyle = "#0f0"; k.beginPath(); k.arc(px(ex), py(ey), er / (X1 - X0) * 512, 0, 7); k.fill();
  const t = new THREE.CanvasTexture(l); t.generateMipmaps = true; const w = new THREE.Mesh(new THREE.CircleGeometry(14.05, 64), c.mat(V, AGUA_F, { uMono: { value: t }, uZ: { value: m.z }, uCaja: { value: new THREE.Vector4(X0, Y0, X1, Y1) } })); w.rotation.x = -Math.PI / 2; w.position.set(0, -2.62, m.z); w.updateMatrixWorld(); w.matrixAutoUpdate = false; w.layers.set(capaVista); c.conEntorno(w.material as THREE.RawShaderMaterial, 2); c.escena.add(w);
}
