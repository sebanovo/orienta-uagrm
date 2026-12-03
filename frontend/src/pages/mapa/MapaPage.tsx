import { CAPA_GRUPO } from "@/entities/capa";
import { Badge } from "@/shared/ui";
import { CampusMap } from "@/widgets/campus-map";

export function MapaPage() {
  return (
    <>
      <h1 className="my-6 text-2xl font-extrabold text-brand-navy sm:text-3xl">
        Mapa Interactivo
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section
          aria-label="Mapa del campus"
          className="h-[480px] overflow-hidden rounded-xl shadow-sm ring-1 ring-outline-variant lg:h-[600px]"
        >
          <CampusMap />
        </section>
        <aside className="flex flex-col gap-3 rounded-xl bg-surface-lowest p-5 shadow-sm ring-1 ring-outline-variant/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-brand-navy">
              {CAPA_GRUPO.titulo}
            </h2>
            <Badge>{CAPA_GRUPO.estado}</Badge>
          </div>
          <p className="text-sm font-medium">{CAPA_GRUPO.nombre}</p>
          <p className="text-xs text-on-surface-variant">
            {CAPA_GRUPO.descripcion}
          </p>
          <dl className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-3 text-xs">
            {CAPA_GRUPO.atributos.map(({ termino, valor }) => (
              <div key={termino}>
                <dt className="text-on-surface-variant">{termino}</dt>
                <dd className="font-medium">{valor}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </>
  );
}
