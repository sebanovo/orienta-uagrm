import {
  CAPA_ACCESIBILIDAD,
  CATEGORIAS_MAPA,
  CHIPS_CAPAS,
} from "@/entities/edificio";
import type { ClaveCapa } from "@/entities/edificio";
import { Icon } from "@/shared/ui";

interface ChipsCapasProps {
  capas: ReadonlySet<ClaveCapa>;
  onAlternar: (clave: ClaveCapa) => void;
}

export function ChipsCapas({ capas, onAlternar }: ChipsCapasProps) {
  return (
    <div
      role="group"
      aria-label="Filtros de capas"
      className="pointer-events-auto flex w-fit max-w-full gap-2 overflow-x-auto p-1 tablet:flex-wrap"
    >
      {CHIPS_CAPAS.map(({ clave, etiqueta }) => (
        <button
          key={clave}
          type="button"
          aria-pressed={capas.has(clave)}
          onClick={() => onAlternar(clave)}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-surface-lowest px-4 text-xs font-semibold text-on-surface-variant shadow-md transition-colors hover:bg-surface-low aria-pressed:bg-primary-fixed aria-pressed:text-brand-navy aria-pressed:ring-2 aria-pressed:ring-primary-container"
        >
          {clave === CAPA_ACCESIBILIDAD ? (
            <Icon name="accessible" className="size-4" />
          ) : (
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: CATEGORIAS_MAPA[clave].color }}
            />
          )}
          {etiqueta}
        </button>
      ))}
    </div>
  );
}
