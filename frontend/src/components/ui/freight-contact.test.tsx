import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FreightContact } from "@/components/ui/freight-contact";
import { strings } from "@/lib/strings";

const { env } = vi.hoisted(() => ({ env: { NEXT_PUBLIC_CONTACT_PHONE: "09135132136" } }));
vi.mock("@/lib/env/public", () => ({ publicEnv: env }));

describe("FreightContact", () => {
  it("calls the store with one tap and says paying first is fine too", () => {
    render(<FreightContact stage="before" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "tel:09135132136");
    expect(link).toHaveTextContent("۰۹۱۳ ۵۱۳ ۲۱۳۶");
    expect(screen.getByText(strings.freightPayFirst)).toBeInTheDocument();
  });

  it("only speaks about the freight cost once the order is placed", () => {
    render(<FreightContact stage="after" />);
    expect(screen.queryByText(strings.freightPayFirst)).toBeNull();
    expect(screen.getByRole("link")).toBeInTheDocument();
  });
});
