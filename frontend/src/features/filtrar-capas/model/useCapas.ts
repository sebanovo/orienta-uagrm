import { useState } from "react";

import { CLAVES_CATEGORIA } from "@/entities/edificio";
import type { ClaveCapa } from "@/entities/edificio";

export function useCapas() {
  const [capas, setCapas] = useState<ReadonlySet<ClaveCapa>>(
    () => new Set(CLAVES_CATEGORIA),
  );

  const alternar = (clave: ClaveCapa) => {
    setCapas((previas) => {
      const nuevas = new Set(previas);
      if (!nuevas.delete(clave)) {
        nuevas.add(clave);
      }
      return nuevas;
    });
  };

  const activar = (clave: ClaveCapa) => {
    setCapas((previas) =>
      previas.has(clave) ? previas : new Set([...previas, clave]),
    );
  };

  /** Afecta a las categorías; Accesibilidad conserva su estado. */
  const alternarTodas = () => {
    setCapas((previas) => {
      const nuevas = new Set(previas);
      const todas = CLAVES_CATEGORIA.every((clave) => nuevas.has(clave));
      CLAVES_CATEGORIA.forEach((clave) => {
        if (todas) {
          nuevas.delete(clave);
        } else {
          nuevas.add(clave);
        }
      });
      return nuevas;
    });
  };

  return { capas, alternar, activar, alternarTodas };
}
