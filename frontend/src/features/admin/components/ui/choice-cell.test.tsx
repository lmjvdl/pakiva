import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { ChoiceCell } from "./choice-cell";

it("saves the picked choice without opening the row and falls back when refused", async () => {
  Element.prototype.scrollIntoView = vi.fn();
  let finish: (saved: boolean) => void = () => undefined;
  const onSave = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
  const openRow = vi.fn();
  render(<div onClick={openRow}><ChoiceCell label="روش ارسال" value="a" options={[{ value: "a", label: "پست" }, { value: "b", label: "تیپاکس" }]} onSave={onSave} /></div>);
  await userEvent.click(screen.getByRole("combobox", { name: "روش ارسال" }));
  await userEvent.click(await screen.findByRole("option", { name: "تیپاکس" }));
  expect(onSave).toHaveBeenCalledExactlyOnceWith("b");
  expect(screen.getByRole("combobox")).toHaveTextContent("تیپاکس");
  finish(false);
  await waitFor(() => expect(screen.getByRole("combobox")).toHaveTextContent("پست"));
  expect(openRow).not.toHaveBeenCalled();
});
