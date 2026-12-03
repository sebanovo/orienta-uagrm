export const ROUTES = {
  inicio: "/",
  mapa: "/mapa",
  recorrido: "/recorrido-3d",
  admin: "/admin",
  login: "/login",
} as const;

export const NAV_ITEMS = [
  { label: "Inicio", to: ROUTES.inicio, soloAdmin: false },
  { label: "Mapa (Visor SIG)", to: ROUTES.mapa, soloAdmin: false },
  { label: "Recorrido 3D", to: ROUTES.recorrido, soloAdmin: false },
  { label: "Administración", to: ROUTES.admin, soloAdmin: true },
] as const;
