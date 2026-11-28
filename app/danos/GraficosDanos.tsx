// Gráficos SVG (sem dependências) da página Danos Físicos: dois eixos, linhas e barras agrupadas.
import React from "react"
import { escalaAgradavel, fmtCompacto } from "./helpers"

const W = 680
const H = 264
const PL = 56 // margem esquerda (eixo)
const PR = 24
const PT = 22
const PB = 44 // margem inferior (rótulos)
const AREA_H = H - PT - PB
const AREA_W = W - PL - PR

export interface SerieGrafico {
  nome: string
  cor: string
  valores: number[]
  /** Texto extra da dica de cada ponto (ex.: o número absoluto). */
  detalhes?: string[]
}

function fmtCotaLabel(cat: string): string {
  const n = Number(cat)
  if (!Number.isFinite(n)) return cat
  return n.toFixed(2).replace(".", ",")
}

function Eixo({ max, fmt }: { max: number; fmt: (v: number) => string }) {
  const esc = escalaAgradavel(max)
  return (
    <>
      {esc.ticks.map((t) => {
        const y = PT + AREA_H - (t / esc.max) * AREA_H
        return (
          <g key={t}>
            <line
              x1={PL}
              x2={W - PR}
              y1={y}
              y2={y}
              stroke="#e2eef3"
              strokeWidth={t === 0 ? 1.25 : 0.75}
            />
            <text
              x={PL - 6}
              y={y + 3}
              textAnchor="end"
              fontSize={11}
              fill="#64748b"
            >
              {fmt(t)}
            </text>
          </g>
        )
      })}
    </>
  )
}

function Legenda({ series }: { series: SerieGrafico[] }) {
  return (
    <div className="mt-2 flex flex-wrap justify-center gap-4">
      {series.map((s) => (
        <span
          key={s.nome}
          className="flex items-center gap-1.5 text-[11px] text-slate-600"
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: s.cor }}
          />
          {s.nome}
        </span>
      ))}
    </div>
  )
}

function Moldura({
  titulo,
  children,
}: {
  titulo: string
  children: React.ReactNode
}) {
  return (
    <figure className="hover-lift apple-interactive mt-3 rounded-2xl border border-white/80 bg-white/90 p-5 shadow-xs backdrop-blur-md transition-all">
      <figcaption className="mb-2 text-[11px] font-black tracking-wide text-[#055071] uppercase">
        {titulo}
      </figcaption>
      {children}
    </figure>
  )
}

/** Eixo com 4 intervalos fixos, para os dois lados dividirem as mesmas linhas de grade. */
function escalaQuatro(maxValor: number) {
  const bruto = maxValor > 0 ? maxValor / 4 : 0.25
  const mag = 10 ** Math.floor(Math.log10(bruto))
  // passos mais finos que os do eixo único: com só 4 intervalos, pular de 1 para 2
  // deixaria metade da altura vazia
  const passo =
    ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] as const)
      .map((m) => m * mag)
      .find((p) => p >= bruto) ?? 10 * mag
  return { max: passo * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * passo) }
}

/** Contagens e reais: passo nunca fracionário (sem "2,5 escolas" no eixo). */
function escalaQuatroInteira(maxValor: number) {
  const base = escalaQuatro(Math.max(maxValor, 4))
  const passo = base.ticks[1]
  if (Number.isInteger(passo)) return base
  const acima = Math.ceil(passo)
  return { max: acima * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * acima) }
}

export interface EixoDuplo {
  titulo: string
  fmt: (v: number) => string
  /** Contagens ou reais: marcas inteiras. */
  inteiros?: boolean
  /** Valor na dica, quando a forma curta do eixo arredonda demais. */
  fmtDica?: (v: number) => string
}

/**
 * Atingidos em linhas (eixo esquerdo) e valor em barras (eixo direito), por cota.
 * Várias séries de barras são empilhadas. As escalas são independentes: a altura de uma
 * linha em relação às barras não tem significado, só a leitura de cada eixo.
 */
