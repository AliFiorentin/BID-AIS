import { VisaoGeralDanos } from "@/app/danos/VisaoGeralDanos"
import { RouteModal } from "@/components/RouteModal"

export default function PerdasModal() {
  return (
    <RouteModal>
      <VisaoGeralDanos tipo="perdas" />
    </RouteModal>
  )
}
