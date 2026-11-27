"use client"

import { useResidencias } from "@/hooks/dashboard/useResidencias"
import { CENARIOS_CONFIG, COTAS_CENARIO, cenarioLabel } from "@/lib/constants"
import { resultadoDoCenario } from "@/lib/residencias"
import { Section, DataTable, Note } from "./ui"
import { fmtBRL, fmtN, fmtRS } from "./helpers"

/** Domicílios atingidos e dano pela CEPAL do município ativo, por cenário (bloco próprio). */
export function ResidenciasSecao({ municipio }: { municipio: string }) {
  const { resumos, carregando } = useResidencias(municipio, false)
  const resumo = resumos[0]
  const cenarios = (CENARIOS_CONFIG[municipio] ?? []).filter(
    (c) => c !== COTAS_CENARIO
  )

  return (
    <Section
      id="residencias-danos"
      num="1A"
      title="Residências: Domicílios Atingidos e Dano (CEPAL)"
    >
      <Note type="info">
        Não somar com os danos físicos: aqui é a intensidade média de dano da
        CEPAL, não valor de reposição exposto.
      </Note>

      {carregando ? (
        <p className="text-sm text-slate-500">
          Carregando dados de residências…
        </p>
      ) : !resumo ? (
        <p className="text-sm text-slate-500">
          Dados de residências indisponíveis.
        </p>
      ) : (
        <>
          <DataTable
            rows={[
              [
                "Cenário",
                "Domicílios",
                "Apartamentos",
                "Dano",
                "Estrutura",
                "Bens",
                "Tipo",
              ],
              ...cenarios.map((cen) => {
                const r = resultadoDoCenario(resumo, cen, {
                  ativo: false,
                  k: 0,
                })
                if (!r)
                  return [cenarioLabel(cen), "—", "—", "—", "—", "—", "—"]
                return [
                  cenarioLabel(cen),
                  fmtN(r.domicilios),
                  fmtN(r.apartamentos),
                  fmtBRL(r.dano_brl),
                  fmtBRL(r.dano_estrutura_brl),
                  fmtBRL(r.dano_bens_brl),
                  r.tipo === "referencia" ? "Referência CEPAL" : "Extrapolação",
                ]
              }),
            ]}
          />
          <p className="text-[11px] text-slate-500">
            {municipio}: {fmtN(resumo.total.domicilios)} domicílios
            particulares; {fmtRS(resumo.valor_unitario_brl.total)} por moradia
            afetada. O valor por moradia é a média de 2024: não considera
            profundidade nem andar. Fonte: CNEFE/Censo 2022 (IBGE) e CEPAL
            (2024), Quadros 28 e 31.
          </p>
        </>
      )}
    </Section>
  )
}
