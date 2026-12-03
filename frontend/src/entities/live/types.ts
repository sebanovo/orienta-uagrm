export interface LivePosition {
  usuario_id: number;
  nombre: string;
  lat: number;
  lng: number;
  precision_m: number | null;
  actualizado_en: string;
}

export type LiveStatus =
  | "idle"
  | "connecting"
  | "open"
  | "reconnecting"
  | "error";
