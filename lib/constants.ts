// ── Tema ────────────────────────────────────────────────────────────────────
export const C = {
  primary: "#055071",
  field: "#0a6a90",
  bg: "#ffffff",
  cardBg: "#f0f7fa",
  border: "#b3cdd8",
  muted: "#3d7a94",
  dark: "#033a52",
}

// Fundo translúcido único para o conteúdo de qualquer card/caixa dentro do
// Painel -- mesmo tom do glass do Painel (AnalysisPanel.tsx), para que todo
// card se funda visualmente com o painel em vez de destacar um bloco branco.
export const PANEL_CARD_BG = "rgba(255,255,255,0.55)"
export const PANEL_TRACK_BG = "rgba(255,255,255,0.45)"

export const COLORS = {
  empresas: "#2563eb",
  educacao: "#16a34a",
  saude: "#dc2626",
  cenario: "#1f77b4",
  infra: "#f59e0b",
}

export const DONUT_COLORS = [
  "#055071",
  "#2563eb",
  "#16a34a",
  "#dc2626",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#be185d",
  "#059669",
  "#b45309",
]

// ── CNAE — nomes curtos para exibição nos gráficos ──────────────────────────
export const CNAE_LABELS: Record<string, string> = {
  "ADMINISTRACAO PUBLICA, DEFESA E SEGURIDADE SOCIAL": "Adm. Pública",
  "AGRICULTURA, PECUARIA, PRODUCAO FLORESTAL, PESCA E AQUICULTURA":
    "Agropecuária",
  "AGUA, ESGOTO, GESTAO DE RESIDUOS E DESCONTAMINACAO": "Saneamento",
  "ALOJAMENTO E ALIMENTACAO": "Alimentação",
  "ARTES, CULTURA, ESPORTE E RECREACAO": "Cultura/Esporte",
  "ATIVIDADES ADMINISTRATIVAS E SERVICOS COMPLEMENTARES":
    "Serv. Administrativos",
  "ATIVIDADES FINANCEIRAS E SEGUROS": "Finanças/Seguros",
  "ATIVIDADES IMOBILIARIAS": "Imobiliário",
  "ATIVIDADES PROFISSIONAIS, CIENTIFICAS E TECNICAS": "Prof./Científico",
  "COMERCIO; REPARACAO DE VEICULOS": "Comércio",
  CONSTRUCAO: "Construção",
  EDUCACAO: "Educação",
  "ELETRICIDADE E GAS": "Energia/Gás",
  "INDUSTRIAS DE TRANSFORMACAO": "Ind. Transformação",
  "INDUSTRIAS EXTRATIVAS": "Ind. Extrativa",
  "INFORMACAO E COMUNICACAO": "TI/Comunicação",
  "ORGANISMOS INTERNACIONAIS": "Org. Internacional",
  "OUTRAS ATIVIDADES DE SERVICOS": "Outros Serviços",
  "SAUDE HUMANA E SERVICOS SOCIAIS": "Saúde/Social",
  "SERVICOS DOMESTICOS": "Serv. Domésticos",
  "TRANSPORTE, ARMAZENAGEM E CORREIO": "Transporte/Logística",
}

// ── Infraestrutura ───────────────────────────────────────────────────────────
export const INFRA_COLORS: Record<string, string> = {
  Edificações: "#6b7280",
  Logradouros: "#e67e22",
  Quadras: "#8e44ad",
  Terrenos: "#27ae60",
  "Prédios Públicos": "#2980b9",
  Segurança: "#c0392b",
  Imóveis: "#16a085",
  Lotes: "#d35400",
  "Iluminação Pública": "#f39c12",
  "Eixos Logradouros": "#e67e22",
  Quarteirões: "#8e44ad",
  Terminais: "#2980b9",
  "Rede Esgoto": "#1abc9c",
  Paradas: "#9b59b6",
  Ônibus: "#e74c3c",
  Hidrantes: "#c0392b",
  Gás: "#7f8c8d",
  "Bocas de Lobo": "#16a085",
  Poste: "#f1c40f",
}

