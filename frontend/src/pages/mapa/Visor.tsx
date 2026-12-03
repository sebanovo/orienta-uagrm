import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { buscarEdificios, CODIGO_ORIGEN } from "@/entities/edificio";
import type { Edificio } from "@/entities/edificio";
import type { Recorrido } from "@/entities/recorrido";
import { construirRuta } from "@/entities/ruta";
import type { RutaGuardada } from "@/entities/ruta";
import { BuscadorEdificios } from "@/features/buscar-lugar";
import { ChipsCapas, ListaCapas, useCapas } from "@/features/filtrar-capas";
import {
  BannerRuta,
  BarraRuta,
  Itinerario,
  useNavegacion,
} from "@/features/navegar-ruta";
import { ES_TABLET, useMediaQuery } from "@/shared/lib/useMediaQuery";
import { Icon } from "@/shared/ui";
import { FichaEdificio, PanelVisor } from "@/widgets/panel-visor";
import { SiteHeader } from "@/widgets/site-header";
import { Visor360, VisorPlano } from "@/widgets/visor-edificio";
import { VisorMapa } from "@/widgets/visor-mapa";

type Panel = "capas" | "ficha" | "ruta";

interface VisorProps {
  edificios: Edificio[];
  rutas: RutaGuardada[];
  recorrido: Recorrido;
}

export function Visor({ edificios, rutas, recorrido }: VisorProps) {
  const [parametros] = useSearchParams();
  const consulta = parametros.get("q") ?? "";
  const tablet = useMediaQuery(ES_TABLET);

  const [seleccionado, setSeleccionado] = useState<Edificio | null>(
    () => buscarEdificios(edificios, consulta).at(0) ?? null,
  );
  const [panel, setPanel] = useState<Panel | null>(
    seleccionado ? "ficha" : tablet ? "capas" : null,
  );
  const [visor, setVisor] = useState<"plano" | "360" | null>(null);
  const { capas, alternar, activar, alternarTodas } = useCapas();
  const { navegacion, iniciar, finalizar } = useNavegacion();
  const enRuta = navegacion !== null;

  const elegir = (edificio: Edificio) => {
    activar(edificio.categoria);
    setSeleccionado(edificio);
    setPanel("ficha");
  };

  const comoLlegar = () => {
    const origen = edificios.find(({ codigo }) => codigo === CODIGO_ORIGEN);
    if (origen && seleccionado) {
      iniciar(construirRuta(rutas, origen, seleccionado));
      setPanel("ruta");
    }
  };

  const terminar = () => {
    finalizar();
    setPanel(seleccionado ? "ficha" : null);
  };

  const cerrarPanel = () => {
    if (panel === "ficha" && !enRuta) {
      setSeleccionado(null);
    }
    setPanel(null);
  };

  const portada =
    recorrido.escenas.find((e) => e.edificio === seleccionado?.codigo)
      ?.imagen ?? null;

  const buscador = (alElegir: (edificio: Edificio) => void) => (
    <BuscadorEdificios
      edificios={edificios}
      textoInicial={seleccionado ? "" : consulta}
      onElegir={alElegir}
    />
  );
  const botonCapas = (alPulsar: () => void) => (
    <button
      type="button"
      aria-pressed={panel === "capas"}
      onClick={alPulsar}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-surface-low px-4 text-sm font-semibold transition-colors hover:bg-primary-fixed aria-pressed:bg-primary-fixed"
    >
      <Icon name="layers" className="size-5 text-primary" />
      Capas
    </button>
  );
  const alternarCapas = () =>
    setPanel((previo) => (previo === "capas" ? null : "capas"));

  return (
    <div className="flex h-dvh flex-col">
      <SiteHeader
        centro={tablet ? buscador(elegir) : undefined}
        acciones={tablet ? botonCapas(alternarCapas) : undefined}
        menuExtra={
          tablet
            ? undefined
            : (cerrar) => (
                <>
                  {buscador((edificio) => {
                    elegir(edificio);
                    cerrar();
                  })}
                  {botonCapas(() => {
                    setPanel("capas");
                    cerrar();
                  })}
                </>
              )
        }
      />
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <h1 className="sr-only">Mapa interactivo del campus</h1>
        <VisorMapa
          edificios={edificios}
          capas={capas}
          seleccionado={seleccionado}
          onSeleccionar={elegir}
          ruta={navegacion?.ruta ?? null}
          posicion={navegacion?.posicion ?? null}
          ocultarControlesMovil={panel !== null}
        />

        <div
          className={`pointer-events-none absolute top-3 right-3 left-3 z-10 ${
            panel ? "tablet:right-[432px]" : ""
          }`}
        >
          {navegacion ? (
            <BannerRuta navegacion={navegacion} />
          ) : (
            <ChipsCapas capas={capas} onAlternar={alternar} />
          )}
        </div>

        {panel === "capas" ? (
          <PanelVisor
            titulo="Capas del mapa"
            enRuta={enRuta}
            onCerrar={cerrarPanel}
          >
            <ListaCapas
              edificios={edificios}
              capas={capas}
              onAlternar={alternar}
              onAlternarTodas={alternarTodas}
            />
          </PanelVisor>
        ) : null}
        {panel === "ficha" && seleccionado ? (
          <PanelVisor
            titulo={seleccionado.nombre}
            enRuta={enRuta}
            onVolver={() => setPanel("capas")}
            onCerrar={cerrarPanel}
          >
            <FichaEdificio
              key={seleccionado.codigo}
              edificio={seleccionado}
              portada={portada}
              esOrigen={seleccionado.codigo === CODIGO_ORIGEN}
              onComoLlegar={comoLlegar}
              onVerPlano={() => setVisor("plano")}
              onVer360={() => setVisor("360")}
            />
          </PanelVisor>
        ) : null}
        {panel === "ruta" && navegacion ? (
          <PanelVisor
            titulo={`Ruta a ${navegacion.ruta.nombreDestino}`}
            enRuta
            onCerrar={cerrarPanel}
          >
            <Itinerario navegacion={navegacion} />
          </PanelVisor>
        ) : null}

        {navegacion ? (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 z-30 tablet:inset-x-4 tablet:bottom-6">
            <BarraRuta
              navegacion={navegacion}
              onVerItinerario={() => setPanel("ruta")}
              onFinalizar={terminar}
            />
          </div>
        ) : null}
      </main>

      {seleccionado && visor === "plano" ? (
        <VisorPlano edificio={seleccionado} onCerrar={() => setVisor(null)} />
      ) : null}
      {seleccionado && visor === "360" ? (
        <Visor360
          edificio={seleccionado}
          recorrido={recorrido}
          onCerrar={() => setVisor(null)}
        />
      ) : null}
    </div>
  );
}
