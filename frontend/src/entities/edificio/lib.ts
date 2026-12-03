import { areaM2 } from "@/shared/lib/geo";
import type { LngLat } from "@/shared/lib/geo";

import type { ColeccionEdificios, Edificio, GeometriaEdificio } from "./types";

function centroDe(geometria: GeometriaEdificio): LngLat {
  if (geometria.type === "Point") {
    return geometria.coordinates;
  }
  const lngs = geometria.coordinates[0].map(([lng]) => lng);
  const lats = geometria.coordinates[0].map(([, lat]) => lat);
  return [
    (Math.min(...lngs) + Math.max(...lngs)) / 2,
    (Math.min(...lats) + Math.max(...lats)) / 2,
  ];
}

export function aEdificios(coleccion: ColeccionEdificios): Edificio[] {
  return coleccion.features
    .filter(({ properties }) => properties.activo)
    .map(({ properties, geometry }) => ({
      ...properties,
      geometria: geometry,
      centro: centroDe(geometry),
      areaM2:
        geometry.type === "Polygon" ? areaM2(geometry.coordinates[0]) : null,
    }));
}

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export function buscarEdificios(
  edificios: readonly Edificio[],
  texto: string,
): Edificio[] {
  const consulta = normalizar(texto);
  return consulta
    ? edificios.filter(
        ({ nombre, codigo }) =>
          normalizar(nombre).includes(consulta) ||
          normalizar(codigo).includes(consulta),
      )
    : [];
}
