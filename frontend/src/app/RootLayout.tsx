import { Outlet, useLocation } from "react-router-dom";

import { env } from "@/shared/config/env";
import { ROUTES } from "@/shared/config/routes";
import { SiteHeader } from "@/widgets/site-header";

export function RootLayout() {
  const { pathname } = useLocation();
  const enVisor = pathname.startsWith(ROUTES.mapa);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-on-surface">
      <SiteHeader />
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      {enVisor ? null : (
        <footer className="border-t border-outline-variant bg-surface-lowest">
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap justify-between gap-2 px-4 py-6 text-xs text-on-surface-variant sm:px-6 lg:px-8">
            <span>{env.appName} · Proyecto final de SIG · Grupo 18</span>
            <span>Santa Cruz de la Sierra · Bolivia</span>
          </div>
        </footer>
      )}
    </div>
  );
}
