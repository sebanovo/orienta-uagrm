import { http } from "@/shared/api/http";

import type {
  CercanosResponse,
  MapaPayload,
  Recursos,
  Ruta,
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

/** Ruta a pie desde la ubicación del usuario hasta un destino. */
export async function fetchRutaDesde(params: {
  origen: { lat: number; lng: number };
  destino: { lat: number; lng: number; nombre: string };
}): Promise<Ruta> {
  const search = new URLSearchParams({
    lat: String(params.origen.lat),
    lng: String(params.origen.lng),
    destino_lat: String(params.destino.lat),
    destino_lng: String(params.destino.lng),
    destino_nombre: params.destino.nombre,
  });
  const { data } = await http.get<Ruta>(`/rutas/calcular/?${search.toString()}`);
  return data;
}
