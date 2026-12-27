"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowUpRight, Bot, CalendarDays, Calculator, Camera, Check, Compass, FileText, LineChart, MessageCircle, Scale, Search, ShieldAlert } from "lucide-react";
import { alcabala, averageRate, documents, monthlyPayment, orientations, priceGap, pricePerSqm, priceSource, redFlags, team, type TeamAgent } from "@/lib/equipo";
import { filterProperties, money, parseSearch } from "@/lib/domain";

const icons: Record<string, typeof Search> = { vera: Search, tasa: Scale, cuota: Calculator, lex: FileText, plano: Compass, escudo: ShieldAlert, luz: Camera, ruta: CalendarDays, nexo: MessageCircle, pulso: LineChart };
export function AgentIcon({ id, size = 22 }: { id: string; size?: number }) { const Icon = icons[id] || Bot; return <Icon size={size} strokeWidth={1.7} aria-hidden="true" />; }
const soles = (value: number) => `S/ ${new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 }).format(Math.round(value))}`;
const dollars = (value: number) => `US$ ${new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 }).format(Math.round(value))}`;

/**
 * El equipo como horizonte de Lima: cada torre es un agente. Las encendidas
 * ya se pueden probar; las apagadas llegan pronto.
 */
export function Skyline({ base = "" }: { base?: string }) {
  return <ul className="skyline">{team.map(agent => <li key={agent.id} className={agent.status === "probar" ? "lit" : "unlit"} style={{ "--floors": agent.floors } as React.CSSProperties}>
    <Link href={`${base}#${agent.id}`}>
      <span className="skyline-dot"><AgentIcon id={agent.id} size={20}/></span>
      <span className="skyline-tower"><span className="skyline-windows" aria-hidden="true"/><strong>{agent.name}</strong><small>{agent.role}</small></span>
      {agent.status === "pronto" && <em className="skyline-soon">Pronto</em>}
    </Link>
  </li>)}</ul>;
}

/** Bloque de la portada. */
export function TeamStrip() {
  return <section className="team-strip" aria-labelledby="team-title">
    <div className="team-strip-copy"><h2 id="team-title">Un agente digital para cada paso</h2><p>Buscar, comparar el precio, calcular la cuota, revisar papeles, detectar una estafa. Las torres encendidas ya se pueden probar; las apagadas llegan pronto.</p><Link href="/equipo" className="button primary">Conocer al equipo</Link></div>
    <Skyline base="/equipo"/>
  </section>;
}

