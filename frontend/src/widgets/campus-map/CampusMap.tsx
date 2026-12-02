import {
  Circle,
  LayersControl,
  MapContainer,
  ScaleControl,
  TileLayer,
  Tooltip,
} from "react-leaflet";

import { env } from "@/shared/config/env";

const CAMPUS_RADIUS_METERS = 300;

export function CampusMap() {
  const center: [number, number] = [env.map.lat, env.map.lng];

  return (
    <MapContainer
      center={center}
      zoom={env.map.zoom}
      scrollWheelZoom
      className="h-full w-full"
    >
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name="OpenStreetMap">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Satélite (Esri)">
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        </LayersControl.BaseLayer>
      </LayersControl>

      <ScaleControl position="bottomleft" imperial={false} />

      <Circle
        center={center}
        radius={CAMPUS_RADIUS_METERS}
        pathOptions={{
          color: "#0f766e",
          weight: 2,
          fillColor: "#14b8a6",
          fillOpacity: 0.08,
        }}
      >
        <Tooltip direction="top" offset={[0, -8]}>
          Campus Universitario UAGRM · área de referencia
        </Tooltip>
      </Circle>
    </MapContainer>
  );
}
