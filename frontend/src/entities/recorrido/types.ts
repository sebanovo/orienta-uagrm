export interface Escena {
  id: string;
  titulo: string;
  /** Código del edificio. */
  edificio: string;
  imagen: string;
  saltos: { destino: string; yaw: number; pitch: number }[];
}

export interface Recorrido {
  inicio: string;
  escenas: Escena[];
}
