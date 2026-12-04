import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Accessibility,
  Box,
  Check,
  ChevronRight,
  Clock,
  Compass,
  CornerUpRight,
  FileText,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  RadioTower,
  Ruler,
  Search,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Geometry } from "geojson";

import {
  fetchRutaDesde,
  useMapa,
  type ElementoProperties,
  type MapaBase,
  type MapaPayload,
  type PosicionProperties,
  type Ruta,
} from "@/entities/map";
import { useSession } from "@/entities/session";
import { useLivePositions } from "@/entities/live";
import { CarruselCapas } from "@/features/filtrar-capas";
import { DynamicIcon } from "@/shared/ui/DynamicIcon";
import { Modal } from "@/shared/ui/Modal";
import { PanelFlotante } from "@/shared/ui/PanelFlotante";
import { Button, buttonClass } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Spinner } from "@/shared/ui/Feedback";
import { cn } from "@/shared/lib/cn";
import { formatArea, formatDistance, formatNumber } from "@/shared/lib/format";
import { CampusMap, type MapFocus } from "@/widgets/map-view";
import { PlanosModal } from "@/widgets/planos-modal";
import { SpatialQueryPanel } from "@/widgets/spatial-query";

const CATEGORIA_LABEL: Record<string, string> = {
  facultad: "Facultad",
  modulo: "Módulo / aula",
  biblioteca: "Biblioteca",
  laboratorio: "Laboratorio",
  comedor: "Comedor / kiosco",
  deporte: "Campo deportivo",
  oficina: "Oficina",
  salud: "Salud",
  parqueo: "Parqueo",
  sanitario: "Sanitario",
  gremial: "Gremial / FUP",
  acceso: "Acceso",
  otro: "Edificio",
};

type Selected =
  | { kind: "elemento"; item: ElementoProperties }
  | { kind: "posicion"; item: PosicionProperties };

interface SearchResult {
  key: string;
  title: string;
  subtitle: string;
  icono: string;
  color: string;
  lat: number;
  lng: number;
  selected: Selected;
}

function centroGeometria(geometry: Geometry, fallback: [number, number]): [number, number] {
  const puntos: [number, number][] = [];
  const walk = (value: unknown) => {
    if (!Array.isArray(value)) {
      return;
    }
    if (typeof value[0] === "number" && typeof value[1] === "number") {
      puntos.push([value[0] as number, value[1] as number]);
      return;
    }
    value.forEach(walk);
  };
  walk((geometry as { coordinates?: unknown }).coordinates);
  if (!puntos.length) {
    return fallback;
  }
  return [
    puntos.reduce((sum, point) => sum + point[0], 0) / puntos.length,
    puntos.reduce((sum, point) => sum + point[1], 0) / puntos.length,
  ];
}

interface Destino {
  lat: number;
  lng: number;
  nombre: string;
}

/** Distancia en metros entre dos puntos WGS84 (fórmula del haversine). */
function distanciaM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** Zoom que deja ver la ruta completa según su largo. */
function zoomParaRuta(metros: number) {
  if (metros > 4_000) return 14;
  if (metros > 1_500) return 15;
  if (metros > 600) return 16;
  return 17;
}

