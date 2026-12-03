import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Capa } from "@/entities/map";
import { cn } from "@/shared/lib/cn";
import { textoSobre } from "@/shared/lib/color";
import { DynamicIcon } from "@/shared/ui/DynamicIcon";

interface CarruselCapasProps {
  capas: readonly Capa[];
  activas: ReadonlySet<string>;
  onAlternar: (codigo: string) => void;
}

const FLECHA =
  "absolute top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 shadow-md transition hover:bg-slate-50";

/** Filtros de capas en una sola fila desplazable. */
export function CarruselCapas({
  capas,
  activas,
  onAlternar,
}: CarruselCapasProps) {
  const fila = useRef<HTMLDivElement>(null);
  const [hay, setHay] = useState({ izquierda: false, derecha: false });

  const medir = useCallback(() => {
    const el = fila.current;
    if (el) {
      setHay({
        izquierda: el.scrollLeft > 4,
        derecha: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      });
    }
  }, []);

  useEffect(() => {
    if (!fila.current) {
      return;
    }
    const observador = new ResizeObserver(medir);
    observador.observe(fila.current);
    return () => observador.disconnect();
  }, [medir, capas.length]);

  const mover = (sentido: 1 | -1) => {
    const el = fila.current;
    const reducido = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el?.scrollBy({
      left: sentido * el.clientWidth * 0.7,
      behavior: reducido ? "instant" : "smooth",
    });
  };

  return (
    <div className="pointer-events-auto relative min-w-0">
      {hay.izquierda ? (
        <button
          type="button"
          onClick={() => mover(-1)}
          className={cn(FLECHA, "left-0")}
          aria-label="Ver filtros anteriores"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      ) : null}
      <div
        ref={fila}
        role="group"
        aria-label="Filtros de capas"
        onScroll={medir}
        className="scrollbar-none flex gap-2 overflow-x-auto px-1 py-1.5"
      >
        {capas.map((capa) => {
          const activa = activas.has(capa.codigo);
          return (
            <button
              type="button"
              key={capa.codigo}
              aria-pressed={activa}
              title={`${capa.nombre} (${capa.total})`}
              onClick={() => onAlternar(capa.codigo)}
              className={cn(
                "inline-flex h-9 max-w-56 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium shadow-md transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                activa
                  ? "hover:brightness-95"
                  : "bg-white text-slate-800 hover:bg-slate-50",
              )}
              style={
                activa
                  ? { backgroundColor: capa.color, color: textoSobre(capa.color) }
                  : undefined
              }
            >
              <DynamicIcon
                name={capa.icono}
                className="h-4 w-4 shrink-0"
                style={{ color: activa ? undefined : capa.color }}
                aria-hidden="true"
              />
              <span className="truncate">{capa.nombre}</span>
            </button>
          );
        })}
      </div>
      {hay.derecha ? (
        <button
          type="button"
          onClick={() => mover(1)}
          className={cn(FLECHA, "right-0")}
          aria-label="Ver más filtros"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
