import { Box, Building2, Compass, Layers, Map, MapPin, Play, Users } from "lucide-react";
import type { ReactNode } from "react";
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import { Link } from "react-router-dom";

import { useMapa } from "@/entities/map";
import type { MapaPayload } from "@/entities/map";
import { formatNumber } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { buttonClass } from "@/shared/ui/Button";
import { LoadingBlock } from "@/shared/ui/Feedback";

/** Recorrido virtual, mapa y cifras del campus (datos de la API). */
export function CampusHighlights() {
  const { data, error } = useMapa();

  if (error) {
    return (
      <p role="alert" className="mt-12 text-center text-sm text-error">
        No se pudo cargar la información del campus.
      </p>
    );
  }
  if (!data) {
    return (
      <div className="mt-12">
        <LoadingBlock label="Cargando el campus universitario…" />
      </div>
    );
  }

  return (
    <>
      <section className="mt-12 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <VirtualTourCard image={data.recursos.campus_aerial} />
        <InteractiveMapCard data={data} />
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-3">
        <MiniStat
          icon={<Layers className="h-4 w-4" />}
          label="Capas SIG registradas"
          value={formatNumber(data.estadisticas.capas)}
        />
        <MiniStat
          icon={<Building2 className="h-4 w-4" />}
          label="Elementos georreferenciados"
          value={formatNumber(data.estadisticas.elementos)}
        />
        <MiniStat
          icon={<Users className="h-4 w-4" />}
          label="Recorridos y modelos inmersivos"
          value={formatNumber(
            data.estadisticas.recorridos + data.estadisticas.modelos,
          )}
        />
      </section>
    </>
  );
}

function VirtualTourCard({ image }: { image: string }) {
  return (
    <article className="group relative min-h-[300px] overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 shadow-sm">
      <img
        src={image}
        alt="Vista aérea del campus UAGRM"
        className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-slate-950/10" />
      <div className="relative flex h-full min-h-[300px] flex-col justify-between p-5">
        <div className="flex items-center gap-2">
          <Badge tone="blue" className="bg-white/90 text-blue-800 ring-white/40">
            <Box className="h-3 w-3" />
            Interactivo 360°
          </Badge>
          <Badge tone="slate" className="bg-slate-950/40 text-white ring-white/20">
            Inmersión digital
          </Badge>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-[0.18em] text-cyan-200 uppercase">
            Campus Central UAGRM
          </p>
          <h2 className="mt-1 max-w-sm text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Recorrido virtual 3D del campus
          </h2>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-white/70">
            Explora módulos, áreas verdes, pasillos y canchas con vistas
            panorámicas 360° antes de asistir a tus clases.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link to="/recorrido-3d" className={buttonClass("primary", "md")}>
              <Play className="h-4 w-4 fill-current" />
              Ver recorrido virtual 3D
            </Link>
            <Link
              to="/recorrido-3d#360"
              className={buttonClass("secondary", "md", "border-white/20 bg-white/10 text-white hover:bg-white/20")}
            >
              <Compass className="h-4 w-4" />
              360°
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function InteractiveMapCard({ data }: { data: MapaPayload }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 p-4">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            <Map className="h-3.5 w-3.5 text-blue-600" />
            Visor SIG en tiempo real
          </div>
          <h2 className="mt-1 text-base font-bold tracking-tight text-slate-900">
            Mapa interactivo del campus
          </h2>
        </div>
        <Badge tone="emerald" dot>
          GPS listo
        </Badge>
      </div>

      <div className="h-48 w-full overflow-hidden bg-slate-100">
        <MiniMap data={data} />
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-slate-100 p-3 text-center">
        <MiniMetric value={data.estadisticas.elementos} label="Módulos" />
        <MiniMetric value={data.estadisticas.posiciones} label="Accesos" />
        <MiniMetric value={100} label="% WGS84" />
      </div>

      <div className="mt-auto p-4">
        <p className="text-xs leading-relaxed text-slate-500">
          Geolocalización de cada edificio y servicio con cálculo de distancia y
          ruta accesible.
        </p>
        <Link to="/mapa" className={buttonClass("primary", "md", "mt-3 w-full")}>
          <MapPin className="h-4 w-4" />
          Abrir mapa interactivo
        </Link>
      </div>
    </article>
  );
}

function MiniMap({ data }: { data: MapaPayload }) {
  return (
    <MapContainer
      center={[data.centro.lat, data.centro.lng]}
      zoom={16}
      zoomControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      attributionControl={false}
      className="h-full w-full"
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <GeoJSON
        data={data.elementos}
        style={{
          color: "#3b82f6",
          weight: 0.8,
          fillColor: "#93c5fd",
          fillOpacity: 0.35,
        }}
      />
      {data.posiciones.features
        .filter((feature) => feature.properties?.codigo === "FUP")
        .map((feature) => (
          <CircleMarker
            key={feature.properties.id}
            center={[
              feature.geometry.coordinates[1],
              feature.geometry.coordinates[0],
            ]}
            radius={8}
            pathOptions={{
              color: "#ffffff",
              fillColor: "#7c3aed",
              fillOpacity: 1,
              weight: 3,
            }}
          >
            <Tooltip permanent direction="top">
              FUP
            </Tooltip>
          </CircleMarker>
        ))}
    </MapContainer>
  );
}

function MiniMetric({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="text-lg font-extrabold text-slate-900">
        {formatNumber(value)}
      </p>
      <p className="text-[10px] text-slate-400">{label}</p>
    </div>
  );
}

function MiniStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
        {icon}
      </span>
      <div>
        <p className="text-lg font-extrabold text-slate-900">{value}</p>
        <p className="text-[11px] text-slate-400">{label}</p>
      </div>
    </div>
  );
}
