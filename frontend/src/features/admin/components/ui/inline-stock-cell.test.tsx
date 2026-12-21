import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InlineStockCell } from "@/features/admin/components/ui/inline-stock-cell";

const setup = (props: Partial<Parameters<typeof InlineStockCell>[0]> = {}) => {
  const onSave = vi.fn().mockResolvedValue(true);
  render(<InlineStockCell value={7} label="موجودی دیگ" onSave={onSave} {...props} />);
  return { onSave, user: userEvent.setup() };
};

describe("InlineStockCell", () => {
  it("opens with the count raised by ArrowUp on the focused badge and saves with Enter", async () => {
    const { onSave, user } = setup();
    screen.getByRole("button", { name: "ویرایش موجودی دیگ" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("textbox", { name: "موجودی دیگ" })).toHaveValue("8");
    expect(screen.getByRole("status")).toHaveTextContent("افزایش ۱ عدد");
    await user.keyboard("{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalledWith(8));
  });

  it("steps by 10 with Shift and never below zero", async () => {
    const { user } = setup({ value: 3 });
    screen.getByRole("button", { name: "ویرایش موجودی دیگ" }).focus();
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(screen.getByRole("textbox", { name: "موجودی دیگ" })).toHaveValue("0");
  });

  it("steps with the arrows inside the field and cancels with Escape without saving", async () => {
    const { onSave, user } = setup();
    await user.click(screen.getByRole("button", { name: "ویرایش موجودی دیگ" }));
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("textbox", { name: "موجودی دیگ" })).toHaveValue("5");
    expect(screen.getByRole("status")).toHaveTextContent("کاهش ۲ عدد");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "ویرایش موجودی دیگ" })).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps editing when the save is refused", async () => {
    const { user } = setup({ onSave: vi.fn().mockResolvedValue(false) });
    await user.click(screen.getByRole("button", { name: "ویرایش موجودی دیگ" }));
    await user.keyboard("{ArrowUp}{Enter}");
    await waitFor(() => expect(screen.getByRole("textbox", { name: "موجودی دیگ" })).toBeInTheDocument());
  });

  it("is read-only when the stock is a sum of colors", () => {
    setup({ lockedReason: "جمع رنگ‌ها" });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByTitle("جمع رنگ‌ها")).toBeInTheDocument();
  });
});
