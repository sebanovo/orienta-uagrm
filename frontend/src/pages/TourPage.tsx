import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Box,
  CalendarDays,
  ChevronRight,
  Clock,
  Compass,
  Download,
  FileText,
  Layers,
  MapPin,
  Play,
  Ruler,
  Sparkles,
  Users,
} from "lucide-react";

import { useMapa, type Modelo3D, type Recorrido } from "@/entities/map";
import { Badge } from "@/shared/ui/Badge";
import { Button, buttonClass } from "@/shared/ui/Button";
import { LoadingBlock } from "@/shared/ui/Feedback";
import { Modal } from "@/shared/ui/Modal";
import { cn } from "@/shared/lib/cn";
import { ModelViewer3D } from "@/widgets/model-viewer";
import { PanoramaViewer } from "@/widgets/panorama-viewer";

const CATEGORIA_LABEL: Record<Recorrido["categoria"], string> = {
  interior: "Interior",
  exterior: "Exterior",
  aereo: "Aéreo",
};

export function TourPage() {
  const { data, loading, error } = useMapa();
  const [panorama, setPanorama] = useState<Recorrido | null>(null);
  const [plansOpen, setPlansOpen] = useState(false);
  const [planIndex, setPlanIndex] = useState(0);

  if (loading && !data) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-7">
        <LoadingBlock label="Preparando el recorrido 3D…" />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 lg:px-7">
        <div className="rounded-3xl border border-rose-100 bg-white p-8 text-center">
          <Box className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-3 text-lg font-bold">No se pudo cargar el recorrido</h1>
          <p className="mt-1 text-sm text-slate-500">
            {error ?? "Verifica la conexión con la API."}
          </p>
        </div>
      </main>
    );
  }

  const modelo: Modelo3D | undefined = data.modelos[0];
  const fupFeature = data.posiciones.features.find(
    (feature) => feature.properties?.codigo === "FUP",
  );
  const fup = fupFeature?.properties;
  const coordenadas = fupFeature
    ? `${fupFeature.geometry.coordinates[1].toFixed(5)}, ${fupFeature.geometry.coordinates[0].toFixed(5)}`
    : "—";
  const recorridos = data.recorridos;
  const aereo = recorridos.find((item) => item.categoria === "aereo");

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-5 lg:px-7 lg:py-7">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
        <Link to="/" className="hover:text-blue-700">
          Inicio
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span>Recorridos virtuales</span>
        <ChevronRight className="h-3 w-3" />
        <span className="font-medium text-slate-600">Recorrido 3D</span>
      </div>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Recorrido 3D — Edificio FUP
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="emerald" dot>
              Modelo interactivo
            </Badge>
            <Badge tone="blue">GLB · 4K</Badge>
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <Clock className="h-3.5 w-3.5" />
              Explora la fachada, aulas y cubierta
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/"
            className={buttonClass("secondary", "sm")}
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
          <Link
            to={`/mapa?q=${encodeURIComponent("Federación Universitaria")}`}
            className={buttonClass("primary", "sm")}
          >
            <MapPin className="h-4 w-4" />
            Ver en el mapa SIG
          </Link>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.55fr_0.85fr]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-[520px] p-2">
            {modelo ? (
              <ModelViewer3D url={modelo.archivo} />
            ) : (
              <div className="grid h-full place-items-center rounded-2xl bg-slate-50 text-sm text-slate-400">
                No hay modelo 3D disponible.
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <Box className="h-3.5 w-3.5 text-blue-600" />
              {modelo?.nombre ?? "Edificio FUP"} · WGS84
            </span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              WebGL · Three.js
            </span>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="relative h-40 bg-slate-100">
              <img
                src={fup?.imagen || data.recursos.fup_fachada}
                alt="Fachada del edificio FUP"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3">
                <Badge tone="purple" className="bg-white/95 text-violet-700 ring-white/40">
                  FUP · Sede central
                </Badge>
              </div>
            </div>
            <div className="p-4">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                {fup?.nombre ?? "Federación Universitaria de Profesores"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {fup?.descripcion ??
                  "Sede gremial de la Federación Universitaria de Profesores."}
              </p>

              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock className="h-3 w-3" /> Horario
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-700">
                    {fup?.horario ?? "08:00 – 18:30"}
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Layers className="h-3 w-3" /> Niveles
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-700">3 niveles</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Ruler className="h-3 w-3" /> Área
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-700">420 m²</dd>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <dt className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Users className="h-3 w-3" /> Capacidad
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-700">250 pers.</dd>
                </div>
              </dl>

              <div className="mt-3 flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setPlanIndex(0);
                    setPlansOpen(true);
                  }}
                >
                  <FileText className="h-4 w-4" />
                  Planos
                </Button>
                <Link
                  to={`/mapa?q=${encodeURIComponent("FUP")}`}
                  className={buttonClass("primary", "sm", "flex-1")}
                >
                  <MapPin className="h-4 w-4" />
                  Ubicar
                </Link>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
              Ficha técnica
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">Coordenadas</p>
                <p className="mt-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  {coordenadas}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Referencia</p>
                <p className="mt-0.5 font-semibold text-slate-700">WGS84</p>
              </div>
              <div>
                <p className="text-slate-400">Capa</p>
                <p className="mt-0.5 font-semibold text-slate-700">7 · FUP</p>
              </div>
              <div>
                <p className="text-slate-400">Fuente</p>
                <p className="mt-0.5 font-semibold text-slate-700">SIG UAGRM</p>
              </div>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
              <CalendarDays className="h-3.5 w-3.5" />
              Actualizado con datos OSM 2026
            </p>
          </article>
        </aside>
      </div>

      <section id="360" className="mt-8 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-blue-600 uppercase">
              Recorridos inmersivos
            </p>
            <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900">
              Recorridos 360° del campus
            </h2>
          </div>
          <Badge tone="purple">{recorridos.length} zonas</Badge>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {recorridos.map((recorrido) => (
            <button
              type="button"
              key={recorrido.slug}
              onClick={() => setPanorama(recorrido)}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
            >
              <div className="relative h-36 overflow-hidden bg-slate-100">
                <img
                  src={recorrido.imagen}
                  alt={recorrido.nombre}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                <span className="absolute top-2 left-2 rounded-full bg-slate-950/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
                  {CATEGORIA_LABEL[recorrido.categoria]}
                </span>
                <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-600">
                  <Play className="h-3 w-3 fill-current" />
                  360°
                </span>
              </div>
              <div className="p-3.5">
                <p className="text-sm font-bold text-slate-900">{recorrido.nombre}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {recorrido.puntos} puntos de interés · {CATEGORIA_LABEL[recorrido.categoria]}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <article className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Recorrido aéreo del campus</p>
              <p className="text-[11px] text-slate-400">
                Vista panorámica desde la Escuela de Aviación · 04:35 min
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (aereo) {
                setPanorama(aereo);
              }
            }}
            className={buttonClass("secondary", "sm")}
          >
            <Play className="h-4 w-4" />
            Reproducir
          </button>
        </article>
        <Link
          to="/mapa"
          className={buttonClass("primary", "md", "justify-center")}
        >
          <MapPin className="h-4 w-4" />
          Abrir mapa SIG
        </Link>
      </section>

      <PanoramaViewer
        recorrido={panorama}
        open={Boolean(panorama)}
        onClose={() => setPanorama(null)}
      />

      <FloorPlans
        open={plansOpen}
        onClose={() => setPlansOpen(false)}
        modelo={modelo}
        index={planIndex}
        setIndex={setPlanIndex}
      />
    </main>
  );
}

