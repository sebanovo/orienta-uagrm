interface Salto {
  destino: string;
  texto: string;
  yaw: number;
  pitch: number;
}

interface VisorPannellum {
  destroy(): void;
}

interface ApiPannellum {
  viewer(
    contenedor: HTMLElement,
    configuracion: Record<string, unknown>,
  ): VisorPannellum;
}

declare global {
  interface Window {
    pannellum?: ApiPannellum;
  }
}

function comprobarImagen(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const imagen = new Image();
    imagen.onload = () => resolve();
    imagen.onerror = () => reject(new Error("Imagen 360 no disponible"));
    imagen.src = url;
  });
}

/** Crea el visor dentro de `contenedor` y devuelve la función que lo destruye. */
export async function crearVisor(
  contenedor: HTMLElement | null,
  imagen: string,
  saltos: readonly Salto[],
  onSaltar: (destino: string) => void,
): Promise<() => void> {
  await Promise.all([
    comprobarImagen(imagen),
    import("pannellum/build/pannellum.js"),
    import("pannellum/build/pannellum.css"),
  ]);
  if (!contenedor || !window.pannellum) {
    throw new Error("No se pudo iniciar el visor 360");
  }

  // Nodo propio: pannellum modifica las clases y los hijos de su contenedor.
  const nodo = document.createElement("div");
  nodo.style.cssText = "width:100%;height:100%";
  contenedor.append(nodo);
  const visor = window.pannellum.viewer(nodo, {
    type: "equirectangular",
    panorama: imagen,
    autoLoad: true,
    compass: false,
    showFullscreenCtrl: false,
    hfov: 100,
    strings: {
      loadButtonLabel: "Ver foto",
      loadingLabel: "Cargando…",
      bylineLabel: "",
      noPanoramaError: "No se indicó ninguna foto.",
      fileAccessError: "No se pudo abrir %s.",
      malformedURLError: "La dirección de la foto no es válida.",
      genericWebGLError: "Tu navegador no puede mostrar fotos 360°.",
      textureSizeError: "La foto es demasiado grande para este dispositivo.",
      unknownError: "Error desconocido.",
    },
    hotSpots: saltos.map(({ destino, texto, yaw, pitch }) => ({
      yaw,
      pitch,
      type: "info",
      text: texto,
      cssClass: "flecha-360",
      clickHandlerFunc: () => onSaltar(destino),
    })),
  });

  return () => {
    visor.destroy();
    nodo.remove();
  };
}
