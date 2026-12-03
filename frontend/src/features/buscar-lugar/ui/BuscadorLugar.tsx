import { Mic, MicOff, Search } from "lucide-react";
import { useId, useState } from "react";
import type { FormEvent } from "react";

import {
  ETIQUETAS_VOZ,
  PLACEHOLDER_BUSQUEDA,
  PLACEHOLDER_ESCUCHANDO,
} from "../model/textos";
import { useBusquedaVoz } from "../model/useBusquedaVoz";

interface BuscadorLugarProps {
  onSearch: (texto: string) => void;
}

export function BuscadorLugar({ onSearch }: BuscadorLugarProps) {
  const [texto, setTexto] = useState("");
  const voz = useBusquedaVoz(setTexto);
  const ayudaId = useId();

  const escuchando = voz.estado === "escuchando";
  const noSoportado = voz.estado === "no-soportado";
  const IconoVoz = noSoportado ? MicOff : Mic;

  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const consulta = texto.trim();
    if (consulta) {
      onSearch(consulta);
    }
  };

  return (
    <div>
      <form
        role="search"
        onSubmit={enviar}
        className="flex flex-col gap-2 rounded-xl bg-surface-lowest p-2.5 shadow-lg ring-1 ring-outline-variant focus-within:ring-2 focus-within:ring-primary-container sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Search
            className="ml-2 size-5 shrink-0 text-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="search"
            value={texto}
            onChange={(event) => setTexto(event.target.value)}
            aria-label="Buscar un lugar del campus"
            aria-describedby={ayudaId}
            placeholder={escuchando ? PLACEHOLDER_ESCUCHANDO : PLACEHOLDER_BUSQUEDA}
            className="w-full min-w-0 bg-transparent py-3 text-base text-ellipsis outline-none placeholder:text-on-surface-variant sm:text-sm"
          />
          <button
            type="button"
            onClick={voz.alternar}
            disabled={noSoportado}
            aria-label={ETIQUETAS_VOZ[voz.estado]}
            title={ETIQUETAS_VOZ[voz.estado]}
            className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              escuchando
                ? "bg-brand-crimson-soft text-brand-crimson"
                : "text-on-surface-variant enabled:hover:bg-surface-low enabled:hover:text-primary"
            }`}
          >
            <IconoVoz className="size-5" aria-hidden="true" />
          </button>
        </div>
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-primary-container px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary"
        >
          Buscar en el Campus
        </button>
      </form>
      <span id={ayudaId} className="sr-only">
        {noSoportado ? ETIQUETAS_VOZ["no-soportado"] : ""}
      </span>
      <p
        role="status"
        className={
          voz.error ? "mt-3 text-sm font-medium text-brand-crimson" : "sr-only"
        }
      >
        {voz.error ?? (escuchando ? "Escuchando" : "")}
      </p>
    </div>
  );
}
