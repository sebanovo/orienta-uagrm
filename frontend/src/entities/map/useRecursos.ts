import { useEffect, useState } from "react";

import { fetchRecursos } from "./api";
import type { Recursos } from "./types";

let cache: Recursos | null = null;
let inflight: Promise<Recursos> | null = null;

export function cargarRecursos(): Promise<Recursos> {
  if (cache) {
    return Promise.resolve(cache);
  }
  if (!inflight) {
    inflight = fetchRecursos()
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

export function useRecursos(): {
  recursos: Recursos | null;
  loading: boolean;
} {
  const [recursos, setRecursos] = useState<Recursos | null>(cache);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let active = true;
    cargarRecursos()
      .then((data) => {
        if (active) {
          setRecursos(data);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { recursos, loading };
}
