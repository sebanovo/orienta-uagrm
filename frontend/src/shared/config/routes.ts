export const ROUTES = {
  inicio: "/",
  mapa: "/mapa",
  recorrido: "/recorrido",
  directorio: "/directorio",
  ayuda: "/ayuda",
  login: "/login",
  recuperar: "/recuperar-contrasena",
} as const;

export const NAV_ITEMS = [
  { label: "Inicio", to: ROUTES.inicio },
  { label: "Mapa Interactivo", to: ROUTES.mapa },
  { label: "Recorrido", to: ROUTES.recorrido },
  { label: "Directorio", to: ROUTES.directorio },
] as const;
