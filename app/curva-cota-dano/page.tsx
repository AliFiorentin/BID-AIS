import type { Metadata } from "next"
import SimuladorTemporalClient from "./SimuladorTemporalClient"

export const metadata: Metadata = {
  title: "Curva Cota × Dano · BID/RS",
  description:
    "Simulação de cenários de intervenção (Relatório P5) sobre séries históricas de cotas da ANA e curvas Cota × Dano dos 4 municípios.",
}

export default function SimuladorTemporalPage() {
  return <SimuladorTemporalClient />
}
