import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import type { Edificio } from "@/entities/edificio";

import { BuscadorEdificios } from "./BuscadorEdificios";

const edificio = (nombre: string, codigo: string): Edificio => ({
  nombre,
  codigo,
  categoria: "aula",
  descripcion: "",
  activo: true,
  sede: "",
  horario: "",
  direccion: "",
  accesible: false,
  planos: [],
  geometria: { type: "Point", coordinates: [0, 0] },
  centro: [0, 0],
  areaM2: null,
});
const EDIFICIOS = [edificio("Módulo 224", "M224"), edificio("Módulo 225", "M225")];

it("ignora tildes y elige con el teclado", async () => {
  const onElegir = vi.fn();
  render(<BuscadorEdificios edificios={EDIFICIOS} onElegir={onElegir} />);
  await userEvent.keyboard("{Control>}k{/Control}");
  expect(screen.getByRole("combobox")).toHaveFocus();
  await userEvent.keyboard("modulo");
  expect(screen.getAllByRole("option")).toHaveLength(2);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(onElegir).toHaveBeenCalledExactlyOnceWith(EDIFICIOS[1]);
});

it("busca por código y avisa cuando no hay resultados", async () => {
  const onElegir = vi.fn();
  render(<BuscadorEdificios edificios={EDIFICIOS} onElegir={onElegir} />);
  const campo = screen.getByRole("combobox");
  await userEvent.type(campo, "m225");
  expect(screen.getByRole("option")).toHaveTextContent("Módulo 225");
  await userEvent.clear(campo);
  await userEvent.type(campo, "zzz{Enter}");
  expect(screen.getByRole("status")).toHaveTextContent("Sin resultados");
  expect(onElegir).not.toHaveBeenCalled();
});
