/**
 * Motor de simulação Cota × Dano (Escala B — Série Histórica Multi-evento).
 *
 * Cruza séries históricas de cotas obtidas da API da ANA com as curvas por cota
 * publicadas no Dashboard de forma uniforme para os 4 municípios:
 * - Perdas Operacionais (DaLA): perdas_operacionais_cotas.json
 * - Exposição Física (valor de reposição sob água): climada_exposicao_{slug}.json
 * - Residências (CNEFE + CEPAL): {slug}/residencias_resumo.json
 */

export type MunicipioNome =
  | "Porto Alegre"
  | "Eldorado do Sul"
  | "Lajeado"
  | "Rio Grande"

export type MetricaId = "operacional" | "fisico" | "residencias"

export type ModoDuracao = "real_cotagrama" | "fixo_dala"

export type ModoLimiar = "inundacao" | "atencao" | "raster"

export type MetodoInterpolacao = "pchip" | "linear" | "degrau"

export type CenarioP5Id =
  | "cen0"
  | "cen1"
  | "cen2"
  | "cen3"
  | "cen4"
  | "cen5"
  | "custom"

export interface CenarioP5Meta {
  id: Exclude<CenarioP5Id, "custom">
  codigo: string
  nome: string
  resumo: string
  cor: string
}

export interface PontoAbatimentoP5 {
  evento: string
  tr: number
  cota_base_m: number
  cota_p5_m?: number
  reducao_m: number
}

export interface EstacaoInfo {
  codigo: string
  nome: string
  periodo: string
  offset_m: number
  papel: string
}

export interface MaximaAnual {
  ano: number
  cota_max_m: number
  data_pico: string
  dias_obs: number
  dias_acima_limiar: number
  origem: "observada" | "reconstruida"
}

export interface EventoHistorico {
  id: string
  ano: number
  inicio: string
  pico_data: string
  fim: string
  cota_max_m: number
  dias_acima_limiar: number
  duracao_total_dias: number
  tr_empirico_anos: number
  origem: "observada" | "reconstruida" | "mista"
  estacao_pico: string
  cotagrama: [string, number][]
}

export interface SerieMunicipio {
  municipio: MunicipioNome
  slug: string
  rio: string
  periodo: [string, string]
  n_dias: number
  n_dias_observados: number
  n_anos: number
  cota_atencao_m: number
  cota_inundacao_m: number
  limiar_evento_m: number
  gap_independencia_dias: number
  nota_datum: string
  justificativa_limiar?: string
  estacoes: EstacaoInfo[]
  abatimentos_p5: Record<string, PontoAbatimentoP5[]>
  maximas_anuais: MaximaAnual[]
  /** [YYYY-MM, cota_max_m, cota_med_m, obs_flag (1|0)] */
  mensal: [string, number, number, number][]
  eventos: EventoHistorico[]
}

export interface SeriesHistoricasPayload {
  gerado_em: string
  fonte_api: string
  fonte_intervencoes: string
  cenarios_p5: CenarioP5Meta[]
  municipios: Record<MunicipioNome, SerieMunicipio>
}

export interface PontoCurvaCota {
  cota: number
  /** Perdas operacionais totais na referência 60 dias efetivos (R$) */
  op_total_60d: number
  op_fluxo_60d: number
  op_agricultura: number
  op_empresas: number
  op_educacao: number
  op_saude: number
  empresas_n: number
  educacao_n: number
  saude_n: number
  /** Exposição física (valor de reposição atingido sob a mancha — teto) */
  fisico_brl: number
  /** Dano residencial CEPAL + domicílios CNEFE */
  residencias_brl: number
  residencias_n: number
}

