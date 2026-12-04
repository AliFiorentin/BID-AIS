"use client"

import React, { useMemo } from "react"
import {
  ArrowRight,
  Award,
  Droplets,
  Layers,
  ShieldCheck,
  TrendingDown,
  Waves,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Note, Section } from "@/app/danos/ui"
import { fmtBRL, formatoBr } from "@/lib/comparativo"
import {
  MUNICIPIOS_LISTA,
  compararCenariosP5,
  obterLimiarAtivo,
  simularSerieHistorica,
  type CenarioP5Id,
  type CenarioP5Meta,
  type MetodoInterpolacao,
  type MetricaId,
  type ModoDuracao,
  type ModoLimiar,
  type MunicipioNome,
  type ParametrosSimulacao,
  type PontoCurvaCota,
  type ResultadoSimulacao,
  type SeriesHistoricasPayload,
} from "@/lib/simulador-temporal"

const COR_MUN: Record<MunicipioNome, string> = {
  "Porto Alegre": "#055071",
  "Eldorado do Sul": "#0284c7",
  Lajeado: "#d97706",
  "Rio Grande": "#0f766e",
}

const FONTE_CURVA: Record<MunicipioNome, string> = {
  "Porto Alegre": "IPH / UFRGS",
  "Eldorado do Sul": "IPH / UFRGS",
  Lajeado: "IPH / UFRGS",
  "Rio Grande": "CIEX / FURG",
}

const fmtPct = (v: number | null) =>
  v === null || !Number.isFinite(v) ? "—" : `${formatoBr(v * 100, 1)}%`

const fmtM = (v: number) => `${formatoBr(v, 2)} m`

function fmtCompactoEixo(v: number): string {
  if (v >= 1e9) return `R$ ${(v / 1e9).toFixed(1).replace(".", ",")} bi`
  if (v >= 1e6) return `R$ ${(v / 1e6).toFixed(0)} mi`
  if (v >= 1e3) return `R$ ${(v / 1e3).toFixed(0)} mil`
  return `R$ ${Math.round(v)}`
}

export interface ResumoTemporalProps {
  series: SeriesHistoricasPayload
  curvas: Record<MunicipioNome, PontoCurvaCota[]>
  cenarioId: CenarioP5Id
  metrica: MetricaId
  usarPeriodoComum: boolean
  modoLimiar: ModoLimiar
  metodoInterpolacao: MetodoInterpolacao
  descontarBaseMinima: boolean
  incluirReconstruidos: boolean
  modoDuracao: ModoDuracao
  diasFixosDala: number
  fatorRecuperacao: number
  onSelecionarMunicipio: (mun: MunicipioNome) => void
  onSelecionarCenario: (id: CenarioP5Id) => void
}

interface ResumoMun {
  municipio: MunicipioNome
  periodo: [number, number]
  anos: number
  rio: string
  limiarAtivo: number
  justificativaLimiar?: string
  cenarioDisponivel: boolean
  ativo: ResultadoSimulacao
  porCenario: Record<string, { disponivel: boolean; res: ResultadoSimulacao | null }>
  melhorCenario: { meta: CenarioP5Meta; res: ResultadoSimulacao } | null
}

