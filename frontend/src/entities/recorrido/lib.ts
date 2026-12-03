import type { SaltoPanorama } from "@/shared/ui";

import type { Escena, Recorrido } from "./types";

export function buscarEscena(
  recorrido: Recorrido,
  id: string | null,
): Escena | undefined {
  return recorrido.escenas.find((escena) => escena.id === id);
}

/** Descarta los saltos hacia escenas que no existen. */
export function saltosDe(
  recorrido: Recorrido,
  escena: Escena,
): SaltoPanorama[] {
  return escena.saltos.flatMap((salto) => {
    const vecina = buscarEscena(recorrido, salto.destino);
    return vecina ? [{ ...salto, texto: `Ir a ${vecina.titulo}` }] : [];
  });
}
