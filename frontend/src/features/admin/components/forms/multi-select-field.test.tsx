import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeAll, expect, it } from "vitest";

import { MultiSelectField } from "./multi-select-field";

const options = [
  { value: "1", label: "خردکن کاخلر" },
  { value: "2", label: "خردکن دسینی" },
  { value: "3", label: "جاروبرقی" },
];

beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView = () => undefined;
});

function Harness() {
  const [value, setValue] = useState<string[]>([]);
  return <MultiSelectField id="f" label="محصولات" value={value} onChange={setValue} staticOptions={options} />;
}

it("filters candidates by search and shows selections as removable chips", async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole("combobox", { name: "محصولات" }));
  await userEvent.type(screen.getByPlaceholderText("جستجو..."), "دسینی");
  expect(screen.queryByText("جاروبرقی")).toBeNull();
  await userEvent.click(screen.getByRole("option", { name: "خردکن دسینی" }));
  expect(screen.getByRole("combobox", { name: "محصولات" })).toHaveTextContent("خردکن دسینی");
  await userEvent.click(screen.getByRole("button", { name: "حذف خردکن دسینی" }));
  expect(screen.getByRole("combobox", { name: "محصولات" })).not.toHaveTextContent("خردکن دسینی");
});

it("supports keyboard selection", async () => {
  render(<Harness />);
  screen.getByRole("combobox", { name: "محصولات" }).focus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}{Escape}");
  expect(screen.getByRole("combobox", { name: "محصولات" })).toHaveTextContent("خردکن دسینی");
});
