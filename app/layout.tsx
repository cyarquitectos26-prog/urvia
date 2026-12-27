import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./urvia.css";
import "./urvia-ui.css";
import { assetPath } from "@/lib/paths";
import { AppStateProvider } from "@/components/app-state";
import { AppShell } from "@/components/shell";

/* Fuentes alojadas en el propio sitio (licencia SIL OFL). */
const manrope = localFont({ src: "./fonts/manrope-latin-wght-normal.woff2", weight: "200 800", display: "swap", variable: "--font-ui" });
const sora = localFont({ src: "./fonts/sora-latin-wght-normal.woff2", weight: "100 800", display: "swap", variable: "--font-display" });

const brand = process.env.NEXT_PUBLIC_APP_NAME || "URVIA";
const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin;
const description = "La red social inmobiliaria del Perú: recorre propiedades en video y en mapa, conoce a los agentes y usa el equipo digital de URVIA para comparar precios, calcular tu cuota y revisar papeles.";
const cover = { url: assetPath("/brand/urvia-og.jpg"), width: 1200, height: 630, alt: "URVIA, la red social inmobiliaria del Perú" };

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: brand,
  title: { default: `${brand}: tu próxima propiedad se descubre`, template: `%s | ${brand}` },
  description,
  icons: { icon: assetPath("/brand/urvia-icon-light.svg"), apple: assetPath("/brand/urvia-apple-touch-icon.png") },
  openGraph: { type: "website", locale: "es_PE", siteName: brand, title: `${brand}: tu próxima propiedad se descubre`, description, images: [cover] },
  twitter: { card: "summary_large_image", title: `${brand}: tu próxima propiedad se descubre`, description, images: [cover.url] }
};
export const viewport: Viewport = { themeColor: "#1E3A52", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-PE" className={`${manrope.variable} ${sora.variable} ${manrope.className}`} data-scroll-behavior="smooth"><body><AppStateProvider><AppShell>{children}</AppShell></AppStateProvider></body></html>;
}
