import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Compass, Expand, MoveHorizontal, RotateCcw } from "lucide-react";

import type { Recorrido } from "@/entities/map";
import { Badge } from "@/shared/ui/Badge";
import { Modal } from "@/shared/ui/Modal";

export function PanoramaViewer({
  recorrido,
  open,
  onClose,
}: {
  recorrido: Recorrido | null;
  open: boolean;
  onClose: () => void;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ x: number; offset: number } | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setOffset(0);
      setDragging(false);
    }
  }, [open, recorrido?.slug]);

  if (!recorrido) {
    return null;
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    startRef.current = { x: event.clientX, offset };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !startRef.current) {
      return;
    }
    const delta = event.clientX - startRef.current.x;
    const width = event.currentTarget.clientWidth || 1;
    const next = Math.min(
      100,
      Math.max(0, startRef.current.offset - (delta / width) * 90),
    );
    setOffset(next);
  };

  const onPointerUp = () => {
    setDragging(false);
    startRef.current = null;
  };

  const fullscreen = () => {
    const node = viewerRef.current;
    if (!node) {
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void node.requestFullscreen();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={recorrido.nombre}
      subtitle="Recorrido inmersivo georreferenciado"
      size="xl"
    >
      <div className="p-3 sm:p-4">
        <div
          ref={viewerRef}
          className="relative h-[58vh] min-h-[360px] cursor-grab overflow-hidden rounded-2xl bg-slate-900 active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <img
            src={recorrido.imagen}
            alt={recorrido.nombre}
            draggable={false}
            className="pointer-events-none absolute top-0 left-0 h-full w-[180%] max-w-none select-none object-cover"
            style={{ transform: `translateX(-${offset * 0.55}%)` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/20" />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge
                tone="slate"
                className="bg-slate-950/55 text-white ring-white/20"
              >
                <Compass className="h-3 w-3" />
                Vista 360° interactiva
              </Badge>
              <Badge
                tone="slate"
                className="bg-white/90 text-slate-600 ring-white/30 capitalize"
              >
                {recorrido.categoria}
              </Badge>
            </div>
            <div className="pointer-events-auto flex gap-2">
              <button
                type="button"
                onClick={() => setOffset(0)}
                className="grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-slate-600 shadow-sm hover:text-blue-700"
                title="Reiniciar vista"
                aria-label="Reiniciar vista"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={fullscreen}
                className="grid h-9 w-9 place-items-center rounded-xl bg-white/90 text-slate-600 shadow-sm hover:text-blue-700"
                title="Pantalla completa"
                aria-label="Pantalla completa"
              >
                <Expand className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="max-w-md rounded-2xl bg-slate-950/55 p-3 text-white backdrop-blur">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-cyan-200 uppercase">
                  {recorrido.puntos} puntos de interés
                </p>
                <p className="mt-0.5 text-sm font-semibold">
                  {recorrido.descripcion}
                </p>
              </div>
              <span className="flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-medium text-slate-600">
                <MoveHorizontal className="h-3.5 w-3.5" />
                Arrastra para explorar
              </span>
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 left-1/3 w-24 rounded-3xl bg-white/10 blur-2xl"
            style={{ transform: `translateX(${offset * 2}px)` }}
          />
        </div>
      </div>
    </Modal>
  );
}
