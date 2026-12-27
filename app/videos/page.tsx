"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clapperboard, Heart, Home, Pause, Play, Share2, Volume2, VolumeX } from "lucide-react";
import { assetPath } from "@/lib/paths";
import { propertyHref } from "@/lib/property-link";
import { agents, properties, videos } from "@/lib/data/mock";
import { serie } from "@/lib/data/serie";
import { team } from "@/lib/equipo";
import { money } from "@/lib/domain";
import { SaveButton } from "@/components/property";

const clock = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`;
function Player({ index, onIndex }: { index: number; onIndex: (index: number) => void }) {
  const item = serie[index]; const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false), [muted, setMuted] = useState(false), [progress, setProgress] = useState(0), [liked, setLiked] = useState<string[]>([]), [copied, setCopied] = useState(false), [started, setStarted] = useState(false);
  const guide = team.find(a => a.id === item.agent);
  useEffect(() => { const video = ref.current; if (!video || !started) return; void video.play().catch(() => {}); }, [index, started]);
  function toggle() { const video = ref.current; if (!video) return; setStarted(true); if (video.paused) void video.play().catch(() => {}); else video.pause(); }
  async function share() { const url = `${location.origin}${location.pathname}#${item.id}`; try { if (navigator.share) await navigator.share({ title: item.title, url }); else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } } catch { /* la persona cerró el menú de compartir */ } }
  return <><div className="serie-frame"><video key={item.id} ref={ref} src={item.src} poster={item.poster} width={540} height={960} playsInline preload="metadata" muted={muted} onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={e => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1) * 100)} onEnded={() => { setProgress(0); onIndex((index + 1) % serie.length); }}/>{!playing && <button className="serie-play" onClick={toggle} aria-label={`Reproducir: ${item.title}`}><Play size={38} fill="currentColor"/></button>}<div className="serie-bar"><i style={{ width: `${progress}%` }}/></div></div><div className="serie-side"><span className="eyebrow">{item.serie}</span><h2>{item.title}</h2><div className="serie-actions"><button onClick={toggle} aria-label={playing ? "Pausar" : "Reproducir"}>{playing ? <Pause size={20}/> : <Play size={20}/>}</button><button onClick={() => setMuted(!muted)} aria-label={muted ? "Activar sonido" : "Silenciar"}>{muted ? <VolumeX size={20}/> : <Volume2 size={20}/>}</button><button onClick={() => setLiked(l => l.includes(item.id) ? l.filter(x => x !== item.id) : [...l, item.id])} aria-pressed={liked.includes(item.id)} aria-label="Me gusta"><Heart size={20} fill={liked.includes(item.id) ? "currentColor" : "none"}/></button><button onClick={share} aria-label="Compartir"><Share2 size={20}/></button>{copied && <small role="status">Enlace copiado</small>}</div>{guide && <Link className="serie-agent" href={`/equipo#${guide.id}`}><span><b>Pruébalo con {guide.name}</b><small>{guide.role}</small></span><ArrowRight size={18}/></Link>}</div></>;
}
function Tours() {
  const [active, setActive] = useState(0); const video = videos[active], property = properties.find(p => p.id === video.propertyId) || properties[0], agent = agents.find(a => a.id === video.authorId) || agents[0];
  return <div className="video-layout"><div className="video-switcher">{videos.map((v, i) => <button key={v.id} className={active === i ? "selected" : ""} onClick={() => setActive(i)}><img src={assetPath(v.cover)} alt=""/><span>{v.title}<small>Recorrido en fotos</small></span></button>)}</div><div className="reel-frame"><div className="reel-visual playing" style={{ backgroundImage: `url('${video.cover}')` }}/><div className="reel-info"><Link href={`/agent/${agent.username}`} className="reel-agent"><img src={assetPath(agent.avatar)} alt=""/> @{agent.username}</Link><h2>{video.title}</h2><p>{property.location.district} · {property.area} m² · {property.bedrooms} dorm.</p><strong>{money(property.price, property.currency)}</strong><Link href={propertyHref(property)} className="button primary">Ver propiedad →</Link></div></div><div className="reel-actions"><SaveButton propertyId={property.id}/></div></div>;
}
export default function VideosPage() {
  const [tab, setTab] = useState<"serie" | "recorridos">("serie"), [index, setIndex] = useState(0), [topic, setTopic] = useState<string | null>(null);
  const topics = [...new Set(serie.map(v => v.serie))];
  useEffect(() => { const id = location.hash.slice(1); const found = serie.findIndex(v => v.id === id); if (found > 0) queueMicrotask(() => setIndex(found)); }, []);
  return <div className="videos-page"><div className="video-header"><h1>Para ti</h1><p>Lo que nadie te explica antes de comprar, vender o alquilar en Lima.</p><div className="video-tabs" role="tablist"><button role="tab" aria-selected={tab === "serie"} onClick={() => setTab("serie")}><Clapperboard size={17}/> Serie URVIA</button><button role="tab" aria-selected={tab === "recorridos"} onClick={() => setTab("recorridos")}><Home size={17}/> Recorridos</button></div></div>{tab === "serie" ? <div className="serie-layout"><Player index={index} onIndex={setIndex}/><div className="serie-more"><div className="serie-topics" role="group" aria-label="Filtrar por tema"><button aria-pressed={topic === null} onClick={() => setTopic(null)}>Todo</button>{topics.map(name => <button key={name} aria-pressed={topic === name} onClick={() => setTopic(topic === name ? null : name)}>{name}</button>)}</div><div className="serie-list" aria-label="Más videos">{serie.map((v, i) => topic && v.serie !== topic ? null : <button key={v.id} className={i === index ? "selected" : ""} onClick={() => setIndex(i)}><img src={v.poster} width={90} height={160} loading="lazy" alt=""/><span><small>{v.serie}</small><b>{v.title}</b><i>{clock(v.seconds)}</i></span></button>)}</div></div></div> : <Tours/>}</div>;
}
