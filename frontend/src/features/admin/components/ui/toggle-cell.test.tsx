import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { ToggleCell } from "@/features/admin/components/ui/toggle-cell";

it("flips at once, sends the new state and falls back when refused", async () => {
  let finish: (saved: boolean) => void = () => undefined;
  const onSave = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
  render(<ToggleCell value label="قاب" onText="فعال" offText="غیرفعال" onSave={onSave} />);
  await userEvent.click(screen.getByRole("switch", { name: "قاب" }));
  expect(onSave).toHaveBeenCalledWith(false);
  expect(screen.getByRole("switch")).not.toBeChecked();
  finish(false);
  await waitFor(() => expect(screen.getByRole("switch")).toBeChecked());
});
