import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import { useSesion } from "@/entities/sesion";
import { ROUTES } from "@/shared/config/routes";
import { Icon } from "@/shared/ui";

import { describirErrorLogin, iniciarSesion } from "../api";
import type { ErroresLogin } from "../model/types";
import { validar } from "../model/validar";

const CAMPO =
  "w-full rounded-xl border border-outline bg-surface-lowest py-3 pl-11 text-base placeholder:text-on-surface-variant focus-visible:border-primary-container focus-visible:ring-4 focus-visible:ring-primary-container/20 focus-visible:outline-none aria-invalid:border-error sm:text-sm";
const ICONO =
  "pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-outline";

interface FormularioLoginProps {
  onIngreso: () => void;
}

export function FormularioLogin({ onIngreso }: FormularioLoginProps) {
  const iniciar = useSesion((estado) => estado.iniciar);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [visible, setVisible] = useState(false);
  const [errores, setErrores] = useState<ErroresLogin>({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const enviar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enviando) {
      return;
    }
    const credenciales = {
      email: email.trim().toLowerCase(),
      password,
      remember,
    };
    const nuevos = validar(credenciales);
    setErrores(nuevos);
    setErrorGeneral("");
    if (nuevos.email || nuevos.password) {
      (nuevos.email ? emailRef : passwordRef).current?.focus();
      return;
    }

    setEnviando(true);
    try {
      await iniciarSesion(credenciales);
    } catch (error) {
      setErrorGeneral(describirErrorLogin(error));
      setPassword("");
      passwordRef.current?.focus();
      return;
    } finally {
      setEnviando(false);
    }
    iniciar(credenciales.email);
    onIngreso();
  };

  return (
    <form
      aria-label="Iniciar sesión"
      onSubmit={(event) => void enviar(event)}
      className="flex flex-col gap-5"
      noValidate
    >
      <div role="alert">
        {errorGeneral ? (
          <p className="rounded-xl bg-error-soft px-4 py-3 text-sm text-on-error-soft">
            {errorGeneral}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
          Correo institucional
        </label>
        <div className="relative">
          <Icon name="mail" className={ICONO} />
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            placeholder="nombre@uagrm.edu.bo"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errores.email)}
            aria-describedby="email-ayuda email-error"
            className={`${CAMPO} pr-4`}
          />
        </div>
        <p id="email-ayuda" className="mt-1.5 text-xs text-on-surface-variant">
          Debe terminar en @uagrm.edu.bo
        </p>
        <p id="email-error" className="text-xs text-error">
          {errores.email}
        </p>
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
          Contraseña
        </label>
        <div className="relative">
          <Icon name="lock" className={ICONO} />
          <input
            ref={passwordRef}
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(errores.password)}
            aria-describedby="password-error"
            className={`${CAMPO} pr-13`}
          />
          <button
            type="button"
            aria-label="Mostrar contraseña"
            aria-pressed={visible}
            onClick={() => setVisible((previo) => !previo)}
            className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-on-surface-variant transition-colors hover:text-on-surface"
          >
            <Icon name={visible ? "visibility_off" : "visibility"} />
          </button>
        </div>
        <p id="password-error" className="mt-1.5 text-xs text-error">
          {errores.password}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="inline-flex items-center gap-2 py-2">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="size-4 accent-primary-container"
          />
          Recordarme
        </label>
        <Link
          to={ROUTES.recuperar}
          className="py-2 font-semibold text-primary hover:underline"
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </div>

      <button
        type="submit"
        disabled={enviando}
        aria-busy={enviando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-container px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-70"
      >
        {enviando ? "Verificando…" : "Iniciar sesión"}
        {enviando ? (
          <Icon name="progress_activity" className="size-5 motion-safe:animate-spin" />
        ) : null}
      </button>
    </form>
  );
}
