import { FILTROS } from "@/entities/filtro";
import { Icon } from "@/shared/ui/Icon";

import { useFiltros } from "../model/useFiltros";

export function FiltrosCapas() {
  const { activos, alternar } = useFiltros();

  return (
    <div
      role="group"
      aria-label="Filtros rápidos"
      className="flex flex-wrap justify-center gap-2.5"
    >
      {FILTROS.map(({ id, etiqueta, icono }) => (
        <button
          key={id}
          type="button"
          aria-pressed={activos.has(id)}
          onClick={() => alternar(id)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface-lowest px-4 py-2 text-xs font-semibold text-on-surface-variant shadow-sm ring-1 ring-outline-variant transition-colors hover:ring-brand-navy focus-visible:ring-brand-navy aria-pressed:bg-brand-navy aria-pressed:text-white"
        >
          <Icon name={icono} className="size-4" />
          {etiqueta}
        </button>
      ))}
    </div>
  );
}
