import { formatoDistancia } from "@/shared/lib/formato";
import { Icon } from "@/shared/ui";

import type { Navegacion } from "../model/useNavegacion";

export function BannerRuta({ navegacion }: { navegacion: Navegacion }) {
  const { ruta, paso, siguiente, llego, distanciaSiguiente } = navegacion;
  const proxima = siguiente === ruta.pasos.at(-1)
    ? `Llegada a ${ruta.nombreDestino}`
    : siguiente?.texto;
  const despues = ruta.pasos.at(paso + 2);

  return (
    <section
      aria-label="Instrucción de la ruta"
      className="pointer-events-auto w-full max-w-lg overflow-hidden rounded-xl bg-primary text-white shadow-xl"
    >
      <p className="sr-only" role="status">
        {ruta.pasos[paso].texto}
      </p>
      <div className="flex items-center gap-4 p-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white text-primary">
          <Icon
            name={llego ? "flag" : (siguiente?.icono ?? "flag")}
            className="size-8"
          />
        </span>
        <div className="min-w-0">
          <p className="text-xl font-bold">
            {llego ? "Llegaste" : `En ${formatoDistancia(distanciaSiguiente)}`}
          </p>
          <p className="text-sm">
            {llego ? ruta.nombreDestino : proxima}
          </p>
        </div>
      </div>
      {despues && !llego ? (
        <p className="hidden items-center gap-2 bg-black/15 px-4 py-2 text-xs tablet:flex">
          <span className="font-semibold">Siguiente:</span>
          <Icon name={despues.icono} className="size-4" />
          {despues.titulo}
        </p>
      ) : null}
    </section>
  );
}
