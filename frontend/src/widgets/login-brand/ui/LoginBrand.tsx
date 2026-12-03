import { Link } from "react-router-dom";

import { DATOS_LOGIN_PLACEHOLDER } from "@/entities/campus";
import { ROUTES } from "@/shared/config/routes";
import { Badge, Logo } from "@/shared/ui";

export function LoginBrand() {
  return (
    <aside className="relative hidden overflow-hidden bg-linear-150 from-brand-navy via-[#3b1a3f] via-55% to-brand-crimson p-12 text-white lg:flex lg:flex-col lg:justify-between lg:gap-10">
      <svg
        className="absolute inset-0 size-full opacity-20"
        aria-hidden="true"
        viewBox="0 0 800 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <g fill="none" stroke="#fff" strokeWidth="2">
          <path d="M-20 300C200 250 400 420 820 360" />
          <path d="M-20 620C180 560 420 700 820 600" />
          <path d="M260-20C300 250 460 520 520 920" />
          <circle cx="420" cy="460" r="120" />
          <circle cx="420" cy="460" r="200" strokeDasharray="6 10" />
        </g>
      </svg>
      <Link
        to={ROUTES.inicio}
        className="relative w-fit rounded-xl focus-visible:outline-white"
      >
        <Logo claro />
      </Link>
      <div className="relative max-w-md">
        <h2 className="text-4xl leading-tight font-bold tracking-tight">
          Encuentra tu camino en la universidad
        </h2>
        <p className="mt-4 text-base text-white/90">
          Facultades, laboratorios, aulas y trámites del campus de Santa Cruz de
          la Sierra, con navegación por voz.
        </p>
        <dl className="mt-8 mb-3 grid grid-cols-3 gap-3 text-sm">
          {DATOS_LOGIN_PLACEHOLDER.map(({ valor, etiqueta }) => (
            <div
              key={etiqueta}
              className="flex flex-col-reverse justify-end rounded-xl bg-white/10 p-4 ring-1 ring-white/15"
            >
              <dt>{etiqueta}</dt>
              <dd className="text-2xl font-semibold">{valor}</dd>
            </div>
          ))}
        </dl>
        <Badge>PLACEHOLDER · datos por confirmar</Badge>
      </div>
      <p className="relative text-xs text-white/90">
        Universidad Autónoma Gabriel René Moreno · Sistema de Información
        Geográfica
      </p>
    </aside>
  );
}
