import type { LngLat } from "@/shared/lib/geo";

export type CategoriaMapa =
  | "fup"
  | "facultad"
  | "aula"
  | "laboratorio"
  | "biblioteca"
  | "comedor"
  | "parqueo"
  | "admin"
  | "salud";

export interface Plano {
  piso: string;
  archivo: string;
}

export interface PropiedadesEdificio {
  nombre: string;
  codigo: string;
  categoria: CategoriaMapa;
  descripcion: string;
  activo: boolean;
  sede: string;
  horario: string;
  direccion: string;
  accesible: boolean;
  planos: Plano[];
}

export type GeometriaEdificio =
  | { type: "Point"; coordinates: LngLat }
  | { type: "Polygon"; coordinates: LngLat[][] };

export interface ColeccionEdificios {
  features: { properties: PropiedadesEdificio; geometry: GeometriaEdificio }[];
}

export interface Edificio extends PropiedadesEdificio {
  geometria: GeometriaEdificio;
  centro: LngLat;
  areaM2: number | null;
}
