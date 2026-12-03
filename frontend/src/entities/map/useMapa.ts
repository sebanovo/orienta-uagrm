import { useEffect, useState } from "react";

import { fetchMapa } from "./api";
import type { MapaPayload } from "./types";

let cache: MapaPayload | null = null;
let inflight: Promise<MapaPayload> | null = null;

/** Carga compartida del payload del mapa (una petición para toda la SPA). */
export function cargarMapa(force = false): Promise<MapaPayload> {
  if (cache && !force) {
    return Promise.resolve(cache);
  }
  if (!inflight) {
    inflight = fetchMapa()
      .then((data) => {
        cache = data;
        inflight = null;
        return data;
      })
      .catch((error: unknown) => {
        inflight = null;
        throw error;
      });
  }
  return inflight;
}

export function invalidarMapa(): void {
  cache = null;
}

export function useMapa(): {
  data: MapaPayload | null;
  loading: boolean;
  error: string | null;
  recargar: () => void;
} {
  const [data, setData] = useState<MapaPayload | null>(cache);
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    cargarMapa(tick > 0)
      .then((payload) => {
        if (active) {
          setData(payload);
        }
      })
      .catch(() => {
        if (active) {
          setError("No se pudo cargar la información del campus.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [tick]);

  return {
    data,
    loading,
    error,
    recargar: () => setTick((value) => value + 1),
  };
}
