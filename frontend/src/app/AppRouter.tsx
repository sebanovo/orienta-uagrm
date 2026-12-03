import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";

import { EnDesarrolloPage } from "@/pages/en-desarrollo";
import { HomePage } from "@/pages/home";
import { LoginPage } from "@/pages/login";
import { NoEncontradaPage } from "@/pages/no-encontrada";
import { ROUTES } from "@/shared/config/routes";

import { RootLayout } from "./RootLayout";

// Leaflet solo se descarga al entrar al mapa.
const MapaPage = lazy(() =>
  import("@/pages/mapa").then((module) => ({ default: module.MapaPage })),
);

export const router = createBrowserRouter([
  // Pantalla completa: sin header ni pie de página.
  { path: ROUTES.login, element: <LoginPage /> },
  {
    element: <RootLayout />,
    children: [
      { path: ROUTES.inicio, element: <HomePage /> },
      {
        path: ROUTES.mapa,
        element: (
          <Suspense fallback={<p className="p-8">Cargando mapa…</p>}>
            <MapaPage />
          </Suspense>
        ),
      },
      {
        path: ROUTES.recorrido,
        element: <EnDesarrolloPage titulo="Recorrido" />,
      },
      {
        path: ROUTES.directorio,
        element: <EnDesarrolloPage titulo="Directorio" />,
      },
      { path: ROUTES.ayuda, element: <EnDesarrolloPage titulo="Ayuda" /> },
      {
        path: ROUTES.recuperar,
        element: <EnDesarrolloPage titulo="Recuperar contraseña" />,
      },
      { path: "*", element: <NoEncontradaPage /> },
    ],
  },
]);