function Field({ label, value, onChange, min = 0, max, step = 1, prefix, suffix }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; prefix?: string; suffix?: string }) {
  return <label className="tool-field"><span>{label}</span><span className="tool-input">{prefix && <i>{prefix}</i>}<input type="number" inputMode="decimal" value={Number.isFinite(value) ? value : ""} min={min} max={max} step={step} onChange={e => onChange(e.target.value === "" ? NaN : Number(e.target.value))}/>{suffix && <i>{suffix}</i>}</span></label>;
}
function Vera() {
  const router = useRouter(); const [text, setText] = useState("Departamento en Miraflores con 2 dormitorios hasta US$ 330,000");
  const intent = useMemo(() => parseSearch(text), [text]); const count = useMemo(() => filterProperties(intent).length, [intent]);
  const chips = [intent.operation === "rent" ? "Alquiler" : intent.operation === "buy" ? "Compra" : null, intent.type, intent.district, intent.bedrooms ? `${intent.bedrooms} dormitorios o más` : null, intent.maxPrice ? `Hasta ${money(intent.maxPrice, intent.currency || "USD")}` : null, ...intent.amenities].filter(Boolean) as string[];
  return <form className="tool" onSubmit={e => { e.preventDefault(); router.push(`/explore?q=${encodeURIComponent(text)}`); }}><label className="tool-field"><span>Cuéntale qué buscas</span><textarea rows={3} value={text} onChange={e => setText(e.target.value)}/></label><div className="tool-chips" aria-live="polite">{chips.length ? chips.map(chip => <span key={chip}><Check size={14}/>{chip}</span>) : <em>Escribe un distrito, un tipo de propiedad o tu presupuesto.</em>}</div><button className="button primary" disabled={!count}>{count === 0 ? "Sin resultados con esos datos" : count === 1 ? "Ver 1 propiedad" : `Ver ${count} propiedades`}</button></form>;
}
function Tasa() {
  const [district, setDistrict] = useState("Miraflores"), [price, setPrice] = useState(320000), [area, setArea] = useState(118); const result = priceGap(district, price, area);
  const tone = !result ? "" : result.gap > 8 ? "alto" : result.gap < -8 ? "bajo" : "justo";
  return <div className="tool"><div className="tool-row"><label className="tool-field"><span>Distrito</span><span className="tool-input"><select value={district} onChange={e => setDistrict(e.target.value)}>{Object.keys(pricePerSqm).map(name => <option key={name}>{name}</option>)}</select></span></label><Field label="Precio" value={price} onChange={setPrice} step={5000} prefix="US$"/><Field label="Área" value={area} onChange={setArea} step={1} suffix="m²"/></div>{result ? <div className={`tool-result ${tone}`} aria-live="polite"><strong>{result.gap >= 0 ? "+" : "−"}{Math.abs(result.gap).toFixed(0)} %</strong><p>{tone === "alto" ? "Está por encima del distrito. Pide que te sustenten el precio." : tone === "bajo" ? "Está por debajo del distrito. Puede ser una oportunidad o una señal de alerta: revisa los papeles." : "Está dentro de lo esperado para el distrito."}</p><dl><div><dt>Este aviso</dt><dd>{dollars(result.sqm)} por m²</dd></div><div><dt>{district}</dt><dd>{dollars(result.average)} por m²</dd></div></dl></div> : <p className="tool-empty">Completa el precio y el área.</p>}<small className="tool-source">{priceSource}. Es una referencia, no una tasación.</small></div>;
}
function Cuota() {
  const [price, setPrice] = useState(400000), [down, setDown] = useState(10), [years, setYears] = useState(20), [rate, setRate] = useState(averageRate);
  const ok = [price, down, years, rate].every(Number.isFinite) && price > 0 && years > 0; const payment = ok ? monthlyPayment(price * (1 - down / 100), rate, years) : 0;
  return <div className="tool"><div className="tool-row two"><Field label="Precio" value={price} onChange={setPrice} step={10000} prefix="S/"/><Field label="Inicial" value={down} onChange={setDown} min={0} max={90} suffix="%"/><Field label="Plazo" value={years} onChange={setYears} min={5} max={30} suffix="años"/><Field label="Tasa anual" value={rate} onChange={setRate} step={0.1} suffix="%"/></div><div className="tool-result" aria-live="polite"><strong>{ok ? soles(payment) : "—"}</strong><p>de cuota mensual, sin contar seguros</p><dl><div><dt>Sueldo recomendado</dt><dd>{ok ? soles(payment / 0.3) : "—"}</dd></div><div><dt>Cuota inicial</dt><dd>{ok ? soles(price * down / 100) : "—"}</dd></div><div><dt>Alcabala</dt><dd>{ok ? soles(alcabala(price)) : "—"}</dd></div></dl></div><small className="tool-source">Tasa promedio de la SBS al 24 de diciembre de 2026. Alcabala con la UIT de 2026; en la primera venta de una constructora se paga solo por el terreno.</small></div>;
}
function Lex() {
  const [done, setDone] = useState<number[]>([]); const all = done.length === documents.length;
  return <div className="tool"><ul className="tool-list">{documents.map(([title, detail], i) => <li key={title}><label className={done.includes(i) ? "done" : ""}><input type="checkbox" checked={done.includes(i)} onChange={() => setDone(list => list.includes(i) ? list.filter(x => x !== i) : [...list, i])}/><span><b>{title}</b><small>{detail}</small></span></label></li>)}</ul><div className="tool-progress" aria-live="polite"><span className="tool-track"><i style={{ width: `${done.length / documents.length * 100}%` }}/></span><span>{all ? "Listo para revisar con un abogado y firmar." : `${done.length} de ${documents.length} revisados`}</span></div><a className="button outline" href="https://conoce-aqui.sunarp.gob.pe" target="_blank" rel="noreferrer">Abrir Conoce Aquí de Sunarp <ArrowUpRight size={16}/></a></div>;
}
function Plano() {
  const [side, setSide] = useState("Este"); const item = orientations[side];
  return <div className="tool plano"><fieldset className="compass"><legend>¿Hacia dónde mira la ventana principal?</legend>{Object.keys(orientations).map(name => <label key={name} className={`c-${name.toLowerCase()} ${side === name ? "on" : ""}`}><input type="radio" name="orientacion" value={name} checked={side === name} onChange={() => setSide(name)}/>{name}</label>)}<span className={`needle n-${side.toLowerCase()}`} aria-hidden="true"/></fieldset><div className="tool-result" aria-live="polite"><h3>{item.title}</h3><p>{item.sun}</p><div className="meters"><span>Calor en verano<i><b className="hot" style={{ width: `${item.heat}%` }}/></i></span><span>Luz natural<i><b style={{ width: `${item.light}%` }}/></i></span></div><p className="advice">{item.advice}</p></div></div>;
}
function Escudo() {
  const [flags, setFlags] = useState<number[]>([]); const n = flags.length; const level = n === 0 ? ["Sin alertas por ahora", "Igual visita el lugar y verifica al dueño antes de pagar.", "bajo"] : n < 3 ? ["Ten cuidado", "No transfieras nada hasta visitar el lugar y ver la partida.", "medio"] : ["Mejor aléjate", "Tiene el patrón típico de una estafa. No pagues y reporta el aviso.", "alto"];
  return <div className="tool"><ul className="tool-list">{redFlags.map((flag, i) => <li key={flag}><label className={flags.includes(i) ? "flag" : ""}><input type="checkbox" checked={flags.includes(i)} onChange={() => setFlags(list => list.includes(i) ? list.filter(x => x !== i) : [...list, i])}/><span><b>{flag}</b></span></label></li>)}</ul><div className={`tool-result ${level[2]}`} aria-live="polite"><strong>{level[0]}</strong><p>{level[1]}</p></div></div>;
}
const tools: Record<string, () => React.ReactNode> = { vera: Vera, tasa: Tasa, cuota: Cuota, lex: Lex, plano: Plano, escudo: Escudo };
function AgentCard({ agent }: { agent: TeamAgent }) {
  const Tool = tools[agent.id];
  return <article className="team-card" id={agent.id}><header><span className="agent-dot"><AgentIcon id={agent.id} size={24}/></span><div><h2>{agent.name}</h2><p>{agent.role}</p></div></header><p className="team-description">{agent.description}</p>{Tool && <Tool/>}</article>;
}
export function TeamPage() {
  const ready = team.filter(a => a.status === "probar"), soon = team.filter(a => a.status === "pronto");
  return <div className="page-shell team-page"><section className="team-hero"><div className="team-strip-copy"><h1>El equipo digital de URVIA</h1><p>Cada agente hace una sola cosa. Los seis encendidos ya funcionan en tu navegador; los demás llegan pronto.</p></div><Skyline/></section><div className="team-grid">{ready.map(a => <AgentCard agent={a} key={a.id}/>)}</div><section className="team-soon"><h2>Los que llegan pronto</h2><ul>{soon.map(a => <li key={a.id} id={a.id}><span className="agent-dot"><AgentIcon id={a.id} size={20}/></span><span><b>{a.name}</b><small>{a.description}</small></span></li>)}</ul></section><p className="team-note">Primera versión: los resultados salen de reglas y datos públicos. No reemplazan a un tasador, a un abogado ni a tu banco.</p></div>;
}
