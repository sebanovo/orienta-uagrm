import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { FiltrosCapas } from "./FiltrosCapas";

it("alterna un chip dos veces y vuelve a su estado inicial", async () => {
  const user = userEvent.setup();
  render(<FiltrosCapas />);
  const [chip, otro] = screen.getAllByRole("button");
  const clasesIniciales = chip.className;

  expect(chip).toHaveAttribute("aria-pressed", "false");
  await user.click(chip);
  expect(chip).toHaveAttribute("aria-pressed", "true");
  expect(otro).toHaveAttribute("aria-pressed", "false");
  await user.click(chip);
  expect(chip).toHaveAttribute("aria-pressed", "false");
  expect(chip.className).toBe(clasesIniciales);
});
