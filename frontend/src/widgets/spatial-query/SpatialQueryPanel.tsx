import { useEffect, useRef, useState } from "react";
import {
  Building2,
  ChevronRight,
  Layers,
  LocateFixed,
  MapPin,
  Ruler,
  SearchX,
  X,
} from "lucide-react";

import {
  fetchCercanos,
  fetchZonasContiene,
  type CercanosResponse,
  type ElementoProperties,
  type PosicionProperties,
} from "@/entities/map";
import { centroGeometria } from "@/shared/lib/geometry";
import { formatDistance } from "@/shared/lib/format";
import { Spinner } from "@/shared/ui/Feedback";
import { DynamicIcon } from "@/shared/ui/DynamicIcon";
import { cn } from "@/shared/lib/cn";

/** Máximo de elementos por consulta que admite la API. */
const LIMITE = 100;

const RADIOS = [100, 300, 500, 1_000];

const OPCION =
  "inline-flex h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-primary";
const ACTIVA = "bg-white text-primary shadow-sm";
const INACTIVA = "text-slate-600 hover:text-slate-900";

function textoRadio(valor: number): string {
  return valor >= 1000 ? `${valor / 1000} km` : `${valor} m`;
}

const CATEGORIAS = [
  { value: "", label: "Todas las categorías" },
  { value: "modulo", label: "Módulos / aulas" },
  { value: "facultad", label: "Facultades" },
  { value: "biblioteca", label: "Bibliotecas" },
  { value: "laboratorio", label: "Laboratorios" },
  { value: "comedor", label: "Comedores" },
  { value: "deporte", label: "Deportes" },
  { value: "oficina", label: "Oficinas" },
  { value: "gremial", label: "FUP / gremial" },
  { value: "parqueo", label: "Parqueos" },
];

type Resultado =
  | {
      kind: "elemento";
      item: ElementoProperties & { distancia_m: number };
      lat: number;
      lng: number;
    }
  | {
      kind: "posicion";
      item: PosicionProperties & { distancia_m: number };
      lat: number;
      lng: number;
    };

