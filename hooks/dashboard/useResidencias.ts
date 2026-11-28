import { useEffect, useState } from "react"
import { MUNICIPIOS } from "@/lib/constants"
import { slugify } from "@/lib/geo-utils"
import type { ResidenciasResumo } from "@/lib/residencias"

/**
 * Resumo de residências do município (ou dos 4, na Visão Geral -- só entrega com
 * os 4 completos). Números de um município anterior nunca são devolvidos.
 */
export function useResidencias(municipio: string, isVisaoGeral: boolean) {
  const [estado, setEstado] = useState<{
    chave: string
    resumos: ResidenciasResumo[]
    erro: boolean
  }>({ chave: "", resumos: [], erro: false })

  useEffect(() => {
    const controller = new AbortController()
    const muns = isVisaoGeral
      ? MUNICIPIOS
      : MUNICIPIOS.filter((m) => m === municipio)
    Promise.all(
      muns.map(async (m) => {
        const url = `/dados_convertidos/${slugify(m)}/residencias_resumo.json`
        const r = await fetch(url, { signal: controller.signal })
        if (!r.ok) throw new Error(`${url}: ${r.status}`)
        return (await r.json()) as ResidenciasResumo
      })
    )
      .then((resumos) => {
        if (!controller.signal.aborted)
          setEstado({ chave: municipio, resumos, erro: false })
      })
      .catch((e) => {
        if (controller.signal.aborted) return
        console.error(e)
        setEstado({ chave: municipio, resumos: [], erro: true })
      })
    return () => controller.abort()
  }, [municipio, isVisaoGeral])

  const atual = estado.chave === municipio
  return {
    resumos: atual ? estado.resumos : [],
    carregando: !atual,
    erro: atual && estado.erro,
  }
}
