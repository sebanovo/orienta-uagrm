import { useState } from "react";

export function useFiltros() {
  const [activos, setActivos] = useState<ReadonlySet<string>>(new Set());

  const alternar = (id: string) => {
    setActivos((previos) => {
      const siguientes = new Set(previos);
      if (!siguientes.delete(id)) {
        siguientes.add(id);
      }
      return siguientes;
    });
  };

  return { activos, alternar };
}
