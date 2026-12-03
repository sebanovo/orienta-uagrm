import { useEffect, useRef } from "react";

import {
  CAPA_ACCESIBILIDAD,
  CATEGORIAS_MAPA,
  CLAVES_CATEGORIA,
} from "@/entities/edificio";
import type { ClaveCapa, Edificio } from "@/entities/edificio";

const FILA =
  "flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 text-sm hover:bg-surface-low";

interface ListaCapasProps {
  edificios: readonly Edificio[];
  capas: ReadonlySet<ClaveCapa>;
  onAlternar: (clave: ClaveCapa) => void;
  onAlternarTodas: () => void;
}

export function ListaCapas({
  edificios,
  capas,
  onAlternar,
  onAlternarTodas,
}: ListaCapasProps) {
  const todasRef = useRef<HTMLInputElement>(null);
  const activas = CLAVES_CATEGORIA.filter((clave) => capas.has(clave)).length;
  const parcial = activas > 0 && activas < CLAVES_CATEGORIA.length;

  useEffect(() => {
    if (todasRef.current) {
      todasRef.current.indeterminate = parcial;
    }
  }, [parcial]);

  return (
    <fieldset>
      <legend className="sr-only">Capas del mapa</legend>
      <label className={`${FILA} font-semibold`}>
        <input
          ref={todasRef}
          type="checkbox"
          checked={activas === CLAVES_CATEGORIA.length}
          onChange={onAlternarTodas}
          className="size-4 accent-primary-container"
        />
        Activar / desactivar todas
        <span className="ml-auto text-xs font-medium text-on-surface-variant">
          {activas} de {CLAVES_CATEGORIA.length}
        </span>
      </label>
      <hr className="my-2 border-outline-variant" />
      {CLAVES_CATEGORIA.map((clave) => {
        const { nombre, color } = CATEGORIAS_MAPA[clave];
        const total = edificios.filter((e) => e.categoria === clave).length;
        return (
          <label key={clave} className={FILA}>
            <input
              type="checkbox"
              checked={capas.has(clave)}
              onChange={() => onAlternar(clave)}
              className="size-4 accent-primary-container"
            />
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span>
              {nombre}
              <span className="block text-xs text-on-surface-variant">
                {total} {total === 1 ? "elemento" : "elementos"}
              </span>
            </span>
          </label>
        );
      })}
      <hr className="my-2 border-outline-variant" />
      <label className={FILA}>
        <input
          type="checkbox"
          checked={capas.has(CAPA_ACCESIBILIDAD)}
          onChange={() => onAlternar(CAPA_ACCESIBILIDAD)}
          className="size-4 accent-primary-container"
        />
        Accesibilidad
      </label>
    </fieldset>
  );
}
