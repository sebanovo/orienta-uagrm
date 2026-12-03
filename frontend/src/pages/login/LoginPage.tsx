import { Compass } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { FormularioLogin } from "@/features/iniciar-sesion";
import { ROUTES } from "@/shared/config/routes";
import { Logo } from "@/shared/ui";
import { LoginBrand } from "@/widgets/login-brand";

export function LoginPage() {
  const navigate = useNavigate();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <LoginBrand />
      <main className="flex items-center justify-center px-4 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link
            to={ROUTES.inicio}
            className="mb-8 inline-flex rounded-lg lg:hidden"
          >
            <Logo />
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">
            Bienvenido de nuevo
          </h1>
          <p className="mt-2 mb-6 text-on-surface-variant">
            Inicia sesión con tu correo institucional para editar las capas del
            mapa.
          </p>

          <FormularioLogin
            onIngreso={() => void navigate(ROUTES.mapa, { replace: true })}
          />

          <div className="my-6 flex items-center gap-3 text-xs tracking-wide text-on-surface-variant before:h-px before:flex-1 before:bg-outline-variant after:h-px after:flex-1 after:bg-outline-variant">
            o
          </div>

          <Link
            to={ROUTES.inicio}
            className="flex items-center justify-between gap-3 rounded-xl bg-primary-fixed/50 px-4 py-3 ring-1 ring-primary-fixed transition-colors hover:bg-primary-fixed"
          >
            <span>
              <span className="block text-sm font-semibold">
                Continuar sin cuenta
              </span>
              <span className="block text-xs text-on-surface-variant">
                Explorar como visitante
              </span>
            </span>
            <Compass
              className="size-6 shrink-0 text-primary-container"
              aria-hidden="true"
            />
          </Link>
        </div>
      </main>
    </div>
  );
}
