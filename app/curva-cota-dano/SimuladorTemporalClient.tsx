"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Activity,
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Database,
  Droplets,
  Layers,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  TrendingDown,
  Waves,
} from "lucide-react"
import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { HeaderLogos } from "@/components/HeaderLogos"
import { Note, Section } from "@/app/danos/ui"
import { fmtBRL, formatoBr } from "@/lib/comparativo"
import { ResumoTemporalView } from "./ResumoTemporalView"
import {
  MUNICIPIOS_LISTA,
  abatimentoCenarioP5,
  compararCenariosP5,
  interpolarCurva,
  montarCurvaCota,
  obterLimiarAtivo,
  simularSerieHistorica,
  type CenarioP5Id,
  type EventoSimulado,
  type MetodoInterpolacao,
  type MetricaId,
  type ModoDuracao,
  type ModoLimiar,
  type MunicipioNome,
  type ParametrosSimulacao,
  type PontoCurvaCota,
  type ResidenciasResumoJson,
  type SeriesHistoricasPayload,
} from "@/lib/simulador-temporal"

interface DadosCarregados {
  series: SeriesHistoricasPayload
  curvas: Record<MunicipioNome, PontoCurvaCota[]>
}

const PRIMARY = "#055071"

const CENARIO_DATA_KEY: Record<Exclude<CenarioP5Id, "custom">, string> = {
  cen0: "cotaCen0",
  cen1: "cotaCen1",
  cen2: "cotaCen2",
  cen3: "cotaCen3",
  cen4: "cotaCen4",
  cen5: "cotaCen5",
}

const fmtM = (v: number, casas = 2) => `${formatoBr(v, casas)} m`
const fmtPct = (v: number | null) =>
  v === null || !Number.isFinite(v) ? "—" : `${formatoBr(v * 100, 1)}%`

const fmtDataBr = (iso: string) => {
  const [y, m, d] = iso.split("-")
  return d ? `${d}/${m}/${y}` : iso
}

function fmtCompactoEixo(v: number): string {
  if (v >= 1e9) return `R$ ${(v / 1e9).toFixed(1).replace(".", ",")} bi`
  if (v >= 1e6) return `R$ ${(v / 1e6).toFixed(0)} mi`
  if (v >= 1e3) return `R$ ${(v / 1e3).toFixed(0)} mil`
  return `R$ ${Math.round(v)}`
}

const METRICAS_META: Record<
  MetricaId,
  { rotuloCurto: string; rotulo: (mun: MunicipioNome) => string; aviso: (mun: MunicipioNome) => string }
> = {
  operacional: {
    rotuloCurto: "Perdas DaLA",
    rotulo: () => "Perdas Operacionais (DaLA)",
    aviso: () =>
      "Avalia o fluxo econômico DaLA (padrão 60 dias efetivos alinhado à Tabela 9.26 do P5, ou integração diária real pelo cotagrama em Parâmetros), somando todas as paralisações ocorridas em cada ano.",
  },
  fisico: {
    rotuloCurto: "Exposição Física",
    rotulo: () => "Exposição Física (Teto Patrimonial)",
    aviso: (m) =>
      `Em ${m}, mede o valor de reposição exposto (teto patrimonial sob a mancha, sem curva CLIMADA), adotando o máximo anual em anos com múltiplas cheias para evitar dupla contagem de estoque. Não se soma às perdas operacionais.`,
  },
  residencias: {
    rotuloCurto: "Residências",
    rotulo: () => "Residências (CNEFE + CEPAL)",
    aviso: () =>
      "Domicílios CNEFE atingidos no pico multiplicados pelo dano unitário médio municipal da CEPAL (estrutura + bens), adotando o máximo anual para não duplicar o estoque residencial em anos com mais de uma cheia.",
  },
}

