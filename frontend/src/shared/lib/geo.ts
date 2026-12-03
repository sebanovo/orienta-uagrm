/** Coordenada GeoJSON en WGS84: [longitud, latitud]. */
export type LngLat = [number, number];

const RADIO_TIERRA = 6_371_008.8;
const rad = (grados: number) => (grados * Math.PI) / 180;

export function distancia(a: LngLat, b: LngLat): number {
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA * Math.asin(Math.sqrt(h));
}

/** Metros desde el inicio hasta cada vértice. */
export function acumuladas(linea: readonly LngLat[]): number[] {
  const metros = [0];
  for (let i = 1; i < linea.length; i += 1) {
    metros.push(metros[i - 1] + distancia(linea[i - 1], linea[i]));
  }
  return metros;
}

export function puntoEn(linea: readonly LngLat[], metros: number): LngLat {
  const marcas = acumuladas(linea);
  for (let i = 1; i < linea.length; i += 1) {
    if (metros <= marcas[i]) {
      const tramo = marcas[i] - marcas[i - 1];
      const t = tramo ? Math.max(0, metros - marcas[i - 1]) / tramo : 0;
      const [a, b] = [linea[i - 1], linea[i]];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
  }
  return linea[linea.length - 1];
}

/** Superficie en m² de un anillo pequeño (proyección local equirectangular). */
export function areaM2(anillo: readonly LngLat[]): number {
  const [lng0, lat0] = anillo[0];
  const k = Math.cos(rad(lat0));
  const xy = anillo.map(([lng, lat]) => [
    rad(lng - lng0) * RADIO_TIERRA * k,
    rad(lat - lat0) * RADIO_TIERRA,
  ]);
  let suma = 0;
  for (let i = 0; i < xy.length; i += 1) {
    const [x1, y1] = xy[i];
    const [x2, y2] = xy[(i + 1) % xy.length];
    suma += x1 * y2 - x2 * y1;
  }
  return Math.abs(suma) / 2;
}
