import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { TicketDetail } from "@/features/tickets/schemas";
import { TicketChat } from "./ticket-chat";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const base: TicketDetail = {
  number: "TK1", subject: "سفارش دیر رسید", department: "پشتیبانی", priority: "normal", priority_label: "متوسط",
  status: "answered", status_label: "پاسخ داده شد", last_activity_at: "2026-11-20T10:00:00Z", created_at: "2026-11-20T09:00:00Z",
  rating: null, closed_at: null,
  messages: [
    { id: 1, body: "سلام، سفارشم نرسیده", is_staff: false, is_internal: false, created_at: "2026-11-20T09:00:00Z", attachments: [] },
    { id: 2, body: "در حال بررسی هستیم", is_staff: true, is_internal: false, created_at: "2026-11-20T10:00:00Z", attachments: [{ id: 5, original_name: "photo.png", size: 2048, url: "" }, { id: 6, original_name: "invoice.pdf", size: 4096, url: "" }] },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe("TicketChat", () => {
  it("renders both sides, attachments (image + file) and the header", () => {
    render(<TicketChat initial={base} />);
    expect(screen.getByRole("heading", { name: "سفارش دیر رسید" })).toBeInTheDocument();
    expect(screen.getByText("در حال بررسی هستیم")).toBeInTheDocument();
    expect(screen.getByAltText("photo.png")).toHaveAttribute("src", "/bff/support/attachments/5/");
    expect(screen.getByRole("link", { name: /invoice\.pdf/ })).toHaveAttribute("href", "/bff/support/attachments/6/");
  });

  it("sends with Enter (optimistically), keeps Shift+Enter for new lines, then shows the server's version", async () => {
    const reply = { ...base, status: "customer_reply", status_label: "پاسخ مشتری", messages: [...base.messages, { id: 3, body: "ممنون", is_staff: false, is_internal: false, created_at: "2026-11-20T11:00:00Z", attachments: [] }] };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, message: "پیام شما ثبت شد.", data: reply, errors: null })));
    vi.stubGlobal("fetch", fetchMock);
    render(<TicketChat initial={base} />);
    const box = screen.getByLabelText("پیام");
    await userEvent.type(box, "خط یک{Shift>}{Enter}{/Shift}خط دو");
    expect(fetchMock).not.toHaveBeenCalled();
    expect((box as HTMLTextAreaElement).value).toContain("\n");
    await userEvent.clear(box);
    await userEvent.type(box, "ممنون{Enter}");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String((fetchMock.mock.calls[0] as unknown as [string])[0])).toContain("/support/tickets/TK1/reply/");
    expect(await screen.findByText("ممنون")).toBeInTheDocument();
    await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(""));
  });

  it("replaces the composer with reopen/rate controls when the ticket is closed", () => {
    render(<TicketChat initial={{ ...base, status: "closed", status_label: "بسته" }} />);
    expect(screen.queryByLabelText("پیام")).toBeNull();
    expect(screen.getByRole("button", { name: "بازگشایی تیکت" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "به پشتیبانی امتیاز دهید" })).toBeInTheDocument();
  });
});
