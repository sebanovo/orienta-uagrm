import { useCallback, useSyncExternalStore } from "react";

export function useMediaQuery(consulta: string): boolean {
  const suscribir = useCallback(
    (avisar: () => void) => {
      const media = window.matchMedia(consulta);
      media.addEventListener("change", avisar);
      return () => media.removeEventListener("change", avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(
    suscribir,
    () => window.matchMedia(consulta).matches,
  );
}

export const ES_TABLET = "(min-width: 760px)";
export const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";
