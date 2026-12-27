"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, MapPin, Plus } from "lucide-react";
import { useApp } from "@/components/app-state";
import { DigitalBillboard } from "@/components/billboard";
import { MapMock } from "@/components/map-mock";
import { agents, billboards, districts, properties } from "@/lib/data/mock";
import { assetPath } from "@/lib/paths";

/** Columna izquierda del inicio: ubicación, distritos, mapa, anuncio y agentes. */
export function HomeGadgets() {
  const { follows, toggleFollow } = useApp();
  const column = useRef<HTMLElement>(null);
  // Si la columna es más alta que la ventana, se queda fija por su borde inferior y no deja un vacío al bajar.
  useEffect(() => {
    const element = column.current;
    if (!element) return;
    const place = () => element.style.setProperty("--gadgets-top", `${Math.min(12, window.innerHeight - element.offsetHeight - 12)}px`);
    const observer = new ResizeObserver(place);
    observer.observe(element);
    window.addEventListener("resize", place);
    return () => { observer.disconnect(); window.removeEventListener("resize", place); };
  }, []);
  return <aside ref={column} className="left-rail gadgets">
    <Link href="/map" className="location-select"><MapPin size={17} /> Lima, Perú <ArrowRight size={15} /></Link>
    <div className="rail-section"><div className="rail-title"><h3>Distritos en tendencia</h3><Link href="/explore" aria-label="Ver todos los distritos"><ArrowRight size={16} /></Link></div>{districts.slice(0, 7).map((d, i) => <Link className="district-row" key={d.id} href={`/district/${d.slug}`}><span className="district-rank">{i + 1}</span><img src={assetPath(d.image)} alt="" /><span><strong>{d.name}</strong><small>{i % 2 ? "Estilo de vida" : "Alta demanda"}</small></span><i className="trend-bars"><b /><b /><b /></i></Link>)}</div>
    <div className="right-panel"><div className="panel-heading"><strong>Propiedades cerca de ti</strong><Link href="/map">Ver mapa <ArrowRight size={14} /></Link></div><MapMock properties={properties} compact /></div>
    <DigitalBillboard billboard={billboards[0]} className="rail-billboard" />
    <div className="right-panel"><div className="panel-heading"><strong>Agentes para seguir</strong><Link href="/agents">Ver todos</Link></div>{agents.slice(0, 3).map(a => <div className="follow-row" key={a.id}><Link href={`/agent/${a.username}`}><img src={assetPath(a.avatar)} alt="" /><span><b>{a.name}</b><small>{a.specialties.slice(0, 2).join(" · ")}</small></span></Link><button onClick={() => toggleFollow(a.id)} aria-label={`${follows.includes(a.id) ? "Dejar de seguir" : "Seguir"} a ${a.name}`}>{follows.includes(a.id) ? "✓" : <Plus size={16} />}</button></div>)}</div>
  </aside>;
}
