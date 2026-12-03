import { ROUTES } from "@/shared/config/routes";
import { Badge, ButtonLink } from "@/shared/ui";

export function EnDesarrolloPage({ titulo }: { titulo: string }) {
  return (
    <section className="flex flex-col items-center gap-4 py-24 text-center">
      <Badge>En desarrollo</Badge>
      <h1 className="text-3xl font-extrabold text-brand-navy">{titulo}</h1>
      <p className="text-on-surface-variant">
        Estamos trabajando en esta sección.
      </p>
      <ButtonLink to={ROUTES.inicio}>Volver al inicio</ButtonLink>
    </section>
  );
}