export default function SimuladorTemporalClient() {
  const [dados, setDados] = useState<DadosCarregados | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const [visao, setVisao] = useState<"resumo" | MunicipioNome>("resumo")
  const [municipio, setMunicipio] = useState<MunicipioNome>("Porto Alegre")
  const [cenarioId, setCenarioId] = useState<CenarioP5Id>("cen5")
  const [metrica, setMetrica] = useState<MetricaId>("fisico")
  const [usarPeriodoComum, setUsarPeriodoComum] = useState<boolean>(false)
  const [anoInicio, setAnoInicio] = useState<number>(1929)
  const [anoFim, setAnoFim] = useState<number>(2026)

  const [modoLimiar, setModoLimiar] = useState<ModoLimiar>("inundacao")
  const [metodoInterpolacao, setMetodoInterpolacao] = useState<MetodoInterpolacao>("pchip")
  const [descontarBaseMinima, setDescontarBaseMinima] = useState<boolean>(true)
  const [incluirReconstruidos, setIncluirReconstruidos] = useState<boolean>(true)
  const [modoDuracao, setModoDuracao] = useState<ModoDuracao>("fixo_dala")
  const [diasFixosDala, setDiasFixosDala] = useState<number>(60)
  const [fatorRecuperacao, setFatorRecuperacao] = useState<number>(1.0)

  // Parâmetros do modo Personalizado
  const [customAbatimentoM, setCustomAbatimentoM] = useState<number>(0.8)
  const [customDiqueCotaM, setCustomDiqueCotaM] = useState<number>(0)
  const [customReducaoDuracaoPct, setCustomReducaoDuracaoPct] = useState<number>(0)

  // Gaveta limpa de parâmetros + visibilidade opcional das linhas no Gráfico 1
  const [filtrosAbertos, setFiltrosAbertos] = useState<boolean>(false)
  const [linhasOcultas, setLinhasOcultas] = useState<Record<string, boolean>>({})

  const [eventoSelecionadoId, setEventoSelecionadoId] = useState<string | null>(null)
  const [mostrarMetodologia, setMostrarMetodologia] = useState<boolean>(false)

  // Carrega todos os JSONs por cota de forma uniforme para os 4 municípios (sem CLIMADA)
  useEffect(() => {
    let cancelado = false
    async function carregar() {
      try {
        const [seriesRes, perdasRes, ...munRes] = await Promise.all([
          fetch("/dados_convertidos/series_historicas_cotas.json"),
          fetch("/dados_convertidos/perdas_operacionais_cotas.json"),
          ...MUNICIPIOS_LISTA.flatMap(({ slug }) => [
            fetch(`/dados_convertidos/climada_exposicao_${slug}.json`),
            fetch(`/dados_convertidos/${slug}/residencias_resumo.json`),
          ]),
        ])
        if (!seriesRes.ok) {
          throw new Error(
            "series_historicas_cotas.json não encontrado. Execute python3 pipeline/risco/series_historicas_ana.py."
          )
        }
        const series: SeriesHistoricasPayload = await seriesRes.json()
        const perdas = await perdasRes.json()

        const curvas = {} as Record<MunicipioNome, PontoCurvaCota[]>
        for (let i = 0; i < MUNICIPIOS_LISTA.length; i++) {
          const { nome } = MUNICIPIOS_LISTA[i]
          const rExp = munRes[i * 2]
          const rRes = munRes[i * 2 + 1]
          const exp = rExp.ok ? await rExp.json() : null
          const res: ResidenciasResumoJson | null = rRes.ok ? await rRes.json() : null
          curvas[nome] = montarCurvaCota(nome, perdas, exp, res)
        }
        if (!cancelado) {
          setDados({ series, curvas })
          const sPoa = series.municipios["Porto Alegre"]
          if (sPoa) {
            setAnoInicio(Number(sPoa.periodo[0].slice(0, 4)))
            setAnoFim(Number(sPoa.periodo[1].slice(0, 4)))
          }
        }
      } catch (e) {
        if (!cancelado) setErro(e instanceof Error ? e.message : String(e))
      }
    }
    carregar()
    return () => {
      cancelado = true
    }
  }, [])

  const serieAtual = dados?.series.municipios[municipio] ?? null
  const curvaAtual = dados?.curvas[municipio] ?? []

  function selecionarMunicipio(novoMun: MunicipioNome) {
    setVisao(novoMun)
    setMunicipio(novoMun)
    setEventoSelecionadoId(null)
    setLinhasOcultas({})
    if (!dados) return
    const s = dados.series.municipios[novoMun]
    setAnoInicio(Number(s.periodo[0].slice(0, 4)))
    setAnoFim(Number(s.periodo[1].slice(0, 4)))
    if (novoMun === "Rio Grande" && ["cen1", "cen2", "cen3"].includes(cenarioId)) {
      setCenarioId("cen4")
    } else if (novoMun !== "Rio Grande" && cenarioId === "cen4") {
      setCenarioId("cen3")
    }
    if (novoMun === "Lajeado") {
      setCustomAbatimentoM(2.5)
      setCustomDiqueCotaM(0)
    } else if (novoMun === "Rio Grande") {
      setCustomAbatimentoM(0.45)
      setCustomDiqueCotaM(0)
    } else {
      setCustomAbatimentoM(0.8)
      setCustomDiqueCotaM(0)
    }
  }

  function selecionarResumo() {
    setVisao("resumo")
    if (cenarioId === "custom") setCenarioId("cen5")
  }

  function selecionarCenario(id: CenarioP5Id) {
    setCenarioId(id)
    if (id === "custom") setFiltrosAbertos(true)
  }

  function toggleLinhaGrafico1(id: string) {
    setLinhasOcultas((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const params: ParametrosSimulacao = useMemo(
    () => ({
      cenarioId,
      anoInicio,
      anoFim,
      metrica,
      modoLimiar,
      metodoInterpolacao,
      incluirReconstruidos,
      descontarBaseMinima,
      modoDuracao,
      diasFixosDala,
      fatorRecuperacao,
      customAbatimentoM,
      customDiqueCotaM,
      customReducaoDuracaoPct,
    }),
    [
      cenarioId,
      anoInicio,
      anoFim,
      metrica,
      modoLimiar,
      metodoInterpolacao,
      incluirReconstruidos,
      descontarBaseMinima,
      modoDuracao,
      diasFixosDala,
      fatorRecuperacao,
      customAbatimentoM,
      customDiqueCotaM,
      customReducaoDuracaoPct,
    ]
  )

  const resultado = useMemo(() => {
    if (!serieAtual || curvaAtual.length === 0) return null
    return simularSerieHistorica(serieAtual, curvaAtual, params)
  }, [serieAtual, curvaAtual, params])

  const comparativoP5 = useMemo(() => {
    if (!dados || !serieAtual || curvaAtual.length === 0) return []
    return compararCenariosP5(serieAtual, curvaAtual, dados.series.cenarios_p5, params)
  }, [dados, serieAtual, curvaAtual, params])

  const cenariosDisponiveis = useMemo(() => {
    if (!dados || !serieAtual) return []
    return dados.series.cenarios_p5.filter(
      (c) => c.id === "cen0" || Boolean(serieAtual.abatimentos_p5?.[c.id]?.length)
    )
  }, [dados, serieAtual])

  const eventoAtivo: EventoSimulado | null = useMemo(() => {
    if (!resultado || resultado.eventos.length === 0) return null
    if (eventoSelecionadoId) {
      const achado = resultado.eventos.find((e) => e.evento.id === eventoSelecionadoId)
      if (achado) return achado
    }
    return resultado.maiorEventoBase
  }, [resultado, eventoSelecionadoId])

  const cotagramaAtivo = useMemo(() => {
    if (!eventoAtivo || !serieAtual) return []
    return eventoAtivo.evento.cotagrama.map(([dt, h]) => {
      const ab = abatimentoCenarioP5(h, serieAtual, cenarioId, customAbatimentoM)
      return {
        data: dt,
        label: dt.slice(5).split("-").reverse().join("/"),
        base: h,
        intervencao: Number(Math.max(0, h - ab).toFixed(3)),
      }
    })
  }, [eventoAtivo, serieAtual, cenarioId, customAbatimentoM])

  const dadosCurvaComEventos = useMemo(() => {
    if (!resultado || !serieAtual || curvaAtual.length === 0) {
      return { linhaSuave: [], nosRaster: [], pontosBase: [], pontosInt: [] }
    }
    const linhaSuave = resultado.curvaSuave.map((p) => ({
      cota: p.cota,
      curvaValor: p.valor,
    }))
    const nosRaster = resultado.curva.map((p) => ({
      cota: p.cota,
      noRaster: p.valor,
    }))
    const topEventos = resultado.eventos.slice(0, 8)
    const ext = (p: PontoCurvaCota) =>
      metrica === "fisico"
        ? p.fisico_brl
        : metrica === "residencias"
          ? p.residencias_brl
          : p.op_total_60d

    const calcY = (cota: number) => {
      if (metrica === "operacional" && modoDuracao === "fixo_dala") {
        const fl = interpolarCurva(curvaAtual, cota, (x) => x.op_fluxo_60d, descontarBaseMinima, metodoInterpolacao)
        const ag = interpolarCurva(curvaAtual, cota, (x) => x.op_agricultura, descontarBaseMinima, metodoInterpolacao)
        return fl * (diasFixosDala / 60) + ag
      }
      return interpolarCurva(curvaAtual, cota, ext, descontarBaseMinima, metodoInterpolacao)
    }

    const pontosBase = topEventos.map((e) => ({
      cota: Number(e.cotaBase.toFixed(2)),
      y: calcY(e.cotaBase),
      label: `${fmtDataBr(e.evento.pico_data)} (${fmtM(e.cotaBase)})`,
    }))
    const pontosInt = topEventos.map((e) => ({
      cota: Number(e.cotaInt.toFixed(2)),
      y: e.evitadoTotalmente ? 0 : calcY(e.cotaInt),
      label: `${fmtDataBr(e.evento.pico_data)} → ${fmtM(e.cotaInt)}`,
    }))
    return { linhaSuave, nosRaster, pontosBase, pontosInt }
  }, [
    resultado,
    serieAtual,
    curvaAtual,
    metrica,
    modoDuracao,
    diasFixosDala,
    descontarBaseMinima,
    metodoInterpolacao,
  ])

  // Eixo Y do Gráfico 1: preserva toda a série sem cortar nenhum ponto (começa em 0,0 m em
  // POA/Eldorado/Rio Grande e abaixo da mínima real em Lajeado) e fecha o teto justo acima do pico,
  // evitando espaço vazio excessivo no topo (como 8,0 m) e mantendo ticks regulares e legíveis.
  const eixoYGrafico1 = useMemo(() => {
    if (!resultado || !serieAtual || resultado.anual.length === 0) {
      return { domain: [0, 5.5] as [number, number], ticks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5] }
    }
    const vals: number[] = []
    for (const a of resultado.anual) {
      vals.push(a.cotaCen0)
      if (a.cotaCen1 !== undefined) vals.push(a.cotaCen1)
      if (a.cotaCen2 !== undefined) vals.push(a.cotaCen2)
      if (a.cotaCen3 !== undefined) vals.push(a.cotaCen3)
      if (a.cotaCen4 !== undefined) vals.push(a.cotaCen4)
      if (a.cotaCen5 !== undefined) vals.push(a.cotaCen5)
      if (a.cotaCustom !== undefined) vals.push(a.cotaCustom)
    }
    const limAtivo = obterLimiarAtivo(serieAtual, modoLimiar)
    const maxV = Math.max(...vals, limAtivo)
    const minV = Math.min(...vals)

    const passo = municipio === "Lajeado" ? 2.0 : municipio === "Rio Grande" ? 0.5 : 0.5
    const yMin =
      municipio === "Lajeado"
        ? Math.max(0, Math.floor((minV - 1.0) / passo) * passo)
        : 0
    const yMax = Math.ceil((maxV + passo * 0.2) / passo) * passo

    const ticks: number[] = []
    for (let v = yMin; v <= yMax + 1e-6; v += passo) {
      ticks.push(Number(v.toFixed(2)))
    }
    return { domain: [yMin, yMax] as [number, number], ticks }
  }, [resultado, serieAtual, municipio, modoLimiar])

  const anoMinSerie = serieAtual ? Number(serieAtual.periodo[0].slice(0, 4)) : 1929
  const anoMaxSerie = serieAtual ? Number(serieAtual.periodo[1].slice(0, 4)) : 2026

  const cenarioMetaAtivo =
    cenarioId === "custom"
      ? {
          id: "custom" as const,
          codigo: "Custom",
          nome: "Simulação Personalizada",
          resumo: `Abatimento de ${fmtM(customAbatimentoM)}${
            customDiqueCotaM > 0 ? ` + dique cota ${fmtM(customDiqueCotaM)}` : ""
          }${customReducaoDuracaoPct > 0 ? ` + −${customReducaoDuracaoPct}% duração` : ""}.`,
          cor: "#7c3aed",
        }
      : dados?.series.cenarios_p5.find((c) => c.id === cenarioId) ?? null

  const maxAbatSlider = municipio === "Lajeado" ? 6.0 : municipio === "Rio Grande" ? 1.5 : 2.5
  const stepAbatSlider = municipio === "Lajeado" ? 0.1 : 0.05
  const minDiqueSlider = curvaAtual[0]?.cota ?? 1.5
  const maxDiqueSlider = curvaAtual[curvaAtual.length - 1]?.cota ?? 6.0

  const fonteCurvaMun = municipio === "Rio Grande" ? "CIEX / FURG" : "IPH / UFRGS"

  const linkNav =
    "active-press hover-lift flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold text-white/95 transition-all duration-150 hover:bg-white/20 hover:border-white/35 active:scale-[0.97] shadow-xs"

  if (erro) {
    return (
      <div className="min-h-screen bg-[#f0f7fa] p-6 font-sans text-slate-800">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-red-700">
            <AlertTriangle size={20} /> Erro ao carregar dados da Curva Cota × Dano
          </div>
          <p className="mt-2 text-sm text-slate-700">{erro}</p>
        </div>
      </div>
    )
  }

  if (!dados || !serieAtual || !resultado) {
    return (
      <div className="min-h-screen bg-[#f0f7fa] font-sans text-slate-800">
        <div className="h-52 animate-pulse bg-[#055071]/90" />
        <div className="mx-auto max-w-[1440px] space-y-4 px-6 py-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((k) => (
              <div key={k} className="h-28 animate-pulse rounded-2xl bg-white/80" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-white/80" />
        </div>
      </div>
    )
  }

  const limiarAtivoM = obterLimiarAtivo(serieAtual, modoLimiar)

  return (
    <div className="min-h-screen bg-[#f0f7fa] font-sans text-slate-800">
      {/* ═══ BANNER NO TEMA OFICIAL DO DASHBOARD (Banner.tsx) ═══ */}
      <header className="border-b border-white/10 bg-gradient-to-br from-[#055071] via-[#075d83] to-[#0a6e9a] px-6 py-8 text-white shadow-lg print:py-5">
        <div className="mx-auto flex max-w-[1440px] items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
              <Link href="/" className={linkNav}>
                ← Dashboard
              </Link>
              <Link href="/perdas" className={linkNav}>
                Perdas Operacionais
              </Link>
              <Link href="/danos" className={linkNav}>
                Danos Físicos
              </Link>
              <Link href="/metodologia" className={linkNav}>
                Metodologia →
              </Link>
              <span className="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-1 text-[10px] font-black tracking-wider text-amber-100 uppercase">
                Rota Isolada · Escala B
              </span>
            </div>
            <p className="mb-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase opacity-70">
              BID · GPEA · FURG · IPH/UFRGS
            </p>
            <h1 className="mb-2 flex items-center gap-3 text-3xl leading-none font-black tracking-tight sm:text-4xl">
              <Activity size={34} strokeWidth={2.4} className="shrink-0 opacity-85" />
              Curva Cota × Dano
            </h1>
            <p className="text-sm font-medium opacity-85 sm:text-base">
              Simulação Histórica de Intervenções Estruturais sobre Séries Fluviométricas da ANA
            </p>
            <p className="mt-2.5 font-mono text-[11px] opacity-70">
              {visao === "resumo"
                ? "Visão Geral: 4 Municípios (Porto Alegre · Eldorado do Sul · Lajeado · Rio Grande) · Séries ANA · Cenários Relatório P5"
                : `Município: ${municipio} · Curva: ${fonteCurvaMun} · Série ANA (${serieAtual.periodo[0].slice(0, 4)}–${serieAtual.periodo[1].slice(0, 4)}) · Cenários Relatório P5 (Cen-0 a Cen-5)`}
            </p>
          </div>
          <HeaderLogos />
        </div>
      </header>

      {/* ═══ TOOLBAR STICKY REORGANIZADA (ESTILO DanosToolbar.tsx) ═══ */}
      <div
        role="navigation"
        aria-label="Município, dimensão, cenário e parâmetros"
        className="sticky top-0 z-30 border-b border-[#b3cdd8]/60 bg-white/85 shadow-xs print:hidden"
        style={{
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
        }}
      >
        <div className="mx-auto max-w-[1440px] px-6 py-2.5">
          {/* Linha principal única e limpa */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {/* 1. Visão / Município */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="text-[11px] font-black tracking-wider uppercase"
                style={{ color: PRIMARY }}
              >
                Visão
              </span>
              <button
                onClick={selecionarResumo}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-black transition-all duration-150 ${
                  visao === "resumo"
                    ? "border-[#055071] bg-[#055071] text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-[#055071] hover:text-[#055071]"
                }`}
              >
                Resumo
              </button>
              {MUNICIPIOS_LISTA.map(({ nome }) => {
                const ativo = visao === nome
                return (
                  <button
                    key={nome}
                    onClick={() => selecionarMunicipio(nome)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-black transition-all duration-150 ${
                      ativo
                        ? "border-[#055071] bg-[#055071] text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#055071] hover:text-[#055071]"
                    }`}
                  >
                    {nome}
                  </button>
                )
              })}
            </div>

            <div className="hidden h-5 w-px bg-slate-200 lg:block" />

            {/* 2. Dimensão de Impacto */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="text-[11px] font-black tracking-wider uppercase"
                style={{ color: PRIMARY }}
              >
                Dimensão
              </span>
              {(["fisico", "operacional", "residencias"] as MetricaId[]).map((mId) => {
                const ativo = metrica === mId
                const label = METRICAS_META[mId].rotuloCurto
                return (
                  <button
                    key={mId}
                    onClick={() => setMetrica(mId)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-black transition-all duration-150 ${
                      ativo
                        ? "border-[#0a6e9a] bg-[#0a6e9a] text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#0a6e9a] hover:text-[#0a6e9a]"
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="hidden h-5 w-px bg-slate-200 xl:block" />

            {/* 3. Cenário P5 */}
            <div className="flex flex-wrap items-center gap-1">
              <span
                className="mr-0.5 text-[11px] font-black tracking-wider uppercase"
                style={{ color: PRIMARY }}
              >
                Cenário
              </span>
              {dados.series.cenarios_p5.map((c) => {
                const disponivel =
                  visao === "resumo" ||
                  c.id === "cen0" ||
                  Boolean(serieAtual.abatimentos_p5?.[c.id]?.length)
                const ativo = cenarioId === c.id
                if (!disponivel) {
                  return (
                    <span
                      key={c.id}
                      title={`${c.codigo} não foi simulado isoladamente em ${municipio} no P5.`}
                      className="cursor-not-allowed rounded-full border border-slate-100 bg-slate-50 px-2.5 py-1 text-[11px] font-black text-slate-300 select-none"
                    >
                      {c.codigo}
                    </span>
                  )
                }
                return (
                  <button
                    key={c.id}
                    onClick={() => selecionarCenario(c.id)}
                    title={`${c.codigo} · ${c.nome}: ${c.resumo}`}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-black transition-all duration-150 ${
                      ativo
                        ? "border-transparent text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                    }`}
                    style={ativo ? { backgroundColor: c.cor } : undefined}
                  >
                    {c.codigo}
                  </button>
                )
              })}
              {visao !== "resumo" && (
                <button
                  onClick={() => selecionarCenario("custom")}
                  title="Simulação personalizada com sliders de abatimento, dique e duração"
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-black transition-all duration-150 ${
                    cenarioId === "custom"
                      ? "border-transparent bg-violet-700 text-white shadow-sm"
                      : "border-violet-200 bg-violet-50 text-violet-800 hover:border-violet-400"
                  }`}
                >
                  <Sliders size={11} /> Custom
                </button>
              )}
            </div>

            {/* 4. Botão da Gaveta de Parâmetros */}
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setFiltrosAbertos((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black transition-all duration-150 ${
                  filtrosAbertos
                    ? "border-[#055071] bg-[#055071]/10 text-[#055071]"
                    : "border-slate-200 bg-white text-slate-600 hover:border-[#055071] hover:text-[#055071]"
                }`}
              >
                <SlidersHorizontal size={12} />
                Parâmetros
                <span className="font-mono text-[10px] font-bold opacity-75">
                  {visao === "resumo"
                    ? usarPeriodoComum
                      ? "(1984–2026)"
                      : "(série completa)"
                    : `(${anoInicio}–${anoFim})`}
                </span>
                {filtrosAbertos ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>
          </div>

          {/* Gaveta colapsável de parâmetros avançados + sliders Personalizado */}
          {filtrosAbertos && (
            <div className="mt-2.5 space-y-3 border-t border-slate-200/80 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                {/* Período */}
                {visao === "resumo" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-[#055071] uppercase">
                      <Calendar size={12} /> Janela Histórica
                    </span>
                    <button
                      onClick={() => setUsarPeriodoComum(false)}
                      className={`rounded-full border px-3 py-0.5 text-[11px] font-bold transition ${
                        !usarPeriodoComum
                          ? "border-[#055071] bg-[#055071] text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-[#055071]"
                      }`}
                    >
                      Série completa de cada régua
                    </button>
                    <button
                      onClick={() => setUsarPeriodoComum(true)}
                      className={`rounded-full border px-3 py-0.5 text-[11px] font-bold transition ${
                        usarPeriodoComum
                          ? "border-[#055071] bg-[#055071] text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-[#055071]"
                      }`}
                    >
                      Período comum (1984–2026)
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black tracking-wider text-[#055071] uppercase">
                      <Calendar size={12} /> Período
                    </span>
                    <input
                      type="number"
                      min={anoMinSerie}
                      max={anoFim}
                      value={anoInicio}
                      onChange={(e) =>
                        setAnoInicio(
                          Math.max(
                            anoMinSerie,
                            Math.min(anoFim, Number(e.target.value) || anoMinSerie)
                          )
                        )
                      }
                      className="w-20 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-center text-xs font-bold tabular-nums"
                    />
                    <span className="text-slate-400">a</span>
                    <input
                      type="number"
                      min={anoInicio}
                      max={anoMaxSerie}
                      value={anoFim}
                      onChange={(e) =>
                        setAnoFim(
                          Math.min(
                            anoMaxSerie,
                            Math.max(anoInicio, Number(e.target.value) || anoMaxSerie)
                          )
                        )
                      }
                      className="w-20 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-center text-xs font-bold tabular-nums"
                    />
                    <div className="flex gap-1">
                      {[
                        { label: "Tudo", ini: anoMinSerie },
                        { label: "Últ. 25a", ini: Math.max(anoMinSerie, anoMaxSerie - 25) },
                        { label: "2020–2026", ini: Math.max(anoMinSerie, 2020) },
                      ].map((p) => (
                        <button
                          key={p.label}
                          onClick={() => {
                            setAnoInicio(p.ini)
                            setAnoFim(anoMaxSerie)
                          }}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 hover:border-[#055071] hover:text-[#055071]"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Premissas */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#b3cdd8] bg-[#f0f7fa] px-2.5 py-0.5">
                    <span className="text-[10px] font-black text-[#055071] uppercase">
                      Limiar ativo:
                    </span>
                    {(
                      [
                        {
                          id: "inundacao" as ModoLimiar,
                          label:
                            visao === "resumo"
                              ? "Urbano calibrado"
                              : `Urbano (${fmtM(serieAtual.cota_inundacao_m)})`,
                        },
                        {
                          id: "atencao" as ModoLimiar,
                          label:
                            visao === "resumo"
                              ? "Alerta ribeirinho"
                              : `Alerta (${fmtM(serieAtual.cota_atencao_m)})`,
                        },
                        {
                          id: "raster" as ModoLimiar,
                          label:
                            visao === "resumo"
                              ? "Piso série"
                              : `Piso (${fmtM(serieAtual.limiar_evento_m)})`,
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setModoLimiar(opt.id)}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
                          modoLimiar === opt.id
                            ? "bg-[#055071] text-white"
                            : "text-slate-600 hover:text-[#055071]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#b3cdd8] bg-[#f0f7fa] px-2.5 py-0.5">
                    <span className="text-[10px] font-black text-[#055071] uppercase">
                      Interpolação:
                    </span>
                    {(
                      [
                        { id: "pchip" as MetodoInterpolacao, label: "PCHIP monotônica" },
                        { id: "linear" as MetodoInterpolacao, label: "Linear" },
                        { id: "degrau" as MetodoInterpolacao, label: "Degrau" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setMetodoInterpolacao(opt.id)}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
                          metodoInterpolacao === opt.id
                            ? "bg-[#055071] text-white"
                            : "text-slate-600 hover:text-[#055071]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={descontarBaseMinima}
                      onChange={(e) => setDescontarBaseMinima(e.target.checked)}
                      className="rounded accent-[#055071]"
                    />
                    Descontar base da 1ª cota ({fmtM(curvaAtual[0]?.cota ?? 0)})
                  </label>

                  {municipio === "Lajeado" && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                      <input
                        type="checkbox"
                        checked={incluirReconstruidos}
                        onChange={(e) => setIncluirReconstruidos(e.target.checked)}
                        className="rounded accent-amber-600"
                      />
                      Anos reconstruídos (86881000)
                    </label>
                  )}

                  {metrica === "operacional" && (
                    <div className="flex items-center gap-1.5 rounded-full border border-[#b3cdd8] bg-[#f0f7fa] px-2.5 py-0.5">
                      <span className="text-[10px] font-black text-[#055071] uppercase">
                        DaLA:
                      </span>
                      <button
                        onClick={() => setModoDuracao("real_cotagrama")}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          modoDuracao === "real_cotagrama"
                            ? "bg-[#055071] text-white"
                            : "text-slate-600 hover:text-[#055071]"
                        }`}
                      >
                        Duração real
                      </button>
                      <button
                        onClick={() => setModoDuracao("fixo_dala")}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          modoDuracao === "fixo_dala"
                            ? "bg-[#055071] text-white"
                            : "text-slate-600 hover:text-[#055071]"
                        }`}
                      >
                        Fixo
                      </button>
                      {modoDuracao === "fixo_dala" ? (
                        <select
                          value={diasFixosDala}
                          onChange={(e) => setDiasFixosDala(Number(e.target.value))}
                          className="rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-[#055071]"
                        >
                          <option value={30}>30d</option>
                          <option value={45}>45d</option>
                          <option value={60}>60d</option>
                        </select>
                      ) : (
                        <select
                          value={fatorRecuperacao}
                          onChange={(e) => setFatorRecuperacao(Number(e.target.value))}
                          className="rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-[#055071]"
                        >
                          <option value={0}>Rec. 0×</option>
                          <option value={0.5}>Rec. 0,5×</option>
                          <option value={1}>Rec. 1,0×</option>
                        </select>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Sliders do Modo Personalizado */}
              {visao !== "resumo" && cenarioId === "custom" && (
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-violet-200 bg-violet-50/70 p-3 md:grid-cols-3">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-violet-950">
                      <span>Abatimento de cota (Δh)</span>
                      <span className="tabular-nums text-violet-700">
                        −{fmtM(customAbatimentoM)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={maxAbatSlider}
                      step={stepAbatSlider}
                      value={customAbatimentoM}
                      onChange={(e) => setCustomAbatimentoM(parseFloat(e.target.value))}
                      className="mt-1 w-full accent-violet-700"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-violet-950">
                      <span>Dique de proteção (corte)</span>
                      <span className="tabular-nums text-violet-700">
                        {customDiqueCotaM > 0 ? fmtM(customDiqueCotaM) : "Desativado"}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={maxDiqueSlider}
                      step={municipio === "Lajeado" ? 0.5 : 0.1}
                      value={customDiqueCotaM}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value)
                        setCustomDiqueCotaM(val < minDiqueSlider * 0.8 ? 0 : val)
                      }}
                      className="mt-1 w-full accent-violet-700"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold text-violet-950">
                      <span>Redução de duração (bombeamento)</span>
                      <span className="tabular-nums text-violet-700">
                        −{customReducaoDuracaoPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={75}
                      step={5}
                      disabled={metrica !== "operacional"}
                      value={customReducaoDuracaoPct}
                      onChange={(e) => setCustomReducaoDuracaoPct(parseInt(e.target.value, 10))}
                      className="mt-1 w-full accent-violet-700 disabled:opacity-40"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ═══ CONTEÚDO PRINCIPAL (mesma largura e ritmo de DanosClient.tsx) ═══ */}
      <main className="mx-auto max-w-[1440px] px-6 py-8">
        {visao === "resumo" ? (
          <ResumoTemporalView
            series={dados.series}
            curvas={dados.curvas}
            cenarioId={cenarioId}
            metrica={metrica}
            usarPeriodoComum={usarPeriodoComum}
            modoLimiar={modoLimiar}
            metodoInterpolacao={metodoInterpolacao}
            descontarBaseMinima={descontarBaseMinima}
            incluirReconstruidos={incluirReconstruidos}
            modoDuracao={modoDuracao}
            diasFixosDala={diasFixosDala}
            fatorRecuperacao={fatorRecuperacao}
            onSelecionarMunicipio={selecionarMunicipio}
            onSelecionarCenario={selecionarCenario}
          />
        ) : (
          <>
            {/* Faixa de badges de contexto (igual ClimadaPorCota / PerdasPorCotaView) */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#055071]/30 bg-[#055071]/10 px-3 py-1 text-xs font-bold text-[#055071]">
            <Waves size={13} />
            {serieAtual.rio}
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-xs">
            Curva:{" "}
            <strong className="text-[#055071]">{fonteCurvaMun}</strong>
          </span>
          {cenarioMetaAtivo && (
            <span
              className="rounded-full border px-3 py-1 text-xs font-bold text-white shadow-xs"
              style={{
                backgroundColor: cenarioMetaAtivo.cor,
                borderColor: cenarioMetaAtivo.cor,
              }}
            >
              {cenarioMetaAtivo.codigo} · {cenarioMetaAtivo.nome}
            </span>
          )}
          <span
            title={serieAtual.justificativa_limiar}
            className="cursor-help rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs"
          >
            Limiar ativo: <strong className="text-[#055071]">{fmtM(limiarAtivoM)}</strong>
            {modoLimiar === "inundacao" && (
              <span className="ml-1.5 text-[11px] text-slate-400">
                (Alerta ribeirinho: {fmtM(serieAtual.cota_atencao_m)})
              </span>
            )}
          </span>
        </div>

        <Note type="info">
          <strong>{METRICAS_META[metrica].rotulo(municipio)}:</strong>{" "}
          {METRICAS_META[metrica].aviso(municipio)}
          {cenarioMetaAtivo && (
            <>
              {" "}
              <strong>{cenarioMetaAtivo.codigo}:</strong> {cenarioMetaAtivo.resumo}
            </>
          )}
        </Note>

        {/* ═══ 4 CARDS DE KPI ═══ */}
        <section className="my-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="hover-lift rounded-2xl border border-[#055071] bg-gradient-to-br from-[#055071] to-[#0a6e9a] p-4 text-white shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-sky-100 uppercase">
              <span>Dano Acumulado · Cen-0 (Base)</span>
              <Layers size={14} />
            </div>
            <div className="mt-2 text-2xl font-black tabular-nums">
              {fmtBRL(resultado.danoTotalBase)}
            </div>
            <div className="mt-1 text-[11px] text-sky-100/90">
              <strong>{resultado.nEventosBase}</strong> eventos ≥ {fmtM(limiarAtivoM)} em{" "}
              <strong>{resultado.anosConsiderados}</strong> anos
            </div>
          </div>

          <div className="hover-lift rounded-2xl border border-[#b3cdd8]/70 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-500 uppercase">
              <span>Com {cenarioMetaAtivo?.codigo ?? "Intervenção"}</span>
              <Droplets size={14} className="text-[#0a6e9a]" />
            </div>
            <div className="mt-2 text-2xl font-black tabular-nums text-slate-900">
              {fmtBRL(resultado.danoTotalInt)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              <strong>{resultado.nEventosInt}</strong> eventos remanescentes
              {resultado.nEventosEvitados > 0 && (
                <span className="ml-1 font-bold text-emerald-700">
                  ({resultado.nEventosEvitados} evitados)
                </span>
              )}
            </div>
          </div>

          <div className="hover-lift rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50/40 p-4 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-emerald-800 uppercase">
              <span>Dano Evitado no Período</span>
              <ShieldCheck size={15} className="text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black tabular-nums text-emerald-700">
                {fmtBRL(Math.max(0, resultado.danoEvitadoTotal))}
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800 tabular-nums">
                {fmtPct(resultado.pctEvitadoTotal)}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-emerald-900/80">
              Economia acumulada sobre a série ANA ({anoInicio}–{anoFim})
            </div>
          </div>

          <div className="hover-lift rounded-2xl border border-[#b3cdd8]/70 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-500 uppercase">
              <span>Dano Médio Anual (EAD Evitado)</span>
              <TrendingDown size={14} className="text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-black tabular-nums text-[#055071]">
              {fmtBRL(resultado.eadEvitado)}
              <span className="text-xs font-bold text-slate-400"> /ano</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
              Base: <strong>{fmtBRL(resultado.eadBase)}/ano</strong> → Int.:{" "}
              <strong>{fmtBRL(resultado.eadInt)}/ano</strong>
            </div>
          </div>
        </section>

        {/* ═══ SEÇÃO 1: GRÁFICO 1 COM A LINHA DE TODOS OS CENÁRIOS ═══ */}
        <Section
          id="serie-historica"
          num="1"
          title={`Série Histórica de Cotas Máximas Anuais — Todos os Cenários (${municipio})`}
        >
          <div className="rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-500">
                Todas as curvas de intervenção simuladas simultaneamente. O cenário ativo (
                <strong style={{ color: cenarioMetaAtivo?.cor }}>
                  {cenarioMetaAtivo?.codigo}
                </strong>
                ) aparece em destaque; clique nas pílulas ao lado para alternar a visibilidade de cada linha.
              </p>

              {/* Toggles rápidos das linhas dos cenários */}
              <div className="flex flex-wrap items-center gap-1.5">
                {cenariosDisponiveis.map((c) => {
                  const oculta = Boolean(linhasOcultas[c.id])
                  const destaque = cenarioId === c.id
                  return (
                    <button
                      key={c.id}
                      onClick={() => toggleLinhaGrafico1(c.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                        oculta
                          ? "border-slate-200 bg-slate-50 text-slate-400 line-through"
                          : destaque
                            ? "border-slate-400 bg-slate-100 text-slate-900 shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: oculta ? "#cbd5e1" : c.cor }}
                      />
                      {c.codigo}
                    </button>
                  )
                })}
                {cenarioId === "custom" && (
                  <button
                    onClick={() => toggleLinhaGrafico1("custom")}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                      linhasOcultas.custom
                        ? "border-slate-200 bg-slate-50 text-slate-400 line-through"
                        : "border-violet-300 bg-violet-50 text-violet-900 shadow-xs"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-700" />
                    Custom
                  </button>
                )}
              </div>
            </div>

            <div className="h-[480px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={resultado.anual}
                  margin={{ top: 14, right: 20, left: 6, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="ano" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickFormatter={(v: number) => `${v.toFixed(1).replace(".", ",")}m`}
                    domain={eixoYGrafico1.domain}
                    ticks={eixoYGrafico1.ticks}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#b3cdd8",
                      fontSize: 12,
                    }}
                    formatter={(val, name) => [fmtM(Number(val)), String(name)]}
                    labelFormatter={(ano) => `Ano ${ano}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                  <ReferenceLine
                    y={limiarAtivoM}
                    stroke="#dc2626"
                    strokeDasharray="5 4"
                    label={{
                      value: `Limiar ativo ${fmtM(limiarAtivoM)}`,
                      position: "insideTopLeft",
                      fill: "#dc2626",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                  {cenarioId === "custom" && customDiqueCotaM > 0 && (
                    <ReferenceLine
                      y={customDiqueCotaM}
                      stroke="#7c3aed"
                      strokeDasharray="3 3"
                      label={{
                        value: `Dique ${fmtM(customDiqueCotaM)}`,
                        position: "insideBottomLeft",
                        fill: "#7c3aed",
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                  )}

                  {cenariosDisponiveis.map((c) => {
                    if (linhasOcultas[c.id]) return null
                    const ativo = cenarioId === c.id
                    const ehBase = c.id === "cen0"
                    return (
                      <Line
                        key={c.id}
                        type="monotone"
                        dataKey={CENARIO_DATA_KEY[c.id]}
                        name={`${c.codigo} · ${c.nome}`}
                        stroke={c.cor}
                        strokeWidth={ativo ? 2.8 : ehBase ? 2.2 : 1.7}
                        strokeOpacity={ativo || ehBase ? 1 : 0.85}
                        strokeDasharray={ehBase || ativo ? undefined : "5 3"}
                        dot={false}
                        activeDot={{ r: ativo ? 5 : 3 }}
                      />
                    )
                  })}

                  {cenarioId === "custom" && !linhasOcultas.custom && (
                    <Line
                      type="monotone"
                      dataKey="cotaCustom"
                      name="Custom · Personalizado"
                      stroke="#7c3aed"
                      strokeWidth={2.8}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  )}
                  <Brush
                    dataKey="ano"
                    height={22}
                    stroke="#055071"
                    fill="#f0f7fa"
                    travellerWidth={10}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Section>

        {/* ═══ SEÇÃO 2: DANO ACUMULADO NO TEMPO + COMPARATIVO P5 ═══ */}
        <Section
          id="acumulado-comparativo"
          num="2"
          title="Dano Acumulado ao Longo das Décadas & Comparativo P5"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Esquerda (7 cols): Curva acumulada suavizada */}
            <div className="flex flex-col rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs lg:col-span-7">
              <h3 className="text-xs font-black tracking-wider text-[#055071] uppercase">
                Custo da Inação (Cen-0) vs Intervenção ({cenarioMetaAtivo?.codigo})
              </h3>
              <p className="mb-3 text-xs text-slate-500">
                Trajetória acumulada suavizada; a área entre as duas curvas representa o benefício econômico acumulado no período.
              </p>
              <div className="min-h-[300px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={resultado.anual}
                    margin={{ top: 8, right: 12, left: 0, bottom: 2 }}
                  >
                    <defs>
                      <linearGradient id="gradBase" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#055071" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#055071" stopOpacity={0.03} />
                      </linearGradient>
                      <linearGradient id="gradInt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#15803d" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#15803d" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      dataKey="ano"
                      domain={["dataMin", "dataMax"]}
                      tickCount={10}
                      tick={{ fontSize: 11, fill: "#475569" }}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "#475569" }}
                      tickFormatter={fmtCompactoEixo}
                      width={66}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: 12, borderColor: "#b3cdd8", fontSize: 12 }}
                      formatter={(val, name) => [fmtBRL(Number(val)), String(name)]}
                      labelFormatter={(ano) => `Acumulado até ${ano}`}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                    <Area
                      type="basis"
                      dataKey="danoAcumBase"
                      name="Acumulado Base (Cen-0)"
                      stroke="#055071"
                      strokeWidth={2.4}
                      fill="url(#gradBase)"
                    />
                    <Area
                      type="basis"
                      dataKey="danoAcumInt"
                      name={`Acumulado ${cenarioMetaAtivo?.codigo ?? "Intervenção"}`}
                      stroke="#15803d"
                      strokeWidth={2.4}
                      fill="url(#gradInt)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#b3cdd8]/60 bg-[#f0f7fa]/70 px-3 py-2 text-center text-xs">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">
                    Acumulado Cen-0
                  </div>
                  <div className="font-black text-[#055071] tabular-nums">
                    {fmtBRL(resultado.danoTotalBase)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">
                    Com {cenarioMetaAtivo?.codigo ?? "Intervenção"}
                  </div>
                  <div className="font-black text-slate-800 tabular-nums">
                    {fmtBRL(resultado.danoTotalInt)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">
                    Benefício Acumulado
                  </div>
                  <div className="font-black text-emerald-700 tabular-nums">
                    {fmtBRL(Math.max(0, resultado.danoEvitadoTotal))} ({fmtPct(resultado.pctEvitadoTotal)})
                  </div>
                </div>
              </div>
            </div>

            {/* Direita (5 cols): Ranking comparativo P5 */}
            <div className="flex flex-col rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs lg:col-span-5">
              <h3 className="text-xs font-black tracking-wider text-[#055071] uppercase">
                Comparativo entre Cenários do Relatório P5
              </h3>
              <p className="mb-3 text-xs text-slate-500">
                Clique em qualquer cenário para destacá-lo em toda a página.
              </p>
              <div className="flex-1 space-y-2">
                {comparativoP5.map(({ meta, disponivel, resultado: res }) => {
                  const ativo = cenarioId === meta.id
                  const pct = res?.pctEvitadoTotal ?? 0
                  if (!disponivel) {
                    return (
                      <div
                        key={meta.id}
                        className="w-full cursor-not-allowed rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 text-left opacity-50 select-none"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: meta.cor }}>
                            {meta.codigo} · {meta.nome}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            Sem simulação P5
                          </span>
                        </div>
                      </div>
                    )
                  }
                  return (
                    <button
                      key={meta.id}
                      onClick={() => selecionarCenario(meta.id)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        ativo
                          ? "border-[#055071] bg-[#f0f7fa] shadow-xs"
                          : "border-slate-200 bg-white hover:border-[#055071]/50"
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: meta.cor }}>
                          {meta.codigo} · {meta.nome}
                        </span>
                        {res ? (
                          meta.id === "cen0" ? (
                            <span className="text-xs font-black tabular-nums text-slate-700">
                              {fmtBRL(res.danoTotalBase)}
                            </span>
                          ) : (
                            <span className="text-xs font-black tabular-nums text-emerald-700">
                              −{fmtBRL(Math.max(0, res.danoEvitadoTotal))} (
                              {fmtPct(res.pctEvitadoTotal)})
                            </span>
                          )
                        ) : null}
                      </div>

                      {res && meta.id !== "cen0" && (
                        <>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, Math.max(0, pct * 100))}%`,
                                backgroundColor: meta.cor,
                              }}
                            />
                          </div>
                          <div className="mt-1 flex justify-between text-[10px] text-slate-500 tabular-nums">
                            <span>EAD evitado: {fmtBRL(res.eadEvitado)}/ano</span>
                            <span>
                              {res.nEventosEvitados}/{res.nEventosBase} cheias zeradas
                            </span>
                          </div>
                        </>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </Section>

        {/* ═══ SEÇÃO 3: CURVA COTA × DANO + COTAGRAMA DIÁRIO DO EVENTO ═══ */}
        <Section
          id="curva-cotagrama"
          num="3"
          title="Curva Cota × Dano & Cotagrama Diário por Evento"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Curva Cota x Dano */}
            <div className="flex flex-col rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs lg:col-span-6">
              <h3 className="text-xs font-black tracking-wider text-[#055071] uppercase">
                Curva Cota × Dano ({fonteCurvaMun}) & Deslocamento das 8 Maiores Cheias
              </h3>
              <p className="mb-3 text-xs text-slate-500">
                Interpolação{" "}
                <strong>
                  {metodoInterpolacao === "pchip"
                    ? "PCHIP cúbica monotônica"
                    : metodoInterpolacao === "linear"
                      ? "linear por partes"
                      : "em degrau"}
                </strong>{" "}
                sobre os nós dos rasters. Em vermelho as cheias sem intervenção (<strong>Cen-0</strong>); em verde sob{" "}
                <strong>{cenarioMetaAtivo?.codigo}</strong>.
              </p>
              <div className="min-h-[280px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart margin={{ top: 10, right: 16, left: 10, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      dataKey="cota"
                      name="Cota"
                      domain={["dataMin", "dataMax"]}
                      tick={{ fontSize: 11, fill: "#475569" }}
                      tickFormatter={(v: number) => `${v.toFixed(1).replace(".", ",")}m`}
                    />
                    <YAxis
                      type="number"
                      tick={{ fontSize: 10, fill: "#475569" }}
                      tickFormatter={fmtCompactoEixo}
                      width={78}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: 12, borderColor: "#b3cdd8", fontSize: 12 }}
                      formatter={(val, name) => [fmtBRL(Number(val)), String(name)]}
                      labelFormatter={(c) => `Cota ${fmtM(Number(c))}`}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine
                      x={limiarAtivoM}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                    />
                    <Line
                      data={dadosCurvaComEventos.linhaSuave}
                      type="linear"
                      dataKey="curvaValor"
                      name={`Curva ${fonteCurvaMun}`}
                      stroke="#055071"
                      strokeWidth={2.5}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Scatter
                      data={dadosCurvaComEventos.nosRaster}
                      dataKey="noRaster"
                      name="Cotas do raster"
                      fill="#055071"
                      shape={(props: { cx?: number; cy?: number }) => (
                        <circle
                          cx={props.cx ?? 0}
                          cy={props.cy ?? 0}
                          r={2.8}
                          fill="#ffffff"
                          stroke="#055071"
                          strokeWidth={1.8}
                        />
                      )}
                    />
                    <Scatter
                      data={dadosCurvaComEventos.pontosBase}
                      dataKey="y"
                      name="Top cheias (Cen-0)"
                      fill="#dc2626"
                    />
                    {cenarioId !== "cen0" && (
                      <Scatter
                        data={dadosCurvaComEventos.pontosInt}
                        dataKey="y"
                        name={`Top cheias (${cenarioMetaAtivo?.codigo})`}
                        fill="#15803d"
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Inspetor de Cotagrama Diário */}
            <div className="flex flex-col rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs lg:col-span-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-black tracking-wider text-[#055071] uppercase">
                    Cotagrama Diário do Evento Selecionado
                  </h3>
                  <p className="text-xs text-slate-500">
                    Evolução diária real (API ANA) vs nível simulado sob{" "}
                    <strong>{cenarioMetaAtivo?.codigo}</strong>.
                  </p>
                </div>
                {resultado.eventos.length > 0 && (
                  <select
                    value={eventoAtivo?.evento.id ?? ""}
                    onChange={(e) => setEventoSelecionadoId(e.target.value)}
                    className="rounded-full border border-[#b3cdd8] bg-[#f0f7fa] px-3 py-1 text-xs font-bold text-[#055071]"
                  >
                    {resultado.eventos.slice(0, 25).map((e) => (
                      <option key={e.evento.id} value={e.evento.id}>
                        {fmtDataBr(e.evento.pico_data)} · {fmtM(e.cotaBase)} (TR ~
                        {e.evento.tr_empirico_anos}a)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {eventoAtivo ? (
                <>
                  <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl border border-[#b3cdd8]/60 bg-[#f0f7fa]/70 p-2.5 text-center text-xs">
                    <div>
                      <div className="text-[10px] font-bold text-slate-500 uppercase">Pico</div>
                      <div className="font-black text-slate-900 tabular-nums">
                        {fmtM(eventoAtivo.cotaBase)} →{" "}
                        <span className="text-emerald-700">{fmtM(eventoAtivo.cotaInt)}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-500 uppercase">
                        {metrica === "operacional" ? "Dias Efetivos" : "Dias ≥ Limiar"}
                      </div>
                      <div className="font-black text-slate-900 tabular-nums">
                        {eventoAtivo.diasBase}d →{" "}
                        <span className="text-emerald-700">{eventoAtivo.diasInt}d</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-500 uppercase">
                        Dano Evitado
                      </div>
                      <div className="font-black text-emerald-700 tabular-nums">
                        {fmtBRL(Math.max(0, eventoAtivo.danoEvitado))} (
                        {fmtPct(eventoAtivo.pctEvitado)})
                      </div>
                    </div>
                  </div>

                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={cotagramaAtivo}
                        margin={{ top: 8, right: 14, left: 4, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#475569" }} />
                        <YAxis
                          tick={{ fontSize: 11, fill: "#475569" }}
                          tickFormatter={(v: number) => `${v.toFixed(1).replace(".", ",")}m`}
                          domain={["auto", "auto"]}
                        />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, borderColor: "#b3cdd8", fontSize: 12 }}
                          formatter={(val, name) => [fmtM(Number(val)), String(name)]}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <ReferenceLine
                          y={limiarAtivoM}
                          stroke="#dc2626"
                          strokeDasharray="4 4"
                          label={{
                            value: `Limiar ${fmtM(limiarAtivoM)}`,
                            position: "insideTopRight",
                            fill: "#dc2626",
                            fontSize: 10,
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="base"
                          name="Cota Observada (Cen-0)"
                          stroke="#055071"
                          strokeWidth={2.2}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="intervencao"
                          name={`Cota com ${cenarioMetaAtivo?.codigo ?? "Intervenção"}`}
                          stroke="#15803d"
                          strokeWidth={2.2}
                          strokeDasharray="5 3"
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </>
              ) : (
                <div className="flex h-64 items-center justify-center text-xs text-slate-400">
                  Nenhum evento com dano no recorte selecionado.
                </div>
              )}
            </div>
          </div>
        </Section>

        {/* ═══ SEÇÃO 4: TABELA DE EVENTOS HISTÓRICOS ═══ */}
        <Section
          id="eventos"
          num="4"
          title={`Eventos Históricos Simulados (${resultado.eventos.length} cheias com impacto)`}
        >
          <div className="overflow-hidden rounded-2xl border border-[#b3cdd8]/80 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#b3cdd8]/70 bg-[#055071] text-[10px] font-black tracking-wider text-white uppercase">
                    <th className="px-3.5 py-2.5">Pico</th>
                    <th className="px-3 py-2.5 text-right">Cota Base</th>
                    <th className="px-3 py-2.5 text-right">Cota Int.</th>
                    <th className="px-3 py-2.5 text-right">Δh</th>
                    <th className="px-3 py-2.5 text-right">TR (Weibull)</th>
                    <th className="px-3 py-2.5 text-right">Dias</th>
                    <th className="px-3 py-2.5 text-right">Dano Base</th>
                    <th className="px-3 py-2.5 text-right">Dano Int.</th>
                    <th className="px-3 py-2.5 text-right">Evitado</th>
                    <th className="px-3 py-2.5">Estação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resultado.eventos.slice(0, 30).map((e) => {
                    const sel = eventoAtivo?.evento.id === e.evento.id
                    return (
                      <tr
                        key={e.evento.id}
                        onClick={() => setEventoSelecionadoId(e.evento.id)}
                        className={`cursor-pointer transition ${
                          sel ? "bg-[#f0f7fa] font-semibold" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="px-3.5 py-2 whitespace-nowrap font-bold text-[#055071] tabular-nums">
                          {fmtDataBr(e.evento.pico_data)}
                          {e.evitadoTotalmente && (
                            <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black text-emerald-800">
                              EVITADA
                            </span>
                          )}
                          {e.secundarioNoAno && (
                            <span
                              title="2ª cheia do mesmo ano civil: em métricas de estoque (Exposição Física e Residências), apenas a maior cheia do ano compõe o acumulado anual para evitar dupla contagem patrimonial."
                              className="ml-1.5 cursor-help rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-500"
                            >
                              2ª no ano
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtM(e.cotaBase)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-emerald-800">
                          {fmtM(e.cotaInt)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-500">
                          {e.abatimentoM > 0 ? `−${fmtM(e.abatimentoM)}` : "—"}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                          {formatoBr(e.evento.tr_empirico_anos, 1)} a
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                          {e.diasBase}d → {e.diasInt}d
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-800">
                          {fmtBRL(e.danoBase)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                          {fmtBRL(e.danoInt)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-black text-emerald-700">
                          {e.danoEvitado > 0
                            ? `−${fmtBRL(e.danoEvitado)} (${fmtPct(e.pctEvitado)})`
                            : "—"}
                        </td>
                        <td className="px-3 py-2 text-[11px] whitespace-nowrap text-slate-500">
                          <span className="font-mono">{e.evento.estacao_pico}</span>
                          {e.evento.origem === "reconstruida" && (
                            <span className="ml-1 rounded bg-amber-100 px-1 text-[9px] font-bold text-amber-800">
                              reconst.
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {resultado.eventos.length > 30 && (
              <p className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
                Exibindo os 30 eventos de maior impacto de um total de {resultado.eventos.length} no recorte.
              </p>
            )}
          </div>
        </Section>

        {/* ═══ SEÇÃO 5: RASTREABILIDADE (ANA + CLIMADA POA + P5) ═══ */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-[#b3cdd8]/80 bg-white shadow-xs">
          <button
            onClick={() => setMostrarMetodologia((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-[#f0f7fa]/60"
          >
            <div className="flex items-center gap-2 text-xs font-black tracking-wider text-[#055071] uppercase">
              <Database size={15} />
              Rastreabilidade: Estações API ANA, Curva {fonteCurvaMun} & Pontos do Relatório P5
            </div>
            {mostrarMetodologia ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {mostrarMetodologia && (
            <div className="space-y-4 border-t border-slate-200 p-5 text-xs text-slate-700">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-[#b3cdd8]/60 bg-[#f0f7fa]/70 p-3">
                  <strong>Datum e referência altimétrica ({municipio}):</strong>{" "}
                  {serieAtual.nota_datum}
                </div>
                {serieAtual.justificativa_limiar && (
                  <div className="rounded-xl border border-[#b3cdd8]/60 bg-[#f0f7fa]/70 p-3">
                    <strong>Definição do Limiar Ativo ({fmtM(serieAtual.cota_inundacao_m)}):</strong>{" "}
                    {serieAtual.justificativa_limiar}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-black text-[#055071] uppercase">
                  Estações ANA consultadas ({dados.series.fonte_api})
                </h3>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {serieAtual.estacoes.map((est) => (
                    <div
                      key={est.codigo}
                      className="rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">
                          {est.nome}{" "}
                          <span className="font-mono text-[11px] text-[#0a6e9a]">
                            ({est.codigo})
                          </span>
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {est.periodo}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{est.papel}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-black text-[#055071] uppercase">
                  Pontos de abatimento calibrados do Relatório P5 ({dados.series.fonte_intervencoes})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-500 uppercase">
                        <th className="px-2.5 py-1.5">Cenário</th>
                        <th className="px-2.5 py-1.5">
                          Eventos calibrados (cota base → abatimento Δh)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.entries(serieAtual.abatimentos_p5).map(([cid, pts]) => (
                        <tr key={cid}>
                          <td className="px-2.5 py-1.5 font-bold text-[#055071] uppercase">
                            {cid.replace("cen", "Cen-")}
                          </td>
                          <td className="px-2.5 py-1.5 text-slate-600 tabular-nums">
                            {pts
                              .map((p) => {
                                const p5Info =
                                  p.cota_p5_m !== undefined &&
                                  Math.abs(p.cota_p5_m - p.cota_base_m) > 0.03
                                    ? ` [HEC-RAS: ${fmtM(p.cota_p5_m)}]`
                                    : ""
                                return `${p.evento} (régua ${fmtM(p.cota_base_m)}${p5Info}, TR ${p.tr}a → −${fmtM(p.reducao_m)})`
                              })
                              .join("  ·  ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-[11px] leading-relaxed text-slate-700">
                <strong className="text-amber-900">Premissas e alcance metodológico:</strong>{" "}
                (1) Em <em>Exposição Física</em>, os valores representam o teto patrimonial sob a mancha (100% do valor de reposição dos ativos atingidos, sem curva profundidade × vulnerabilidade).{" "}
                (2) Os rasters por cota de Porto Alegre pressupõem o sistema de diques/muro operante (atingindo principalmente Ilhas e Zona Sul), de modo que não reproduzem o galgamento/falha de bombas do Cenário ADA de maio/2024; em Eldorado do Sul e Rio Grande, áreas a oeste/rurais fora da grade do raster não entram na contagem.{" "}
                (3) Os abatimentos P5 são ancorados na cota observada de cada evento na régua da ANA com interpolação PCHIP estritamente monotônica em <code>h_int(h)</code>, aproximando em 1D respostas hidrodinâmicas que na realidade também dependem da distribuição espacial da chuva entre sub-bacias.
              </div>
            </div>
          )}
        </section>
          </>
        )}

        {/* Rodapé oficial do Dashboard (igual DanosClient.tsx) */}
        <footer className="mt-12 border-t border-[#b3cdd8] pt-6 text-center print:mt-4">
          <p className="text-[11px] text-[#055071]">
            Painel desenvolvido por GPEA/FURG em parceria com o BID (Banco Interamericano de Desenvolvimento).
          </p>
          <p className="mt-0.5 text-[11px] text-[#2f6a83]">
            © 2024 Alisson Tallys Geraldo Fiorentin · Séries ANA atualizadas em{" "}
            {fmtDataBr(dados.series.gerado_em.slice(0, 10))}.
          </p>
        </footer>
      </main>
    </div>
  )
}
