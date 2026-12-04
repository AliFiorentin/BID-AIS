"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { CENARIOS_CONFIG, COTAS_CENARIO } from "@/lib/constants"
import { CLIMADA_RP_OPCAO, linkDetalhe, type TipoDanos } from "@/lib/geo-utils"
import { MUN_COLORS } from "./helpers"

const CENARIO_INICIAL = "Cenário ADA"

export type OpcaoMunicipio = {
  nome: string
  /** Número principal do cartão (Cenário ADA). */
  valor: string
  legenda: string
}

/** O que dá para abrir num município: "por cenário" mostra todos de uma vez. */
function opcoesDe(tipo: TipoDanos, municipio: string) {
  return [
    { valor: CENARIO_INICIAL, rotulo: "Todos os cenários" },
    ...(CENARIOS_CONFIG[municipio]?.includes(COTAS_CENARIO)
      ? [{ valor: COTAS_CENARIO, rotulo: "Por cota do rio" }]
      : []),
    ...(tipo === "fisicos" && municipio === "Porto Alegre"
      ? [{ valor: CLIMADA_RP_OPCAO, rotulo: "CLIMADA (RP)" }]
      : []),
  ]
}

/** Escolha de município (nenhum marcado ao abrir) e, depois, do que ver nele. */
export function SeletorCenario({
  tipo,
  municipios,
}: {
  tipo: TipoDanos
  municipios: OpcaoMunicipio[]
}) {
  const [municipio, setMunicipio] = useState<string | null>(null)
  const [cenario, setCenario] = useState(CENARIO_INICIAL)

  return (
    <div className="overflow-hidden rounded-2xl border border-[#b3cdd8]/70 bg-white shadow-xs">
      <div
        className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
        role="group"
        aria-label="Município"
      >
        {municipios.map((m) => {
          const ativo = municipio === m.nome
          return (
            <button
              key={m.nome}
              type="button"
              aria-pressed={ativo}
              onClick={() => {
                setMunicipio(m.nome)
                setCenario(CENARIO_INICIAL)
              }}
              className={`hover-lift flex flex-col rounded-xl border-2 border-l-[6px] px-4 py-3 text-left transition-colors ${
                ativo
                  ? "border-[#055071] bg-[#f0f7fa] shadow-sm"
                  : "border-slate-200 bg-white hover:border-[#b3cdd8]"
              }`}
              style={{ borderLeftColor: MUN_COLORS[m.nome] ?? "#055071" }}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-black text-slate-800">
                  {m.nome}
                </span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    ativo
                      ? "border-[#055071] bg-[#055071] text-white"
                      : "border-slate-300 text-transparent"
                  }`}
                  aria-hidden
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              </span>
              <span className="mt-2 text-xl leading-none font-black text-[#055071]">
                {m.valor}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                {m.legenda}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex min-h-[68px] flex-wrap items-center gap-3 border-t border-[#b3cdd8]/60 bg-slate-50 px-4 py-3">
        {municipio === null ? (
          <p className="text-sm text-slate-500">
            Escolha um município acima para continuar.
          </p>
        ) : (
          <>
            <span className="text-[11px] font-black tracking-wider text-[#2f6a83] uppercase">
              Visão
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Visão"
            >
              {opcoesDe(tipo, municipio).map((o) => (
                <button
                  key={o.valor}
                  type="button"
                  aria-pressed={cenario === o.valor}
                  onClick={() => setCenario(o.valor)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    cenario === o.valor
                      ? "border-[#055071] bg-[#055071] text-white shadow-sm"
                      : "border-[#b3cdd8] bg-white text-[#055071] hover:bg-slate-100/70"
                  }`}
                >
                  {o.rotulo}
                </button>
              ))}
            </div>
            <Link
              href={linkDetalhe(tipo, municipio, cenario)}
              className="active-press hover-lift ml-auto flex items-center gap-2 rounded-full bg-[#055071] px-5 py-2.5 text-xs font-bold text-white shadow-sm"
            >
              Abrir {municipio}
              <ArrowRight size={14} strokeWidth={2.5} />
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
