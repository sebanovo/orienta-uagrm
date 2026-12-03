export type Rol = "administrador" | "editor" | "consulta";

export interface SessionUser {
  id: number;
  username: string;
  email: string;
  nombre: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_active: boolean;
  rol: Rol;
  capa: { id: number; codigo: string; nombre: string; color: string } | null;
  telefono: string;
  fecha_registro: string;
}

export interface LoginResponse {
  token: string;
  user: SessionUser;
}
