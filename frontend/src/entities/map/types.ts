import type {
  Feature,
  FeatureCollection,
  Geometry,
  LineString,
  MultiPolygon,
  Point,
  Polygon,
} from "geojson";

export interface Estilo {
  color: string;
  color_relleno: string;
  opacidad: number;
  grosor: number;
  patron: string;
  icono: string;
}

export interface CapaResumen {
  id: number;
  codigo: string;
  nombre: string;
  slug?: string;
  color: string;
}

export interface Capa extends CapaResumen {
  descripcion: string;
  tipo_geometria: string;
  icono: string;
  grupo: string;
  total: number;
  estilo: Estilo;
}

export interface ElementoProperties {
  id: number;
  tipo: "elemento";
  nombre: string;
  categoria: string;
  descripcion: string;
  capa: CapaResumen;
  estilo: Pick<Estilo, "color" | "color_relleno" | "opacidad" | "grosor" | "patron">;
  tipo_geometria: string;
  area_m2: number | null;
  longitud_m: number | null;
  codigo_externo: string | null;
  fuente: string;
  propiedades: Record<string, unknown>;
}

export interface PosicionProperties {
  id: number;
  tipo: "posicion";
  nombre: string;
  codigo: string;
  categoria: string;
  descripcion: string;
  horario: string;
  telefono: string;
  correo: string;
  imagen: string;
  servicios: string[];
  precision_m: number | null;
  es_actual: boolean;
  capa: CapaResumen | null;
}

export interface ZonaProperties {
  id: number;
  tipo: "zona";
  nombre: string;
  codigo: string;
  descripcion: string;
  tipo_zona: string;
  color: string;
  area_m2: number;
}

export interface PasoRuta {
  orden: number;
  tipo: string;
  instruccion: string;
  distancia_m: number;
  lat: number | null;
  lng: number | null;
}

export interface Ruta {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string;
  distancia_m: number;
  duracion_min: number;
  accesible: boolean;
  /** Solo en rutas calculadas desde la ubicación del usuario. */
  fuente?: "osrm" | "linea_recta";
  geometria: LineString;
  origen: { nombre: string; lat: number; lng: number } | null;
  destino: { nombre: string; lat: number; lng: number } | null;
  pasos: PasoRuta[];
}

export interface Recorrido {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string;
  categoria: "interior" | "exterior" | "aereo";
  imagen: string;
  puntos: number;
  lat: number;
  lng: number;
}

export interface Modelo3D {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string;
  archivo: string;
  lat: number;
  lng: number;
  planos: { nivel: string; archivo: string }[];
}

export interface MapaBase {
  id: number;
  nombre: string;
  slug: string;
  tipo: "tiles" | "image" | "wms";
  url: string;
  atribucion: string;
  max_zoom: number;
  bounds: number[][];
  por_defecto: boolean;
}

export interface Estadisticas {
  capas: number;
  elementos: number;
  zonas: number;
  posiciones: number;
  rutas: number;
  recorridos: number;
  modelos: number;
  categorias: Record<string, number>;
  posiciones_categorias: Record<string, number>;
}

export interface Acceso {
  slug: string;
  titulo: string;
  descripcion: string;
  icono: string;
  color: string;
  total: number;
  unidad: string;
  capa: string;
}

export interface Recursos {
  campus_aerial: string;
  pasillo_fup: string;
  fup_fachada: string;
  modelo_fup: string;
  planos: {
    planta_baja: string;
    primer_piso: string;
  };
}

export interface CercanosResponse {
  punto: { lat: number; lng: number };
  radio_m: number;
  total: number;
  zonas: Feature<Polygon | MultiPolygon, ZonaProperties>[];
  elementos: FeatureCollection<
    Geometry,
    ElementoProperties & { distancia_m: number }
  >;
  posiciones: FeatureCollection<
    Point,
    PosicionProperties & { distancia_m: number }
  >;
}

export interface ZonasContieneResponse {
  punto: { lat: number; lng: number };
  total: number;
  zonas: Feature<Polygon | MultiPolygon, ZonaProperties>[];
}

export interface RutaDistanciaResponse {
  slug: string;
  nombre: string;
  distancia_calculada_m: number;
  duracion_estimada_min: number;
  accesible: boolean;
}

export interface MapaPayload {
  centro: { lat: number; lng: number; zoom: number };
  capas: Capa[];
  elementos: FeatureCollection<Geometry, ElementoProperties>;
  posiciones: FeatureCollection<Point, PosicionProperties>;
  zonas: FeatureCollection<Polygon | MultiPolygon, ZonaProperties>;
  rutas: Ruta[];
  recorridos: Recorrido[];
  modelos: Modelo3D[];
  mapas_base: MapaBase[];
  recursos: Recursos;
  estadisticas: Estadisticas;
  accesos: Acceso[];
}
