/** Ambiente sonoro generado en el navegador: calle a lo lejos y olas que se acercan al llegar al malecón. */
export class Sonido {
  private ctx: AudioContext; private calle: GainNode; private mar: GainNode; private viento: GainNode; private salida: GainNode; private fuentes: AudioScheduledSourceNode[] = [];
  constructor() {
    const c = this.ctx = new AudioContext(); this.salida = c.createGain(); this.salida.gain.value = 0; this.salida.connect(c.destination);
    // ruido rosado de 6 s, sin costura audible
    const n = c.sampleRate * 6, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let a0 = 0, a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a0 = .99765 * a0 + w * .099046; a1 = .963 * a1 + w * .2965164; a2 = .57 * a2 + w * 1.0526913; d[i] = (a0 + a1 + a2 + w * .1848) * .16; } const f = Math.round(c.sampleRate * .4); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); } }
    const capa = (tipo: BiquadFilterType, hz: number, q: number, ini: number) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 5.6; f.type = tipo; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.salida); s.start(0, ini); this.fuentes.push(s); return { f, g }; };
    this.calle = capa("lowpass", 170, .4, 0).g; this.viento = capa("bandpass", 420, .5, 1.7).g; const m = capa("lowpass", 900, .3, 3.1); this.mar = m.g;
    // el oleaje sube y baja con dos ritmos que no coinciden
    for (const [hz, k] of [[.083, 420], [.131, 260]] as const) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = k; o.connect(g).connect(m.f.frequency); o.start(); this.fuentes.push(o); }
    this.salida.gain.setTargetAtTime(.9, c.currentTime, .8); this.posicion(29, 2);
  }
  /** Mezcla según el lugar: `z` a lo largo de la avenida, `y` altura de la cámara. */
  posicion(z: number, y: number) {
    const t = this.ctx.currentTime, cerca = Math.min(1, Math.max(0, (-z - 60) / 170)), alto = Math.min(1, Math.max(0, (y - 6) / 50));
    this.mar.gain.setTargetAtTime(.05 + .75 * cerca * cerca + .12 * alto, t, .6); this.calle.gain.setTargetAtTime(.85 * (1 - .75 * cerca) * (1 - .5 * alto), t, .6); this.viento.gain.setTargetAtTime(.05 + .12 * cerca + .22 * alto, t, .6);
  }
  cierra() { const c = this.ctx; this.salida.gain.setTargetAtTime(0, c.currentTime, .15); window.setTimeout(() => { this.fuentes.forEach(f => { try { f.stop(); } catch { /* ya detenida */ } }); void c.close(); }, 500); }
}
