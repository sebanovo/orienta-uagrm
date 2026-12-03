export function formatoDistancia(metros: number): string {
  return metros >= 1000
    ? `${(metros / 1000).toFixed(1).replace(".", ",")} km`
    : `${Math.round(metros)} m`;
}

export function formatoTiempo(segundos: number): string {
  const total = Math.ceil(segundos);
  return total < 60 ? `${total} s` : `${Math.ceil(total / 60)} min`;
}

export function formatoHora(marca: number): string {
  return new Intl.DateTimeFormat("es-BO", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(marca);
}