export function ResumoTemporalView({
  series,
  curvas,
  cenarioId,
  metrica,
  usarPeriodoComum,
  modoLimiar,
  metodoInterpolacao,
  descontarBaseMinima,
  incluirReconstruidos,
  modoDuracao,
  diasFixosDala,
  fatorRecuperacao,
  onSelecionarMunicipio,
  onSelecionarCenario,
}: ResumoTemporalProps) {
  const cenIdEfetivo: Exclude<CenarioP5Id, "custom"> =
    cenarioId === "custom" ? "cen5" : cenarioId

  const cenarioMetaAtivo =
    series.cenarios_p5.find((c) => c.id === cenIdEfetivo) ?? series.cenarios_p5[0]

  // Roda a simulação nos 4 municípios para todos os cenários P5
  const porMunicipio: ResumoMun[] = useMemo(() => {
    return MUNICIPIOS_LISTA.map(({ nome }) => {
      const s = series.municipios[nome]
      const c = curvas[nome] ?? []
      const ini = usarPeriodoComum ? 1984 : Number(s.periodo[0].slice(0, 4))
      const fim = Number(s.periodo[1].slice(0, 4))

      const paramsBase: ParametrosSimulacao = {
        cenarioId: cenIdEfetivo,
        anoInicio: ini,
        anoFim: fim,
        metrica,
        modoLimiar,
        metodoInterpolacao,
        incluirReconstruidos,
        descontarBaseMinima,
        modoDuracao,
        diasFixosDala,
        fatorRecuperacao,
        customAbatimentoM: 0,
        customDiqueCotaM: 0,
        customReducaoDuracaoPct: 0,
      }

      const comp = compararCenariosP5(s, c, series.cenarios_p5, paramsBase)
      const mapa: Record<string, { disponivel: boolean; res: ResultadoSimulacao | null }> = {}
      let melhor: { meta: CenarioP5Meta; res: ResultadoSimulacao } | null = null

      for (const item of comp) {
        mapa[item.meta.id] = { disponivel: item.disponivel, res: item.resultado }
        if (
          item.meta.id !== "cen0" &&
          item.disponivel &&
          item.resultado &&
          (!melhor || item.resultado.eadEvitado > melhor.res.eadEvitado)
        ) {
          melhor = { meta: item.meta, res: item.resultado }
        }
      }

      const dispAtivo = mapa[cenIdEfetivo]?.disponivel ?? false
      const ativo =
        (dispAtivo ? mapa[cenIdEfetivo]?.res : mapa.cen0?.res) ??
        simularSerieHistorica(s, c, { ...paramsBase, cenarioId: "cen0" })

      return {
        municipio: nome,
        periodo: [ini, fim],
        anos: ativo.anosConsiderados,
        rio: s.rio,
        limiarAtivo: obterLimiarAtivo(s, modoLimiar),
        justificativaLimiar: s.justificativa_limiar,
        cenarioDisponivel: dispAtivo,
        ativo,
        porCenario: mapa,
        melhorCenario: melhor,
      }
    })
  }, [
    series,
    curvas,
    cenIdEfetivo,
    metrica,
    usarPeriodoComum,
    modoLimiar,
    metodoInterpolacao,
    descontarBaseMinima,
    incluirReconstruidos,
    modoDuracao,
    diasFixosDala,
    fatorRecuperacao,
  ])

  // KPIs consolidados dos 4 municípios
  const consolidado = useMemo(() => {
    const eadBase = porMunicipio.reduce((acc, m) => acc + m.ativo.eadBase, 0)
    const eadInt = porMunicipio.reduce((acc, m) => acc + m.ativo.eadInt, 0)
    const eadEvitado = eadBase - eadInt
    const pctEad = eadBase > 0 ? eadEvitado / eadBase : null
    const acumBase = porMunicipio.reduce((acc, m) => acc + m.ativo.danoTotalBase, 0)
    const acumEvitado = porMunicipio.reduce((acc, m) => acc + m.ativo.danoEvitadoTotal, 0)
    const nEventosBase = porMunicipio.reduce((acc, m) => acc + m.ativo.nEventosBase, 0)
    const nEventosEvitados = porMunicipio.reduce((acc, m) => acc + m.ativo.nEventosEvitados, 0)
    const destaque = [...porMunicipio].sort(
      (a, b) => b.ativo.eadEvitado - a.ativo.eadEvitado
    )[0]
    return {
      eadBase,
      eadInt,
      eadEvitado,
      pctEad,
      acumBase,
      acumEvitado,
      nEventosBase,
      nEventosEvitados,
      destaque,
    }
  }, [porMunicipio])

  // Dados para Gráfico A: EAD Base vs EAD Intervenção por Município
  const dadosEadPorMun = useMemo(
    () =>
      porMunicipio.map((m) => ({
        municipio: m.municipio,
        eadBase: m.ativo.eadBase,
        eadInt: m.ativo.eadInt,
        eadEvitado: m.ativo.eadEvitado,
      })),
    [porMunicipio]
  )

  // Dados para Gráfico B: EAD Evitado Total por Cenário P5 (empilhado por município)
  const dadosPorCenarioP5 = useMemo(() => {
    return series.cenarios_p5
      .filter((c) => c.id !== "cen0")
      .map((c) => {
        const linha: Record<string, string | number> = {
          id: c.id,
          codigo: c.codigo,
          nome: c.nome,
        }
        let soma = 0
        for (const m of porMunicipio) {
          const item = m.porCenario[c.id]
          const val = item?.disponivel && item.res ? Math.max(0, item.res.eadEvitado) : 0
          linha[m.municipio] = val
          soma += val
        }
        linha.total = soma
        return linha
      })
  }, [series.cenarios_p5, porMunicipio])

  const rotuloMetrica =
    metrica === "fisico"
      ? "Exposição Física (teto patrimonial sob a mancha)"
      : metrica === "operacional"
        ? "Perdas Operacionais (DaLA)"
        : "Residências (CNEFE + CEPAL)"

  return (
    <div className="space-y-2">
      {/* Faixa de contexto do Resumo */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#055071]/30 bg-[#055071]/10 px-3 py-1 text-xs font-bold text-[#055071]">
          <Waves size={13} />
          Visão Consolidada · 4 Municípios do Projeto BID/RS
        </span>
        <span
          className="rounded-full border px-3 py-1 text-xs font-bold text-white shadow-xs"
          style={{
            backgroundColor: cenarioMetaAtivo.cor,
            borderColor: cenarioMetaAtivo.cor,
          }}
        >
          {cenarioMetaAtivo.codigo} · {cenarioMetaAtivo.nome}
        </span>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs">
          Recorte:{" "}
          <strong className="text-[#055071]">
            {usarPeriodoComum ? "Janela comum (1984–2026)" : "Série histórica completa de cada régua"}
          </strong>
        </span>
      </div>

      <Note type="info">
        <strong>Como ler o Resumo ({rotuloMetrica}).</strong> Como cada régua da ANA cobre um
        horizonte distinto (Porto Alegre/Eldorado 85 anos, Lajeado 71 anos e Rio Grande 43 anos), a
        comparação justa entre municípios usa o{" "}
        <strong>Dano Médio Anual Empírico (EAD, em R$/ano)</strong> sobre os limiares ativos
        calibrados ({porMunicipio.map((m) => `${m.municipio}: ${fmtM(m.limiarAtivo)}`).join(" · ")}
        ). Todos os 4 municípios usam exposição e perdas diretamente das curvas por cota (IPH/UFRGS e
        CIEX/FURG), sem curva CLIMADA. Em Rio Grande, o Relatório P5 simulou apenas{" "}
        <strong>Cen-4</strong> e <strong>Cen-5</strong>.
      </Note>

      {/* ═══ 4 KPIs CONSOLIDADOS (4 MUNICÍPIOS) ═══ */}
      <section className="my-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="hover-lift rounded-2xl border border-[#055071] bg-gradient-to-br from-[#055071] to-[#0a6e9a] p-4 text-white shadow-xs">
          <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-sky-100 uppercase">
            <span>EAD Base · 4 Municípios (Cen-0)</span>
            <Layers size={14} />
          </div>
          <div className="mt-2 text-2xl font-black tabular-nums">
            {fmtBRL(consolidado.eadBase)}
            <span className="text-xs font-bold text-sky-200"> /ano</span>
          </div>
          <div className="mt-1 text-[11px] text-sky-100/90">
            <strong>{consolidado.nEventosBase}</strong> cheias históricas analisadas no conjunto
          </div>
        </div>

        <div className="hover-lift rounded-2xl border border-[#b3cdd8]/70 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-500 uppercase">
            <span>EAD Residual · {cenarioMetaAtivo.codigo}</span>
            <Droplets size={14} className="text-[#0a6e9a]" />
          </div>
          <div className="mt-2 text-2xl font-black tabular-nums text-slate-900">
            {fmtBRL(consolidado.eadInt)}
            <span className="text-xs font-bold text-slate-400"> /ano</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            <strong>{consolidado.nEventosEvitados}</strong> de {consolidado.nEventosBase} cheias
            totalmente evitadas
          </div>
        </div>

        <div className="hover-lift rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-emerald-800 uppercase">
            <span>EAD Evitado · 4 Municípios</span>
            <ShieldCheck size={15} className="text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black tabular-nums text-emerald-700">
              {fmtBRL(Math.max(0, consolidado.eadEvitado))}
              <span className="text-xs font-bold text-emerald-700/75"> /ano</span>
            </span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800 tabular-nums">
              {fmtPct(consolidado.pctEad)}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-900/80">
            Acumulado evitado no histórico:{" "}
            <strong>{fmtBRL(Math.max(0, consolidado.acumEvitado))}</strong>
          </div>
        </div>

        <div className="hover-lift rounded-2xl border border-[#b3cdd8]/70 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-500 uppercase">
            <span>Maior Ganho em {cenarioMetaAtivo.codigo}</span>
            <Award size={15} className="text-amber-600" />
          </div>
          <div className="mt-2 text-xl font-black text-[#055071]">
            {consolidado.destaque && consolidado.destaque.ativo.eadEvitado > 0
              ? consolidado.destaque.municipio
              : "Sem redução (Cen-0)"}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {consolidado.destaque && consolidado.destaque.ativo.eadEvitado > 0 ? (
              <>
                Evita{" "}
                <strong className="text-emerald-700">
                  {fmtBRL(consolidado.destaque.ativo.eadEvitado)}/ano
                </strong>{" "}
                ({fmtPct(consolidado.destaque.ativo.pctEvitadoTotal)})
              </>
            ) : (
              "Selecione Cen-1 a Cen-5 na barra acima"
            )}
          </div>
        </div>
      </section>

      {/* ═══ SEÇÃO 1: CARDS DOS 4 MUNICÍPIOS (CLICÁVEIS) ═══ */}
      <Section
        id="resumo-municipios"
        num="1"
        title={`Desempenho por Município sob ${cenarioMetaAtivo.codigo} (${cenarioMetaAtivo.nome})`}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {porMunicipio.map((m) => {
            const pct = m.ativo.pctEvitadoTotal ?? 0
            return (
              <button
                key={m.municipio}
                onClick={() => onSelecionarMunicipio(m.municipio)}
                className="group hover-lift flex flex-col justify-between rounded-2xl border border-[#b3cdd8]/80 bg-white p-4 text-left shadow-xs transition hover:border-[#055071]"
              >
                <div>
                  {/* Topo do cartão */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: COR_MUN[m.municipio] }}
                        />
                        <h3 className="text-sm font-black text-[#055071]">{m.municipio}</h3>
                      </div>
                      <p
                        className="mt-0.5 text-[11px] text-slate-500"
                        title={m.justificativaLimiar}
                      >
                        {m.periodo[0]}–{m.periodo[1]} ({m.anos}a) · Limiar ≥ {fmtM(m.limiarAtivo)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-slate-200 bg-[#f0f7fa] px-2 py-0.5 text-[9px] font-black text-[#055071]">
                      {FONTE_CURVA[m.municipio]}
                    </span>
                  </div>

                  {/* Destaque de EAD Evitado */}
                  <div className="mt-3 rounded-xl border border-slate-100 bg-[#f0f7fa]/60 p-3">
                    <div className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                      {m.cenarioDisponivel
                        ? `EAD Evitado (${cenarioMetaAtivo.codigo})`
                        : `${cenarioMetaAtivo.codigo} não simulado no P5`}
                    </div>
                    {m.cenarioDisponivel ? (
                      <>
                        <div className="mt-1 flex items-baseline justify-between gap-2">
                          <span className="text-lg font-black tabular-nums text-emerald-700">
                            {m.ativo.eadEvitado > 0
                              ? `−${fmtBRL(m.ativo.eadEvitado)}/ano`
                              : "R$ 0/ano"}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800 tabular-nums">
                            {fmtPct(m.ativo.pctEvitadoTotal)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.min(100, Math.max(0, pct * 100))}%`,
                              backgroundColor: COR_MUN[m.municipio],
                            }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="mt-1 text-xs font-semibold text-slate-500">
                        EAD base: {fmtBRL(m.ativo.eadBase)}/ano (veja Cen-4 ou Cen-5)
                      </div>
                    )}
                  </div>

                  {/* Métricas secundárias */}
                  <div className="mt-3 space-y-1 text-[11px] text-slate-600 tabular-nums">
                    <div className="flex justify-between">
                      <span>EAD Base (Cen-0):</span>
                      <strong className="text-slate-800">{fmtBRL(m.ativo.eadBase)}/ano</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Acumulado Base:</span>
                      <strong className="text-slate-800">{fmtBRL(m.ativo.danoTotalBase)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Cheias evitadas:</span>
                      <strong className="text-emerald-700">
                        {m.ativo.nEventosEvitados} / {m.ativo.nEventosBase}
                      </strong>
                    </div>
                    {m.melhorCenario && (
                      <div className="flex justify-between pt-1 border-t border-slate-100">
                        <span>Melhor cenário P5:</span>
                        <strong style={{ color: m.melhorCenario.meta.cor }}>
                          {m.melhorCenario.meta.codigo} ({fmtPct(m.melhorCenario.res.pctEvitadoTotal)})
                        </strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-end gap-1 pt-2 text-[11px] font-black text-[#055071] group-hover:translate-x-0.5 transition">
                  Abrir detalhamento <ArrowRight size={13} />
                </div>
              </button>
            )
          })}
        </div>
      </Section>

      {/* ═══ SEÇÃO 2: GRÁFICOS CONSOLIDADOS ═══ */}
      <Section
        id="resumo-graficos"
        num="2"
        title="Comparativo Consolidado — Efeito das Intervenções na Bacia"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Esquerda: EAD Base vs EAD Intervenção por município */}
          <div className="rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs lg:col-span-6">
            <h3 className="text-xs font-black tracking-wider text-[#055071] uppercase">
              EAD Base (Cen-0) vs Residual ({cenarioMetaAtivo.codigo}) por Município
            </h3>
            <p className="mb-3 text-xs text-slate-500">
              Dano médio anual empírico (R$/ano) antes e depois da intervenção selecionada.
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosEadPorMun} margin={{ top: 10, right: 16, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="municipio" tick={{ fontSize: 11, fill: "#475569" }} />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#475569" }}
                    tickFormatter={fmtCompactoEixo}
                    width={78}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: "#b3cdd8", fontSize: 12 }}
                    formatter={(val, name) => [`${fmtBRL(Number(val))}/ano`, String(name)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="eadBase"
                    name="EAD Base (Cen-0)"
                    fill="#055071"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    dataKey="eadInt"
                    name={`EAD com ${cenarioMetaAtivo.codigo}`}
                    fill="#15803d"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Direita: EAD Evitado Total empilhado por município para cada cenário P5 */}
          <div className="rounded-2xl border border-[#b3cdd8]/80 bg-white p-5 shadow-xs lg:col-span-6">
            <h3 className="text-xs font-black tracking-wider text-[#055071] uppercase">
              EAD Evitado Total por Cenário P5 (Composição por Município)
            </h3>
            <p className="mb-3 text-xs text-slate-500">
              Mostra a complementaridade geográfica das obras: barragens (Lajeado), dragagem (POA/Eldorado) e canal (Rio Grande).
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dadosPorCenarioP5}
                  margin={{ top: 10, right: 16, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="codigo" tick={{ fontSize: 11, fill: "#475569", fontWeight: 700 }} />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#475569" }}
                    tickFormatter={fmtCompactoEixo}
                    width={78}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: "#b3cdd8", fontSize: 12 }}
                    formatter={(val, name) => [`${fmtBRL(Number(val))}/ano`, String(name)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {MUNICIPIOS_LISTA.map(({ nome }) => (
                    <Bar
                      key={nome}
                      dataKey={nome}
                      stackId="evitado"
                      fill={COR_MUN[nome]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </Section>

      {/* ═══ SEÇÃO 3: MATRIZ EXECUTIVA CENÁRIOS P5 × 4 MUNICÍPIOS ═══ */}
      <Section
        id="resumo-matriz"
        num="3"
        title="Matriz Executiva — EAD Evitado (R$/ano e %) por Cenário P5 e Município"
      >
        <div className="overflow-hidden rounded-2xl border border-[#b3cdd8]/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#b3cdd8]/70 bg-[#055071] text-[10px] font-black tracking-wider text-white uppercase">
                  <th className="px-4 py-3">Cenário P5</th>
                  {MUNICIPIOS_LISTA.map(({ nome }) => (
                    <th key={nome} className="px-3.5 py-3 text-right">
                      {nome}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Total (4 mun.)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {series.cenarios_p5.map((c) => {
                  const ativo = cenIdEfetivo === c.id
                  const ehBase = c.id === "cen0"
                  const somaTotal = porMunicipio.reduce((acc, m) => {
                    const item = m.porCenario[c.id]
                    if (!item?.disponivel || !item.res) return acc
                    return acc + (ehBase ? item.res.eadBase : Math.max(0, item.res.eadEvitado))
                  }, 0)
                  const somaBase = porMunicipio.reduce((acc, m) => acc + m.ativo.eadBase, 0)

                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelecionarCenario(c.id)}
                      className={`cursor-pointer transition ${
                        ativo ? "bg-[#f0f7fa] font-semibold" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="font-black" style={{ color: c.cor }}>
                          {c.codigo}
                        </span>
                        <span className="ml-1.5 text-slate-700 font-semibold">{c.nome}</span>
                      </td>
                      {porMunicipio.map((m) => {
                        const item = m.porCenario[c.id]
                        if (!item?.disponivel || !item.res) {
                          return (
                            <td
                              key={m.municipio}
                              className="px-3.5 py-2.5 text-right text-[11px] text-slate-400"
                            >
                              —
                            </td>
                          )
                        }
                        if (ehBase) {
                          return (
                            <td
                              key={m.municipio}
                              className="px-3.5 py-2.5 text-right tabular-nums text-slate-700 font-bold"
                            >
                              {fmtBRL(item.res.eadBase)}/ano
                            </td>
                          )
                        }
                        return (
                          <td
                            key={m.municipio}
                            className="px-3.5 py-2.5 text-right tabular-nums"
                          >
                            <div className="font-black text-emerald-700">
                              {item.res.eadEvitado > 0
                                ? `−${fmtBRL(item.res.eadEvitado)}/ano`
                                : "R$ 0"}
                            </div>
                            <div className="text-[10px] font-bold text-slate-500">
                              {fmtPct(item.res.pctEvitadoTotal)}
                            </div>
                          </td>
                        )
                      })}
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {ehBase ? (
                          <strong className="text-[#055071]">{fmtBRL(somaTotal)}/ano</strong>
                        ) : (
                          <>
                            <div className="font-black text-[#055071]">
                              −{fmtBRL(somaTotal)}/ano
                            </div>
                            <div className="text-[10px] font-black text-emerald-700">
                              {fmtPct(somaBase > 0 ? somaTotal / somaBase : null)}
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <TrendingDown size={13} className="text-[#055071]" />
              Clique em uma linha para ativar o cenário ou em um cartão acima para abrir a série histórica do município.
            </span>
            <span>Cen-0 mostra o EAD Base; Cen-1 a Cen-5 mostram o EAD Evitado.</span>
          </div>
        </div>
      </Section>
    </div>
  )
}