export interface ParametrosSimulacao {
  cenarioId: CenarioP5Id
  anoInicio: number
  anoFim: number
  metrica: MetricaId
  /** Critério de limiar ativo para contabilização de eventos com impacto */
  modoLimiar: ModoLimiar
  /** Método de interpolação da Curva Cota × Dano entre cotas discretas do raster */
  metodoInterpolacao?: MetodoInterpolacao
  /** Em Lajeado, incluir ou não anos reconstruídos via Bom Retiro do Sul (86881000) */
  incluirReconstruidos: boolean
  /** Desconta o valor residual da 1ª cota do raster (ilhas/margens já molhadas na menor cota) */
  descontarBaseMinima: boolean
  /** Modo de duração para Perdas Operacionais (DaLA) */
  modoDuracao: ModoDuracao
  /** Dias efetivos quando modoDuracao === "fixo_dala" (30, 45 ou 60) */
  diasFixosDala: number
  /** Fator de recuperação pós-pico no modo real_cotagrama (1.0 => calibração DaLA maio/2024) */
  fatorRecuperacao: number
  /** Parâmetros do modo customizado */
  customAbatimentoM: number
  customDiqueCotaM: number // 0 = sem dique
  customReducaoDuracaoPct: number // 0..80%
}

export interface EventoSimulado {
  evento: EventoHistorico
  cotaBase: number
  cotaInt: number
  abatimentoM: number
  diasBase: number
  diasInt: number
  danoBase: number
  danoInt: number
  danoEvitado: number
  pctEvitado: number | null
  evitadoTotalmente: boolean
  galgouDique: boolean
  /** Em métricas de estoque (Exposição Física / Residências), indica cheia menor de um ano com múltiplos eventos */
  secundarioNoAno?: boolean
}

export interface PontoAnualSimulado {
  ano: number
  cotaMaxBase: number
  cotaMaxInt: number
  /** Cotas máximas anuais em cada cenário P5 disponível (para plotar todas as linhas no Gráfico 1) */
  cotaCen0: number
  cotaCen1?: number
  cotaCen2?: number
  cotaCen3?: number
  cotaCen4?: number
  cotaCen5?: number
  cotaCustom?: number
  danoBase: number
  danoInt: number
  danoAcumBase: number
  danoAcumInt: number
  evitadoAcum: number
  nEventosBase: number
  nEventosInt: number
  origem: "observada" | "reconstruida"
}

export interface ResultadoSimulacao {
  anosConsiderados: number
  nEventosBase: number
  nEventosInt: number
  nEventosEvitados: number
  danoTotalBase: number
  danoTotalInt: number
  danoEvitadoTotal: number
  pctEvitadoTotal: number | null
  eadBase: number
  eadInt: number
  eadEvitado: number
  maiorEventoBase: EventoSimulado | null
  eventos: EventoSimulado[]
  anual: PontoAnualSimulado[]
  /** Pontos discretos originais dos rasters na curva cota x dano */
  curva: { cota: number; valor: number }[]
  /** Malha densa avaliada no mesmo interpolador do motor (para traçado fiel no gráfico) */
  curvaSuave: { cota: number; valor: number }[]
}

export interface ResidenciasResumoJson {
  cotas?: {
    valores: number[]
    por_cota: { domicilios: number; dano_brl: number }[]
  }
}

export const MUNICIPIOS_LISTA: { nome: MunicipioNome; slug: string }[] = [
  { nome: "Porto Alegre", slug: "porto_alegre" },
  { nome: "Eldorado do Sul", slug: "eldorado_do_sul" },
  { nome: "Lajeado", slug: "lajeado" },
  { nome: "Rio Grande", slug: "rio_grande" },
]

/**
 * Monta a curva consolidada cota -> indicadores de forma idêntica para os 4 municípios,
 * sem curva CLIMADA (usa exposição física por cota, perdas operacionais DaLA por cota e residências por cota).
 */
