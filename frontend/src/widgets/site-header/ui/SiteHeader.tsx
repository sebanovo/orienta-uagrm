import { LogIn, Map, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";

import { NAV_ITEMS, ROUTES } from "@/shared/config/routes";
import { ButtonLink, Logo } from "@/shared/ui";

const MENU_ID = "menu-movil";

const ENLACE =
  "rounded-xl px-3 py-2.5 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-low hover:text-brand-navy aria-[current=page]:bg-brand-navy-soft aria-[current=page]:text-brand-navy aria-[current=page]:underline aria-[current=page]:decoration-brand-crimson aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8";

const LOGIN =
  "items-center justify-center gap-2 rounded-xl bg-surface-low px-4 py-3 text-sm font-semibold text-on-surface transition-colors hover:bg-brand-navy-soft";

export function SiteHeader() {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) {
      return;
    }
    const alPresionar = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener("keydown", alPresionar);
    return () => document.removeEventListener("keydown", alPresionar);
  }, [abierto]);

  const cerrar = () => setAbierto(false);

  return (
    <header className="sticky top-0 z-40 bg-surface-lowest/95 shadow-sm backdrop-blur">
      <div
        className="h-1 bg-linear-to-r from-brand-navy to-brand-crimson"
        aria-hidden="true"
      />
      <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.inicio} onClick={cerrar} className="rounded-lg">
          <Logo />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 xl:flex">
          <EnlacesNav />
        </nav>

        <div className="flex items-center gap-2">
          <Link to={ROUTES.login} className={`${LOGIN} hidden md:inline-flex`}>
            <LogIn className="size-5" aria-hidden="true" />
            Iniciar sesión
          </Link>
          <ButtonLink to={ROUTES.mapa} className="hidden sm:inline-flex">
            <Map className="size-5" aria-hidden="true" />
            Abrir mapa
          </ButtonLink>
          <button
            ref={boton}
            type="button"
            aria-expanded={abierto}
            aria-controls={MENU_ID}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setAbierto((previo) => !previo)}
            className="grid size-11 place-items-center rounded-xl text-brand-navy transition-colors hover:bg-surface-low xl:hidden"
          >
            {abierto ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        id={MENU_ID}
        aria-label="Menú móvil"
        hidden={!abierto}
        className="border-t border-outline-variant px-4 py-3 xl:hidden"
      >
        <div className="flex flex-col gap-1">
          <EnlacesNav onNavegar={cerrar} />
          <Link
            to={ROUTES.login}
            onClick={cerrar}
            className={`${LOGIN} mt-2 flex md:hidden`}
          >
            <LogIn className="size-5" aria-hidden="true" />
            Iniciar sesión
          </Link>
          <ButtonLink
            to={ROUTES.mapa}
            onClick={cerrar}
            className="mt-2 flex sm:hidden"
          >
            <Map className="size-5" aria-hidden="true" />
            Abrir mapa
          </ButtonLink>
        </div>
      </nav>
    </header>
  );
}

function EnlacesNav({ onNavegar }: { onNavegar?: () => void }) {
  return NAV_ITEMS.map(({ to, label }) => (
    <NavLink
      key={to}
      to={to}
      end={to === ROUTES.inicio}
      onClick={onNavegar}
      className={ENLACE}
    >
      {label}
    </NavLink>
  ));
}
