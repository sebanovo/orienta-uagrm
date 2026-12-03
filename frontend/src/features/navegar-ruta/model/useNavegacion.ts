import { useEffect, useState } from "react";

import { indicePaso, VELOCIDAD_A_PIE, VELOCIDAD_ESTIMADA } from "@/entities/ruta";
import type { ModoRuta, Ruta } from "@/entities/ruta";
import { puntoEn } from "@/shared/lib/geo";

import { callar, hablar, useVozDisponible } from "./voz";

const INTERVALO_MS = 250;

interface Avance {
  metros: number;
  ahora: number;
}

export function useNavegacion() {
  const [ruta, setRuta] = useState<Ruta | null>(null);
  const [avance, setAvance] = useState<Avance>({ metros: 0, ahora: 0 });
  const [modo, setModo] = useState<ModoRuta>("pie");
  // La guía por voz es opcional: cada ruta empieza en silencio.
  const [vozActiva, setVozActiva] = useState(false);
  const vozDisponible = useVozDisponible();

  useEffect(() => {
    if (!ruta) {
      return;
    }
    const inicio = performance.now();
    const reloj = window.setInterval(() => {
      const segundos = (performance.now() - inicio) / 1000;
      const metros = Math.min(segundos * VELOCIDAD_A_PIE, ruta.total);
      setAvance({ metros, ahora: Date.now() });
      if (metros >= ruta.total) {
        window.clearInterval(reloj);
      }
    }, INTERVALO_MS);
    return () => window.clearInterval(reloj);
  }, [ruta]);

  const paso = ruta ? indicePaso(ruta, avance.metros) : 0;

  useEffect(() => {
    if (ruta && vozActiva && vozDisponible) {
      hablar(ruta.pasos[paso].texto);
    }
    return callar;
  }, [ruta, paso, vozActiva, vozDisponible]);

  const iniciar = (nueva: Ruta) => {
    setAvance({ metros: 0, ahora: Date.now() });
    setModo("pie");
    setVozActiva(false);
    setRuta(nueva);
  };

  const opciones = {
    iniciar,
    finalizar: () => setRuta(null),
  };

  if (!ruta) {
    return { ...opciones, navegacion: null };
  }

  const siguiente = ruta.pasos.at(paso + 1);
  const segundos = (ruta.total - avance.metros) / VELOCIDAD_ESTIMADA[modo];
  return {
    ...opciones,
    navegacion: {
      ruta,
      paso,
      siguiente,
      distanciaSiguiente: siguiente ? siguiente.inicio - avance.metros : 0,
      distanciaRestante: ruta.total - avance.metros,
      segundosRestantes: segundos,
      horaLlegada: avance.ahora + segundos * 1000,
      llego: avance.metros >= ruta.total,
      posicion: puntoEn(ruta.coordenadas, avance.metros),
      modo,
      setModo,
      vozDisponible,
      vozActiva,
      alternarVoz: () => setVozActiva((previo) => !previo),
    },
  };
}

export type Navegacion = NonNullable<
  ReturnType<typeof useNavegacion>["navegacion"]
>;
