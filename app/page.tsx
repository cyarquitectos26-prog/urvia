"use client";
import Link from "next/link";
import { ArrowRight, Heart, MessageCircle, Play } from "lucide-react";
import { UrviaGateway } from "@/components/urvia-gateway";
import { TeamStrip } from "@/components/equipo";
import { SerieStrip } from "@/components/serie";
import { HomeWidgets } from "@/components/home-widgets";
import { PropertyCard } from "@/components/property";
import { DigitalBillboard } from "@/components/billboard";
import { SmartSearchBar } from "@/components/shell";
import { useApp } from "@/components/app-state";
import { billboards, posts, properties } from "@/lib/data/mock";
import { propertyMatch } from "@/lib/domain";
import { assetPath } from "@/lib/paths";
import type { Property, SearchIntent } from "@/types";

const topics = [["Todo", "/"], ["Casas", "/explore?type=Casa"], ["Departamentos", "/explore?type=Departamento"], ["Proyectos", "/explore?type=Proyecto"], ["Alquilar", "/explore?operation=rent"], ["Videos", "/videos"], ["Agentes", "/agents"]];
/** Orden editorial cuando la afinidad es parecida: primero, variedad de distritos y de fotos. */
const editorial = [2, 3, 23, 8, 15, 6, 12, 25, 28, 4, 10, 27, 18, 21, 5, 17].map(n => `prop-${String(n).padStart(2, "0")}`);
const place = (property: Property) => { const index = editorial.indexOf(property.id); return index < 0 ? editorial.length : index; };
const cover = (property: Property) => property.media[0].url;
const affinity = (property: Property, preferences: SearchIntent) => Math.round(propertyMatch(property, preferences) / 10);
const stories = [...posts.map(post => post.image), billboards[4].image, billboards[5].image];
/** Conserva el orden por afinidad y aleja las publicaciones que comparten foto entre sí o con las historias. */
function arrange(items: Property[], used: (string | undefined)[]) {
  const pending = [...items], photos = [...used], order: Property[] = [];
  while (pending.length) {
    const recent = photos.slice(-13);
    const [next] = pending.splice(Math.max(0, pending.findIndex(property => !recent.includes(cover(property)))), 1);
    order.push(next);
    photos.push(cover(next));
  }
  return order;
}

export default function HomePage() {
  const { published, preferences } = useApp();
  const lead = published[0] || properties[0];
  const ranked = properties.filter(p => p.id !== lead.id).toSorted((a, b) => affinity(b, preferences) - affinity(a, preferences) || place(a) - place(b));
  const feed = arrange(ranked, [...stories, cover(lead)]);
  return <><UrviaGateway /><div className="feed-layout">
    <HomeWidgets />
    <div className="feed-center">
      <div className="feed-intro"><div><h2>Tu universo inmobiliario.</h2><p>Casas, departamentos y lugares recomendados para tu forma de vivir.</p></div><Link href="/explore" className="button outline">Explorar propiedades <ArrowRight size={16} /></Link></div>
      <div className="mobile-search"><SmartSearchBar /></div>
      <nav className="filter-pills" aria-label="Temas">{topics.map(([label, href], i) => <Link className={i === 0 ? "active" : ""} key={label} href={href}>{label}</Link>)}</nav>
      <div className="post-grid"><PropertyCard property={lead} variant="feature" />{feed.slice(0, 6).map(property => <PropertyCard property={property} variant="post" key={property.id} />)}</div>
      <div className="post-grid story-grid">{posts.map((post, i) => <Link href={i === 0 ? "/agent/marianainmuebles" : "/agent/diegovive"} className="story-card" key={post.id}><div className="story-photo"><img src={assetPath(post.image)} alt="" loading="lazy" />{i === 1 && <span className="play-circle"><Play size={22} fill="currentColor" /></span>}</div><div className="story-copy"><small>{i === 0 ? "Ideas URVIA" : "En la ciudad"}</small><h3>{post.body}</h3><span><Heart size={15} /> {post.likes} <MessageCircle size={15} /> {post.comments}</span></div></Link>)}<DigitalBillboard billboard={billboards[4]} /><DigitalBillboard billboard={billboards[5]} /></div>
      <SerieStrip />
      <div className="section-heading"><h2>Más para ti</h2><Link href="/explore">Ver todo <ArrowRight size={16} /></Link></div>
      <div className="post-grid">{feed.slice(6, 14).map(property => <PropertyCard property={property} variant="post" key={property.id} />)}</div>
      <div className="feed-wide-billboard"><DigitalBillboard billboard={billboards[0]} /></div>
    </div>
  </div><TeamStrip /></>;
}
