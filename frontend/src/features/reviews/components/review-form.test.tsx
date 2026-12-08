import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReviewForm } from "./review-form";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => vi.unstubAllGlobals());

const own = {
  id: 1, author_name: "ا", rating: 5, title: "", body: "", pros: [], cons: [], recommend: null, is_verified_purchase: false, helpful_count: 0,
  admin_reply: "", admin_replied_at: null, created_at: "2026-01-01T00:00:00Z", status: "pending", status_label: "در انتظار بررسی", rejection_reason: "",
};

describe("ReviewForm", () => {
  it("blocks submit without a rating and shows the error", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewForm slug="fridge" onDone={() => undefined} onCancel={() => undefined} />);
    await userEvent.click(screen.getByRole("button", { name: "ثبت" }));
    expect(await screen.findByText("امتیاز را انتخاب کنید.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("posts the review with pros and calls onDone using the backend message", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, message: "ثبت شد", data: own, errors: null }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const onDone = vi.fn();
    render(<ReviewForm slug="fridge" onDone={onDone} onCancel={() => undefined} />);
    await userEvent.click(screen.getAllByRole("radio")[4]!);
    await userEvent.type(screen.getByLabelText("نقاط قوت"), "ساکت{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "ثبت" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/bff/reviews/products/fridge/");
    expect(JSON.parse(String(init.body))).toMatchObject({ rating: 5, pros: ["ساکت"] });
  });
});
