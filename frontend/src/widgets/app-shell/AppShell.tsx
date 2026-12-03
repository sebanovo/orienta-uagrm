import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bell,
  Box,
  Building2,
  ChevronDown,
  CircleHelp,
  Compass,
  Home,
  Layers,
  LogIn,
  LogOut,
  Map,
  Menu,
  Mic,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useSession } from "@/entities/session";
import type { SessionUser } from "@/entities/session";
import { fetchHealth } from "@/entities/health";
import { buttonClass } from "@/shared/ui/Button";
import { cn } from "@/shared/lib/cn";
import { initials } from "@/shared/lib/format";

const NAV_ITEMS = [
  { to: "/", label: "Inicio", icon: Home, end: true },
  { to: "/mapa", label: "Mapa (Visor SIG)", icon: Map },
  { to: "/recorrido-3d", label: "Recorrido 3D", icon: Box },
  { to: "/admin", label: "Administración", icon: ShieldCheck },
];

const MOBILE_NAV = [
  { to: "/", label: "Inicio", icon: Home, end: true },
  { to: "/mapa", label: "Mapa", icon: Map },
  { to: "/recorrido-3d", label: "3D", icon: Box },
  { to: "/admin", label: "Panel", icon: ShieldCheck },
];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const isMap = location.pathname.startsWith("/mapa");

  useEffect(() => {
    setMobileOpen(false);
    setUserMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    navigate(value ? `/mapa?q=${encodeURIComponent(value)}` : "/mapa");
  };

  return (
    <div className="min-h-dvh bg-[#f5f6ff] text-slate-900">
      <Sidebar user={user} isAdmin={isAdmin} onLogout={logout} />

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar menú"
          />
          <aside className="relative flex h-full w-[290px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <Brand />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar menú"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarNav />
            <div className="mt-auto border-t border-slate-100 p-4">
              <SupportCard />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-dvh flex-col lg:pl-60">
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 lg:px-7">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="lg:hidden">
              <Brand compact />
            </div>

            <form
              onSubmit={submitSearch}
              className="hidden min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm md:flex lg:max-w-2xl"
            >
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar módulos, facultades, aulas o servicios…"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                aria-label="Buscar en el campus"
              />
              <span className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline">
                Ctrl K
              </span>
              <span className="h-4 w-px bg-slate-200" />
              <button
                type="button"
                className="text-slate-400 transition hover:text-blue-700"
                aria-label="Búsqueda por voz"
                title="Búsqueda por voz"
              >
                <Mic className="h-4 w-4" />
              </button>
            </form>

            <div className="ml-auto flex items-center gap-2">
              <span className="hidden sm:inline-flex">
                <Link
                  to="/mapa"
                  className={buttonClass("secondary", "sm")}
                >
                  <Layers className="h-4 w-4" />
                  Capas
                </Link>
              </span>
              <span className="hidden sm:block">
                <button
                  type="button"
                  className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100"
                  aria-label="Notificaciones"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
                </button>
              </span>

              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenu((open) => !open)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pr-2 pl-1.5 transition hover:border-slate-300"
                    aria-expanded={userMenu}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-700 text-xs font-bold text-white">
                      {initials(user.nombre)}
                    </span>
                    <span className="hidden max-w-32 text-left sm:block">
                      <span className="block truncate text-xs font-semibold text-slate-800">
                        {user.nombre}
                      </span>
                      <span className="block text-[10px] text-slate-400 capitalize">
                        {user.rol}
                      </span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                  {userMenu ? (
                    <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      <div className="px-3 py-2">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {user.nombre}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {user.email}
                        </p>
                      </div>
                      {isAdmin ? (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Panel de administración
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void logout()}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Cerrar sesión
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <>
                  <Link
                    to="/login"
                    className={buttonClass("primary", "sm", "h-10 w-10 !px-0 sm:hidden")}
                    aria-label="Iniciar sesión"
                  >
                    <LogIn className="h-4 w-4" />
                  </Link>
                  <span className="hidden sm:inline-flex">
                    <Link to="/login" className={buttonClass("primary", "sm")}>
                      <LogIn className="h-4 w-4" />
                      Iniciar sesión
                    </Link>
                  </span>
                </>
              )}
            </div>
          </div>
        </header>

        <main
          className={cn(
            "flex flex-1 flex-col",
            isMap ? "min-h-0 overflow-hidden" : "pb-16 lg:pb-0",
          )}
        >
          <Outlet />
        </main>

        {!isMap ? <Footer /> : null}
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around">
          {MOBILE_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex min-w-16 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium",
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-400 hover:text-slate-700",
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Sidebar({
  user,
  isAdmin,
  onLogout,
}: {
  user: SessionUser | null;
  isAdmin: boolean;
  onLogout: () => Promise<void>;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200/80 bg-[#f7f8ff] lg:flex">
      <div className="px-5 py-5">
        <Brand />
      </div>
      <SidebarNav />
      <div className="mt-auto space-y-3 p-4">
        {user ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-700 text-xs font-bold text-white">
                {initials(user.nombre)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {user.nombre}
                </p>
                <p className="truncate text-[10px] text-slate-400 capitalize">
                  {user.rol}
                </p>
              </div>
            </div>
            <div className="mt-3 flex gap-1.5">
              {isAdmin ? (
                <Link
                  to="/admin"
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-50 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Panel
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => void onLogout()}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-rose-50 py-1.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>
          </div>
        ) : (
          <SupportCard />
        )}
      </div>
    </aside>
  );
}

function SidebarNav() {
  return (
    <nav className="flex-1 px-3">
      <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
        Navegación SIG
      </p>
      <div className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive
                  ? "bg-blue-100/70 text-blue-800"
                  : "text-slate-500 hover:bg-white hover:text-slate-800",
              )
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function SupportCard() {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const check = () => {
      fetchHealth()
        .then((snapshot) => {
          if (active) {
            setOnline(snapshot.data?.status === "ok");
          }
        })
        .catch(() => {
          if (active) {
            setOnline(false);
          }
        });
    };
    check();
    const timer = window.setInterval(check, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const label =
    online === null ? "Consultando" : online ? "En línea" : "Sin conexión";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-center justify-between">
        <p className="text-[9px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
          Estado del sistema
        </p>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold",
            online === null
              ? "bg-slate-100 text-slate-500"
              : online
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              online === null
                ? "bg-slate-400"
                : online
                  ? "bg-emerald-500"
                  : "bg-rose-500",
            )}
          />
          {label}
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold text-slate-700">SIG UAGRM Soporte</p>
      <p className="text-[10px] text-slate-400">soporte-sig@uagrm.edu.bo</p>
      <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
        <Compass className="h-3 w-3" />
        Campus Central · Módulo 236
      </p>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-700 text-white shadow-sm shadow-blue-900/20">
        <Building2 className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-extrabold tracking-tight whitespace-nowrap text-blue-950">
          Mapa UAGRM
        </span>
        {!compact ? (
          <span className="block text-[10px] text-slate-400">
            Santa Cruz, Bolivia
          </span>
        ) : null}
      </span>
    </Link>
  );
}

function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/70">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[11px] text-slate-400 lg:px-7">
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-blue-500" />
          Universidad Autónoma Gabriel René Moreno · Proyecto SIG
        </span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <CircleHelp className="h-3.5 w-3.5" />
            Dirección de Tecnologías de Información y Comunicación
          </span>
          <span>WGS84 · EPSG:4326</span>
        </span>
      </div>
    </footer>
  );
}
