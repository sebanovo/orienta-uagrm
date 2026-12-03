import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Reconocedor } from "../model/speech";
import {
  ETIQUETAS_VOZ,
  PLACEHOLDER_BUSQUEDA,
  PLACEHOLDER_ESCUCHANDO,
} from "../model/textos";
import { BuscadorLugar } from "./BuscadorLugar";

const instancias: ReconocedorFalso[] = [];

class ReconocedorFalso implements Reconocedor {
  lang = "";
  interimResults = true;
  onresult: Reconocedor["onresult"] = null;
  onerror: Reconocedor["onerror"] = null;
  onend: Reconocedor["onend"] = null;
  start = vi.fn();
  abort = vi.fn();

  constructor() {
    instancias.push(this);
  }
}

const input = () => screen.getByRole("searchbox");
const botonVoz = () => screen.getByRole("button", { name: /voz/i });

function esperarInactivo() {
  expect(botonVoz()).toHaveAccessibleName(ETIQUETAS_VOZ.inactivo);
  expect(input()).toHaveAttribute("placeholder", PLACEHOLDER_BUSQUEDA);
}

afterEach(() => {
  vi.unstubAllGlobals();
  instancias.length = 0;
});

describe("voz", () => {
  beforeEach(() => {
    vi.stubGlobal("SpeechRecognition", ReconocedorFalso);
  });

  it("pasa a escuchando y vuelve a inactivo al presionar otra vez", async () => {
    const user = userEvent.setup();
    render(<BuscadorLugar onSearch={vi.fn()} />);
    esperarInactivo();

    await user.click(botonVoz());
    expect(botonVoz()).toHaveAccessibleName(ETIQUETAS_VOZ.escuchando);
    expect(input()).toHaveAttribute("placeholder", PLACEHOLDER_ESCUCHANDO);

    await user.click(botonVoz());
    expect(instancias[0].abort).toHaveBeenCalledOnce();
    esperarInactivo();
  });

  it("escribe el resultado y vuelve a inactivo al terminar", async () => {
    render(<BuscadorLugar onSearch={vi.fn()} />);
    await userEvent.click(botonVoz());
    act(() => {
      instancias[0].onresult?.({ results: [[{ transcript: "Módulo 225" }]] });
      instancias[0].onend?.();
    });
    expect(input()).toHaveValue("Módulo 225");
    esperarInactivo();
  });

  it("vuelve a inactivo y avisa si falla el micrófono", async () => {
    render(<BuscadorLugar onSearch={vi.fn()} />);
    await userEvent.click(botonVoz());
    act(() => {
      instancias[0].onerror?.({ error: "not-allowed" });
      instancias[0].onend?.();
    });
    esperarInactivo();
    expect(screen.getByRole("status")).toHaveTextContent(/micrófono/i);
  });
});

it("deshabilita la voz con texto accesible si no hay soporte", () => {
  render(<BuscadorLugar onSearch={vi.fn()} />);
  expect(botonVoz()).toBeDisabled();
  expect(input()).toHaveAccessibleDescription(ETIQUETAS_VOZ["no-soportado"]);
});

it("no recarga la página y entrega el texto a onSearch", async () => {
  const onSearch = vi.fn();
  render(<BuscadorLugar onSearch={onSearch} />);
  await userEvent.type(input(), "  DAF ");

  const formulario = screen.getByRole("search");
  const evento = createEvent.submit(formulario);
  fireEvent(formulario, evento);

  expect(evento.defaultPrevented).toBe(true);
  expect(onSearch).toHaveBeenCalledExactlyOnceWith("DAF");
});
