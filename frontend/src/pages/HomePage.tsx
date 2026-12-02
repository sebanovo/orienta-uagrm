import { env } from "@/shared/config/env";
import { CampusMap } from "@/widgets/campus-map";
import { HealthStatusCard } from "@/widgets/health-status";

const COORDINATES = `${env.map.lat.toFixed(5)}, ${env.map.lng.toFixed(5)}`;

export function HomePage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 lg:px-8">
      <section className="mb-6 flex flex-col gap-2">
        <span className="text-[11px] font-semibold tracking-[0.18em] text-teal-700 uppercase">
          Proyecto final de SIG · UAGRM
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Ubica cada espacio del campus en segundos
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          Mapa interactivo del campus central y los módulos. La aplicación consulta
          la API GeoDjango + PostGIS y muestra el estado de los servicios en tiempo
          real.
        </p>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <MapIcon />
              Mapa del campus
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px]">
                EPSG:4326
              </span>
              <span className="hidden sm:inline">OSM / Esri</span>
            </div>
          </header>

          <div className="h-[480px] w-full sm:h-[540px] lg:h-[600px]">
            <CampusMap />
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500">
            <span>
              Centro: <span className="font-mono">{COORDINATES}</span>
            </span>
            <span>Datos vectoriales en WGS84</span>
          </footer>
        </section>

        <aside className="flex flex-col gap-6">
          <HealthStatusCard />
          <LayerCard />
        </aside>
      </div>
    </main>
  );
}

function LayerCard() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Capa asignada
          </p>
          <h2 className="mt-0.5 text-base font-semibold text-slate-900">
            Grupo 18 · Capa 7
          </h2>
        </div>
        <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-700/10">
          En digitalización
        </span>
      </div>

      <p className="mt-3 text-sm leading-snug font-medium text-slate-800">
        Federación Universitaria de Profesores y Asociaciones de Docentes
        Facultativos
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        Ubicación de la FUP y de las asociaciones docentes facultativas en el
        campus central y los módulos.
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
        <div>
          <dt className="text-slate-400">Geometrías</dt>
          <dd className="mt-0.5 font-medium text-slate-700">
            Punto · Línea · Polígono
          </dd>
        </div>
        <div>
          <dt className="text-slate-400">Referencia</dt>
          <dd className="mt-0.5 font-medium text-slate-700">WGS84</dd>
        </div>
        <div>
          <dt className="text-slate-400">Consultas</dt>
          <dd className="mt-0.5 font-medium text-slate-700">Espaciales</dd>
        </div>
        <div>
          <dt className="text-slate-400">Base de datos</dt>
          <dd className="mt-0.5 font-medium text-slate-700">PostGIS</dd>
        </div>
      </dl>
    </section>
  );
}

function MapIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-teal-700"
      aria-hidden="true"
    >
      <path d="m9 18-6 3V6l6-3 6 3 6-3v15l-6 3-6-3Z" />
      <path d="M9 3v15M15 6v15" />
    </svg>
  );
}
