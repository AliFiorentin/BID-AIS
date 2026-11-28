import React from "react"
import { TabsContent } from "@/components/ui/tabs"
import { KPICard } from "@/components/KPICard"
import { calcPct, inteiroBr } from "@/lib/geo-utils"
import {
  GRADE_ATINGIDOS,
  GRADE_SEM_ATINGIDO,
  GRADE_SEM_DADO,
  GRADE_TOTAL,
  resultadoAtivo,
} from "@/lib/residencias"
import type { DashboardState } from "@/hooks/useDashboard"

interface Props {
  dash: Pick<
    DashboardState,
    | "residencias"
    | "municipio"
    | "cenario"
    | "mostraImpacto"
    | "cotasAtivo"
    | "nCotasAtingidas"
    | "camadas"
  >
}

function Nota({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-[#b3cdd8] bg-white/80 px-3 py-2 text-[11px] leading-snug text-slate-600">
      {children}
    </p>
  )
}

function Chip({ cor, rotulo }: { cor: string; rotulo: string }) {
  return (
    <span className="flex items-center gap-1">
      <i className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: cor }} />
      {rotulo}
    </span>
  )
}

/** Legenda da grade do mapa: cor por domicílios na célula (1, 10, 50 ou mais). */
function LegendaGrade({
  impacto,
  semDado,
}: {
  impacto: boolean
  semDado: boolean
}) {
  const paradas = impacto ? GRADE_ATINGIDOS : GRADE_TOTAL
  return (
    <div className="rounded-lg border border-[#b3cdd8] bg-white/80 px-3 py-2 text-[11px] text-slate-600">
      <p className="mb-1 font-bold text-[#055071]">
        {impacto
          ? "Mapa: domicílios atingidos por célula de 100 m"
          : "Mapa: domicílios por célula de 100 m"}
      </p>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {impacto && <Chip cor={GRADE_SEM_ATINGIDO} rotulo="nenhum" />}
        {paradas.map(([n, cor], i) => (
          <Chip
            key={n}
            cor={cor}
            rotulo={i === paradas.length - 1 ? `${n} ou mais` : String(n)}
          />
        ))}
        {semDado && <Chip cor={GRADE_SEM_DADO} rotulo="sem dado de cota" />}
      </div>
    </div>
  )
}

/** Exposição de domicílios. O dano residencial fica no Resumo e na página de Danos. */
export function ResidenciasTab({ dash }: Props) {
  const {
    camadas,
    residencias,
    municipio,
    cenario,
    mostraImpacto,
    cotasAtivo,
    nCotasAtingidas,
  } = dash
  const { resumos, carregando, erro } = residencias
  const isVisaoGeral = municipio === "Visão Geral RS"

  const { total, resultado } = resultadoAtivo(resumos, {
    isVisaoGeral,
    cenario,
    mostraImpacto,
    cota: { ativo: cotasAtivo, k: nCotasAtingidas },
  })

  const indisponivel =
    erro ||
    (!carregando && (resumos.length === 0 || (mostraImpacto && !resultado)))
  const semDado = cotasAtivo ? (resumos[0]?.cotas.sem_dado ?? 0) : 0

  return (
    <TabsContent
      value="residencias"
      className="mt-4 flex-1 overflow-y-auto pr-2 pb-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-track]:bg-transparent"
    >
      <div className="flex flex-col gap-2">
        {carregando ? (
          <Nota>Carregando dados de residências…</Nota>
        ) : indisponivel ? (
          <Nota>Dados de residências indisponíveis.</Nota>
        ) : !resultado ? (
          <KPICard
            titulo="Domicílios Particulares"
            principal={{
              valor: inteiroBr(total.domicilios),
              sub: "domicílios no município",
            }}
            secundarios={[
              {
                titulo: "Casas e outros",
                valor: inteiroBr(total.casas_outros),
                sub: "no município",
              },
              {
                titulo: "Apartamentos",
                valor: inteiroBr(total.apartamentos),
                sub: "no município",
              },
            ]}
          />
        ) : (
          <KPICard
            titulo="Domicílios Atingidos"
            principal={{
              valor: inteiroBr(resultado.domicilios),
              sub: `${calcPct(resultado.domicilios, total.domicilios)} de ${inteiroBr(total.domicilios)} domicílios`,
            }}
            secundarios={[
              {
                titulo: "Casas e outros",
                valor: inteiroBr(resultado.casas_outros),
                sub: "atingidos",
              },
              {
                titulo: "Apartamentos",
                valor: inteiroBr(resultado.apartamentos),
                sub: "atingidos",
              },
            ]}
          />
        )}

        {cotasAtivo && municipio === "Porto Alegre" && (
          <Nota>
            A série por cota de Porto Alegre supõe o sistema de proteção
            operante; no Cenário ADA a mancha observada atinge muito mais
            domicílios.
          </Nota>
        )}
        {semDado > 0 && (
          <Nota>
            {inteiroBr(semDado)} domicílios estão fora da grade de cotas e não
            entram na contagem.
          </Nota>
        )}
        {camadas.includes("Residências") && !isVisaoGeral && (
          <LegendaGrade impacto={mostraImpacto} semDado={semDado > 0} />
        )}
        <Nota>Apartamentos de andares altos contam como atingidos.</Nota>
        <p className="px-1 text-[10px] text-slate-500">
          Fonte: CNEFE, Censo 2022 (IBGE).
        </p>
      </div>
    </TabsContent>
  )
}
