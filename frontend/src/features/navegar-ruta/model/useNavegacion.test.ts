import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { construirRuta } from "@/entities/ruta";

import { useNavegacion } from "./useNavegacion";

const speak = vi.fn();
const cancel = vi.fn();

beforeEach(() => {
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => [{ lang: "es-ES" }],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    speak,
    cancel,
  });
  vi.stubGlobal("SpeechSynthesisUtterance", vi.fn(class { lang = ""; }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const ruta = () =>
  construirRuta(
    [],
    { codigo: "A", nombre: "A", centro: [-63.18, -17.78] },
    { codigo: "B", nombre: "B", centro: [-63.179, -17.78] },
  );

it("empieza en silencio y solo habla al activar la voz", () => {
  const { result } = renderHook(() => useNavegacion());
  act(() => result.current.iniciar(ruta()));
  expect(result.current.navegacion?.vozActiva).toBe(false);
  expect(speak).not.toHaveBeenCalled();

  act(() => result.current.navegacion?.alternarVoz());
  expect(speak).toHaveBeenCalledOnce();

  cancel.mockClear();
  act(() => result.current.navegacion?.alternarVoz());
  expect(cancel).toHaveBeenCalled();
  expect(speak).toHaveBeenCalledOnce();

  act(() => result.current.navegacion?.alternarVoz());
  act(() => result.current.iniciar(ruta()));
  expect(result.current.navegacion?.vozActiva).toBe(false);
});
