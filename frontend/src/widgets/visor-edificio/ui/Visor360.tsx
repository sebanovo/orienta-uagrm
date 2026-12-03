import { useMemo, useState } from "react";

import type { Edificio } from "@/entities/edificio";
import { buscarEscena, saltosDe } from "@/entities/recorrido";
import type { Recorrido } from "@/entities/recorrido";
import { Icon, Modal, Panorama360 } from "@/shared/ui";

interface Visor360Props {
  edificio: Edificio;
  recorrido: Recorrido;
  onCerrar: () => void;
}

export function Visor360({ edificio, recorrido, onCerrar }: Visor360Props) {
  const [escenaId, setEscenaId] = useState(
    () =>
      recorrido.escenas.find((item) => item.edificio === edificio.codigo)?.id ??
      null,
  );
  const escena = buscarEscena(recorrido, escenaId);
  const saltos = useMemo(
    () => (escena ? saltosDe(recorrido, escena) : []),
    [escena, recorrido],
  );

  return (
    <Modal
      titulo={`Vista 360°: ${escena?.titulo ?? edificio.nombre}`}
      onCerrar={onCerrar}
      amplio
    >
      <div className="h-[60dvh] overflow-hidden rounded-xl bg-surface-low">
        {escena ? (
          <Panorama360
            key={escena.imagen}
            imagen={escena.imagen}
            saltos={saltos}
            onSaltar={setEscenaId}
          />
        ) : (
          <p
            role="status"
            className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-on-surface-variant"
          >
            <Icon name="360" className="size-12" />
            Todavía no hay una foto 360° disponible.
          </p>
        )}
      </div>
      {saltos.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {saltos.map(({ destino, texto }) => (
            <button
              key={destino}
              type="button"
              onClick={() => setEscenaId(destino)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-surface-low px-4 text-sm font-semibold hover:bg-primary-fixed"
            >
              <Icon name="arrow_upward" className="size-4" />
              {texto}
            </button>
          ))}
        </div>
      ) : null}
    </Modal>
  );
}
