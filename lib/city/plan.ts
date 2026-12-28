/** Planta de la avenida en metros, para el plano del recorrido. x crece a la derecha; -z avanza hacia el mar. */
export const cityPlan = {
  /** Inicio del recorrido, remate de la alameda y borde del malecón. */
  start: 29, end: -176, edge: -262,
  view: { x: -54, z: -274, width: 108, depth: 322 },
  pool: { x: 0, z: -229, radius: 14 },
  crossings: [[-50, -38], [-128, -116], [-194, -182]] as [number, number][],
  /** [x, z del fondo, ancho, largo] de cada edificio. */
  buildings: [
    [-34, 8, 17, 32], [-34, -12, 17, 20], [-34, -38, 17, 26], [-34, -70, 17, 20], [-34, -88, 17, 18], [-34, -116, 17, 28], [-34, -146, 17, 18], [-34, -182, 17, 36],
    [17, 6, 17, 34], [17, -14, 17, 20], [17, -38, 17, 24], [17, -66, 17, 16], [17, -90, 17, 24], [17, -116, 17, 26], [17, -152, 17, 24], [17, -164, 17, 12], [17, -182, 17, 18],
  ] as [number, number, number, number][],
};
export const cityProgress = (z: number) => Math.min(100, Math.max(0, Math.round((cityPlan.start - z) / (cityPlan.start - cityPlan.end) * 100)));
