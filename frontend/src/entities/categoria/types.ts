import type { IconName } from "@/shared/ui";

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
  icono: IconName;
  tono: TonoCategoria;
  /** Número de capa del proyecto, si el equipo es responsable de ella. */
  capa?: number;
  enDesarrollo?: boolean;
}