export function montarCurvaCota(
  mun: MunicipioNome,
  perdasCotas: Record<string, Record<string, Record<string, number>>>,
  exposicaoCota: { por_cota?: Record<string, Record<string, Record<string, number>>> } | null,
  residenciasResumo: ResidenciasResumoJson | null
): PontoCurvaCota[] {
  const perdasMun = perdasCotas[mun] ?? {}
  const chaves = Object.keys(perdasMun).sort((a, b) => parseFloat(a) - parseFloat(b))

  const resMap = new Map<string, { domicilios: number; dano_brl: number }>()
  if (residenciasResumo?.cotas) {
    residenciasResumo.cotas.valores.forEach((v, idx) => {
      const item = residenciasResumo.cotas!.por_cota[idx]
      if (item) resMap.set(v.toFixed(4), item)
    })
  }

  return chaves.map((chave) => {
    const cota = parseFloat(chave)
    const p = perdasMun[chave] ?? {}
    const opEmp = Number(p.empresas_vab ?? 0)
    const opEdu = Number(p.educacao_perdas ?? 0) + Number(p.educacao_custo_adicional ?? 0)
    const opSau = Number(p.saude_producao ?? 0)
    const opAgr = Number(p.agricultura_perdas ?? 0)
    const opTot = Number(p.total ?? opEmp + opEdu + opSau + opAgr)

    let fisico = 0
    if (exposicaoCota?.por_cota?.[chave]) {
      const r = exposicaoCota.por_cota[chave]
      fisico =
        Number(r.empresas?.valor_exposto_atingido_brl ?? 0) +
        Number(r.educacao?.valor_exposto_atingido_brl ?? 0) +
        Number(r.saude?.valor_exposto_atingido_brl ?? 0)
    }

    const res = resMap.get(cota.toFixed(4))

    return {
      cota,
      op_total_60d: opTot,
      op_fluxo_60d: Math.max(0, opTot - opAgr),
      op_agricultura: opAgr,
      op_empresas: opEmp,
      op_educacao: opEdu,
      op_saude: opSau,
      empresas_n: Number(p.empresas_n ?? 0),
      educacao_n: Number(p.educacao_n ?? 0),
      saude_n: Number(p.saude_n ?? 0),
      fisico_brl: fisico,
      residencias_brl: Number(res?.dano_brl ?? 0),
      residencias_n: Number(res?.domicilios ?? 0),
    }
  })
}

/**
 * Interpolação Cúbica Hermite Monotônica por Partes (PCHIP — Fritsch–Butland / Brodlie,
 * idêntica ao `scipy.interpolate.PchipInterpolator` e `pchip` do MATLAB).
 * Garante suavidade C¹ sem overshoot nem oscilações espúrias em curvas Cota × Dano com
 * patamares planos seguidos de saltos topográficos abruptos.
 */
function avaliarPchipMonotonico(xs: number[], ys: number[], h: number): number {
  const n = xs.length
  if (n === 0) return 0
  if (n === 1) return ys[0]
  if (n === 2) {
    const span = xs[1] - xs[0]
    const w = span > 0 ? (h - xs[0]) / span : 0
    return ys[0] + w * (ys[1] - ys[0])
  }

  const hk: number[] = new Array(n - 1)
  const dk: number[] = new Array(n - 1)
  for (let k = 0; k < n - 1; k++) {
    hk[k] = xs[k + 1] - xs[k]
    dk[k] = hk[k] > 0 ? (ys[k + 1] - ys[k]) / hk[k] : 0
  }

  const d: number[] = new Array(n).fill(0)
  // Derivadas internas: média harmônica ponderada de Brodlie (preserva monotonicidade em malhas desiguais)
  for (let k = 1; k < n - 1; k++) {
    if (dk[k - 1] > 0 && dk[k] > 0) {
      const w1 = 2 * hk[k] + hk[k - 1]
      const w2 = hk[k] + 2 * hk[k - 1]
      d[k] = (w1 + w2) / (w1 / dk[k - 1] + w2 / dk[k])
    } else {
      d[k] = 0
    }
  }

  // Extremidade esquerda (fórmula unilateral de 3 pontos preservadora de forma)
  let d0 = ((2 * hk[0] + hk[1]) * dk[0] - hk[0] * dk[1]) / (hk[0] + hk[1])
  if (dk[0] <= 0 || d0 < 0) d0 = 0
  else if (d0 > 3 * dk[0]) d0 = 3 * dk[0]
  d[0] = d0

  // Extremidade direita
  let dn =
    ((2 * hk[n - 2] + hk[n - 3]) * dk[n - 2] - hk[n - 2] * dk[n - 3]) /
    (hk[n - 2] + hk[n - 3])
  if (dk[n - 2] <= 0 || dn < 0) dn = 0
  else if (dn > 3 * dk[n - 2]) dn = 3 * dk[n - 2]
  d[n - 1] = dn

  // Localiza o subintervalo [xs[i], xs[i+1]]
  let idx = n - 2
  for (let i = 0; i < n - 1; i++) {
    if (h >= xs[i] && h <= xs[i + 1]) {
      idx = i
      break
    }
  }

  const span = hk[idx]
  if (span <= 0) return ys[idx]
  const t = (h - xs[idx]) / span
  const t2 = t * t
  const t3 = t2 * t

  const h00 = 2 * t3 - 3 * t2 + 1
  const h10 = t3 - 2 * t2 + t
  const h01 = -2 * t3 + 3 * t2
  const h11 = t3 - t2

  const val = h00 * ys[idx] + h10 * span * d[idx] + h01 * ys[idx + 1] + h11 * span * d[idx + 1]
  // Clamping numérico de segurança dentro de [ys[idx], ys[idx+1]]
  const lo = Math.min(ys[idx], ys[idx + 1])
  const hi = Math.max(ys[idx], ys[idx + 1])
  return Math.min(hi, Math.max(lo, val))
}

