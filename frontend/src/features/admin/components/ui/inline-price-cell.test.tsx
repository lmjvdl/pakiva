import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InlinePriceCell } from "./inline-price-cell";

const setup = (onSave = vi.fn().mockResolvedValue(true), onRowClick = vi.fn()) => {
  render(
    <div onClick={onRowClick}>
      <InlinePriceCell value={1500000} label="قیمت فروش یخچال" onSave={onSave} hint={(draft) => ({ text: `سود: ${draft - 1000000}`, tone: "success" })} secondary="نهایی" />
    </div>,
  );
  return { onSave, onRowClick };
};

const openEditor = async () => {
  await userEvent.click(screen.getByRole("button", { name: "ویرایش قیمت فروش یخچال" }));
  return screen.getByRole("textbox", { name: "قیمت فروش یخچال" });
};

describe("InlinePriceCell", () => {
  it("opens a prefilled editor without triggering the row click", async () => {
    const { onRowClick } = setup();
    const input = await openEditor();
    expect(input).toHaveValue("1,500,000");
    expect(input).toHaveFocus();
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("saves the typed amount with Enter, shows it and closes the editor", async () => {
    const { onSave } = setup();
    const input = await openEditor();
    await userEvent.clear(input);
    await userEvent.type(input, "1800000");
    expect(screen.getByRole("status")).toHaveTextContent("سود: 800000");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(1800000));
    expect(await screen.findByRole("button", { name: "ویرایش قیمت فروش یخچال" })).toHaveTextContent("۱٬۸۰۰٬۰۰۰ تومان");
  });

  it("cancels with Escape and does not save", async () => {
    const { onSave } = setup();
    const input = await openEditor();
    await userEvent.type(input, "9");
    await userEvent.keyboard("{Escape}");
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "ویرایش قیمت فروش یخچال" })).toHaveTextContent("۱٬۵۰۰٬۰۰۰ تومان");
  });

  it("does not call the backend when the amount is unchanged", async () => {
    const { onSave } = setup();
    await openEditor();
    await userEvent.keyboard("{Enter}");
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("blocks saving an empty amount", async () => {
    const { onSave } = setup();
    const input = await openEditor();
    await userEvent.clear(input);
    expect(screen.getByRole("button", { name: "ذخیره" })).toBeDisabled();
    await userEvent.keyboard("{Enter}");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("stays in the editor with the typed value when the backend refuses", async () => {
    const { onSave } = setup(vi.fn().mockResolvedValue(false));
    const input = await openEditor();
    await userEvent.type(input, "0");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(await screen.findByRole("textbox", { name: "قیمت فروش یخچال" })).toHaveValue("15,000,000");
  });

  it("fills its column instead of overflowing it", async () => {
    setup();
    const input = await openEditor();
    expect(input).toHaveClass("w-full");
    expect(input.parentElement).toHaveClass("max-w-full");
  });
});