export const INFRA_TAMANHOS_MB: Record<string, number> = {
  Lotes: 123,
  "Rede Esgoto": 64,
  Poste: 28,
  "Bocas de Lobo": 21,
  "Eixos Logradouros": 18,
  Terrenos: 28,
  Imóveis: 23,
  Edificações: 65,
}

// Cada município nomeia o mesmo tipo de ativo de um jeito diferente (herdado
// da fonte de dados da prefeitura) -- usado so' na Visão Geral RS pra somar
// como uma única categoria em vez de listar 2-3 linhas parecidas lado a lado.
// A chave é o rótulo canônico exibido; a lista inclui a própria chave.
export const INFRA_GRUPOS_VISAO_GERAL: Record<string, string[]> = {
  Logradouros: ["Logradouros", "Eixos Logradouros"],
  "Iluminação Pública": ["Iluminação Pública", "Poste"],
  Quadras: ["Quadras", "Quarteirões"],
}

// ── Municípios / Cenários / Vistas ───────────────────────────────────────────
export const MUNICIPIOS = [
  "Eldorado do Sul",
  "Lajeado",
  "Porto Alegre",
  "Rio Grande",
]

// Cenário especial "Todas as cotas": em vez de um polígono fixo, o mapa mostra a água
// avançando cota a cota (slider/play) e o painel mostra os valores da cota atual
// (pipeline/climada_cota_mapa.py e climada_cota_detalhe.py). Só municípios com rasters por cota.
export const COTAS_CENARIO = "Todas as cotas"
export const COTAS_MUNICIPIOS = [
  "Lajeado",
  "Porto Alegre",
  "Eldorado do Sul",
  "Rio Grande",
]

/** Fonte institucional dos modelos e rasters hidrométricos por cota */
export const FONTE_COTAS: Record<string, "IPH" | "CIEX"> = {
  "Porto Alegre": "IPH",
  "Eldorado do Sul": "IPH",
  Lajeado: "IPH",
  "Rio Grande": "CIEX",
}

export const fonteCotas = (mun: string): "IPH" | "CIEX" =>
  FONTE_COTAS[mun] ?? (mun === "Rio Grande" ? "CIEX" : "IPH")

export const CENARIOS_CONFIG: Record<string, string[]> = {
  "Eldorado do Sul": ["Cenário ADA", COTAS_CENARIO],
  Lajeado: ["Cenário ADA", "Simulação 27m", "Simulação 30m", COTAS_CENARIO],
  "Porto Alegre": [
    "Cenário ADA",
    "Simulação Climada Evento 2024",
    COTAS_CENARIO,
  ],
  "Rio Grande": [
    "Cenário ADA",
    "Simulação Maio 2024 – Sem intervenção",
    "Simulação Maio 2024 – Diques",
    "Simulação Maio 2024 – Diques + barragens",
    "Simulação Maio 2024 + 50%",
    COTAS_CENARIO,
  ],
}

/** Cenários oferecidos no comparador. Em Rio Grande só as simulações entre si: a ADA segue no resto do Dashboard. */
export const cenariosComparaveis = (mun: string): string[] =>
  (CENARIOS_CONFIG[mun] ?? []).filter(
    (c) => c !== COTAS_CENARIO && !(mun === "Rio Grande" && c === "Cenário ADA")
  )

/** Rótulo para os seletores estreitos do comparador: sem o prefixo comum às intervenções de Rio Grande. */
export const cenarioLabelCurto = (cen: string): string =>
  cenarioLabel(cen)
    .replace(/^Simulação Maio 2024 – /, "")
    .replace(/ \(Cota [^)]*\)$/, "")

export const INFRAESTRUTURA_CONFIG: Record<string, string[]> = {
  "Porto Alegre": [
    "Eixos Logradouros",
    "Lotes",
    "Quarteirões",
    "Terminais",
    "Rede Esgoto",
    "Paradas",
    "Ônibus",
    "Hidrantes",
    "Gás",
    "Bocas de Lobo",
    "Poste",
    "Edificações",
  ],
  "Rio Grande": [
    "Logradouros",
    "Quadras",
    "Terrenos",
    "Imóveis",
    "Prédios Públicos",
    "Segurança",
    "Edificações",
  ],
  Lajeado: [
    "Iluminação Pública",
    "Logradouros",
    "Lotes",
    "Quadras",
    "Edificações",
  ],
  "Eldorado do Sul": ["Edificações"],
}

