import { acumuladas } from "@/shared/lib/geo";

import type { ExtremoRuta, ModoRuta, Ruta, RutaGuardada } from "./types";

const KMH_A_MS = 1000 / 3600;

/** Velocidad del marcador: 4,2 km/h. */
export const VELOCIDAD_A_PIE = 4.2 * KMH_A_MS;

/** Solo para el tiempo estimado. PLACEHOLDER: 15 km/h en auto o micro. */
export const VELOCIDAD_ESTIMADA: Record<ModoRuta, number> = {
  pie: VELOCIDAD_A_PIE,
  auto: 15 * KMH_A_MS,
};

export function construirRuta(
  guardadas: readonly RutaGuardada[],
  origen: ExtremoRuta,
  destino: ExtremoRuta,
): Ruta {
  const guardada = guardadas.find(
    (ruta) =>
      ruta.origen === origen.codigo && ruta.destino === destino.codigo,
  );

  if (guardada) {
    const marcas = acumuladas(guardada.coordenadas);
    return {
      nombreDestino: destino.nombre,
      coordenadas: guardada.coordenadas,
      total: marcas[marcas.length - 1],
      pasos: guardada.pasos.map(({ vertice, ...paso }) => ({
        ...paso,
        inicio: marcas[vertice],
      })),
      aproximada: false,
      accesible: guardada.accesible,
    };
  }

  const coordenadas = [origen.centro, destino.centro];
  const total = acumuladas(coordenadas)[1];
  return {
    nombreDestino: destino.nombre,
    coordenadas,
    total,
    pasos: [
      {
        icono: "trip_origin",
        titulo: `Salida: ${origen.nombre}`,
        texto: `Avanza en dirección a ${destino.nombre}.`,
        inicio: 0,
      },
      {
        icono: "flag",
        titulo: "Llegada a destino",
        texto: `Llegaste a ${destino.nombre}.`,
        inicio: total,
      },
    ],
    aproximada: true,
    accesible: null,
  };
}

export function indicePaso(ruta: Ruta, metros: number): number {
  return ruta.pasos.filter(({ inicio }) => inicio <= metros + 0.01).length - 1;
}
