import { useEffect, useState } from "react";
import {
  Building2,
  Crosshair,
  Layers,
  LocateFixed,
  MapPin,
  RefreshCw,
  Ruler,
  Search,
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
import { Badge } from "@/shared/ui/Badge";
import { Spinner } from "@/shared/ui/Feedback";
import { Button, buttonClass } from "@/shared/ui/Button";
import { DynamicIcon } from "@/shared/ui/DynamicIcon";
import { cn } from "@/shared/lib/cn";

const RADIOS = [100, 300, 500, 1_000];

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
  const [origenLabel, setOrigenLabel] = useState("Centro del campus");
  const [data, setData] = useState<CercanosResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buscar = async (
    lat: number,
    lng: number,
    radius = radio,
    category = categoria,
  ) => {
    setLoading(true);
    setError(null);
    try {
      const [cercanos, zonas] = await Promise.all([
        fetchCercanos({
          lat,
          lng,
          radio: radius,
          categoria: category || undefined,
        }),
        fetchZonasContiene(lat, lng),
      ]);
      setData({ ...cercanos, zonas: zonas.zonas });
    } catch {
      setError("No se pudo ejecutar la consulta espacial.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    setPunto(centro);
    setOrigenLabel("Centro del campus");
    void buscar(centro.lat, centro.lng, radio, categoria);
    // Solo al abrir: los cambios de radio/categoría se aplican con "Buscar".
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
        setOrigenLabel("Mi ubicación GPS");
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

  const seleccionar = (resultado: Resultado) => {
    if (resultado.kind === "elemento") {
      onSelectElemento(resultado.item, resultado.lat, resultado.lng);
    } else {
      onSelectPosicion(resultado.item, resultado.lat, resultado.lng);
    }
    onClose();
  };

  return (
    <aside className="absolute inset-x-2 bottom-20 z-40 max-h-[62vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:top-20 sm:bottom-6 sm:left-3 sm:max-h-none sm:w-[390px]">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-blue-700 uppercase">
            <Ruler className="h-3.5 w-3.5" />
            Consultas espaciales
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">
            ¿Qué hay cerca?
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            Resuelto por PostGIS con índice GiST, distancias en metros.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700"
          aria-label="Cerrar consultas"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-2xl bg-slate-50 p-3">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Punto de consulta
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Crosshair className="h-3.5 w-3.5 text-blue-600" />
            {origenLabel}
          </p>
          <p className="mt-1 font-mono text-[10px] text-slate-400">
            {punto.lat.toFixed(5)}, {punto.lng.toFixed(5)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={usarMiUbicacion}
              className={buttonClass("secondary", "sm")}
            >
              {locating ? (
                <Spinner className="h-3.5 w-3.5" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5" />
              )}
              Mi ubicación
            </button>
            <button
              type="button"
              onClick={() => {
                setPunto(centro);
                setOrigenLabel("Centro del campus");
                void buscar(centro.lat, centro.lng);
              }}
              className={buttonClass("secondary", "sm")}
            >
              <MapPin className="h-3.5 w-3.5" />
              Centro
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Radio de búsqueda
          </p>
          <div className="flex flex-wrap gap-1.5">
            {RADIOS.map((value) => (
              <button
                type="button"
                key={value}
                onClick={() => setRadio(value)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition",
                  radio === value
                    ? "bg-blue-700 text-white"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                )}
              >
                {value >= 1000 ? `${value / 1000} km` : `${value} m`}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Categoría
          </span>
          <select
            value={categoria}
            onChange={(event) => setCategoria(event.target.value)}
            className="input-sig"
          >
            {CATEGORIAS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <Button
          className="w-full"
          size="sm"
          onClick={() => void buscar(punto.lat, punto.lng)}
          disabled={loading}
        >
          {loading ? (
            <Spinner className="h-4 w-4 text-white" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          Buscar en {radio >= 1000 ? `${radio / 1000} km` : `${radio} m`}
        </Button>

        {error ? (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        ) : null}

        {data ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="blue">{data.total} resultados</Badge>
              {data.zonas.length ? (
                <Badge tone="emerald">
                  <Layers className="h-3 w-3" />
                  {data.zonas[0].properties?.nombre}
                </Badge>
              ) : (
                <Badge tone="slate">Fuera de zonas de monitoreo</Badge>
              )}
            </div>

            <div className="max-h-72 space-y-1 overflow-y-auto pr-0.5">
              {resultados.length ? (
                resultados.map((resultado) => (
                  <button
                    type="button"
                    key={`${resultado.kind}-${resultado.item.id}`}
                    onClick={() => seleccionar(resultado)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-slate-50"
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                      style={{
                        backgroundColor: `${resultado.item.capa?.color ?? "#2563eb"}16`,
                        color: resultado.item.capa?.color ?? "#2563eb",
                      }}
                    >
                      {resultado.kind === "elemento" ? (
                        <Building2 className="h-4 w-4" />
                      ) : (
                        <DynamicIcon name="map-pin" className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-800">
                        {resultado.item.nombre}
                      </span>
                      <span className="block truncate text-[10px] text-slate-400">
                        {resultado.kind === "elemento"
                          ? resultado.item.capa?.nombre
                          : "Punto de interés"}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-blue-700">
                      {formatDistance(resultado.item.distancia_m)}
                    </span>
                  </button>
                ))
              ) : (
                <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-400">
                  No hay elementos en este radio.
                </p>
              )}
            </div>
          </>
        ) : null}

        <button
          type="button"
          onClick={() => void buscar(punto.lat, punto.lng)}
          className="flex w-full items-center justify-center gap-1.5 text-[10px] font-medium text-slate-400 hover:text-blue-700"
        >
          <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
          Actualizar consulta
        </button>
      </div>
    </aside>
  );
}
