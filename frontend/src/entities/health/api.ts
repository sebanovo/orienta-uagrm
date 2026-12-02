import axios from "axios";

import { http } from "@/shared/api/http";

import type { HealthResponse } from "./types";

export interface HealthSnapshot {
  data: HealthResponse | null;
  error: string | null;
}

function describeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return "La solicitud excedió el tiempo de espera.";
    }
    if (!error.response) {
      return "No se pudo conectar con la API. ¿Está corriendo el backend?";
    }
    return `La API respondió con el código ${error.response.status}.`;
  }
  return "Error inesperado al consultar la API.";
}

/**
 * `GET /api/health/`.
 * El backend responde 503 cuando está degradado: se acepta como respuesta
 * válida para poder mostrar el detalle del problema en lugar de un error genérico.
 */
export async function fetchHealth(signal?: AbortSignal): Promise<HealthSnapshot> {
  try {
    const { data } = await http.get<HealthResponse>("/health/", {
      signal,
      validateStatus: (status) => status === 200 || status === 503,
    });

    return {
      data,
      error:
        data.status === "ok"
          ? null
          : "El servicio está degradado: revisa la base de datos o PostGIS.",
    };
  } catch (error) {
    return { data: null, error: describeError(error) };
  }
}
