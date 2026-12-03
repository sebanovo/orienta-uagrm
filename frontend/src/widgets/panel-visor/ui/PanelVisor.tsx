import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { IconButton } from "@/shared/ui";

interface PanelVisorProps {
  titulo: string;
  enRuta: boolean;
  onVolver?: () => void;
  onCerrar: () => void;
  children: ReactNode;
}

/** Panel lateral en escritorio y hoja inferior por debajo de 760 px. */
export function PanelVisor({
  titulo,
  enRuta,
  onVolver,
  onCerrar,
  children,
}: PanelVisorProps) {
  const encabezado = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    encabezado.current?.focus({ preventScroll: true });
  }, [titulo]);

  return (
    <aside
      aria-label={titulo}
      className={`absolute inset-x-0 z-20 flex max-h-[52%] flex-col overflow-hidden rounded-t-2xl bg-surface-lowest shadow-xl tablet:inset-x-auto tablet:top-4 tablet:right-4 tablet:max-h-none tablet:w-[400px] tablet:rounded-2xl ${
        enRuta ? "bottom-20 tablet:bottom-26" : "bottom-0 tablet:bottom-6"
      }`}
    >
      <header className="flex items-center gap-1 border-b border-outline-variant p-1.5">
        {onVolver ? (
          <IconButton
            icon="arrow_back"
            label="Volver a capas"
            onClick={onVolver}
          />
        ) : null}
        <h2
          ref={encabezado}
          tabIndex={-1}
          className="min-w-0 flex-1 truncate px-2 font-semibold outline-none"
        >
          {titulo}
        </h2>
        <IconButton icon="close" label="Cerrar panel" onClick={onCerrar} />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  );
}
