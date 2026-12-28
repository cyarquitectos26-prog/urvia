/** Mide cuánto trabaja de verdad la tarjeta gráfica, para no bajar la calidad cuando el límite es otro (pestaña o panel a 30 cuadros). */
export class Pulso {
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; private consulta: WebGLQuery | null = null; private abierta = false; private n = 0;
  /** Milisegundos por cuadro, suavizados; null si el navegador no lo permite o todavía no hay lectura. */
  gpu: number | null = null;
  constructor(private gl: WebGL2RenderingContext) { this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2"); }
  empieza() { if (!this.ext || this.consulta || this.n++ % 10) return; this.consulta = this.gl.createQuery(); if (!this.consulta) return; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.consulta); this.abierta = true; }
  termina() {
    if (!this.ext || !this.consulta) return; const g = this.gl; if (this.abierta) { g.endQuery(this.ext.TIME_ELAPSED_EXT); this.abierta = false; return; } if (!g.getQueryParameter(this.consulta, g.QUERY_RESULT_AVAILABLE)) return;
    const ms = g.getQueryParameter(this.consulta, g.QUERY_RESULT) / 1e6; if (!g.getParameter(this.ext.GPU_DISJOINT_EXT) && ms > 0) this.gpu = this.gpu === null ? ms : this.gpu * .65 + ms * .35; g.deleteQuery(this.consulta); this.consulta = null;
  }
}
