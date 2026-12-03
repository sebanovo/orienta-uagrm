import { useState } from "react";

import { formatoDistancia, formatoHora, formatoTiempo } from "@/shared/lib/formato";
import { Icon, Modal } from "@/shared/ui";

import type { Navegacion } from "../model/useNavegacion";

interface BarraRutaProps {
  navegacion: Navegacion;
  onVerItinerario: () => void;
  onFinalizar: () => void;
}

const BOTON =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors";

export function BarraRuta({
  navegacion,
  onVerItinerario,
  onFinalizar,
}: BarraRutaProps) {
  const [confirmando, setConfirmando] = useState(false);
  const { vozActiva } = navegacion;

  return (
    <section
      aria-label="Resumen de la ruta"
      className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl bg-surface-lowest p-2 pl-4 shadow-xl tablet:gap-6"
    >
      <dl className="flex items-center gap-4 tablet:gap-6">
        <Dato
          etiqueta="Tiempo"
          valor={
            navegacion.llego
              ? "Llegaste"
              : formatoTiempo(navegacion.segundosRestantes)
          }
        />
        <Dato
          etiqueta="Distancia"
          valor={formatoDistancia(navegacion.distanciaRestante)}
        />
        <Dato
          etiqueta="Llegada"
          valor={formatoHora(navegacion.horaLlegada)}
          className="hidden tablet:block"
        />
      </dl>
      <div className="flex items-center gap-1 tablet:gap-2">
        <button
          type="button"
          aria-label="Ver itinerario"
          onClick={onVerItinerario}
          className={`${BOTON} hover:bg-surface-low`}
        >
          <Icon name="directions" />
          <span className="hidden lg:inline">Itinerario</span>
        </button>
        {navegacion.vozDisponible ? (
          <button
            type="button"
            aria-label={vozActiva ? "Silenciar" : "Activar voz"}
            onClick={navegacion.alternarVoz}
            className={`${BOTON} hover:bg-surface-low`}
          >
            <Icon name={vozActiva ? "volume_up" : "volume_off"} />
            <span className="hidden lg:inline">
              {vozActiva ? "Silenciar" : "Activar voz"}
            </span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={() =>
            navegacion.llego ? onFinalizar() : setConfirmando(true)
          }
          className={`${BOTON} bg-error text-white hover:bg-on-error-soft`}
        >
          Finalizar
        </button>
      </div>

      {confirmando ? (
        <Modal
          titulo="¿Finalizar la ruta?"
          onCerrar={() => setConfirmando(false)}
        >
          <p className="text-sm text-on-surface-variant">
            Dejarás de recibir indicaciones hacia{" "}
            {navegacion.ruta.nombreDestino}.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              className={`${BOTON} bg-surface-low hover:bg-primary-fixed`}
            >
              Continuar ruta
            </button>
            <button
              type="button"
              onClick={onFinalizar}
              className={`${BOTON} bg-error text-white hover:bg-on-error-soft`}
            >
              Sí, finalizar
            </button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

function Dato({
  etiqueta,
  valor,
  className = "",
}: {
  etiqueta: string;
  valor: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs text-on-surface-variant">{etiqueta}</dt>
      <dd className="font-bold whitespace-nowrap">{valor}</dd>
    </div>
  );
}