function speak(text: string) {
  if (!("speechSynthesis" in window)) {
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "es-BO";
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

export function MapPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, recargar } = useMapa();
  const { user } = useSession();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [activeCapas, setActiveCapas] = useState<Set<string>>(new Set());
  const [initialized, setInitialized] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [basemapSlug, setBasemapSlug] = useState("osm");
  const [showZonas, setShowZonas] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [basemapOpen, setBasemapOpen] = useState(false);
  const [rutaActiva, setRutaActiva] = useState<Ruta | null>(null);
  const [calculandoRuta, setCalculandoRuta] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [floorOpen, setFloorOpen] = useState(false);
  const [activePlan, setActivePlan] = useState(0);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [locating, setLocating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [spatialOpen, setSpatialOpen] = useState(false);
  const [liveEnabled, setLiveEnabled] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const lastQueryRef = useRef("");
  const watchRef = useRef<number | null>(null);
  const live = useLivePositions(liveEnabled && Boolean(user));
  const sendLive = live.send;

  useEffect(() => {
    if (!liveEnabled) {
      return;
    }
    if (!user) {
      setLiveEnabled(false);
      setAviso("Inicia sesión para compartir tu ubicación en vivo.");
      return;
    }
    if (!navigator.geolocation) {
      setLiveEnabled(false);
      setAviso("Tu navegador no soporta geolocalización.");
      return;
    }

    watchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(location);
        sendLive(
          location.lat,
          location.lng,
          position.coords.accuracy,
        );
      },
      () => {
        setAviso("No se pudo obtener tu ubicación para el modo en vivo.");
        setLiveEnabled(false);
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 },
    );

    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
    };
  }, [liveEnabled, user, sendLive]);

  useEffect(() => {
    if (liveEnabled && live.status === "error") {
      setLiveEnabled(false);
      setAviso(
        "El WebSocket no pudo autenticarse. Inicia sesión nuevamente.",
      );
    }
  }, [live.status, liveEnabled]);

  useEffect(() => {
    if (!aviso) {
      return;
    }
    const timer = window.setTimeout(() => setAviso(null), 5_000);
    return () => window.clearTimeout(timer);
  }, [aviso]);

  useEffect(() => {
    if (!rutaActiva?.fuente || liveEnabled || !navigator.geolocation) {
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (position) =>
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      () => {},
      { enableHighAccuracy: true, maximumAge: 5_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [rutaActiva, liveEnabled]);

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  useEffect(() => {
    if (!data || initialized) {
      return;
    }
    const capaInicial = searchParams.get("capa");
    const capaValida = data.capas.some((capa) => capa.codigo === capaInicial);
    // Sin una capa en la URL, el mapa abre con todas desactivadas.
    setActiveCapas(new Set(capaInicial && capaValida ? [capaInicial] : []));
    const defaultMap = data.mapas_base.find((mapa) => mapa.por_defecto);
    if (defaultMap) {
      setBasemapSlug(defaultMap.slug);
    }
    setInitialized(true);
  }, [data, initialized, searchParams]);

  useEffect(() => {
    if (!data || !initialized) {
      return;
    }
    const capaParam = searchParams.get("capa");
    if (capaParam && data.capas.some((capa) => capa.codigo === capaParam)) {
      setActiveCapas(new Set([capaParam]));
    }
  }, [data, initialized, searchParams]);

  // Al elegir un lugar se enciende su capa; si no, no se vería en el mapa.
  useEffect(() => {
    const codigo = selected?.item.capa?.codigo;
    if (!codigo) {
      return;
    }
    setActiveCapas((current) =>
      current.has(codigo) ? current : new Set([...current, codigo]),
    );
  }, [selected]);

  useEffect(() => {
    if (!data || !initialized) {
      return;
    }
    const term = (searchParams.get("q") ?? "").trim().toLowerCase();
    if (!term) {
      lastQueryRef.current = "";
      return;
    }
    if (lastQueryRef.current === term) {
      return;
    }
    lastQueryRef.current = term;

    const posicion = data.posiciones.features.find((feature) =>
      `${feature.properties?.nombre} ${feature.properties?.codigo} ${feature.properties?.categoria}`
        .toLowerCase()
        .includes(term),
    );
    if (posicion) {
      const [lng, lat] = posicion.geometry.coordinates;
      setSelected({ kind: "posicion", item: posicion.properties });
      setFocus({ lat, lng, zoom: 18, nonce: Date.now() });
      return;
    }

    const elemento = data.elementos.features.find((feature) =>
      `${feature.properties?.nombre} ${feature.properties?.capa.nombre}`
        .toLowerCase()
        .includes(term),
    );
    if (elemento) {
      const [lng, lat] = centroGeometria(elemento.geometry, [
        data.centro.lng,
        data.centro.lat,
      ]);
      setSelected({ kind: "elemento", item: elemento.properties });
      setFocus({ lat, lng, zoom: 18, nonce: Date.now() });
    }
  }, [data, initialized, searchParams]);

  const basemap: MapaBase | null =
    data?.mapas_base.find((mapa) => mapa.slug === basemapSlug) ?? null;

  const ruta: Ruta | null = data?.rutas[0] ?? null;

  const results = useMemo<SearchResult[]>(() => {
    if (!data) {
      return [];
    }
    const term = query.trim().toLowerCase();
    if (!term) {
      return [];
    }
    const centro: [number, number] = [data.centro.lng, data.centro.lat];

    const posiciones = data.posiciones.features
      .filter((feature) =>
        `${feature.properties?.nombre} ${feature.properties?.codigo} ${feature.properties?.categoria}`
          .toLowerCase()
          .includes(term),
      )
      .slice(0, 3)
      .map((feature) => {
        const [lng, lat] = feature.geometry.coordinates;
        return {
          key: `posicion-${feature.properties.id}`,
          title: feature.properties.nombre,
          subtitle:
            CATEGORIA_LABEL[feature.properties.categoria] ?? "Punto de interés",
          icono: "map-pin",
          color: feature.properties.capa?.color ?? "#7c3aed",
          lat,
          lng,
          selected: { kind: "posicion", item: feature.properties } as Selected,
        };
      });

    const elementos = data.elementos.features
      .filter((feature) =>
        `${feature.properties?.nombre} ${feature.properties?.capa.nombre}`
          .toLowerCase()
          .includes(term),
      )
      .slice(0, 5)
      .map((feature) => {
        const [lng, lat] = centroGeometria(feature.geometry, centro);
        return {
          key: `elemento-${feature.properties.id}`,
          title: feature.properties.nombre,
          subtitle: feature.properties.capa.nombre,
          icono: "building",
          color: feature.properties.capa.color,
          lat,
          lng,
          selected: { kind: "elemento", item: feature.properties } as Selected,
        };
      });

    return [...posiciones, ...elementos];
  }, [data, query]);

  const selectAndFocus = (result: Selected, lat: number, lng: number) => {
    setSelected(result);
    setFocus({ lat, lng, zoom: 18, nonce: Date.now() });
  };

  const selectSearchResult = (result: SearchResult) => {
    selectAndFocus(result.selected, result.lat, result.lng);
  };

  const toggleCapa = (codigo: string) => {
    setActiveCapas((current) => {
      const next = new Set(current);
      if (next.has(codigo)) {
        next.delete(codigo);
      } else {
        next.add(codigo);
      }
      return next;
    });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(location);
        setFocus({ ...location, zoom: 18, nonce: Date.now() });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const toggleLive = () => {
    if (liveEnabled) {
      setLiveEnabled(false);
      setAviso(null);
      return;
    }
    if (!user) {
      setAviso("Inicia sesión para compartir tu ubicación en vivo.");
      return;
    }
    if (!window.isSecureContext) {
      setAviso(
        "La geolocalización requiere HTTPS o ejecutar en localhost.",
      );
      return;
    }
    setAviso(null);
    setLiveEnabled(true);
  };

  const openSpatial = () => {
    setSpatialOpen(true);
    setSelected(null);
    setRutaActiva(null);
  };

  const destinoSeleccionado = (): Destino | null => {
    if (!data || !selected) {
      return null;
    }
    if (selected.kind === "posicion") {
      const feature = data.posiciones.features.find(
        (f) => f.properties?.id === selected.item.id,
      );
      if (!feature) {
        return null;
      }
      const [lng, lat] = feature.geometry.coordinates;
      return { lat, lng, nombre: selected.item.nombre };
    }
    const feature = data.elementos.features.find(
      (f) => f.properties?.id === selected.item.id,
    );
    if (!feature) {
      return null;
    }
    const [lng, lat] = centroGeometria(feature.geometry, [
      data.centro.lng,
      data.centro.lat,
    ]);
    return { lat, lng, nombre: selected.item.nombre };
  };

  const mostrarRuta = (nueva: Ruta) => {
    setRutaActiva(nueva);
    setSpatialOpen(false);
    setSelected(null);
    const { origen, destino } = nueva;
    if (origen && destino) {
      setFocus({
        lat: (origen.lat + destino.lat) / 2,
        lng: (origen.lng + destino.lng) / 2,
        zoom: zoomParaRuta(nueva.distancia_m),
        nonce: Date.now(),
      });
    }
  };

  // Sin GPS solo queda la ruta de ejemplo, y solo si va al mismo destino.
  const sinUbicacion = (motivo: string, destino: Destino) => {
    const mismoDestino =
      ruta?.destino && distanciaM(ruta.destino, destino) < 5;
    if (ruta && mismoDestino) {
      mostrarRuta(ruta);
      setAviso(`${motivo} Se muestra la ruta de ejemplo desde ${ruta.origen?.nombre ?? "el campus"}.`);
      return;
    }
    setAviso(motivo);
  };

  const startRoute = () => {
    const destino = destinoSeleccionado() ?? ruta?.destino ?? null;
    if (!destino || calculandoRuta) {
      return;
    }
    if (!window.isSecureContext || !navigator.geolocation) {
      sinUbicacion(
        "Este navegador no permite leer tu ubicación (requiere HTTPS).",
        destino,
      );
      return;
    }
    setCalculandoRuta(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const origen = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(origen);
        try {
          const nueva = await fetchRutaDesde({ origen, destino });
          mostrarRuta(nueva);
          if (nueva.fuente === "linea_recta") {
            setAviso(
              "No se pudo calcular el camino por calles; se muestra la dirección en línea recta.",
            );
          }
        } catch {
          setAviso("No se pudo calcular la ruta. Intenta de nuevo.");
        } finally {
          setCalculandoRuta(false);
        }
      },
      (error) => {
        setCalculandoRuta(false);
        sinUbicacion(
          error.code === error.PERMISSION_DENIED
            ? "Permite el acceso a tu ubicación para calcular la ruta."
            : "No se pudo obtener tu ubicación.",
          destino,
        );
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 10_000 },
    );
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const toggleVoice = () => {
    setVoiceOn((current) => {
      const next = !current;
      if (next && rutaActiva?.pasos[0]) {
        speak(rutaActiva.pasos[0].instruccion);
      }
      return next;
    });
  };

  const chooseBasemap = (mapa: MapaBase) => {
    setBasemapSlug(mapa.slug);
    setBasemapOpen(false);
  };

  if (loading && !data) {
    return (
      <div className="flex h-[calc(100dvh-4.75rem)] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-sm text-slate-500">
          <Spinner className="h-8 w-8" />
          Cargando mapa del campus…
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-[calc(100dvh-4.75rem)] items-center justify-center p-6">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <MapPin className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-lg font-bold text-slate-900">
            No se pudo cargar el mapa
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {error ?? "Revisa la conexión con la API."}
          </p>
          <Button className="mt-5" onClick={recargar}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  const capasConDatos = data.capas.filter((capa) => capa.total > 0);

  return (
    <div className="relative h-[calc(100dvh-4.75rem)] w-full overflow-hidden bg-slate-200">
      <CampusMap
        data={data}
        activeCapas={activeCapas}
        query={query}
        showZonas={showZonas}
        basemap={basemap}
        selectedId={
          selected
            ? selected.kind === "elemento"
              ? `elemento-${selected.item.id}`
              : `posicion-${selected.item.id}`
            : null
        }
        focus={focus}
        route={rutaActiva}
        userLocation={userLocation}
        livePositions={live.positions}
        currentUserId={user?.id}
        onSelectElemento={(item) => {
          setSelected({ kind: "elemento", item });
          const [lng, lat] = centroGeometria(
            data.elementos.features.find((f) => f.properties?.id === item.id)
              ?.geometry ?? ({ type: "Point", coordinates: [data.centro.lng, data.centro.lat] } as Geometry),
            [data.centro.lng, data.centro.lat],
          );
          setFocus({ lat, lng, zoom: 17, nonce: Date.now() });
        }}
        onSelectPosicion={(item) => {
          setSelected({ kind: "posicion", item });
          const feature = data.posiciones.features.find(
            (f) => f.properties?.id === item.id,
          );
          if (feature) {
            const [lng, lat] = feature.geometry.coordinates;
            setFocus({ lat, lng, zoom: 18, nonce: Date.now() });
          }
        }}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 p-3 lg:p-4">
        <div className="relative flex flex-col gap-1.5 pr-14 lg:flex-row lg:items-center lg:gap-4">
          <div className="pointer-events-auto relative w-full shrink-0 sm:max-w-[440px] lg:w-[380px] xl:w-[420px]">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const value = query.trim();
                setSearchParams(value ? { q: value } : {});
              }}
              className="flex h-12 items-center gap-1 rounded-full bg-white pr-2 pl-5 shadow-lg shadow-slate-900/15 focus-within:ring-2 focus-within:ring-primary"
            >
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar en el campus UAGRM"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-ellipsis outline-none placeholder:text-slate-500"
                aria-label="Buscar en el campus"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSearchParams({});
                  }}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
              <button
                type="submit"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
                aria-label="Buscar"
                title="Buscar"
              >
                <Search className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={startRoute}
                disabled={(!ruta && !selected) || calculandoRuta}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-slate-100 disabled:opacity-40"
                aria-label="Cómo llegar desde mi ubicación"
                title={`Cómo llegar a ${selected?.item.nombre ?? ruta?.destino?.nombre ?? "destino"} desde tu ubicación`}
              >
                <span className="grid h-5 w-5 rotate-45 place-items-center rounded-[4px] bg-primary text-white">
                  <CornerUpRight className="h-3.5 w-3.5 -rotate-45" />
                </span>
              </button>
            </form>

            {query.trim() ? (
              <div className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                {results.length ? (
                  results.map((result) => (
                    <button
                      type="button"
                      key={result.key}
                      onClick={() => selectSearchResult(result)}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-slate-50"
                    >
                      <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                        style={{
                          backgroundColor: `${result.color}18`,
                          color: result.color,
                        }}
                      >
                        <DynamicIcon name={result.icono} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800">
                          {result.title}
                        </span>
                        <span className="block truncate text-[11px] text-slate-400">
                          {result.subtitle}
                        </span>
                      </span>
                      <MapPin className="h-4 w-4 shrink-0 text-slate-300" />
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-5 text-center text-xs text-slate-400">
                    Sin resultados para “{query}”.
                  </p>
                )}
              </div>
            ) : null}
          </div>

          <div className="min-w-0 lg:flex-1">
            <CarruselCapas
              capas={capasConDatos}
              activas={activeCapas}
              onAlternar={toggleCapa}
            />
          </div>

          <div className="pointer-events-auto absolute top-0 right-0 flex shrink-0 flex-col gap-2">
            <MapToolButton
              label="Capas"
              onClick={() => setLayersOpen(true)}
              icon={<Layers className="h-4 w-4" />}
            />
            <MapToolButton
              label="Consultas espaciales"
              onClick={openSpatial}
              active={spatialOpen}
              icon={<Ruler className="h-4 w-4" />}
            />
            <MapToolButton
              label={liveEnabled ? "Detener ubicación en vivo" : "Ubicación en vivo"}
              onClick={toggleLive}
              active={liveEnabled}
              icon={
                <RadioTower
                  className={cn(
                    "h-4 w-4",
                    liveEnabled && "text-emerald-600",
                  )}
                />
              }
            />
            <MapToolButton
              label="Mapa base"
              onClick={() => setBasemapOpen(true)}
              icon={<MapPin className="h-4 w-4" />}
            />
            <MapToolButton
              label="Mi ubicación"
              onClick={locate}
              icon={
                locating ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <LocateFixed className="h-4 w-4" />
                )
              }
            />
            <MapToolButton
              label="Recorrido 3D"
              onClick={() => navigate("/recorrido-3d")}
              icon={<Box className="h-4 w-4" />}
            />
          </div>
        </div>
      </div>

      {selected ? (
        <FeaturePanel
          selected={selected}
          distanciaUsuario={(() => {
            const destino = destinoSeleccionado();
            return userLocation && destino
              ? Math.round(distanciaM(userLocation, destino))
              : null;
          })()}
          calculandoRuta={calculandoRuta}
          onClose={() => setSelected(null)}
          onRoute={startRoute}
          on3D={() => navigate("/recorrido-3d")}
          onPlans={() => {
            setActivePlan(0);
            setFloorOpen(true);
          }}
          onShare={() => void share()}
          copied={copied}
        />
      ) : null}

      {rutaActiva ? (
        <RoutePanel
          key={`${rutaActiva.slug}-${rutaActiva.distancia_m}`}
          ruta={rutaActiva}
          voiceOn={voiceOn}
          onToggleVoice={toggleVoice}
          onSpeak={speak}
          onClose={() => {
            setRutaActiva(null);
            setVoiceOn(false);
            window.speechSynthesis?.cancel();
          }}
        />
      ) : null}

      <SpatialQueryPanel
        open={spatialOpen}
        onClose={() => setSpatialOpen(false)}
        centro={data.centro}
        onSelectElemento={(item, lat, lng) => {
          setSelected({ kind: "elemento", item });
          setFocus({ lat, lng, zoom: 18, nonce: Date.now() });
        }}
        onSelectPosicion={(item, lat, lng) => {
          setSelected({ kind: "posicion", item });
          setFocus({ lat, lng, zoom: 18, nonce: Date.now() });
        }}
      />

      {liveEnabled ? (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-200 bg-white/95 px-3 py-1.5 text-[10px] font-semibold text-emerald-700 shadow-lg backdrop-blur">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          Ubicación en vivo
          <span className="font-normal text-slate-500">
            {live.status === "open"
              ? `${live.positions.length} usuario${live.positions.length === 1 ? "" : "s"}`
              : live.status === "connecting"
                ? "conectando…"
                : live.status === "reconnecting"
                  ? "reconectando…"
                  : "sin conexión"}
          </span>
        </div>
      ) : null}

      {aviso ? (
        <div className="absolute inset-x-3 bottom-24 z-40 mx-auto max-w-md rounded-2xl border border-rose-200 bg-white px-4 py-3 text-center text-xs font-medium text-rose-700 shadow-xl sm:bottom-20">
          {aviso}
        </div>
      ) : null}

      <div className="pointer-events-none absolute bottom-16 left-3 z-20 hidden items-center gap-2 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-[10px] font-medium text-slate-500 shadow-sm backdrop-blur sm:flex">
        <Compass className="h-3.5 w-3.5 text-blue-600" />
        Campus Central · WGS84 / EPSG:4326
      </div>

      <LayersModal
        open={layersOpen}
        onClose={() => setLayersOpen(false)}
        data={data}
        activeCapas={activeCapas}
        toggleCapa={toggleCapa}
        setActiveCapas={setActiveCapas}
        showZonas={showZonas}
        setShowZonas={setShowZonas}
      />

      <Modal
        open={basemapOpen}
        onClose={() => setBasemapOpen(false)}
        title="Mapa base"
        subtitle="Elige la imagen de fondo del visor."
        size="sm"
      >
        <div className="space-y-2 p-4">
          {data.mapas_base.map((mapa) => (
            <button
              type="button"
              key={mapa.slug}
              onClick={() => chooseBasemap(mapa)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition",
                mapa.slug === basemapSlug
                  ? "border-blue-300 bg-blue-50"
                  : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <span>
                <span className="block text-sm font-semibold text-slate-800">
                  {mapa.nombre}
                </span>
                <span className="block text-[11px] text-slate-400">
                  {mapa.tipo === "tiles" ? "Teselas raster" : "Imagen"}
                </span>
              </span>
              {mapa.slug === basemapSlug ? (
                <Check className="h-4 w-4 text-blue-700" />
              ) : null}
            </button>
          ))}
        </div>
      </Modal>

      <PlanosModal
        open={floorOpen}
        onClose={() => setFloorOpen(false)}
        modelo={data.modelos[0]}
        index={activePlan}
        setIndex={setActivePlan}
      />
    </div>
  );
}

function MapToolButton({
  label,
  icon,
  onClick,
  active = false,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "grid h-10 w-10 place-items-center rounded-xl border bg-white shadow-lg shadow-slate-900/5 transition",
        active
          ? "border-blue-300 text-blue-700 ring-2 ring-blue-100"
          : "border-slate-200 text-slate-600 hover:border-blue-200 hover:text-blue-700",
      )}
    >
      {icon}
    </button>
  );
}

function FeaturePanel({
  selected,
  distanciaUsuario,
  calculandoRuta,
  onClose,
  onRoute,
  on3D,
  onPlans,
  onShare,
  copied,
}: {
  selected: Selected;
  distanciaUsuario: number | null;
  calculandoRuta: boolean;
  onClose: () => void;
  onRoute: () => void;
  on3D: () => void;
  onPlans: () => void;
  onShare: () => void;
  copied: boolean;
}) {
  if (selected.kind === "posicion") {
    const item = selected.item;
    const isFup = item.codigo === "FUP";
    return (
      <PanelFlotante
        etiqueta={selected.item.nombre}
        etiquetaCerrar="Cerrar ficha"
        lado="derecha"
        onClose={onClose}
      >
        {item.imagen ? (
          <div className="relative h-40 overflow-hidden bg-slate-100">
            <img
              src={item.imagen}
              alt={item.nombre}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3 flex gap-1.5">
              <Badge tone="purple" className="bg-white/95 text-violet-700 ring-white/50">
                {isFup ? "Sede activa" : "Punto de interés"}
              </Badge>
              <Badge tone="slate" className="bg-white/90 text-slate-600 ring-white/50">
                {CATEGORIA_LABEL[item.categoria] ?? "Lugar"}
              </Badge>
            </div>
          </div>
        ) : (
          <div className="border-b border-slate-100 p-5 pr-16">
            <div className="flex items-center gap-2">
              <span
                className="grid h-10 w-10 place-items-center rounded-xl"
                style={{
                  backgroundColor: `${item.capa?.color ?? "#7c3aed"}18`,
                  color: item.capa?.color ?? "#7c3aed",
                }}
              >
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                  {CATEGORIA_LABEL[item.categoria] ?? "Lugar"}
                </p>
                <h2 className="text-base font-bold text-slate-900">{item.nombre}</h2>
              </div>
            </div>
          </div>
        )}

        <div className="p-5">
          {item.imagen ? (
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {item.nombre}
            </h2>
          ) : null}
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
            {item.descripcion ||
              "Punto georreferenciado del campus universitario."}
          </p>

          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {item.horario ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {item.horario}
              </span>
            ) : null}
            {distanciaUsuario !== null ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 font-medium text-blue-700">
                <Navigation className="h-3.5 w-3.5" />
                A {formatDistance(distanciaUsuario)} de ti (en línea recta)
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex gap-2">
            <Button className="flex-1" size="sm" onClick={onRoute} disabled={calculandoRuta}>
              {calculandoRuta ? <Spinner className="h-4 w-4" /> : <Navigation className="h-4 w-4" />}
              {calculandoRuta ? "Calculando…" : "Cómo llegar"}
            </Button>
            {isFup ? (
              <Button variant="secondary" size="sm" onClick={on3D}>
                <Box className="h-4 w-4" />
                Ficha 3D
              </Button>
            ) : null}
            <button
              type="button"
              onClick={onShare}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
              title={copied ? "Enlace copiado" : "Compartir"}
              aria-label="Compartir"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
            </button>
          </div>

          {item.servicios.length ? (
            <div className="mt-5">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                Servicios
              </p>
              <ul className="mt-2 space-y-2">
                {item.servicios.map((servicio) => (
                  <li
                    key={servicio}
                    className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                  >
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                      <Check className="h-3 w-3" />
                    </span>
                    {servicio}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            {item.telefono ? (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                {item.telefono}
              </p>
            ) : null}
            {item.correo ? (
              <p className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-slate-400" />
                {item.correo}
              </p>
            ) : null}
            {isFup ? (
              <button
                type="button"
                onClick={onPlans}
                className="flex w-full items-center justify-between rounded-xl bg-blue-50 px-3 py-2.5 text-left text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Planos del edificio FUP
                </span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </PanelFlotante>
    );
  }

  const item = selected.item;
  const propiedades = Object.entries(item.propiedades ?? {})
    .filter(([, value]) => value !== null && value !== "")
    .slice(0, 5);

  return (
    <PanelFlotante
        etiqueta={selected.item.nombre}
        etiquetaCerrar="Cerrar ficha"
        lado="derecha"
        onClose={onClose}
      >
      <div
        className="h-1.5"
        style={{ backgroundColor: item.capa.color }}
      />
      <div className="p-5">
        <div className="pr-12">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
              {CATEGORIA_LABEL[item.categoria] ?? "Edificio"} · {item.capa.nombre}
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              {item.nombre}
            </h2>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[10px] text-slate-400">Superficie</p>
            <p className="text-sm font-semibold text-slate-800">
              {formatArea(item.area_m2)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[10px] text-slate-400">Geometría</p>
            <p className="text-sm font-semibold text-slate-800 capitalize">
              {item.tipo_geometria}
            </p>
          </div>
        </div>

        {propiedades.length ? (
          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs">
            {propiedades.map(([key, value]) => (
              <div key={key} className="flex justify-between gap-4">
                <dt className="text-slate-400">{key}</dt>
                <dd className="max-w-[190px] text-right font-medium text-slate-700">
                  {String(value)}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-4 text-xs text-slate-400">
            Sin atributos adicionales para este elemento.
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <Button className="flex-1" size="sm" onClick={onRoute} disabled={calculandoRuta}>
            {calculandoRuta ? <Spinner className="h-4 w-4" /> : <Navigation className="h-4 w-4" />}
            {calculandoRuta ? "Calculando…" : "Cómo llegar"}
          </Button>
          <Button variant="secondary" size="sm" onClick={onShare}>
            <Share2 className="h-4 w-4" />
            Compartir
          </Button>
        </div>
      </div>
    </PanelFlotante>
  );
}

function RoutePanel({
  ruta,
  voiceOn,
  onToggleVoice,
  onSpeak,
  onClose,
}: {
  ruta: Ruta;
  voiceOn: boolean;
  onToggleVoice: () => void;
  onSpeak: (text: string) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const actual = ruta.pasos[step];
  const desdeUsuario = Boolean(ruta.fuente);

  return (
    <PanelFlotante
      etiqueta={ruta.nombre}
      etiquetaCerrar="Cerrar ruta"
      lado="izquierda"
      onClose={onClose}
    >
      <div className="border-b border-slate-100 p-5 pr-16">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
            {desdeUsuario ? "A pie desde tu ubicación" : "Ruta accesible"}
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-slate-900">{ruta.nombre}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {ruta.duracion_min} min · {formatDistance(ruta.distancia_m)}
            {desdeUsuario ? "" : ` · ${ruta.accesible ? "Con rampas" : "Sin rampas"}`}
          </p>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2">
          <Button
            variant={voiceOn ? "primary" : "secondary"}
            size="sm"
            onClick={onToggleVoice}
            className="flex-1"
          >
            {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {voiceOn ? "Voz activa" : "Activar voz"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSpeak(actual?.instruccion ?? "")}
          >
            <Volume2 className="h-4 w-4" />
            Repetir
          </Button>
        </div>

        <ol className="mt-4 space-y-1">
          {ruta.pasos.map((paso, index) => (
            <li key={`${paso.orden}-${paso.instruccion}`}>
              <button
                type="button"
                onClick={() => {
                  setStep(index);
                  if (voiceOn) {
                    onSpeak(paso.instruccion);
                  }
                }}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-left transition",
                  index === step ? "bg-blue-50" : "hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                    index === step
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-500",
                  )}
                >
                  {paso.orden}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs leading-relaxed font-medium text-slate-700">
                    {paso.instruccion}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-slate-400">
                    {paso.distancia_m ? `${paso.distancia_m} m` : "Llegada"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            {desdeUsuario ? (
              <>
                <Navigation className="h-4 w-4 text-blue-600" />
                {ruta.fuente === "osrm" ? "Por calles y senderos (OpenStreetMap)" : "En línea recta"}
              </>
            ) : (
              <>
                <Accessibility className="h-4 w-4 text-emerald-600" />
                Ruta accesible
              </>
            )}
          </span>
          <span className="font-semibold text-slate-700">
            {formatDistance(ruta.distancia_m)}
          </span>
        </div>
      </div>
    </PanelFlotante>
  );
}

function LayersModal({
  open,
  onClose,
  data,
  activeCapas,
  toggleCapa,
  setActiveCapas,
  showZonas,
  setShowZonas,
}: {
  open: boolean;
  onClose: () => void;
  data: MapaPayload;
  activeCapas: Set<string>;
  toggleCapa: (codigo: string) => void;
  setActiveCapas: (value: Set<string>) => void;
  showZonas: boolean;
  setShowZonas: (value: boolean) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Capas del mapa"
      subtitle={`${data.estadisticas.capas} capas SIG · ${formatNumber(data.estadisticas.elementos)} elementos`}
      size="md"
    >
      <div className="p-4">
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            className={buttonClass("soft", "sm")}
            onClick={() =>
              setActiveCapas(new Set(data.capas.map((capa) => capa.codigo)))
            }
          >
            Activar todas
          </button>
          <button
            type="button"
            className={buttonClass("secondary", "sm")}
            onClick={() => setActiveCapas(new Set())}
          >
            Ocultar todas
          </button>
        </div>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {data.capas.map((capa) => {
            const active = activeCapas.has(capa.codigo);
            return (
              <button
                type="button"
                key={capa.codigo}
                onClick={() => toggleCapa(capa.codigo)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-2.5 text-left transition",
                  active
                    ? "border-slate-200 bg-white"
                    : "border-slate-100 bg-slate-50/60 opacity-60",
                )}
              >
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                  style={{
                    backgroundColor: `${capa.color}16`,
                    color: capa.color,
                  }}
                >
                  <DynamicIcon name={capa.icono} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-slate-700">
                    {capa.codigo}. {capa.nombre}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    {capa.total} elementos · {capa.grupo || "base"}
                  </span>
                </span>
                <span
                  className={cn(
                    "h-4 w-4 shrink-0 rounded border",
                    active
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-300 bg-white",
                  )}
                >
                  {active ? <Check className="h-3 w-3" /> : null}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowZonas(!showZonas)}
          className="mt-4 flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left"
        >
          <span>
            <span className="block text-xs font-semibold text-slate-700">
              Zonas de monitoreo
            </span>
            <span className="block text-[10px] text-slate-400">
              Polígonos de campus y entorno FUP
            </span>
          </span>
          <span
            className={cn(
              "flex h-5 w-9 items-center rounded-full p-0.5 transition",
              showZonas ? "bg-blue-700" : "bg-slate-200",
            )}
          >
            <span
              className={cn(
                "h-4 w-4 rounded-full bg-white transition",
                showZonas ? "translate-x-4" : "translate-x-0",
              )}
            />
          </span>
        </button>
      </div>
    </Modal>
  );
}
