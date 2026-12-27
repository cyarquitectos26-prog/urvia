import type { Metadata } from "next";
import { TeamPage } from "@/components/equipo";
export const metadata: Metadata = { title: "Equipo URVIA", description: "Agentes digitales para buscar, comparar precios, calcular tu crédito, revisar papeles y detectar estafas inmobiliarias en Lima." };
export default function Page() { return <TeamPage/>; }
