import { http } from "@/shared/api/http";

import type { Recorrido } from "./types";

export async function obtenerRecorrido(): Promise<Recorrido> {
  const { data } = await http.get<Recorrido>("/data/recorrido.json", {
    baseURL: "",
  });
  return data;
}
