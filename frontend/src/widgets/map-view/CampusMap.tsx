import { useEffect, useMemo } from "react";
import L from "leaflet";
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Marker,
  Polyline,
  ScaleControl,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
} from "react-leaflet";
import type { FeatureCollection, Geometry } from "geojson";

import type {
  ElementoProperties,
  MapaBase,
  MapaPayload,
  PosicionProperties,
  Ruta,
} from "@/entities/map";
import type { LivePosition } from "@/entities/live";

export interface MapFocus {
  lat: number;
  lng: number;
  zoom: number;
  nonce: number;
}

interface CampusMapProps {
  data: MapaPayload;
  activeCapas: Set<string>;
  query: string;
  showZonas: boolean;
  basemap: MapaBase | null;
  selectedId: string | null;
  focus: MapFocus | null;
  route: Ruta | null;
  userLocation: { lat: number; lng: number } | null;
  livePositions: LivePosition[];
  currentUserId?: number;
  onSelectElemento: (properties: ElementoProperties) => void;
  onSelectPosicion: (properties: PosicionProperties) => void;
}

const FUP_ICON = L.divIcon({
  className: "",
  html: `
    <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 8px 12px rgba(76,29,149,.35));">
      <div style="display:grid;place-items:center;width:42px;height:42px;border-radius:9999px;background:#7c3aed;color:white;border:3px solid white;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/></svg>
      </div>
      <span style="margin-top:4px;white-space:nowrap;border-radius:6px;background:#7c3aed;color:white;padding:2px 7px;font-size:10px;font-weight:700;font-family:inherit;">Sede Central FUP</span>
    </div>`,
  iconSize: [140, 70],
  iconAnchor: [70, 62],
});

