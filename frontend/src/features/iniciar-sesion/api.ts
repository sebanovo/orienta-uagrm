import axios from "axios";

import { http } from "@/shared/api/http";

import type { Credenciales } from "./model/types";

/**
 * `POST /api/auth/login/`.
 * PLACEHOLDER: el backend aún no expone esta ruta; confirmar contrato y sesión.
 */
export async function iniciarSesion(credenciales: Credenciales): Promise<void> {
  await http.post("/auth/login/", credenciales);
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
