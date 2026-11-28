import { useEffect, useMemo, useState } from "react"
import { Source, Layer } from "react-map-gl/maplibre"
import { scenarioSlug, slugify } from "@/lib/geo-utils"
import {
  GRADE_ATINGIDOS,
  GRADE_SEM_ATINGIDO,
  GRADE_SEM_DADO,
  GRADE_TOTAL,
  gradeParaGeoJSON,
  type ResidenciasGrade,
} from "@/lib/residencias"
import type { DashboardState } from "@/hooks/useDashboard"

const rampa = (campo: string, paradas: [number, string][]) => [
  "interpolate",
  ["linear"],
  ["to-number", ["get", campo]],
  ...paradas.flat(),
]

// sd: por cota, sem dado; v = null: sem cenário (cor pelo total); v = 0: nenhum atingido.
const COR_CELULA = [
  "case",
  ["==", ["get", "sd"], true],
  GRADE_SEM_DADO,
  ["==", ["get", "v"], null],
  rampa("n", GRADE_TOTAL),
  ["==", ["get", "v"], 0],
  GRADE_SEM_ATINGIDO,
  rampa("v", GRADE_ATINGIDOS),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
] as any

/** Grade de ~100 m de domicílios (camada "Residências"), baixada só quando ligada. */
export function ResidenciasLayer({ dash }: { dash: DashboardState }) {
  const {
    camadas,
    municipio,
    renderMunicipio,
    cenario,
    mostraImpacto,
    cotasAtivo,
    nCotasAtingidas,
  } = dash

  const ativa =
    camadas.includes("Residências") &&
    municipio === renderMunicipio &&
    renderMunicipio !== "Visão Geral RS"
  const slug = ativa ? slugify(renderMunicipio) : null

  const [carregada, setCarregada] = useState<{
    slug: string
    grade: ResidenciasGrade
  } | null>(null)

  useEffect(() => {
    if (!slug) return
    const controller = new AbortController()
    const url = `/dados_convertidos/${slug}/residencias_grade.json`
    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`)
        return r.json()
      })
      .then((grade: ResidenciasGrade) => {
        if (!controller.signal.aborted) setCarregada({ slug, grade })
      })
      .catch((e) => {
        if (!controller.signal.aborted) console.error(e)
      })
    return () => controller.abort()
  }, [slug])

  const grade = carregada && carregada.slug === slug ? carregada.grade : null
  const k = cotasAtivo && mostraImpacto ? nCotasAtingidas : null
  const chave =
    !cotasAtivo && mostraImpacto ? scenarioSlug(renderMunicipio, cenario) : null

  const dados = useMemo(
    () =>
      grade
        ? gradeParaGeoJSON(grade, { chave, k })
        : { type: "FeatureCollection" as const, features: [] },
    [grade, chave, k]
  )

  if (!ativa) return null

  // A Source fica montada mesmo sem dados (ver comentário em AgriculturaLayer).
  return (
    <Source id="residencias-geo" type="geojson" data={dados}>
      <Layer
        id="residencias-fill"
        // acima da água por cota (que se reposiciona antes de anchor-infra):
        // senão as células atingidas ficariam escondidas sob a própria água
        beforeId="anchor-buildings"
        type="fill"
        paint={{ "fill-color": COR_CELULA, "fill-opacity": 0.7 }}
      />
    </Source>
  )
}
