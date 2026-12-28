"use client";
/* eslint-disable @next/next/no-img-element -- los medios se sirven tal cual en la exportación estática */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronLeft, ChevronRight, ExternalLink, Heart, Map, Moon, Radio, Share2, Sparkles, Sun, Sunset, Volume2, VolumeX, X, type LucideIcon } from "lucide-react";
import type { allProperties, useApp } from "@/components/app-state";
import type { CityPosition } from "@/components/city3d/CityScene";
import { cityPlan } from "@/lib/city/plan";
import type { CityHour, CityScreen } from "@/lib/city/model";
import { money, propertyMatch } from "@/lib/domain";
import { assetPath } from "@/lib/paths";
import { propertyHref } from "@/lib/property-link";

export const cityHours: { id: CityHour; label: string; Icon: LucideIcon }[] = [
  { id: "dia", label: "Día", Icon: Sun }, { id: "tarde", label: "Atardecer", Icon: Sunset }, { id: "noche", label: "Noche", Icon: Moon },
];

/** Portada de carga: la misma toma con la que empieza el recorrido, para que la imagen «cobre vida» al terminar. */
export function CityLoading({ progress = 0, leaving = false, onGone }: { progress?: number; leaving?: boolean; onGone?: () => void }) {
  return <div className={`city-loading ${leaving ? "leaving" : ""}`} role="status" aria-label="Cargando URVIA City" onTransitionEnd={e => { if (leaving && e.target === e.currentTarget) onGone?.(); }}>
    <picture><source media="(max-aspect-ratio: 1/1)" srcSet={assetPath("/city/portada-movil.webp")} /><img src={assetPath("/city/portada.webp")} alt="" /></picture>
    <div className="city-loading-copy"><span className="city-brand"><img src={assetPath("/brand/urvia-horizontal-dark.svg")} alt="URVIA" width={115} height={38} /><em>CITY</em></span><p>{progress < .97 ? "Preparando la avenida" : "Encendiendo las luces"}</p><div className="city-loading-track"><i style={{ transform: `scaleX(${Math.max(.03, progress)})` }} /></div></div>
  </div>;
}

export function CityHourSwitch({ hour, onChange }: { hour: CityHour; onChange: (hour: CityHour) => void }) {
  return <div className="city-hours" role="radiogroup" aria-label="Momento del día">{cityHours.map(({ id, label, Icon }) => <button key={id} type="button" role="radio" aria-checked={hour === id} aria-label={label} title={label} className={hour === id ? "active" : ""} onClick={() => onChange(id)}><Icon size={16} /><span>{label}</span></button>)}</div>;
}

export function CityFallback({ screens, onSelect }: { screens: CityScreen[]; onSelect: (screenId: string) => void }) {
  return <div className="city-2d" aria-label="City en vista editorial">
    <div className="city-2d-intro"><span className="city-overline"><Radio size={15} /> CENTRAL AVENUE · VISTA EDITORIAL</span><h1>Una avenida llena de posibilidades.</h1><p>Explora las mismas pantallas y campañas de la ciudad en una vista ligera.</p></div>
    <div className="city-2d-grid">{screens.map(({ placement, story }, i) => <button key={placement.id} className={`city-2d-card ${i === 0 ? "large" : ""} ${story.classification === "sponsored" ? "sponsored" : ""}`} onClick={() => onSelect(placement.screenId)}>
      <img src={assetPath(story.image)} alt="" loading="lazy" /><span className="city-2d-shade" /><span className="city-2d-screen">{placement.screenId} · {placement.size.toUpperCase()}</span><span className="city-2d-copy"><small>{story.kicker}</small><strong>{story.title}</strong><em>{story.subtitle}</em>{story.price && <b>{story.price}</b>}</span>
    </button>)}</div>
  </div>;
}

/** Plano de la avenida en planta: edificios, alameda, malecón y mar, con la posición y la mirada del visitante. */
export function CityMiniMap({ position, screens, selectedId, onFocus }: { position: CityPosition; screens: CityScreen[]; selectedId: string | null; onFocus: (id: string) => void }) {
  const { view, pool, crossings, buildings, edge } = cityPlan;
  const left = (x: number) => `${(x - view.x) / view.width * 100}%`, top = (z: number) => `${(z - view.z) / view.depth * 100}%`;
  const plan = useMemo(() => <svg viewBox={`${view.x} ${view.z} ${view.width} ${view.depth}`} aria-hidden="true">
    <rect className="sea" x={view.x} y={view.z} width={view.width} height={edge - view.z} /><rect className="park" x={view.x} y={edge} width={view.width} height={62} /><rect className="walk" x={-17} y={edge} width={34} height={62} />
    <rect className="road" x={-13.4} y={-194} width={26.8} height={242} />{crossings.map(([a, b]) => <rect key={a} className="road" x={view.x} y={a} width={view.width} height={b - a} />)}
    <rect className="walk" x={-5.2} y={-181} width={10.4} height={229} /><path className="palms" d="M-3.4 44V-180M3.4 44V-180" />
    {buildings.map(([x, z, w, d]) => <rect key={`${x}${z}`} className="block" x={x} y={z} width={w} height={d - .8} rx={.6} />)}<circle className="pool" cx={pool.x} cy={pool.z} r={pool.radius} />
  </svg>, [buildings, crossings, edge, pool, view]);
  return <div className="city-minimap"><div className="city-minimap-head"><span><Map size={14} /> Plano</span><small>21 pantallas</small></div>
    <div className="city-map-track">{plan}
      {screens.map(({ placement, story }) => <button key={placement.id} className={`city-map-dot ${story.classification === "sponsored" ? "sponsored" : ""} ${selectedId === placement.screenId ? "selected" : ""}`} style={{ left: left(Math.sign(placement.position[0]) * Math.min(Math.abs(placement.position[0]), 25)), top: top(placement.position[2]) }} onClick={() => onFocus(placement.screenId)} title={`${placement.screenId}: ${story.title}`} aria-label={`Ir a pantalla ${placement.screenId}: ${story.title}`} />)}
      <span className="city-map-user" style={{ left: left(position.x), top: top(position.z), transform: `translate(-50%,-50%) rotate(${-position.yaw}rad)` }} title="Tu posición" />
      <span className="city-map-end sea">Océano Pacífico</span><span className="city-map-end start">Inicio</span>
    </div></div>;
}

