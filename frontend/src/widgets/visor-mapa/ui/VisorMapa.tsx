import type { Map as MapaLeaflet } from "leaflet";
import { useEffect, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
} from "react-leaflet";

import { CAPA_ACCESIBILIDAD, CATEGORIAS_MAPA } from "@/entities/edificio";
import type { ClaveCapa, Edificio } from "@/entities/edificio";
import { env } from "@/shared/config/env";
import type { LngLat } from "@/shared/lib/geo";
import {
  ES_TABLET,
  MOVIMIENTO_REDUCIDO,
  useMediaQuery,
} from "@/shared/lib/useMediaQuery";

import { ControlesMapa } from "./ControlesMapa";

const CENTRO: [number, number] = [env.map.lat, env.map.lng];
const ZOOM_EDIFICIO = 18;
/** Mitad del panel: el elemento queda centrado en la zona visible. */
const CORRIMIENTO = { panel: [210, 0], hoja: [0, 140] } as const;

const latLng = ([lng, lat]: LngLat): [number, number] => [lat, lng];

interface VisorMapaProps {
  edificios: readonly Edificio[];
  capas: ReadonlySet<ClaveCapa>;
  seleccionado: Edificio | null;
  onSeleccionar: (edificio: Edificio) => void;
  ruta: { coordenadas: LngLat[]; aproximada: boolean } | null;
  posicion: LngLat | null;
  ocultarControlesMovil: boolean;
}

export function VisorMapa({
  edificios,
  capas,
  seleccionado,
  onSeleccionar,
  ruta,
  posicion,
  ocultarControlesMovil,
}: VisorMapaProps) {
  const [mapa, setMapa] = useState<MapaLeaflet | null>(null);
  const tablet = useMediaQuery(ES_TABLET);
  const reducido = useMediaQuery(MOVIMIENTO_REDUCIDO);

  useEffect(() => {
    if (!mapa || !seleccionado) {
      return;
    }
    const zoom = Math.max(mapa.getZoom(), ZOOM_EDIFICIO);
    const [x, y] = tablet ? CORRIMIENTO.panel : CORRIMIENTO.hoja;
    const centro = mapa.unproject(
      mapa.project(latLng(seleccionado.centro), zoom).add([x, y]),
      zoom,
    );
    mapa.setView(centro, zoom, { animate: !reducido });
  }, [mapa, seleccionado, tablet, reducido]);

  useEffect(() => {
    if (mapa && ruta) {
      mapa.fitBounds(ruta.coordenadas.map(latLng), {
        paddingTopLeft: tablet ? [40, 160] : [30, 120],
        paddingBottomRight: tablet ? [460, 120] : [30, 470],
        maxZoom: ZOOM_EDIFICIO,
        animate: !reducido,
      });
    }
  }, [mapa, ruta, tablet, reducido]);

  return (
    <section
      aria-label="Mapa del campus"
      data-en-ruta={ruta ? "" : undefined}
      className="absolute inset-0"
    >
      <MapContainer
        ref={setMapa}
        center={CENTRO}
        zoom={env.map.zoom}
        zoomControl={false}
        className="size-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {edificios
          .filter(({ categoria }) => capas.has(categoria))
          .map((edificio) => (
            <FormaEdificio
              key={edificio.codigo}
              edificio={edificio}
              activo={edificio.codigo === seleccionado?.codigo}
              onSeleccionar={onSeleccionar}
            />
          ))}
        {capas.has(CAPA_ACCESIBILIDAD)
          ? edificios
              .filter(({ accesible }) => accesible)
              .map((edificio) => (
                <CircleMarker
                  key={edificio.codigo}
                  center={latLng(edificio.centro)}
                  radius={12}
                  className="marca-accesible"
                  pathOptions={{
                    color: "#006b5f",
                    weight: 3,
                    fillColor: "#6df5e1",
                    fillOpacity: 0.7,
                  }}
                  eventHandlers={{ click: () => onSeleccionar(edificio) }}
                >
                  <Tooltip direction="top">
                    {edificio.nombre}: acceso universal (ejemplo)
                  </Tooltip>
                </CircleMarker>
              ))
          : null}
        {ruta ? (
          <>
            <Polyline
              positions={ruta.coordenadas.map(latLng)}
              pathOptions={{ color: "#ffffff", weight: 10 }}
              interactive={false}
            />
            <Polyline
              positions={ruta.coordenadas.map(latLng)}
              className="linea-ruta"
              pathOptions={{
                color: "#2563eb",
                weight: 6,
                dashArray: ruta.aproximada ? "10 10" : undefined,
              }}
              interactive={false}
            />
          </>
        ) : null}
        {posicion ? (
          <CircleMarker
            center={latLng(posicion)}
            radius={9}
            interactive={false}
            className="marcador-posicion"
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: "#004ac6",
              fillOpacity: 1,
            }}
          />
        ) : null}
      </MapContainer>
      {mapa ? (
        <ControlesMapa
          mapa={mapa}
          centro={CENTRO}
          zoom={env.map.zoom}
          oculto={ocultarControlesMovil}
          enRuta={ruta !== null}
        />
      ) : null}
    </section>
  );
}

interface FormaEdificioProps {
  edificio: Edificio;
  activo: boolean;
  onSeleccionar: (edificio: Edificio) => void;
}

function FormaEdificio({ edificio, activo, onSeleccionar }: FormaEdificioProps) {
  const { color } = CATEGORIAS_MAPA[edificio.categoria];
  const { geometria } = edificio;
  const eventHandlers = { click: () => onSeleccionar(edificio) };
  // `permanent` no es reactivo en Leaflet: la key recrea la etiqueta.
  const etiqueta = (
    <Tooltip key={String(activo)} direction="top" permanent={activo}>
      {edificio.nombre}
    </Tooltip>
  );

  if (geometria.type === "Point") {
    return (
      <CircleMarker
        center={latLng(geometria.coordinates)}
        radius={activo ? 13 : 9}
        pathOptions={{
          color: activo ? "#131b2e" : "#ffffff",
          weight: activo ? 4 : 2,
          fillColor: color,
          fillOpacity: 1,
        }}
        eventHandlers={eventHandlers}
      >
        {etiqueta}
      </CircleMarker>
    );
  }

  return (
    <Polygon
      positions={geometria.coordinates.map((anillo) => anillo.map(latLng))}
      pathOptions={{
        color,
        weight: activo ? 5 : 2,
        fillColor: color,
        fillOpacity: activo ? 0.5 : 0.22,
      }}
      eventHandlers={eventHandlers}
    >
      {etiqueta}
    </Polygon>
  );
}
