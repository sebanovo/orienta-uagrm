import type { IconName } from "@/shared/ui/iconos";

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
  /** Código de la capa que se abre en el mapa. */
  capa: string;
}
