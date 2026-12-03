import type { LucideIcon } from "lucide-react";

export type TonoCategoria =
  | "azul"
  | "marino"
  | "verde"
  | "violeta"
  | "carmesi"
  | "rojo";

export interface Categoria {
  id: string;
  nombre: string;
  descripcion: string;
  icono: LucideIcon;
  tono: TonoCategoria;
  /** Número de capa del proyecto, si el equipo es responsable de ella. */
  capa?: number;
  enDesarrollo?: boolean;
}
