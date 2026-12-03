import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { CAPA_ACCESIBILIDAD, CLAVES_CATEGORIA } from "@/entities/edificio";

import { useCapas } from "./useCapas";

it("alterna una capa y todas, sin tocar Accesibilidad", () => {
  const { result } = renderHook(() => useCapas());
  act(() => result.current.alternar("fup"));
  expect(result.current.capas.has("fup")).toBe(false);
  act(() => result.current.alternar(CAPA_ACCESIBILIDAD));
  act(() => result.current.alternarTodas());
  expect(result.current.capas.size).toBe(CLAVES_CATEGORIA.length + 1);
  act(() => result.current.alternarTodas());
  expect([...result.current.capas]).toEqual([CAPA_ACCESIBILIDAD]);
});
