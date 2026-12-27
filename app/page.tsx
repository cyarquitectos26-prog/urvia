"use client";
import { assetPath } from "@/lib/paths";
import Link from "next/link";
import { UrviaGateway } from "@/components/urvia-gateway";
import { ArrowRight } from "lucide-react";
import { billboards, posts, properties } from "@/lib/data/mock";
import { propertyMatch } from "@/lib/domain";
import { PropertyCard } from "@/components/property";
import { DigitalBillboard } from "@/components/billboard";
import { HomeGadgets } from "@/components/home-gadgets";
import { SerieStrip } from "@/components/serie";
import { useApp } from "@/components/app-state";
import type { Property } from "@/types";
import { SmartSearchBar } from "@/components/shell";
import { Heart, MessageCircle, Play } from "lucide-react";
import "./inicio.css";

/** Deja una sola publicación por foto: con cuatro columnas, las fotos repetidas de la demo quedarían juntas. */
const distinctPhotos = (list: Property[]) => list.filter((p, i) => list.findIndex(q => q.media[0].url === p.media[0].url) === i);

export default function HomePage() { const { published, preferences } = useApp(); const suggested = distinctPhotos(properties.slice(1).toSorted((a,b) => propertyMatch(b, preferences) - propertyMatch(a, preferences))).slice(0,8); const hero = published[0] || properties[0]; return <><UrviaGateway /><div className="feed-layout feed-four"><HomeGadgets /><div className="feed-center"><div className="feed-intro"><div><h2>Tu universo inmobiliario.</h2><p>Casas, departamentos y lugares recomendados para tu forma de vivir.</p></div><Link href="/explore" className="button outline">Explorar propiedades <ArrowRight size={16} /></Link></div><div className="mobile-search"><SmartSearchBar /></div><div className="filter-pills">{[["Todo", "/"], ["Casas", "/explore?type=Casa"], ["Departamentos", "/explore?type=Departamento"], ["Proyectos", "/explore?type=Proyecto"], ["Alquilar", "/explore?operation=rent"], ["Videos", "/videos"], ["Agentes", "/agents"]].map(([label, href], i) => <Link className={i === 0 ? "active" : ""} key={label} href={href}>{label}</Link>)}</div><PropertyCard property={hero} variant="feed" /><div className="editorial-strip">{posts.map((post, i) => <Link href={i === 0 ? "/agent/marianainmuebles" : "/agent/diegovive"} className="editorial-card" key={post.id}><div className="editorial-image"><img src={assetPath(post.image)} alt="" />{i === 1 && <span className="play-circle"><Play size={22} fill="currentColor" /></span>}</div><div><small>{i === 0 ? "IDEAS URVIA" : "EN LA CIUDAD"}</small><h3>{post.body}</h3><span><Heart size={15} /> {post.likes} <MessageCircle size={15} /> {post.comments}</span></div></Link>)}<DigitalBillboard billboard={billboards[2]} className="editorial-billboard" /><DigitalBillboard billboard={billboards[5]} className="editorial-billboard" /></div><div className="section-heading"><h2>Más para ti</h2><Link href="/explore">Ver todo <ArrowRight size={16} /></Link></div><div className="property-grid four">{suggested.map(p => <PropertyCard property={p} key={p.id} />)}</div><SerieStrip /><div className="feed-wide-billboard"><DigitalBillboard billboard={billboards[4]} /></div></div></div></>; }
