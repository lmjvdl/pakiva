import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";

import { ThemeToggle } from "./theme-toggle";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});

it("flips between dark and light in a single tap and persists the choice", async () => {
  render(<ThemeToggle />);
  const button = screen.getByRole("button", { name: "تغییر تم" });
  await userEvent.click(button);
  expect(localStorage.getItem("theme")).toBe("dark");
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  await userEvent.click(button);
  expect(localStorage.getItem("theme")).toBe("light");
  expect(document.documentElement.classList.contains("dark")).toBe(false);
});
