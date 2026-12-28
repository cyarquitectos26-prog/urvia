"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bookmark, Building2, Footprints, Map, Maximize2, Megaphone, Minimize2, MousePointerClick, Pause, Plane, Play, Radio, RotateCcw, Search, Settings2, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { allProperties, useApp } from "@/components/app-state";
import { CityErrorBoundary } from "@/components/city3d/CityErrorBoundary";
import { CityFallback, CityHourSwitch, CityLoading, CityMiniMap, CityPropertyPreview } from "@/components/city3d/CityPanels";
import { CityScene, type CityDrive, type CityPin, type CityPosition } from "@/components/city3d/CityScene";
import { Sonido } from "@/components/city3d/motor/sonido";
import { recordCityEvent } from "@/lib/city/analytics";
import { buildCityScreens, findCityScreen, resolveCityPromotionPlacements, sponsoredScreenIds, type CityHour, type CityQuality, type CityScreen } from "@/lib/city/model";
import { cityPlan, cityProgress } from "@/lib/city/plan";
import { money } from "@/lib/domain";
import { assetPath } from "@/lib/paths";

type Level = Exclude<CityQuality, "auto">;
type Filter = "todo" | "Casa" | "Departamento" | "Terreno" | "Proyecto" | "agentes" | "distritos" | "anuncios";
const filters: { id: Filter; label: string }[] = [{ id: "todo", label: "Todo" }, { id: "Casa", label: "Casas" }, { id: "Departamento", label: "Departamentos" }, { id: "Proyecto", label: "Proyectos" }, { id: "Terreno", label: "Terrenos" }, { id: "agentes", label: "Agentes" }, { id: "distritos", label: "Distritos" }, { id: "anuncios", label: "Espacios para anunciar" }];
const hourLabel: Record<CityHour, string> = { dia: "DÍA", tarde: "ATARDECER", noche: "NOCHE" };

/** Pide la tarjeta gráfica potente y decide con qué detalle empezar; después la escena se ajusta sola. */
function inspectDevice(): { webgl: boolean; level: Level } {
  try {
    const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true, powerPreference: "high-performance" }); if (!gl) return { webgl: false, level: "low" };
    const info = gl.getExtension("WEBGL_debug_renderer_info"), gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension("WEBGL_lose_context")?.loseContext();
    const cores = navigator.hardwareConcurrency || 4, memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8, phone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.screen.width, window.screen.height) < 700;
    if (phone) return { webgl: true, level: cores >= 6 && memory >= 6 ? "medium" : "low" };
    if (/NVIDIA|GeForce|Quadro|RTX|Radeon (RX|Pro)|Apple M\d|Arc\(TM\) [AB]\d/i.test(gpu)) return { webgl: true, level: "high" };
    return { webgl: true, level: cores <= 4 || memory <= 4 ? "low" : "medium" };
  } catch { return { webgl: false, level: "low" }; }
}
const remembered = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* en modo privado City funciona igual, sin recordar */ } };

function matches({ story, placement }: CityScreen, filter: Filter, type?: string) {
  if (filter === "todo") return true; if (filter === "anuncios") return sponsoredScreenIds.includes(placement.screenId);
  if (filter === "agentes") return story.type === "agent"; if (filter === "distritos") return story.type === "district" || story.type === "trend"; return type === filter;
}