/**
 * Avalia um valor da curva Cota × Dano para qualquer cota contínua `h` segundo o método escolhido:
 * - `"pchip"` (padrão): polinômio cúbico Hermite monotônico por partes (Fritsch–Carlson / Brodlie)
 * - `"linear"`: interpolação linear por partes
 * - `"degrau"`: função degrau inferior (conservadora; mantém o valor da última cota atingida)
 */
export function interpolarCurva(
  curva: PontoCurvaCota[],
  h: number,
  extrair: (p: PontoCurvaCota) => number,
  descontarBaseMinima: boolean,
  metodo: MetodoInterpolacao = "pchip"
): number {
  if (curva.length === 0) return 0
  const baseOffset = descontarBaseMinima ? extrair(curva[0]) : 0
  const val = (p: PontoCurvaCota) => Math.max(0, extrair(p) - baseOffset)

  const hMin = curva[0].cota
  const hMax = curva[curva.length - 1].cota

  if (h < hMin) {
    if (descontarBaseMinima || metodo === "degrau") return 0
    const piso = hMin - 0.2
    if (h <= piso) return 0
    return val(curva[0]) * ((h - piso) / (hMin - piso))
  }
  if (h >= hMax) return val(curva[curva.length - 1])

  if (metodo === "degrau") {
    let ultimo = val(curva[0])
    for (let i = 0; i < curva.length; i++) {
      if (h >= curva[i].cota) ultimo = val(curva[i])
      else break
    }
    return ultimo
  }

  if (metodo === "pchip" && curva.length >= 3) {
    const xs = curva.map((p) => p.cota)
    // Garante monotonicidade não-decrescente nos nós antes do PCHIP
    const ys: number[] = []
    let acc = 0
    for (const p of curva) {
      acc = Math.max(acc, val(p))
      ys.push(acc)
    }
    return avaliarPchipMonotonico(xs, ys, h)
  }

  for (let i = 0; i < curva.length - 1; i++) {
    const a = curva[i]
    const b = curva[i + 1]
    if (h >= a.cota && h <= b.cota) {
      const span = b.cota - a.cota
      const w = span > 0 ? (h - a.cota) / span : 0
      return val(a) + w * (val(b) - val(a))
    }
  }
  return val(curva[curva.length - 1])
}

/**
 * Estima a redução de cota Δh (m) para uma cota base `h` num cenário do Relatório P5,
 * garantindo monotonicidade hidrodinâmica estrita da cota pós-intervenção
 * `h_int(h) = h - Δh(h)` (`dh_int/dh >= 0`, de modo que uma cheia natural maior jamais
 * produza nível pós-intervenção inferior ao de uma cheia menor).
 */
