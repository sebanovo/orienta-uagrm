export function formatNumber(value: number): string {
  return new Intl.NumberFormat("es-BO").format(value);
}

export function formatArea(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "—";
  }
  return `${new Intl.NumberFormat("es-BO", {
    maximumFractionDigits: 0,
  }).format(value)} m²`;
}

export function formatDistance(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)} km`;
  }
  return `${value} m`;
}

export function initials(nombre: string): string {
  const parts = nombre
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return "U";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("es-BO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return value;
  }
}
