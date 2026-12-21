import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CategoryDetails } from "./category-details";

const adminGet = vi.fn();
const adminList = vi.fn();
vi.mock("@/features/admin/lib/api", () => ({
  adminGet: (path: string) => adminGet(path),
  adminList: (path: string) => adminList(path),
  withQuery: (path: string, params: Record<string, string>) => `${path}?${new URLSearchParams(params)}`,
}));
vi.mock("@/components/ui/media-image", () => ({ MediaImage: () => null }));

const category = { id: 7, name: "اجاق", subcategories: 2, trail: ["لوازم آشپزخانه", "اجاق"] };
const row = { id: 7, name: "اجاق", slug: "stove", depth: 1, is_active: true, sort_order: 3, description: "انواع اجاق گاز", meta_title: "", meta_description: "", image: "", icon: "" };

describe("CategoryDetails", () => {
  beforeEach(() => {
    adminGet.mockReset().mockResolvedValue({ ok: true, data: row });
    adminList.mockReset().mockResolvedValue({ ok: true, data: { count: 12, results: [] } });
  });

  it("shows the category's details, its place in the tree and counts", async () => {
    render(<CategoryDetails category={category} onClose={vi.fn()} onEdit={vi.fn()} />);
    expect(await screen.findByText("لوازم آشپزخانه ‹ اجاق")).toBeInTheDocument();
    expect(screen.getByText("stove")).toBeInTheDocument();
    expect(screen.getByText("انواع اجاق گاز")).toBeInTheDocument();
    expect(screen.getByText("۱۲")).toBeInTheDocument();
    expect(screen.getByText("فعال")).toBeInTheDocument();
    expect(adminList).toHaveBeenCalledWith(expect.stringContaining("category=7"));
  });

  it("opens the editor for the same category", async () => {
    const onEdit = vi.fn();
    render(<CategoryDetails category={category} onClose={vi.fn()} onEdit={onEdit} />);
    fireEvent.click(await screen.findByRole("button", { name: "ویرایش" }));
    expect(onEdit).toHaveBeenCalledWith(7);
  });

  it("renders nothing while no category is selected", () => {
    render(<CategoryDetails category={null} onClose={vi.fn()} onEdit={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(adminGet).not.toHaveBeenCalled();
  });
});