export function GraficoDoisEixos({
  titulo,
  categorias,
  barras,
  linhas,
  esquerda,
  direita,
}: {
  titulo: string
  categorias: string[]
  barras: SerieGrafico[]
  linhas: SerieGrafico[]
  esquerda: EixoDuplo
  direita: EixoDuplo
}) {
  const alt = 290
  const topo = 36
  const margemDir = 62
  const areaAlt = alt - topo - PB
  const areaLarg = W - PL - margemDir
  const escala = (eixo: EixoDuplo, max: number) =>
    eixo.inteiros ? escalaQuatroInteira(max) : escalaQuatro(max)
  const totais = categorias.map((_, i) =>
    barras.reduce((s, x) => s + x.valores[i], 0)
  )
  const escDir = escala(direita, Math.max(...totais, 0))
  const escEsq = escala(
    esquerda,
    Math.max(...linhas.flatMap((s) => s.valores), 0)
  )
  const passo = areaLarg / categorias.length
  const larg = Math.min(passo * 0.62, 48)
  const cx = (i: number) => PL + passo * i + passo / 2
  const y = (v: number, max: number) => topo + areaAlt - (v / max) * areaAlt
  const muitos = categorias.length > 10
  const dica = (i: number) =>
    [
      `Cota ${fmtCotaLabel(categorias[i])} m`,
      ...[
        ...linhas.map((s) => [s, esquerda] as const),
        ...barras.map((s) => [s, direita] as const),
      ].map(
        ([s, eixo]) =>
          `${s.nome}: ${(eixo.fmtDica ?? eixo.fmt)(s.valores[i])}${s.detalhes?.[i] ? ` · ${s.detalhes[i]}` : ""}`
      ),
    ].join("\n")

  return (
    <Moldura titulo={titulo}>
      <svg
        viewBox={`0 0 ${W} ${alt}`}
        className="w-full"
        role="img"
        aria-label={titulo}
      >
        <text x={4} y={14} fontSize={10.5} fontWeight={700} fill="#475569">
          {esquerda.titulo}
        </text>
        <text
          x={W - 4}
          y={14}
          textAnchor="end"
          fontSize={10.5}
          fontWeight={700}
          fill="#475569"
        >
          {direita.titulo}
        </text>
        {escEsq.ticks.map((t, k) => {
          const yy = y(t, escEsq.max)
          return (
            <g key={k}>
              <line
                x1={PL}
                x2={W - margemDir}
                y1={yy}
                y2={yy}
                stroke="#e2eef3"
                strokeWidth={k === 0 ? 1.25 : 0.75}
              />
              <text
                x={PL - 6}
                y={yy + 3}
                textAnchor="end"
                fontSize={11}
                fill="#64748b"
              >
                {esquerda.fmt(t)}
              </text>
              <text
                x={W - margemDir + 6}
                y={yy + 3}
                textAnchor="start"
                fontSize={11}
                fill="#64748b"
              >
                {direita.fmt(escDir.ticks[k])}
              </text>
            </g>
          )
        })}
        {categorias.map((cat, i) => {
          let acima = 0
          return (
            <g key={cat}>
              {barras.map((s) => {
                const h = (s.valores[i] / escDir.max) * areaAlt
                const yy = topo + areaAlt - acima - h
                acima += h
                return (
                  <rect
                    key={s.nome}
                    x={cx(i) - larg / 2}
                    y={yy}
                    width={larg}
                    height={Math.max(h, 0)}
                    fill={s.cor}
                    fillOpacity={0.4}
                  />
                )
              })}
              {(!muitos ||
                (i % 2 === 0 && i < categorias.length - 2) ||
                i === categorias.length - 1) && (
                <text
                  x={cx(i)}
                  y={alt - PB + 16}
                  textAnchor="middle"
                  fontSize={muitos ? 9 : 10.5}
                  fontWeight={700}
                  fill="#475569"
                >
                  {fmtCotaLabel(cat)}
                  {muitos ? "" : " m"}
                </text>
              )}
            </g>
          )
        })}
        {linhas.map((s) => {
          const pontos = s.valores
            .map((v, i) => `${cx(i)},${y(v, escEsq.max)}`)
            .join(" ")
          return (
            <g key={s.nome}>
              {/* contorno branco: a linha continua legível sobre as barras */}
              <polyline
                fill="none"
                stroke="#fff"
                strokeWidth={5}
                strokeLinejoin="round"
                points={pontos}
              />
              <polyline
                fill="none"
                stroke={s.cor}
                strokeWidth={2.25}
                strokeLinejoin="round"
                points={pontos}
              />
              {s.valores.map((v, i) => (
                <circle
                  key={i}
                  cx={cx(i)}
                  cy={y(v, escEsq.max)}
                  r={3.5}
                  fill={s.cor}
                  stroke="#fff"
                  strokeWidth={1}
                />
              ))}
            </g>
          )
        })}
        {/* faixa inteira de cada cota como alvo da dica */}
        {categorias.map((cat, i) => (
          <rect
            key={cat}
            x={PL + passo * i}
            y={topo}
            width={passo}
            height={areaAlt}
            fill="transparent"
          >
            <title>{dica(i)}</title>
          </rect>
        ))}
      </svg>
      <div className="mt-2 flex flex-col items-center gap-1.5">
        {(
          [
            ["Linhas · eixo esquerdo", linhas, "h-0.5 w-4"],
            [
              "Barras · eixo direito",
              barras,
              "h-2.5 w-2.5 rounded-sm opacity-50",
            ],
          ] as const
        ).map(([grupo, series, marca]) => (
          <div
            key={grupo}
            className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600"
          >
            <span className="font-bold">{grupo}:</span>
            {series.map((s) => (
              <span key={s.nome} className="flex items-center gap-1.5">
                <span
                  className={`inline-block ${marca}`}
                  style={{ backgroundColor: s.cor }}
                />
                {s.nome}
              </span>
            ))}
          </div>
        ))}
      </div>
    </Moldura>
  )
}

