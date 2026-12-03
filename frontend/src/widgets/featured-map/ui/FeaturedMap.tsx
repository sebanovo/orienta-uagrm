import { Map } from "lucide-react";

import { ESTADISTICAS_PLACEHOLDER } from "@/entities/campus";
import { ROUTES } from "@/shared/config/routes";
import { Badge, ButtonLink, PlanoCampus } from "@/shared/ui";

export function FeaturedMap() {
  return (
    <section
      aria-labelledby="mapa-titulo"
      className="mt-12 grid overflow-hidden rounded-xl bg-surface-lowest shadow-sm ring-1 ring-outline-variant/50 lg:grid-cols-12"
    >
      <PlanoCampus className="h-56 w-full lg:col-span-7 lg:h-full lg:min-h-80" />
      <div className="flex flex-col justify-center gap-6 p-6 lg:col-span-5 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="mapa-titulo" className="text-xl font-bold text-brand-navy">
            Mapa del campus
          </h2>
          <Badge>PLACEHOLDER · cifras por confirmar</Badge>
        </div>
        <dl className="grid grid-cols-3 gap-2 sm:gap-4">
          {ESTADISTICAS_PLACEHOLDER.map(({ valor, etiqueta }) => (
            <div
              key={etiqueta}
              className="flex flex-col-reverse justify-end rounded-xl border border-dashed border-outline p-2 text-center sm:p-3"
            >
              <dt className="text-xs text-on-surface-variant">{etiqueta}</dt>
              <dd className="text-lg font-semibold text-on-surface-variant">
                {valor}
              </dd>
            </div>
          ))}
        </dl>
        <ButtonLink to={ROUTES.mapa} className="flex">
          <Map className="size-5" aria-hidden="true" />
          Abrir mapa interactivo
        </ButtonLink>
      </div>
    </section>
  );
}
