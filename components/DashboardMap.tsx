"use client"
import { useRef } from "react"
import Map, { NavigationControl } from "react-map-gl/maplibre"
import { setWorkerUrl } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import type { DashboardState } from "@/hooks/useDashboard"
import { MapControls } from "@/components/map/MapControls"
import { PopulacaoLayer, MapAnchors } from "@/components/map/BaseLayers"
import { ManchaCotaLayers } from "@/components/map/ManchaCotaLayers"
import { AgriculturaLayer } from "@/components/map/AgriculturaLayer"
import { ResidenciasLayer } from "@/components/map/ResidenciasLayer"
import { InfraLayers } from "@/components/map/InfraLayers"
import { HeatmapLayers } from "@/components/map/HeatmapLayers"
import { PontosLayers } from "@/components/map/PontosLayers"

// MapLibre 6 é só ESM: com bundler o worker precisa de URL explícita
setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString()
)

interface Props {
  dash: DashboardState
}

/**
 * Mapa principal. As camadas vivem em components/map/, montadas aqui na ordem
 * da pilha (a ordem visual real é garantida pelas âncoras `anchor-*` de MapAnchors):
 * véu claro / população < âncoras < mancha/cota < agricultura < infra < heatmaps < pontos.
 */
export function DashboardMap({ dash }: Props) {
  const {
    mapRef,
    setMapReady,
    renderMunicipio,
    cursor,
    setCursor,
    isTransitioning,
    interactiveLayerIds,
    handleMapClick,
    showDanoFisico,
  } = dash

  const estiloReaplicadoRef = useRef(false)

  const mostraDanoFisico =
    showDanoFisico && renderMunicipio === "Porto Alegre" && !isTransitioning

  return (
    <div className="absolute inset-0 z-0">
      <Map
        ref={mapRef}
        initialViewState={dash.initialViewState}
        mapStyle="https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"
        onError={(ev) => {
          const map = ev.target
          if (!estiloReaplicadoRef.current && !map.isStyleLoaded()) {
            estiloReaplicadoRef.current = true
            setTimeout(
              () =>
                map.setStyle(
                  "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"
                ),
              1500
            )
          }
        }}
        interactiveLayerIds={interactiveLayerIds}
        onClick={handleMapClick}
        cursor={cursor}
        onMouseEnter={() => setCursor("pointer")}
        onMouseLeave={() => setCursor("grab")}
        onLoad={() => {
          setMapReady(true)
        }}
        onMoveEnd={dash.handleMapMoveEnd}
        maxPitch={0}
        dragRotate={false}
        pitchWithRotate={false}
        touchPitch={false}
        attributionControl={false}
      >
        <NavigationControl
          position="bottom-right"
          style={{
            display: "flex",
            flexDirection: "column",
            height: 84,
            width: 30,
            borderRadius: 6,
            overflow: "hidden",
            boxShadow: "0 0 0 1.5px rgba(0, 0, 0, 0.08)",
            backgroundColor: "rgba(255, 255, 255, 0.95)",
            border: "none",
            margin: "0 8px 8px 0",
          }}
        />

        <MapControls dash={dash} />

        <MapAnchors />
        <PopulacaoLayer dash={dash} />
        <ManchaCotaLayers dash={dash} />
        <AgriculturaLayer dash={dash} />
        <ResidenciasLayer dash={dash} />
        <InfraLayers dash={dash} />
        <HeatmapLayers dash={dash} />
        <PontosLayers dash={dash} mostraDanoFisico={mostraDanoFisico} />
      </Map>
    </div>
  )
}