/**
 * Linhas em percentual (eixo até 100%): uma por série ao longo das categorias (cotas),
 * com escala dinâmica e anticolisão nos rótulos finais.
 */
export function GraficoLinhas({
  titulo,
  categorias,
  series,
}: {
  titulo: string
  categorias: string[]
  series: SerieGrafico[]
}) {
  const maxVal = Math.max(...series.flatMap((s) => s.valores), 1)
  const escBruta = escalaAgradavel(Math.min(maxVal, 100))
  const maxEixo = Math.min(escBruta.max, 100)
  const px = (i: number) =>
    PL + 20 + (i * (AREA_W - 68)) / Math.max(categorias.length - 1, 1)
  const py = (v: number) =>
    PT + AREA_H - (Math.min(v, maxEixo) / maxEixo) * AREA_H
  const muitos = categorias.length > 10
  const fmtEixoPct = (v: number) =>
    maxEixo < 10
      ? `${v.toFixed(1).replace(/\.0$/, "").replace(".", ",")}%`
      : `${v.toFixed(0)}%`
  const fmtValorPct = (v: number) =>
    v > 0 && v < 10 ? `${v.toFixed(1).replace(".", ",")}%` : `${v.toFixed(0)}%`

  // Anticolisão vertical para os rótulos à direita da última cota
  const finais = series
    .map((s, idx) => {
      const v = s.valores[s.valores.length - 1] ?? 0
      return { idx, y: py(v) + 4 }
    })
    .sort((a, b) => a.y - b.y)
  const minSep = 11
  for (let k = 1; k < finais.length; k++) {
    if (finais[k].y - finais[k - 1].y < minSep) {
      finais[k].y = finais[k - 1].y + minSep
    }
  }
  const yMaxLabel = PT + AREA_H + 4
  if (finais.length > 0 && finais[finais.length - 1].y > yMaxLabel) {
    finais[finais.length - 1].y = yMaxLabel
    for (let k = finais.length - 2; k >= 0; k--) {
      if (finais[k + 1].y - finais[k].y < minSep) {
        finais[k].y = finais[k + 1].y - minSep
      }
    }
  }
  const yFinalPorSerie: Record<number, number> = {}
  finais.forEach((f) => {
    yFinalPorSerie[f.idx] = f.y
  })

  return (
    <Moldura titulo={titulo}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={titulo}
      >
        <Eixo max={maxEixo} fmt={fmtEixoPct} />
        {categorias.map((cat, i) =>
          !muitos ||
          (i % 2 === 0 && i < categorias.length - 2) ||
          i === categorias.length - 1 ? (
            <text
              key={cat}
              x={px(i)}
              y={H - PB + 16}
              textAnchor="middle"
              fontSize={muitos ? 9 : 10.5}
              fontWeight={700}
              fill="#475569"
            >
              {fmtCotaLabel(cat)}
              {muitos ? "" : " m"}
            </text>
          ) : null
        )}
        {series.map((s, idx) => {
          const vFinal = s.valores[s.valores.length - 1] ?? 0
          return (
            <g key={s.nome}>
              <polyline
                fill="none"
                stroke={s.cor}
                strokeWidth={2.25}
                strokeLinejoin="round"
                points={s.valores.map((v, i) => `${px(i)},${py(v)}`).join(" ")}
              />
              {s.valores.map((v, i) => (
                <circle key={i} cx={px(i)} cy={py(v)} r={3} fill={s.cor}>
                  <title>{`${s.nome}, cota ${fmtCotaLabel(categorias[i])} m: ${v.toFixed(1).replace(".", ",")}%${s.detalhes?.[i] ? ` · ${s.detalhes[i]}` : ""}`}</title>
                </circle>
              ))}
              <text
                x={px(s.valores.length - 1) + 8}
                y={yFinalPorSerie[idx] ?? py(vFinal) + 4}
                textAnchor="start"
                fontSize={11}
                fontWeight={700}
                fill={s.cor}
              >
                {fmtValorPct(vFinal)}
              </text>
            </g>
          )
        })}
      </svg>
      <Legenda series={series} />
    </Moldura>
  )
}

