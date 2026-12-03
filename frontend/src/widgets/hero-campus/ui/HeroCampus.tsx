import { useNavigate } from "react-router-dom";

import { BuscadorLugar } from "@/features/buscar-lugar";
import { FiltrosCapas } from "@/features/filtrar-capas";
import { ROUTES } from "@/shared/config/routes";
import { Icon } from "@/shared/ui/Icon";
import { PlanoCampus } from "@/shared/ui/PlanoCampus";

import fotoUrl from "../assets/estatua-campus.webp";

export function HeroCampus() {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="hero-titulo"
      className="relative mt-4 overflow-hidden rounded-xl bg-surface-low shadow-sm sm:mt-6"
    >
      <div className="absolute inset-0" aria-hidden="true">
        <PlanoCampus className="absolute inset-x-0 bottom-0 h-1/2 w-full mask-t-from-30%" />
        <img
          src={fotoUrl}
          alt=""
          className="absolute inset-x-0 top-0 h-3/4 w-full object-cover object-[center_20%] mask-b-from-50% opacity-80"
        />
        <div className="absolute inset-0 bg-linear-to-b from-white/50 via-white/70 to-surface-low/60" />
      </div>

      <div className="relative mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-navy px-3.5 py-1.5 text-xs font-semibold text-white">
          <Icon name="location_on" className="size-4" />
          Santa Cruz de la Sierra, Bolivia
        </p>
        <h1
          id="hero-titulo"
          className="mb-4 text-[28px] leading-tight font-bold tracking-tight text-balance text-brand-navy sm:text-4xl"
        >
          Bienvenido al Campus Universitario UAGRM
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-base font-medium text-pretty text-on-surface sm:mb-10">
          Encuentra facultades, laboratorios, aulas, oficinas de trámites y
          navega con indicaciones por voz en Santa Cruz, Bolivia
        </p>

        <div className="mx-auto max-w-3xl">
          <BuscadorLugar
            onSearch={(texto) =>
              void navigate(`${ROUTES.mapa}?q=${encodeURIComponent(texto)}`)
            }
          />
        </div>

        <div className="mt-6">
          <FiltrosCapas />
        </div>
      </div>
    </section>
  );
}
