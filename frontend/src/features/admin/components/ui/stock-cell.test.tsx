import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { StockCell, type StockUnit } from "@/features/admin/components/ui/stock-cell";

const colors: StockUnit[] = [{ id: 1, label: "مشکی", colorHex: "", stock: 4 }, { id: 2, label: "سفید", colorHex: "", stock: 3 }];

const setup = (units: StockUnit[], saved = true) => {
  const onSave = vi.fn().mockResolvedValue(saved);
  render(<StockCell title="دیگ" units={units} onSave={onSave} />);
  return { onSave, user: userEvent.setup(), open: () => screen.getByRole("button", { name: "ویرایش موجودی دیگ" }) };
};

describe("StockCell", () => {
  it("edits the stock of every color together and sends only the changed ones", async () => {
    const { onSave, user, open } = setup(colors);
    expect(open()).toHaveTextContent("۷");
    await user.click(open());
    await user.click(screen.getByRole("button", { name: "افزایش سفید" }));
    await user.click(screen.getByRole("button", { name: "افزایش سفید" }));
    expect(screen.getByRole("status")).toHaveTextContent("۷ ← ۹");
    await user.click(screen.getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith([{ id: 2, delta: 2 }]));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("saves an undivided product with Enter and steps by ten with Shift", async () => {
    const { onSave, user, open } = setup([{ id: null, label: "دیگ", stock: 12 }]);
    await user.click(open());
    await user.click(screen.getByRole("textbox", { name: "موجودی دیگ" }));
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}{ArrowDown}{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalledWith([{ id: null, delta: -11 }]));
  });

  it("never goes below zero and does not save an empty or unchanged field", async () => {
    const { onSave, user, open } = setup([{ id: null, label: "دیگ", stock: 3 }]);
    await user.click(open());
    const field = screen.getByRole("textbox", { name: "موجودی دیگ" });
    expect(screen.getByRole("button", { name: "ذخیره" })).toBeDisabled();
    await user.clear(field);
    expect(screen.getByRole("button", { name: "ذخیره" })).toBeDisabled();
    await user.type(field, "3{Shift>}{ArrowDown}{/Shift}");
    expect(field).toHaveValue("0");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("stays open with the typed numbers when the save is refused", async () => {
    const { user, open } = setup(colors, false);
    await user.click(open());
    await user.click(screen.getByRole("button", { name: "افزایش مشکی" }));
    await user.click(screen.getByRole("button", { name: "ذخیره" }));
    expect(await screen.findByRole("textbox", { name: "موجودی مشکی" })).toHaveValue("5");
  });
});
