/**
 * Datos públicos de contacto. Complétalos cuando existan: el sitio muestra
 * cada enlace solo si tiene valor.
 */
export const contact = {
  email: "",
  instagram: "",
  tiktok: "",
  whatsapp: ""
};
export const contactLinks = [
  contact.email && { label: "Correo", href: `mailto:${contact.email}` },
  contact.whatsapp && { label: "WhatsApp", href: `https://wa.me/${contact.whatsapp.replace(/\D/g, "")}` },
  contact.instagram && { label: "Instagram", href: `https://www.instagram.com/${contact.instagram}` },
  contact.tiktok && { label: "TikTok", href: `https://www.tiktok.com/@${contact.tiktok}` }
].filter(Boolean) as { label: string; href: string }[];
