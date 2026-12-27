import Link from "next/link";
import type { Property } from "@/types";
import { propertyHref } from "@/lib/property-link";
import { money } from "@/lib/domain";

/** Encuadre: del litoral de San Isidro a La Molina y de Lince a Chorrillos. */
const WEST = -77.064, NORTH = -12.063, SPAN = 0.15, SIZE = 400;
const spot = (lng: number, lat: number): [number, number] => [(lng - WEST) / SPAN * SIZE, (NORTH - lat) / (SPAN * 0.978) * SIZE];
const line = (points: [number, number][]) => points.map(([lng, lat], i) => `${i ? "L" : "M"}${spot(lng, lat).map(n => n.toFixed(1)).join(" ")}`).join(" ");
const coast: [number, number][] = [[-77.1, -12.08], [-77.085, -12.086], [-77.072, -12.097], [-77.058, -12.107], [-77.047, -12.117], [-77.038, -12.127], [-77.031, -12.133], [-77.026, -12.141], [-77.024, -12.15], [-77.027, -12.16], [-77.031, -12.168], [-77.034, -12.178], [-77.04, -12.185], [-77.036, -12.194], [-77.022, -12.203], [-77.005, -12.213], [-76.985, -12.226]];
const avenues: [number, number][][] = [
  [[-77.06, -12.093], [-77.035, -12.0925], [-77.005, -12.0885], [-76.975, -12.0845], [-76.945, -12.077], [-76.91, -12.071]],
  [[-77.037, -12.05], [-77.025, -12.09], [-77.0245, -12.12], [-77.0195, -12.14], [-77.021, -12.158]],
  [[-76.975, -12.05], [-76.973, -12.084], [-76.98, -12.11], [-76.978, -12.14], [-76.975, -12.17], [-76.962, -12.21], [-76.95, -12.23]],
  [[-77.048, -12.112], [-77.02, -12.1135], [-76.995, -12.112], [-76.978, -12.11], [-76.95, -12.107]],
  [[-77.036, -12.126], [-77.01, -12.128], [-76.978, -12.131], [-76.96, -12.139]],
  [[-77.045, -12.058], [-77.068, -12.095]], [[-76.957, -12.05], [-76.949, -12.09], [-76.927, -12.101], [-76.91, -12.103]]
];
const streets: [number, number][][] = [
  [[-77.05, -12.075], [-77.015, -12.072], [-76.98, -12.066]], [[-77.008, -12.06], [-77.003, -12.1], [-76.998, -12.15], [-76.99, -12.19]], [[-77.021, -12.158], [-76.99, -12.163], [-76.955, -12.168]],
  [[-77.05, -12.101], [-77.02, -12.102], [-76.99, -12.099]], [[-77.012, -12.19], [-76.985, -12.196], [-76.95, -12.19]], [[-76.992, -12.075], [-76.99, -12.13]], [[-76.937, -12.06], [-76.932, -12.12], [-76.945, -12.15]], [[-77.043, -12.119], [-77.033, -12.1], [-77.03, -12.075]]
];
const short = (property: Property) => `${Math.round(property.price / 1000)}K`;

/** Mapa ilustrado de Lima: cada precio lleva a su publicación y el fondo abre el mapa completo. */
export function LimaMiniMap({ properties }: { properties: Property[] }) {
  const shore = `${line(coast)} L-40 440 L-40 40 Z`;
  return <div className="mini-map">
    <Link href="/map" className="mini-map-base" aria-label="Abrir el mapa de propiedades de Lima">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <g className="mini-streets">{streets.map((points, i) => <path key={i} d={line(points)}/>)}</g>
        <g className="mini-avenues">{avenues.map((points, i) => <path key={i} d={line(points)}/>)}</g>
        <path className="mini-sea" d={shore}/><path className="mini-shore" d={line(coast)}/>
      </svg>
    </Link>
    {properties.map(property => { const [x, y] = spot(property.location.lng, property.location.lat); return <Link key={property.id} href={propertyHref(property)} className="mini-pin" style={{ left: `${x / SIZE * 100}%`, top: `${y / SIZE * 100}%` }} aria-label={`${property.title}, ${property.location.district}: ${money(property.price, property.currency)}`}><b>{short(property)}</b><span>{property.location.district}</span></Link>; })}
  </div>;
}
