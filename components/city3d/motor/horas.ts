import * as THREE from "three";

export type Hora = "dia" | "tarde" | "noche";
export interface Ambiente {
  cielo: THREE.Vector3; poniente: THREE.Vector3; lampara: THREE.Vector3; pantalla: THREE.Vector3; rebote: THREE.Vector3;
  sol: THREE.Vector3; solColor: THREE.Vector3; nieblaE: THREE.Vector3; nieblaO: THREE.Vector3; niebla: number;
  foco: number; baliza: number; umbral: number; interior: THREE.Vector3; tienda: THREE.Vector3; led: number; mojado: number;
  expo: number; con: number; bri: number; sat: number; vin: number; tono: THREE.Vector3; cieloG: number; luna: number;
}
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Tres momentos del día. Los colores multiplican los grupos de luz ya calculados en cada superficie. */
export const HORAS: Record<Hora, Ambiente> = {
  tarde: {
    cielo: v(.235, .265, .47), poniente: v(1.55, .74, .36), lampara: v(1.02, .60, .29), pantalla: v(.34, .40, .50), rebote: v(0, 0, 0),
    sol: v(-.075, .070, -1).normalize(), solColor: v(6.2, 2.5, .95), nieblaE: v(.62, .48, .44), nieblaO: v(2.5, 1.22, .50), niebla: .00095,
    foco: 7.5, baliza: 5, umbral: .56, interior: v(1.55, 1.38, 1.20), tienda: v(2.3, 2.1, 1.85), led: 3.1, mojado: 1,
    expo: .92, con: 1.28, bri: .10, sat: 1.22, vin: .42, tono: v(1.02, 1, .98), cieloG: 1.25, luna: .55,
  },
  noche: {
    cielo: v(.020, .028, .058), poniente: v(.012, .010, .012), lampara: v(1.22, .72, .355), pantalla: v(.46, .54, .68), rebote: v(0, 0, 0),
    sol: v(.5, .56, -.62).normalize(), solColor: v(.035, .045, .075), nieblaE: v(.030, .034, .052), nieblaO: v(.050, .044, .052), niebla: .0016,
    foco: 9, baliza: 5, umbral: .72, interior: v(1.45, 1.28, 1.08), tienda: v(2.1, 1.9, 1.65), led: 1.9, mojado: 1,
    expo: 1.12, con: 1.28, bri: .13, sat: 1.18, vin: .55, tono: v(1, 1, 1.03), cieloG: .16 * 1.1, luna: 1,
  },
  dia: {
    // sol de media mañana a la espalda, cielo azul despejado: proporciones de la atmósfera simulada en tools/city
    cielo: v(.40, .60, 1.00), poniente: v(.34, .42, .52), lampara: v(.02, .013, .006), pantalla: v(.05, .06, .07), rebote: v(4.6, 4.2, 3.55),
    sol: v(-.30, .80, .62).normalize(), solColor: v(5.0, 4.5, 3.75), nieblaE: v(1.42, 1.82, 2.12), nieblaO: v(1.48, 1.88, 2.18), niebla: .00050,
    foco: 0, baliza: 1, umbral: .04, interior: v(1.0, .92, .82), tienda: v(1.9, 1.75, 1.55), led: 5.0, mojado: .10,
    expo: .94, con: 1.40, bri: .05, sat: 1.26, vin: .20, tono: v(1.01, 1, .985), cieloG: 2.6, luna: .0,
  },
};
export function mezcla(a: Ambiente, b: Ambiente, t: number, s: Ambiente) {
  for (const k of Object.keys(a) as (keyof Ambiente)[]) { const x = a[k], y = b[k]; if (typeof x === "number") (s as unknown as Record<string, number>)[k] = x + ((y as number) - x) * t; else (s[k] as THREE.Vector3).lerpVectors(x, y as THREE.Vector3, t); }
}
export const copiaAmbiente = (a: Ambiente): Ambiente => Object.fromEntries(Object.entries(a).map(([k, x]) => [k, typeof x === "number" ? x : x.clone()])) as unknown as Ambiente;
