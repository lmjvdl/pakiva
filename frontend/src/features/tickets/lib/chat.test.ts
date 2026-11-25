import { describe, expect, it } from "vitest";

import type { TicketMessage } from "@/features/tickets/schemas";
import { attachmentHref, groupMessagesByDay, isImageName } from "./chat";

const msg = (id: number, iso: string): TicketMessage => ({ id, body: "x", is_staff: false, is_internal: false, created_at: iso, attachments: [] });

describe("chat helpers", () => {
  it("groups consecutive messages by calendar day", () => {
    const groups = groupMessagesByDay([msg(1, "2026-11-20T08:00:00"), msg(2, "2026-11-20T21:30:00"), msg(3, "2026-11-21T09:00:00")]);
    expect(groups.map((g) => g.messages.map((m) => m.id))).toEqual([[1, 2], [3]]);
    expect(groups[0]?.label).toMatch(/[۰-۹]/);
  });
  it("recognizes images and builds the cookie-authenticated download route", () => {
    expect(isImageName("a.PNG")).toBe(true);
    expect(isImageName("doc.pdf")).toBe(false);
    expect(attachmentHref(7)).toBe("/bff/support/attachments/7/");
  });
});
