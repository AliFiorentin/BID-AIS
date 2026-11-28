import { readFileSync } from "fs"
import { join } from "path"
import Link from "next/link"
import {
  Building2,
  GraduationCap,
  HeartPulse,
  House,
  Sigma,
  Users,
  Waves,
  Wheat,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import { Banner } from "@/components/danos/Banner"
import { CENARIOS_CONFIG, COTAS_CENARIO, cenarioLabel } from "@/lib/constants"
import {
  findCenarioData,
  linkDetalhe,
  scenarioSlug,
  slugify,
  type TipoDanos,
} from "@/lib/geo-utils"
import type { ResidenciasResumo } from "@/lib/residencias"
import { Section, SubTitle, DataTable, Note } from "./ui"
import { fmtBRL, fmtHa, fmtN, pct, scaleTo } from "./helpers"
import { getDanosPageData } from "./get-data"
import { SeletorCenario } from "./SeletorCenario"
import { BarrasHorizontais } from "./BarrasHorizontais"

const DIAS = 30
const CENARIO_ADA = "Cenário ADA"
const MUNICIPIOS_DANOS = [
  "Porto Alegre",
  "Eldorado do Sul",
  "Lajeado",
  "Rio Grande",
]

type Id =
  | "total"
  | "empresas"
  | "educacao"
  | "saude"
  | "residencias"
  | "domicilios"
  | "agricultura"
  | "edificacoes"
  | "populacao"
  // contagens e bases usadas só no texto dos cartões
  | "nEmpresas"
  | "nEscolas"
  | "nSaude"
  | "baseEdificacoes"
  | "basePopulacao"

/** Medidas de um município num cenário; ausente = sem dado. */
type Valores = Partial<Record<Id, number>>

type Formato = "moeda" | "inteiro" | "ha"

type Coluna = { id: Id; rotulo: string; formato: Formato; cor: string }

type Cartao = {
  id: Id
  titulo: string
  icone: LucideIcon
  detalhe: (v: Valores) => string
}

const texto = (valor: number | undefined, formato: Formato) =>
  valor === undefined
    ? "—"
    : formato === "moeda"
      ? fmtBRL(valor)
      : formato === "ha"
        ? fmtHa(valor)
        : fmtN(valor)

const contagem = (n: number | undefined, nome: string) =>
  n === undefined ? "sem dado" : `${fmtN(n)} ${nome}`

const parcela = (
  parte: number | undefined,
  todo: number | undefined,
  nome: string
) =>
  parte === undefined || !todo
    ? "sem dado"
    : `${pct(parte, todo)} de ${fmtN(todo)} ${nome}`

const doTotal = (id: Id) => (v: Valores) =>
  v[id] === undefined || !v.total
    ? "sem dado"
    : `${pct(v[id], v.total)} do total`

const CONFIG: Record<
  TipoDanos,
  {
    titulo: string
    subtitulo: string
    aviso: string
    principal: Id
    colunas: Coluna[]
    cartoes: Cartao[]
  }
> = {
  perdas: {
    titulo: "Visão Geral de Perdas Operacionais",
    subtitulo: "Produção e serviços interrompidos (método DaLA)",
    aviso: `Perdas com ${DIAS} dias efetivos de interrupção (a agricultura não depende da duração). São fluxo interrompido e não se somam à exposição física. Residências não têm perda operacional.`,
    principal: "total",
    colunas: [
      { id: "total", rotulo: "Total", formato: "moeda", cor: "#334155" },
      { id: "empresas", rotulo: "Empresas", formato: "moeda", cor: "#055071" },
      { id: "educacao", rotulo: "Educação", formato: "moeda", cor: "#2da8cc" },
      { id: "saude", rotulo: "Saúde", formato: "moeda", cor: "#e35d4b" },
      {
        id: "agricultura",
        rotulo: "Agricultura",
        formato: "moeda",
        cor: "#4d9e3a",
      },
    ],
    cartoes: [
      {
        id: "total",
        titulo: "Total",
        icone: Sigma,
        detalhe: () => "soma das quatro camadas",
      },
      {
        id: "empresas",
        titulo: "Empresas",
        icone: Building2,
        detalhe: doTotal("empresas"),
      },
      {
        id: "educacao",
        titulo: "Educação",
        icone: GraduationCap,
        detalhe: doTotal("educacao"),
      },
      {
        id: "saude",
        titulo: "Saúde",
        icone: HeartPulse,
        detalhe: doTotal("saude"),
      },
      {
        id: "agricultura",
        titulo: "Agricultura",
        icone: Wheat,
        detalhe: doTotal("agricultura"),
      },
    ],
  },
  fisicos: {
    titulo: "Visão Geral de Danos Físicos",
    subtitulo: "Exposição física e dano residencial por cenário de inundação",
    aviso:
      "Exposição física é o valor de reposição de empresas, educação e saúde dentro da mancha. O dano residencial é a estimativa média da CEPAL (referência no Cenário ADA, extrapolação nos demais) e não se soma à exposição. Agricultura é área sob água, sem valor em R$; população é estimativa WorldPop.",
    principal: "total",
    colunas: [
      {
        id: "total",
        rotulo: "Exposição física",
        formato: "moeda",
        cor: "#334155",
      },
      { id: "empresas", rotulo: "Empresas", formato: "moeda", cor: "#055071" },
      { id: "educacao", rotulo: "Educação", formato: "moeda", cor: "#2da8cc" },
      { id: "saude", rotulo: "Saúde", formato: "moeda", cor: "#e35d4b" },
      {
        id: "residencias",
        rotulo: "Dano residencial (CEPAL)",
        formato: "moeda",
        cor: "#4a3aa7",
      },
      {
        id: "domicilios",
        rotulo: "Domicílios atingidos",
        formato: "inteiro",
        cor: "#4a3aa7",
      },
      {
        id: "agricultura",
        rotulo: "Área agrícola atingida",
        formato: "ha",
        cor: "#4d9e3a",
      },
      {
        id: "edificacoes",
        rotulo: "Edificações atingidas",
        formato: "inteiro",
        cor: "#6b7280",
      },
      {
        id: "populacao",
        rotulo: "População atingida",
        formato: "inteiro",
        cor: "#7c3aed",
      },
    ],
    cartoes: [
      {
        id: "total",
        titulo: "Exposição física",
        icone: Waves,
        detalhe: () => "empresas, educação e saúde",
      },
      {
        id: "empresas",
        titulo: "Empresas",
        icone: Building2,
        detalhe: (v) => contagem(v.nEmpresas, "empresas atingidas"),
      },
      {
        id: "educacao",
        titulo: "Educação",
        icone: GraduationCap,
        detalhe: (v) => contagem(v.nEscolas, "escolas atingidas"),
      },
      {
        id: "saude",
        titulo: "Saúde",
        icone: HeartPulse,
        detalhe: (v) => contagem(v.nSaude, "unidades de saúde"),
      },
      {
        id: "residencias",
        titulo: "Residências (dano CEPAL)",
        icone: House,
        detalhe: (v) => contagem(v.domicilios, "domicílios atingidos"),
      },
      {
        id: "agricultura",
        titulo: "Agricultura",
        icone: Wheat,
        detalhe: () => "lavoura sob água",
      },
      {
        id: "edificacoes",
        titulo: "Edificações",
        icone: Wrench,
        detalhe: (v) =>
          parcela(v.edificacoes, v.baseEdificacoes, "edificações"),
      },
      {
        id: "populacao",
        titulo: "População atingida",
        icone: Users,
        detalhe: (v) => parcela(v.populacao, v.basePopulacao, "habitantes"),
      },
    ],
  },
}

/** JSON publicado pelo pipeline; null quando falta (a tela mostra "—"). */
function lerJson<T>(...partes: string[]): T | null {
  try {
    const arquivo = join(
      process.cwd(),
      "public",
      "dados_convertidos",
      ...partes
    )
    return JSON.parse(readFileSync(arquivo, "utf8")) as T
  } catch {
    return null
  }
}

type Populacao = Record<
  string,
  { pop_total: number; cenarios: Record<string, { pop_atingida: number }> }
>

type InfraPainel = Record<
  string,
  { base: { count: number }; cenarios: Record<string, { count: number }> }
>

function leitorPorCenario(tipo: TipoDanos) {
  const { dados, dadosFisicosCenarios } = getDanosPageData()
  const populacao =
    tipo === "fisicos" ? lerJson<Populacao>("populacao_atingida.json") : null

  return (mun: string): { cen: string; valores: Valores }[] => {
    const slug = slugify(mun)
    const fisicos = tipo === "fisicos"
    const residencias = fisicos
      ? lerJson<ResidenciasResumo>(slug, "residencias_resumo.json")
      : null
    const edificacoes = fisicos
      ? lerJson<InfraPainel>(slug, "infraestrutura_painel.json")?.[
          "Edificações"
        ]
      : undefined

    return (CENARIOS_CONFIG[mun] ?? [])
      .filter((c) => c !== COTAS_CENARIO)
      .map((cen) => {
        if (!fisicos) {
          const bruto = findCenarioData(dados[mun], cen)
          const p = bruto ? scaleTo(bruto, DIAS) : undefined
          return {
            cen,
            valores: {
              total: p?.total,
              empresas: p?.empresas_vab,
              educacao: p
                ? p.educacao_perdas + p.educacao_custo_adicional
                : undefined,
              saude: p?.saude_producao,
              agricultura: p?.agricultura_perdas,
            },
          }
        }
        const chave = scenarioSlug(mun, cen)
        const f = findCenarioData(dadosFisicosCenarios[mun], cen)
        const r = residencias?.cenarios[chave]
        const culturas = lerJson<Record<string, number>>(
          slug,
          "cenarios",
          `agricultura_stats_${chave}.json`
        )
        return {
          cen,
          valores: {
            total: f?.total,
            empresas: f?.empresas_valor_brl,
            educacao: f?.educacao_valor_brl,
            saude: f?.saude_valor_brl,
            nEmpresas: f?.empresas_atingidas,
            nEscolas: f?.educacao_atingidas,
            nSaude: f?.saude_atingidas,
            residencias: r?.dano_brl,
            domicilios: r?.domicilios,
            agricultura: culturas
              ? Object.values(culturas).reduce((s, v) => s + v, 0)
              : undefined,
            edificacoes: edificacoes?.cenarios[chave]?.count,
            baseEdificacoes: edificacoes?.base.count,
            populacao: findCenarioData(populacao?.[mun]?.cenarios, cen)
              ?.pop_atingida,
            basePopulacao: populacao?.[mun]?.pop_total,
          },
        }
      })
  }
}

/** Soma entre municípios (mesmo evento); uma medida sem dado em algum fica sem total. */
function somar(lista: Valores[]): Valores {
  const ids = new Set(lista.flatMap((v) => Object.keys(v) as Id[]))
  const total: Valores = {}
  ids.forEach((id) => {
    if (lista.every((v) => v[id] !== undefined))
      total[id] = lista.reduce((s, v) => s + (v[id] as number), 0)
  })
  return total
}

/**
 * Página inicial de um tipo (Perdas ou Danos Físicos): escolha de município e o
 * resumo dos resultados de todas as camadas. É onde os municípios são comparados.
 */
export function VisaoGeralDanos({ tipo }: { tipo: TipoDanos }) {
  const ler = leitorPorCenario(tipo)
  const c = CONFIG[tipo]
  const porMunicipio = MUNICIPIOS_DANOS.map((mun) => ({
    mun,
    cenarios: ler(mun),
  }))
  const ada = porMunicipio.map(({ mun, cenarios }) => ({
    mun,
    valores: cenarios.find((x) => x.cen === CENARIO_ADA)?.valores ?? {},
  }))
  const totais = somar(ada.map((a) => a.valores))
  const principal = c.colunas.find((col) => col.id === c.principal)!

  const linkMunicipio = (mun: string, cen: string) => (
    <Link
      key="m"
      href={linkDetalhe(tipo, mun, cen)}
      className="font-bold text-[#055071] underline underline-offset-2"
    >
      {mun}
    </Link>
  )

  return (
    <div className="min-h-screen bg-[#f0f7fa] font-sans text-slate-800">
      <Banner
        ativa={tipo}
        visaoGeral
        titulo={c.titulo}
        subtitulo={c.subtitulo}
        nota="4 municípios avaliados · Porto Alegre, Eldorado do Sul, Lajeado e Rio Grande"
      />

      <main className="mx-auto max-w-[1440px] px-6 py-10">
        <Section id="escolha" num="1" title="Escolha o município">
          <SeletorCenario
            tipo={tipo}
            municipios={ada.map(({ mun, valores }) => ({
              nome: mun,
              valor: texto(valores[principal.id], principal.formato),
              legenda: `${principal.rotulo} · Cenário ADA`,
            }))}
          />
        </Section>

        <Section
          id="resumo-ada"
          num="2"
          title="Resumo no Cenário ADA (maio/2024)"
        >
          <p className="mb-4">Soma dos 4 municípios, por camada.</p>
          <div
            className={`mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 ${
              c.cartoes.length === 5 ? "xl:grid-cols-5" : "xl:grid-cols-4"
            }`}
          >
            {c.cartoes.map((cartao) => {
              const col = c.colunas.find((x) => x.id === cartao.id)!
              const Icone = cartao.icone
              return (
                <div
                  key={cartao.id}
                  className="rounded-2xl border border-[#b3cdd8]/70 bg-white px-5 py-4 shadow-xs"
                >
                  <p className="flex items-center gap-1.5 text-[11px] font-black tracking-wider text-[#2f6a83] uppercase">
                    <Icone
                      size={14}
                      strokeWidth={2.5}
                      style={{ color: col.cor }}
                      aria-hidden
                    />
                    {cartao.titulo}
                  </p>
                  <p className="mt-2 text-2xl leading-none font-black text-slate-800">
                    {texto(totais[cartao.id], col.formato)}
                  </p>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {cartao.detalhe(totais)}
                  </p>
                </div>
              )
            })}
          </div>
          <Note type="warning">{c.aviso}</Note>
        </Section>

        <Section
          id="camadas"
          num="3"
          title="Resultados por camada no Cenário ADA"
        >
          <p className="mb-4">
            Os 4 municípios em cada camada. Cada gráfico tem escala própria.
          </p>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {c.colunas.map((col) => (
              <BarrasHorizontais
                key={col.id}
                titulo={col.rotulo}
                cor={col.cor}
                // em Perdas são 5 gráficos: o total ocupa duas colunas e fecha a grade
                className={
                  tipo === "perdas" && col.id === "total" ? "xl:col-span-2" : ""
                }
                itens={ada.map(({ mun, valores }) => ({
                  rotulo: mun,
                  valor: valores[col.id],
                  texto: texto(valores[col.id], col.formato),
                  href: linkDetalhe(tipo, mun, CENARIO_ADA),
                }))}
              />
            ))}
          </div>

          <SubTitle>Tabela por município</SubTitle>
          <DataTable
            rows={[
              ["Município", ...c.colunas.map((col) => col.rotulo)],
              ...ada.map(({ mun, valores }) => [
                linkMunicipio(mun, CENARIO_ADA),
                ...c.colunas.map((col) => texto(valores[col.id], col.formato)),
              ]),
              [
                <strong key="t">4 municípios</strong>,
                ...c.colunas.map((col) => (
                  <strong key={col.id}>
                    {texto(totais[col.id], col.formato)}
                  </strong>
                )),
              ],
            ]}
          />
        </Section>

        <Section
          id="comparativo"
          num="4"
          title="Comparativo de todos os cenários"
        >
          <p className="mb-4">
            {principal.rotulo} em cada cenário de cada município. Cada gráfico
            tem escala própria.
          </p>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {porMunicipio.map(({ mun, cenarios }) => (
              <BarrasHorizontais
                key={mun}
                titulo={mun}
                cor={principal.cor}
                itens={cenarios.map((x) => ({
                  rotulo: cenarioLabel(x.cen),
                  valor: x.valores[principal.id],
                  texto: texto(x.valores[principal.id], principal.formato),
                  href: linkDetalhe(tipo, mun, x.cen),
                }))}
              />
            ))}
          </div>
          <DataTable
            rows={[
              ["Município", "Cenário", ...c.colunas.map((col) => col.rotulo)],
              ...porMunicipio.flatMap(({ mun, cenarios }) =>
                cenarios.map((x) => [
                  linkMunicipio(mun, x.cen),
                  cenarioLabel(x.cen),
                  ...c.colunas.map((col) =>
                    texto(x.valores[col.id], col.formato)
                  ),
                ])
              ),
            ]}
          />
        </Section>
      </main>
    </div>
  )
}
