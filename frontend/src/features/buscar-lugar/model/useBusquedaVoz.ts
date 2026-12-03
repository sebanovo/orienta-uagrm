import { useEffect, useRef, useState } from "react";

import { obtenerReconocedor } from "./speech";
import type { Reconocedor } from "./speech";

export type EstadoVoz = "inactivo" | "escuchando" | "no-soportado";

const MENSAJE_ERROR =
  "No se pudo usar el micrófono. Revisa los permisos o escribe tu búsqueda.";

export function useBusquedaVoz(onTexto: (texto: string) => void) {
  const [estado, setEstado] = useState<EstadoVoz>(() =>
    obtenerReconocedor() ? "inactivo" : "no-soportado",
  );
  const [error, setError] = useState<string | null>(null);
  const actual = useRef<Reconocedor | null>(null);

  const detener = () => {
    const reconocedor = actual.current;
    // Se suelta antes de abortar: los eventos tardíos se ignoran.
    actual.current = null;
    reconocedor?.abort();
  };

  useEffect(() => detener, []);

  const alternar = () => {
    if (actual.current) {
      detener();
      setEstado("inactivo");
      return;
    }

    const Constructor = obtenerReconocedor();
    if (!Constructor) {
      setEstado("no-soportado");
      return;
    }

    const reconocedor = new Constructor();
    const vigente = () => actual.current === reconocedor;
    const terminar = (mensaje: string | null) => {
      if (vigente()) {
        actual.current = null;
        setEstado("inactivo");
        setError(mensaje);
      }
    };

    reconocedor.lang = "es-BO";
    reconocedor.interimResults = false;
    reconocedor.onresult = (event) => {
      const texto = event.results[0]?.[0]?.transcript.trim();
      if (vigente() && texto) {
        onTexto(texto);
      }
    };
    reconocedor.onerror = () => terminar(MENSAJE_ERROR);
    reconocedor.onend = () => terminar(null);

    actual.current = reconocedor;
    setError(null);
    setEstado("escuchando");
    try {
      reconocedor.start();
    } catch {
      terminar(MENSAJE_ERROR);
    }
  };

  return { estado, error, alternar };
}