export const MUNICIPIO_VIEW: Record<
  string,
  { center: [number, number]; zoom: number; pitch?: number; bearing?: number }
> = {
  "Visão Geral RS": { center: [-52.51632, -30.40681], zoom: 6.13 },
  "Eldorado do Sul": {
    center: [-51.33511, -30.00367],
    zoom: 11.57,
    pitch: 0,
    bearing: 0,
  },
  Lajeado: {
    center: [-51.95678, -29.45013],
    zoom: 12.57,
    pitch: 0,
    bearing: 0,
  },
  "Porto Alegre": {
    center: [-51.21824, -30.04355],
    zoom: 12.56,
    pitch: 0,
    bearing: 0,
  },
  "Rio Grande": {
    center: [-52.09554, -32.03596],
    zoom: 12.83,
    pitch: 0,
    bearing: 0,
  },
}

// ── Agricultura ──────────────────────────────────────────────────────────────
export const AGRI_COLORS: Record<string, string> = {
  Soja: "#D4A017",
  Arroz: "#4FC3F7",
  "Outras Lavouras Temporárias": "#AED581",
}

// Ano do MapBiomas usado como "atual" para a camada BASE de agricultura (sem cenario ativo)
export const AGRI_ANO_BASE = 2024

export const AGRI_BOUNDS: Record<
  string,
  [[number, number], [number, number], [number, number], [number, number]]
> = {
  Lajeado: [
    [-52.133728, -29.3962],
    [-51.913281, -29.3962],
    [-51.913281, -29.501303],
    [-52.133728, -29.501303],
  ],
  "Eldorado do Sul": [
    [-51.707387, -29.944082],
    [-51.256253, -29.944082],
    [-51.256253, -30.218697],
    [-51.707387, -30.218697],
  ],
  "Porto Alegre": [
    [-51.310422, -29.927643],
    [-51.006162, -29.927643],
    [-51.006162, -30.273944],
    [-51.310422, -30.273944],
  ],
  "Rio Grande": [
    [-52.69778, -31.76883],
    [-52.058269, -31.76883],
    [-52.058269, -32.648461],
    [-52.69778, -32.648461],
  ],
}

export const CENARIO_PERIODO: Record<string, string> = {
  lajeado___cenario_ada: "maio_2024",
  lajeado___cenario_27m: "maio_2024",
  lajeado___cenario_30m: "maio_2024",
  lajeado___simulacao_27m: "maio_2024",
  lajeado___simulacao_30m: "maio_2024",
  eldorado_do_sul___cenario_ada: "maio_2024",
  porto_alegre___cenario_ada: "maio_2024",
  porto_alegre___climada_evento_2024: "maio_2024",
  porto_alegre___simulacao_climada_evento_2024: "maio_2024",
  rio_grande___cenario_ada: "maio_2024",
  rio_grande___cenario_maio_2024: "maio_2024",
  rio_grande___cenario_maio_2024_50: "maio_2024",
  rio_grande___simulacao_maio_2024: "maio_2024",
  rio_grande___simulacao_maio_2024_50: "maio_2024",
  rio_grande___simulacao_de_maio_de_2024_sem_intervencao: "maio_2024",
  rio_grande___simulacao_de_maio_de_2024_diques: "maio_2024",
  rio_grande___simulacao_de_maio_de_2024_diques_barragens: "maio_2024",
  rio_grande___simulacao_maio_2024_sem_intervencao: "maio_2024",
  rio_grande___simulacao_maio_2024_diques: "maio_2024",
  rio_grande___simulacao_maio_2024_diques_barragens: "maio_2024",
}

export interface ImpactoCoef {
  coef: number
  status: string
  nota: string
}

