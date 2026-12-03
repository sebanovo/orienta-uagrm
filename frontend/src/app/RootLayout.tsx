import { Outlet, ScrollRestoration } from "react-router-dom";

import { env } from "@/shared/config/env";
import { SiteHeader } from "@/widgets/site-header";

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <SiteHeader />
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 outline-none sm:px-6 lg:px-8"
      >
        <Outlet />
      </main>
      <footer className="border-t border-outline-variant bg-surface-lowest">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap justify-between gap-2 px-4 py-6 text-xs text-on-surface-variant sm:px-6 lg:px-8">
          <span>{env.appName} · Proyecto final de SIG · Grupo 18</span>
          <span>Santa Cruz de la Sierra · Bolivia</span>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
