import { http } from "@/shared/api/http";

import type { SessionUser } from "@/entities/session";

export interface AdminResumen {
  usuarios: {
    total: number;
    activos: number;
    administradores: number;
    editores: number;
    roles: Record<string, number>;
  };
  mapa: {
    capas: number;
    elementos: number;
    zonas: number;
    posiciones: number;
    rutas: number;
    recorridos: number;
    modelos: number;
    categorias: Record<string, number>;
    posiciones_categorias: Record<string, number>;
  };
}

export interface NuevoUsuarioPayload {
  email: string;
  password: string;
  first_name: string;
  last_name?: string;
  rol: "administrador" | "editor" | "consulta";
  capa_id?: number | null;
  telefono?: string;
}

export interface ActualizarUsuarioPayload {
  first_name?: string;
  last_name?: string;
  rol?: "administrador" | "editor" | "consulta";
  capa_id?: number | null;
  telefono?: string;
  activo?: boolean;
}

export async function fetchAdminResumen(): Promise<AdminResumen> {
  const { data } = await http.get<AdminResumen>("/admin/resumen/");
  return data;
}

export async function fetchUsuarios(): Promise<SessionUser[]> {
  const { data } = await http.get<{ usuarios: SessionUser[] }>(
    "/admin/usuarios/",
  );
  return data.usuarios;
}

export async function crearUsuario(
  payload: NuevoUsuarioPayload,
): Promise<SessionUser> {
  const { data } = await http.post<SessionUser>("/admin/usuarios/", payload);
  return data;
}

export async function actualizarUsuario(
  id: number,
  payload: ActualizarUsuarioPayload,
): Promise<SessionUser> {
  const { data } = await http.patch<SessionUser>(
    `/admin/usuarios/${id}/`,
    payload,
  );
  return data;
}
