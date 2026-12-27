import type { Metadata } from "next";
import Link from "next/link";
import { assetPath } from "@/lib/paths";
export const metadata: Metadata = { title: "Nosotros", description: "César Calderón, arquitecto peruano, construye URVIA: la red social inmobiliaria del Perú." };
const ideas = [
  ["Las propiedades se recorren", "Con mapa, video y una ciudad en 3D, en vez de una lista infinita de fotos iguales."],
  ["Los agentes tienen nombre y cara", "Sigues a personas, ves cómo trabajan y decides con quién hablar."],
  ["Los datos se explican", "Precio por m², orientación, papeles y crédito, en palabras de todos los días."]
];
export default function Page() {
  return <div className="page-shell about-page"><section className="founder"><div className="founder-photo"><img src={assetPath("/images/cesar-calderon.webp")} width={900} height={1080} alt="César Calderón, fundador de URVIA"/></div><div className="founder-copy"><h1>César Calderón</h1><p className="founder-role">Fundador de URVIA. Arquitecto y especialista BIM.</p><p>Su trabajo es modelar edificios completos antes de que existan. Con URVIA lleva esa idea a la búsqueda de vivienda: que puedas recorrer, entender y comparar un lugar antes de pisarlo.</p><p className="founder-quote">Tu próxima propiedad no se busca.<br/>Se descubre.</p><div className="founder-actions"><Link href="/equipo" className="button primary">Conocer al equipo digital</Link><Link href="/videos" className="button outline">Ver los videos</Link></div></div></section><section className="ideas" aria-label="Qué hace distinta a URVIA">{ideas.map(([title, text]) => <article key={title}><h2>{title}</h2><p>{text}</p></article>)}</section></div>;
}
