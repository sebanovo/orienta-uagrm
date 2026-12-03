const BLANCO = "#ffffff";
const OSCURO = "#0f172a";

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Texto blanco u oscuro, según cuál contraste más sobre un fondo `#rrggbb`. */
export function textoSobre(fondo: string): string {
  const l = luminancia(fondo);
  const conBlanco = 1.05 / (l + 0.05);
  const conOscuro = (l + 0.05) / (luminancia(OSCURO) + 0.05);
  return conBlanco >= conOscuro ? BLANCO : OSCURO;
}
