import { http } from "@/shared/api/http";

import type {
  CercanosResponse,
  MapaPayload,
  Recursos,
  RutaDistanciaResponse,
  ZonasContieneResponse,
} from "./types";

export async function fetchMapa(): Promise<MapaPayload> {
  const { data } = await http.get<MapaPayload>("/mapa/");
  return data;
}

export async function fetchRecursos(): Promise<Recursos> {
  const { data } = await http.get<Recursos>("/recursos/");
  return data;
}

export async function fetchCercanos(params: {
  lat: number;
  lng: number;
  radio: number;
  categoria?: string;
  limite?: number;
}): Promise<CercanosResponse> {
  const search = new URLSearchParams({
    lat: String(params.lat),
    lng: String(params.lng),
    radio: String(params.radio),
    limite: String(params.limite ?? 40),
  });
  if (params.categoria) {
    search.set("categoria", params.categoria);
  }
  const { data } = await http.get<CercanosResponse>(
    `/cercanos/?${search.toString()}`,
  );
  return data;
}

export async function fetchZonasContiene(
  lat: number,
  lng: number,
): Promise<ZonasContieneResponse> {
  const { data } = await http.get<ZonasContieneResponse>(
    `/zonas/contiene/?lat=${lat}&lng=${lng}`,
  );
  return data;
}

export async function fetchRutaDistancia(
  slug: string,
): Promise<RutaDistanciaResponse> {
  const { data } = await http.get<RutaDistanciaResponse>(
    `/rutas/${slug}/distancia/`,
  );
  return data;
}