// Coeficientes R$/ha por cultura × período — Fontes: CONAB Preços Mínimos 2024, EMATER-RS
export const IMPACTO_AGRICOLA: Record<string, Record<string, ImpactoCoef>> = {
  maio_2024: {
    Soja: {
      coef: 1100,
      status: "Colhida (fev–abr/2024)",
      nota: "Compactação do solo e insumos para próxima safra",
    },
    Arroz: {
      coef: 1100,
      status: "Colhido (fev–abr/2024)",
      nota: "Compactação do solo e infraestrutura de irrigação",
    },
    "Outras Lavouras Temporárias": {
      coef: 1400,
      status: "Plantio inicial (mai–jun/2024)",
      nota: "Trigo/aveia: perda de sementes e insumos de plantio",
    },
  },
}

// ── Saúde ────────────────────────────────────────────────────────────────────
export const STAFF_COLS = [
  "staff_acs_endemias",
  "staff_admin_gestao_apoio",
  "staff_diag_lab_imagem",
  "staff_enfermagem",
  "staff_farmacia",
  "staff_medicos",
  "staff_odontologia",
  "staff_outros",
  "staff_outros_superior_saude",
  "staff_servicos_gerais",
  "staff_transporte_urgencia",
]

const DEP_LABELS: Record<string, string> = {
  "1": "Federal",
  "2": "Estadual",
  "3": "Municipal",
  "4": "Privada",
}
export const normalizeDep = (val: string) => DEP_LABELS[val] || val

export const STAFF_LABELS: Record<string, string> = {
  staff_acs_endemias: "ACS/Endemias",
  staff_admin_gestao_apoio: "Admin/Gestão",
  staff_diag_lab_imagem: "Diag/Imagem",
  staff_enfermagem: "Enfermagem",
  staff_farmacia: "Farmácia",
  staff_medicos: "Médicos",
  staff_odontologia: "Odontologia",
  staff_outros: "Outros",
  staff_outros_superior_saude: "Outros (Sup.)",
  staff_servicos_gerais: "Serviços Gerais",
  staff_transporte_urgencia: "Transporte",
}

// Rótulo de EXIBIÇÃO de um cenário, quando difere da chave interna usada para
// estado/slug de arquivo (scenarioSlug -- ver lib/geo-utils.ts) e para casar
// com os dados já publicados (CENARIOS_CONFIG, PIORES_CENARIOS,
// CENARIO_PERIODO, danos_operacionais.json etc. continuam usando a chave
// interna sem alteração). Use cenarioLabel(cen) em todo texto visível ao
// usuário; nunca troque a chave interna só para "renomear" um cenário --
// quebraria o casamento com os arquivos *_ATINGIDOS_<slug>.geojson já
// publicados pelo pipeline.
const CENARIO_DISPLAY_LABEL: Record<string, string> = {
  "Climada Evento 2024": "Simulação Climada Evento 2024",
  "Simulação Climada Evento 2024": "Simulação Climada Evento 2024",
  "Cenário 27m": "Simulação 27m",
  "Cenário 30m": "Simulação 30m",
  "Cenário Maio 2024": "Simulação Maio 2024",
  "Cenário Maio 2024 + 50%": "Simulação Maio 2024 + 50%",
  "Simulação Maio 2024 – Sem intervenção":
    "Simulação Maio 2024 – Sem intervenção (Cota 2,62m)",
  "Simulação de Maio de 2024 – Sem intervenção":
    "Simulação Maio 2024 – Sem intervenção (Cota 2,62m)",
  "Simulação Maio 2024 – Diques": "Simulação Maio 2024 – Diques",
  "Simulação de Maio de 2024 – Diques": "Simulação Maio 2024 – Diques",
  "Simulação Maio 2024 – Diques + barragens":
    "Simulação Maio 2024 – Diques + barragens",
  "Simulação de Maio de 2024 – Diques + barragens":
    "Simulação Maio 2024 – Diques + barragens",
}
export const cenarioLabel = (cen: string): string => {
  if (cen === "Cenário ADA" || cen === "Cenario ADA") return "Cenário ADA"
  return CENARIO_DISPLAY_LABEL[cen] ?? cen
}