export default function CityExperience() {
  const { campaigns, published, preferences, saved, toggleSave, follows, toggleFollow } = useApp();
  const all = useMemo(() => allProperties(published), [published]);
  const screens = useMemo(() => buildCityScreens(all, campaigns, preferences), [all, campaigns, preferences]);
  const promoted = useMemo(() => resolveCityPromotionPlacements(campaigns), [campaigns]);
  const typeOf = useCallback((s: CityScreen) => all.find(p => p.id === s.story.propertyId)?.type, [all]);
  const [mode, setMode] = useState<"checking" | "3d" | "2d">("checking");
  const [quality, setQuality] = useState<CityQuality>("auto"); const [detected, setDetected] = useState<Level>("medium");
  const level = quality === "auto" ? detected : quality;
  const [progress, setProgress] = useState(0); const [ready, setReady] = useState(false); const [covered, setCovered] = useState(true); const [intro, setIntro] = useState(false);
  const [hour, setHour] = useState<CityHour>("dia"); const [view, setView] = useState<"calle" | "aerea">("calle"); const [filter, setFilter] = useState<Filter>("todo");
  const [autoTour, setAutoTour] = useState(false); const [showMap, setShowMap] = useState(false); const [showSettings, setShowSettings] = useState(false); const [arrival, setArrival] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null); const [focusId, setFocusId] = useState<string | null>(null); const [lookedAt, setLookedAt] = useState<string | null>(null);
  const [position, setPosition] = useState<CityPosition>({ x: 0, z: cityPlan.start, yaw: 0 }); const [walked, setWalked] = useState(false);
  const [query, setQuery] = useState(""); const [searchMessage, setSearchMessage] = useState(""); const [soundOn, setSoundOn] = useState(false);
  const drive = useRef<CityDrive>({ forward: 0, side: 0 }), sound = useRef<Sonido | null>(null), arrived = useRef(false);
  const selected = screens.find(s => s.placement.screenId === selectedId), looked = screens.find(s => s.placement.screenId === lookedAt);
  const route = useMemo(() => { const list = screens.filter(s => matches(s, filter, typeOf(s))); return list.some(s => s.placement.screenId === selectedId) ? list : screens; }, [screens, filter, typeOf, selectedId]);

  useEffect(() => {
    let live = true;
    queueMicrotask(() => {
      if (!live) return; const device = inspectDevice(), light = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; setDetected(device.level); setMode(device.webgl && !light ? "3d" : "2d");
      const last = remembered("urvia-city-hour"); if (last === "dia" || last === "noche" || last === "tarde") setHour(last);
      setIntro(remembered("urba-city-entered-v1") !== "yes" && !new URLSearchParams(window.location.search).has("billboard"));
    });
    recordCityEvent({ name: "cityVisit" }); const started = Date.now();
    return () => { live = false; recordCityEvent({ name: "visitTime", value: Math.round((Date.now() - started) / 1000) }); };
  }, []);
  useEffect(() => { const id = new URLSearchParams(window.location.search).get("billboard"); if (id && screens.some(s => s.placement.screenId === id)) queueMicrotask(() => { setSelectedId(id); setFocusId(id); }); }, [screens]);
  useEffect(() => () => { sound.current?.cierra(); sound.current = null; }, []);
  useEffect(() => { if (!searchMessage.endsWith("encontrada")) return; const t = window.setTimeout(() => setSearchMessage(""), 3200); return () => window.clearTimeout(t); }, [searchMessage]);

  const select = useCallback((id: string) => { const screen = screens.find(s => s.placement.screenId === id); if (!screen) return; setSelectedId(id); setShowSettings(false); setArrival(false); setSearchMessage(""); const url = new URL(window.location.href); url.searchParams.set("billboard", id); window.history.replaceState({}, "", url); recordCityEvent({ name: "billboardClick", screenId: id, promotionId: screen.story.promotionId }); }, [screens]);
  const focus = useCallback((id: string) => { setFocusId(`${id}:${Date.now()}`); setAutoTour(false); setView("calle"); setWalked(true); select(id); }, [select]);
  const closePanel = useCallback(() => { setSelectedId(null); const url = new URL(window.location.href); url.searchParams.delete("billboard"); window.history.replaceState({}, "", url); }, []);
  const step = (direction: 1 | -1) => { const i = route.findIndex(s => s.placement.screenId === selectedId), next = route[(i + direction + route.length) % route.length]; if (next) focus(next.placement.screenId); };
  function searchCity(e: React.FormEvent) { e.preventDefault(); const found = findCityScreen(query, screens); if (found) { focus(found.placement.screenId); setSearchMessage(`Pantalla ${found.placement.screenId} encontrada`); } else setSearchMessage("No hay una pantalla para esa búsqueda. Prueba con un distrito o propiedad."); }
  function enter(tour = false) { setIntro(false); if (tour) startTour(true); remember("urba-city-entered-v1", "yes"); }
  function startTour(on: boolean) { setAutoTour(on); if (on) { setView("calle"); setWalked(true); setArrival(false); closePanel(); } }
  function changeView(next: "calle" | "aerea") { setView(next); setAutoTour(false); setArrival(false); setWalked(true); closePanel(); }
  function goHome() { if (mode === "2d") document.querySelector(".city-2d")?.scrollTo({ top: 0, behavior: "smooth" }); else { setAutoTour(false); setView("calle"); setArrival(false); setFocusId(`START:${Date.now()}`); setWalked(false); } closePanel(); }
  function changeHour(next: CityHour) { setHour(next); remember("urvia-city-hour", next); }
  function changeMode(next: "3d" | "2d") { setReady(false); setCovered(true); setProgress(0); setView("calle"); setAutoTour(false); setMode(next); }
  function changeQuality(next: CityQuality) { const before = level, after = next === "auto" ? detected : next; setQuality(next); if (before !== after && mode === "3d") { setReady(false); setCovered(true); setProgress(0); setAutoTour(false); setView("calle"); } }
  function setAmbient(on: boolean) { if (!on) { sound.current?.cierra(); sound.current = null; setSoundOn(false); return; } try { sound.current ??= new Sonido(); sound.current.posicion(position.z, view === "aerea" ? 60 : 2); setSoundOn(true); } catch { setSoundOn(false); } }
  const onPosition = useCallback((p: CityPosition) => {
    setPosition(p); sound.current?.posicion(p.z, p.height ?? 2);
    if (!p.height && Math.hypot(p.x, p.z - cityPlan.start) > 3) setWalked(true);
    if (!p.height && p.z < cityPlan.end - 1 && !arrived.current) { arrived.current = true; setArrival(true); }
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (t instanceof HTMLInputElement) return; if (e.key === "Escape") { if (selectedId) closePanel(); setShowSettings(false); setArrival(false); } if (e.key === "Enter" && t === document.body && lookedAt && !selectedId && !intro) focus(lookedAt); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [closePanel, focus, intro, lookedAt, selectedId]);

  const pins = useMemo<CityPin[]>(() => screens.map(s => {
    const { story, placement } = s, type = typeOf(s), property = all.find(p => p.id === story.propertyId), id = placement.screenId, ad = filter === "anuncios" && sponsoredScreenIds.includes(id);
    const [label, detail] = ad ? [`Pantalla ${id}`, promoted.has(id) ? "Con campaña activa" : `Disponible · visibilidad ${placement.visibilityScore}`] : story.type === "video" ? ["Video", property?.title || story.title] : property ? [money(property.price, property.currency), `${property.type} · ${property.location.district}`] : story.type === "agent" ? [story.title, "Agente destacado"] : story.type === "editorial" ? ["Ideas URVIA", "Historias para vivir mejor"] : [story.title, "Distrito en tendencia"];
    return { id, label, detail, tone: story.classification === "sponsored" || ad ? "sponsored" : property ? "property" : "other", dimmed: !matches(s, filter, type) };
  }), [all, filter, promoted, screens, typeOf]);
  const counts = useMemo(() => Object.fromEntries(filters.map(f => [f.id, screens.filter(s => matches(s, f.id, typeOf(s))).length])) as Record<Filter, number>, [screens, typeOf]);

  const fallback = mode === "2d", aerial = view === "aerea" && !fallback, percent = cityProgress(position.z), hold = (key: keyof CityDrive, value: number) => ({ onPointerDown: () => { drive.current[key] = value; setWalked(true); }, onPointerUp: () => { drive.current[key] = 0; }, onPointerLeave: () => { drive.current[key] = 0; }, onPointerCancel: () => { drive.current[key] = 0; } });
  return <div className={`city-experience hour-${hour} ${fallback ? "is-2d" : ""} ${aerial ? "is-aerial" : ""} ${selected ? "has-panel" : ""} ${intro ? "has-intro" : ""}`}>
    {mode === "checking" && <CityLoading />}
    {mode === "3d" && <div className="city-canvas-wrap"><CityErrorBoundary onFailure={() => { changeMode("2d"); setSearchMessage("El 3D no está disponible en este equipo; abrimos la vista ligera."); }}>
      <CityScene key={level} screens={screens} quality={level} adaptive={quality === "auto"} autoTour={autoTour} focusScreenId={focusId} selectedScreenId={selectedId} view={view} hour={hour} pins={pins} drive={drive} onPosition={onPosition} onSelect={focus} onFocus={focus} onLookAt={setLookedAt} onInteract={() => { setArrival(false); setShowSettings(false); }} onStreet={() => setView("calle")} onTourEnd={() => setAutoTour(false)} onProgress={setProgress} onLowFps={() => { changeMode("2d"); setSearchMessage("Cambiamos a la vista ligera para cuidar el rendimiento. Puedes volver al 3D en Ajustes."); }} onReady={() => { setProgress(1); setReady(true); }} onFailure={() => { changeMode("2d"); setSearchMessage("El 3D no está disponible en este equipo; abrimos la vista ligera."); }} />
    </CityErrorBoundary></div>}
    {fallback && <CityFallback screens={screens} onSelect={select} />}
    <div className="city-night-vignette" aria-hidden="true" />
    {mode === "3d" && covered && <CityLoading progress={progress} leaving={ready} onGone={() => setCovered(false)} />}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <header className="city-hud-top"><Link href="/" className="city-brand" aria-label="URVIA · Volver al inicio"><img src={assetPath("/brand/urvia-horizontal-dark.svg")} alt="URVIA" width={115} height={38} /><em>CITY</em></Link><form className="city-search" onSubmit={searchCity}><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Encuentra algo en la ciudad…" aria-label="Buscar en City" /><button type="submit" aria-label="Buscar"><ArrowRight size={17} /></button></form><div className="city-hud-top-actions">{fallback ? <span className="city-live"><i /> LIMA · {hourLabel[hour]}</span> : <CityHourSwitch hour={hour} onChange={changeHour} />}<Link href="/explore" className="city-exit"><X size={17} /> Salir de City</Link></div></header>
    {searchMessage && <div className="city-search-feedback" role="status">{searchMessage}<button onClick={() => setSearchMessage("")} aria-label="Cerrar mensaje"><X size={13} /></button></div>}
    {!fallback && ready && <div className={`city-view-caption ${walked ? "away" : ""}`}><span className="city-overline"><Radio size={13} /> CENTRAL AVENUE · LIMA</span><h1>El mercado <em>cobra vida.</em></h1><p>Recorre la avenida hasta el mar y toca una pantalla para descubrir qué hay detrás.</p></div>}
    {aerial && <div className="city-filters" role="group" aria-label="Filtrar la vista aérea">{filters.filter(f => counts[f.id] > 0).map(f => <button key={f.id} aria-pressed={filter === f.id} className={filter === f.id ? "active" : ""} onClick={() => setFilter(f.id)}>{f.id === "anuncios" && <Megaphone size={14} />}{f.label} <small>{counts[f.id]}</small></button>)}</div>}
    {!fallback && showMap && <CityMiniMap position={position} screens={screens} selectedId={selectedId} onFocus={focus} />}
    {!fallback && !aerial && ready && looked && !selected && !intro && !arrival && <button className="city-look" onClick={() => focus(looked.placement.screenId)}><small>{looked.story.classification === "sponsored" ? "PATROCINADO" : looked.story.kicker}</small><strong>{looked.story.title}</strong>{looked.story.price && <b>{looked.story.price}</b>}<span>Ver <ArrowRight size={15} /></span></button>}
    {!fallback && !aerial && arrival && !selected && <div className="city-arrival" role="status"><button className="city-arrival-close" onClick={() => setArrival(false)} aria-label="Cerrar"><X size={15} /></button><strong>Llegaste al malecón</strong><p>Recorriste las 21 pantallas. Mira la ciudad completa desde el aire o lleva tu inmueble a una de ellas.</p><div><button className="primary" onClick={() => changeView("aerea")}><Plane size={16} /> Ver desde el aire</button><Link href="/dashboard/promote/create"><Megaphone size={16} /> Anunciar en City</Link></div></div>}
    {selected && <CityPropertyPreview key={selected.placement.screenId} screen={selected} all={all} place={{ index: route.indexOf(selected) + 1, total: route.length }} onStep={fallback ? undefined : step} forSale={sponsoredScreenIds.includes(selected.placement.screenId) ? promoted.has(selected.placement.screenId) ? "taken" : "free" : null} isSaved={!!selected.story.propertyId && saved.includes(selected.story.propertyId)} isFollowed={!!selected.story.agentId && follows.includes(selected.story.agentId)} preferences={preferences} soundOn={soundOn} onAmbient={() => setAmbient(!soundOn)} onClose={closePanel} onSave={() => { if (selected.story.propertyId) { const adding = !saved.includes(selected.story.propertyId); toggleSave(selected.story.propertyId); if (adding) recordCityEvent({ name: "save", screenId: selected.placement.screenId, promotionId: selected.story.promotionId }); } }} onFollow={() => { if (selected.story.agentId) toggleFollow(selected.story.agentId); }} onOpen={() => { if (selected.story.propertyId) recordCityEvent({ name: "propertyOpen", screenId: selected.placement.screenId, promotionId: selected.story.promotionId }); }} />}
    <div className="city-hud-bottom"><div className="city-bottom-actions"><button onClick={goHome} title="Volver al inicio"><RotateCcw size={17} /><span>Inicio</span></button>{!fallback && <><button className={autoTour ? "active" : ""} aria-pressed={autoTour} onClick={() => startTour(!autoTour)} title="Recorrido automático">{autoTour ? <Pause size={18} /> : <Play size={18} />}<span>{autoTour ? "Pausar" : "Recorrido"}</span></button><button className={aerial ? "active" : ""} aria-pressed={aerial} onClick={() => changeView(aerial ? "calle" : "aerea")} title={aerial ? "Bajar a la avenida" : "Ver la ciudad desde el aire"}>{aerial ? <Footprints size={17} /> : <Plane size={17} />}<span>{aerial ? "Caminar" : "Vista aérea"}</span></button><button className={showMap ? "active" : ""} aria-pressed={showMap} onClick={() => setShowMap(v => !v)} title="Mostrar u ocultar plano"><Map size={17} /><span>Mapa</span></button></>}<Link href="/collections" title="Guardados"><Bookmark size={17} /><span>Guardados</span></Link><button className={showSettings ? "active" : ""} aria-expanded={showSettings} onClick={() => setShowSettings(v => !v)} title="Ajustes"><Settings2 size={17} /><span>Ajustes</span></button></div>
      <div className="city-control-hint">{fallback ? <><MousePointerClick size={16} /> Selecciona una pantalla</> : aerial ? <><MousePointerClick size={16} /> Arrastra para girar · toca una etiqueta o la avenida para bajar</> : walked ? <span className="city-progress"><span><i style={{ transform: `scaleX(${percent / 100})` }} /></span>{percent}% del recorrido</span> : <><MousePointerClick size={16} /> Arrastra para mirar · toca el suelo para caminar · WASD</>}</div></div>
    {!fallback && !aerial && !selected && !arrival && <div className="city-touch-controls"><button {...hold("forward", -1)} aria-label="Retroceder"><ArrowDown size={19} /></button><button {...hold("side", -1)} aria-label="Mover izquierda"><ArrowLeft size={19} /></button><button className="primary" {...hold("forward", 1)} aria-label="Avanzar"><ArrowUp size={22} /></button><button {...hold("side", 1)} aria-label="Mover derecha"><ArrowRight size={19} /></button></div>}
    {showSettings && <div className="city-settings"><div><strong><Settings2 size={16} /> Ajustes de City</strong><button onClick={() => setShowSettings(false)} aria-label="Cerrar ajustes"><X size={16} /></button></div>{!fallback && <><label>Calidad gráfica</label><div className="city-quality-options">{(["auto", "low", "medium", "high"] as CityQuality[]).map(value => <button key={value} className={quality === value ? "active" : ""} onClick={() => changeQuality(value)}>{({ auto: "Auto", low: "Baja", medium: "Media", high: "Alta" })[value]}</button>)}</div></>}<button className="city-settings-line" onClick={() => setAmbient(!soundOn)}>{soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />} Ambiente {soundOn ? "activado" : "silenciado"}</button><button className="city-settings-line" onClick={() => changeMode(fallback ? "3d" : "2d")}>{fallback ? <Maximize2 size={17} /> : <Minimize2 size={17} />} {fallback ? "Entrar a la avenida 3D" : "Vista ligera 2D"}</button><Link href="/dashboard/promote/create" className="city-settings-line"><Building2 size={17} /> Promocionar en una pantalla</Link></div>}
    {intro && mode !== "checking" && (fallback || ready) && <div className="city-intro-backdrop"><div className="city-intro"><span className="city-overline"><Sparkles size={15} /> BIENVENIDO A URVIA CITY</span><h2>La ciudad inmobiliaria<br /><em>se recorre.</em></h2><p>Una avenida de Lima que termina frente al mar. Cada pantalla es una publicación de URVIA: una propiedad, un agente o un distrito. Camina, toca y descubre.</p><div className="city-intro-actions"><button className="city-intro-primary" onClick={() => { setAmbient(true); enter(false); }}><Volume2 size={16} /> Entrar con sonido</button><button className="city-intro-secondary" onClick={() => enter(false)}>Entrar en silencio</button>{!fallback && <button className="city-intro-secondary" onClick={() => enter(true)}><Play size={16} /> Recorrido automático</button>}</div><small>La vista 2D está siempre disponible en Ajustes.</small></div></div>}
  </div>;
}
