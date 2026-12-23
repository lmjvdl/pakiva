import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Row } from "@/features/admin/lib/api";
import { useVariantsDraft, type VariantsDraft } from "@/features/admin/lib/use-variants-draft";

import { VariantsEditor } from "./variants-editor";

const { adminList } = vi.hoisted(() => ({ adminList: vi.fn() }));
vi.mock("@/features/admin/lib/api", async (original) => ({ ...(await original<object>()), adminList }));

const product = { id: 5, stock: 30, price: 1000, cost_price: 500, option_title: "", variants: [] };
let draft: VariantsDraft;

function Harness({ row }: { row: Row }) {
  const current = useVariantsDraft(row);
  return (
    <>
      <VariantsEditor row={row} draft={current} />
      <button type="button" onClick={() => { draft = current; }}>read</button>
      <button type="button" onClick={() => current.showErrors({ variants: [{}, { stock: ["نامعتبر"] }] })}>fail</button>
    </>
  );
}

describe("VariantsEditor", () => {
  beforeEach(() => {
    adminList.mockResolvedValue({ ok: true, data: { count: 1, results: [{ id: 10, name: "آبی", hex_code: "#0000FF" }] } });
  });

  it("divides a plain product by variety and hands the rows to the form", () => {
    render(<Harness row={product} />);
    fireEvent.click(screen.getByText("read"));
    expect(draft.dirty).toBe(false);
    expect(draft.payload()).toEqual({});
    fireEvent.click(screen.getByRole("radio", { name: /^تنوعمدل/ }));
    expect(screen.getByRole("status")).toHaveTextContent("نام همه‌ی تنوع‌ها را بنویسید.");
    fireEvent.change(screen.getByLabelText(/این تنوع چیست/), { target: { value: "مدل" } });
    fireEvent.change(screen.getByLabelText("نام تنوع"), { target: { value: "بزرگ" } });
    fireEvent.change(screen.getByLabelText("موجودی بزرگ"), { target: { value: "30" } });
    fireEvent.click(screen.getByText("read"));
    expect(draft.problem).toBeNull();
    expect(draft.payload()).toEqual({ option_title: "مدل", variants: [{ option_name: "بزرگ", color: null, stock: 30, price_delta: 0, cost_delta: 0 }] });
  });

  it("shows the server error beside its row", () => {
    const variants = [{ id: 1, option_name: "کوچک", color: null, stock: 1 }, { id: 2, option_name: "بزرگ", color: null, stock: 2 }];
    render(<Harness row={{ ...product, variants }} />);
    fireEvent.click(screen.getByText("fail"));
    expect(screen.getByText("نامعتبر")).toBeInTheDocument();
  });
});
