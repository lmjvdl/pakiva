import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ThemeToggle } from "./theme-toggle";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => vi.unstubAllGlobals());

it("offers system / light / dark, marks the active one and persists the choice", async () => {
  render(<ThemeToggle />);
  await userEvent.click(screen.getByRole("button", { name: "تغییر تم" }));
  expect(screen.getByRole("menuitemradio", { name: "هماهنگ با سیستم" })).toHaveAttribute("aria-checked", "true");
  await userEvent.click(screen.getByRole("menuitemradio", { name: "روشن" }));
  expect(localStorage.getItem("theme")).toBe("light");
  expect(document.documentElement.classList.contains("dark")).toBe(false);
  await userEvent.click(screen.getByRole("button", { name: "تغییر تم" }));
  expect(screen.getByRole("menuitemradio", { name: "روشن" })).toHaveAttribute("aria-checked", "true");
  await userEvent.click(screen.getByRole("menuitemradio", { name: "هماهنگ با سیستم" }));
  expect(localStorage.getItem("theme")).toBeNull();
  expect(document.documentElement.classList.contains("dark")).toBe(true);
});
