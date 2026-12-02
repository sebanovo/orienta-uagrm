import axios from "axios";

import { env } from "@/shared/config/env";

/**
 * Cliente HTTP único del frontend.
 * `baseURL` es relativo (`/api`), por lo que funciona igual detrás del proxy
 * de Vite en desarrollo y del proxy de Nginx en producción (sin CORS).
 */
export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 8_000,
  headers: { Accept: "application/json" },
});
