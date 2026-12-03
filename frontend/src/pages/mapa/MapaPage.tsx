import { obtenerEdificios } from "@/entities/edificio";
import { obtenerRecorrido } from "@/entities/recorrido";
import { obtenerRutas } from "@/entities/ruta";
import { useCarga } from "@/shared/lib/useCarga";
import { SiteHeader } from "@/widgets/site-header";

import { Visor } from "./Visor";

async function cargarDatos() {
  const [edificios, rutas, recorrido] = await Promise.all([
    obtenerEdificios(),
    obtenerRutas(),
    obtenerRecorrido(),
  ]);
  return { edificios, rutas, recorrido };
}

export function MapaPage() {
  const { datos, error } = useCarga(cargarDatos);

  if (datos) {
    return <Visor {...datos} />;
  }
  return (
    <>
      <SiteHeader />
      <main className="p-8">
        <p role="status">
          {error
            ? "No se pudieron cargar los datos del mapa. Recarga la página."
            : "Cargando mapa…"}
        </p>
      </main>
    </>
  );
}
