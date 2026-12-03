import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Box,
  Building2,
  Compass,
  Layers,
  Map,
  MapPin,
  Navigation,
  Play,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { CircleMarker, GeoJSON, MapContainer, TileLayer, Tooltip } from "react-leaflet";

import { useMapa } from "@/entities/map";
import type { Acceso, MapaPayload } from "@/entities/map";
import { DynamicIcon } from "@/shared/ui/DynamicIcon";
import { Badge } from "@/shared/ui/Badge";
import { Button, buttonClass } from "@/shared/ui/Button";
import { LoadingBlock } from "@/shared/ui/Feedback";
import { formatNumber } from "@/shared/lib/format";

const QUICK_FILTERS = [
  { label: "Campus Central Abierto", icon: Compass, tone: "emerald" as const },
  { label: "Rutas de accesibilidad", icon: Navigation, tone: "blue" as const },
  { label: "Módulos activos hoy", icon: Building2, tone: "slate" as const },
  { label: "Líneas de micros y paradas", icon: MapPin, tone: "amber" as const },
];

export function HomePage() {
  const navigate = useNavigate();
  const { data, loading, error } = useMapa();
  const [query, setQuery] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/mapa?q=${encodeURIComponent(value)}` : "/mapa");
  };

  if (loading && !data) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-7">
        <LoadingBlock label="Cargando el campus universitario…" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-7">
        <div className="rounded-3xl border border-rose-100 bg-white p-8 text-center">
          <MapPin className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-3 text-lg font-bold">No se pudo cargar el campus</h1>
          <p className="mt-1 text-sm text-slate-500">
            {error ?? "Verifica la conexión con la API."}
          </p>
          <Link to="/mapa" className={buttonClass("primary", "md", "mt-4")}>
            Abrir visor
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-7 lg:py-8">
      <Hero query={query} setQuery={setQuery} onSubmit={submit} data={data} />

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-blue-600 uppercase">
              Directorio espacial
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Accesos rápidos por categoría
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            Selecciona un punto de interés para ubicarlo en el mapa.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {data.accesos.map((acceso) => (
            <AccessCard key={acceso.slug} acceso={acceso} />
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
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
    </main>
  );
}

function Hero({
  query,
  setQuery,
  onSubmit,
  data,
}: {
  query: string;
  setQuery: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  data: MapaPayload;
}) {
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-blue-100/80 bg-gradient-to-br from-blue-50 via-white to-cyan-50 px-5 py-7 shadow-sm sm:px-8 sm:py-9 lg:px-12 lg:py-10">
      <div className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-cyan-100/50 blur-3xl" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-slate-600 shadow-sm backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          SISTEMA DE INFORMACIÓN GEOGRÁFICA · CIUDAD UNIVERSITARIA
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
          Bienvenido al Campus Universitario UAGRM
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-[15px]">
          Encuentra facultades, laboratorios, aulas, oficinas de trámites y
          navega con indicaciones por voz en Santa Cruz, Bolivia.
        </p>

        <form
          onSubmit={onSubmit}
          className="mt-6 flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-blue-900/5 sm:flex-row"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="¿A dónde quieres ir? (Ej. Módulo 225, FUP, Biblioteca…)"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              aria-label="Buscar en el campus"
            />
          </div>
          <Button type="submit" className="shrink-0">
            <Search className="h-4 w-4" />
            Buscar en el Campus
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {QUICK_FILTERS.map((filter) => (
            <span
              key={filter.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/80 px-3 py-1.5 text-[10px] font-medium text-slate-500 shadow-sm"
            >
              <filter.icon className="h-3.5 w-3.5 text-blue-600" />
              {filter.label}
            </span>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-5 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-blue-600" />
            <strong className="text-slate-800">{data.estadisticas.capas}</strong>{" "}
            capas SIG
          </span>
          <span className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-blue-600" />
            <strong className="text-slate-800">
              {formatNumber(data.estadisticas.elementos)}
            </strong>{" "}
            elementos
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-blue-600" />
            <strong className="text-slate-800">
              {formatNumber(data.estadisticas.zonas)}
            </strong>{" "}
            zonas de monitoreo
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            WGS84
          </span>
        </div>
      </div>
    </section>
  );
}

function AccessCard({ acceso }: { acceso: Acceso }) {
  return (
    <Link
      to={`/mapa?capa=${acceso.capa}`}
      className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className="grid h-11 w-11 place-items-center rounded-2xl"
          style={{ backgroundColor: `${acceso.color}14`, color: acceso.color }}
        >
          <DynamicIcon name={acceso.icono} className="h-5 w-5" />
        </span>
        <Badge tone="slate" className="bg-slate-50 text-slate-500">
          {formatNumber(acceso.total)} {acceso.unidad}
        </Badge>
      </div>
      <h3 className="mt-3 text-[15px] font-bold tracking-tight text-slate-900">
        {acceso.titulo}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
        {acceso.descripcion}
      </p>
      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
        Explorar
        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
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
