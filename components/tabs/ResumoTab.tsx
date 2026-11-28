import type React from "react"
import Link from "next/link"
import {
  Users,
  Building2,
  GraduationCap,
  HeartPulse,
  Stethoscope,
  Wrench,
  House,
  Sprout,
  Map,
} from "lucide-react"
import { TabsContent } from "@/components/ui/tabs"
import { FitHeight } from "@/components/FitHeight"
import { DonutChart } from "@/components/ui/donut-chart"
import { ResumoPerdasDanos } from "@/components/ResumoPerdasDanos"
import { MetricInfoPopover } from "@/components/MetricInfoPopover"
import {
  COLORS,
  MUNICIPIOS,
  PIORES_CENARIOS,
  CENARIO_PERIODO,
  IMPACTO_AGRICOLA,
  PANEL_CARD_BG,
  C,
  AREA_VISAO_GERAL_LABEL,
  AREA_VISAO_GERAL_CENARIO,
} from "@/lib/constants"
import {
  compactoBr,
  scenarioSlug,
  findCenarioData,
  paginaDanos,
} from "@/lib/geo-utils"
import { resultadoAtivo } from "@/lib/residencias"
import type { DashboardState } from "@/hooks/useDashboard"

const PANEL_HDR = {
  background: "linear-gradient(135deg, #055071 0%, #0a6e9a 100%)",
} as const
const COR_AGRICULTURA = "#6B8E23"
const COR_AREA = "#0891b2"
const COR_TRILHA = "#e2e8f0"
const COR_RESIDENCIAS = "#4a3aa7"

// Tamanhos fixos (padrão CIEX): o ajuste à altura da tela é feito só pelo
// <FitHeight>, que encolhe o bloco inteiro quando não cabe. Antes os cards
// usavam clamp(…vh…) E o FitHeight ampliava até 1,25× — escala dupla que
// deixava os KPIs desproporcionais ao KPI de população e às abas. O
// DonutChart precisa do `style` de largura/altura (não só className) pra
// vencer o `size`/`strokeWidth` default do componente.
const DONUT_MINI = "42px"
const DONUT_AGRI = "52px"
const CARD_PAD = "8px 10px"
const CARD_GAP = "8px"
const FONT_LABEL = "11px"
const FONT_VALOR = "17px"

interface Props {
  dash: Pick<
    DashboardState,
    | "municipio"
    | "cenario"
    | "mostraImpacto"
    | "isVisaoGeral"
    | "isCenarioAtivo"
    | "metricasEmp"
    | "metricasEdu"
    | "metricasSau"
    | "baseAgriStats"
    | "atingidosAgriStats"
    | "allMunAgriStats"
    | "allMunAgriAtingidosStats"
    | "infraPainel"
    | "infraAtg"
    | "allMunInfraStats"
    | "areaData"
    | "areaCotaKm2"
    | "residencias"
    | "cotasAtivo"
    | "nCotasAtingidas"
  >
}

