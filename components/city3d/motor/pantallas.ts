import * as THREE from "three";
import { assetPath } from "@/lib/paths";
import type { CityScreen } from "@/lib/city/model";

const ORO = "#E3C08F", CLARO = "#F7F4EE", NOCHE = "11,20,30";
type Foto = HTMLImageElement | HTMLVideoElement;
const lista = (f: Foto | null): f is Foto => !!f && (f instanceof HTMLVideoElement ? f.readyState >= 2 : f.complete && f.naturalWidth > 0);
const fuente = () => getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim() || getComputedStyle(document.body).fontFamily || "Arial, sans-serif";

function cubre(c: CanvasRenderingContext2D, f: Foto, x: number, y: number, w: number, h: number) {
  const a = f instanceof HTMLVideoElement ? f.videoWidth : f.naturalWidth, b = f instanceof HTMLVideoElement ? f.videoHeight : f.naturalHeight;
  const s = Math.max(w / a, h / b); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(f, x + (w - a * s) / 2, y + (h - b * s) / 2, a * s, b * s); c.restore();
}
function parte(c: CanvasRenderingContext2D, t: string, ancho: number, max: number) {
  const p = t.split(" "), l: string[] = []; let a = "";
  for (const x of p) { const s = a ? `${a} ${x}` : x; if (c.measureText(s).width > ancho && a) { l.push(a); a = x; } else a = s; }
  if (a) l.push(a);
  if (l.length > max) { l.length = max; let u = l[max - 1]; while (u && c.measureText(`${u}…`).width > ancho) u = u.slice(0, -1).trimEnd(); l[max - 1] = `${u}…`; }
  return l;
}
/** Marca de luna y esfera, dibujada a la escala pedida. */
function luna(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save(); c.fillStyle = ORO; c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r * .30, y - r * .22, r * .80, 0, 7, true); c.fill("evenodd"); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + r * .82, y - r * .74, r * .27, 0, 7); c.fill(); c.restore();
}

export function dibuja(c: CanvasRenderingContext2D, s: CityScreen, foto: Foto | null, avance = 0) {
  const W = c.canvas.width, H = c.canvas.height, { story: e } = s, F = fuente(), alto = H > W * 1.15, u = alto ? W * 1.35 : Math.min(H, W * .72);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#24435c"); g.addColorStop(1, "#0b141e"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (lista(foto)) cubre(c, foto, 0, 0, W, H);
  const v = c.createLinearGradient(0, H * (alto ? .36 : .30), 0, H); v.addColorStop(0, `rgba(${NOCHE},0)`); v.addColorStop(.52, `rgba(${NOCHE},.62)`); v.addColorStop(1, `rgba(${NOCHE},.95)`); c.fillStyle = v; c.fillRect(0, 0, W, H);
  const a = c.createLinearGradient(0, 0, 0, H * .3); a.addColorStop(0, `rgba(${NOCHE},.62)`); a.addColorStop(1, `rgba(${NOCHE},0)`); c.fillStyle = a; c.fillRect(0, 0, W, H * .3);
  const m = Math.round(u * .075), an = W - m * 2; c.textBaseline = "alphabetic";
  // etiqueta
  let k = u * .043; const mide = () => { c.font = `600 ${k}px ${F}`; c.letterSpacing = `${k * .09}px`; return c.measureText(e.kicker).width; }; let tw = mide(); while (tw + k * 1.7 > an - u * .13 && k > 8) { k *= .94; tw = mide(); } const pat = e.classification === "sponsored";
  c.fillStyle = pat ? ORO : "rgba(12,22,32,.66)"; c.beginPath(); c.roundRect(m, m, tw + k * 1.7, k * 2.15, k * 1.1); c.fill(); if (!pat) { c.strokeStyle = "rgba(227,192,143,.75)"; c.lineWidth = Math.max(1, u * .003); c.stroke(); }
  c.fillStyle = pat ? "#14283a" : ORO; c.fillText(e.kicker, m + k * .9, m + k * 1.44); c.letterSpacing = "0px";
  luna(c, W - m - u * .036, m + u * .048, u * .036);
  // pie
  let y = H - m; const pq = u * .044;
  if (e.price) { const p = u * (alto ? .105 : .112); c.font = `600 ${p}px ${F}`; c.fillStyle = CLARO; c.letterSpacing = `${-p * .02}px`; c.fillText(e.price, m, y); c.letterSpacing = "0px"; y -= p * 1.22; }
  c.font = `400 ${pq}px ${F}`; c.fillStyle = "rgba(247,244,238,.86)"; const sl = parte(c, e.subtitle, an, alto ? 2 : 1); for (let i = sl.length - 1; i >= 0; i--) { c.fillText(sl[i], m, y); if (i) y -= pq * 1.28; } y -= pq * 1.62;
  const t = u * (e.type === "district" || e.type === "trend" ? .150 : e.type === "agent" ? .118 : .088); c.font = `500 ${t}px ${F}`; c.letterSpacing = `${-t * .025}px`; c.fillStyle = "#fff"; const ls = parte(c, e.title, an, alto ? 3 : 2); for (let i = ls.length - 1; i >= 0; i--) { c.fillText(ls[i], m, y); y -= t * 1.06; } c.letterSpacing = "0px";
  c.fillStyle = ORO; c.fillRect(m, y + t * .22, u * .085, Math.max(2, u * .007));
  if (e.type === "video") { const r = u * .085, x = W - m - r, z = H * (alto ? .42 : .46); c.fillStyle = "rgba(247,244,238,.92)"; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); c.fillStyle = "#14283a"; c.beginPath(); c.moveTo(x - r * .28, z - r * .42); c.lineTo(x - r * .28, z + r * .42); c.lineTo(x + r * .48, z); c.fill(); c.fillStyle = ORO; c.fillRect(0, H - Math.max(3, u * .012), W * avance, Math.max(3, u * .012)); }
}