interface PreviewProps {
  screen: CityScreen; all: ReturnType<typeof allProperties>; place: { index: number; total: number }; isSaved: boolean; isFollowed: boolean; forSale: "free" | "taken" | null;
  preferences: ReturnType<typeof useApp>["preferences"]; soundOn: boolean; onAmbient: () => void; onClose: () => void; onSave: () => void; onFollow: () => void; onOpen: () => void; onStep?: (direction: 1 | -1) => void;
}
export function CityPropertyPreview({ screen, all, place, isSaved, isFollowed, forSale, preferences, soundOn, onAmbient, onClose, onSave, onFollow, onOpen, onStep }: PreviewProps) {
  const { placement, story } = screen;
  const property = all.find(p => p.id === story.propertyId);
  const match = property ? propertyMatch(property, preferences) : null;
  const [copied, setCopied] = useState(false);
  async function copy() { try { const url = new URL(window.location.href); url.searchParams.set("billboard", placement.screenId); await navigator.clipboard.writeText(url.toString()); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); } }
  return <aside className="city-preview" role="dialog" aria-label={`Pantalla ${placement.screenId}: ${story.title}`}>
    <button className="city-preview-close" onClick={onClose} aria-label="Cerrar panel"><X size={17} /></button>
    <div className="city-preview-cover"><img src={assetPath(story.image)} alt="" /><span>{story.classification === "sponsored" ? "PATROCINADO" : story.kicker}</span></div>
    <div className="city-preview-body"><small className="city-preview-screen">PANTALLA {placement.screenId} · {placement.dimensions.map(v => v.toLocaleString("es-PE", { maximumFractionDigits: 1 })).join(" × ")} M</small><h2>{story.title}</h2><p>{story.subtitle}</p>{property && <><strong className="city-preview-price">{money(property.price, property.currency)}</strong><div className="city-preview-facts"><span>{property.area} m²</span>{property.bedrooms > 0 && <span>{property.bedrooms} dorm.</span>}{property.bathrooms > 0 && <span>{property.bathrooms} baños</span>}</div>{match !== null && <div className="city-preview-match"><Sparkles size={15} /> {match}% para ti</div>}</>}
      <div className="city-preview-actions"><Link href={property ? propertyHref(property) : story.href} className="city-action-primary" onClick={onOpen}>{property ? "Ver propiedad" : story.type === "agent" ? "Ver agente" : story.type === "video" ? "Ver videos" : "Explorar"} <ExternalLink size={15} /></Link>{property && <button className={`city-action-icon ${isSaved ? "active" : ""}`} onClick={onSave} aria-label={isSaved ? "Quitar de guardados" : "Guardar propiedad"}><Heart size={19} fill={isSaved ? "currentColor" : "none"} /></button>}{story.agentId && <button className="city-action-secondary" onClick={onFollow}>{isFollowed ? "Siguiendo" : "Seguir agente"}</button>}<button className="city-action-icon" onClick={copy} aria-label="Copiar enlace a esta pantalla">{copied ? <Check size={18} /> : <Share2 size={18} />}</button></div>
      {story.type === "video" && <><button className="city-preview-ambient" onClick={onAmbient}>{soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}{soundOn ? "Silenciar ambiente" : "Activar ambiente"}</button><p className="city-preview-note">Clip visual de 6 segundos creado a partir de la portada. La pantalla reproduce el loop sin audio.</p></>}
      {forSale && <Link href="/dashboard/promote/create" className="city-preview-ad"><span><strong>Anuncia en esta pantalla</strong><small>Visibilidad {placement.visibilityScore} de 100 · {forSale === "free" ? "disponible en la demo" : "con campaña activa"}</small></span><ArrowRight size={17} /></Link>}
      {story.classification === "sponsored" && <p className="city-preview-note">Espacio publicitario de demostración. La visibilidad se mide después de aparecer en pantalla durante al menos 1,2 segundos.</p>}
    </div>
    {onStep && <div className="city-preview-nav"><button onClick={() => onStep(-1)}><ChevronLeft size={16} /> Anterior</button><span>{place.index} de {place.total}</span><button onClick={() => onStep(1)}>Siguiente <ChevronRight size={16} /></button></div>}
  </aside>;
}
