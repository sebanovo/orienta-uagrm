import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";

import { SiteHeader } from "./SiteHeader";

function renderEn(ruta: string) {
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <SiteHeader />
    </MemoryRouter>,
  );
}

it("marca solo el enlace activo con aria-current", () => {
  renderEn("/mapa");
  const nav = within(screen.getByRole("navigation", { name: "Principal" }));
  expect(nav.getByRole("link", { name: "Mapa Interactivo" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(nav.getByRole("link", { name: "Inicio" })).not.toHaveAttribute(
    "aria-current",
  );
});

it("abre el menú y lo cierra con Escape devolviendo el foco", async () => {
  const user = userEvent.setup();
  renderEn("/");
  const boton = screen.getByRole("button", { name: "Abrir menú" });
  const menu = document.getElementById(boton.getAttribute("aria-controls") ?? "");

  await user.click(boton);
  expect(boton).toHaveAttribute("aria-expanded", "true");
  expect(menu).toBeVisible();

  await user.keyboard("{Escape}");
  expect(boton).toHaveAttribute("aria-expanded", "false");
  expect(menu).not.toBeVisible();
  expect(boton).toHaveFocus();
});
