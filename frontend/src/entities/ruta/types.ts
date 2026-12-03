import type { LngLat } from "@/shared/lib/geo";
import type { IconName } from "@/shared/ui";

export interface RutaGuardada {
  origen: string;
  destino: string;
  accesible: boolean;
  coordenadas: LngLat[];
  pasos: { icono: IconName; titulo: string; texto: string; vertice: number }[];
}

export interface PasoRuta {
  icono: IconName;
  titulo: string;
  texto: string;
  /** Metros desde la salida. */
  inicio: number;
}

export interface Ruta {
  nombreDestino: string;
  coordenadas: LngLat[];
  total: number;
  pasos: PasoRuta[];
  aproximada: boolean;
  /** `null`: no hay información. */
  accesible: boolean | null;
}

export interface ExtremoRuta {
  codigo: string;
  nombre: string;
  centro: LngLat;
}

export type ModoRuta = "pie" | "auto";
