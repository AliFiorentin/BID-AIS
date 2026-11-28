import type { Metadata } from "next"
import { VisaoGeralDanos } from "../danos/VisaoGeralDanos"

export const metadata: Metadata = {
  title:
    "Visão Geral de Perdas Operacionais — Avaliação de Impactos Socioeconômicos RS",
  description:
    "Resumo das perdas operacionais por município e cenário de inundação.",
}

export default function PerdasPage() {
  return <VisaoGeralDanos tipo="perdas" />
}
