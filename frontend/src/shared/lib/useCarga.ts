import { useEffect, useState } from "react";

/** `cargar` debe ser estable (función de módulo). */
export function useCarga<T>(cargar: () => Promise<T>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vigente = true;
    cargar()
      .then((valor) => {
        if (vigente) {
          setDatos(valor);
        }
      })
      .catch(() => {
        if (vigente) {
          setError(true);
        }
      });
    return () => {
      vigente = false;
    };
  }, [cargar]);

  return { datos, error };
}
