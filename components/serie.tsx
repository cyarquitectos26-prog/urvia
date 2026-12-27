import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { portada } from "@/lib/data/serie";
import "@/app/serie.css";
/** Portadas de la serie en la página de inicio. */
export function SerieStrip() {
  return <section className="serie-strip" aria-labelledby="serie-title"><div className="section-heading"><h2 id="serie-title">Aprende antes de firmar</h2><Link href="/videos">Ver la serie <ArrowRight size={16} /></Link></div><ul>{portada.map(v => <li key={v.id}><Link href={`/videos#${v.id}`}><img src={v.poster} width={270} height={480} loading="lazy" alt=""/><span className="serie-dot"><Play size={18} fill="currentColor"/></span><b>{v.title}</b></Link></li>)}</ul></section>;
}
