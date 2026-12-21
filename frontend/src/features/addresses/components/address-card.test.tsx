import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { AddressCard } from "./address-card";
import type { Address } from "@/features/checkout/schemas";

const base: Address = {
  id: 1, title: "خانه", receiver_name: "علی", receiver_mobile: "09121234567", province: 1, province_name: "تهران", city: 2, city_name: "تهران",
  postal_code: "1234567890", address_line: "خیابان آزادی، پلاک ۱۰", is_default: false, is_locked: false,
};

it("lets an unlocked address be edited and confirms before deleting", async () => {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(<AddressCard address={base} onEdit={onEdit} onDelete={onDelete} onMakeDefault={vi.fn()} />);
  await userEvent.click(screen.getByRole("button", { name: "ویرایش آدرس" }));
  expect(onEdit).toHaveBeenCalledWith(base);
  await userEvent.click(screen.getByRole("button", { name: "حذف" }));
  expect(onDelete).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "حذف قطعی؟" }));
  expect(onDelete).toHaveBeenCalledWith(base);
});

it("disables edit and delete and explains why when an order is active", () => {
  render(<AddressCard address={{ ...base, is_locked: true }} onEdit={vi.fn()} onDelete={vi.fn()} onMakeDefault={vi.fn()} />);
  expect(screen.getByRole("button", { name: "ویرایش آدرس" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "حذف" })).toBeDisabled();
  expect(screen.getByText(/سفارش فعال دارد/)).toBeInTheDocument();
});
