import type { Map as MapaLeaflet } from "leaflet";
import { useEffect, useState } from "react";

import { IconButton } from "@/shared/ui";

const ANCHO_ESCALA_MAX = 90;
const ESCALAS = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

function leerMapa(mapa: MapaLeaflet) {
  const centro = mapa.getCenter();
  const punto = mapa.latLngToContainerPoint(centro);
  const metrosPorPixel =
    mapa.distance(
      centro,
      mapa.containerPointToLatLng([punto.x + 100, punto.y]),
    ) / 100;
  const metros =
    ESCALAS.filter(
      (escala) => escala / metrosPorPixel <= ANCHO_ESCALA_MAX,
    ).at(-1) ?? ESCALAS[0];
  return {
    coordenadas: `${centro.lat.toFixed(5)}, ${centro.lng.toFixed(5)}`,
    escala: metros >= 1000 ? `${metros / 1000} km` : `${metros} m`,
    ancho: Math.min(metros / metrosPorPixel, ANCHO_ESCALA_MAX),
  };
}

interface ControlesMapaProps {
  mapa: MapaLeaflet;
  centro: [number, number];
  zoom: number;
  oculto: boolean;
  enRuta: boolean;
}

export function ControlesMapa({
  mapa,
  centro,
  zoom,
  oculto,
  enRuta,
}: ControlesMapaProps) {
  const [lectura, setLectura] = useState(() => leerMapa(mapa));
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    const actualizar = () => setLectura(leerMapa(mapa));
    mapa.on("moveend zoomend resize", actualizar);
    return () => {
      mapa.off("moveend zoomend resize", actualizar);
    };
  }, [mapa]);

  useEffect(() => {
    const reloj = window.setTimeout(() => setAviso(""), 3000);
    return () => window.clearTimeout(reloj);
  }, [aviso]);

  return (
    <div
      className={`absolute left-4 z-10 items-end gap-3 ${
        enRuta ? "bottom-26" : "bottom-6"
      } ${oculto ? "hidden tablet:flex" : "flex"}`}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-xl bg-surface-lowest shadow-md">
          <IconButton icon="add" label="Acercar" onClick={() => mapa.zoomIn()} />
          <IconButton
            icon="remove"
            label="Alejar"
            onClick={() => mapa.zoomOut()}
          />
        </div>
        <IconButton
          icon="my_location"
          label="Recentrar en el campus"
          className="bg-surface-lowest text-primary shadow-md"
          onClick={() => mapa.setView(centro, zoom)}
        />
        <IconButton
          icon="explore"
          label="Orientación: norte arriba"
          className="bg-surface-lowest text-error shadow-md"
          onClick={() => setAviso("El mapa está orientado al norte")}
        />
      </div>
      <div className="flex flex-col items-start gap-2">
        <p
          role="status"
          className={
            aviso
              ? "rounded-xl bg-on-surface px-3 py-2 text-xs text-white shadow-md"
              : "sr-only"
          }
        >
          {aviso}
        </p>
        <p className="flex items-center gap-x-3 gap-y-1 tablet:flex-col tablet:items-start lg:flex-row lg:items-center rounded-xl bg-surface-lowest/95 px-3 py-1.5 text-xs text-on-surface-variant shadow-sm">
          <span className="tabular-nums">{lectura.coordenadas}</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-1 bg-on-surface"
              style={{ width: lectura.ancho }}
            />
            {lectura.escala}
          </span>
        </p>
      </div>
    </div>
  );
}
