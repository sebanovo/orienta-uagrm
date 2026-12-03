import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { buscarEscena, obtenerRecorrido, saltosDe } from "@/entities/recorrido";
import { ROUTES } from "@/shared/config/routes";
import { useCarga } from "@/shared/lib/useCarga";
import { Badge, ButtonLink, Icon, Panorama360 } from "@/shared/ui";
import { SiteHeader } from "@/widgets/site-header";

export function RecorridoPage() {
  const { datos, error } = useCarga(obtenerRecorrido);
  const [parametros, setParametros] = useSearchParams();

  const escena = datos
    ? (buscarEscena(datos, parametros.get("escena")) ??
      buscarEscena(datos, datos.inicio))
    : undefined;
  const saltos = useMemo(
    () => (datos && escena ? saltosDe(datos, escena) : []),
    [datos, escena],
  );
  const saltar = (destino: string) => setParametros({ escena: destino });

  return (
    <div className="flex h-dvh flex-col">
      <SiteHeader />
      <main className="relative min-h-0 flex-1 bg-on-surface text-white">
        {escena ? (
          <Panorama360
            key={escena.imagen}
            imagen={escena.imagen}
            saltos={saltos}
            onSaltar={saltar}
          />
        ) : (
          <p role="status" className="p-8">
            {error ? "No se pudo cargar el recorrido." : "Cargando recorrido…"}
          </p>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2 pl-10">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl bg-surface-lowest px-4 py-2 text-on-surface shadow-md">
            <h1 className="font-semibold" aria-live="polite">
              {escena?.titulo ?? "Recorrido"}
            </h1>
            <Badge>Imagen de ejemplo</Badge>
          </div>
          <ButtonLink
            to={ROUTES.mapa}
            className="pointer-events-auto inline-flex"
          >
            <Icon name="map" />
            Volver al mapa
          </ButtonLink>
        </div>

        <nav
          aria-label="Escenas vecinas"
          className="absolute inset-x-3 bottom-6 flex flex-wrap justify-center gap-2"
        >
          {saltos.map(({ destino, texto }) => (
            <button
              key={destino}
              type="button"
              onClick={() => saltar(destino)}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-surface-lowest px-4 text-sm font-semibold text-on-surface shadow-md transition-colors hover:bg-primary-fixed"
            >
              <Icon name="arrow_upward" className="size-5 text-primary" />
              {texto}
            </button>
          ))}
        </nav>
      </main>
    </div>
  );
}
