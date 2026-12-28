"use client";
/* El motor 3D y sus objetos viven fuera de React; aquí solo se crean, se conectan y se liberan. */
import { useEffect, useRef } from "react";
import { basePath } from "@/lib/paths";
import { calculateBillboardViewability, recordCityEvent } from "@/lib/city/analytics";
import type { CityQuality, CityScreen } from "@/lib/city/model";
import { Ciudad } from "@/components/city3d/motor/ciudad";
import { Camara, type Vista } from "@/components/city3d/motor/camara";
import type { Hora } from "@/components/city3d/motor/horas";
import { Pulso } from "@/components/city3d/motor/pulso";
import { Vector3 } from "three";

export interface CityDrive { forward: number; side: number }
/** `height` solo viene en la vista aérea. */
export interface CityPosition { x: number; z: number; yaw: number; height?: number }
export interface CityPin { id: string; label: string; detail: string; tone: "sponsored" | "property" | "other"; dimmed: boolean }
interface SceneProps {
  screens: CityScreen[];
  quality: Exclude<CityQuality, "auto">;
  adaptive: boolean;
  autoTour: boolean;
  focusScreenId: string | null;
  selectedScreenId: string | null;
  view: Vista;
  hour: Hora;
  pins: CityPin[];
  drive: React.RefObject<CityDrive>;
  onPosition: (position: CityPosition) => void;
  onSelect: (screenId: string) => void;
  onFocus: (screenId: string) => void;
  onLookAt: (screenId: string | null) => void;
  onInteract: () => void;
  onStreet: () => void;
  onTourEnd: () => void;
  onProgress: (fraction: number) => void;
  onLowFps: () => void;
  onReady: () => void;
  onFailure: () => void;
}

/** Pasos para aligerar la imagen cuando el equipo no alcanza: muestras de borde, resolución y reflejo. */
const PASOS = [{ e: 1, m: 4 }, { e: .92, m: 2 }, { e: .80, m: 2 }, { e: .68, m: 2 }, { e: .56, m: 2 }];

