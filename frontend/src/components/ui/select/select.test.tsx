import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeAll, expect, it } from "vitest";

import { Select } from "./select";

const options = [
  { value: "a", label: "یخچال" },
  { value: "b", label: "ماشین لباسشویی" },
  { value: "c", label: "جاروبرقی", disabled: true },
];

beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView = () => undefined;
});

function Harness() {
  const [value, setValue] = useState("");
  return <Select label="دسته" placeholder="انتخاب" clearable value={value} onChange={setValue} options={options} />;
}

it("opens, picks an option, closes and can be cleared", async () => {
  render(<Harness />);
  const trigger = screen.getByRole("combobox", { name: "دسته" });
  expect(trigger).toHaveTextContent("انتخاب");
  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole("option", { name: "ماشین لباسشویی" }));
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(trigger).toHaveTextContent("ماشین لباسشویی");
  await userEvent.click(screen.getByRole("button", { name: "پاک کردن" }));
  expect(trigger).toHaveTextContent("انتخاب");
});

it("does not pick disabled options and closes on Escape", async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole("combobox", { name: "دسته" }));
  await userEvent.click(screen.getByRole("option", { name: "جاروبرقی" }));
  expect(screen.getByRole("listbox")).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
});