function FloorPlans({
  open,
  onClose,
  modelo,
  index,
  setIndex,
}: {
  open: boolean;
  onClose: () => void;
  modelo: Modelo3D | undefined;
  index: number;
  setIndex: (value: number) => void;
}) {
  if (!modelo || !modelo.planos.length) {
    return null;
  }
  const plano = modelo.planos[index] ?? modelo.planos[0];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Planos del Edificio FUP"
      subtitle="Planta baja, primer y segundo piso"
      size="lg"
    >
      <div className="p-4">
        <div className="flex flex-wrap gap-2">
          {modelo.planos.map((item, itemIndex) => (
            <button
              type="button"
              key={item.nivel}
              onClick={() => setIndex(itemIndex)}
              className={cn(
                "rounded-xl px-3 py-2 text-xs font-semibold transition",
                itemIndex === index
                  ? "bg-blue-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {item.nivel}
            </button>
          ))}
        </div>
        <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200">
          <iframe
            key={plano.archivo}
            src={plano.archivo}
            title={plano.nivel}
            className="h-[60vh] w-full"
          />
        </div>
        <div className="mt-3 flex justify-end">
          <a href={plano.archivo} download className={buttonClass("secondary", "sm")}>
            <Download className="h-4 w-4" />
            Descargar PDF
          </a>
        </div>
      </div>
    </Modal>
  );
}
