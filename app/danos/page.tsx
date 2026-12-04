import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { VisaoGeralDanos } from "./VisaoGeralDanos"

export const metadata: Metadata = {
  title:
    "Visão Geral de Danos Físicos — Avaliação de Impactos Socioeconômicos RS",
  description:
    "Resumo da exposição física e do dano residencial por município e cenário de inundação.",
}

export default async function DanosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  // links antigos (/climada e /danos?aba=climada) abrem direto no CLIMADA (RP)
  if (params.aba === "climada") {
    redirect("/danos-fisicos?mun=Porto+Alegre&visao=rp")
  }
  return <VisaoGeralDanos tipo="fisicos" />
}