/** Barras agrupadas: por categoria (evento), uma barra por série (variante). */
export function GraficoBarrasAgrupadas({
  titulo,
  categorias,
  series,
  fmt = fmtCompacto,
}: {
  titulo: string
  categorias: string[]
  series: SerieGrafico[]
  fmt?: (v: number) => string
}) {
  const max = Math.max(...series.flatMap((s) => s.valores), 1)
  const esc = escalaAgradavel(max)
  const passo = AREA_W / categorias.length
  const grupo = Math.min(passo * 0.78, 190)
  const larg = grupo / series.length - 4
  return (
    <Moldura titulo={titulo}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={titulo}
      >
        <Eixo max={max} fmt={fmt} />
        {categorias.map((cat, i) => {
          const x0 = PL + passo * i + (passo - grupo) / 2
          return (
            <g key={cat}>
              {series.map((s, k) => {
                const h = (s.valores[i] / esc.max) * AREA_H
                const x = x0 + k * (larg + 4)
                const y = PT + AREA_H - h
                return (
                  <g key={s.nome}>
                    <rect
                      x={x}
                      y={y}
                      width={larg}
                      height={Math.max(h, 0)}
                      fill={s.cor}
                      rx={2}
                    >
                      <title>{`${s.nome}, ${cat}: ${fmt(s.valores[i])}`}</title>
                    </rect>
                    <text
                      x={x + larg / 2}
                      y={y - 4}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill={s.cor}
                    >
                      {fmt(s.valores[i])}
                    </text>
                  </g>
                )
              })}
              <text
                x={x0 + grupo / 2}
                y={H - PB + 16}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fill="#475569"
              >
                {cat}
              </text>
            </g>
          )
        })}
      </svg>
      <Legenda series={series} />
    </Moldura>
  )
}
