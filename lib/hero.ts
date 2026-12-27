import { assetPath } from "@/lib/paths";
/**
 * Escena de la portada.
 * "ciudad": ciudad 3D propia, con la luna del logotipo sobre el agua.
 * "lima": montaje de Lima a partir del video de YouTube suministrado. Úsalo
 * solo con permiso de su autor.
 */
const scene: "ciudad" | "lima" = "ciudad";
const scenes = {
  ciudad: { wide: assetPath("/images/urvia-ciudad-noche.webp"), tall: assetPath("/images/urvia-ciudad-noche-vertical.webp"), video: assetPath("/videos/urvia-ciudad.mp4"), videoTall: assetPath("/videos/urvia-ciudad-vertical.mp4") },
  lima: { wide: assetPath("/images/urvia-lima-poster.webp"), tall: assetPath("/images/urvia-lima-poster.webp"), video: assetPath("/videos/urvia-lima-background.mp4?v=5-clips"), videoTall: assetPath("/videos/urvia-lima-background.mp4?v=5-clips") }
};
export const hero = scenes[scene];
