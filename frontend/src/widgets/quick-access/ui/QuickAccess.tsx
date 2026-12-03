import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { CATEGORIAS } from "@/entities/categoria";
import type { Categoria, TonoCategoria } from "@/entities/categoria";
import { ROUTES } from "@/shared/config/routes";
import { Badge } from "@/shared/ui";

const TONOS: Record<TonoCategoria, string> = {
  azul: "bg-primary-fixed text-primary",
  marino: "bg-brand-navy-soft text-brand-navy",
  verde: "bg-secondary-soft text-secondary",
  violeta: "bg-tertiary-soft text-tertiary",
  carmesi: "bg-brand-crimson-soft text-brand-crimson",
  rojo: "bg-error-soft text-error",
};

export function QuickAccess() {
  return (
    <section aria-labelledby="accesos-titulo" className="mt-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2 id="accesos-titulo" className="text-2xl font-bold text-brand-navy">
          Accesos Rápidos por Categoría
        </h2>
        <Link
          to={ROUTES.directorio}
          className="inline-flex items-center gap-1 py-2 text-sm font-semibold text-primary hover:underline"
        >
          Ver directorio completo
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {CATEGORIAS.map((categoria) => (
          <li key={categoria.id}>
            <TarjetaCategoria categoria={categoria} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function TarjetaCategoria({ categoria }: { categoria: Categoria }) {
  const { id, nombre, descripcion, icono: Icono, tono, capa } = categoria;
  const borde = categoria.enDesarrollo
    ? "ring-2 ring-brand-crimson"
    : "ring-1 ring-outline-variant/50";

  return (
    <Link
      to={`${ROUTES.directorio}?categoria=${id}`}
      className={`flex h-full flex-col gap-4 rounded-xl bg-surface-lowest p-6 shadow-sm transition-shadow hover:shadow-md ${borde}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`grid size-12 shrink-0 place-items-center rounded-xl ${TONOS[tono]}`}
        >
          <Icono className="size-6" aria-hidden="true" />
        </span>
        {categoria.enDesarrollo ? (
          <Badge>{capa ? `Capa ${capa} · ` : ""}En desarrollo</Badge>
        ) : null}
      </div>
      <div>
        <h3 className="mb-1.5 text-lg leading-6 font-semibold">{nombre}</h3>
        <p className="text-sm text-on-surface-variant">{descripcion}</p>
      </div>
    </Link>
  );
}