export function abatimentoCenarioP5(
  hBase: number,
  serie: SerieMunicipio,
  cenarioId: CenarioP5Id,
  customAbatimentoM: number
): number {
  if (cenarioId === "cen0") return 0
  if (cenarioId === "custom") return Math.max(0, customAbatimentoM)

  const pontosRaw = serie.abatimentos_p5?.[cenarioId]
  if (!pontosRaw || pontosRaw.length === 0) return 0

  const pts = [...pontosRaw].sort((a, b) => a.cota_base_m - b.cota_base_m)

  // Rampa inicial com inclinação dΔh/dh <= 0,55 para assegurar dh_int/dh >= 0,45
  const rampaMin = pts[0].cota_base_m - Math.max(0.5, pts[0].reducao_m / 0.55)
  const pisoAtencao = Math.max(0, Math.min(serie.cota_atencao_m * 0.85, rampaMin))
  if (hBase <= pisoAtencao) return 0

  // Nós estritamente crescentes em x e não-decrescentes em y = h_int(x)
  const xs: number[] = [pisoAtencao]
  const ys: number[] = [pisoAtencao]
  for (const p of pts) {
    const x = p.cota_base_m
    const yRaw = Math.max(0, x - Math.max(0, p.reducao_m))
    if (x <= xs[xs.length - 1] + 1e-4) {
      ys[ys.length - 1] = Math.max(ys[ys.length - 1], yRaw)
    } else {
      xs.push(x)
      ys.push(Math.max(ys[ys.length - 1], yRaw))
    }
  }

  const xMax = xs[xs.length - 1]
  const yMax = ys[ys.length - 1]
  if (hBase >= xMax) {
    return Math.max(0, xMax - yMax)
  }

  const hInt = avaliarPchipMonotonico(xs, ys, hBase)
  return Math.max(0, hBase - hInt)
}

function extratorMetrica(metrica: MetricaId): (p: PontoCurvaCota) => number {
  if (metrica === "fisico") return (p) => p.fisico_brl
  if (metrica === "residencias") return (p) => p.residencias_brl
  return (p) => p.op_total_60d
}

/**
 * Calcula o dano de UM evento histórico (dado seu cotagrama diário e cota de pico),
 * separando a física de estoque (pico histerético) da física de fluxo (DaLA temporal).
 */
function calcularDanoEvento(
  cotasDiarias: number[],
  cotaPico: number,
  curva: PontoCurvaCota[],
  limiarDano: number,
  params: ParametrosSimulacao,
  ehIntervencao: boolean
): { dano: number; diasEfetivos: number; galgouDique: boolean } {
  const dique = ehIntervencao && params.cenarioId === "custom" ? params.customDiqueCotaM : 0
  if (dique > 0 && cotaPico <= dique) {
    return { dano: 0, diasEfetivos: 0, galgouDique: false }
  }
  const galgouDique = dique > 0 && cotaPico > dique

  if (cotaPico < limiarDano) {
    return { dano: 0, diasEfetivos: 0, galgouDique }
  }

  const metodo = params.metodoInterpolacao ?? "pchip"

  if (params.metrica === "fisico" || params.metrica === "residencias") {
    const dano = interpolarCurva(curva, cotaPico, extratorMetrica(params.metrica), params.descontarBaseMinima, metodo)
    const dias = cotasDiarias.filter((h) => h >= limiarDano).length
    return { dano, diasEfetivos: dias, galgouDique }
  }

  const agricPico = interpolarCurva(curva, cotaPico, (p) => p.op_agricultura, params.descontarBaseMinima, metodo)
  const fatorDurInt =
    ehIntervencao && params.cenarioId === "custom"
      ? 1 - Math.min(0.8, Math.max(0, params.customReducaoDuracaoPct) / 100)
      : 1

  if (params.modoDuracao === "fixo_dala") {
    const fluxo60 = interpolarCurva(curva, cotaPico, (p) => p.op_fluxo_60d, params.descontarBaseMinima, metodo)
    const diasEf = params.diasFixosDala * fatorDurInt
    const dano = fluxo60 * (diasEf / 60) + agricPico
    return { dano, diasEfetivos: Math.round(diasEf), galgouDique }
  }

  let somaAguda = 0
  let diasMolhados = 0
  for (const h of cotasDiarias) {
    if (h >= limiarDano) {
      diasMolhados++
      const fluxo60Dia = interpolarCurva(curva, h, (p) => p.op_fluxo_60d, params.descontarBaseMinima, metodo)
      somaAguda += (fluxo60Dia / 60) * fatorDurInt
    }
  }
  const fluxo60Pico = interpolarCurva(curva, cotaPico, (p) => p.op_fluxo_60d, params.descontarBaseMinima, metodo)
  if (diasMolhados === 0) {
    diasMolhados = 1
    somaAguda = (fluxo60Pico / 60) * fatorDurInt
  }

  const hMinCurva = curva[0]?.cota ?? limiarDano
  const hMaxCurva = curva[curva.length - 1]?.cota ?? limiarDano + 1
  const severidade = Math.min(1, Math.max(0, (cotaPico - hMinCurva) / Math.max(0.1, hMaxCurva - hMinCurva)))
  const diasRecEfetivos = (4 + 26 * severidade) * Math.max(0, params.fatorRecuperacao) * fatorDurInt
  const somaRecuperacao = (fluxo60Pico / 60) * diasRecEfetivos

  const diasEfEquivalentes =
    fluxo60Pico > 0 ? Math.round((somaAguda + somaRecuperacao) / (fluxo60Pico / 60)) : diasMolhados

  return {
    dano: somaAguda + somaRecuperacao + agricPico,
    diasEfetivos: Math.max(1, diasEfEquivalentes),
    galgouDique,
  }
}

