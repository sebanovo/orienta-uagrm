import { X } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

interface PanelFlotanteProps {
  etiqueta: string;
  etiquetaCerrar: string;
  lado: "izquierda" | "derecha";
  onClose: () => void;
  children: ReactNode;
}

/**
 * Panel sobre el mapa. A la derecha deja libre el carril de botones y zoom;
 * en móvil es una hoja inferior. Solo se desplaza el contenido.
 */
export function PanelFlotante({
  etiqueta,
  etiquetaCerrar,
  lado,
  onClose,
  children,
}: PanelFlotanteProps) {
  return (
    <aside
      aria-label={etiqueta}
      className={cn(
        "absolute inset-x-2 bottom-6 z-40 flex max-h-[52%] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5 sm:inset-x-auto sm:top-32 sm:bottom-auto sm:max-h-[calc(100%-9.5rem)] sm:w-[370px] lg:top-20 lg:max-h-[calc(100%-6.5rem)]",
        lado === "derecha" ? "sm:right-[68px] lg:right-[72px]" : "sm:left-3 lg:left-4",
      )}
    >
      <div className="scroll-fino min-h-0 flex-1 overflow-y-auto">{children}</div>
      <button
        type="button"
        onClick={onClose}
        className="absolute top-3 right-4 grid h-9 w-9 place-items-center rounded-full bg-white text-slate-600 shadow-md ring-1 ring-slate-900/5 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-primary"
        aria-label={etiquetaCerrar}
      >
        <X className="h-5 w-5" />
      </button>
    </aside>
  );
}
