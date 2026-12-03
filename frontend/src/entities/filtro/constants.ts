import { Accessibility, Building, CircleCheck } from "lucide-react";

import type { Filtro } from "./types";

/** PLACEHOLDER: etiquetas de la maqueta, todavía sin datos que las respalden. */
export const FILTROS: readonly Filtro[] = [
  { id: "central", etiqueta: "Campus Central Abierto", icono: CircleCheck },
  {
    id: "accesible",
    etiqueta: "Rutas con accesibilidad universal",
    icono: Accessibility,
  },
  { id: "modulos", etiqueta: "Módulos activos hoy", icono: Building },
];
