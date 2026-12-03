import axios from "axios";

import type { Credenciales } from "./model/types";

const ESPERA_SIMULADA_MS = 800;

/**
 * SIMULACIÓN: acepta cualquier credencial con formato válido.
 * API real: reemplazar la espera por
 * `await http.post("/auth/login/", credenciales)` (cliente en `@/shared/api/http`).
 * Los errores HTTP ya se traducen en `describirErrorLogin`.
 */
export async function iniciarSesion(credenciales: Credenciales): Promise<void> {
  void credenciales;
  await new Promise((resolve) => {
    window.setTimeout(resolve, ESPERA_SIMULADA_MS);
  });
}

export function describirErrorLogin(error: unknown): string {
  const estado = axios.isAxiosError(error) ? error.response?.status : undefined;
  switch (estado) {
    case 400:
    case 401:
      return "Correo o contraseña incorrectos.";
    case 403:
      return "No tienes permiso para iniciar sesión.";
    case 404:
      return "El inicio de sesión aún no está disponible.";
    case 429:
      return "Demasiados intentos. Espera un momento.";
    default:
      // Sin respuesta, o un proxy (Vite/Nginx) que no alcanza el backend.
      return "No hay conexión con el servidor. Intenta más tarde.";
  }
}
