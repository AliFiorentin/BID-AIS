"use client"

import type { ResidenciasResumo } from "@/lib/residencias"
import { Section, DataTable, Note } from "./ui"
import { GraficoDoisEixos } from "./GraficosDanos"
import { fmtBRL, fmtCompacto, fmtN } from "./helpers"

/** Residências na visão por cota: domicílios atingidos e dano pela CEPAL em cada nível do rio. */
export function ResidenciasCota({
  municipio,
  cota,
  num,
  resumo,
  carregando,
}: {
  municipio: string
  cota: string
  num: string
  resumo: ResidenciasResumo | undefined
  carregando: boolean
}) {
  const secao = (children: React.ReactNode) => (
    <Section id="c-residencias" num={num} title="Residências">
      {children}
    </Section>
  )
  if (carregando || !resumo)
    return secao(
      <p className="text-sm text-slate-500">
        {carregando
          ? "Carregando dados de residências…"
          : "Dados de residências indisponíveis."}
      </p>
    )

  const { valores, por_cota, sem_dado } = resumo.cotas
  const cotas = valores.map((v) => v.toFixed(2))
  const achada = cotas.indexOf(parseFloat(cota).toFixed(2))
  const idx = achada >= 0 ? achada : cotas.length - 1
  const atual = por_cota[idx]

  return secao(
    <>
      <p>
        Domicílios particulares (CNEFE, Censo 2022) sob água em cada cota e o
        dano pelo valor médio da CEPAL. Destaque: cota {cotas[idx]} m.
      </p>
      <div className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          [
            "Domicílios atingidos",
            `${fmtN(atual.domicilios)} de ${fmtN(resumo.total.domicilios)}`,
          ],
          ["Apartamentos", fmtN(atual.apartamentos)],
          ["Dano estimado (CEPAL)", fmtBRL(atual.dano_brl)],
        ].map(([rotulo, v]) => (
          <div
            key={rotulo}
            className="rounded-2xl border border-white/80 bg-white/90 px-4 py-3.5 shadow-xs"
          >
            <p className="text-[11px] font-black tracking-wider text-[#2f6a83] uppercase">
              {rotulo}
            </p>
            <p className="text-xl leading-tight font-black text-slate-800">
              {v}
            </p>
          </div>
        ))}
      </div>

      <GraficoDoisEixos
        titulo="Domicílios atingidos e dano por cota"
        categorias={cotas}
        esquerda={{
          titulo: "Domicílios atingidos",
          fmtDica: fmtN,
          fmt: fmtCompacto,
          inteiros: true,
        }}
        direita={{
          titulo: "Dano (R$, CEPAL)",
          fmtDica: fmtBRL,
          fmt: fmtCompacto,
          inteiros: true,
        }}
        linhas={[
          {
            nome: "Domicílios atingidos",
            cor: "#1E7FC0",
            valores: por_cota.map((r) => r.domicilios),
            detalhes: por_cota.map(
              (r) =>
                `${fmtN(r.casas_outros)} casas e outros, ${fmtN(r.apartamentos)} apartamentos`
            ),
          },
        ]}
        barras={[
          {
            nome: "Dano residencial",
            cor: "#eb6834",
            valores: por_cota.map((r) => r.dano_brl),
          },
        ]}
      />

      <DataTable
        destaque={idx}
        rows={[
          [
            "Cota (m)",
            "Domicílios",
            "Casas e outros",
            "Apartamentos",
            "Dano (CEPAL)",
          ],
          ...por_cota.map((r, i) => [
            <span key="c" className="font-bold">
              {cotas[i]}
            </span>,
            fmtN(r.domicilios),
            fmtN(r.casas_outros),
            fmtN(r.apartamentos),
            fmtBRL(r.dano_brl),
          ]),
        ]}
      />
      <Note type="info">
        O dano é proporcional ao número de domicílios. Extrapolação: a
        intensidade média do dano de maio/2024 aplicada a cada cota; em cotas
        baixas tende a superestimar. Não somar com o valor exposto dos demais
        setores.
        {sem_dado > 0 &&
          ` ${fmtN(sem_dado)} domicílios estão fora da grade de cotas e não entram na contagem.`}
        {municipio === "Porto Alegre" &&
          " A série por cota de Porto Alegre supõe o sistema de proteção operante."}
      </Note>
    </>
  )
}
