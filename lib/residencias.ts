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
