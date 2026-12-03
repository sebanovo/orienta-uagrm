import { useState } from "react";

import type { Edificio } from "@/entities/edificio";
import { IconButton, Modal } from "@/shared/ui";

const ZOOM = { min: 1, max: 4, paso: 0.5 };

interface VisorPlanoProps {
  edificio: Edificio;
  onCerrar: () => void;
}

export function VisorPlano({ edificio, onCerrar }: VisorPlanoProps) {
  const [piso, setPiso] = useState(0);
  const [zoom, setZoom] = useState(ZOOM.min);
  const [fallidos, setFallidos] = useState<readonly string[]>([]);
  const plano = edificio.planos.at(piso);
  const disponible = plano && !fallidos.includes(plano.archivo);

  return (
    <Modal titulo={`Plano: ${edificio.nombre}`} onCerrar={onCerrar} amplio>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Piso" className="flex flex-wrap gap-2">
          {edificio.planos.map((item, indice) => (
            <button
              key={item.archivo}
              type="button"
              aria-pressed={indice === piso}
              onClick={() => {
                setPiso(indice);
                setZoom(ZOOM.min);
              }}
              className="h-10 rounded-xl px-4 text-sm font-semibold ring-1 ring-outline-variant hover:bg-surface-low aria-pressed:bg-primary-container aria-pressed:text-white"
            >
              {item.piso}
            </button>
          ))}
        </div>
        {disponible ? (
          <div className="flex items-center">
            <IconButton
              icon="remove"
              label="Alejar plano"
              disabled={zoom <= ZOOM.min}
              className="disabled:opacity-40"
              onClick={() => setZoom((z) => z - ZOOM.paso)}
            />
            <span className="w-14 text-center text-sm" aria-live="polite">
              {Math.round(zoom * 100)} %
            </span>
            <IconButton
              icon="add"
              label="Acercar plano"
              disabled={zoom >= ZOOM.max}
              className="disabled:opacity-40"
              onClick={() => setZoom((z) => z + ZOOM.paso)}
            />
          </div>
        ) : null}
      </div>
      {disponible ? (
        // Región desplazable: debe poder recorrerse con el teclado.
        <div
          role="region"
          aria-label="Imagen del plano"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="h-[60dvh] overflow-auto rounded-xl ring-1 ring-outline-variant"
        >
          <img
            src={plano.archivo}
            alt={`${edificio.nombre}, ${plano.piso}`}
            style={{ width: `${zoom * 100}%` }}
            className="max-w-none"
            onError={() =>
              setFallidos((previos) => [...previos, plano.archivo])
            }
          />
        </div>
      ) : (
        <p role="status" className="py-16 text-center text-on-surface-variant">
          Todavía no hay un plano disponible
          {plano ? ` para ${plano.piso}` : " para este edificio"}.
        </p>
      )}
    </Modal>
  );
}
