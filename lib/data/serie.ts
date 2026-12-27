import { assetPath } from "@/lib/paths";
export interface SerieVideo { id: string; title: string; serie: string; src: string; poster: string; seconds: number; agent?: string }
const v = (id: string, serie: string, title: string, seconds: number, agent?: string): SerieVideo => ({ id, serie, title, seconds, agent, src: assetPath(`/videos/serie/${id}.mp4`), poster: assetPath(`/videos/serie/${id}.jpg`) });
/** Serie original de URVIA: los mismos videos que se publican en redes, en 720 × 1280. */
export const serie: SerieVideo[] = [
  v("21", "URVIA", "Una ciudad no es un listado", 26),
  v("02", "Lima en números", "Con US$ 150 000 esto te compras en cada distrito de Lima", 22, "tasa"),
  v("05", "Ojo de arquitecto", "60 m² que parecen 90: 4 trucos de arquitecto", 23, "plano"),
  v("01", "Traductor inmobiliario", "Traductor oficial de avisos inmobiliarios", 26),
  v("09", "Ojo de arquitecto", "Estos dos depas cuestan igual. Uno es un horno", 23, "plano"),
  v("06", "Nadie te lo dice", "El impuesto que te cae al comprar un depa: la alcabala", 24, "cuota"),
  v("03", "Antes de firmar", "Este alquiler es una estafa: 3 señales", 25, "escudo"),
  v("19", "Vida de depa", "Mi mamá vio mi primer depa", 24),
  v("07", "Lima en números", "¿Cuánto tienes que ganar para un depa de S/ 400 000?", 26, "cuota"),
  v("04", "Nadie te lo dice", "Nunca publiques tu depa en US$ 201 000", 19, "tasa"),
  v("22", "URVIA", "El arquitecto detrás de URVIA", 26),
  v("17", "Para agentes", "Por esta foto nadie te escribe", 22),
  v("11", "Lima en números", "Cada chapuzón te cuesta S/ 2 700", 23),
  v("08", "Ojo de arquitecto", "5 minutos, 5 revisiones antes de comprar un depa", 26, "plano"),
  v("12", "Antes de firmar", "Averigua gratis quién es el verdadero dueño", 26, "lex"),
  v("10", "Ojo de arquitecto", "El aviso dice 100 m². Vas a vivir en 75", 20, "plano"),
  v("16", "Nadie te lo dice", "La tasa más baja puede ser la más cara", 22, "cuota"),
  v("23", "URVIA", "El equipo de URVIA que nunca duerme", 27, "vera"),
  v("14", "Ojo de arquitecto", "¿Qué piso te conviene comprar?", 24, "plano"),
  v("15", "Lima en números", "¿Comprar o alquilar? Haz esta división", 24, "cuota"),
  v("13", "Antes de firmar", "Separaste un depa y te arrepentiste: qué dice la ley", 21, "lex"),
  v("18", "Antes de firmar", "Comprar en planos: 3 preguntas antes de firmar", 24, "lex"),
  v("20", "URVIA", "Así vas a buscar depa en 2030", 22, "vera")
];
/** Los que aparecen en la portada. */
export const portada = ["02", "05", "09", "03", "19", "01"].map(id => serie.find(item => item.id === id)).filter(Boolean) as SerieVideo[];
