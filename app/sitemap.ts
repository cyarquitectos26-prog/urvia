import type { MetadataRoute } from "next";
import { districts, properties } from "@/lib/data/mock";
export const dynamic = "force-static";
const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000/").replace(/\/?$/, "/");
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "explore/", "map/", "videos/", "equipo/", "agents/", "city/", "nosotros/"];
  return [...pages, ...districts.map(d => `district/${d.slug}/`), ...properties.map(p => `property/${p.slug}/`)].map(path => ({ url: `${base}${path}`, changeFrequency: "weekly" as const, priority: path === "" ? 1 : path.includes("/") && path.split("/").length > 2 ? 0.5 : 0.8 }));
}
