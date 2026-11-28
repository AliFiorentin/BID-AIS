import type { FeatureCollection } from "geojson"
import { PIORES_CENARIOS } from "@/lib/constants"
import { scenarioSlug } from "@/lib/geo-utils"

// Camada de Residências: arquivos gerados por pipeline/etapas/12_residencias.py
// (CNEFE/Censo 2022 x cenários, com o dano médio por moradia afetada da CEPAL).

export interface ResultadoResidencias {
  domicilios: number
  casas_outros: number
  apartamentos: number
  dano_brl: number
  dano_estrutura_brl: number
  dano_bens_brl: number
  /** "referencia" só no Cenário ADA; o resto aplica a média de 2024 a outra mancha. */
  tipo: "referencia" | "extrapolacao"
}

export interface ResidenciasResumo {
  municipio: string
  fonte: { domicilios: string; dano: string }
  total: { domicilios: number; casas_outros: number; apartamentos: number }
  valor_unitario_brl: { total: number; estrutura: number; bens: number }
  /** chave = nome do GeoJSON do cenário, ex.: lajeado___simulacao_27m */
  cenarios: Record<string, ResultadoResidencias>
  cotas: {
    valores: number[]
    /** por_cota[i] acumula até a cota i */
    por_cota: ResultadoResidencias[]
    sem_dado: number
  }
}

/**
 * Célula: [i, j, domicílios, apartamentos, atingidos por cenário, atingidos acumulados
 * por cota, domicílios fora da grade de cotas]
 */
export type CelulaResidencias = [
  number,
  number,
  number,
  number,
  number[],
  number[],
  number,
]

export interface ResidenciasGrade {
  /** tamanho da célula em graus (~100 m); canto sudoeste = (i * dlon, j * dlat) */
  dlon: number
  dlat: number
  cenarios: string[]
  cotas: number[]
  celulas: CelulaResidencias[]
}

/** Rampas da grade no mapa (e na legenda da aba): [domicílios na célula, cor]. */
export const GRADE_TOTAL: [number, string][] = [
  [1, "#d9d4f0"],
  [50, "#4a3aa7"],
]
export const GRADE_ATINGIDOS: [number, string][] = [
  [1, "#f4b4ae"],
  [10, "#e34948"],
  [50, "#8f1d18"],
]
export const GRADE_SEM_ATINGIDO = "#aeaca3"
/** Por cota: célula sem atingido mas com domicílio fora da grade (não é "seco"). */
export const GRADE_SEM_DADO = "#e8c35a"

/**
 * Quadrados da grade com `n` (domicílios), `a` (apartamentos), `v` (atingidos) e
 * `sd` (por cota, sem atingido e com domicílio sem dado de cota).
 * `k` numérico usa a cota (0 = nenhuma); senão `chave` escolhe o cenário;
 * sem cenário (ou cenário desconhecido) `v` é null.
 */
export function gradeParaGeoJSON(
  g: ResidenciasGrade,
  escolha: { chave: string | null; k: number | null }
): FeatureCollection {
  const { chave, k } = escolha
  const cen = chave === null ? -1 : g.cenarios.indexOf(chave)
  return {
    type: "FeatureCollection",
    features: g.celulas.map(([i, j, n, a, porCenario, porCota, fora]) => {
      const o = i * g.dlon
      const s = j * g.dlat
      const l = o + g.dlon
      const t = s + g.dlat
      const v =
        k !== null
          ? k === 0
            ? 0
            : (porCota[k - 1] ?? 0)
          : cen >= 0
            ? porCenario[cen]
            : null
      return {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [o, s],
              [l, s],
              [l, t],
              [o, t],
              [o, s],
            ],
          ],
        },
        properties: { n, a, v, sd: k !== null && v === 0 && fora > 0 },
      }
    }),
  }
}

const SEM_AGUA: ResultadoResidencias = {
  domicilios: 0,
  casas_outros: 0,
  apartamentos: 0,
  dano_brl: 0,
  dano_estrutura_brl: 0,
  dano_bens_brl: 0,
  tipo: "extrapolacao",
}

/** `cota.k` = quantas cotas já foram atingidas (0 = nenhuma). */
export function resultadoDoCenario(
  d: ResidenciasResumo,
  cenario: string,
  cota: { ativo: boolean; k: number }
): ResultadoResidencias | null {
  if (cota.ativo)
    return cota.k === 0 ? SEM_AGUA : (d.cotas.por_cota[cota.k - 1] ?? null)
  return d.cenarios[scenarioSlug(d.municipio, cenario)] ?? null
}

/**
 * Total de domicílios e resultado do que o painel mostra agora: o cenário (ou a
 * cota) do município, ou a soma do Cenário ADA dos 4 na Visão Geral. `resultado`
 * é null sem cenário ou quando falta o dado de algum município.
 */
export function resultadoAtivo(
  resumos: ResidenciasResumo[],
  escolha: {
    isVisaoGeral: boolean
    cenario: string
    mostraImpacto: boolean
    cota: { ativo: boolean; k: number }
  }
) {
  const total = resumos.reduce(
    (a, r) => ({
      domicilios: a.domicilios + r.total.domicilios,
      casas_outros: a.casas_outros + r.total.casas_outros,
      apartamentos: a.apartamentos + r.total.apartamentos,
    }),
    { domicilios: 0, casas_outros: 0, apartamentos: 0 }
  )
  if (!escolha.mostraImpacto) return { total, resultado: null }
  const porMunicipio = resumos.map((r) =>
    resultadoDoCenario(
      r,
      escolha.isVisaoGeral ? PIORES_CENARIOS[r.municipio] : escolha.cenario,
      escolha.isVisaoGeral ? { ativo: false, k: 0 } : escolha.cota
    )
  )
  const resultado = porMunicipio.every((r) => r !== null)
    ? somarResultados(porMunicipio as ResultadoResidencias[])
    : null
  return { total, resultado }
}

export function somarResultados(
  rs: ResultadoResidencias[]
): ResultadoResidencias | null {
  if (rs.length === 0) return null
  return rs.reduce((a, b) => ({
    domicilios: a.domicilios + b.domicilios,
    casas_outros: a.casas_outros + b.casas_outros,
    apartamentos: a.apartamentos + b.apartamentos,
    dano_brl: a.dano_brl + b.dano_brl,
    dano_estrutura_brl: a.dano_estrutura_brl + b.dano_estrutura_brl,
    dano_bens_brl: a.dano_bens_brl + b.dano_bens_brl,
    tipo:
      a.tipo === "referencia" && b.tipo === "referencia"
        ? "referencia"
        : "extrapolacao",
  }))
}