function MiniStatCard({
  icon,
  titulo,
  cor,
  atingido,
  base,
  mostraImpacto,
  prefixo,
  sufixo,
  casas = 0,
  infoKey,
  indisponivel = false,
}: {
  icon: React.ReactNode
  titulo: string
  cor: string
  atingido: number
  base: number
  mostraImpacto: boolean
  prefixo?: string
  sufixo?: string
  casas?: number
  infoKey?: string
  /** Sem dado para mostrar: travessão no lugar de zero. */
  indisponivel?: boolean
}) {
  const pct = !indisponivel && base > 0 ? (atingido / base) * 100 : 0
  const valor = mostraImpacto ? atingido : base
  const fmt = (n: number) =>
    `${prefixo ?? ""}${compactoBr(n, casas)}${sufixo ?? ""}`

  return (
    <div
      className="hover-lift overflow-hidden rounded-xl border border-[rgba(5,80,113,0.14)] shadow-xs print:break-inside-avoid"
      style={{ backgroundColor: PANEL_CARD_BG }}
    >
      <div
        className="flex items-center"
        style={{ gap: CARD_GAP, padding: CARD_PAD }}
      >
        <DonutChart
          data={[
            { value: pct, color: cor, label: "atingido" },
            {
              value: Math.max(0, 100 - pct),
              color: COR_TRILHA,
              label: "resto",
            },
          ]}
          totalValue={100}
          size={52}
          strokeWidth={5}
          highlightOnHover={false}
          animationDuration={0.7}
          className="shrink-0"
          style={{ width: DONUT_MINI, height: DONUT_MINI }}
          centerContent={
            <div
              className="flex h-full w-full items-center justify-center"
              style={{ color: cor }}
            >
              {icon}
            </div>
          }
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <div
              className="leading-tight font-bold tracking-wide uppercase"
              style={{ color: C.muted, fontSize: FONT_LABEL }}
            >
              {titulo}
            </div>
            {infoKey && (
              <MetricInfoPopover
                metricKey={infoKey}
                title={titulo}
                corIcone="rgba(100,116,139,0.7)"
                iconSize={10}
              />
            )}
          </div>
          <div
            className="mt-0.5 leading-tight font-black whitespace-nowrap tabular-nums"
            style={{ color: C.dark, fontSize: FONT_VALOR }}
          >
            {indisponivel ? "—" : fmt(valor)}
          </div>
          {indisponivel ? (
            <div
              className="mt-0.5 leading-tight"
              style={{ color: C.muted, fontSize: FONT_LABEL }}
            >
              sem dados
            </div>
          ) : mostraImpacto ? (
            <div
              className="mt-0.5 leading-tight tabular-nums"
              style={{ color: C.muted, fontSize: FONT_LABEL }}
            >
              de {fmt(base)} ({pct.toFixed(0)}%)
            </div>
          ) : (
            <div
              className="mt-0.5 leading-tight"
              style={{ color: C.muted, fontSize: FONT_LABEL }}
            >
              total
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Resumo (aba inicial do Painel): uma métrica-chave por camada, em grade de
 * 2 colunas com mini-donuts de progresso, para caber numa tela só antes de
 * entrar nos detalhes de cada aba.
 */
export function ResumoTab({ dash }: Props) {
  const {
    municipio,
    cenario,
    mostraImpacto,
    isVisaoGeral,
    isCenarioAtivo,
    metricasEmp,
    metricasEdu,
    metricasSau,
    baseAgriStats,
    atingidosAgriStats,
    allMunAgriStats,
    allMunAgriAtingidosStats,
    infraPainel,
    infraAtg,
    allMunInfraStats,
    areaData,
    areaCotaKm2,
    residencias,
    cotasAtivo,
    nCotasAtingidas,
  } = dash

  const residenciasAgora = resultadoAtivo(residencias.resumos, {
    isVisaoGeral: municipio === "Visão Geral RS",
    cenario,
    mostraImpacto,
    cota: { ativo: cotasAtivo, k: nCotasAtingidas },
  })

  const somaValores = (rec: Record<string, number> | undefined) =>
    Object.values(rec ?? {}).reduce((s, v) => s + v, 0)

  // ── Agricultura: hectares + prejuízo estimado (R$) ──────────────────────────
  const temAgri = isVisaoGeral
    ? !!allMunAgriStats && Object.keys(allMunAgriStats).length > 0
    : !!baseAgriStats
  const agriBase = isVisaoGeral
    ? Object.values(allMunAgriStats ?? {}).reduce(
        (s, stats) => s + somaValores(stats),
        0
      )
    : somaValores(baseAgriStats ?? undefined)
  const agriAtg = isVisaoGeral
    ? Object.values(allMunAgriAtingidosStats ?? {}).reduce(
        (s, stats) => s + somaValores(stats),
        0
      )
    : somaValores(atingidosAgriStats ?? undefined)

  let impactoAgricola = 0
  if (isVisaoGeral) {
    MUNICIPIOS.forEach((mun) => {
      const periodo = CENARIO_PERIODO[scenarioSlug(mun, PIORES_CENARIOS[mun])]
      const coefs = periodo ? IMPACTO_AGRICOLA[periodo] : null
      if (!coefs) return
      const statsMun = allMunAgriAtingidosStats?.[mun] ?? {}
      Object.keys(coefs).forEach((nome) => {
        impactoAgricola += (statsMun[nome] ?? 0) * (coefs[nome]?.coef ?? 0)
      })
    })
  } else if (isCenarioAtivo) {
    const periodo = CENARIO_PERIODO[scenarioSlug(municipio, cenario)]
    const coefs = periodo ? IMPACTO_AGRICOLA[periodo] : null
    if (coefs) {
      Object.keys(coefs).forEach((nome) => {
        const ha = atingidosAgriStats?.[nome] ?? 0
        impactoAgricola += ha * (coefs[nome]?.coef ?? 0)
      })
    }
  }

  // ── Edificações (Infraestrutura) ────────────────────────────────────────────
  const edifBase = isVisaoGeral
    ? MUNICIPIOS.reduce(
        (s, mun) =>
          s + (allMunInfraStats?.[mun]?.["Edificações"]?.count_base ?? 0),
        0
      )
    : (infraPainel?.["Edificações"]?.base.count ?? 0)
  const edifAtg = isVisaoGeral
    ? MUNICIPIOS.reduce(
        (s, mun) =>
          s + (allMunInfraStats?.[mun]?.["Edificações"]?.count_atingido ?? 0),
        0
      )
    : (infraAtg["Edificações"]?.count ?? 0)

  // ── Área Atingida: território do município x extensão da mancha ────────────
  // Na Visão Geral usa o próprio cenário do RS (mancha estadual única "ADA
  // Estadual", ver pipeline/11_area_atingida.py) em vez de somar o pior
  // cenário de cada município -- eventos diferentes entre si.
  const areaBase = isVisaoGeral
    ? (areaData?.[AREA_VISAO_GERAL_LABEL]?.area_km2 ?? 0)
    : (areaData?.[municipio]?.area_km2 ?? 0)
  const areaAtg =
    areaCotaKm2 != null
      ? areaCotaKm2
      : isVisaoGeral
        ? (findCenarioData(
            areaData?.[AREA_VISAO_GERAL_LABEL]?.cenarios ?? {},
            AREA_VISAO_GERAL_CENARIO
          )?.area_atingida_km2 ?? 0)
        : isCenarioAtivo
          ? (findCenarioData(areaData?.[municipio]?.cenarios ?? {}, cenario)
              ?.area_atingida_km2 ?? 0)
          : 0

  // ── Saúde: unidades (todos os tipos) + profissionais ────────────────────────
  const staffTotal = (rec: Record<string, number>) =>
    Object.values(rec).reduce((s, v) => s + v, 0)
  const staffBase = staffTotal(metricasSau.base.staff)
  const staffAtg = staffTotal(metricasSau.impacto.staff)

  const agriPct = agriBase > 0 ? (agriAtg / agriBase) * 100 : 0

  return (
    <TabsContent
      value="resumo"
      className="mt-2 flex min-h-0 flex-1 flex-col overflow-hidden pb-2"
    >
      <FitHeight min={0.6} max={1}>
        <div style={{ marginBottom: CARD_GAP }}>
          <ResumoPerdasDanos
            municipio={municipio}
            cenario={cenario}
            isVisaoGeral={isVisaoGeral}
            mostraImpacto={mostraImpacto}
          />
        </div>
        <div className="grid grid-cols-2" style={{ gap: CARD_GAP }}>
          <MiniStatCard
            icon={<Users strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Empregados"
            cor={COLORS.empresas}
            atingido={metricasEmp.impacto.emp}
            base={metricasEmp.base.emp}
            mostraImpacto={mostraImpacto}
            infoKey="empresas_vab"
          />
          <MiniStatCard
            icon={<Building2 strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Empresas"
            cor={COLORS.empresas}
            atingido={metricasEmp.impacto.estab}
            base={metricasEmp.base.estab}
            mostraImpacto={mostraImpacto}
            infoKey="empresas_vab"
          />
          <MiniStatCard
            icon={<House strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Residências"
            cor={COR_RESIDENCIAS}
            atingido={residenciasAgora.resultado?.domicilios ?? 0}
            base={residenciasAgora.total.domicilios}
            mostraImpacto={mostraImpacto}
            infoKey="residencias"
            indisponivel={
              residenciasAgora.total.domicilios === 0 ||
              (mostraImpacto && !residenciasAgora.resultado)
            }
          />
          <MiniStatCard
            icon={
              <GraduationCap strokeWidth={2.5} className="h-[45%] w-[45%]" />
            }
            titulo="Escolas"
            cor={COLORS.educacao}
            atingido={metricasEdu.impacto.escolas}
            base={metricasEdu.base.escolas}
            mostraImpacto={mostraImpacto}
            infoKey="educacao"
          />
          <MiniStatCard
            icon={<HeartPulse strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Unidades de Saúde"
            cor={COLORS.saude}
            atingido={metricasSau.impacto.unidades}
            base={metricasSau.base.unidades}
            mostraImpacto={mostraImpacto}
            infoKey="saude"
          />
          <MiniStatCard
            icon={<Stethoscope strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Profissionais Saúde"
            cor={COLORS.saude}
            atingido={staffAtg}
            base={staffBase}
            mostraImpacto={mostraImpacto}
            infoKey="saude"
          />
          <MiniStatCard
            icon={<Wrench strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Edificações"
            cor={COLORS.infra}
            atingido={edifAtg}
            base={edifBase}
            mostraImpacto={mostraImpacto}
            infoKey="edificacoes"
          />
          <MiniStatCard
            icon={<Map strokeWidth={2.5} className="h-[45%] w-[45%]" />}
            titulo="Área Atingida"
            cor={COR_AREA}
            atingido={areaAtg}
            base={areaBase}
            mostraImpacto={mostraImpacto}
            sufixo=" km²"
            casas={1}
            infoKey="area_atingida"
          />
        </div>

        {temAgri && (
          <div
            className="overflow-hidden rounded-lg print:break-inside-avoid"
            style={{
              border: "1px solid rgba(5,80,113,0.15)",
              marginTop: CARD_GAP,
            }}
          >
            <div
              className="flex items-center justify-between"
              style={{
                ...PANEL_HDR,
                paddingInline: "0.75rem",
                paddingBlock: "6px",
              }}
            >
              <div className="flex items-center gap-1.5">
                <Sprout
                  size={13}
                  strokeWidth={2.5}
                  className="shrink-0 text-white"
                />
                <span
                  className="font-black tracking-wider text-white uppercase"
                  style={{ fontSize: FONT_LABEL }}
                >
                  Área Agrícola
                </span>
              </div>
              <MetricInfoPopover
                metricKey="agricultura"
                title="Área Agrícola"
              />
            </div>
            <div
              className="flex items-center"
              style={{
                backgroundColor: PANEL_CARD_BG,
                gap: CARD_GAP,
                padding: CARD_PAD,
              }}
            >
              <DonutChart
                data={[
                  { value: agriPct, color: COR_AGRICULTURA, label: "atingido" },
                  {
                    value: Math.max(0, 100 - agriPct),
                    color: COR_TRILHA,
                    label: "resto",
                  },
                ]}
                totalValue={100}
                size={58}
                strokeWidth={6}
                highlightOnHover={false}
                animationDuration={0.7}
                className="shrink-0"
                style={{ width: DONUT_AGRI, height: DONUT_AGRI }}
                centerContent={
                  <span
                    className="font-black"
                    style={{ color: COR_AGRICULTURA, fontSize: FONT_VALOR }}
                  >
                    {agriPct.toFixed(0)}%
                  </span>
                }
              />
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-2.5">
                <div className="min-w-0">
                  <div
                    className="leading-none font-bold tracking-wide uppercase"
                    style={{ color: C.muted, fontSize: FONT_LABEL }}
                  >
                    Área {mostraImpacto ? "Atingida" : "Total"}
                  </div>
                  <div
                    className="leading-tight font-black tabular-nums"
                    style={{ color: C.dark, fontSize: FONT_VALOR }}
                  >
                    {compactoBr(mostraImpacto ? agriAtg : agriBase, 0)} ha
                  </div>
                  {mostraImpacto && (
                    <div
                      className="mt-0.5 leading-tight tabular-nums"
                      style={{ color: C.muted, fontSize: FONT_LABEL }}
                    >
                      de {compactoBr(agriBase, 0)} ha
                    </div>
                  )}
                </div>
                {impactoAgricola > 0 && (
                  <div className="min-w-0">
                    <div
                      className="leading-none font-bold tracking-wide uppercase"
                      style={{ color: C.muted, fontSize: FONT_LABEL }}
                    >
                      Prejuízo Estimado
                    </div>
                    <div
                      className="leading-tight font-black text-orange-600 tabular-nums"
                      style={{ fontSize: FONT_VALOR }}
                    >
                      R$ {compactoBr(impactoAgricola, 1)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <p
          className="leading-snug text-muted-foreground italic"
          style={{ fontSize: FONT_LABEL, marginTop: CARD_GAP }}
        >
          Resumo das principais métricas por camada — veja detalhes em{" "}
          <Link
            href={paginaDanos("/perdas-operacionais", municipio)}
            className="font-semibold underline hover:no-underline"
            style={{ color: C.primary }}
          >
            Perdas Operacionais
          </Link>
          ,{" "}
          <Link
            href={paginaDanos("/danos-fisicos", municipio)}
            className="font-semibold underline hover:no-underline"
            style={{ color: C.primary }}
          >
            Danos Físicos
          </Link>{" "}
          e{" "}
          <Link
            href="/metodologia"
            className="font-semibold underline hover:no-underline"
            style={{ color: C.primary }}
          >
            Metodologia
          </Link>
          .
        </p>
      </FitHeight>
    </TabsContent>
  )
}
