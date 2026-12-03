import type { ModoRuta } from "@/entities/ruta";
import { formatoDistancia, formatoTiempo } from "@/shared/lib/formato";
import { Icon } from "@/shared/ui";
import type { IconName } from "@/shared/ui";

import type { Navegacion } from "../model/useNavegacion";

const MODOS: readonly { modo: ModoRuta; etiqueta: string; icono: IconName }[] =
  [
    { modo: "pie", etiqueta: "A pie", icono: "directions_walk" },
    { modo: "auto", etiqueta: "Auto / Micro", icono: "directions_car" },
  ];

function textoAccesibilidad(accesible: boolean | null): string {
  if (accesible === null) {
    return "Sin datos de accesibilidad";
  }
  return accesible ? "Con rampas (ejemplo)" : "Sin rampas (ejemplo)";
}

export function Itinerario({ navegacion }: { navegacion: Navegacion }) {
  const { ruta, paso, modo, setModo } = navegacion;

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Modo de transporte"
        className="grid grid-cols-2 gap-1 rounded-xl bg-surface-low p-1"
      >
        {MODOS.map((opcion) => (
          <button
            key={opcion.modo}
            type="button"
            aria-pressed={modo === opcion.modo}
            onClick={() => setModo(opcion.modo)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors hover:bg-surface-lowest aria-pressed:bg-primary-container aria-pressed:text-white"
          >
            <Icon name={opcion.icono} />
            {opcion.etiqueta}
          </button>
        ))}
      </div>

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
        <span>{formatoTiempo(navegacion.segundosRestantes)}</span>
        <span>{formatoDistancia(ruta.total)}</span>
        <span className="inline-flex items-center gap-1 text-secondary">
          <Icon name="accessible" className="size-4" />
          {textoAccesibilidad(ruta.accesible)}
        </span>
      </p>
      {ruta.aproximada ? (
        <p className="flex items-center gap-2 rounded-xl bg-brand-crimson-soft px-3 py-2 text-sm text-brand-crimson">
          <Icon name="info" />
          Ruta aproximada: línea recta hasta el destino.
        </p>
      ) : null}

      <ol className="flex flex-col gap-1">
        {ruta.pasos.map((item, indice) => {
          const actual = indice === paso;
          return (
            <li
              key={item.inicio}
              aria-current={actual ? "step" : undefined}
              className="flex items-start gap-3 rounded-xl p-3 aria-[current=step]:bg-primary-fixed"
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full ${
                  actual ? "bg-primary text-white" : "bg-surface-low"
                }`}
              >
                <Icon name={item.icono} className="size-4" />
              </span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">{item.titulo}</span>
                <span className="block text-on-surface-variant">
                  {item.texto}
                </span>
              </span>
              <span className="ml-auto shrink-0 text-xs text-on-surface-variant">
                {formatoDistancia(item.inicio)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
