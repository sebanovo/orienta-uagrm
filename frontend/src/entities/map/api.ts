import { http } from "@/shared/api/http";

import type { MapaPayload, Recursos } from "./types";

export async function fetchMapa(): Promise<MapaPayload> {
  const { data } = await http.get<MapaPayload>("/mapa/");
  return data;
}

export async function fetchRecursos(): Promise<Recursos> {
  const { data } = await http.get<Recursos>("/recursos/");
  return data;
}
