/** Equipo URVIA: agentes de producto y cálculos que hoy corren en el navegador. */
export type AgentStatus = "probar" | "pronto";
export interface TeamAgent { id: string; name: string; role: string; description: string; audience: string; status: AgentStatus; floors: number }

export const team: TeamAgent[] = [
  { id: "vera", name: "Vera", role: "Busca por ti", description: "Le escribes como le hablarías a una amiga y entiende distrito, presupuesto y lo que no negocias.", audience: "Compra y alquiler", status: "probar", floors: 9 },
  { id: "tasa", name: "Tasa", role: "Revisa el precio", description: "Compara el precio por m² de un aviso con el precio mediano de su distrito.", audience: "Compra y venta", status: "probar", floors: 6 },
  { id: "cuota", name: "Cuota", role: "Calcula tu crédito", description: "Cuota mensual, sueldo recomendado y alcabala, antes de ir al banco.", audience: "Compra", status: "probar", floors: 8 },
  { id: "lex", name: "Lex", role: "Ordena los papeles", description: "Te guía por lo que debes revisar antes de dar un sol.", audience: "Compra y alquiler", status: "probar", floors: 5 },
  { id: "plano", name: "Plano", role: "Mira como arquitecto", description: "Orientación, sol y metros que de verdad vas a usar.", audience: "Compra y alquiler", status: "probar", floors: 9 },
  { id: "escudo", name: "Escudo", role: "Detecta estafas", description: "Cinco preguntas para saber si un aviso huele mal.", audience: "Alquiler", status: "probar", floors: 7 },
  { id: "luz", name: "Luz", role: "Mejora tus fotos", description: "Convierte fotos de celular en un recorrido que sí se ve.", audience: "Agentes y dueños", status: "pronto", floors: 5 },
  { id: "ruta", name: "Ruta", role: "Coordina visitas", description: "Junta horarios, confirma por mensaje y arma el recorrido del día.", audience: "Todos", status: "pronto", floors: 8 },
  { id: "nexo", name: "Nexo", role: "Responde por ti", description: "Contesta consultas a toda hora y te pasa solo a quien está listo.", audience: "Agentes", status: "pronto", floors: 6 },
  { id: "pulso", name: "Pulso", role: "Lee el mercado", description: "Qué se busca, dónde y a qué precio, para decidir qué construir o captar.", audience: "Inmobiliarias", status: "pronto", floors: 7 }
];

/** Precio mediano de venta de departamentos, US$ por m². BCRP, primer trimestre de 2026. */
export const pricePerSqm: Record<string, number> = { "San Isidro": 2605, Barranco: 2556, Miraflores: 2464, "Jesús María": 2103, Lince: 1894, "Pueblo Libre": 1875, Surquillo: 1856, Surco: 1818, "San Miguel": 1637, "La Molina": 1510 };
export const priceSource = "Precio mediano de avisos de venta de departamentos, BCRP, primer trimestre de 2026";

/** Tasa promedio del sistema para hipotecarios en soles, SBS, 24 de diciembre de 2026. */
export const averageRate = 7.86;
/** UIT vigente en 2026. Actualizar cuando el MEF publique la de 2027. */
export const uit = 5500;

export function monthlyPayment(loan: number, yearlyRate: number, years: number) {
  const months = years * 12; const rate = Math.pow(1 + yearlyRate / 100, 1 / 12) - 1;
  if (loan <= 0 || months <= 0) return 0;
  return rate === 0 ? loan / months : loan * rate / (1 - Math.pow(1 + rate, -months));
}
export function alcabala(price: number) { return Math.max(0, price - 10 * uit) * 0.03; }
export function priceGap(district: string, price: number, area: number) {
  const average = pricePerSqm[district]; if (!average || area <= 0 || price <= 0) return null;
  const sqm = price / area; return { sqm, average, gap: (sqm / average - 1) * 100, fair: average * area };
}
export const orientations: Record<string, { title: string; sun: string; advice: string; heat: number; light: number }> = {
  Norte: { title: "Mira al norte", sun: "Sol buena parte del año, más parejo en otoño e invierno.", advice: "Suele ser la opción más equilibrada en Lima. Revisa que no haya un edificio alto al frente.", heat: 45, light: 85 },
  Este: { title: "Mira al este", sun: "Sol suave en la mañana y sombra en la tarde.", advice: "La más fresca para dormitorios en verano. Ideal si madrugas.", heat: 30, light: 70 },
  Sur: { title: "Mira al sur", sun: "Poco sol directo, salvo en pleno verano.", advice: "Luz pareja para trabajar, pero revisa humedad en muros y clósets.", heat: 15, light: 45 },
  Oeste: { title: "Mira al oeste", sun: "Sol fuerte toda la tarde.", advice: "Visítalo a las 4 p. m. en verano. Vas a necesitar cortinas o ventilación cruzada.", heat: 90, light: 80 }
};
export const documents = [
  ["Partida registral", "Búscala gratis en Conoce Aquí, de Sunarp."],
  ["El titular es quien te atiende", "El nombre de la partida debe coincidir con el DNI de quien vende o alquila."],
  ["Sin hipoteca ni embargo", "Si hay una carga inscrita, pide que se levante antes de pagar."],
  ["Predial y arbitrios al día", "Pide la constancia de no adeudo de la municipalidad."],
  ["Mantenimiento al día", "Solicita la constancia de la junta de propietarios."],
  ["Todo por escrito", "Monto, fecha límite y qué pasa si alguien se arrepiente."]
] as const;
export const redFlags = [
  "El precio está muy por debajo de otros avisos de la zona",
  "No puede mostrarte el lugar porque «está de viaje»",
  "Te pide un adelanto para separarlo antes de visitarlo",
  "Las fotos no muestran la fachada ni la calle",
  "Se incomoda si pides ver el DNI o la partida"
];
