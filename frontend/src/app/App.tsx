import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";

import { SessionProvider } from "@/entities/session";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { MapPage } from "@/pages/MapPage";
import { AppShell } from "@/widgets/app-shell";

const AdminPage = lazy(() =>
  import("@/pages/AdminPage").then((module) => ({ default: module.AdminPage })),
);
const TourPage = lazy(() =>
  import("@/pages/TourPage").then((module) => ({ default: module.TourPage })),
);

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">
      Cargando módulo…
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname !== "/mapa") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="mapa" element={<MapPage />} />
              <Route path="recorrido-3d" element={<TourPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </SessionProvider>
    </BrowserRouter>
  );
}

function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center px-4 text-center">
      <p className="text-[10px] font-semibold tracking-[0.18em] text-blue-600 uppercase">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
        Esta ruta no está en el mapa
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        La página que buscas no existe o cambió de ubicación. Vuelve al campus y
        sigue explorando.
      </p>
      <a
        href="/"
        className="mt-5 inline-flex h-11 items-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
      >
        Volver al inicio
      </a>
    </main>
  );
}
