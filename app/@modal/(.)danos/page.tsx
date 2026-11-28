import { VisaoGeralDanos } from "@/app/danos/VisaoGeralDanos"
import { RouteModal } from "@/components/RouteModal"

export default function DanosModal() {
  return (
    <RouteModal>
      <VisaoGeralDanos tipo="fisicos" />
    </RouteModal>
  )
}
