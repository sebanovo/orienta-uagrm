import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useSession } from "@/entities/session";
import { NAV_ITEMS, ROUTES } from "@/shared/config/routes";
import { ButtonLink } from "@/shared/ui/ButtonLink";
import { Icon } from "@/shared/ui/Icon";
import { Logo } from "@/shared/ui/Logo";

const MENU_ID = "menu-movil";

const ENLACE =
  "rounded-xl px-2.5 py-2.5 text-sm font-semibold whitespace-nowrap text-on-surface-variant transition-colors hover:bg-surface-low hover:text-brand-navy aria-[current=page]:bg-brand-navy-soft aria-[current=page]:text-brand-navy aria-[current=page]:underline aria-[current=page]:decoration-brand-crimson aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8";

const LOGIN =
  "items-center justify-center gap-2 rounded-xl bg-surface-low px-4 py-3 text-sm font-semibold whitespace-nowrap text-on-surface transition-colors hover:bg-brand-navy-soft";

export function SiteHeader() {
  const { pathname } = useLocation();
  const enVisor = pathname.startsWith(ROUTES.mapa);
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
          <BotonSesion className="hidden lg:inline-flex" />
          {enVisor ? null : (
            <ButtonLink to={ROUTES.mapa} className="hidden tablet:inline-flex">
            <Icon name="map" className="size-5" />
            Abrir mapa
          </ButtonLink>
          )}
          <button
            ref={boton}
            type="button"
            aria-expanded={abierto}
            aria-controls={MENU_ID}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setAbierto((previo) => !previo)}
            className="grid size-11 place-items-center rounded-xl text-brand-navy transition-colors hover:bg-surface-low xl:hidden"
          >
            {abierto ? <Icon name="close" className="size-6" /> : <Icon name="menu" className="size-6" />}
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
          <BotonSesion onClick={cerrar} className="mt-2 flex lg:hidden" />
          {enVisor ? null : (
            <ButtonLink
            to={ROUTES.mapa}
            onClick={cerrar}
            className="mt-2 flex tablet:hidden"
          >
            <Icon name="map" className="size-5" />
            Abrir mapa
          </ButtonLink>
          )}
        </div>
      </nav>
    </header>
  );
}

function BotonSesion({
  className,
  onClick,
}: {
  className: string;
  onClick?: () => void;
}) {
  const { user, loading, logout } = useSession();

  if (loading) {
    return null;
  }
  if (user) {
    return (
      <button
        type="button"
        title={`${user.nombre} (${user.email})`}
        onClick={() => {
          void logout();
          onClick?.();
        }}
        className={`${LOGIN} ${className}`}
      >
        <Icon name="logout" />
        Cerrar sesión
      </button>
    );
  }
  return (
    <Link to={ROUTES.login} onClick={onClick} className={`${LOGIN} ${className}`}>
      <Icon name="login" />
      Iniciar sesión
    </Link>
  );
}

function EnlacesNav({ onNavegar }: { onNavegar?: () => void }) {
  const { isAdmin } = useSession();

  return NAV_ITEMS.filter(({ soloAdmin }) => isAdmin || !soloAdmin).map(({ to, label }) => (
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
