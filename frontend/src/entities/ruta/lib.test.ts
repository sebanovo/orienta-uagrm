import { expect, it } from "vitest";

import type { LngLat } from "@/shared/lib/geo";
import { areaM2, distancia, puntoEn } from "@/shared/lib/geo";

import { construirRuta, indicePaso } from "./lib";
import type { RutaGuardada } from "./types";

const origen = { codigo: "A", nombre: "A", centro: [-63.18, -17.78] as LngLat };
const destino = { codigo: "B", nombre: "B", centro: [-63.179, -17.78] as LngLat };
const guardada: RutaGuardada = {
  origen: "A",
  destino: "B",
  accesible: true,
  coordenadas: [origen.centro, [-63.1795, -17.78], destino.centro],
  pasos: [
    { icono: "trip_origin", titulo: "1", texto: "Sal", vertice: 0 },
    { icono: "turn_left", titulo: "2", texto: "Gira", vertice: 1 },
    { icono: "flag", titulo: "3", texto: "Llegaste", vertice: 2 },
  ],
};

it("mide distancias, puntos intermedios y superficies en metros", () => {
  expect(distancia(origen.centro, destino.centro)).toBeCloseTo(105.9, 0);
  const [lng] = puntoEn([origen.centro, destino.centro], 52.94);
  expect(lng).toBeCloseTo(-63.1795, 5);
  expect(puntoEn([origen.centro, destino.centro], 9999)).toEqual(destino.centro);
  const d = 0.0001;
  expect(
    areaM2([[0, 0], [d, 0], [d, d], [0, d], [0, 0]]),
  ).toBeCloseTo(123.6, 0);
});

it("usa la ruta guardada y avanza de paso en cada vértice", () => {
  const ruta = construirRuta([guardada], origen, destino);
  expect(ruta.aproximada).toBe(false);
  expect(indicePaso(ruta, 0)).toBe(0);
  expect(indicePaso(ruta, 60)).toBe(1);
  expect(indicePaso(ruta, ruta.total)).toBe(2);
});

it("dibuja una recta aproximada si no hay ruta guardada", () => {
  const ruta = construirRuta([], origen, destino);
  expect(ruta.aproximada).toBe(true);
  expect(ruta.accesible).toBeNull();
  expect(ruta.coordenadas).toEqual([origen.centro, destino.centro]);
});