export function obterLimiarAtivo(serie: SerieMunicipio, modoLimiar: ModoLimiar): number {
  if (modoLimiar === "atencao") return serie.cota_atencao_m
  if (modoLimiar === "raster") return serie.limiar_evento_m
  return serie.cota_inundacao_m
}

/**
 * Executa a simulação histórica completa (Escala B) para o município e parâmetros dados.
 */
export function simularSerieHistorica(
  serie: SerieMunicipio,
  curva: PontoCurvaCota[],
  params: ParametrosSimulacao
): ResultadoSimulacao {
  const limiarDano = obterLimiarAtivo(serie, params.modoLimiar)

  const anosValidos = serie.maximas_anuais.filter((a) => {
    if (a.ano < params.anoInicio || a.ano > params.anoFim) return false
    if (!params.incluirReconstruidos && a.origem === "reconstruida") return false
    return true
  })
  const setAnos = new Set(anosValidos.map((a) => a.ano))
  const anosConsiderados = Math.max(1, anosValidos.length)

  const eventosFiltrados = serie.eventos.filter((ev) => {
    if (!setAnos.has(ev.ano)) return false
    if (!params.incluirReconstruidos && ev.origem === "reconstruida") return false
    return true
  })

  const ehEstoque = params.metrica === "fisico" || params.metrica === "residencias"
  const eventosSimulados: EventoSimulado[] = []
  const danoAnualBase = new Map<number, number>()
  const danoAnualInt = new Map<number, number>()
  const contAnualBase = new Map<number, number>()
  const contAnualInt = new Map<number, number>()

  for (const ev of eventosFiltrados) {
    const cotasBase = ev.cotagrama.map(([, h]) => h)
    const cotaBase = ev.cota_max_m

    const abPico = abatimentoCenarioP5(cotaBase, serie, params.cenarioId, params.customAbatimentoM)
    const cotaInt = Math.max(0, cotaBase - abPico)
    const cotasInt = cotasBase.map((h) => {
      const ab = abatimentoCenarioP5(h, serie, params.cenarioId, params.customAbatimentoM)
      return Math.max(0, h - ab)
    })

    const rBase = calcularDanoEvento(cotasBase, cotaBase, curva, limiarDano, params, false)
    const rInt = calcularDanoEvento(cotasInt, cotaInt, curva, limiarDano, params, true)

    if (rBase.dano <= 0 && rInt.dano <= 0) continue

    const danoEvitado = rBase.dano - rInt.dano
    const pctEvitado = rBase.dano > 0 ? danoEvitado / rBase.dano : null

    eventosSimulados.push({
      evento: ev,
      cotaBase,
      cotaInt,
      abatimentoM: abPico,
      diasBase: rBase.diasEfetivos,
      diasInt: rInt.diasEfetivos,
      danoBase: rBase.dano,
      danoInt: rInt.dano,
      danoEvitado,
      pctEvitado,
      evitadoTotalmente: rBase.dano > 0 && rInt.dano <= 0,
      galgouDique: rInt.galgouDique,
      secundarioNoAno: false,
    })

    if (ehEstoque) {
      // Estoque patrimonial / habitacional: usa o máximo anual para não duplicar o mesmo ativo atingido duas vezes no mesmo ano
      danoAnualBase.set(ev.ano, Math.max(danoAnualBase.get(ev.ano) ?? 0, rBase.dano))
      danoAnualInt.set(ev.ano, Math.max(danoAnualInt.get(ev.ano) ?? 0, rInt.dano))
    } else {
      // Fluxo econômico (DaLA): soma todas as paralisações independentes ocorridas no ano
      danoAnualBase.set(ev.ano, (danoAnualBase.get(ev.ano) ?? 0) + rBase.dano)
      danoAnualInt.set(ev.ano, (danoAnualInt.get(ev.ano) ?? 0) + rInt.dano)
    }
    if (rBase.dano > 0) contAnualBase.set(ev.ano, (contAnualBase.get(ev.ano) ?? 0) + 1)
    if (rInt.dano > 0) contAnualInt.set(ev.ano, (contAnualInt.get(ev.ano) ?? 0) + 1)
  }

  if (ehEstoque) {
    // Marca os eventos secundários de cada ano (quando houve >1 cheia no ano)
    const maiorIdxPorAno = new Map<number, number>()
    eventosSimulados.forEach((item, idx) => {
      const ano = item.evento.ano
      const prevIdx = maiorIdxPorAno.get(ano)
      if (
        prevIdx === undefined ||
        item.danoBase > eventosSimulados[prevIdx].danoBase ||
        (item.danoBase === eventosSimulados[prevIdx].danoBase &&
          item.cotaBase > eventosSimulados[prevIdx].cotaBase)
      ) {
        maiorIdxPorAno.set(ano, idx)
      }
    })
    eventosSimulados.forEach((item, idx) => {
      if ((contAnualBase.get(item.evento.ano) ?? 0) > 1 && maiorIdxPorAno.get(item.evento.ano) !== idx) {
        item.secundarioNoAno = true
      }
    })
  }

  const temCen = (id: "cen1" | "cen2" | "cen3" | "cen4" | "cen5") =>
    Boolean(serie.abatimentos_p5?.[id]?.length)
  const cotaCom = (h: number, id: CenarioP5Id) =>
    Math.max(0, Number((h - abatimentoCenarioP5(h, serie, id, params.customAbatimentoM)).toFixed(3)))

  let acumBase = 0
  let acumInt = 0
  const anual: PontoAnualSimulado[] = anosValidos.map((a) => {
    const db = danoAnualBase.get(a.ano) ?? 0
    const di = danoAnualInt.get(a.ano) ?? 0
    acumBase += db
    acumInt += di
    const h = a.cota_max_m
    return {
      ano: a.ano,
      cotaMaxBase: h,
      cotaMaxInt: cotaCom(h, params.cenarioId),
      cotaCen0: h,
      cotaCen1: temCen("cen1") ? cotaCom(h, "cen1") : undefined,
      cotaCen2: temCen("cen2") ? cotaCom(h, "cen2") : undefined,
      cotaCen3: temCen("cen3") ? cotaCom(h, "cen3") : undefined,
      cotaCen4: temCen("cen4") ? cotaCom(h, "cen4") : undefined,
      cotaCen5: temCen("cen5") ? cotaCom(h, "cen5") : undefined,
      cotaCustom: params.cenarioId === "custom" ? cotaCom(h, "custom") : undefined,
      danoBase: db,
      danoInt: di,
      danoAcumBase: acumBase,
      danoAcumInt: acumInt,
      evitadoAcum: acumBase - acumInt,
      nEventosBase: contAnualBase.get(a.ano) ?? 0,
      nEventosInt: contAnualInt.get(a.ano) ?? 0,
      origem: a.origem,
    }
  })

  const danoTotalBase = acumBase
  const danoTotalInt = acumInt
  const danoEvitadoTotal = danoTotalBase - danoTotalInt
  const pctEvitadoTotal = danoTotalBase > 0 ? danoEvitadoTotal / danoTotalBase : null

  const nEventosBase = eventosSimulados.filter((e) => e.danoBase > 0).length
  const nEventosInt = eventosSimulados.filter((e) => e.danoInt > 0).length
  const nEventosEvitados = eventosSimulados.filter((e) => e.evitadoTotalmente).length

  const maiorEventoBase =
    eventosSimulados.length > 0
      ? [...eventosSimulados].sort((a, b) => b.danoBase - a.danoBase)[0]
      : null

  const ext = extratorMetrica(params.metrica)
  const metodo = params.metodoInterpolacao ?? "pchip"
  const avaliarY = (h: number) => {
    if (params.metrica === "operacional" && params.modoDuracao === "fixo_dala") {
      const fluxo = interpolarCurva(curva, h, (x) => x.op_fluxo_60d, params.descontarBaseMinima, metodo)
      const agr = interpolarCurva(curva, h, (x) => x.op_agricultura, params.descontarBaseMinima, metodo)
      return fluxo * (params.diasFixosDala / 60) + agr
    }
    return interpolarCurva(curva, h, ext, params.descontarBaseMinima, metodo)
  }

  const curvaPlot = curva.map((p) => ({ cota: p.cota, valor: avaliarY(p.cota) }))

  const curvaSuave: { cota: number; valor: number }[] = []
  if (curva.length > 0) {
    const hMin = curva[0].cota
    const hMax = curva[curva.length - 1].cota
    if (metodo === "degrau") {
      for (let i = 0; i < curva.length; i++) {
        const c = curva[i].cota
        if (i > 0) {
          curvaSuave.push({ cota: Number((c - 0.0001).toFixed(4)), valor: avaliarY(curva[i - 1].cota) })
        }
        curvaSuave.push({ cota: c, valor: avaliarY(c) })
      }
    } else {
      const nPassos = 120
      const xsSet = new Set<number>(curva.map((p) => Number(p.cota.toFixed(4))))
      for (let k = 0; k <= nPassos; k++) {
        const h = hMin + ((hMax - hMin) * k) / nPassos
        xsSet.add(Number(h.toFixed(4)))
      }
      for (const h of Array.from(xsSet).sort((a, b) => a - b)) {
        curvaSuave.push({ cota: h, valor: avaliarY(h) })
      }
    }
  }

  return {
    anosConsiderados,
    nEventosBase,
    nEventosInt,
    nEventosEvitados,
    danoTotalBase,
    danoTotalInt,
    danoEvitadoTotal,
    pctEvitadoTotal,
    eadBase: danoTotalBase / anosConsiderados,
    eadInt: danoTotalInt / anosConsiderados,
    eadEvitado: danoEvitadoTotal / anosConsiderados,
    maiorEventoBase,
    eventos: [...eventosSimulados].sort((a, b) => b.danoBase - a.danoBase),
    anual,
    curva: curvaPlot,
    curvaSuave,
  }
}

/**
 * Compara todos os cenários P5 disponíveis para o município sob os mesmos parâmetros.
 */
export function compararCenariosP5(
  serie: SerieMunicipio,
  curva: PontoCurvaCota[],
  cenariosMeta: CenarioP5Meta[],
  paramsBase: ParametrosSimulacao
): {
  meta: CenarioP5Meta
  disponivel: boolean
  resultado: ResultadoSimulacao | null
}[] {
  return cenariosMeta.map((meta) => {
    const disponivel = meta.id === "cen0" || Boolean(serie.abatimentos_p5?.[meta.id]?.length)
    if (!disponivel) return { meta, disponivel: false, resultado: null }
    const res = simularSerieHistorica(serie, curva, {
      ...paramsBase,
      cenarioId: meta.id,
    })
    return { meta, disponivel: true, resultado: res }
  })
}
