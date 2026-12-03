import type { Credenciales, ErroresLogin } from "./types";

const CORREO_INSTITUCIONAL = /^[^\s@]+@uagrm\.edu\.bo$/;

export function validar({
  email,
  password,
}: Pick<Credenciales, "email" | "password">): ErroresLogin {
  const errores: ErroresLogin = {};
  if (!email) {
    errores.email = "Ingresa tu correo institucional.";
  } else if (!CORREO_INSTITUCIONAL.test(email)) {
    errores.email = "Usa tu correo @uagrm.edu.bo.";
  }
  if (!password) {
    errores.password = "Ingresa tu contraseña.";
  }
  return errores;
}
