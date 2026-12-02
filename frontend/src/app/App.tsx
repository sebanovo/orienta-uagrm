import { HomePage } from "@/pages/HomePage";
import { env } from "@/shared/config/env";

export function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-700 text-white shadow-sm shadow-teal-900/20">
              <PinIcon />
            </span>
            <div>
              <p className="text-base font-bold tracking-tight text-slate-900">
                {env.appName}
              </p>
              <p className="text-xs text-slate-500">
                Sistema de Información Geográfica · UAGRM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-500 sm:inline">
              WGS84
            </span>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-700/10">
              Grupo 18
            </span>
          </div>
        </div>
      </header>

      <HomePage />

      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 lg:px-8">
          <span>GeoDjango · PostGIS · Leaflet · React + TypeScript</span>
          <span>Santa Cruz de la Sierra · Bolivia</span>
        </div>
      </footer>
    </div>
  );
}

function PinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  );
}
