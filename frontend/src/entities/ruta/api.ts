import { http } from "@/shared/api/http";

import type { RutaGuardada } from "./types";

// Datos estáticos. Con backend: cambiar por el servicio de rutas.
export async function obtenerRutas(): Promise<RutaGuardada[]> {
  const { data } = await http.get<{ rutas: RutaGuardada[] }>(
    "/data/rutas.json",
    { baseURL: "" },
  );
  return data.rutas;
}
