import type { CategoriaMapa } from "./types";

export const CATEGORIAS_MAPA: Record<
  CategoriaMapa,
  { nombre: string; color: string }
> = {
  fup: { nombre: "FUP y Asociaciones Docentes", color: "#7c329b" },
  facultad: { nombre: "Facultades y Decanatos", color: "#2563eb" },
  aula: { nombre: "Aulas y Módulos de Clases", color: "#1d4ed8" },
  laboratorio: { nombre: "Laboratorios Especializados", color: "#0f766e" },
  biblioteca: { nombre: "Bibliotecas y Salas de Estudio", color: "#1e3a8a" },
  comedor: { nombre: "Comedores y Quioscos", color: "#a855f7" },
  parqueo: { nombre: "Parqueos y Baños", color: "#059669" },
  admin: { nombre: "Oficinas Administrativas", color: "#64748b" },
  salud: { nombre: "Seguridad y Asistencia Médica", color: "#dc2626" },
};

export const CLAVES_CATEGORIA = Object.keys(
  CATEGORIAS_MAPA,
) as CategoriaMapa[];

/** Capa superpuesta: marca los edificios con acceso universal. */
export const CAPA_ACCESIBILIDAD = "accesibilidad";
export type ClaveCapa = CategoriaMapa | typeof CAPA_ACCESIBILIDAD;

export const CHIPS_CAPAS: readonly { clave: ClaveCapa; etiqueta: string }[] = [
  { clave: "facultad", etiqueta: "Facultades" },
  { clave: "fup", etiqueta: "Gremios y FUP" },
  { clave: "laboratorio", etiqueta: "Laboratorios" },
  { clave: CAPA_ACCESIBILIDAD, etiqueta: "Accesibilidad" },
];

/** Punto de partida de las rutas de ejemplo. */
export const CODIGO_ORIGEN = "M225";
