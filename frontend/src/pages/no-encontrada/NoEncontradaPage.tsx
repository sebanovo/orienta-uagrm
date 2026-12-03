import { ROUTES } from "@/shared/config/routes";
import { ButtonLink } from "@/shared/ui";

export function NoEncontradaPage() {
  return (
    <section className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold text-brand-navy">
        Página no encontrada
      </h1>
      <ButtonLink to={ROUTES.inicio}>Volver al inicio</ButtonLink>
    </section>
  );
}
