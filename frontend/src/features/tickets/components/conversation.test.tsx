import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Conversation } from "./conversation";

describe("Conversation", () => {
  it("labels senders and links attachments safely", () => {
    render(
      <Conversation
        messages={[
          { id: 1, body: "سلام", is_staff: false, is_internal: false, created_at: "2026-01-01T10:00:00Z", attachments: [] },
          { id: 2, body: "در خدمتیم", is_staff: true, is_internal: false, created_at: "2026-01-01T11:00:00Z", attachments: [{ id: 1, original_name: "a.pdf", size: 10, url: "http://x/a.pdf" }] },
        ]}
      />,
    );
    expect(screen.getByText("شما")).toBeInTheDocument();
    expect(screen.getByText("تیم پشتیبانی")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /a\.pdf/ })).toHaveAttribute("rel", "noopener noreferrer");
  });
});