/** Contenido vivo de una pantalla LED: imagen, textos y, en los reels, el clip en movimiento. */
export class ContenidoLed {
  readonly tex: THREE.CanvasTexture; private c: CanvasRenderingContext2D; private foto: HTMLImageElement | null = null; private video: HTMLVideoElement | null = null; private t = 0; private vivo = true;
  constructor(public pantalla: CityScreen, ancho: number, aniso: number, private aviso: () => void) {
    const [w, h] = pantalla.placement.dimensions, l = document.createElement("canvas"); const k = h > w ? ancho * .5625 : ancho; l.width = Math.round(k / 4) * 4; l.height = Math.round(k * h / w / 4) * 4;
    this.c = l.getContext("2d")!; this.tex = new THREE.CanvasTexture(l); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = aniso; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.pinta(); const f = new Image(); f.crossOrigin = "anonymous"; f.decoding = "async"; f.onload = () => { if (this.vivo) { this.foto = f; this.pinta(); } }; f.src = assetPath(pantalla.story.image);
    void document.fonts?.ready.then(() => this.vivo && this.pinta());
  }
  get medidas(): [number, number] { return [this.c.canvas.width, this.c.canvas.height]; }
  private pinta() { const v = this.video; dibuja(this.c, this.pantalla, lista(v) ? v : this.foto, v && v.duration ? v.currentTime / v.duration : 0); this.tex.needsUpdate = true; this.aviso(); }
  cambia(p: CityScreen) {
    if (p.story === this.pantalla.story) return; const antes = this.pantalla.story.image; this.pantalla = p; this.para();
    if (antes === p.story.image) { this.pinta(); return; }
    this.foto = null; this.pinta(); const f = new Image(); f.crossOrigin = "anonymous"; f.onload = () => { if (this.vivo) { this.foto = f; this.pinta(); } }; f.src = assetPath(p.story.image);
  }
  private para() { if (!this.video) return; this.video.pause(); this.video.removeAttribute("src"); this.video.load(); this.video = null; }
  /** Los reels solo se reproducen cuando hay alguien cerca. */
  avanza(dt: number, cerca: boolean) {
    const src = this.pantalla.story.videoSrc; if (!src) return;
    if (!cerca) { if (this.video && !this.video.paused) this.video.pause(); return; }
    if (!this.video) { const v = document.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.src = assetPath(src); this.video = v; }
    if (this.video.paused) void this.video.play().catch(() => {});
    this.t += dt; if (this.t > .09) { this.t = 0; this.pinta(); }
  }
  libera() { this.vivo = false; this.para(); this.tex.dispose(); }
}