const POI_ICON = (color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid white;box-shadow:0 2px 8px rgba(15,23,42,.35);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

export function CampusMap({
  data,
  activeCapas,
  query,
  showZonas,
  basemap,
  selectedId,
  focus,
  route,
  userLocation,
  livePositions,
  currentUserId,
  onSelectElemento,
  onSelectPosicion,
}: CampusMapProps) {
  const term = query.trim().toLowerCase();

  const elementos = useMemo<FeatureCollection<Geometry, ElementoProperties>>(
    () => ({
      type: "FeatureCollection",
      features: data.elementos.features.filter((feature) => {
        const properties = feature.properties;
        if (!properties || !activeCapas.has(properties.capa.codigo)) {
          return false;
        }
        if (!term) {
          return true;
        }
        return `${properties.nombre} ${properties.categoria} ${properties.capa.nombre}`
          .toLowerCase()
          .includes(term);
      }),
    }),
    [data.elementos, activeCapas, term],
  );

  const posiciones = useMemo(
    () =>
      data.posiciones.features.filter((feature) => {
        const capa = feature.properties?.capa;
        if (capa && !activeCapas.has(capa.codigo)) {
          return false;
        }
        if (!term) {
          return true;
        }
        return `${feature.properties?.nombre} ${feature.properties?.codigo} ${feature.properties?.categoria}`
          .toLowerCase()
          .includes(term);
      }),
    [data.posiciones, activeCapas, term],
  );

  const fup = posiciones.find(
    (feature) => feature.properties?.codigo === "FUP",
  );
  const otrasPosiciones = posiciones.filter(
    (feature) => feature.properties?.codigo !== "FUP",
  );

  const focusKey = `${focus?.lat}-${focus?.lng}-${focus?.zoom}-${focus?.nonce}`;
  const capasKey = [...activeCapas].sort().join(",");

  return (
    <MapContainer
      center={[data.centro.lat, data.centro.lng]}
      zoom={data.centro.zoom}
      zoomControl={false}
      className="h-full w-full"
      preferCanvas
      scrollWheelZoom
    >
      {basemap ? (
        <TileLayer
          key={basemap.slug}
          url={basemap.url}
          attribution={basemap.atribucion}
          maxZoom={basemap.max_zoom}
        />
      ) : null}

      {showZonas
        ? data.zonas.features.map((zona) => (
            <GeoJSON
              key={`zona-${zona.properties?.codigo}`}
              data={zona}
              style={{
                color: zona.properties?.color ?? "#0ea5e9",
                weight: 1.5,
                dashArray: "6 5",
                fillColor: zona.properties?.color ?? "#0ea5e9",
                fillOpacity: 0.05,
              }}
            />
          ))
        : null}

      <GeoJSON
        key={`elementos-${capasKey}-${term}`}
        data={elementos}
        style={(feature) => {
          const estilo = feature?.properties?.estilo;
          return {
            color: estilo?.color ?? "#2563eb",
            weight: selectedId === `elemento-${feature?.properties?.id}` ? 3 : 1.2,
            fillColor: estilo?.color_relleno ?? "#2563eb",
            fillOpacity:
              selectedId === `elemento-${feature?.properties?.id}`
                ? 0.55
                : (estilo?.opacidad ?? 0.18),
            dashArray: estilo?.patron === "dash" ? "5 4" : undefined,
          };
        }}
        onEachFeature={(feature, layer) => {
          layer.on("click", () => {
            if (feature.properties) {
              onSelectElemento(feature.properties as ElementoProperties);
            }
          });
          layer.bindTooltip(feature.properties?.nombre ?? "Edificio", {
            sticky: true,
            direction: "top",
            opacity: 0.95,
          });
        }}
      />

      {fup ? (
        <Marker
          position={[
            fup.geometry.coordinates[1],
            fup.geometry.coordinates[0],
          ]}
          icon={FUP_ICON}
          eventHandlers={{
            click: () => onSelectPosicion(fup.properties),
          }}
        />
      ) : null}

      {otrasPosiciones.map((posicion) => {
        if (!posicion.geometry || !posicion.properties) {
          return null;
        }
        const [lng, lat] = posicion.geometry.coordinates;
        const color = posicion.properties.capa?.color ?? "#0f766e";
        return (
          <Marker
            key={posicion.properties.codigo}
            position={[lat, lng]}
            icon={POI_ICON(color)}
            eventHandlers={{
              click: () => onSelectPosicion(posicion.properties),
            }}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              {posicion.properties.nombre}
            </Tooltip>
          </Marker>
        );
      })}

      {route ? (
        <>
          <Polyline
            positions={route.geometria.coordinates.map(([lng, lat]) => [
              lat,
              lng,
            ])}
            pathOptions={{
              color: "#1d4ed8",
              weight: 6,
              opacity: 0.9,
              lineCap: "round",
            }}
          />
          {route.origen ? (
            <CircleMarker
              center={[route.origen.lat, route.origen.lng]}
              radius={8}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#1d4ed8",
                fillOpacity: 1,
                weight: 3,
              }}
            >
              <Tooltip direction="top">Salida: {route.origen.nombre}</Tooltip>
            </CircleMarker>
          ) : null}
          {route.destino ? (
            <CircleMarker
              center={[route.destino.lat, route.destino.lng]}
              radius={9}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#7c3aed",
                fillOpacity: 1,
                weight: 3,
              }}
            >
              <Tooltip direction="top">Destino: {route.destino.nombre}</Tooltip>
            </CircleMarker>
          ) : null}
        </>
      ) : null}

      {livePositions.map((position) => (
        <CircleMarker
          key={`live-${position.usuario_id}`}
          center={[position.lat, position.lng]}
          radius={8}
          pathOptions={{
            color: "#ffffff",
            fillColor:
              position.usuario_id === currentUserId ? "#1d4ed8" : "#f59e0b",
            fillOpacity: 1,
            weight: 3,
          }}
        >
          <Tooltip direction="top">
            {position.nombre}
            {position.usuario_id === currentUserId ? " (tú)" : ""}
            {position.precision_m !== null
              ? ` · ±${Math.round(position.precision_m)} m`
              : ""}
          </Tooltip>
        </CircleMarker>
      ))}

      {userLocation ? (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={9}
          pathOptions={{
            color: "#ffffff",
            fillColor: "#0ea5e9",
            fillOpacity: 1,
            weight: 4,
          }}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            Mi ubicación
          </Tooltip>
        </CircleMarker>
      ) : null}

      <MapController focus={focus} focusKey={focusKey} />
      <ZoomControl position="bottomright" />
      <ScaleControl position="bottomleft" imperial={false} />
    </MapContainer>
  );
}

function MapController({
  focus,
  focusKey,
}: {
  focus: MapFocus | null;
  focusKey: string;
}) {
  const map = useMap();

  useEffect(() => {
    if (!focus) {
      return;
    }
    map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 1.1 });
  }, [focus, focusKey, map]);

  useEffect(() => {
    const resize = () => map.invalidateSize();
    const timer = window.setTimeout(resize, 250);
    window.addEventListener("resize", resize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", resize);
    };
  }, [map]);

  return null;
}
