export interface Estadistica {
  valor: string;
  etiqueta: string;
}

/** PLACEHOLDER: «6 sedes» y la navegación por voz no están verificadas. */
export const DATOS_LOGIN_PLACEHOLDER: readonly Estadistica[] = [
  { valor: "22", etiqueta: "capas" },
  { valor: "6", etiqueta: "sedes" },
  { valor: "Voz", etiqueta: "navegación" },
];

/** PLACEHOLDER: cifras de la maqueta, sin verificar. No son datos reales. */
export const ESTADISTICAS_PLACEHOLDER: readonly Estadistica[] = [
  { valor: "150+", etiqueta: "Módulos" },
  { valor: "24", etiqueta: "Puertas de ingreso" },
  { valor: "100%", etiqueta: "Cobertura peatonal" },
];
