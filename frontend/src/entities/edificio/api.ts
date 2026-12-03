import { http } from "@/shared/api/http";

import { aEdificios } from "./lib";
import type { ColeccionEdificios, Edificio } from "./types";

// Datos estáticos. Con backend: cambiar por `http.get("/lugares/")`.
export async function obtenerEdificios(): Promise<Edificio[]> {
  const { data } = await http.get<ColeccionEdificios>(
    "/data/edificios.geojson",
    { baseURL: "" },
  );
  return aEdificios(data);
}
