import * as THREE from "three";
import * as G from "./glsl";
import { columna, descarga, leeAvenida, type Avenida, type Grupo } from "./datos";
import { HORAS, copiaAmbiente, mezcla, type Hora } from "./horas";
import { ContenidoLed } from "./pantallas";
import { montaVegetacion } from "./vegetacion";
import { montaMonumento } from "./monumento";
import { montaAutos } from "./autos";
import { montaGente } from "./gente";
import { montaEntorno } from "./entorno";
import { montaBarrio } from "./barrio";
import { version } from "./version";
import type { CityScreen } from "@/lib/city/model";

export type Calidad = "low" | "medium" | "high";
type U = { value: unknown };
type Us = Record<string, U>;
const ESCALAS = [2.5, 2.4, 3, 2.016, 1.92, 2.4, 1, 2.4, 2.4, 3, 2.4, 2, 4, 3, 2, .62];
const ESC_SUELO = [4, 2.4, 2.4, 2.4, 3, 3, 3, 4];
const CUBOS = [6, -80, -152];
/** En qué pasada se dibuja cada cosa: 0 siempre, 1 solo en la vista principal. */
const SOLO_VISTA = 1;

export interface Ajustes { base: string; calidad: Calidad; hora: Hora; pantallas: CityScreen[]; avance?: (parte: number) => void }

export class Ciudad {
  readonly gl: THREE.WebGLRenderer; readonly camara = new THREE.PerspectiveCamera(58, 1, .2, 7000);
  readonly escena = new THREE.Scene(); datos!: Avenida;
  readonly u: Record<string, U> = {};
  readonly leds = new Map<string, { malla: THREE.Mesh; contenido: ContenidoLed; mat: THREE.RawShaderMaterial; centro: THREE.Vector3; normal: THREE.Vector3; w: number; h: number }>();
  tiempo = 0; desplazamiento = .17; listo = false; hora: Hora; escalaRender = 1; muestras = 4; cadaReflejo = 1; private nCuadro = 0;
  private espejo = new THREE.PerspectiveCamera(); private sombraCam = new THREE.OrthographicCamera(); private sombraRt?: THREE.WebGLRenderTarget; private sombraEscena = new THREE.Scene(); private sombraDe: THREE.Vector3 | null = null;
  private cubos: THREE.WebGLCubeRenderTarget[] = []; private cuboCam: THREE.CubeCamera[] = []; private cuboPend = 0; private usaEnv: { mat: THREE.RawShaderMaterial; i: number }[] = [];
  private rt?: THREE.WebGLRenderTarget; private refl?: THREE.WebGLRenderTarget; private bri: THREE.WebGLRenderTarget[] = []; private sube: THREE.WebGLRenderTarget[] = [];
  private post = new THREE.Scene(); private postCam = new THREE.Camera(); private postMalla!: THREE.Mesh; private mBaja!: THREE.RawShaderMaterial; private mSube!: THREE.RawShaderMaterial; private mFinal!: THREE.RawShaderMaterial;
  private amb; private desde; private hacia; private pasoHora = 1; private cielos: Partial<Record<Hora, THREE.Texture>> = {}; private W = 1; private H = 1; private borrar: { dispose(): void }[] = [];
  actualiza: ((dt: number, c: Ciudad) => void)[] = [];

