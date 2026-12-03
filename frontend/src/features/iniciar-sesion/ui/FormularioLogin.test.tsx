import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

import { useSesion } from "@/entities/sesion";

import { iniciarSesion } from "../api";
import { FormularioLogin } from "./FormularioLogin";

vi.mock("../api", async (original) => ({
  ...(await original<typeof import("../api")>()),
  iniciarSesion: vi.fn(),
}));

const post = vi.mocked(iniciarSesion);
const onIngreso = vi.fn();
const correo = () => screen.getByLabelText("Correo institucional");
const clave = () => screen.getByLabelText("Contraseña");
const enviar = () => screen.getByRole("button", { name: "Iniciar sesión" });

function montar() {
  render(
    <MemoryRouter>
      <FormularioLogin onIngreso={onIngreso} />
    </MemoryRouter>,
  );
}

async function completar() {
  await userEvent.type(correo(), " Ana@UAGRM.edu.bo ");
  await userEvent.type(clave(), "secreta");
}

function errorHttp(status?: number) {
  return new AxiosError(
    "fallo",
    undefined,
    undefined,
    undefined,
    status ? ({ status } as AxiosResponse) : undefined,
  );
}

afterEach(() => {
  post.mockReset();
  useSesion.getState().cerrar();
  onIngreso.mockReset();
});

it("no recarga la página y valida los campos vacíos", () => {
  montar();
  const formulario = screen.getByRole("form");
  const evento = createEvent.submit(formulario);
  fireEvent(formulario, evento);

  expect(evento.defaultPrevented).toBe(true);
  expect(correo()).toBeInvalid();
  expect(correo()).toHaveFocus();
  expect(clave()).toHaveAccessibleDescription("Ingresa tu contraseña.");
  expect(post).not.toHaveBeenCalled();
});

it.each(["ana@gmail.com", "@uagrm.edu.bo", "ana@uagrm.edu.bo.evil.com"])(
  "rechaza el correo %s",
  async (valor) => {
    montar();
    await userEvent.type(correo(), valor);
    await userEvent.type(clave(), "secreta");
    await userEvent.click(enviar());
    expect(correo()).toHaveAttribute("aria-invalid", "true");
    expect(post).not.toHaveBeenCalled();
  },
);

it("muestra y oculta la contraseña", async () => {
  montar();
  const boton = screen.getByRole("button", { name: "Mostrar contraseña" });
  await userEvent.click(boton);
  expect(clave()).toHaveAttribute("type", "text");
  expect(boton).toHaveAttribute("aria-pressed", "true");
  await userEvent.click(boton);
  expect(clave()).toHaveAttribute("type", "password");
});

it("envía los datos normalizados, bloquea el botón y avisa al ingresar", async () => {
  let resolver = () => {};
  post.mockReturnValue(
    new Promise((resolve) => {
      resolver = resolve;
    }),
  );
  montar();
  await completar();
  await userEvent.click(screen.getByLabelText("Recordarme"));
  await userEvent.click(enviar());

  expect(screen.getByRole("button", { name: "Verificando…" })).toBeDisabled();
  expect(post).toHaveBeenCalledExactlyOnceWith({
    email: "ana@uagrm.edu.bo",
    password: "secreta",
    remember: true,
  });
  expect(onIngreso).not.toHaveBeenCalled();
  resolver();
  await vi.waitFor(() => expect(onIngreso).toHaveBeenCalledOnce());
  expect(useSesion.getState().email).toBe("ana@uagrm.edu.bo");
  expect(JSON.stringify(localStorage)).not.toContain("secreta");
});

it.each([
  [401, /incorrectos/],
  [404, /aún no está disponible/],
  [500, /No hay conexión/],
  [undefined, /No hay conexión/],
])("explica el error %s, limpia la clave y permite reintentar", async (status, texto) => {
  post.mockRejectedValue(errorHttp(status));
  montar();
  await completar();
  await userEvent.click(enviar());

  expect(await screen.findByText(texto)).toBeVisible();
  expect(clave()).toHaveValue("");
  expect(clave()).toHaveFocus();
  expect(enviar()).toBeEnabled();
  expect(onIngreso).not.toHaveBeenCalled();
});