export const PIORES_CENARIOS: Record<string, string> = {
  "Eldorado do Sul": "Cenário ADA",
  Lajeado: "Cenário ADA",
  "Porto Alegre": "Cenário ADA",
  "Rio Grande": "Cenário ADA",
}

// Área Atingida na Visão Geral RS usa a mancha estadual única (ADA
// Estadual, evento de maio/2024 para todo o RS) em vez de somar o pior
// cenário de cada município (que podem ser eventos diferentes entre si) --
// ver pipeline/11_area_atingida.py, que grava essa mesma entrada dentro de
// cada município (para o detalhamento bater com o agregado) e também como
// entrada própria "Visão Geral RS" em area_atingida.json.
export const AREA_VISAO_GERAL_LABEL = "Visão Geral RS"
export const AREA_VISAO_GERAL_CENARIO = "ADA Estadual"

// ── Dano Físico (CLIMADA, protótipo) — camada de mapa ───────────────────────
// Só existe para Porto Alegre: é o único município com raster de profundidade
// (ver pipeline/climada_risco_prototipo.py) -- os outros 3 só têm polígono de
// extensão da mancha (atingido sim/não), sem lâmina d'água por ponto.
export const DANO_FISICO_MUNICIPIO = "Porto Alegre"
export const DANO_FISICO_RPS = [
  "RP10",
  "RP20",
  "RP50",
  "RP75",
  "RP100",
  "RP200",
  "RP500",
] as const

// Rampa de cor por "% do valor de reposição destruído" (0-100), usada no
// circle-color (interpolate) da camada -- do cinza (sem dano) ao vermelho
// escuro (destruição quase total), mesma leitura de calor das demais camadas.
export const DANO_FISICO_COLOR_STOPS: (string | number)[] = [
  0,
  "#cbd5e1",
  5,
  "#93c5fd",
  20,
  "#fbbf24",
  50,
  "#f97316",
  80,
  "#dc2626",
  100,
  "#7f1d1d",
]

// ── Mancha por Duração (CLIMADA, evento real maio/2024) ─────────────────────
// Só existe para o cenário "Climada Evento 2024" em Porto Alegre -- é o único
// dado por pixel disponível para esse evento observado (o CLIMADA só tem
// profundidade para os cenários sintéticos RP10..RP500, usados na camada Dano
// Físico acima; ver pipeline/gerar_mancha_duracao_climada.py). Paleta azul
// (Blues), deliberadamente distinta das demais (plasma da população,
// vermelho/laranja dos heatmaps e do Dano Físico).
export const MANCHA_DURACAO_CENARIO = "Simulação Climada Evento 2024"
export const isManchaDuracao = (cen: string): boolean =>
  cen === "Simulação Climada Evento 2024" || cen === "Climada Evento 2024"
export const MANCHA_DURACAO_GRADIENT_CSS =
  "linear-gradient(to right, #f7fbff, #c6dbef, #6baed6, #2171b5, #08306b)"

// ── Rasters de Profundidade de Intervenção (Rio Grande, Maio/2024) ─────────
export const ALTURA_SIMULACAO_RIO_GRANDE = {
  coords: [
    [-52.204013, -32.023926], // NW
    [-52.071023, -32.023926], // NE
    [-52.071023, -32.1052], // SE
    [-52.204013, -32.1052], // SW
  ] as [[number, number], [number, number], [number, number], [number, number]],
  legenda: [
    { label: "10–44 cm", cor: "#b8a1d9" },
    { label: "45–64 cm", cor: "#4b0082" },
    { label: "65–84 cm", cor: "#00ffff" },
    { label: "85–104 cm", cor: "#00ff00" },
    { label: "105–124 cm", cor: "#ffff00" },
    { label: "125–144 cm", cor: "#ff7f00" },
    { label: "≥145 cm", cor: "#ff0000" },
  ],
}

export const isIntervencaoRioGrande = (mun: string, cen: string): boolean => {
  if (mun !== "Rio Grande") return false
  return (
    cen.includes("Simulação") &&
    cen.includes("Maio 2024") &&
    (cen.includes("Diques") || cen.includes("Sem intervenção"))
  )
}
