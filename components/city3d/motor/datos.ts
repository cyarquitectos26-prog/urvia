import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** Tramo dibujable: nombre, primer índice, cantidad, centro (x, y, z) y radio. */
export type Trozo = [string, number, number, number, number, number, number];
export interface Grupo { vertices: number; paso: number; indices: number; trozos: Trozo[]; datos: Uint8Array; orden: Uint32Array }
export interface PantallaFisica { id: string; pos: [number, number, number]; rot: number; w: number; h: number; size: string; montaje: string }
export interface Letrero { t: string; p: [number, number, number]; n: [number, number, number]; a: number }
export interface Avenida {
  escala: number[]; origen: [number, number, number]; paso: number; lm: [number, number, number, number];
  opaco: Grupo; suelo: Grupo; vidrio: Grupo; baranda: Grupo;
  pantallas: PantallaFisica[]; letreros: Letrero[]; rotulos: Record<string, [number, number, number, number]>; halos: number[][]; palmeras: number[][]; arboles: number[][]; autos: number[][];
  fondo: number[][]; monumento: { contorno: [number, number][]; z: number; esp: number; esfera: [number, number, number] };
  foco: Record<string, [number, number, number, number]>; choques: [number, number, number, number][]; tiposPlanta: string[]; plantas: Float32Array; sondas: { x: number[]; y: number[]; z: number[]; datos: Uint8Array };
}

/** Descarga con avance real, para la barra de carga. */
export async function descarga(url: string, avance: (bytes: number) => void): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar ${url} (${r.status})`);
  if (!r.body) { const b = await r.arrayBuffer(); avance(b.byteLength); return b; }
  const lector = r.body.getReader(); const partes: Uint8Array[] = []; let total = 0;
  for (;;) { const { done, value } = await lector.read(); if (done) break; partes.push(value); total += value.length; avance(value.length); }
  const junto = new Uint8Array(total); let o = 0; for (const p of partes) { junto.set(p, o); o += p.length; }
  // los modelos viajan comprimidos con gzip y se abren aquí
  if (junto[0] === 0x1f && junto[1] === 0x8b) return new Response(new Blob([junto]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  return junto.buffer;
}

export async function leeAvenida(buf: ArrayBuffer): Promise<Avenida> {
  await MeshoptDecoder.ready;
  const n = new DataView(buf).getUint32(4, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  const base = 8 + n + ((4 - (n % 4)) % 4);
  const grupos: Record<string, Grupo> = {};
  for (const [k, g] of Object.entries(j.grupos as Record<string, { vertices: number; paso: number; indices: number; trozos: Trozo[]; v: [number, number]; i: [number, number] }>)) {
    const datos = new Uint8Array(g.vertices * g.paso), orden = new Uint8Array(g.indices * 4);
    MeshoptDecoder.decodeVertexBuffer(datos, g.vertices, g.paso, new Uint8Array(buf, base + g.v[0], g.v[1]));
    MeshoptDecoder.decodeIndexBuffer(orden, g.indices, 4, new Uint8Array(buf, base + g.i[0], g.i[1]));
    grupos[k] = { vertices: g.vertices, paso: g.paso, indices: g.indices, trozos: g.trozos, datos, orden: new Uint32Array(orden.buffer) };
  }
  const copia = (r: [number, number]) => buf.slice(base + r[0], base + r[0] + r[1]);
  return { ...j, ...grupos, plantas: new Float32Array(copia(j.plantasB)), sondas: { ...j.sondas, datos: new Uint8Array(copia(j.sondasB)) } } as Avenida;
}

/** Separa un atributo del vértice empaquetado. */
export function columna<T extends Int16Array | Uint16Array | Uint8Array>(g: Grupo, desde: number, comp: number, C: { new (n: number): T; BYTES_PER_ELEMENT: number }): T {
  const sal = new C(g.vertices * comp), b = C.BYTES_PER_ELEMENT, dst = new Uint8Array(sal.buffer), ancho = comp * b;
  for (let i = 0, o = desde, d = 0; i < g.vertices; i++, o += g.paso) for (let k = 0; k < ancho; k++) dst[d++] = g.datos[o + k];
  return sal;
}