export function SpatialQueryPanel({
  open,
  onClose,
  centro,
  onSelectElemento,
  onSelectPosicion,
}: {
  open: boolean;
  onClose: () => void;
  centro: { lat: number; lng: number };
  onSelectElemento: (
    item: ElementoProperties,
    lat: number,
    lng: number,
  ) => void;
  onSelectPosicion: (
    item: PosicionProperties,
    lat: number,
    lng: number,
  ) => void;
}) {
  const [radio, setRadio] = useState(300);
  const [categoria, setCategoria] = useState("");
  const [punto, setPunto] = useState(centro);
  const [origen, setOrigen] = useState<"centro" | "gps">("centro");
  const [data, setData] = useState<CercanosResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const peticion = useRef(0);

  const buscar = async (
    lat: number,
    lng: number,
    radius = radio,
    category = categoria,
  ) => {
    const actual = ++peticion.current;
    setLoading(true);
    setError(null);
    try {
      const [cercanos, zonas] = await Promise.all([
        fetchCercanos({
          lat,
          lng,
          radio: radius,
          categoria: category || undefined,
          limite: LIMITE,
        }),
        fetchZonasContiene(lat, lng),
      ]);
      // Solo vale la última consulta: los filtros pueden cambiar rápido.
      if (actual === peticion.current) {
        setData({ ...cercanos, zonas: zonas.zonas });
      }
    } catch {
      if (actual === peticion.current) {
        setError("No se pudo ejecutar la consulta espacial.");
      }
    } finally {
      if (actual === peticion.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    setPunto(centro);
    setOrigen("centro");
    void buscar(centro.lat, centro.lng, radio, categoria);
    // Solo al abrir: cada filtro lanza su propia consulta al cambiar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) {
    return null;
  }

  const resultados: Resultado[] = data
    ? [
        ...data.posiciones.features.map((feature) => {
          const [lng, lat] = feature.geometry.coordinates;
          return {
            kind: "posicion" as const,
            item: feature.properties,
            lat,
            lng,
          };
        }),
        ...data.elementos.features.map((feature) => {
          const [lng, lat] = centroGeometria(feature.geometry, [
            punto.lng,
            punto.lat,
          ]);
          return {
            kind: "elemento" as const,
            item: feature.properties,
            lat,
            lng,
          };
        }),
      ].sort((a, b) => a.item.distancia_m - b.item.distancia_m)
    : [];

  const usarMiUbicacion = () => {
    if (!navigator.geolocation) {
      setError("El navegador no soporta geolocalización.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setPunto(next);
        setOrigen("gps");
        setLocating(false);
        void buscar(next.lat, next.lng);
      },
      () => {
        setLocating(false);
        setError("No se pudo obtener tu ubicación. Revisa los permisos.");
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const usarCentro = () => {
    setPunto(centro);
    setOrigen("centro");
    void buscar(centro.lat, centro.lng);
  };

  const seleccionar = (resultado: Resultado) => {
    if (resultado.kind === "elemento") {
      onSelectElemento(resultado.item, resultado.lat, resultado.lng);
    } else {
      onSelectPosicion(resultado.item, resultado.lat, resultado.lng);
    }
    onClose();
  };

  return (
    <aside
      aria-label="Consultas espaciales"
      className="absolute inset-x-2 bottom-6 z-40 flex max-h-[70%] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5 sm:inset-x-auto sm:top-32 sm:bottom-6 sm:left-3 sm:max-h-none sm:w-[390px] lg:top-20 lg:left-4"
    >
      <header className="flex shrink-0 items-center gap-3 py-3 pr-3 pl-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-fixed text-primary">
          <Ruler className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-slate-900">¿Qué hay cerca?</h2>
          <p className="truncate text-xs text-slate-500">
            {punto.lat.toFixed(5)}, {punto.lng.toFixed(5)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          aria-label="Cerrar consultas"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="scroll-fino flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="shrink-0 space-y-2.5 px-4 pb-3">
          <div
            role="group"
            aria-label="Punto de consulta"
            className="flex gap-1 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              aria-pressed={origen === "centro"}
              onClick={usarCentro}
              className={cn(OPCION, origen === "centro" ? ACTIVA : INACTIVA)}
            >
              <MapPin className="h-4 w-4 shrink-0" />
              Centro del campus
            </button>
            <button
              type="button"
              aria-pressed={origen === "gps"}
              onClick={usarMiUbicacion}
              disabled={locating}
              className={cn(OPCION, origen === "gps" ? ACTIVA : INACTIVA)}
            >
              {locating ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <LocateFixed className="h-4 w-4 shrink-0" />
              )}
              Mi ubicación
            </button>
          </div>

          <div
            role="group"
            aria-label="Radio de búsqueda"
            className="flex gap-1 rounded-xl bg-slate-100 p-1"
          >
            {RADIOS.map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={radio === value}
                onClick={() => {
                  setRadio(value);
                  void buscar(punto.lat, punto.lng, value);
                }}
                className={cn(OPCION, radio === value ? ACTIVA : INACTIVA)}
              >
                {textoRadio(value)}
              </button>
            ))}
          </div>

          <select
            aria-label="Categoría"
            value={categoria}
            onChange={(event) => {
              setCategoria(event.target.value);
              void buscar(punto.lat, punto.lng, radio, event.target.value);
            }}
            className="input-sig"
          >
            {CATEGORIAS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {error ? (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div
          role="status"
          className="sticky top-0 z-10 flex shrink-0 items-center gap-2 border-y border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-600"
        >
          {loading ? (
            <>
              <Spinner className="h-3.5 w-3.5" />
              Buscando…
            </>
          ) : data ? (
            <>
              <strong className="shrink-0 text-slate-900">
                {data.elementos.features.length >= LIMITE
                  ? `Los ${data.total} más cercanos`
                  : `${data.total} ${data.total === 1 ? "resultado" : "resultados"}`}
              </strong>
              <span className="ml-auto flex min-w-0 items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {data.zonas.length
                    ? data.zonas[0].properties?.nombre
                    : "Fuera de zonas de monitoreo"}
                </span>
              </span>
            </>
          ) : null}
        </div>

        <ul className={cn("p-2 transition-opacity", loading && "opacity-50")}>
          {resultados.map((resultado) => {
            const color = resultado.item.capa?.color ?? "#2563eb";
            return (
              <li key={`${resultado.kind}-${resultado.item.id}`}>
                <button
                  type="button"
                  onClick={() => seleccionar(resultado)}
                  className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                    style={{ backgroundColor: `${color}16`, color }}
                  >
                    {resultado.kind === "elemento" ? (
                      <Building2 className="h-5 w-5" />
                    ) : (
                      <DynamicIcon name="map-pin" className="h-5 w-5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-800">
                      {resultado.item.nombre}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {resultado.kind === "elemento"
                        ? resultado.item.capa?.nombre
                        : "Punto de interés"}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-primary-fixed px-2 py-0.5 text-xs font-semibold text-primary">
                    {formatDistance(Math.round(resultado.item.distancia_m))}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
                </button>
              </li>
            );
          })}
        </ul>
        {data && !loading && resultados.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 pb-8 text-center text-sm text-slate-500">
            <SearchX className="h-8 w-8 text-slate-400" />
            No hay elementos en {textoRadio(radio)}. Prueba con un radio mayor.
          </div>
        ) : null}
      </div>
    </aside>
  );
}
