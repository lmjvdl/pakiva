import { describe, expect, it } from "vitest";

import { newTicketSchema, replySchema, ticketDetailSchema } from "./index";

describe("ticket schemas", () => {
  it("validates and normalizes a new ticket", () => {
    const parsed = newTicketSchema.parse({ department: "1", priority: "normal", subject: "مشکل", body: "متن پیام", order_number: " pk۱۲۳ " });
    expect(parsed.order_number).toBe("PK123");
  });
  it("rejects short subject and body", () => {
    expect(newTicketSchema.safeParse({ department: "1", priority: "normal", subject: "a", body: "b" }).success).toBe(false);
    expect(replySchema.safeParse({ body: "" }).success).toBe(false);
  });
  it("parses a ticket detail payload", () => {
    const detail = {
      number: "TK1", subject: "s", department: "d", priority: "high", priority_label: "زیاد", status: "answered",
      status_label: "پاسخ داده شد", last_activity_at: "2026-01-01T00:00:00Z", created_at: "2026-01-01T00:00:00Z",
      rating: null, closed_at: null, messages: [{ id: 1, body: "x", is_staff: true, is_internal: false, created_at: "2026-01-01T00:00:00Z", attachments: [] }],
    };
    expect(ticketDetailSchema.parse(detail).messages).toHaveLength(1);
  });
});