export function CityScene(p: SceneProps) {
  const lienzo = useRef<HTMLCanvasElement>(null), pines = useRef<HTMLDivElement>(null), vivo = useRef(p), ciudad = useRef<Ciudad | null>(null), camara = useRef<Camara | null>(null), pantallas = useRef(p.screens);
  useEffect(() => { vivo.current = p; });
  useEffect(() => {
    const canvas = lienzo.current; if (!canvas) return; let activo = true, cuadro = 0; const r = () => vivo.current, reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dwell = new Map<string, number>(), impresas = new Set<string>(); let c: Ciudad | null = null, k: Camara | null = null, ob: ResizeObserver | null = null;
    const cierra = (id: string, d: number) => { const s = pantallas.current.find(x => x.placement.screenId === id); if (s && d >= 1.2) recordCityEvent({ name: "billboardViewTime", screenId: id, promotionId: s.story.promotionId, value: Math.round(d * 10) / 10 }); };
    (async () => {
      c = new Ciudad(canvas, { base: basePath, calidad: p.quality, hora: r().hour, pantallas: pantallas.current, avance: f => activo && r().onProgress(f) }); await c.carga(); if (!activo) return;
      ciudad.current = c; k = new Camara(c, { elige: id => r().onSelect(id), mira: id => r().onLookAt(id), mueve: q => r().onPosition(q), interactua: () => r().onInteract(), baja: () => r().onStreet() }); camara.current = k; const C = c, K = k;
      const base = p.quality === "low" ? 1 : 0; let paso = base; const tope = p.quality === "high" ? 2 : p.quality === "medium" ? 1.35 : 1;
      const mide = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(tope, devicePixelRatio || 1, Math.sqrt((p.quality === "high" ? 4.2e6 : 2.6e6) / (w * h))); C.escalaRender = PASOS[paso].e; C.muestras = p.quality === "low" ? 2 : PASOS[paso].m; C.tamano(w, h, dpr); };
      mide(); ob = new ResizeObserver(mide); ob.observe(canvas); if (r().hour !== C.hora) await C.ponHora(r().hour, 0); K.avanzaCuadro(.016, reducido); await C.prepara(); if (!activo) return;
      if (r().focusScreenId) K.irA(r().focusScreenId!.split(":")[0]); if (r().view === "aerea") K.ponVista("aerea"); if (r().autoTour) K.ponTour(true);
      let pos: CityPosition = { x: 99, z: 99, yaw: 0 }, antes = performance.now(), lista = 0, suma = 0, n = 0, lentas = 0, sobra = 0, avisado = false, cal = 0, turno = 0, pausa = 0, subidas = 0, subio = false, prueba: { ms: number; paso: number } | null = null, tour = r().autoTour, mirada: string | null = null; const dir = new Vector3(), v = new Vector3(), pulso = new Pulso(C.gl.getContext() as WebGL2RenderingContext);
      const bucle = (t: number) => {
        if (!activo) return; cuadro = requestAnimationFrame(bucle); const dt = Math.min(.1, Math.max(.001, (t - antes) / 1000)), real = t - antes; antes = t; if (document.hidden) return;
        const m = r().drive.current; K.mando.forward = m?.forward || 0; K.mando.side = m?.side || 0; K.avanzaCuadro(dt, reducido); pulso.empieza(); C.cuadro(dt); pulso.termina(); if (tour && !K.tour) r().onTourEnd(); tour = K.tour;
        for (const [id, l] of C.leds) { const cerca = Math.abs(l.centro.z - C.camara.position.z) < 45 && K.vista === "calle" && p.quality !== "low"; l.contenido.avanza(dt, cerca); const a = l.mat.uniforms.uActiva, meta = id === K.puntero || id === mirada || id === r().selectedScreenId ? 1 : 0; a.value += (meta - a.value) * Math.min(1, dt * 8); }
        // etiquetas de la vista aérea: las más cercanas se leen completas y las que chocarían quedan como un punto
        const caja = pines.current; if (caja) { const ver = K.vista === "aerea"; caja.classList.toggle("on", ver); K.espera = ver && caja.matches(":hover"); if (ver) { const W = canvas.clientWidth, H = canvas.clientHeight, ordena = (turno = (turno + 1) % 12) === 1, sitio: { b: HTMLElement; x: number; y: number; z: number }[] = [];
          for (const b of Array.from(caja.children) as HTMLElement[]) { const l = C.leds.get(b.dataset.id!); if (!l) continue; v.copy(l.centro); v.y += l.h / 2 + 1.2; v.project(C.camara); const fuera = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05; b.style.visibility = fuera ? "hidden" : ""; if (fuera) continue; const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; b.style.zIndex = String(1000 - Math.round(v.z * 900)); sitio.push({ b, x, y, z: v.z }); }
          if (ordena) { const puestas: number[][] = []; sitio.sort((m, n) => Number(n.b.classList.contains("sponsored")) - Number(m.b.classList.contains("sponsored")) || m.z - n.z).forEach(({ b, x, y }) => { if (b.classList.contains("dimmed")) return; const w = Number(b.dataset.w) || (b.dataset.w = String(b.offsetWidth || 110), b.offsetWidth), h = 44, q = [x - w / 2 - 4, y - h - 4, x + w / 2 + 4, y + 4], choca = puestas.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]); b.classList.toggle("dot", choca); if (!choca) puestas.push(q); }); } } }
        // resolución adaptable: solo baja si la tarjeta gráfica es la que no alcanza, y vuelve a subir cuando sobra
        cal += dt; if (cal > 2.5 && real < 400) { suma += real; n++; if (suma > 1100) {
          const ms = suma / n, g = pulso.gpu, limita = g === null || g > ms * .72, max = PASOS.length - 1; suma = 0; n = 0; pausa--;
          const cambia = (a: number) => { paso = a; sobra = 0; mide(); cal = 1.4; };
          if (r().adaptive) {
            if (prueba && ms > prueba.ms * .9) { cambia(prueba.paso); pausa = 25; prueba = null; }
            else { prueba = null; if (ms > 24 && limita && paso < max && pausa <= 0) { if (g === null) prueba = { ms, paso }; if (subio) subidas++; subio = false; cambia(Math.min(max, paso + (ms > 40 ? 2 : 1))); } else if (paso > base && subidas < 2 && (g === null ? ms < 13.5 : g < 7.5 && ms < 22)) { if (++sobra > 3) { cambia(paso - 1); subio = true; } } else sobra = 0; }
          }
          lentas = r().adaptive && paso === max && ms > 62 && (g === null || g > ms * .5) ? lentas + 1 : 0; if (lentas > 7 && !avisado) { avisado = true; r().onLowFps(); }
        } }
        // visibilidad publicitaria: mismas reglas de siempre
        lista += dt; if (lista < .25) return; const e = lista; lista = 0; const q = K.postura; if (Math.abs(q.x - pos.x) + Math.abs(q.z - pos.z) > .04 || Math.abs(q.yaw - pos.yaw) > .008 || q.height !== pos.height) { pos = q; r().onPosition(q); } C.camara.getWorldDirection(dir); let cerca: { id: string; d: number } | null = null;
        for (const s of pantallas.current) { const id = s.placement.screenId, l = C.leds.get(id)!; v.copy(l.centro).sub(C.camara.position); const d = v.length(), frente = -v.dot(l.normal) / d, ang = dir.angleTo(v) * 57.2958; v.copy(l.centro).project(C.camara); const ve = v.z < 1 && Math.abs(v.x) < .9 && Math.abs(v.y) < .9 && frente > .12 ? 1 : 0, ant = dwell.get(id) || 0, dur = K.vista === "calle" && ve && d < 65 && ang < 38 ? ant + e : 0; if (!dur && ant >= 1.2) cierra(id, ant); dwell.set(id, dur); const q = calculateBillboardViewability({ cameraAngle: ang, distance: d, screenVisibility: ve, duration: dur }); if (q.viewable && !impresas.has(id)) { impresas.add(id); recordCityEvent({ name: "billboardImpression", screenId: id, promotionId: s.story.promotionId }); } const puntaje = ang + d * .16; if (K.vista === "calle" && ve && ang < 15 && d < 58 && frente > .3 && (!cerca || puntaje < cerca.d)) cerca = { id, d: puntaje }; }
        const nueva = K.puntero || cerca?.id || null; if (nueva !== mirada) { mirada = nueva; r().onLookAt(nueva); }
      };
      for (let i = 0; i < 3; i++) { C.cuadro(.001); C.termina(); await new Promise(q => setTimeout(q, 0)); if (!activo) return; } r().onReady(); cuadro = requestAnimationFrame(t => { antes = t; bucle(t); }); (window as unknown as { __city?: unknown }).__city = { ciudad: C, camara: K };
    })().catch(e => { console.error(e); if (activo) r().onFailure(); });
    const perdido = (e: Event) => { e.preventDefault(); if (activo) r().onFailure(); }; canvas.addEventListener("webglcontextlost", perdido);
    return () => { activo = false; cancelAnimationFrame(cuadro); canvas.removeEventListener("webglcontextlost", perdido); ob?.disconnect(); dwell.forEach((d, id) => cierra(id, d)); k?.libera(); c?.libera(); ciudad.current = null; camara.current = null; };
  }, [p.quality]);
  useEffect(() => { pantallas.current = p.screens; ciudad.current?.cambiaPantallas(p.screens); }, [p.screens]);
  useEffect(() => { void ciudad.current?.ponHora(p.hour); }, [p.hour]);
  useEffect(() => { if (camara.current && camara.current.tour !== p.autoTour) camara.current.ponTour(p.autoTour); }, [p.autoTour]);
  useEffect(() => { if (!p.focusScreenId || !camara.current) return; const id = p.focusScreenId.split(":")[0]; if (id === "START") camara.current.inicio(); else camara.current.irA(id); }, [p.focusScreenId]);
  useEffect(() => { camara.current?.ponVista(p.view); }, [p.view]);
  useEffect(() => { if (!p.selectedScreenId) camara.current?.suelta(); }, [p.selectedScreenId]);
  return <>
    <canvas ref={lienzo} aria-label="Avenida inmobiliaria en 3D. Arrastra para mirar, toca el suelo para caminar y toca una pantalla para abrirla." />
    <div ref={pines} className="city-pins">{p.pins.map(q => <button key={q.id} data-id={q.id} title={`${q.label} · ${q.detail}`} className={`city-pin ${q.tone} ${q.dimmed ? "dimmed" : ""}`} onClick={() => p.onFocus(q.id)} tabIndex={p.view === "aerea" ? 0 : -1}><b>{q.label}</b><small>{q.detail}</small></button>)}</div>
  </>;
}
