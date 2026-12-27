"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, Check, MapPin, Plus } from "lucide-react";
import { useApp } from "@/components/app-state";
import { LimaMiniMap } from "@/components/lima-mini-map";
import { VerificationBadge } from "@/components/property";
import { agents, districts, properties } from "@/lib/data/mock";
import { assetPath } from "@/lib/paths";

const nearby = ["prop-01", "prop-02", "prop-03", "prop-04", "prop-05"].map(id => properties.find(p => p.id === id)).filter(p => p !== undefined);
const listings = (district: string) => properties.filter(p => p.location.district === district).length;

/** Segunda columna de la portada: distritos, mapa y agentes en un solo panel. */
export function HomeWidgets() {
  const { follows, toggleFollow } = useApp();
  const column = useRef<HTMLElement>(null);
  // Si el panel es más alto que la ventana, se queda fijo por su borde inferior y no deja un vacío al bajar.
  useEffect(() => {
    const element = column.current;
    if (!element) return;
    const place = () => element.style.setProperty("--widgets-top", `${Math.min(16, window.innerHeight - element.offsetHeight - 16)}px`);
    const observer = new ResizeObserver(place);
    observer.observe(element);
    window.addEventListener("resize", place);
    return () => { observer.disconnect(); window.removeEventListener("resize", place); };
  }, []);
  return <aside ref={column} className="home-widgets" aria-label="Lima de un vistazo">
    <Link href="/map" className="widget-city"><MapPin size={18}/> Lima, Perú <ArrowRight size={16}/></Link>
    <section className="widget widget-districts"><header><h3>Distritos en tendencia</h3><Link href="/explore"><span>Ver todos</span><ArrowRight size={16}/></Link></header>
      <ol>{districts.slice(0, 7).map((district, i) => <li key={district.id}><Link href={`/district/${district.slug}`}><span className="widget-rank">{i + 1}</span><img src={assetPath(district.image)} alt="" width={40} height={40} loading="lazy"/><span><b>{district.name}</b><small>{listings(district.name)} propiedades</small></span></Link></li>)}</ol>
    </section>
    <section className="widget widget-map"><header><h3>Propiedades cerca de ti</h3><Link href="/map"><span>Ver mapa</span><ArrowRight size={16}/></Link></header><LimaMiniMap properties={nearby}/></section>
    <section className="widget widget-agents"><header><h3>Agentes para seguir</h3><Link href="/agents"><span>Ver todos</span><ArrowRight size={16}/></Link></header>
      <ul>{agents.slice(0, 3).map(agent => { const following = follows.includes(agent.id); return <li key={agent.id}><Link href={`/agent/${agent.username}`}><img src={assetPath(agent.avatar)} alt="" width={40} height={40} loading="lazy"/><span><b>{agent.name} {agent.verified && <VerificationBadge compact/>}</b><small>{agent.specialties.slice(0, 2).join(" y ")}</small></span></Link><button type="button" onClick={() => toggleFollow(agent.id)} aria-pressed={following} aria-label={`${following ? "Dejar de seguir" : "Seguir"} a ${agent.name}`}>{following ? <Check size={17}/> : <Plus size={17}/>}</button></li>; })}</ul>
    </section>
  </aside>;
}
