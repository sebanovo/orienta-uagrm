import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Eye,
  EyeOff,
  Layers,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { useSession } from "@/entities/session";
import { useRecursos } from "@/entities/map";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Spinner } from "@/shared/ui/Feedback";

function loginError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { detail?: string; [key: string]: unknown }
      | undefined;
    if (data?.detail) {
      return data.detail;
    }
    if (data) {
      for (const value of Object.values(data)) {
        if (typeof value === "string") {
          return value;
        }
        if (Array.isArray(value) && typeof value[0] === "string") {
          return value[0];
        }
      }
    }
    if (!error.response) {
      return "No se pudo conectar con la API. Intenta de nuevo.";
    }
  }
  return "No se pudo iniciar sesión.";
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading, login } = useSession();
  const { recursos } = useRecursos();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = searchParams.get("next") ?? "/admin";

  useEffect(() => {
    if (!loading && user) {
      const target =
        user.is_staff || user.rol === "administrador"
          ? next
          : "/";
      navigate(target.startsWith("/") ? target : "/", { replace: true });
    }
  }, [loading, user, navigate, next]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const sessionUser = await login(email.trim(), password);
      const target =
        sessionUser.is_staff || sessionUser.rol === "administrador"
          ? next
          : "/";
      navigate(target.startsWith("/") ? target : "/", { replace: true });
    } catch (requestError) {
      setError(loginError(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f3f5ff]">
      <div className="mx-auto grid min-h-dvh max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-slate-950 p-10 lg:flex lg:flex-col lg:justify-between">
          {recursos?.campus_aerial ? (
            <img
              src={recursos.campus_aerial}
              alt="Campus UAGRM"
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#1e3a8a,transparent_55%),radial-gradient(circle_at_80%_80%,#0f766e,transparent_45%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/80 via-blue-950/55 to-slate-950/80" />

          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/95 p-1 shadow-lg shadow-blue-950/30">
                <img
                  src="/logo-mark.png"
                  alt="Logo Mapa UAGRM"
                  className="h-10 w-10 object-contain"
                />
              </span>
              <span className="leading-tight">
                <span className="block text-lg font-extrabold tracking-tight">Mapa UAGRM</span>
                <span className="block text-[11px] text-white/60">Santa Cruz, Bolivia</span>
              </span>
            </Link>
          </div>

          <div className="relative max-w-md">
            <Badge tone="slate" className="bg-white/10 text-white ring-white/20">
              <Sparkles className="h-3 w-3" />
              Plataforma oficial de navegación
            </Badge>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white">
              Encuentra tu camino en la universidad.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              Accede al visor cartográfico para editar y administrar las capas del
              campus, o explora el mapa como visitante.
            </p>
            <div className="mt-6 grid max-w-sm grid-cols-3 gap-2">
              {[
                { value: "22", label: "Capas SIG" },
                { value: "6", label: "Sedes" },
                { value: "360°", label: "Recorridos" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-white/15 bg-white/10 p-3 text-white backdrop-blur"
                >
                  <p className="text-xl font-extrabold">{item.value}</p>
                  <p className="text-[10px] text-white/60">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center justify-between text-[10px] text-white/50">
            <span>Universidad Autónoma Gabriel René Moreno</span>
            <span className="flex items-center gap-1">
              <Compass className="h-3 w-3" />
              WGS84
            </span>
          </div>
        </section>

        <section className="flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver al inicio
              </Link>
              <Badge tone="emerald" dot>
                Servidor activo
              </Badge>
            </div>

            <div className="mt-8">
              <img
                src="/logo-mark.png"
                alt="Logo Mapa UAGRM"
                className="h-12 w-12 object-contain"
              />
              <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-950">
                Iniciar sesión
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Ingresa con tus credenciales institucionales para acceder a la
                administración cartográfica.
              </p>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Correo institucional
                </span>
                <span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="usuario@uagrm.edu.bo"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                    autoComplete="username"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                  Contraseña
                  <span className="text-[10px] font-normal text-slate-400">
                    Clave de red única
                  </span>
                </span>
                <span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                  <LockKeyhole className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    type={visible ? "text" : "password"}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••••"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((value) => !value)}
                    className="text-slate-400 hover:text-slate-700"
                    aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                  >
                    {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </label>

              {error ? (
                <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              ) : null}

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? <Spinner className="h-4 w-4 text-white" /> : null}
                Iniciar sesión
                {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[10px] font-medium text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              O CONTINÚA SIN CUENTA
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <Link
              to="/mapa"
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/40"
            >
              <span className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600">
                  <Layers className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-xs font-semibold text-slate-800">
                    Explorar el mapa como visitante
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    Consulta capas, rutas y recorridos 360°
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                ¿Necesitas permisos de edición?
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Solicita acceso a la DTIC o al administrador del SIG. El
                administrador por defecto se configura con las variables
                <code className="mx-1 rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px]">
                  DJANGO_SUPERUSER_*
                </code>
                del archivo <code className="font-mono text-[10px]">.env</code>.
              </p>
            </div>

            <p className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <Check className="h-3 w-3 text-emerald-500" />
              Servidor SIG UAGRM activo · WGS84 / EPSG:4326
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
