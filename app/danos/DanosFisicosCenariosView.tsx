"use client"

import React from "react"
import Link from "next/link"
import {
  Building2,
  GraduationCap,
  HeartPulse,
  Waves,
  AlertTriangle,
} from "lucide-react"
import type { DanosCtx } from "./ctx"
import { Section, SubTitle, DataTable, Note } from "./ui"
import { fmtBRL, fmtN, MUN_COLORS, MUN_CARD_COLORS } from "./helpers"
import { CENARIO_FISICO_LABELS } from "./ctx"
import { IntervencoesFisicos } from "./IntervencoesFisicos"
import { ResidenciasSecao } from "./ResidenciasSecao"

export function DanosFisicosCenariosView({ ctx }: { ctx: DanosCtx }) {
  const { dadosFisicosCenarios, munClimadaAtivo, cenariosFisicosDisponiveis } =
    ctx

  // Todos os cenários do município, sem seleção; municípios são comparados em /danos.
  const cenarios = cenariosFisicosDisponiveis.flatMap((cen) => {
    const d = dadosFisicosCenarios[munClimadaAtivo]?.[cen]
    return d ? [{ cen, d }] : []
  })

  if (cenarios.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Nenhum cenário físico disponível para {munClimadaAtivo}.
      </div>
    )
  }

  const temSimulacao = cenarios.some(({ cen }) => cen !== "cenario_ada")

  return (
    <>
      {/* ═══ 1. RESUMO DOS CENÁRIOS ═══ */}
      <Section
        id="resumo-cenarios"
        num="1"
        title="Resumo dos Cenários de Danos Físicos"
      >
        <Note type="info">
          <strong>O que representa este indicador:</strong> O valor exposto de
          reposição mede o custo integral para reconstruir e repor o patrimônio
          físico (edificações, maquinários, estoques e equipamentos públicos)
          localizado dentro da mancha de inundação de cada evento. É o limite
          superior (teto) do dano físico.
        </Note>

        {temSimulacao && (
          <div className="my-3 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 shadow-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">Aviso de Simulação Numérica:</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed">
                Os cenários de simulação vêm de{" "}
                <strong>modelagem computacional/simulação numérica</strong>,
                sujeita a incertezas de modelo e calibração hidrodinâmica. Para
                dados do evento histórico real observado em campo, use o{" "}
                <strong>Cenário ADA (Maio 2024)</strong>.
              </p>
            </div>
          </div>
        )}

        {munClimadaAtivo === "Porto Alegre" && (
          <div className="my-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 shadow-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">
                Colapso do Sistema de Proteção em Porto Alegre (Cenário ADA):
              </p>
              <p className="mt-1 leading-relaxed">
                Durante a enchente de maio de 2024, falhas nas comportas e
                estações de bombeamento inundaram o Centro Histórico, o 4º
                Distrito e o Aeroporto Salgado Filho, totalizando{" "}
                <strong>R$ 10,43 bilhões</strong> em patrimônio atingido (8.692
                empresas, 126 escolas e 821 estabelecimentos de saúde). Na
                simulação hidrodinâmica teórica de cota pura (onde os diques são
                considerados estanques), a exposição calculada era de apenas R$
                379 milhões (restrita à orla desprotegida e ilhas).
              </p>
            </div>
          </div>
        )}

        {/* Um cartão por cenário do município */}
        <SubTitle>Cenários em {munClimadaAtivo}</SubTitle>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cenarios.map(({ cen, d }) => {
            return (
              <div
                key={cen}
                className="hover-lift overflow-hidden rounded-2xl border border-[#b3cdd8]/70 bg-white shadow-xs"
              >
                <div
                  className="px-4 py-3 text-white"
                  style={{
                    backgroundColor:
                      MUN_CARD_COLORS[munClimadaAtivo] ?? "#055071",
                  }}
                >
                  <p className="text-[11px] font-black tracking-wider text-white/90 uppercase">
                    {CENARIO_FISICO_LABELS[cen] ?? cen}
                  </p>
                  <p className="mt-0.5 text-xl leading-tight font-black">
                    {fmtBRL(d.total)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-white/80">
                    {cen === "cenario_ada" ? "Evento observado" : "Simulação"}
                  </p>
                </div>
                <div className="space-y-1.5 p-3 text-[11px] text-slate-600">
                  <div className="flex justify-between border-b pb-1">
                    <span>Empresas</span>
                    <span className="font-bold text-slate-800">
                      {fmtBRL(d.empresas_valor_brl)}
                    </span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span>Educação</span>
                    <span className="font-bold text-slate-800">
                      {fmtBRL(d.educacao_valor_brl)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Saúde</span>
                    <span className="font-bold text-slate-800">
                      {fmtBRL(d.saude_valor_brl)}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Section>

      {/* ═══ 1A. RESIDÊNCIAS (não entra nos totais físicos acima) ═══ */}
      <ResidenciasSecao municipio={munClimadaAtivo} />

      {/* ═══ 2. DETALHE DE CADA CENÁRIO ═══ */}
      <Section
        id="detalhe-cenario"
        num="2"
        title={`Detalhamento por Cenário: ${munClimadaAtivo}`}
      >
        <p className="mb-4">
          Valores físicos expostos e quantitativo de equipamentos atingidos
          dentro da mancha de cada cenário.
        </p>

        {cenarios.map(({ cen, d }) => (
          <div key={cen} className="mb-8">
            <SubTitle>{CENARIO_FISICO_LABELS[cen] ?? cen}</SubTitle>

            {/* 4 Cards de KPI do Cenário */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="hover-lift rounded-2xl border border-[#055071] bg-gradient-to-br from-[#055071] to-[#0a6e9a] p-4 text-white shadow-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-white/80 uppercase">
                  <Waves size={13} strokeWidth={2.5} /> Total Exposto
                </div>
                <div className="mt-2 text-2xl font-black">
                  {fmtBRL(d.total)}
                </div>
                <div className="mt-1 text-[11px] text-white/70">
                  {fmtN(
                    d.empresas_atingidas +
                      d.educacao_atingidas +
                      d.saude_atingidas
                  )}{" "}
                  estabelecimentos atingidos
                </div>
              </div>

              <div className="hover-lift rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#055071] uppercase">
                  <Building2 size={13} strokeWidth={2.5} /> Empresas
                </div>
                <div className="mt-2 text-2xl font-black text-slate-800">
                  {fmtBRL(d.empresas_valor_brl)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  <strong>{fmtN(d.empresas_atingidas)}</strong> empresas
                  atingidas
                </div>
              </div>

              <div className="hover-lift rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2da8cc] uppercase">
                  <GraduationCap size={13} strokeWidth={2.5} /> Educação
                </div>
                <div className="mt-2 text-2xl font-black text-slate-800">
                  {fmtBRL(d.educacao_valor_brl)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  <strong>{fmtN(d.educacao_atingidas)}</strong> escolas
                  atingidas
                </div>
              </div>

              <div className="hover-lift rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#e35d4b] uppercase">
                  <HeartPulse size={13} strokeWidth={2.5} /> Saúde
                </div>
                <div className="mt-2 text-2xl font-black text-slate-800">
                  {fmtBRL(d.saude_valor_brl)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  <strong>{fmtN(d.saude_atingidas)}</strong> unidades de saúde
                </div>
              </div>
            </div>

            {/* Barra de composição */}
            <div className="rounded-2xl border border-[#b3cdd8]/70 bg-white p-5 shadow-xs">
              <SubTitle>Composição Setorial da Exposição</SubTitle>
              <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{
                    width: `${(d.empresas_valor_brl / d.total) * 100}%`,
                    backgroundColor: "#055071",
                  }}
                  title={`Empresas: ${fmtBRL(d.empresas_valor_brl)}`}
                />
                <div
                  style={{
                    width: `${(d.educacao_valor_brl / d.total) * 100}%`,
                    backgroundColor: "#2da8cc",
                  }}
                  title={`Educação: ${fmtBRL(d.educacao_valor_brl)}`}
                />
                <div
                  style={{
                    width: `${(d.saude_valor_brl / d.total) * 100}%`,
                    backgroundColor: "#e35d4b",
                  }}
                  title={`Saúde: ${fmtBRL(d.saude_valor_brl)}`}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[#055071]" />
                  <span>
                    Empresas: <strong>{fmtBRL(d.empresas_valor_brl)}</strong> (
                    {((d.empresas_valor_brl / d.total) * 100).toFixed(1)}
                    %)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[#2da8cc]" />
                  <span>
                    Educação: <strong>{fmtBRL(d.educacao_valor_brl)}</strong> (
                    {((d.educacao_valor_brl / d.total) * 100).toFixed(1)}
                    %)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[#e35d4b]" />
                  <span>
                    Saúde: <strong>{fmtBRL(d.saude_valor_brl)}</strong> (
                    {((d.saude_valor_brl / d.total) * 100).toFixed(1)}
                    %)
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </Section>

      {/* ═══ 3. INTERVENÇÕES E EXPOSIÇÃO FÍSICA EVITADA (RIO GRANDE) ═══ */}
      {munClimadaAtivo === "Rio Grande" && <IntervencoesFisicos />}

      {/* ═══ 4. TABELA COMPLETA DE CENÁRIOS ═══ */}
      <Section
        id="tabela-cenarios"
        num={munClimadaAtivo === "Rio Grande" ? "4" : "3"}
        title={`Tabela de Cenários Físicos: ${munClimadaAtivo}`}
      >
        <p className="mb-4">
          Cenários de inundação mapeados para {munClimadaAtivo}. A comparação
          entre municípios está na{" "}
          <Link
            href="/danos"
            className="font-bold underline underline-offset-2"
          >
            Visão Geral
          </Link>
          .
        </p>

        <DataTable
          rows={[
            [
              "Município",
              "Cenário",
              "Empresas",
              "Educação",
              "Saúde",
              "Total Exposto",
            ],
            ...[munClimadaAtivo].flatMap((mun) => {
              const cens = dadosFisicosCenarios[mun]
              if (!cens) return []
              const keys = Object.keys(cens)
              const dedupedKeys = keys.filter((k) => {
                if (k === "cenario_ada") return true
                if (
                  k.startsWith("cenario_") &&
                  keys.includes(k.replace("cenario_", "simulacao_"))
                )
                  return false
                if (
                  k === "climada_evento_2024" &&
                  keys.includes("simulacao_climada_evento_2024")
                )
                  return false
                if (
                  mun === "Rio Grande" &&
                  k === "simulacao_maio_2024" &&
                  keys.includes("simulacao_maio_2024_sem_intervencao")
                )
                  return false
                return true
              })
              const sortedKeys = dedupedKeys.sort((a, b) => {
                if (mun === "Rio Grande") {
                  const order = [
                    "cenario_ada",
                    "simulacao_maio_2024_sem_intervencao",
                    "simulacao_maio_2024_diques",
                    "simulacao_maio_2024_diques_barragens",
                    "simulacao_maio_2024_50",
                  ]
                  const ia = order.indexOf(a)
                  const ib = order.indexOf(b)
                  if (ia !== -1 && ib !== -1) return ia - ib
                  if (ia !== -1) return -1
                  if (ib !== -1) return 1
                }
                return a === "cenario_ada"
                  ? -1
                  : b === "cenario_ada"
                    ? 1
                    : a.localeCompare(b)
              })
              return sortedKeys.map((cenKey) => {
                const val = cens[cenKey]
                return [
                  <span key="m" className="flex items-center gap-1.5 font-bold">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: MUN_COLORS[mun] ?? "#055071" }}
                    />
                    {mun}
                  </span>,
                  CENARIO_FISICO_LABELS[cenKey] ?? cenKey,
                  `${fmtN(val.empresas_atingidas)} (${fmtBRL(val.empresas_valor_brl)})`,
                  `${fmtN(val.educacao_atingidas)} (${fmtBRL(val.educacao_valor_brl)})`,
                  `${fmtN(val.saude_atingidas)} (${fmtBRL(val.saude_valor_brl)})`,
                  <strong key="t" className="text-slate-900">
                    {fmtBRL(val.total)}
                  </strong>,
                ]
              })
            }),
          ]}
        />

        <Note type="info">
          Para ver a estimativa de fluxo econômico e serviços paralisados
          (metodologia DaLA/CEPAL), acesse a página de{" "}
          <Link
            href="/perdas-operacionais"
            className="font-bold underline underline-offset-2"
          >
            Perdas Operacionais
          </Link>
          .
        </Note>
      </Section>
    </>
  )
}
