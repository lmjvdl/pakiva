import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { FieldDef } from "@/features/admin/lib/fields";
import { ResourceForm } from "./resource-form";

const adminAction = vi.fn();
vi.mock("@/features/admin/lib/api", () => ({ adminAction: (...args: unknown[]) => adminAction(...args) }));
vi.mock("@/features/admin/lib/use-options", () => ({ useOptions: () => [] }));

const fields: FieldDef[] = [
  { name: "title", label: "عنوان", kind: "text" },
  { name: "brand_ref", label: "برند", kind: "text", payloadKey: "brand" },
];

describe("ResourceForm server errors", () => {
  beforeEach(() => adminAction.mockReset());

  it("shows server errors under their inputs, including renamed payload keys and general ones", async () => {
    adminAction.mockResolvedValue({
      ok: false, message: "x", status: 400,
      errors: { title: ["عنوان تکراری است."], brand: ["برند نامعتبر است."], non_field_errors: ["ترکیب نامعتبر است."] },
    });
    render(<ResourceForm fields={fields} endpoint="catalog/brands/" row={null} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(screen.getByText("عنوان تکراری است.")).toBeInTheDocument());
    expect(screen.getByText("برند نامعتبر است.")).toBeInTheDocument();
    expect(screen.getByText("ترکیب نامعتبر است.")).toBeInTheDocument();
    expect(screen.getByLabelText("برند").parentElement).toContainElement(screen.getByText("برند نامعتبر است."));
  });
});
