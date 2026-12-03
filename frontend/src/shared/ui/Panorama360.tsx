import { useEffect, useRef, useState } from "react";

import { crearVisor } from "@/shared/lib/pannellum";

import { Icon } from "./Icon";

export interface SaltoPanorama {
  destino: string;
  texto: string;
  yaw: number;
  pitch: number;
}

interface Panorama360Props {
  imagen: string;
  saltos: readonly SaltoPanorama[];
  onSaltar: (destino: string) => void;
}

/** Usar con `key={imagen}`: cada foto crea su propio visor. */
export function Panorama360({ imagen, saltos, onSaltar }: Panorama360Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const saltar = useRef(onSaltar);
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">(
    "cargando",
  );

  useEffect(() => {
    saltar.current = onSaltar;
  }, [onSaltar]);

  useEffect(() => {
    let vigente = true;
    let destruir = () => {};

    crearVisor(contenedor.current, imagen, saltos, (destino) =>
      saltar.current(destino),
    )
      .then((visor) => {
        if (vigente) {
          destruir = visor;
          setEstado("listo");
        } else {
          visor();
        }
      })
      .catch(() => {
        if (vigente) {
          setEstado("error");
        }
      });

    return () => {
      vigente = false;
      destruir();
    };
  }, [imagen, saltos]);

  return (
    <div className="relative size-full overflow-hidden bg-on-surface text-white">
      <div ref={contenedor} className="size-full" />
      {estado === "listo" ? null : (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <Icon name="360" className="size-12" />
          {estado === "error"
            ? "Todavía no hay una foto 360° disponible."
            : "Cargando foto 360°…"}
        </div>
      )}
    </div>
  );
}
