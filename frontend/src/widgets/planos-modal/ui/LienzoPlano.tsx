import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";

import type { PDFPageProxy } from "@/shared/lib/pdf";
import { Spinner } from "@/shared/ui/Feedback";

const ZOOM = { min: 1, max: 5, paso: 0.5 };
const LADO_MAX = 4096;
const BOTON =
  "grid h-9 w-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40";

interface LienzoPlanoProps {
  archivo: string;
  nombre: string;
}

/** Dibuja el plano en un lienzo: se ve, pero sin guardar ni imprimir. */
export function LienzoPlano({ archivo, nombre }: LienzoPlanoProps) {
  const marco = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const arrastre = useRef<{ x: number; y: number } | null>(null);
  const [pagina, setPagina] = useState<PDFPageProxy | null>(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(ZOOM.min);
  const [ancho, setAncho] = useState(0);

  useEffect(() => {
    let vigente = true;
    let cerrar = () => {};

    import("@/shared/lib/pdf")
      .then(({ abrirPdf }) => {
        if (!vigente) {
          return null;
        }
        const documento = abrirPdf(archivo);
        cerrar = documento.cerrar;
        return documento.pagina;
      })
      .then((nueva) => {
        if (vigente && nueva) {
          setPagina(nueva);
        }
      })
      .catch(() => {
        if (vigente) {
          setError(true);
        }
      });

    return () => {
      vigente = false;
      cerrar();
    };
  }, [archivo]);

  useEffect(() => {
    const el = marco.current;
    if (!el) {
      return;
    }
    const observador = new ResizeObserver(() => setAncho(el.clientWidth));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    const destino = lienzo.current;
    const el = marco.current;
    if (!pagina || !destino || !el || !ancho) {
      return;
    }
    const base = pagina.getViewport({ scale: 1 });
    // A zoom 1 el plano entra completo en el marco.
    const ajuste = Math.min(ancho / base.width, el.clientHeight / base.height);
    const escala = ajuste * zoom;
    const nitidez = Math.min(
      window.devicePixelRatio || 1,
      LADO_MAX / (Math.max(base.width, base.height) * escala),
    );
    const vista = pagina.getViewport({ scale: escala * nitidez });

    // Se dibuja aparte para no mostrar el lienzo en blanco al hacer zoom.
    const buffer = document.createElement("canvas");
    buffer.width = Math.floor(vista.width);
    buffer.height = Math.floor(vista.height);
    const tarea = pagina.render({ canvas: buffer, viewport: vista });
    tarea.promise
      .then(() => {
        destino.width = buffer.width;
        destino.height = buffer.height;
        destino.style.width = `${base.width * escala}px`;
        destino.style.height = `${base.height * escala}px`;
        destino.getContext("2d")?.drawImage(buffer, 0, 0);
      })
      .catch((motivo: unknown) => {
        if (!(motivo instanceof Error) || motivo.name !== "RenderingCancelledException") {
          setError(true);
        }
      });
    return () => tarea.cancel();
  }, [pagina, zoom, ancho]);

  const mover = (event: PointerEvent<HTMLDivElement>) => {
    const el = marco.current;
    if (!arrastre.current || !el) {
      return;
    }
    el.scrollLeft -= event.clientX - arrastre.current.x;
    el.scrollTop -= event.clientY - arrastre.current.y;
    arrastre.current = { x: event.clientX, y: event.clientY };
  };
  const soltar = () => {
    arrastre.current = null;
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      <div
        ref={marco}
        role="region"
        aria-label={`Plano: ${nombre}`}
        tabIndex={0}
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button === 0) {
            arrastre.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }
        }}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        className="scroll-fino flex h-[60vh] cursor-grab overflow-auto select-none active:cursor-grabbing"
      >
        <canvas
          ref={lienzo}
          role="img"
          aria-label={nombre}
          width={0}
          height={0}
          className="m-auto shrink-0 bg-white"
        />
      </div>

      {pagina && !error ? (
        <div className="absolute right-4 bottom-4 flex items-center rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-900/5">
          <button
            type="button"
            className={BOTON}
            aria-label="Alejar plano"
            disabled={zoom <= ZOOM.min}
            onClick={() => setZoom((z) => z - ZOOM.paso)}
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span
            aria-live="polite"
            className="w-13 text-center text-xs font-semibold text-slate-700"
          >
            {Math.round(zoom * 100)} %
          </span>
          <button
            type="button"
            className={BOTON}
            aria-label="Acercar plano"
            disabled={zoom >= ZOOM.max}
            onClick={() => setZoom((z) => z + ZOOM.paso)}
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            className={BOTON}
            aria-label="Ver plano completo"
            disabled={zoom === ZOOM.min}
            onClick={() => setZoom(ZOOM.min)}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <p
          role="status"
          className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-slate-600"
        >
          {error ? (
            "No se pudo mostrar este plano."
          ) : (
            <>
              <Spinner className="h-4 w-4" />
              Cargando plano…
            </>
          )}
        </p>
      )}
    </div>
  );
}
