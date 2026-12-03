import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { buscarEdificios, CATEGORIAS_MAPA } from "@/entities/edificio";
import type { Edificio } from "@/entities/edificio";
import { Icon } from "@/shared/ui";

import { ETIQUETAS_VOZ, PLACEHOLDER_ESCUCHANDO } from "../model/textos";
import { useBusquedaVoz } from "../model/useBusquedaVoz";

const PLACEHOLDER = "Buscar módulos, facultades, aulas o servicios…";
const MAXIMO = 6;

interface BuscadorEdificiosProps {
  edificios: readonly Edificio[];
  textoInicial?: string;
  onElegir: (edificio: Edificio) => void;
}

export function BuscadorEdificios({
  edificios,
  textoInicial = "",
  onElegir,
}: BuscadorEdificiosProps) {
  const [texto, setTexto] = useState(textoInicial);
  const [abierto, setAbierto] = useState(Boolean(textoInicial));
  const [activo, setActivo] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listaId = useId();

  const escribir = (valor: string) => {
    setTexto(valor);
    setActivo(0);
    setAbierto(true);
  };
  const voz = useBusquedaVoz(escribir);

  const resultados = buscarEdificios(edificios, texto).slice(0, MAXIMO);
  const mostrar = abierto && texto.trim() !== "";
  const escuchando = voz.estado === "escuchando";
  const noSoportado = voz.estado === "no-soportado";

  useEffect(() => {
    const atajo = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    document.addEventListener("keydown", atajo);
    return () => document.removeEventListener("keydown", atajo);
  }, []);

  const elegir = (edificio: Edificio) => {
    setTexto(edificio.nombre);
    setAbierto(false);
    onElegir(edificio);
  };

  const alPresionar = (event: KeyboardEvent<HTMLInputElement>) => {
    const total = resultados.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setAbierto(true);
      if (total) {
        const paso = event.key === "ArrowDown" ? 1 : -1;
        setActivo((previo) => (previo + paso + total) % total);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      const elegido = resultados.at(activo);
      if (elegido) {
        elegir(elegido);
      } else {
        setAbierto(true);
      }
    } else if (event.key === "Escape") {
      setAbierto(false);
    }
  };

  return (
    <div
      role="search"
      className="relative w-full"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setAbierto(false);
        }
      }}
    >
      <div className="flex h-11 items-center gap-2 rounded-xl bg-surface-lowest pl-3 ring-1 ring-outline-variant focus-within:ring-2 focus-within:ring-primary-container">
        <Icon name="search" className="size-5 text-on-surface-variant" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="Buscar en el campus"
          aria-expanded={mostrar && resultados.length > 0}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={
            mostrar && resultados.length ? `${listaId}-${activo}` : undefined
          }
          autoComplete="off"
          value={texto}
          placeholder={escuchando ? PLACEHOLDER_ESCUCHANDO : PLACEHOLDER}
          onChange={(event) => escribir(event.target.value)}
          onFocus={() => setAbierto(true)}
          onKeyDown={alPresionar}
          className="w-full min-w-0 bg-transparent text-base text-ellipsis outline-none placeholder:text-on-surface-variant tablet:text-sm"
        />
        <kbd className="hidden shrink-0 rounded bg-surface-low px-1.5 py-0.5 text-[11px] text-on-surface-variant xl:block">
          Ctrl+K
        </kbd>
        <button
          type="button"
          onClick={voz.alternar}
          disabled={noSoportado}
          aria-label={ETIQUETAS_VOZ[voz.estado]}
          title={ETIQUETAS_VOZ[voz.estado]}
          className={`grid size-11 shrink-0 place-items-center rounded-xl disabled:opacity-50 ${
            escuchando
              ? "bg-brand-crimson-soft text-brand-crimson"
              : "text-on-surface-variant enabled:hover:text-primary"
          }`}
        >
          <Icon name={noSoportado ? "mic_off" : "mic"} />
        </button>
      </div>

      <ul
        id={listaId}
        role="listbox"
        aria-label="Sugerencias"
        hidden={!mostrar || resultados.length === 0}
        className="absolute inset-x-0 top-full z-50 mt-1 max-h-80 overflow-auto rounded-xl bg-surface-lowest p-1 shadow-xl ring-1 ring-outline-variant"
      >
        {resultados.map((edificio, indice) => {
          const { nombre, color } = CATEGORIAS_MAPA[edificio.categoria];
          return (
            // El teclado se maneja en el combobox (aria-activedescendant).
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={edificio.codigo}
              id={`${listaId}-${indice}`}
              role="option"
              tabIndex={-1}
              aria-selected={indice === activo}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => elegir(edificio)}
              className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-surface-low aria-selected:bg-primary-fixed"
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {edificio.nombre}
                </span>
                <span className="block truncate text-xs text-on-surface-variant">
                  {edificio.codigo} · {nombre}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p
        role="status"
        className={
          mostrar && resultados.length === 0
            ? "absolute inset-x-0 top-full z-50 mt-1 rounded-xl bg-surface-lowest p-4 text-sm shadow-xl ring-1 ring-outline-variant"
            : "sr-only"
        }
      >
        {mostrar && resultados.length === 0 ? "Sin resultados" : voz.error}
      </p>
    </div>
  );
}
