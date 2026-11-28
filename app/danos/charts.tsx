"use client"

import type { CenarioDanos, SetorResultado, CotaSetor } from "./types"
import {
  COMP_COLORS,
  SETOR_COLORS,
  escalaAgradavel,
  fmtCompacto,
} from "./helpers"

// ─── Gráficos SVG — Danos Operacionais ──────────────────────────────────────────

export function CompositionBar({ v }: { v: CenarioDanos }) {
  const comps = [
    { value: v.empresas_vab, color: COMP_COLORS.empresas },
    {
      value: v.educacao_perdas + v.educacao_custo_adicional,
      color: COMP_COLORS.educacao,
    },
    { value: v.saude_producao, color: COMP_COLORS.saude },
    { value: v.agricultura_perdas, color: COMP_COLORS.agricultura },
  ].filter((c) => c.value > 0)
  const total = comps.reduce((s, c) => s + c.value, 0)
  return (
    <div
      className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
      role="img"
      aria-label="Composição das perdas por componente"
    >
      {comps.map((c, i) => (
        <div
          key={i}
          style={{
            width: `${(c.value / (total || 1)) * 100}%`,
            minWidth: 2,
            backgroundColor: c.color,
          }}
        />
      ))}
    </div>
  )
}

// ─── Gráficos SVG — CLIMADA ──────────────────────────────────────────────────────

export function CompositionBarClimada({
  atual,
  setores,
}: {
  atual: Record<string, SetorResultado>
  setores: string[]
}) {
  const total =
    setores.reduce((s, k) => s + atual[k].dano_fisico_total_brl, 0) || 1
  return (
    <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
      {setores.map((s) => (
        <div
          key={s}
          style={{
            width: `${(atual[s].dano_fisico_total_brl / total) * 100}%`,
            backgroundColor: SETOR_COLORS[s],
          }}
        />
      ))}
    </div>
  )
}

export function RpBarChart({
  rpsDisponiveis,
  resultados,
  setores,
  maxTotal,
  rpAtivo,
}: {
  rpsDisponiveis: string[]
  resultados: Record<string, Record<string, SetorResultado>>
  setores: string[]
  maxTotal: number
  rpAtivo: string
}) {
  const barW = 56
  const gap = 14
  const chartH = 150
  const pT = 16
  const pL = 54
  const pB = 24
  const W = pL + rpsDisponiveis.length * (barW + gap) - gap + 10
  const esc = escalaAgradavel(maxTotal)

  return (
    <svg
      viewBox={`0 0 ${W} ${pT + chartH + pB}`}
      className="w-full overflow-visible"
    >
      {esc.ticks.map((val, i) => {
        const y = pT + chartH - (val / esc.max) * chartH
        return (
          <g key={i}>
            <line
              x1={pL - 4}
              y1={y}
              x2={W}
              y2={y}
              stroke="#e2eef3"
              strokeWidth={i === 0 ? 1.5 : 0.75}
            />
            <text
              x={pL - 8}
              y={y + 3}
              textAnchor="end"
              fontSize="8"
              fill="#6b7280"
            >
              {fmtCompacto(val)}
            </text>
          </g>
        )
      })}
      {rpsDisponiveis.map((r, i) => {
        const d = resultados[r]
        const x = pL + i * (barW + gap)
        let yTop = pT + chartH
        const segs = setores.map((s) => {
          const h = Math.max(
            (d[s].dano_fisico_total_brl / esc.max) * chartH,
            d[s].dano_fisico_total_brl > 0 ? 1 : 0
          )
          yTop -= h
          return { s, y: yTop, h }
        })
        const total = setores.reduce(
          (sum, k) => sum + d[k].dano_fisico_total_brl,
          0
        )
        return (
          <g key={r} opacity={r === rpAtivo ? 1 : 0.55}>
            {segs.map(({ s, y, h }) => (
              <rect
                key={s}
                x={x}
                y={y}
                width={barW}
                height={h}
                fill={SETOR_COLORS[s]}
              />
            ))}
            <rect
              x={x}
              y={pT + chartH - Math.max((total / esc.max) * chartH, 1)}
              width={barW}
              height={Math.max((total / esc.max) * chartH, 1)}
              fill="none"
              stroke={r === rpAtivo ? "#d97706" : "none"}
              strokeWidth="2"
              rx="2"
            />
            <text
              x={x + barW / 2}
              y={yTop - 5}
              textAnchor="middle"
              fontSize="8"
              fill="#374151"
              fontWeight="bold"
            >
              {fmtCompacto(total)}
            </text>
            <text
              x={x + barW / 2}
              y={pT + chartH + 16}
              textAnchor="middle"
              fontSize="9"
              fill={r === rpAtivo ? "#b45309" : "#6b7280"}
              fontWeight="bold"
            >
              {r}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function CotaBarChart({
  cotas,
  resultados,
  setores,
  maxTotal,
  cotaAtiva,
}: {
  cotas: string[]
  resultados: Record<string, Record<string, CotaSetor>>
  setores: string[]
  maxTotal: number
  cotaAtiva: string
}) {
  const barW = 26
  const gap = 8
  const chartH = 150
  const pT = 16
  const pL = 54
  const pB = 24
  const W = pL + cotas.length * (barW + gap) - gap + 10
  const esc = escalaAgradavel(maxTotal)

  return (
    <svg
      viewBox={`0 0 ${W} ${pT + chartH + pB}`}
      className="w-full overflow-visible"
    >
      {esc.ticks.map((val, i) => {
        const y = pT + chartH - (val / esc.max) * chartH
        return (
          <g key={i}>
            <line
              x1={pL - 4}
              y1={y}
              x2={W}
              y2={y}
              stroke="#e2eef3"
              strokeWidth={i === 0 ? 1.5 : 0.75}
            />
            <text
              x={pL - 8}
              y={y + 3}
              textAnchor="end"
              fontSize="8"
              fill="#6b7280"
            >
              {fmtCompacto(val)}
            </text>
          </g>
        )
      })}
      {cotas.map((c, i) => {
        const d = resultados[c]
        const x = pL + i * (barW + gap)
        let yTop = pT + chartH
        const segs = setores.map((st) => {
          const v = d[st].dano_fisico_brl_poa ?? 0
          const h = Math.max((v / esc.max) * chartH, v > 0 ? 1 : 0)
          yTop -= h
          return { st, y: yTop, h }
        })
        const crua = setores.reduce(
          (sum, k) => sum + (d[k].dano_fisico_brl_jrc_crua ?? 0),
          0
        )
        const yCrua = pT + chartH - (crua / esc.max) * chartH
        const ativa = c === cotaAtiva
        return (
          <g key={c} opacity={ativa ? 1 : 0.6}>
            {segs.map(({ st, y, h }) => (
              <rect
                key={st}
                x={x}
                y={y}
                width={barW}
                height={h}
                fill={SETOR_COLORS[st]}
              />
            ))}
            <line
              x1={x - 2}
              x2={x + barW + 2}
              y1={yCrua}
              y2={yCrua}
              stroke="#334155"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
            {ativa && (
              <rect
                x={x - 2}
                y={yCrua - 2}
                width={barW + 4}
                height={pT + chartH - yCrua + 2}
                fill="none"
                stroke="#d97706"
                strokeWidth="2"
                rx="2"
              />
            )}
            <text
              x={x + barW / 2}
              y={pT + chartH + 16}
              textAnchor="middle"
              fontSize="8"
              fill={ativa ? "#b45309" : "#6b7280"}
              fontWeight="bold"
            >
              {c}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
