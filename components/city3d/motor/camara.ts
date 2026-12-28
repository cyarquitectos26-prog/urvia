import * as THREE from "three";
import type { Ciudad } from "./ciudad";

export type Vista = "calle" | "aerea";
export interface Mando { forward: number; side: number }
export interface Postura { x: number; z: number; yaw: number; height?: number }
export interface Avisos { elige(id: string): void; mira(id: string | null): void; mueve(p: Postura): void; interactua?(): void; baja?(): void }

const INICIO = { x: 0, z: 29, yaw: 0, pitch: .012 }, FOV = 58, OJOS = 1.68;
const suave = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
const giroCorto = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const acota = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Caminar, mirar, volar y acercarse a una pantalla. Todo el movimiento de la cámara vive aquí. */
export class Camara {
  /** Detiene el giro suave de la vista aérea mientras se apunta a una etiqueta. */
  espera = false;
  vista: Vista = "calle"; tour = false; readonly mando: Mando = { forward: 0, side: 0 };
  private x = INICIO.x; private z = INICIO.z; private y = .15 + OJOS; private yaw = 0; private pitch = INICIO.pitch; private fov = FOV; private vx = 0; private vz = 0;
  private tYaw = 0; private tPitch = INICIO.pitch; private tFov = FOV; private ruta: { x: number; z: number; yaw?: number; pitch?: number; fov?: number; id?: string } | null = null;
  private orb = { az: .16, el: .50, r: 172, x: 0, z: -70 }; private tOrb = { ...this.orb }; private vuelo = 1; private desde = { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: FOV, s: .17 };
  private teclas = new Set<string>(); private arrastre: { x: number; y: number; x0: number; y0: number; t: number; mov: boolean } | null = null; private cerca = new Map<number, { x: number; y: number }>(); private pellizco = 0;
  private marca: THREE.Mesh; private rayo = new THREE.Raycaster(); private aire = new THREE.Vector2(9, 9); private paso = 0; private tTour = 0; private quitar: (() => void)[] = []; private hover: string | null = null; private quieto = 0;
  constructor(private c: Ciudad, private avisos: Avisos) {
    const g = new THREE.RingGeometry(.30, .37, 40); g.rotateX(-Math.PI / 2); const m = c.mat(`precision highp float;uniform mat4 projectionMatrix,viewMatrix,modelMatrix;in vec3 position;void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, `precision highp float;out vec4 s;void main(){s=vec4(1.9,1.55,1.05,.8);}`, {}, { transparent: true, depthWrite: false }); this.marca = new THREE.Mesh(g, m); this.marca.visible = false; this.marca.layers.set(1); this.marca.renderOrder = 7; c.escena.add(this.marca); this.escucha(c.gl.domElement);
  }
  private escucha(el: HTMLElement) {
    const on = <K extends string>(o: EventTarget, k: K, f: (e: never) => void, op?: AddEventListenerOptions) => { o.addEventListener(k, f as EventListener, op); this.quitar.push(() => o.removeEventListener(k, f as EventListener, op)); };
    on(el, "pointerdown", (e: PointerEvent) => { el.setPointerCapture(e.pointerId); this.cerca.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.cerca.size === 1) this.arrastre = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), mov: false }; else { this.arrastre = null; const [a, b] = [...this.cerca.values()]; this.pellizco = Math.hypot(a.x - b.x, a.y - b.y); } this.avisos.interactua?.(); });
    on(el, "pointermove", (e: PointerEvent) => {
      const r = el.getBoundingClientRect(); this.aire.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (this.cerca.has(e.pointerId)) this.cerca.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.cerca.size === 2) { const [a, b] = [...this.cerca.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (this.vista === "aerea") this.tOrb.r = acota(this.tOrb.r * this.pellizco / Math.max(1, d), 64, 235); else this.avanza((d - this.pellizco) * .03); this.pellizco = d; return; }
      const a = this.arrastre; if (!a) { this.apunta(e.pointerType === "touch"); return; } const dx = e.clientX - a.x, dy = e.clientY - a.y; if (!a.mov && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > 6) { a.mov = true; el.style.cursor = "grabbing"; if (this.vista === "calle") { this.ruta = null; if (this.tFov < FOV - 1) this.tFov = FOV; } } if (!a.mov) return; a.x = e.clientX; a.y = e.clientY; const k = (this.vista === "aerea" ? .0042 : .0031) * (this.fov / FOV);
      if (this.vista === "aerea") { this.tOrb.az = acota(this.tOrb.az - dx * k, -1.05, 1.05); this.tOrb.el = acota(this.tOrb.el + dy * k, .34 + .34 * Math.abs(this.tOrb.az), 1.25); } else { this.tYaw += dx * k; this.tPitch = acota(this.tPitch + dy * k, -.62, .95); this.tour = false; } this.marca.visible = false;
    });
    const suelta = (e: PointerEvent) => { this.cerca.delete(e.pointerId); const a = this.arrastre; this.arrastre = null; el.style.cursor = ""; if (a && !a.mov && performance.now() - a.t < 450 && e.type === "pointerup") this.toca(); }; on(el, "pointerup", suelta); on(el, "pointercancel", suelta); on(el, "pointerleave", () => { this.marca.visible = false; this.hover = null; });
    on(el, "wheel", (e: WheelEvent) => { e.preventDefault(); this.avisos.interactua?.(); const d = Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 60); if (this.vista === "aerea") this.tOrb.r = acota(this.tOrb.r * (1 + d * .07), 64, 235); else { this.tour = false; this.ruta = null; this.tFov = FOV; this.avanza(-d * 1.5); } }, { passive: false });
    const K = ["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"]; on(window, "keydown", (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || e.altKey || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (!K.includes(k)) return; if (k !== "shift") { e.preventDefault(); this.avisos.interactua?.(); } this.teclas.add(k); });
    on(window, "keyup", (e: KeyboardEvent) => this.teclas.delete(e.key.toLowerCase())); on(window, "blur", () => { this.teclas.clear(); this.arrastre = null; this.cerca.clear(); this.mando.forward = this.mando.side = 0; });
  }
  libera() { this.quitar.forEach(f => f()); this.quitar = []; }
  /** Impulso hacia donde se mira (rueda del mouse o pellizco). */
  private avanza(m: number) { this.vx += -Math.sin(this.yaw) * m * 2.4; this.vz += -Math.cos(this.yaw) * m * 2.4; }

  private apunta(tactil: boolean) {
    if (this.vista !== "calle" || tactil) { this.marca.visible = false; this.hover = null; return; }
    const id = this.pantallaEn(); this.hover = id; this.c.gl.domElement.style.cursor = id ? "pointer" : ""; const p = id ? null : this.sueloEn(); if (p) { this.marca.position.set(p.x, this.suelo(p.x, p.z) + .03, p.z); this.marca.updateMatrixWorld(); } this.marca.visible = !!p;
  }
  private lanza() { this.rayo.setFromCamera(this.aire, this.c.camara); return this.rayo.ray; }
  /** Pantalla LED bajo el puntero, si no la tapa nada cercano. */
  private pantallaEn(): string | null {
    const r = this.lanza(), h = new THREE.Vector3(); let mejor: string | null = null, md = 1e9; for (const [id, l] of this.c.leds) { const d = r.direction.dot(l.normal); if (d >= -.02) continue; const t = h.copy(l.centro).sub(r.origin).dot(l.normal) / d; if (t < 0 || t > md || t > 210) continue; h.copy(r.origin).addScaledVector(r.direction, t).sub(l.centro); const u = h.x * Math.cos(l.malla.rotation.y) - h.z * Math.sin(l.malla.rotation.y); if (Math.abs(u) < l.w / 2 && Math.abs(h.y) < l.h / 2) { md = t; mejor = id; } } return mejor;
  }
  private sueloEn() { const r = this.lanza(); if (r.direction.y > -.02) return null; const t = (.1 - r.origin.y) / r.direction.y; if (t > 46) return null; const x = r.origin.x + r.direction.x * t, z = r.origin.z + r.direction.z * t; return this.libre(x, z) ? { x, z } : null; }
  private toca() { if (this.vuelo < 1) return; const id = this.pantallaEn(); if (id) { this.avisos.elige(id); return; } if (this.vista !== "calle") { const r = this.lanza(), t = -r.origin.y / r.direction.y, z = r.origin.z + r.direction.z * t, x = r.origin.x + r.direction.x * t; if (t > 0 && t < 400 && Math.abs(x) < 30 && z > -262 && z < 44) { this.x = acota(x, -2.4, 2.4); this.z = z < -207 ? -209.5 : acota(z, -204, 40); this.y = this.suelo(this.x, this.z) + OJOS; this.ponVista("calle"); this.avisos.baja?.(); } return; } const p = this.sueloEn(); if (p) { this.tour = false; this.ruta = { x: p.x, z: p.z }; this.tFov = FOV; } }

  /** Altura del piso: vereda, pista y la gradería que baja a la plaza. */
  private suelo(x: number, z: number) {
    if (z < -200) return -2.85 + 3 * acota((z + 206.8) / 6.8, 0, 1); if (z < -194) return .15; const cruce = (a: number, b: number) => .15 * (1 - acota((Math.min(z - a, b - z) - 2) / .8, 0, 1)); let y = .15; if (Math.abs(x) > 5.2 && Math.abs(x) < 13.4) y = 0; for (const [a, b] of [[-50, -38], [-128, -116], [-196.4, -180.4]]) if (z > a && z < b) y = Math.min(y, cruce(a, b)); return y;
  }
  private libre(x: number, z: number, m = .38) {
    const a = Math.abs(x); if (z > 44 || z < -260.8) return false; if (z < -206.8) { if (a > 34) return false; if (Math.hypot(x, z + 229) < 15.2 + m) return false; return true; } if (z < -194) return a < 16.4; if (z < -180) return a < 40;
    const cruza = (z < -38.6 && z > -49.4) || (z < -116.6 && z > -127.4); if (a > (cruza ? 38 : 16.35)) return false; for (const [x0, x1, z0, z1] of this.c.datos.choques) if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m) return false; for (const [cx, cz] of this.c.datos.autos) if (Math.abs(x - cx) < 1.05 + m && Math.abs(z - cz) < 2.35 + m) return false;
    for (const l of this.c.leds.values()) if (l.w < 3 && Math.abs(z - l.centro.z) < .75 + m && Math.abs(x - l.centro.x) < 1.35 + m) return false; return true;
  }
  private mover(dx: number, dz: number) { if (this.libre(this.x + dx, this.z + dz)) { this.x += dx; this.z += dz; return true; } if (Math.abs(dz) > 1e-5 && this.libre(this.x, this.z + dz)) { this.z += dz; return true; } if (Math.abs(dx) > 1e-5 && this.libre(this.x + dx, this.z)) { this.x += dx; return true; } if (!this.libre(this.x, this.z)) { this.x += dx; this.z += dz; return true; } return false; }

  /** Se acerca a una pantalla desde el mejor punto de la alameda y encuadra como un lente fotográfico. */
  irA(id: string) {
    const l = this.c.leds.get(id), f = this.c.datos.foco[id]; if (!l || !f) return; this.tour = false; const p = new THREE.Vector3(f[0], this.suelo(f[0], f[1]) + OJOS, f[1]), d = l.centro.clone().sub(p), dist = d.length(), yaw = Math.atan2(-d.x, -d.z), pitch = Math.asin(d.y / dist), asp = this.c.camara.aspect; const cos = -d.dot(l.normal) / dist, aw = l.w * Math.max(.45, cos) / dist, ah = l.h / dist, cabe = asp > 1.1 ? .56 : .84; const fov = acota(2 * Math.atan(Math.max(ah / 2 / .60, aw / 2 / cabe / asp)) * 57.2958, 15, asp > 1 ? 54 : 74);
    const lado = asp > 1.1 ? Math.atan(Math.tan(fov / 114.6) * asp * .22) : 0, sube = asp > 1.1 ? 0 : Math.atan(Math.tan(fov / 114.6) * .43); const meta = { x: f[0], z: f[1], yaw: yaw - lado, pitch: pitch - sube, fov, id }; if (this.vista === "aerea") { this.x = f[0]; this.z = f[1]; this.yaw = this.tYaw = meta.yaw; this.pitch = this.tPitch = meta.pitch; this.fov = this.tFov = fov; this.ponVista("calle", false); this.ruta = null; return; }
    if (Math.abs(this.z - f[1]) > 70) { const dir = Math.sign(this.z - f[1]); this.z = f[1] + dir * 34; this.x = 0; } this.ruta = meta;
  }
  /** Al cerrar la ficha vuelve el lente normal y la mirada al frente. */
  suelta() { if (this.vista !== "calle" || this.tFov > FOV - 1) return; this.ruta = null; this.tFov = FOV; this.tPitch = acota(this.tPitch, INICIO.pitch, .16); }
  inicio() { this.tour = false; if (this.vista === "aerea") this.ponVista("calle", true); this.ruta = null; if (Math.hypot(this.x - INICIO.x, this.z - INICIO.z) > 40) { this.x = INICIO.x; this.z = INICIO.z - 14; } this.ruta = { ...INICIO, fov: FOV }; }
  ponTour(v: boolean) { this.tour = v; if (v) { if (this.vista === "aerea") this.ponVista("calle", true); this.ruta = null; this.tTour = 0; if (this.z < -176) { this.x = 0; this.z = INICIO.z; } this.tFov = FOV - 6; } else this.tFov = FOV; }
  ponVista(v: Vista, reinicia = true) {
    if (v === this.vista) return; const k = this.c.camara; this.desde.p.copy(k.position); this.desde.q.copy(k.quaternion); this.desde.f = k.fov; this.desde.s = this.c.desplazamiento; this.vuelo = 0; this.vista = v; this.marca.visible = false; if (v === "aerea") { this.tour = false; this.ruta = null; this.tOrb = { az: .16, el: .50, r: this.c.camara.aspect < 1 ? 205 : 172, x: 0, z: acota(this.z - 60, -122, -66) }; this.orb = { ...this.tOrb }; } else if (reinicia) { this.tPitch = INICIO.pitch; this.pitch = INICIO.pitch; this.tFov = this.fov = FOV; this.tYaw = this.yaw = 0; }
  }
  get postura(): Postura { return this.vista === "aerea" ? { x: this.orb.x, z: this.orb.z, yaw: this.orb.az, height: Math.round(4 + Math.sin(this.orb.el) * this.orb.r) } : { x: this.x, z: this.z, yaw: this.yaw }; }

  avanzaCuadro(dt: number, reducido: boolean) {
    const k = this.teclas, ade = Number(k.has("w") || k.has("arrowup")) - Number(k.has("s") || k.has("arrowdown")) + this.mando.forward, lat = Number(k.has("d")) - Number(k.has("a")) + this.mando.side, gira = Number(k.has("arrowleft") || k.has("q")) - Number(k.has("arrowright") || k.has("e")), cam = this.c.camara, P = new THREE.Vector3(), Q = new THREE.Quaternion(); let F = FOV, S = .17; const ancho = cam.aspect < 1 ? 1.22 : 1;
    if (this.vista === "aerea") {
      const v = 34 * dt * (k.has("shift") ? 2 : 1); this.tOrb.z = acota(this.tOrb.z - (ade * Math.cos(this.orb.az) - lat * Math.sin(this.orb.az) * -1) * v, -215, 20); this.tOrb.x = acota(this.tOrb.x + (lat * Math.cos(this.orb.az) - ade * Math.sin(this.orb.az)) * v, -50, 50); this.tOrb.az = acota(this.tOrb.az + gira * dt * .9, -1.05, 1.05); this.tOrb.el = Math.max(this.tOrb.el, .34 + .34 * Math.abs(this.tOrb.az)); if (!reducido && !this.espera && !this.arrastre && !ade && !lat) { this.quieto += dt; if (this.quieto > 3) this.tOrb.az = acota(this.tOrb.az + Math.cos((this.quieto - 3) * .11) * .034 * dt * Math.min(1, (this.quieto - 3) / 3), -1.05, 1.05); } else this.quieto = 0;
      for (const e of ["az", "el", "r", "x", "z"] as const) this.orb[e] = suave(this.orb[e], this.tOrb[e], 5, dt); const o = this.orb, h = Math.cos(o.el) * o.r; P.set(o.x + Math.sin(o.az) * h, 4 + Math.sin(o.el) * o.r, o.z + Math.cos(o.az) * h); Q.setFromRotationMatrix(new THREE.Matrix4().lookAt(P, new THREE.Vector3(o.x, 8, o.z), new THREE.Vector3(0, 1, 0))); F = 44; S = cam.aspect < 1 ? .04 : .11;
    } else {
      if (ade || lat || gira) { this.ruta = null; this.tour = false; if (this.tFov < FOV - 1) this.tFov = FOV; } const R = this.ruta;
      if (this.tour) this.guia(dt); else if (R) {
        const dx = R.x - this.x, dz = R.z - this.z, d = Math.hypot(dx, dz), vm = acota(d * 1.5, .3, R.id ? 15 : 5.2); this.vx = suave(this.vx, d > .04 ? dx / d * vm : 0, 6, dt); this.vz = suave(this.vz, d > .04 ? dz / d * vm : 0, 6, dt);
        if (R.yaw !== undefined) { const g = acota(1 - d / 26, .12, 1); this.tYaw += giroCorto(R.yaw - this.tYaw) * (1 - Math.exp(-dt * 3.2 * g)); this.tPitch = suave(this.tPitch, R.pitch!, 3.2 * g, dt); this.tFov = suave(this.tFov, d < 9 ? R.fov! : FOV, 3, dt); } if (d < .06 && (R.yaw === undefined || Math.abs(giroCorto(R.yaw - this.tYaw)) < .002)) this.ruta = null; else { const ax = this.x, az = this.z; if (!this.mover(this.vx * dt, this.vz * dt) || (d > .4 && Math.hypot(this.x - ax, this.z - az) < vm * dt * .08)) { this.paso += dt; if (this.paso > .5) { this.paso = 0; if (R.id) { this.x = R.x; this.z = R.z; } else this.ruta = null; } } else this.paso = 0; }
      } else {
        const v = (k.has("shift") ? 7.5 : 3.6), s = Math.sin(this.yaw), c = Math.cos(this.yaw), n = Math.max(1, Math.hypot(ade, lat)), ox = (-s * ade + c * lat) / n * v, oz = (-c * ade - s * lat) / n * v, ac = ade || lat ? 7 : 3.2; this.vx = suave(this.vx, ox, ac, dt); this.vz = suave(this.vz, oz, ac, dt); if (Math.hypot(this.vx, this.vz) > .01) this.mover(acota(this.vx, -14, 14) * dt, acota(this.vz, -14, 14) * dt); this.tYaw += gira * dt * 1.5;
      }
      this.yaw += giroCorto(this.tYaw - this.yaw) * (1 - Math.exp(-dt * 11)); this.pitch = suave(this.pitch, this.tPitch, 11, dt); this.fov = suave(this.fov, this.tFov, 5, dt); this.y = suave(this.y, this.suelo(this.x, this.z) + OJOS, 9, dt); const vel = Math.hypot(this.vx, this.vz), t = this.c.tiempo, bal = reducido ? 0 : Math.min(1, vel / 3.6) * .016; P.set(this.x, this.y + Math.sin(t * 9.2) * bal, this.z); Q.setFromEuler(new THREE.Euler(this.pitch, this.yaw, reducido ? 0 : Math.sin(t * 4.6) * bal * .05, "YXZ")); const z = acota(this.fov / FOV, 0, 1); F = this.fov * (this.fov > FOV - 8 ? ancho : 1); S = .17 * acota((z - .55) / .45, 0, 1) * (cam.aspect < 1 ? .55 : 1);
    }
    if (this.vuelo < 1) { this.vuelo = Math.min(1, this.vuelo + dt / (reducido ? .01 : 1.9)); const a = this.vuelo, e = a < .5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2; P.lerpVectors(this.desde.p, P, e); P.y += Math.sin(Math.PI * e) * 6; Q.slerpQuaternions(this.desde.q, Q, e); F = this.desde.f + (F - this.desde.f) * e; S = this.desde.s + (S - this.desde.s) * e; }
    cam.position.copy(P); cam.quaternion.copy(Q); cam.fov = F; this.c.desplazamiento = S;
  }
  /** Recorrido guiado: camina al centro y va girando la mirada hacia la siguiente pantalla. */
  private guia(dt: number) {
    this.tTour += dt; const fin = -177.5, v = 2.5 * acota(this.tTour / 2, .1, 1) * acota((this.z - fin) / 5, 0, 1); this.vz = -v; this.vx = 0; this.z = Math.max(fin, this.z - v * dt); this.x = suave(this.x, Math.sin(this.z * .035) * 1.1, .8, dt); let my = 0, mp = INICIO.pitch, w = .16;
    for (const l of this.c.leds.values()) { const dx = l.centro.x - this.x, dz = l.centro.z - this.z, d = Math.hypot(dx, dz), y = Math.atan2(-dx, -dz); if (dz > -5 || Math.abs(y) > .95) continue; const fr = -(dx * l.normal.x + dz * l.normal.z) / d; if (fr < .2) continue; const k = Math.exp(-(((d - (l.w > 3 ? 25 : 9)) / (l.w > 3 ? 8 : 4)) ** 2)) * (l.w > 3 ? 1 : .55); my += y * k * .62; mp += (Math.atan2(l.centro.y - this.y, d) * .55) * k; w += k; }
    const f = acota((this.z - fin) / 20, 0, 1); this.tYaw = suave(this.tYaw, my / w * f, .95, dt); this.tPitch = suave(this.tPitch, (mp / w) * f + INICIO.pitch * (1 - f) + .02 * (1 - f), .95, dt); this.tFov = suave(this.tFov, FOV - 6, 1, dt); if (this.z <= fin + .2 && this.tTour > 4) { this.tour = false; this.tFov = FOV; }
  }
  get enFin() { return this.z < -170; }
  get puntero() { return this.hover; }
}
