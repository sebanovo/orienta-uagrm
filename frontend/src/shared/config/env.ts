function numberFromEnv(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === "") {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Configuración pública del frontend.
 * Los valores provienen del único `.env` de la raíz del repositorio.
 */
export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? "Orienta UAGRM",
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "/api",
  healthPollMs: numberFromEnv(import.meta.env.VITE_HEALTH_POLL_MS, 15_000),
  map: {
    lat: numberFromEnv(import.meta.env.VITE_MAP_CENTER_LAT, -17.77738),
    lng: numberFromEnv(import.meta.env.VITE_MAP_CENTER_LNG, -63.19173),
    zoom: numberFromEnv(import.meta.env.VITE_MAP_ZOOM, 16),
  },
} as const;