  constructor(canvas: HTMLCanvasElement, private op: Ajustes) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" });
    this.gl.autoClear = false; this.gl.info.autoReset = true; this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    // primero lo cercano: lo que queda tapado no se vuelve a sombrear
    this.gl.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
    this.muestras = op.calidad === "low" ? 2 : 4; this.cadaReflejo = op.calidad === "high" ? 1 : 2; this.hora = op.hora; this.amb = copiaAmbiente(HORAS[op.hora]); this.desde = copiaAmbiente(this.amb); this.hacia = copiaAmbiente(this.amb);
    const V = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), N = (x = 0) => ({ value: x });
    Object.assign(this.u, { uCielo: V(), uPoniente: V(), uLampara: V(), uPantalla: V(), uRebote: V(), uSolDir: V(0, 1, 0), uSolCol: V(), uSombra: { value: null }, uSombraM: { value: new THREE.Matrix4() }, uSombraT: N(1 / 4096), uSombraN: N(.1), uSombraC: { value: null }, uSombraCM: { value: new THREE.Matrix4() }, uSombraCT: N(1 / 2048), uHayCerca: N(), uNieblaE: V(), uNieblaO: V(), uNieblaAz: { value: new THREE.Vector2(0, -1) }, uNieblaD: N(), uSimple: N(), uFoco: N(), uBaliza: N(), uTiempo: N(), uUmbral: N(), uInterior: V(), uTienda: V(), uLed: N(), uMojado: N(), uCieA: { value: null }, uCieB: { value: null }, uCieM: N(), uCieG: { value: new THREE.Vector2(1, 1) }, uReflejo: { value: null }, uHayReflejo: N(), uLuna: N() });
    this.aplicaAmbiente();
  }
  get calidad() { return this.op.calidad; }
  desecha(...x: { dispose(): void }[]) { this.borrar.push(...x); }
  private ruta(n: string) { return `${this.op.base}/city/${n}?v=${version}`; }
  mat(vs: string, fs: string, extra: Us = {}, o: THREE.ShaderMaterialParameters = {}) {
    const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, ...o, defines: { ...(this.op.calidad === "high" ? {} : { LIGERO: 1 }), ...o.defines } }); m.uniforms = { ...this.u, ...extra } as THREE.RawShaderMaterial["uniforms"]; this.borrar.push(m); return m;
  }

  async carga() {
    const alta = this.op.calidad !== "low"; const pesos: [string, number][] = [["avenida.bin", 2054], ["materiales.webp", 620], ["suelos-color.webp", 1080], ["suelos-relieve.webp", 1240], ["interiores.webp", 120], ["ruido.webp", 176], ["luz-a.webp", 91], ["luz-b.webp", 139], ["letreros.webp", 170], [`cielo-${this.op.hora}.webp`, 70], ["olas.webp", 108], ["follaje.webp", 265], ["gente.webp", 510], ["autos.bin", 115], ["gente.bin", 460]];
    const total = pesos.reduce((a, b) => a + b[1], 0) * 1024; let hecho = 0;
    const avance = (b: number) => { hecho += b; this.op.avance?.(Math.min(.96, hecho / total)); };
    const crudo = await Promise.all(pesos.map(([n]) => descarga(this.ruta(n), avance))), bin = crudo[0], im = crudo.filter((_, i) => pesos[i][0].endsWith(".webp")), suelto = (n: string) => crudo[pesos.findIndex(p => p[0] === n)];
    this.datos = await leeAvenida(bin);
    const bmp = await Promise.all(im.map(b => createImageBitmap(new Blob([b], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" })));
    const [mt, sc, sn, it, ru, la, lb, le, ci, ol, fo, pi] = bmp; const gl = this.gl.getContext() as WebGL2RenderingContext;
    const a = Math.min(this.gl.capabilities.getMaxAnisotropy(), this.op.calidad === "high" ? 8 : alta ? 4 : 2);
    this.u.uMat = { value: this.apila(gl, mt, 512, 16, true, a) }; this.u.uSueC = { value: this.apila(gl, sc, alta ? 1024 : 512, 5, true, a) }; this.u.uSueN = { value: this.apila(gl, sn, alta ? 1024 : 512, 5, false, a) };
    this.u.uInt = { value: this.imagen(it, true, a, true) }; this.u.uRuido = { value: this.imagen(ru, false, 1, false, true) }; this.u.uLmA = { value: this.imagen(la, false, 1, false, false, false) }; this.u.uLmB = { value: this.imagen(lb, false, 1, false, false, false) }; this.u.uAtlas = { value: this.imagen(le, false, a, true) }; this.u.uOlas = { value: this.imagen(ol, false, a, false, true) };
    this.cielos[this.op.hora] = this.imagen(ci, false, 1, true, true); this.u.uCieA.value = this.u.uCieB.value = this.cielos[this.op.hora]!;
    const d = this.datos; Object.assign(this.u, { uOri: { value: new THREE.Vector3(...d.origen) }, uPaso: { value: d.paso }, uEscala: { value: ESCALAS }, uEscS: { value: ESC_SUELO }, uEsc: { value: new THREE.Vector4(d.escala[0], d.escala[1], d.escala[2], d.escala[3]) }, uEscR: { value: d.escala[4] }, uLm: { value: new THREE.Vector4(...d.lm) } });
    const hojas = this.imagen(fo, true, a, true); this.montaSombra(); this.montaCubos(); montaBarrio(this, SOLO_VISTA, hojas); this.montaGrupos(); this.montaLeds(); montaEntorno(this, SOLO_VISTA); this.montaLetreros(); montaVegetacion(this, hojas, G.COMUN, SOLO_VISTA); montaMonumento(this, SOLO_VISTA); await montaAutos(this, suelto("autos.bin"), SOLO_VISTA); montaGente(this, suelto("gente.bin"), this.imagen(pi, true, a, false), SOLO_VISTA); this.montaPost();
    this.op.avance?.(1);
  }
  /** Sube un lote de materiales como arreglo de texturas, capa por capa. */
  private apila(gl: WebGL2RenderingContext, img: ImageBitmap, lado: number, n: number, srgb: boolean, aniso: number) {
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); const niv = Math.floor(Math.log2(lado)) + 1; gl.texStorage3D(gl.TEXTURE_2D_ARRAY, niv, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, lado, lado, n);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d", { willReadFrequently: false })!; const o = img.width;
    for (let i = 0; i < n; i++) { x.drawImage(img, 0, i * o, o, o, 0, 0, lado, lado); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, lado, lado, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, aniso);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); this.gl.resetState(); img.close?.(); this.borrar.push({ dispose: () => gl.deleteTexture(t) });
    return new THREE.ExternalTexture(t);
  }
  private imagen(b: ImageBitmap, srgb: boolean, aniso: number, voltea: boolean, repite = false, mip = true) {
    const t: THREE.Texture<HTMLCanvasElement | ImageBitmap> = new THREE.Texture<HTMLCanvasElement | ImageBitmap>(b); if (voltea) { const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d")!.drawImage(b, 0, 0); t.image = c; }
    t.flipY = voltea; t.premultiplyAlpha = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = repite ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.borrar.push(t); return t;
  }
  private geometria(g: Grupo, at: Record<string, THREE.BufferAttribute>) { const b = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(at)) b.setAttribute(k, v); b.setIndex(new THREE.BufferAttribute(g.orden, 1)); this.borrar.push(b); return b; }
  /** Una malla por tramo, para no dibujar lo que queda fuera de cuadro. */
  private tramos(g: Grupo, geo: THREE.BufferGeometry, mats: THREE.Material[], capa: (n: string) => number, padre: THREE.Object3D, orden = 0) {
    for (const [n, a, c, x, y, z, r] of g.trozos) {
      const s = new THREE.BufferGeometry(); for (const k of Object.keys(geo.attributes)) s.setAttribute(k, geo.attributes[k]); s.setIndex(geo.index); s.setDrawRange(a, c); s.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r);
      let i = 0; CUBOS.forEach((q, k) => { if (Math.abs(q - z) < Math.abs(CUBOS[i] - z)) i = k; });
      const m = new THREE.Mesh(s, mats[mats.length > 1 ? i : 0]); m.name = n; m.position.set(x, y, z); m.updateMatrix(); m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.renderOrder = orden; m.userData.grupo = g === this.datos.opaco ? "opaco" : g === this.datos.suelo ? "suelo" : g === this.datos.vidrio ? "vidrio" : "baranda"; m.layers.set(capa(n)); padre.add(m); this.borrar.push(s);
    }
  }
  private conEnv(vs: string, fs: string, extra: Us = {}, o: THREE.ShaderMaterialParameters = {}) {
    return CUBOS.map((z, i) => { const m = this.mat(vs, fs, { uEnv: { value: null }, uEnvC: { value: new THREE.Vector3(0, 7, z) }, ...extra }, o); this.usaEnv.push({ mat: m, i }); return m; });
  }
  private montaGrupos() {
    const d = this.datos, B = (a: Int16Array | Uint16Array | Uint8Array, n: number, norm: boolean) => new THREE.BufferAttribute(a, n, norm);
    const o = d.opaco, go = this.geometria(o, { aPos: B(columna(o, 0, 4, Int16Array), 4, false), aNor: B(columna(o, 8, 4, Uint8Array), 4, true), aTin: B(columna(o, 12, 4, Uint8Array), 4, true), aLuz: B(columna(o, 16, 4, Uint8Array), 4, true) });
    const capa = (n: string) => (n.startsWith("plaza") ? SOLO_VISTA : 0);
    this.tramos(o, go, this.conEnv(G.OPACO_V, G.OPACO_F), capa, this.escena);
    const s = d.suelo, gs = this.geometria(s, { aPos: B(columna(s, 0, 4, Int16Array), 4, false), aNor: B(columna(s, 8, 4, Uint8Array), 4, true), aTin: B(columna(s, 12, 4, Uint8Array), 4, true) });
    this.tramos(s, gs, this.conEnv(G.SUELO_V, G.SUELO_F, {}, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 0 }), () => SOLO_VISTA, this.escena, 1);
    const v = d.vidrio, gv = this.geometria(v, { aPos: B(columna(v, 0, 4, Int16Array), 4, false), aNor: B(columna(v, 8, 4, Uint8Array), 4, true), aRuv: B(columna(v, 12, 2, Uint16Array), 2, true), aCua: B(columna(v, 16, 4, Uint8Array), 4, true), aLuz: B(columna(v, 20, 4, Uint8Array), 4, true), aReb: B(columna(v, 24, 1, Uint8Array), 1, true) });
    this.tramos(v, gv, this.conEnv(G.VIDRIO_V, G.VIDRIO_F), () => 0, this.escena);
    const b = d.baranda, gb = this.geometria(b, { aPos: B(columna(b, 0, 4, Int16Array), 4, false), aNor: B(columna(b, 8, 4, Uint8Array), 4, true) });
    this.tramos(b, gb, this.conEnv(G.BARANDA_V, G.BARANDA_F, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), () => SOLO_VISTA, this.escena, 5);
    const ms = this.mat(G.SOMBRA_V, G.SOMBRA_F, {}, { side: THREE.DoubleSide });
    this.tramos(o, go, [ms], () => 0, this.sombraEscena);
  }
  private montaLeds() {
    const ancho = this.op.calidad === "high" ? 1280 : this.op.calidad === "medium" ? 1024 : 640, an = Math.min(8, this.gl.capabilities.getMaxAnisotropy());
    for (const p of this.op.pantallas) {
      const { position: q, rotation: r, dimensions: [w, h], screenId } = p.placement; const g = new THREE.PlaneGeometry(w, h); const n = new THREE.Vector3(Math.sin(r[1]), 0, Math.cos(r[1])); let i = 0; CUBOS.forEach((c, k) => { if (Math.abs(c - q[2]) < Math.abs(CUBOS[i] - q[2])) i = k; });
      const c = new ContenidoLed(p, ancho, an, () => {}); const m = this.mat(G.LED_V, G.LED_F, { uMapa: { value: c.tex }, uActiva: { value: 0 }, uRes: { value: new THREE.Vector2(...c.medidas).multiplyScalar(.5) }, uNor: { value: n }, uEnv: { value: null }, uEnvC: { value: new THREE.Vector3(0, 7, CUBOS[i]) } }); this.usaEnv.push({ mat: m, i });
      const x = new THREE.Mesh(g, m); x.position.set(q[0], q[1], q[2]).addScaledVector(n, .02); x.rotation.y = r[1]; x.updateMatrix(); x.matrixAutoUpdate = false; x.name = screenId; this.escena.add(x); this.borrar.push(g);
      this.leds.set(screenId, { malla: x, contenido: c, mat: m, centro: new THREE.Vector3(...q), normal: n, w, h });
    }
  }
  cambiaPantallas(ps: CityScreen[]) { for (const p of ps) this.leds.get(p.placement.screenId)?.contenido.cambia(p); }
  private montaLetreros() {
    const p: number[] = [], uv: number[] = [], c: number[] = [], n: number[] = [], ix: number[] = [], R = this.datos.rotulos || {}, tonos: Record<string, [number, number, number]> = { "FARMACIA": [.35, 1.3, .55], "FLORES": [1.3, .75, .85], "PIZZERÍA": [1.4, .55, .35], "HELADERÍA": [1.35, .72, .78], "JUGUERÍA": [1.4, .85, .25], "CAFÉ BAR": [1.35, .95, .45], "VINOS": [1.3, .62, .62], "EN CONSTRUCCIÓN": [.9, .74, .52], "ENTREGA 2028": [.55, .56, .58] };
    for (const l of this.datos.letreros) {
      const r = R[l.t]; if (!r) continue; const h = l.a, w = h * r[2] / r[3], [nx, , nz] = l.n, ux = nz, uz = -nx, b = p.length / 3, k = tonos[l.t] || [1.12, 1.0, .84];
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(l.p[0] + ux * i * w / 2, l.p[1] + j * h / 2, l.p[2] + uz * i * w / 2); uv.push((r[0] + (i + 1) / 2 * r[2]) / 2048, 1 - (r[1] + (1 - j) / 2 * r[3]) / 1024); c.push(...k); n.push(...l.n); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aColor", new THREE.Float32BufferAttribute(c, 3)); g.setAttribute("aNormal", new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, this.mat(G.LETRA_V, G.LETRA_F, {}, { transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 4; m.name = "letreros"; this.escena.add(m); this.borrar.push(g);
  }
  private montaSombra() {
    const n = this.op.calidad === "high" ? 8192 : this.op.calidad === "medium" ? 4096 : 2048, w = Math.min(n, this.gl.capabilities.maxTextureSize), h = w / 2; const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, format: THREE.RedFormat }); const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.magFilter = dt.minFilter = THREE.LinearFilter; rt.depthTexture = dt; this.sombraRt = rt; this.u.uSombra.value = dt; this.u.uSombraT.value = 1 / w; this.u.uSombraN.value = 660 / w; this.borrar.push(rt, dt); const vacia = (q: THREE.WebGLRenderTarget) => { this.gl.setRenderTarget(q); this.gl.clear(true, true, false); this.gl.setRenderTarget(null); }; vacia(rt);
    this.u.uSombraC.value = dt; if (this.op.calidad === "low") return; const m = this.op.calidad === "high" ? 4096 : 2048, rc = new THREE.WebGLRenderTarget(m, m, { depthBuffer: true, format: THREE.RedFormat }), dc = new THREE.DepthTexture(m, m, THREE.UnsignedIntType); dc.compareFunction = THREE.LessEqualCompare; dc.magFilter = dc.minFilter = THREE.LinearFilter; rc.depthTexture = dc; this.cercaRt = rc; this.u.uSombraC.value = dc; this.u.uSombraCT.value = 1 / m; this.borrar.push(rc, dc); vacia(rc);
  }
  /** Sombras nítidas alrededor de quien camina: hojas, barandas y balcones. Se rehacen solo al avanzar unos metros. */
  private haceSombraCerca(s: THREE.Vector3) {
    const rt = this.cercaRt, k = this.camara; if (!rt) return; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(k.quaternion), R = 27, C = new THREE.Vector3(k.position.x * .6 + f.x * 14, 0, k.position.z + f.z * 17); if (k.position.y > 9) { this.u.uHayCerca.value = 0; this.cercaDe = null; return; }
    if (this.cercaDe && this.cercaSol.distanceTo(s) < 1e-3 && Math.hypot(this.cercaDe.x - C.x, this.cercaDe.z - C.z) < 6) return; this.cercaDe = C.clone(); this.cercaSol.copy(s);
    const c = this.sombraCam; c.up.set(0, 1, 0); if (Math.abs(s.y) > .97) c.up.set(0, 0, -1); c.position.copy(C).addScaledVector(s, 200); c.lookAt(C); c.updateMatrixWorld(); const px = 2 * R / rt.width, q = C.clone().applyMatrix4(c.matrixWorldInverse), dx = q.x - Math.round(q.x / px) * px, dy = q.y - Math.round(q.y / px) * px; c.left = -R - dx; c.right = R - dx; c.top = R - dy; c.bottom = -R - dy; c.near = 1; c.far = 290; c.updateProjectionMatrix();
    this.antesCerca.forEach(h => h(C)); const g = this.gl; g.setRenderTarget(rt); g.clear(true, true, false); g.render(this.sombraEscena, c); g.setRenderTarget(null); this.antesCerca.forEach(h => h(null));
    (this.u.uSombraCM.value as THREE.Matrix4).set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - .00016, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.u.uHayCerca.value = 1;
  }
  /** Aviso antes de dibujar las sombras cercanas (con el centro) y después (null). */
  antesCerca: ((centro: THREE.Vector3 | null) => void)[] = [];
  private cercaRt?: THREE.WebGLRenderTarget; private cercaDe: THREE.Vector3 | null = null; private cercaSol = new THREE.Vector3();
  /** La sombra del sol es estática: se dibuja una sola vez por posición del sol. */
  private haceSombra(s: THREE.Vector3) {
    if (this.sombraDe && this.sombraDe.distanceTo(s) < 1e-3) return; this.sombraDe = s.clone(); const c = this.sombraCam, m = new THREE.Vector3(0, 18, -80); c.position.copy(m).addScaledVector(s, 420); c.up.set(0, 1, 0); if (Math.abs(s.y) > .98) c.up.set(0, 0, -1); c.lookAt(m); c.updateMatrixWorld();
    const b = new THREE.Box3(), q = new THREE.Vector3(); for (const x of [-36, 36]) for (const y of [-3, 60]) for (const z of [62, -262]) b.expandByPoint(q.set(x, y, z).applyMatrix4(c.matrixWorldInverse)); c.left = b.min.x; c.right = b.max.x; c.bottom = b.min.y; c.top = b.max.y; c.near = Math.max(.1, -b.max.z - 160); c.far = -b.min.z + 5; c.updateProjectionMatrix();
    const g = this.gl; g.setRenderTarget(this.sombraRt!); g.clear(true, true, false); g.render(this.sombraEscena, c); g.setRenderTarget(null);
    (this.u.uSombraM.value as THREE.Matrix4).set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - .00022, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }
  sombraExtra(o: THREE.Object3D) { this.sombraEscena.add(o); this.sombraDe = null; this.cercaDe = null; }
  private montaCubos() {
    const n = this.op.calidad === "low" ? 128 : 256; for (const z of CUBOS) { const r = new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); const c = new THREE.CubeCamera(.6, 5000, r); c.position.set(0, 7, z); c.updateMatrixWorld(); this.cubos.push(r); this.cuboCam.push(c); this.borrar.push(r); }
  }
  private haceCubo(i: number) { this.u.uSimple.value = 1; for (const x of this.usaEnv) x.mat.uniforms.uEnv.value = null; this.cuboCam[i].update(this.gl, this.escena); for (const x of this.usaEnv) x.mat.uniforms.uEnv.value = this.cubos[x.i].texture; this.u.uSimple.value = 0; }
  conEntorno(m: THREE.RawShaderMaterial, i = 0) { m.uniforms.uEnv = { value: null }; m.uniforms.uEnvC = { value: new THREE.Vector3(0, 7, CUBOS[i]) }; this.usaEnv.push({ mat: m, i }); }
  private montaPost() {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const o = { depthTest: false, depthWrite: false }; const P = () => ({ value: new THREE.Vector2() });
    this.mBaja = this.mat(G.PANTALLA_V, G.BAJA_F, { uT: { value: null }, uP: P(), uPrim: { value: 0 } }, o); this.mSube = this.mat(G.PANTALLA_V, G.SUBE_F, { uT: { value: null }, uB: { value: null }, uP: P(), uK: { value: 1 } }, o);
    this.mFinal = this.mat(G.PANTALLA_V, G.FINAL_F, { uT: { value: null }, uB: { value: null }, uP: P(), uExpo: { value: 1 }, uBri: { value: .1 }, uVin: { value: .4 }, uSat: { value: 1.2 }, uTono: { value: new THREE.Vector3(1, 1, 1) }, uFade: { value: 1 }, uCon: { value: 1.28 } }, o);
    this.postMalla = new THREE.Mesh(g, this.mBaja); this.postMalla.frustumCulled = false; this.post.add(this.postMalla); this.borrar.push(g);
  }
  private pasa(m: THREE.RawShaderMaterial, rt: THREE.WebGLRenderTarget | null) { this.postMalla.material = m; this.gl.setRenderTarget(rt); this.gl.render(this.post, this.postCam); }

  tamano(w: number, h: number, dpr: number) {
    this.W = Math.max(2, Math.round(w * dpr * this.escalaRender)); this.H = Math.max(2, Math.round(h * dpr * this.escalaRender)); this.gl.setPixelRatio(1); this.gl.setSize(this.W, this.H, false); this.camara.aspect = w / h;
    this.rt?.dispose(); this.refl?.dispose(); this.bri.forEach(r => r.dispose()); this.sube.forEach(r => r.dispose()); this.bri = []; this.sube = [];
    const q = this.op.calidad, g = this.gl.getContext() as WebGL2RenderingContext, ligero = q !== "high" && this.gl.extensions.has("EXT_color_buffer_float"), f = ligero ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType }, tope = Math.max(0, ...(g.getInternalformatParameter(g.RENDERBUFFER, ligero ? g.R11F_G11F_B10F : g.RGBA16F, g.SAMPLES) as Int32Array | null ?? [])), t = { ...f, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter } as THREE.RenderTargetOptions;
    this.rt = new THREE.WebGLRenderTarget(this.W, this.H, { ...t, samples: Math.min(this.muestras, tope), depthBuffer: true });
    if (q !== "low") { const k = q === "high" ? .6 : .46; this.refl = new THREE.WebGLRenderTarget(Math.round(this.W * k), Math.round(this.H * k), { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: true }); }
    this.u.uReflejo.value = this.refl?.texture || null; this.u.uHayReflejo.value = this.refl ? 1 : 0;
    let a = this.W >> 1, b = this.H >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.bri.push(new THREE.WebGLRenderTarget(a, b, { ...t, depthBuffer: false })); if (i) this.sube.push(new THREE.WebGLRenderTarget(this.bri[i - 1].width, this.bri[i - 1].height, { ...t, depthBuffer: false })); a >>= 1; b >>= 1; }
  }
  private aplicaAmbiente() {
    const a = this.amb, u = this.u, s = (k: string, v: THREE.Vector3) => (u[k].value as THREE.Vector3).copy(v);
    s("uCielo", a.cielo); s("uPoniente", a.poniente); s("uLampara", a.lampara); s("uPantalla", a.pantalla); s("uRebote", a.rebote); s("uSolCol", a.solColor); s("uNieblaE", a.nieblaE); s("uNieblaO", a.nieblaO); s("uInterior", a.interior); s("uTienda", a.tienda);
    u.uNieblaD.value = a.niebla; u.uFoco.value = a.foco; u.uBaliza.value = a.baliza; u.uUmbral.value = a.umbral; u.uLed.value = a.led; u.uMojado.value = a.mojado; u.uLuna.value = a.luna;
  }
  /** Cambia de momento del día con una transición continua. */
  async ponHora(h: Hora, seg = 2.6) {
    if (h === this.hora && this.pasoHora >= 1) return; this.hora = h;
    if (!this.cielos[h]) { const b = await descarga(this.ruta(`cielo-${h}.webp`), () => {}); const bm = await createImageBitmap(new Blob([b], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); this.cielos[h] = this.imagen(bm, false, 1, true, true); }
    if (this.hora !== h) return; this.desde = copiaAmbiente(this.amb); this.hacia = copiaAmbiente(HORAS[h]); this.u.uCieB.value = this.cielos[h]!; (this.u.uCieG.value as THREE.Vector2).set(this.amb.cieloG, this.hacia.cieloG); this.u.uCieM.value = 0; this.pasoHora = seg > 0 ? 0 : .9999; this.vel = seg > 0 ? 1 / seg : 1e3; this.cuboPend = 0;
  }
  private vel = 1;
  private avanzaHora(dt: number) {
    if (this.pasoHora >= 1) return; this.pasoHora = Math.min(1, this.pasoHora + dt * this.vel); const t = this.pasoHora, k = t * t * (3 - 2 * t); mezcla(this.desde, this.hacia, k, this.amb);
    // el sol cambia de sitio cuando su luz está apagada
    const sale = Math.max(0, 1 - t * 2.4), entra = Math.max(0, (t - .55) / .45); const sol = entra > 0 ? this.hacia : this.desde; this.amb.sol.copy(sol.sol); this.amb.solColor.copy(sol.solColor).multiplyScalar(entra > 0 ? entra : sale);
    this.u.uCieM.value = k; if (t >= 1) { this.u.uCieA.value = this.u.uCieB.value; this.u.uCieM.value = 0; (this.u.uCieG.value as THREE.Vector2).set(this.hacia.cieloG, this.hacia.cieloG); this.cuboPend = CUBOS.length * 2; }
    this.aplicaAmbiente();
  }
  private proyecta(c: THREE.PerspectiveCamera) { c.updateProjectionMatrix(); c.projectionMatrix.elements[9] += this.desplazamiento; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }

  /** Compila los sombreadores antes del primer cuadro para que la entrada no se trabe. */
  async prepara() {
    (this.u.uCieG.value as THREE.Vector2).set(this.amb.cieloG, this.amb.cieloG); this.ponSol(); this.haceSombra(this.u.uSolDir.value as THREE.Vector3);
    try { await this.gl.compileAsync(this.escena, this.camara); } catch { /* el primer cuadro compila lo que falte */ }
    for (let i = 0; i < CUBOS.length; i++) this.haceCubo(i); for (let i = 0; i < CUBOS.length; i++) this.haceCubo(i); this.listo = true;
  }
  /** Espera a que la tarjeta gráfica termine de verdad: así la primera imagen aparece sin tirones. */
  termina() { const g = this.gl.getContext() as WebGL2RenderingContext; this.gl.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }
  private ponSol() { const s = this.u.uSolDir.value as THREE.Vector3; s.copy(this.amb.sol); (this.u.uNieblaAz.value as THREE.Vector2).set(HORAS.tarde.sol.x, HORAS.tarde.sol.z).normalize(); }

  cuadro(dt: number) {
    const g = this.gl; this.tiempo += dt; this.u.uTiempo.value = this.tiempo; this.avanzaHora(dt); this.ponSol(); const haySol = this.amb.solColor.x + this.amb.solColor.y > 1e-3; if (haySol) this.haceSombra(this.u.uSolDir.value as THREE.Vector3);
    for (const f of this.actualiza) f(dt, this);
    if (this.cuboPend > 0) { this.haceCubo((this.cuboPend - 1) % CUBOS.length); this.cuboPend--; }
    const c = this.camara; c.updateMatrixWorld(); if (haySol) this.haceSombraCerca(this.u.uSolDir.value as THREE.Vector3); this.proyecta(c); this.u.uNieblaD.value = this.amb.niebla * (1 - .72 * Math.min(1, Math.max(0, (c.position.y - 6) / 50)));
    if (this.refl && c.position.y < 14 && this.nCuadro++ % this.cadaReflejo === 0) {
      const e = this.espejo; e.matrixAutoUpdate = false; e.matrixWorldAutoUpdate = false; e.layers.set(0); e.projectionMatrix.copy(c.projectionMatrix); e.projectionMatrixInverse.copy(c.projectionMatrixInverse);
      const X = new THREE.Matrix4().makeScale(-1, 1, 1), Y = new THREE.Matrix4().makeScale(1, -1, 1); const lejos = c.far; if (this.op.calidad !== "high") { c.far = 120; this.proyecta(c); e.projectionMatrix.copy(c.projectionMatrix); e.projectionMatrixInverse.copy(c.projectionMatrixInverse); c.far = lejos; this.proyecta(c); } e.matrixWorldInverse.copy(X).multiply(c.matrixWorldInverse).multiply(Y); e.matrixWorld.copy(e.matrixWorldInverse).invert();
      this.u.uSimple.value = 1; g.setRenderTarget(this.refl); g.clear(true, true, false); g.render(this.escena, e); this.u.uSimple.value = 0;
    }
    c.layers.enable(0); c.layers.enable(SOLO_VISTA); g.setRenderTarget(this.rt!); g.clear(true, true, false); g.render(this.escena, c);
    // resplandor
    const B = this.bri; let s: THREE.Texture = this.rt!.texture, w = this.W, h = this.H; B.forEach((r, i) => { this.mBaja.uniforms.uT.value = s; (this.mBaja.uniforms.uP.value as THREE.Vector2).set(1 / w, 1 / h); this.mBaja.uniforms.uPrim.value = i ? 0 : 1; this.pasa(this.mBaja, r); s = r.texture; w = r.width; h = r.height; });
    let up = B[B.length - 1]; for (let i = B.length - 2; i >= 0; i--) { this.mSube.uniforms.uT.value = up.texture; this.mSube.uniforms.uB.value = B[i].texture; (this.mSube.uniforms.uP.value as THREE.Vector2).set(1 / up.width, 1 / up.height); this.mSube.uniforms.uK.value = .82; this.pasa(this.mSube, this.sube[i]); up = this.sube[i]; }
    const f = this.mFinal.uniforms, a = this.amb; f.uT.value = this.rt!.texture; f.uB.value = up.texture; (f.uP.value as THREE.Vector2).set(1 / this.W, 1 / this.H); f.uExpo.value = a.expo; f.uCon.value = a.con; f.uBri.value = a.bri * .34; f.uVin.value = a.vin; f.uSat.value = a.sat; (f.uTono.value as THREE.Vector3).copy(a.tono); this.pasa(this.mFinal, null);
  }
  libera() { for (const l of this.leds.values()) l.contenido.libera(); for (const b of this.borrar) b.dispose(); this.rt?.dispose(); this.refl?.dispose(); this.bri.forEach(r => r.dispose()); this.sube.forEach(r => r.dispose()); this.gl.dispose(); }
}
