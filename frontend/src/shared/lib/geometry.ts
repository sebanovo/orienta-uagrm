import type { Geometry } from "geojson";

/**
 * Centro aproximado de una geometría GeoJSON (útil para enfocar el mapa).
 * Para polígonos y líneas usa el promedio de sus coordenadas; no pretende ser
 * un centroide geométrico exacto, solo un punto de encuadre.
 */
export function centroGeometria(
  geometry: Geometry,
  fallback: [number, number],
): [number, number] {
  const puntos: [number, number][] = [];
  const walk = (value: unknown) => {
    if (!Array.isArray(value)) {
      return;
    }
    if (typeof value[0] === "number" && typeof value[1] === "number") {
      puntos.push([value[0] as number, value[1] as number]);
      return;
    }
    value.forEach(walk);
  };
  walk((geometry as { coordinates?: unknown }).coordinates);
  if (!puntos.length) {
    return fallback;
  }
  return [
    puntos.reduce((sum, point) => sum + point[0], 0) / puntos.length,
    puntos.reduce((sum, point) => sum + point[1], 0) / puntos.length,
  ];
}
